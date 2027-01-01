import * as T from 'three'
import { readActions } from '../skymeasure/rig.js'
import { ease } from './moves.js'
import { corsairStride } from '../gait.js'
import { fitSteel } from './steel.js'
import { support } from './support.js'

// Lay the cutlass diagonally across the closed glove. The shared socket
// stays in the centre of the fist. Blender uses this same angle for the IK.
export const sirenCant = -16

export function makeUndertow(asset, buffer, ctrl, nodes, twin, skin) {
  const { apply, scalar, rotation } = bakedPose(buffer, nodes, skin)
  const blade = asset.scene.getObjectByName('Siren')
  const gun = asset.scene.getObjectByName('Matchlock')
  const anchor = asset.scene.getObjectByName('Leviathan')
  const right = twin.right.socket,
    left = twin.left.socket
  right.add(blade)
  blade.rotation.z = T.MathUtils.degToRad(sirenCant)
  left.add(gun)
  ctrl.add(anchor)
  const power = { value: 0 },
    reel = { value: 0 },
    shatter = { value: 0 }
  const releaseSteel = fitSteel(blade, gun, anchor, power, reel, shatter)
  const grip = new T.Vector3(),
    muzzle = new T.Vector3(),
    tip = new T.Vector3(),
    crown = new T.Vector3(),
    heart = new T.Vector3()
  return {
    blade,
    gun,
    anchor,
    tip,
    muzzle,
    grip,
    crown,
    heart,
    pose(g, dt, run) {
      const a = g.action
      const on = g.corsair && !g.field?.down && !g.field?.lift
      blade.visible = gun.visible = on
      anchor.visible = false
      apply(g, dt, run, on)
      if (!on) return
      right.visible = left.visible = true
      const f = (a?.t ?? 0) * 60
      reel.value = !g.bare && a?.id === 'r' ? f : 0
      power.value = g.bare
        ? 0
        : a?.id === 'r'
          ? ease(8, 29, f) * (1 - ease(204, 224, f))
          : a?.id === 'f'
            ? ease(24, 62, f) * (1 - ease(72, 83, f))
            : 0
      if (a?.id === 'r' && scalar(6) > 0.002) {
        anchor.visible = true
        anchor.position.set(scalar(3), scalar(4), scalar(5))
        rotation(anchor.quaternion, 0)
        shatter.value = g.bare ? 0 : ease(199, 220, f)
        anchor.scale.setScalar(!g.bare && f >= 204 ? 1 : scalar(6))
      }
    },
    update() {
      if (!blade.visible) return
      grip.setFromMatrixPosition(blade.matrixWorld)
      tip.set(0.173, 1.34, 0).applyMatrix4(blade.matrixWorld)
      muzzle.set(0.39, 0.111, 0).applyMatrix4(gun.matrixWorld)
      if (anchor.visible) {
        crown.set(0, 6.61, 0).applyMatrix4(anchor.matrixWorld)
        heart.set(0, 1.277, -0.74).applyMatrix4(anchor.matrixWorld)
      }
    },
    dispose() {
      for (const m of [blade, gun, anchor]) {
        m.geometry.dispose()
        m.removeFromParent()
      }
      releaseSteel()
    },
  }
}

// The fitted mesh is shared by three weapons. Apply Blender's sleeve weights
// only while the cutlass is equipped, leaving the original Run mesh untouched.
function swordSleeve(skin, joints, sleeve) {
  const guard = joints.find((joint) => joint.name === 'RightGuard')
  let mesh, changes
  let equipped = false
  return (on) => {
    if (on === equipped) return
    if (!mesh) {
      if (!skin.skeleton.bones.includes(guard)) return // Viewer showing the original run.
      const slots = joints.map((joint) => skin.skeleton.bones.indexOf(joint))
      mesh = skin.geometry
      const { skinIndex, skinWeight } = mesh.attributes
      changes = sleeve.map(([i, ...pairs]) => {
        const index = new T.Vector4(0, 0, 0, 0)
        const weight = new T.Vector4(0, 0, 0, 0)
        for (let k = 0; k < pairs.length; k += 2) {
          index.setComponent(k / 2, slots[pairs[k]])
          weight.setComponent(k / 2, pairs[k + 1])
        }
        weight.divideScalar(weight.manhattanLength())
        const baseIndex = new T.Vector4().fromBufferAttribute(skinIndex, i)
        const baseWeight = new T.Vector4().fromBufferAttribute(skinWeight, i)
        return { i, index, weight, baseIndex, baseWeight }
      })
    }
    const { skinIndex, skinWeight } = mesh.attributes
    for (const row of changes) {
      const j = on ? row.index : row.baseIndex
      const w = on ? row.weight : row.baseWeight
      skinIndex.setXYZW(row.i, j.x, j.y, j.z, j.w)
      skinWeight.setXYZW(row.i, w.x, w.y, w.z, w.w)
    }
    skinIndex.needsUpdate = skinWeight.needsUpdate = true
    equipped = on
  }
}

