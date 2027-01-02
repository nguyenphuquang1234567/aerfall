import { weavePose, weaveStep } from './skyweaver/pose.js'
import { makeGlass } from './zephyr/rig.js'
import { makeUndertow } from './undertow/rig.js'
import { makeSpear } from './skymeasure/rig.js'
import { moonBody } from './lunarch/limbs.js'
import { moonPose, boardRoll, moonChannels } from './lunarch/pose.js'
import { moonRig } from './lunarch/rig.js'
import { makeHammer } from './fulmen/rig.js'
import { hammerPose } from './fulmen/pose.js'
import { makeBow } from './vela/rig.js'
import { bowPose } from './vela/pose.js'
import { makeTwin } from './kasane/rig.js'
import { twinPose } from './kasane/pose.js'
import { footwork } from './kasane/feet.js'
import { staffPose } from './aporia/pose.js'
import { makeLantern, lanternPose } from './yozoraPose'
import { makeCinder, cinderPose } from './cinderPose'
import { lastStand, alignToGround } from './lastStand'
import { vanish } from './vanish'
import { makeViridia, viridiaPose } from './viridiaPose'
import { makeVesper, vesperPose } from './vesperPose'
import { makeTideglass, tidePose } from './tidePose'
import { poses, sampleSword } from './swordPose'
import { makeSword } from './swordHand'
import { sampleRun, runSpeed } from './gait.js'
import * as T from 'three'
import { V, surface, mesh, paint, sin, cos } from './mesh'
import { clamp, smooth, lerp } from './combat'

const down = [-0.36, -0.95, -0.2, -0.13, -0.97, 0.28],
  guard = [-0.5, -0.9, 0.03, 0.52, 0.35, 0.9],
  back = [-0.93, 0.06, -0.57, -0.38, 0.7, 0.65],
  cross = [0.4, -0.2, 1, 0.83, 0.5, 0.2],
  sweep = [0.5, 0.1, 1, 0.87, 0.23, 0.5],
  thrust = [-0.18, 0.12, 1, 0.18, 0.26, 1],
  reach = [-1, 0.3, 0.15, -0.98, 0.43, 0.22],
  sky = [-0.45, 0.92, 0.09, 0.18, 1, 0.06],
  prayer = [-0.41, -0.68, 0.56, 0.91, 0.73, 0.28],
  trail = [-0.82, -0.34, -0.52, -0.32, -0.5, -0.88],
  wide = [-0.98, -0.32, 0.03, -0.7, -0.58, 0.45],
  drop = [-0.57, -0.59, 0.85, 0.28, -0.87, 0.56],
  lift = [-0.93, 0.38, 0.3, -0.67, 0.83, 0.38],
  block = [-0.25, -0.43, 0.75, 0.24, 1, 0.23]
