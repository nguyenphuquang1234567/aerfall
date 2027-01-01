import * as T from 'three'
import { smooth } from '../combat.js'
import { surface, V } from '../mesh.js'

// File layout written by work/skymeasure/studio.py. First 11 floats include
// the contact weights. Remaining channels are normalized int16 quaternions.
export function readActions(buffer) {
  const bytes = new DataView(buffer).getUint32(0, true)
  const { bones, clips, plates, sleeve } = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, bytes)),
  )
  const stride = 11 + 2 * (bones.length + 1)
  const floats = new Float32Array(buffer, 4 + bytes),
    rotations = new Int16Array(buffer, 4 + bytes)
  const sample = new T.Quaternion()
  let i = 0,
    j = 0,
    mix = 0
  function select(id, sec) {
    const [at, last] = clips[id]
    const tick = Math.min(last, Math.max(0, 60 * sec))
    i = at / 4 + stride * Math.floor(tick)
    j = tick >= last ? i : i + stride
    mix = tick - Math.floor(tick)
  }
  function scalar(k) {
    return floats[i + k] * (1 - mix) + floats[j + k] * mix
  }
  function rotation(dest, k) {
    const base = 22 + 4 * k
    return dest
      .fromArray(rotations, 2 * i + base)
      .normalize()
      .slerp(sample.fromArray(rotations, 2 * j + base).normalize(), mix)
  }
  return { bones, clips, plates, sleeve, select, scalar, rotation }
}

// Use the same rigid shoulder shells as the Blender action. Keep the shared
// character's geometry and skeleton intact for every other weapon.
export function fitPlates(skin, nodes, plates) {
  const { geometry, skeleton } = skin
  const guards = []
  const bones = skeleton.bones.slice()
  const inverses = skeleton.boneInverses.slice()
  let mesh, rig
  for (const key of Object.keys(plates)) {
    const arm = nodes[key.replace('Guard', 'Arm')]
    const bone = new T.Bone()
    bone.name = key
    bone.position.copy(arm.basePos)
    bone.quaternion.copy(arm.base)
    bone.basePos = arm.basePos.clone()
    bone.base = arm.base.clone()
    bone.rest = arm.rest.clone()
    bone.axis = arm.axis.clone()
    arm.parent.add(bone)
    nodes[key] = bone
    guards.push(bone)
    inverses.push(skeleton.boneInverses[bones.indexOf(arm)].clone())
    bones.push(bone)
  }
  function equip(on) {
    if (on && !mesh) {
      mesh = geometry.clone()
      rig = new T.Skeleton(bones, inverses)
      const { skinIndex, skinWeight } = mesh.attributes
      for (const bone of guards) {
        const index = bones.indexOf(bone)
        for (const i of plates[bone.name]) {
          skinIndex.setXYZW(i, index, 0, 0, 0)
          skinWeight.setXYZW(i, 1, 0, 0, 0)
        }
      }
    }
    if (on || skin.geometry === mesh) {
      skin.geometry = on ? mesh : geometry
      skin.skeleton = on ? rig : skeleton
    }
  }
  function dispose() {
    equip(false)
    mesh?.dispose()
    rig?.dispose()
    for (const bone of guards) {
      bone.removeFromParent()
      delete nodes[bone.name]
    }
  }
  return { equip, dispose }
}