// Both fitted sword grips are baked against Liora's two rigid shoulder
// shells and the same boot pivots. Keep a separate blend history per kit.
export function bakedPose(buffer, nodes, skin) {
  const { select, rotation, scalar, bones, sleeve } = readActions(buffer)
  const joints = bones.map((n) => nodes[n])
  const equipSleeve = sleeve && swordSleeve(skin, joints, sleeve)
  // The shared Run clip leads. Only the two weapon grips and their sleeves
  // come from the Blender pass while running. The armoured soles roll at
  // the ankle. Flexing the toe bones as well lifts the boot off its pivot.
  const toes = [nodes.LeftToeBase, nodes.RightToeBase]
  const carry = joints.map((b) => /Arm|Hand|Guard/.test(b.name))
  const last = joints.map((b) => b.quaternion.clone()),
    from = last.map((q) => q.clone())
  const feet = support(nodes, skin, scalar)
  const lower = joints.map((b) => /Leg|Foot|Hips/.test(b.name))
  const saved = new T.Vector3(),
    hip = new T.Vector3(),
    point = new T.Vector3()
  const soles = []
  const verts = skin.geometry.attributes.position
  for (let i = 0; i < verts.count; i++) if (verts.getY(i) < 0.014) soles.push(i)
  let was,
    running = false,
    strideChange = false,
    active = false,
    blend = 0,
    fade = 0.09,
    verticalSpeed = 0,
    carriedSpeed = 0,
    airborneExit = false
  function apply(g, dt, run, on, poseTime = g.action?.t) {
    const a = g.action
    equipSleeve?.(!!on)
    if (!on) {
      active = running = false
      feet.reset()
      blend = 0
      verticalSpeed = 0
      airborneExit = false
      return
    }
    // Start settling as input is released. A reversal crosses zero
    // velocity for an instant, but it is still the same running pose.
    const braking = g.moveDir == null
    const stride =
      !a &&
      (g.gait.speed > (braking ? 3.65 : running ? 0.42 : 0.85) ||
        (running && g.moveDir != null && g.gait.idle < 0.08))
    if (stride) select('run', (g.gait.phase * corsairStride.frames) / 60)
    else select(a?.id ?? 'idle', poseTime ?? g.time % 2.6)
    if (active && (a !== was || stride !== running)) {
      for (let i = 0; i < last.length; i++) from[i].copy(last[i])
      hip.copy(saved)
      strideChange = stride || running
      // Still Water can be interrupted at any point in the vault. Start
      // the dodge or parry follow-up now, carrying the height and vertical
      // velocity of the last displayed frame into the new leg pose.
      airborneExit = a?.glass && was?.id === 'f' && hip.y > 111
      carriedSpeed = Math.max(-1050, Math.min(620, verticalSpeed))
      blend = fade = a
        ? running
          ? 0.109
          : was
            ? 0.085
            : 0.047
        : running
          ? 0.21
          : stride
            ? 0.157
            : 0.115
      if (airborneExit) fade = blend = 0.088 + 0.011 * Math.sqrt(hip.y - 100)
    }
    was = a
    running = stride
    active = true
    blend = Math.max(0, blend - dt)
    const w = ease(0, fade, blend)
    const legWeight = strideChange || airborneExit ? w : ease(0, fade * 0.76, blend - fade * 0.24)
    if (stride) {
      run(g.gait.phase, 1)
      for (const toe of toes) toe.quaternion.copy(toe.base)
    } else nodes.Hips.position.set(scalar(0), scalar(1), scalar(2)).multiplyScalar(100)
    for (let i = 0; i < joints.length; i++) {
      if (!stride || carry[i]) rotation(joints[i].quaternion, i + 1)
      if (w) joints[i].quaternion.slerp(from[i], lower[i] ? legWeight : w)
    }
    if (w) {
      nodes.Hips.position.lerp(hip, legWeight)
      // Cubic Hermite tangent in centimetres. It vanishes with zero
      // slope as the receiving animation takes over.
      if (airborneExit) nodes.Hips.position.y += carriedSpeed * (fade - blend) * (blend / fade) ** 2
    }
    // Absorb the last step through the pelvis as the swing foot lands.
    if (strideChange && !stride && !a && w) nodes.Hips.position.y -= 21 * w * (1 - w)
    feet.solve(g, dt, legWeight, stride)
    for (let i = 0; i < joints.length; i++) last[i].copy(joints[i].quaternion)
    if (nodes.Hips.position.y < 139) {
      nodes.RightFoot.updateWorldMatrix(true, true)
      nodes.LeftFoot.updateWorldMatrix(true, true)
      let low = 0
      for (const i of soles)
        low = Math.min(
          low,
          skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld).y -
            skin.matrixWorld.elements[13],
        )
      nodes.Hips.position.y -= low * 100
    }
    if (dt > 0) verticalSpeed = (nodes.Hips.position.y - saved.y) / dt
    saved.copy(nodes.Hips.position)
  }
  return {apply, scalar, rotation}
}