// pelvis height offset, torso pitch / twist / bank in degrees, step, stance,
// arm vectors (elbow then wrist), spin, airborne knee fold and weight shift.
function pose(y, p, yaw, b, step, width, R, L, spin = 0, fold = 0, shift = 0) {
  return [y, p, yaw, b, step, width, ...R, ...L, spin, fold, shift]
}
const rest = pose(-0.025, 3, -16, 1, 0.13, 0.19, down, [-0.46, -0.91, -0.14, -0.24, -0.83, 0.48])
const brace = pose(-0.14, 18, -36, -9, 0.29, 0.28, back, block, 0, 0, 0.085)
const strike = pose(-0.135, 22, 48, -15, 0.36, 0.24, thrust, trail, 0, 0, -0.07)
const finish = pose(-0.08, 10, 32, -6, 0.26, 0.24, sweep, wide)
const crouch = pose(-0.28, 39, -28, 9, 0.34, 0.29, drop, trail)
const wind = pose(-0.17, 23, 39, 9, -0.3, 0.29, block, back)
const palm = pose(-0.1, 12, -52, 11, -0.31, 0.26, trail, thrust)
const gather = pose(-0.12, 14, 6, 0, 0.18, 0.24, prayer, prayer)
const spread = pose(0.33, -19, 4, 0, 0.08, 0.17, lift, lift, 0, 0.6)
const frames = {
  a: [
    [0, rest],
    [0.1, brace],
    [0.203, strike],
    [0.3, finish],
    [0.48, rest],
  ],
  b: [
    [0, finish],
    [0.12, wind],
    [0.245, palm],
    [0.34, pose(-0.09, 9, -44, 9, -0.29, 0.27, wide, cross)],
    [0.54, rest],
  ],
  c: [
    [0, rest],
    [0.14, crouch],
    [0.24, pose(0.02, -14, -39, -15, 0.24, 0.22, wide, block, -64, 0.33)],
    [0.345, pose(0.28, -13, 15, -16, 0, 0.22, reach, reach, -233, 0.9)],
    [0.42, pose(0.14, 20, 44, 17, 0, 0.22, sweep, trail, -355, 0.45)],
    [0.51, pose(-0.24, 36, 42, 16, 0.36, 0.3, drop, reach, -360)],
    [0.79, [...rest.slice(0, 18), -360, 0, 0]],
  ],
  dash: [
    [0, rest],
    [0.07, crouch],
    [0.18, pose(-0.06, 56, -9, 5, 0.28, 0.17, trail, trail, 0, 0.8)],
    [0.33, pose(-0.17, 46, 23, 12, -0.36, 0.2, trail, guard)],
    [0.46, rest],
  ],
  q: [
    [0, rest],
    [0.13, pose(-0.25, 29, -53, 17, 0.31, 0.34, back, block)],
    [0.265, pose(-0.04, 48, -15, 6, 0.29, 0.21, trail, trail, 0, 0.54)],
    [0.335, strike],
    [0.46, pose(0.25, -18, 25, 14, 0, 0.16, reach, lift, 140, 0.93)],
    [0.565, pose(0.1, 21, -50, -16, 0, 0.15, trail, sweep, 353, 0.35)],
    [0.67, pose(-0.265, 33, -50, -13, -0.31, 0.32, reach, drop, 360)],
    [0.95, [...rest.slice(0, 18), 360, 0, 0]],
  ],
  e: [
    [0, rest],
    [0.2, gather],
    [0.39, pose(0.14, -22, -8, 0, 0.05, 0.16, sky, sky, 0, 0.25)],
    [0.465, pose(0.12, -18, 4, 0, 0, 0.17, lift, lift, 0, 0.22)],
    [0.56, pose(-0.31, 49, 9, -3, 0.29, 0.32, drop, drop)],
    [0.7, crouch],
    [0.88, pose(-0.08, -11, 22, -12, 0.22, 0.26, lift, wide)],
    [1.33, rest],
  ],
  f: [
    [0, rest],
    [0.21, crouch],
    [0.42, pose(0.56, -19, -38, 9, 0, 0.19, sky, wide, 0, 1.15)],
    [0.59, pose(0.77, 11, 17, -18, 0, 0.21, thrust, lift, 0, 0.67)],
    [0.94, pose(0.73, 5, -29, 14, 0, 0.21, lift, thrust, 0, 1.01)],
    [1.32, pose(0.91, -24, 6, 0, 0, 0.17, sky, sky, 0, 0.67)],
    [1.53, pose(-0.26, 40, 12, -10, 0.31, 0.32, drop, wide)],
    [1.86, rest],
  ],
  r: [
    [0, rest],
    [0.28, gather],
    [0.62, pose(-0.19, 22, -28, -10, 0.27, 0.28, prayer, [-0.56, -0.31, 0.81, -0.11, 1, 0.1])],
    [0.94, pose(0.23, -13, -18, 4, 0, 0.17, sky, wide, 0, 0.54)],
    [1.39, pose(1.38, -12, 2, -5, 0, 0.13, reach, reach, 0, 0.83)],
    [1.86, pose(1.65, -19, -19, -4, 0, 0.11, sky, lift, 0, 0.67)],
    [2.11, pose(1.58, -23, -43, -12, 0, 0.14, sky, guard, 0, 1.1)],
    [2.24, pose(0.93, 29, 14, -9, 0.04, 0.24, thrust, trail, 0, 0.68)],
    [2.32, pose(-0.31, 55, 41, 8, 0.34, 0.31, drop, reach)],
    [2.62, pose(-0.24, 40, 29, 13, 0.34, 0.31, drop, trail)],
    [2.83, pose(-0.084, -9, -9, 0, 0.28, 0.24, reach, reach)],
    [3.23, pose(-0.045, 3, -19, 0, 0.21, 0.21, wide, wide)],
    [3.85, rest],
  ],
}
function evaluate(a, t, out, sword) {
  if (sword) out.set(poses.idle[0][1])
  if (sword && a?.id === 'dash') {
    const strafe = smooth(0.018, 0.157, a.t) * (1 - smooth(0.259, 0.46, a.t))
    out[21] = -43 - 49 * strafe
    out[22] = -29 + 21 * strafe
    out[23] = 104 - 33 * strafe
  }
  if (!a) {
    if (!sword) out.set(rest)
    out[0] += 0.009 * sin(t * 2.6)
    out[1] += 1.8 * cos(t * 2.6)
    out[6] += 0.055 * sin(t * 2.4)
    out[12] += 0.05 * cos(t * 2.6)
    out[20] = 0.025 * sin(t * 1.5)
    return
  }
  if (sword && poses[a.id]) return sampleSword(a, out)
  if (a.id === 'g') return weavePose(a.t, out)
  const arr = frames[a.id]
  let k = 1
  while (k < arr.length - 1 && a.t > arr[k][0]) k++
  let [s, A] = arr[k - 1],
    [e, B] = arr[k],
    u = lerp((a.t - s) / (e - s), smooth(s, e, a.t), 0.77)
  for (let i = 0; i < A.length; i++) out[i] = lerp(A[i], B[i], u)
}
const rad = Math.PI / 180,
  vec = new V(),
  q = new T.Quaternion(),
  euler = new T.Euler()