export function makeSpear(model, buffer, ctrl, nodes, palm, skin) {
  const soles = []
  const vertices = skin.geometry.attributes.position
  for (let i = 0; i < vertices.count; i++) if (vertices.getY(i) < 0.012) soles.push(i)
  const root = model.scene
  ctrl.add(root)
  const blade = root.getObjectByName('JadePoint'),
    shaft = root.getObjectByName('LacqueredPole'),
    cap = root.getObjectByName('CloudCap')
  const lacquer = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.26,
    roughness: 0.34,
    side: T.DoubleSide,
  })
  const original = blade.material
  for (const part of [blade, shaft, cap]) {
    part.material = lacquer
    part.castShadow = true
    part.frustumCulled = false
  }
  original.dispose()
  // A pair of red silk streamers remains part of the physical prop with FX off.
  const silk = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.49 })
  const plumes = []
  for (let side = -1; side <= 1; side += 2) {
    const geo = surface(20, 4, (u, v) => [
      0,
      0,
      0,
      new T.Color(v === 0 || v === 1 ? 0xffb231 : v === 0.5 ? 0xff3a1a : 0xbc0724),
    ])
    const m = new T.Mesh(geo, silk)
    blade.add(m)
    m.frustumCulled = false
    plumes.push(m)
  }
  const actions = readActions(buffer)
  const guards = fitPlates(skin, nodes, actions.plates)
  const { scalar, rotation } = actions
  const joints = actions.bones.map((key) => nodes[key]),
    previous = joints.map((n) => n.quaternion.clone())
  const tip = new V(),
    butt = new V(),
    axis = new V(),
    grip = new V(),
    hip = new V(),
    old = new T.Quaternion()
  const p = new V(),
    q = new T.Quaternion(),
    v = new V(),
    u = new V(),
    local = new V()
  const wind = new V(),
    prior = new V(),
    offset = new V(),
    prevPose = new V(),
    saved = new T.Quaternion()
  const restPalm = palm.position.clone()
  // Thumb-side axis of the closed glove, in right-hand bone coordinates.
  const curlAngle = T.MathUtils.degToRad(16.43)
  const winding = new V(-Math.sin(curlAngle), 0, Math.cos(curlAngle)).applyQuaternion(
    nodes.RightHand.rest.clone().invert(),
  )
  const identity = new T.Quaternion()
  let last,
    weight = 0,
    ready = false,
    near = 0,
    length = 0,
    oldNear = 0,
    oldSpan = 0,
    leftGrip = 0,
    oldLeftGrip = 0,
    active = false,
    priorYaw = 0,
    fade = 0
  const wire = {
    tip,
    butt,
    grip,
    axis,
    actions,
    root,
    blade,
    get hold() {
      return scalar(8)
    },
    get hand() {
      return leftGrip
    },
    pose(g, dt, run, amount) {
      const a = g.action
      root.visible = g.spear && !g.field?.down && !g.field?.lift
      guards.equip(root.visible || ((g.corsair || g.glass) && !g.field?.down && !g.field?.lift))
      if (!root.visible) {
        ready = active = false
        return
      }
      const id = a?.id ?? 'idle'
      actions.select(id, a?.t ?? g.time % 2.6)
      if (ready && last !== a) {
        // Carry the outgoing pose across links, including a back-facing vault exit.
        fade = weight = id === 'dash' ? 0.068 : 0.102
        for (let k = 0; k < joints.length; k++) previous[k].copy(lastJoints[k])
        q.setFromAxisAngle(up, priorYaw - g.yaw)
        previous[0].premultiply(q)
        hip.copy(prevPose).applyQuaternion(q)
        old.multiplyQuaternions(q, blade.quaternion)
        oldNear = near
        oldSpan = length
        oldLeftGrip = leftGrip
      }
      if (!ready) weight = 0
      last = a
      ready = true
      priorYaw = g.yaw
      weight = Math.max(0, weight - dt)
      const w = weight ? smooth(0, fade, weight) : 0
      // On a cancel out of F, the guiding fingers open with the arm.
      leftGrip = scalar(9) * (1 - w) + oldLeftGrip * w
      for (let k = 0; k < joints.length; k++) rotation(joints[k].quaternion, k + 1)
      nodes.Hips.position.set(scalar(0), scalar(1), scalar(2)).multiplyScalar(100)
      if (amount > 0 && !a) {
        // Use the game's stride, keeping the loaded shoulder through the hand.
        for (let k = 0; k < carry.length; k++) carryPose[k].copy(carry[k].quaternion)
        run(g.gait.phase, amount)
        for (let k = 0; k < carry.length; k++) carry[k].quaternion.copy(carryPose[k])
      }
      for (let k = 0; k < joints.length; k++) {
        if (w) joints[k].quaternion.slerp(previous[k], w)
        lastJoints[k].copy(joints[k].quaternion)
      }
      if (w) nodes.Hips.position.lerp(hip, w)
      // Linear joint blends between two planted poses can dip a toe through
      // the floor. Keep the free-flight trajectory and the perched foot intact.
      const frame = (a?.t ?? 0) * 60
      const subframe = Math.abs(frame - Math.round(frame)) > 0.00001
      if (w || (!a && amount > 0.001) || (subframe && nodes.Hips.position.y < 150)) {
        nodes.RightFoot.updateWorldMatrix(true, true)
        nodes.LeftFoot.updateWorldMatrix(true, true)
        let low = 0
        for (const i of soles)
          low = Math.min(low, skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld).y)
        nodes.Hips.position.y -= low * 100
      }
      prevPose.copy(nodes.Hips.position)
      rotation(blade.quaternion, 0)
      near = scalar(7) * (1 - w) + oldNear * w
      length = scalar(6) * (1 - w) + oldSpan * w
      if (w) blade.quaternion.slerp(old, w)
      // Re-seat the winding after crossfade or a running step. The free
      // flight, kick and stance on the ferrule use the Blender prop track.
      nodes.RightHand.updateWorldMatrix(true, false)
      grip.copy(restPalm).applyMatrix4(nodes.RightHand.matrixWorld)
      p.copy(up).applyQuaternion(blade.quaternion)
      blade.position.set(scalar(3), scalar(4), scalar(5))
      if (
        (id === 'q' && frame >= 13.999 && frame <= 36.001) ||
        (id === 'r' && frame >= 42.999 && frame < 168)
      ) {
        // The palm follows a curved skeletal track between samples. Preserve the
        // world-space stake even on half frames and as the fingers let go.
        if (scalar(8) > 0.999) {
          v.subVectors(blade.position, grip)
          near = v.length()
          v.normalize()
          blade.quaternion.premultiply(q.setFromUnitVectors(p, v))
          p.copy(v)
        }
      } else {
        if (w && scalar(8) > 0.999) {
          // Blending each joint independently can turn the hand on a
          // different arc from the prop, especially at the Q to E reversal.
          v.copy(winding).transformDirection(nodes.RightHand.matrixWorld)
          const turn = p.angleTo(v)
          const slack = T.MathUtils.degToRad(9)
          if (turn > slack) {
            q.setFromUnitVectors(p, v).slerp(identity, slack / turn)
            blade.quaternion.premultiply(q)
            p.applyQuaternion(q)
          }
        }
        blade.position.lerp(grip.addScaledVector(p, near), scalar(8))
      }
      shaft.position.copy(blade.position)
      shaft.quaternion.copy(blade.quaternion)
      shaft.scale.y = length
      cap.position.copy(blade.position).addScaledVector(p, -length)
      cap.quaternion.copy(blade.quaternion)
    },
    update(g, dt) {
      if (!root.visible) return
      tip.setFromMatrixPosition(blade.matrixWorld)
      butt.setFromMatrixPosition(cap.matrixWorld)
      axis.subVectors(tip, butt).normalize()
      grip.copy(tip).addScaledVector(axis, -near)
      p.copy(tip).addScaledVector(axis, -0.5)
      if (dt <= 0 && active) return
      if (!active || p.distanceToSquared(prior) > 4) wind.set(0, 0, 0)
      else
        wind.lerp(
          v
            .subVectors(prior, p)
            .multiplyScalar(1 / Math.max(dt, 0.001))
            .clampLength(0, 14),
          1 - Math.exp(-dt * 17),
        )
      active = true
      prior.copy(p)
      blade.getWorldQuaternion(saved).invert()
      local.copy(wind).multiplyScalar(0.11).addScaledVector(up, -0.88).applyQuaternion(saved)
      local.y -= 0.71
      for (let k = 0; k < 2; k++) {
        const geom = plumes[k].geometry,
          attr = geom.attributes.position
        const s = 2 * k - 1
        p.set(0.033 * s, -0.486, 0)
        for (let i = 0; i <= 20; i++) {
          const a = i / 20,
            t = g.time * 10 - a * 6 + k
          v.set(0.71 * s + 0.31 * Math.sin(t), -1, 0.43 * Math.cos(t))
            .addScaledVector(local, a * 2)
            .normalize()
          u.set(1, 0.14, 0.64 * s)
            .addScaledVector(v, -v.dot(offset.set(1, 0.14, 0.64 * s)))
            .normalize()
          if (i) p.addScaledVector(v, k ? 0.034 : 0.026)
          for (let j = 0; j <= 4; j++) {
            const width = (0.046 - 0.032 * a) * Math.min(1, (1 - a) * 9)
            offset.copy(p).addScaledVector(u, (j - 2) * width * 0.5)
            offset.z += Math.sin(j * 0.7854) * 0.011
            attr.setXYZ(i * 5 + j, offset.x, offset.y, offset.z)
          }
        }
        attr.needsUpdate = true
        geom.computeVertexNormals()
      }
    },
    dispose() {
      guards.dispose()
      root.traverse((m) => m.geometry?.dispose())
      lacquer.dispose()
      silk.dispose()
      root.removeFromParent()
    },
  }
  const lastJoints = previous.map((q) => q.clone()),
    up = new V(0, 1, 0)
  const carry = joints.filter((n) => n.name.startsWith('Right') && !/Leg|Foot/.test(n.name))
  const carryPose = carry.map((n) => n.quaternion.clone())
  return wire
}