const local = new T.Quaternion(),
  axis = new V(0, 1, 0)
function setWorld(n, rotation) {
  n.quaternion.copy(n.parent.getWorldQuaternion(local).invert().multiply(rotation))
  n.updateWorldMatrix(false, false)
}
function point(n, dir) {
  q.setFromUnitVectors(n.axis, dir.normalize()).multiply(n.rest)
  setWorld(n, q)
}
const hip = new V(),
  ankle = new V(),
  knee = new V(),
  bend = new V(),
  bodyQ = new T.Quaternion()
function leg(nodes, left, pose, plant) {
  const sign = left ? 1 : -1,
    limb = left ? 'Left' : 'Right'
  const upper = nodes[limb + 'UpLeg'],
    lower = nodes[limb + 'Leg'],
    foot = nodes[limb + 'Foot']
  const floating = pose?.[19] || 0,
    lift = left ? floating : 0.12 * floating
  upper.getWorldPosition(hip)
  const d = pose[0]
  ankle.set(
    sign * pose[5],
    (left ? 0.162 : 0.152) + Math.max(0, d) + lift * 0.35,
    sign * pose[4] - (left ? 0.04 : 0.065) - floating * (left ? 0.03 : 0.43),
  )
  if (plant) ankle.set(plant.localX, (left ? 0.165 : 0.155) + plant.height, plant.localZ)
  vec.subVectors(ankle, hip)
  const a = lower.position.y * 0.01,
    b = foot.position.y * 0.01,
    l = clamp(vec.length(), 0.16, a + b - 0.0001)
  vec.normalize()
  const h = (a * a - b * b + l * l) / (2 * l)
  bend
    .set(sign * 0.29, 0, 1)
    .addScaledVector(vec, -(vec.z + sign * 0.29 * vec.x))
    .normalize()
  knee
    .copy(hip)
    .addScaledVector(vec, h)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - h * h)))
  point(upper, vec.subVectors(knee, hip))
  point(lower, vec.subVectors(ankle, knee))
  setWorld(
    foot,
    q.setFromEuler(euler.set(plant ? plant.pitch : floating * 0.59, sign * 0.21, 0)).multiply(foot.rest),
  )
}
function arm(nodes, left, p) {
  let side = left ? 'Left' : 'Right',
    sign = left ? -1 : 1,
    i = left ? 12 : 6
  for (let suffix of ['Arm', 'ForeArm']) {
    let n = nodes[side + suffix]
    point(n, vec.set(p[i] * sign, p[i + 1], p[i + 2]).applyQuaternion(bodyQ))
    i += 3
  }
}
export function makeHero(
  asset,
  scene,
  weapon,
  catalyst,
  lyre,
  orchid,
  lions,
  lantern,
  kasane,
  vela,
  cetus,
  fulmen,
  skymeasure,
  spearClips,
  corsair,
  tideClips,
  aster,
  glassClips,
) {
  const obj = new T.Group(),
    model = asset.scene,
    ctrl = new T.Group()
  const nodes = {},
    p = new Float32Array(moonChannels)
  const style = paint(model, 1.25)
  model.updateMatrixWorld(true)
  model.traverse((n) => {
    if (n.isMesh) {
      n.frustumCulled = false
      n.castShadow = true
    }
    if (!n.isBone) return
    nodes[n.name] = n
    n.rest = n.getWorldQuaternion(new T.Quaternion())
    n.axis = axis.clone().applyQuaternion(n.rest)
    n.base = n.quaternion.clone()
    n.basePos = n.position.clone()
  })
  ctrl.add(model)
  obj.add(ctrl)
  scene.add(obj)
  const fade = vanish(model, 0xffcf75)
  const run = sampleRun(
    asset.animations.find((a) => a.name === 'Run'),
    nodes,
  )
  const bones = Object.values(nodes),
    prev = bones.map((n) => n.quaternion.clone()),
    prevHip = nodes.Hips.position.clone()
  const skin = model.getObjectByProperty('isSkinnedMesh', true)
  const scarf = streamers(scene, skin)
  const hammer = makeHammer(fulmen, scene, nodes)
  const bow = makeBow(vela, cetus, nodes)
  const twin = makeTwin(kasane, nodes),
    feet = footwork(nodes, skin)
  const spear = makeSpear(skymeasure, spearClips, ctrl, nodes, twin.right.socket, skin)
  const undertow = makeUndertow(corsair, tideClips, ctrl, nodes, twin, skin)
  const glass = makeGlass(aster, glassClips, nodes, twin, skin)
  const poseLiora = moonBody(nodes, skin)
  const moon = moonRig(scene, [twin.right.socket, twin.left.socket], ctrl, nodes.Spine)
  const blade = makeSword(weapon, nodes),
    yozora = lantern && makeLantern(lantern, ctrl),
    cinder = makeCinder(lions, scene, nodes),
    tide = makeTideglass(catalyst, obj, nodes),
    viridia = makeViridia(orchid, ctrl),
    vesper = makeVesper(lyre, ctrl, nodes)
  let fallen = false,
    lastSpin = 0,
    spinAtHit = 0,
    side = 1
  const props = [blade.sword, tide.focus, viridia.focus, vesper.focus]
  if (yozora) props.push(yozora.focus)
  const baseScales = props.map((m) => m.scale.clone())
  const qArm = new T.Quaternion(),
    qFore = new T.Quaternion()
  const leadFoot = {}
  let lastKit = null
  let runAmount = 0,
    plantTime = 0,
    last = null,
    crossfade = 0,
    from = prev.map((q) => q.clone()),
    fromHip = prevHip.clone()
  return {
    obj,
    blade,
    hammer,
    spear,
    undertow,
    glass,
    twin,
    moon,
    bow,
    staff: blade.staff,
    cinder,
    yozora,
    tide,
    vesper,
    viridia,
    nodes,
    style,
    update(g, dt) {
      const a = g.action,
        t = g.time
      const down = g.field?.down || 0
      const clipStride = g.bow || g.twin || g.lunar
      if (down && !fallen) {
        spinAtHit = Math.atan2(sin(lastSpin), cos(lastSpin))
        side = sin(g.field.hurtDir - g.yaw) < 0 ? -1 : 1
      }
      if (fallen && !down) {
        crossfade = runAmount = 0
        for (let i = 0; i < props.length; i++) props[i].scale.copy(baseScales[i])
      }
      if (last !== a || lastKit !== g.kit || (down && !fallen)) {
        if (g.hammer && !down && a) a.spinFrom = Math.atan2(sin(lastSpin), cos(lastSpin))
        plantTime = clipStride && a && lastKit === g.kit && !last && runAmount > 0.01 ? 0.12 : 0
        lastKit = g.kit
        last = a
        crossfade = a?.id === 'dash' ? 0.045 : 0.09
        prev.forEach((v, i) => from[i].copy(v))
        fromHip.copy(prevHip)
      }
      fallen = !!down
      fade.value = smooth(2.08, 2.705, down)
      if (g.tide) tidePose(a?.id === 'dash' ? null : a, t, p)
      if (g.yozora) lanternPose(a?.id === 'dash' ? null : a, t, p)
      if (g.viridia) viridiaPose(a?.id === 'dash' ? null : a, t, p)
      if (g.vesper) vesperPose(a?.id === 'dash' ? null : a, t, p)
      if (g.cinder && a?.id !== 'dash') cinderPose(a, t, p)
      const speed = g.gait.speed
      const strideResponse = g.hammer ? 14 : 23
      runAmount = a ? 0 : lerp(runAmount, clamp(speed / 4.3), 1 - Math.exp(-dt * strideResponse))
      if (clipStride && (runAmount < 0.001 || runAmount > 0.999)) runAmount = Math.round(runAmount)
      if (g.spear || g.corsair || g.glass) p.set(rest)
      else if (g.hammer) hammerPose(g, p, runAmount, g.gait.phase)
      else if (g.bow) bowPose(a, t, p, runAmount, g.gait.phase)
      else if (g.lunar) moonPose(g, p, runAmount)
      else if (g.twin) twinPose(a, t, p, runAmount, g.gait.phase)
      else if (g.staff) staffPose(a, t, p)
      else if ((!g.yozora && !g.cinder && !g.tide && !g.vesper && !g.viridia) || a?.id === 'dash')
        evaluate(a, t, p, g.sword)
      // Solve in model coordinates before reapplying the player's world transform.
      obj.position.set(0, 0, 0)
      obj.rotation.set(0, 0, 0)
      ctrl.rotation.set(0, 0, 0)
      ctrl.position.set(0, 0, 0)
      for (const n of bones) {
        n.quaternion.copy(n.base)
        n.position.copy(n.basePos)
      }
      const flying = smooth(0, 3, g.field?.lift || 0)
      if ((g.spear || g.corsair || g.glass) && !down && !flying) {
        feet.reset()
        poseLiora.reset()
        crossfade = 0
      } else if (g.lunar && !down && !flying) {
        feet.reset()
        poseLiora(g, p, dt, runAmount)
        crossfade = 0
      } else {
        poseLiora.reset()
        nodes.Hips.position.y += p[0] * 100
        nodes.Hips.position.x += p[20] * 100
        nodes.Hips.quaternion.setFromEuler(euler.set(0, p[2] * rad * 0.36, 0))
        for (const k of ['Spine02', 'Spine01', 'Spine'])
          nodes[k].quaternion.setFromEuler(
            euler.set((p[1] * rad) / 3, (p[2] * rad * 0.64) / 3, (p[3] * rad) / 3),
          )
        nodes.neck.quaternion.setFromEuler(
          euler.set(-p[1] * rad * 0.45, -p[2] * rad * (g.bow ? 0.84 : 0.58), -p[3] * rad * 0.31),
        )
        model.updateWorldMatrix(true, true)
        const carryTwin = (g.twin || g.lunar) && runAmount && !flying && !down
        if ((!g.bow && !carryTwin) || down) {
          nodes.Spine.getWorldQuaternion(bodyQ)
          arm(nodes, true, p)
          arm(nodes, false, p)
        }
        const weaving = a?.id === 'g' && !down
        if (weaving) {
          nodes.RightHand.rotateY(p[21])
          nodes.LeftHand.rotateY(-p[22])
          weaveStep(a.t, leadFoot)
        }
        const planted = (g.hammer || g.twin || g.bow || (g.lunar && g.loft < 0.04)) && !down
        if (!planted) feet.reset()
        const plants = planted ? feet.solve(g, p, dt, runAmount) : null
        if (!plants) {
          leg(nodes, true, p, weaving ? leadFoot : null)
          leg(nodes, false, p)
        }
        if (!g.hammer && !clipStride && runAmount > 0.001) run(g.gait.phase, runAmount)
        if ((g.sword || g.staff) && runAmount > 0.001) {
          const sway = sin(g.gait.phase * Math.PI * 2)
          const arm = nodes.RightArm,
            fore = nodes.RightForeArm
          const oldArm = qArm.copy(arm.quaternion),
            oldFore = qFore.copy(fore.quaternion)
          point(arm, vec.set(-0.47, -0.84, -0.22 + 0.26 * sway))
          point(fore, vec.set(-0.42, -0.71, 0.33 + 0.33 * sway))
          arm.quaternion.slerp(oldArm, 1 - runAmount)
          fore.quaternion.slerp(oldFore, 1 - runAmount)
        }
        if (flying) {
          for (const sign of [-1, 1]) {
            const side = sign === -1 ? 'Right' : 'Left'
            for (const name of ['Arm', 'ForeArm']) {
              const bone = nodes[side + name],
                base = qArm.copy(bone.quaternion)
              point(bone, vec.set(sign, -0.13 + 0.09 * sin(3 * t + sign), -0.38))
              bone.quaternion.slerp(base, 1 - flying)
            }
          }
          nodes.Spine.rotation.x += 0.34 * flying
          nodes.LeftUpLeg.rotation.x += 0.31 * flying
          nodes.RightUpLeg.rotation.x -= 0.18 * flying
        }
        if (crossfade > 0) {
          crossfade -= dt
          let w = smooth(0, a?.id === 'dash' ? 0.045 : 0.09, crossfade)
          bones.forEach((b, i) => b.quaternion.slerp(from[i], w))
          nodes.Hips.position.lerp(fromHip, w)
        }
        // Solve planted feet against the already blended pelvis. Blending
        // knee quaternions afterwards would pull planted boots through stone.
        if (plants) {
          if (plantTime > 0) {
            plantTime = Math.max(0, plantTime - dt)
            feet.land(smooth(0, 0.12, plantTime))
          }
          leg(nodes, true, p, plants[1])
          leg(nodes, false, p, plants[0])
        }
        // Fade from planted combat feet into the rig's coordinated pelvis,
        // shoulder and foot tracks before solving the weapon arms.
        if (clipStride && runAmount && !down) {
          run(g.gait.phase, runAmount)
          feet.stride(runAmount, g.twin || g.lunar)
          if (carryTwin) {
            nodes.Spine.getWorldQuaternion(bodyQ)
            arm(nodes, true, p)
            arm(nodes, false, p)
          }
        }
        if (g.hammer && !down && runAmount > 0.001) {
          run(g.gait.phase, runAmount)
          // Retain the clip's shoulder, pelvis and free arm. Only the
          // loaded arm needs a shorter arc to carry the hammer.
          if (!g.post && !flying) {
            nodes.Spine.getWorldQuaternion(bodyQ)
            arm(nodes, false, p)
          }
        }
      }
      bow.pose(g, p, dt, runAmount)
      blade.pose(g, p, runAmount, dt)
      twin.pose(g, p, dt)
      hammer.pose(g, p, dt)
      vesper.pose(g, p, runAmount, dt)
      spear.pose(g, dt, run, runAmount)
      undertow.pose(g, dt, run)
      glass.pose(g, dt, run)
      if (down) {
        runAmount = 0
        lastStand(nodes, down, point, setWorld, vec, side)
        const prevWeight = 1 - smooth(0, 0.183, down)
        if (prevWeight) {
          bones.forEach((b, i) => b.quaternion.slerp(from[i], prevWeight))
          nodes.Hips.position.lerp(fromHip, prevWeight)
        }
      }
      bones.forEach((b, i) => prev[i].copy(b.quaternion))
      prevHip.copy(nodes.Hips.position)
      obj.position.set(g.x, (g.field?.elevation ?? 0) + g.loft, g.z)
      obj.rotation.y = g.yaw
      // Enemy time freezes during a cinematic. The hit flash and flinch still decay.
      const woundAge = t - (g.field?.visualWound ?? -Infinity)
      if (g.field) {
        const recoil = Math.exp(-10 * woundAge) * (down ? 0.18 : 1)
        obj.rotation.x = Math.cos(g.field.hurtDir) * recoil * 0.27
        obj.rotation.z = -Math.sin(g.field.hurtDir) * recoil * 0.27
        style.flash.value = recoil * (g.field.cast?.id === 'heir' ? 0.23 : 1)
      }
      lastSpin = down ? spinAtHit * (1 - smooth(0, 0.27, down)) : p[18] * rad
      if (g.hammer && !down && a) lastSpin += (a.spinFrom || 0) * (1 - smooth(0, 0.092, a.t))
      alignToGround(ctrl, g, down, lastSpin)
      ctrl.position.set(0, 0, 0)
      if (g.lunar && g.moon.flight) {
        const bank = boardRoll(g)
        ctrl.rotation.z = bank
        if (a?.id === 'dash') ctrl.position.set(0.95 * sin(bank), 0.95 * (1 - cos(bank)), 0)
      }
      obj.updateMatrixWorld(true)
      cinder.update(g, down)
      blade.update(g, p)
      twin.update()
      moon.place(g)
      spear.update(g, dt)
      undertow.update()
      glass.update()
      hammer.update(g, dt)
      bow.update(g)
      vesper.update()
      yozora?.update(g, dt, p, runAmount)
      viridia.update(g, dt, p, runAmount)
      tide.update(g, dt, p, runAmount)
      const recoil = 1 - smooth(0.012, 0.39, woundAge)
      if (down) {
        const k = 1 - smooth(0.014, 0.3, down)
        const i = g.sword ? 0 : g.tide ? 1 : g.viridia ? 2 : g.vesper ? 3 : g.yozora ? 4 : -1
        if (i >= 0) {
          const prop = props[i]
          prop.scale.copy(baseScales[i]).multiplyScalar(Math.max(0.0001, k))
          prop.visible = k > 0.005
        }
      } else if (g.sword) blade.sword.visible = true
      const lunarGust =
        g.lunar && a?.lunar
          ? a.id === 'moonfall'
            ? .92 * smooth(.04, .32, a.t) * (1 - smooth(.46, .73, a.t))
            : g.moves[a.id].hit.length
              ? 0.61 * (1 - smooth(0.018, 0.146, Math.abs(a.t - g.moves[a.id].hit[0])))
              : 0
          : 0
      const windup = a?.id === 'g' && !g.bare
        ? smooth(.08, .5, a.t) - smooth(1.32, 1.81, a.t) : 0
      const gust =
        lunarGust + windup * .67 +
        ((a?.glass || a?.corsair || a?.spear || a?.hammer || a?.staff || a?.twin || a?.bow) && a.id !== 'dash'
          ? smooth(0, 0.24, a.t) * (1 - smooth(g.moves[a.id].hit.at(-1), g.moves[a.id].length, a.t))
          : 0)
      const returnStroke =
        a?.hammer && a.id === 'r'
          ? smooth(3.943, a.move.hit.at(-1), a.t) * (1 - smooth(4.041, 4.45, a.t))
          : 0
      scarf(
        t,
        dt,
        g.yaw + lastSpin,
        g.lunar ? clamp(g.moon.speed / runSpeed, 0, 1.65) : speed / runSpeed,
        a,
        recoil + gust + returnStroke * 0.62 + (g.lunar ? clamp(g.moon.speed / 20) : 0),
        down,
        g.field?.elevation || 0,
      )
      style.rim.value =
        g.spear || g.corsair || g.glass ? (g.bare ? 0 : .27 * gust + .08 * recoil) : a?.id === 'r'
          ? 0.55 * smooth(0.35, 0.98, a.t) * (1 - smooth(2.8, 3.7, a.t))
          : a?.id === 'e'
            ? 0.21
            : recoil * 0.26
      if (windup) {
        let impact = Infinity
        for (const at of g.moves.g.hit) impact = Math.min(impact, Math.abs(a.t - at))
        style.rim.value += windup * (.24 + .47 * (1 - smooth(.018, .12, impact)))
      }
      if (a?.glass && !g.bare) style.rim.value += .53 * glass.charge.value
      if (a?.corsair && !g.bare && a.id === 'r') {
        const f = a.t * 60
        style.rim.value += .38 * (smooth(7, 17, f) - smooth(20, 34, f)) +
          .49 * (smooth(50, 78, f) - smooth(111, 149, f)) +
          .67 * (smooth(155, 164, f) - smooth(167, 181, f))
      }
      if (g.lunar && g.moon.rush) style.rim.value += .11 + .022 * g.moon.rush.cuts
      if (!g.spear && !g.corsair && !g.glass) style.rim.value += gust * 0.52 + returnStroke * 0.91
      const spell = g.field?.cast
      if (spell?.id === 'orrery') {
        const light = smooth(0.37, 1.26, spell.t) * (1 - smooth(15.92, 17.36, spell.t))
        style.rim.value += 0.92 * light
      }
    },
  }
}
// These three red cloth vertices on the rear collar of the packed rig were located
// with qa/sockets.mjs. Skin them after the final pose, including neck twist and run.
function streamers(scene, skin) {
  const strands = [],
    edgeL = new V(),
    edgeR = new V(),
    right = new V(),
    top = new V(),
    base = new V(),
    back = new V(),
    vertical = new V(),
    origin = new V(),
    goal = new V(),
    tmp = new V(),
    columns = [-1, -0.9, -0.81, -0.58, 0, 0.58, 0.81, 0.9, 1]
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  for (const s of [-1, 1]) {
    const geo = surface(28, 8, (u, v, i, j) => [
      0,
      0,
      0,
      new T.Color(j === 1 || j === 7 ? 0xffc76b : j === 4 ? 0xf33525 : 0xbc1422),
    ])
    const m = mesh(geo, mat, scene)
    m.name = 'ScarfTail' + s
    m.frustumCulled = false
    geo.attributes.position.setUsage(T.DynamicDrawUsage)
    strands.push({ m, s, geo, pts: Array.from({ length: 29 }, () => new V()) })
  }
  function vertex(i, p) {
    skin.getVertexPosition(i, p).applyMatrix4(skin.matrixWorld)
  }
  let first = true,
    lift = 0
  return (t, dt, yaw, speed, a, recoil, down, ground) => {
    vertex(23402, edgeL)
    vertex(23540, edgeR)
    vertex(23391, top)
    base.lerpVectors(edgeL, edgeR, 0.5)
    right.subVectors(edgeR, edgeL).normalize()
    vertical.subVectors(top, base).normalize()
    back.crossVectors(vertical, right).normalize()
    lift = lerp(lift, a ? 1 : clamp(speed), 1 - Math.exp(-dt * 10))
    for (const { m, s, geo, pts } of strands) {
      m.visible = down < 2.445
      const attr = geo.attributes.position,
        length = s === 1 ? 0.98 : 0.77
      origin.lerpVectors(edgeL, edgeR, s === 1 ? 0.12 : 0.88)
      const reset = first || origin.distanceToSquared(pts[0]) > 0.55
      for (let i = 0; i <= 28; i++) {
        const u = i / 28,
          free = smooth(0.045, 0.44, u),
          flow = smooth(0, 0.56, u)
        const w =
          (1 - smooth(2.08, 2.445, down)) *
          (0.019 + 0.024 * smooth(0, 0.19, u)) *
          (1 - 0.36 * u) *
          (1 - smooth(0.86, 1, u))
        const angle = yaw + s * (0.26 + 0.51 * u) + 0.15 * sin(4 * t - u * 6)
        const radius = u * length * (0.46 + 0.48 * lift)
        goal
          .copy(origin)
          .addScaledVector(back, 0.14 * (1 - Math.exp(-9 * u)))
          .addScaledVector(right, -s * u * 0.09)
        goal.x -= sin(angle) * radius * flow
        goal.y +=
          u * length * (-0.81 + 0.71 * lift + 0.66 * recoil * free) + u * 0.087 * sin(6 * t - u * 8 + s)
        goal.z -= cos(angle) * radius * flow
        if (down) goal.y = Math.max(goal.y, ground + 0.049)
        const pt = pts[i]
        pt.lerp(goal, reset || i === 0 ? 1 : 1 - free * Math.exp(-dt * (38 - 28 * u)))
        if (i > 0) {
          tmp.subVectors(pt, pts[i - 1]).clampLength(0.009, 0.047 * length + 0.01 * (1 - free))
          pt.copy(pts[i - 1]).add(tmp)
        }
        for (let j = 0; j < 9; j++) {
          const across = columns[j] * w,
            fold = w * 0.25 * (1 - columns[j] ** 2)
          attr.setXYZ(
            i * 9 + j,
            pt.x + lerp(right.x, cos(angle), flow) * across + back.x * fold,
            pt.y + lerp(right.y, 0.68 * sin(t * 5 + u * 6), flow) * across + back.y * fold,
            pt.z + lerp(right.z, -sin(angle), flow) * across + back.z * fold,
          )
        }
      }
      attr.needsUpdate = true
      geo.computeVertexNormals()
    }
    first = false
  }
}
