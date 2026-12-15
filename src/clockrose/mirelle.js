import { arcHeight, footwork, landing, posePlayer } from '../rift/motion.js'
import * as T from 'three'
import { V, paint, TAU } from '../mesh'
import { clamp, smooth, turn } from '../combat'
import { eyes } from './face'
import { butterflyKey } from './craft'
const { sin, cos, exp, max, min, sqrt, abs } = Math
// Chest-space directions to the elbow and wrist, then palm flexion,
// finger closure and pronation about the forearm. Left is the reference.
const down = [0.51, -1, 0.13, 0.29, -0.71, 0.72, 0.105, 0.38, -1.17],
  frame = [0.34, -0.93, 0.52, -0.91, 0.27, 0.5, -0.099, 0.36, -2.33],
  float = [0.72, -0.75, 0.26, 0.76, 0.43, 0.67, 0.25, 0.17, -2.24],
  sweep = [1, 0.04, 0.2, 0.89, 0.21, 0.48, 0.22, 0.24, -0.51],
  draw = [0.56, -0.69, 0.55, -0.77, 0.33, 0.51, 0.17, 0.64, -2.46],
  high = [0.71, 0.83, 0.36, 0.04, 1, 0.34, -0.17, 0.22, -1.48],
  point = [0.46, 0.06, 0.86, -0.28, 0.04, 1, -0.094, 0.04, -0.65],
  arc = [0.82, 0.73, 0.29, -0.28, 0.81, 0.61, 0.24, 0.17, -1.25],
  low = [0.6, -0.74, -0.12, 0.88, -0.4, 0.25, 0.17, 0.22, -0.66],
  toss = [0.81, 0.16, 0.38, 0.43, 0.82, 0.64, -0.18, 0.12, -1.28],
  // A quiet flourish below the neckline while the key winds.
  cradle = [0.54, -0.91, 0.43, -0.51, -0.23, 0.82, 0.07, 0.28, -1.64],
  offer = [0.75, -0.63, 0.21, 0.82, 0.51, 0.48, 0.21, 0.11, -2.27]
const pose = (y, spin, lean, roll, L, R) => [
  y,
  spin,
  lean,
  roll,
  ...L.slice(0, 8),
  ...R.slice(0, 8),
  L[8],
  R[8],
]
const ready = pose(0.035, -0.28, -0.012, 0.078, frame, float),
  rest = pose(0.034, -0.21, 0.035, 0.065, low, float),
  curtsy = pose(0.212, -0.18, 0.38, 0.06, low, draw),
  coil = pose(0.16, -0.65, 0.22, 0.15, draw, down),
  reach = pose(0.026, 0.32, -0.15, -0.08, toss, high),
  flutter = pose(0.041, 0.07, -0.086, 0.02, sweep, sweep),
  fold = pose(0.14, 0.04, 0.27, 0.05, frame, draw),
  crown = pose(0.015, 0, -0.16, -0.02, arc, arc),
  release = pose(0.165, 0.69, 0.27, -0.16, low, point),
  tuck = pose(0.07, -0.45, -0.1, 0.11, arc, frame),
  land = pose(0.232, 0.31, 0.34, -0.08, sweep, down)
const book = {
  pendulum: [
    [0, rest],
    [0.48, pose(0.066, -0.42, 0.09, -0.12, offer, cradle)],
    [1.11, pose(0.17, -0.69, 0.25, -0.17, sweep, draw)],
    [1.36, pose(0.068, 0.33, -0.04, 0.07, cradle, sweep)],
    [1.62, pose(0.048, 0.59, -0.12, 0.15, draw, toss)],
    [2.31, pose(0.123, 0.64, 0.14, 0.17, cradle, arc)],
    [2.62, pose(0.21, -0.36, 0.3, -0.11, point, low)],
    [2.83, pose(0.179, -0.52, 0.24, -0.13, sweep, down)],
    [3.58, rest],
  ],
  hourglass: [
    [0, rest],
    [0.55, pose(0.215, 0.09, 0.31, 0.04, draw, cradle)],
    [1.18, pose(0.043, -0.3, -0.07, -0.06, arc, offer)],
    [2.23, pose(0.04, -0.53, -0.16, -0.14, high, toss)],
    [2.54, pose(0.14, 0.12, 0.18, 0.04, low, sweep)],
    [2.84, pose(0.118, 0.4, 0.24, 0.13, offer, point)],
    [3.57, pose(0.039, 0.34, -0.12, 0.09, sweep, high)],
    [3.96, crown],
    [4.27, pose(0.17, -0.19, 0.26, -0.03, cradle, cradle)],
    [4.58, pose(0.15, -0.4, 0.16, -0.08, draw, frame)],
    [5.23, pose(0.05, -0.27, -0.09, 0.02, arc, high)],
    [5.79, pose(0.055, 0.17, -0.16, 0.12, toss, toss)],
    [6.08, pose(0.225, 0.36, 0.32, 0.14, sweep, low)],
    [6.28, land],
    [6.96, curtsy],
    [7.65, rest],
  ],
  intro: [
    [0, ready],
    [0.52, curtsy],
    [1.21, rest],
    [
      2.31,
      pose(0.063, -0.21, 0.075, 0.024, cradle, [0.72, -0.86, 0.34, 0.74, 0.14, 0.59, 0.14, 0.46, -1.63]),
    ],
    [2.92, pose(0.047, -0.15, 0.04, 0.049, cradle, offer)],
    [3.48, ready],
    [4.23, pose(0.036, -0.19, 0.08, 0.087, frame, float)],
    [4.97, pose(0.164, -0.53, 0.17, 0.125, cradle, down)],
    [5.55, reach],
    [6.2, flutter],
    [6.7, land],
    [7.47, ready],
    [8.4, rest],
  ],
  jump: [
    [0, rest],
    [0.19, pose(0.16, -0.45, 0.22, 0.15, cradle, down)],
    [0.41, reach],
    [0.62, tuck],
    [0.88, land],
    [1.02, rest],
  ],
  flock: [
    [0, rest],
    [0.48, tuck],
    [0.92, coil],
    [1.17, release],
    [1.45, pose(0.08, 0.6, -0.13, -0.18, draw, toss)],
    [1.92, pose(0.15, 0.59, 0.13, -0.15, draw, frame)],
    [2.26, pose(0.09, -0.76, 0.18, 0.14, point, sweep)],
    [2.65, flutter],
    [3.36, ready],
    [4.04, rest],
  ],
  lunge: [
    [0, rest],
    [0.53, pose(0.1, -0.74, -0.12, 0.08, high, low)],
    [0.89, pose(0.265, -0.69, 0.33, 0.16, point, low)],
    [1.12, pose(0.061, 0.47, 0.36, -0.1, sweep, point)],
    [1.2, release],
    [1.33, land],
    [1.71, tuck],
    [2.12, rest],
  ],
  briar: [
    [0, rest],
    [0.54, flutter],
    [0.95, fold],
    [1.19, reach],
    [1.43, crown],
    [1.82, tuck],
    [2.17, pose(0.048, -0.36, -0.14, 0.12, high, toss)],
    [2.42, land],
    [2.61, curtsy],
    [3.42, rest],
  ],
  echo: [
    [0, rest],
    [0.37, pose(0.062, -0.14, 0.1, 0.034, cradle, offer)],
    [0.74, pose(0.11, 0.21, 0.15, -0.12, frame, point)],
    [1.11, tossPose()],
    [1.48, crown],
    [2.1, fold],
    [2.38, flutter],
    [2.75, tuck],
    [3.06, pose(0.065, 0.28, 0.09, -0.16, frame, toss)],
    [3.44, pose(0.09, -0.38, 0.13, 0.19, toss, frame)],
    [3.75, curtsy],
    [4.66, rest],
  ],
  dial: [
    [0, rest],
    [0.72, curtsy],
    [1.48, reach],
    [1.93, tuck],
    [2.24, pose(0.06, 0.1, -0.11, 0, sweep, high)],
    [2.89, crown],
    [3.31, fold],
    [3.65, pose(0.035, -0.25, -0.13, 0.24, high, sweep)],
    [4.22, tuck],
    [4.71, coil],
    [5.06, flutter],
    [5.63, crown],
    [6.29, pose(0.06, 0.34, -0.23, 0, high, high)],
    [6.61, land],
    [6.9, curtsy],
    [7.41, ready],
    [8.12, rest],
  ],
  cocoon: [
    [0, rest],
    [0.58, fold],
    [1.66, flutter],
    [2.8, reach],
    [4.65, crown],
    [5.52, tuck],
    [6.39, fold],
    [6.77, flutter],
    [7.28, reach],
    [8.1, curtsy],
    [8.83, rest],
  ],
  broken: [
    [0, flutter],
    [0.27, land],
    [1.6, curtsy],
    [2.41, fold],
    [2.75, rest],
  ],
  fall: [
    [0, rest],
    [0.34, pose(0.13, 0.28, -0.22, 0.13, sweep, toss)],
    [0.82, pose(0.39, -0.38, 0.38, -0.17, down, frame)],
    [1.43, pose(0.587, -0.53, 0.49, -0.31, down, down)],
    [2.45, pose(0.62, -0.49, 0.72, -0.24, down, frame)],
  ],
}
function tossPose() {
  return pose(0.066, 0.32, 0.04, -0.16, down, toss)
}
export function princess(scene, model) {
  const root = new T.Group()
  root.name = 'Mirelle'
  scene.add(root)
  root.add(model)
  const key = butterflyKey(root)
  const dye = paint(model, 1.16),
    expression = eyes(model, dye)
  const bones = {},
    sides = [],
    Q = T.Quaternion,
    inv = new Q(),
    rot = new Q(),
    body = new Q(),
    e = new T.Euler()
  const wrist = new Q(),
    upper = new V(),
    foreDir = new V(),
    zAxis = new V(0, 0, 1),
    upperFrame = new Q(),
    elbow = new Q(),
    bend = new Q()
  const dir = new V(),
    v = new V(),
    hip = new V(),
    foot = new V(),
    forward = new V(),
    knee = new V(),
    up = new V(0, 1, 0)
  const focus = new V(),
    jewel = new V(),
    tip = new V(),
    left = new V()
  const keyNormal = new V(),
    keySpace = new Q(),
    samplePoint = new V()
  // Measure clearance along the key's own normal. Its wings curve back
  // farther than the shaft. Feather the correction at the edges and as
  // the key turns away during the throw.
  function clearGlove(hand) {
    keyNormal.copy(zAxis).applyQuaternion(key.quaternion)
    if (keyNormal.z <= 0.5) return
    keySpace.copy(key.quaternion).invert()
    hand.updateWorldMatrix(false, true)
    let shift = 0
    for (const joint of rightGlove) {
      const p = samplePoint
        .setFromMatrixPosition(joint.matrixWorld)
        .sub(key.position)
        .applyQuaternion(keySpace)
        .divideScalar(key.scale.x)
      const wings = smooth(-0.31, -0.18, p.y)
      const width = 0.15 + 0.21 * wings
      const near = (1 - smooth(width, width + 0.1, abs(p.x))) * smooth(-0.86, -0.74, p.y)
      const gap = p.z + 0.068 + 0.08 * wings
      shift = max(shift, gap * near)
    }
    key.position.addScaledVector(keyNormal, key.scale.x * shift * smooth(0.5, 0.82, keyNormal.z))
  }
  model.updateMatrixWorld(true)
  model.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = true
      n.frustumCulled = false
    }
    if (!n.isBone) return
    bones[n.name] = n
    n.bind = n.getWorldQuaternion(new Q())
    n.start = n.getWorldPosition(new V())
  })
  for (const side of ['Left', 'Right']) {
    const bone = (s) => bones[side + s]
    const leg = bone('UpLeg'),
      shin = bone('Leg'),
      ankle = bone('Foot'),
      arm = bone('Arm'),
      fore = bone('ForeArm'),
      hand = bone('Hand')
    for (const [b, c] of [
      [leg, shin],
      [shin, ankle],
      [arm, fore],
      [fore, hand],
      [hand, bone('HandMiddle1')],
    ]) {
      b.axis = c.start.clone().sub(b.start)
      b.len = b.axis.length()
      b.axis.normalize()
    }
    const fingers = []
    for (const [j, name] of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].entries())
      for (let i = 1; i <= 3; i++) {
        const b = bone('Hand' + name + i)
        if (b) fingers.push({ b, j, i, q: b.quaternion.clone() })
      }
    const s = side === 'Left' ? 1 : -1
    const neutral = new Q().setFromUnitVectors(fore.axis, zAxis)
    sides.push({ s, leg, shin, ankle, arm, fore, hand, fingers, yaw: 0, neutral, sleeve: bone('Sleeve') })
  }
  const rightGlove = []
  bones.RightHand.traverse((b) => {
    if (b.isBone) rightGlove.push(b)
  })
  function set(b, q) {
    b.quaternion.copy(b.parent.getWorldQuaternion(inv).invert().multiply(q))
    b.updateWorldMatrix(false, false)
  }
  function orient(b, x, y, z) {
    set(b, rot.setFromEuler(e.set(x, y, z, 'YXZ')).multiply(b.bind))
  }
  function aim(b, d) {
    set(b, rot.setFromUnitVectors(b.axis, d.normalize()).multiply(b.bind))
  }
  const landMotion = landing()
  const play = posePlayer(book, rest, ready, [4, 7, 12, 15], 0.185)
  const pivot = footwork(sides, { threshold: 0.25, duration: 0.215, height: 0.071, shift: 0.024 })
  let previous,
    lastTime = 0
  function animate(f, hide) {
    const a = f.cast,
      flight = f.flightPlan,
      won = f.state === 'won',
      broken = a?.broken || f.open > 0
    const id = won ? 'fall' : f.state === 'intro' ? 'intro' : broken ? 'broken' : flight ? 'jump' : a?.id
    const t = won
        ? f.result
        : a?.broken
          ? a.t - a.beats[0]
          : f.open
            ? (f.afterWish ? 1.48 : 0) + 2.75 - f.open
            : (flight?.t ?? a?.t ?? f.intro),
      time = f.clock
    const reset = previous !== f || time < lastTime,
      dt = reset ? 0 : time - lastTime
    previous = f
    lastTime = time
    const P = play(f, id, t)
    const [dip, yaw, pitch] = P
    const leap = flight ? arcHeight(t, 0.19, 0.82) : id === 'lunge' ? arcHeight(t, 0.89, 1.18) : 0
    const hover =
      id === 'hourglass'
        ? smooth(0.61, 1.8, t) * (1 - smooth(5.66, 6.08, t))
        : id === 'dial'
          ? smooth(0.96, 1.72, t) * (1 - smooth(6.22, 6.59, t))
          : id === 'intro'
            ? arcHeight(t, 4.99, 6.55)
            : 0
    const pirouette =
      id === 'hourglass'
        ? -smooth(2.77, 4.28, t)
        : id === 'intro'
          ? smooth(5.07, 6.42, t)
          : id === 'dial'
            ? smooth(2.32, 3.52, t) + smooth(3.86, 4.96, t)
            : 0
    const fall = won ? smooth(0.42, 1.41, t) : 0,
      { air, height, spin } = landMotion(
        id,
        dt,
        reset,
        leap * (flight ? 1.59 : 0.33) + hover * (id === 'dial' ? 2.26 : 0.91),
        max(leap, hover),
        pirouette * TAU,
      )
    // Clear the ground before folding the trailing knee, extend before landing.
    const tuck = air * air * (2 - air)
    const stance = pivot(f.yaw, air, dt, reset)
    const bank = P[3] + stance.lean
    const push = a ? exp(-abs(a.t - a.beats[0]) * 8) : 0
    let beat = push
    if (a) for (let k = 1; k < a.beats.length; k++) beat = max(beat, exp(-abs(a.t - a.beats[k]) * 8))
    const hurt = time - f.hitAt,
      recoil = sin(19 * hurt) * exp(-hurt * 9)
    dye.flash.value = 0.56 * exp(-hurt * 22)
    expression(f, max(air, beat))
    root.visible = !hide
    root.rotation.y = 0
    root.position.y = 0
    root.updateMatrixWorld(true)
    const pelvis = bones.Hips
    pelvis.position.copy(pelvis.start)
    pelvis.position.x += stance.x + 0.028 * sin(1.81 * time) - 0.21 * bank
    pelvis.position.y -= stance.y + dip + 0.014 + 0.006 * sin(2.6 * time)
    pelvis.position.z -= 0.07 * fall
    pelvis.parent.worldToLocal(pelvis.position)
    orient(pelvis, pitch * 0.16, yaw * 0.28, bank * 0.32)
    orient(bones.Spine02, pitch * 0.42, yaw * 0.51, bank * 0.5)
    orient(bones.Spine01, pitch * 0.71 - recoil * 0.11, yaw * 0.81, bank * 0.76)
    body.setFromEuler(e.set(pitch + 0.018 * sin(time * 2.6) - recoil * 0.19, yaw, bank, 'YXZ'))
    set(bones.Spine, rot.copy(body).multiply(bones.Spine.bind))
    orient(bones.neck, 0.63 * pitch, 0.47 * yaw, 0.46 * bank)
    orient(
      bones.Head,
      pitch * 0.44 + 0.41 * fall + 0.033 * sin(time * 1.91) - 0.135 * recoil,
      yaw * 0.26 + 0.06 * sin(1.5 * time),
      bank * 0.37 - 0.075 + 0.034 * cos(time * 2),
    )
    for (const l of sides) {
      const { s, arm, fore, hand, ankle, leg, shin } = l
      const lift = l.lift,
        heading = turn(stance.yaw, l.yaw, 1) - stance.yaw
      leg.getWorldPosition(hip)
      foot
        .set(
          s * (0.172 - 0.07 * tuck),
          ankle.start.y + tuck * (s > 0 ? 0.13 : 0.37) + lift + 0.02 * fall,
          s * 0.139 - tuck * (s < 0 ? 0.3 : 0) - 0.37 * fall,
        )
        .applyAxisAngle(up, heading)
      v.subVectors(foot, hip)
      const length = clamp(v.length(), 0.045, leg.len + shin.len - 0.00001)
      const mid = (leg.len * leg.len - shin.len * shin.len + length * length) / (2 * length)
      v.normalize()
      forward.set(0.18 * s, 0, 1).applyAxisAngle(up, heading)
      forward.addScaledVector(v, -v.dot(forward)).normalize()
      knee
        .copy(hip)
        .addScaledVector(v, mid)
        .addScaledVector(forward, sqrt(max(0, leg.len ** 2 - mid ** 2)))
      aim(leg, v.subVectors(knee, hip))
      aim(shin, v.subVectors(foot, knee))
      orient(ankle, 0.66 * tuck + 0.64 * fall, heading + s * 0.18, 0)
      const i = s > 0 ? 4 : 12
      upper.set(s * P[i], P[i + 1] + 0.016 * sin(2.47 * time), P[i + 2]).normalize()
      foreDir.set(s * P[i + 3], P[i + 4] + 0.021 * sin(time * 2 + s), P[i + 5]).normalize()
      upperFrame.setFromUnitVectors(arm.axis, upper)
      set(arm, rot.copy(body).multiply(upperFrame).multiply(arm.bind))
      // Bend at the elbow before turning the glove. The forearm's inner
      // sleeve follows that hinge without the wrist roll collapsing it.
      elbow.setFromUnitVectors(upper, foreDir).multiply(upperFrame)
      set(l.sleeve, rot.copy(body).multiply(elbow).multiply(l.sleeve.bind))
      // Forward is a stable reference across the whole reach, even when
      // the hand crosses the chest and points back along the bind axis.
      const roll = P[s > 0 ? 20 : 21] + 0.04 * sin(2 * time + s)
      wrist
        .copy(body)
        .multiply(rot.setFromUnitVectors(zAxis, foreDir))
        .multiply(bend.setFromAxisAngle(zAxis, s * roll))
        .multiply(l.neutral)
      set(fore, rot.copy(wrist).multiply(fore.bind))
      const flex = P[i + 6] + 0.032 * sin(3 * time + s)
      wrist.multiply(bend.setFromAxisAngle(zAxis, -s * flex))
      set(hand, rot.copy(wrist).multiply(hand.bind))
      dir.set(s, 0, 0).applyQuaternion(wrist)
      for (const finger of l.fingers) {
        const { b, q, j, i: k } = finger
        const curl = P[i + 7] + 0.018 * sin(2.8 * time - j * 0.37 - k * 0.15)
        // The thumb opposes the fingertips. The other four progressively
        // curl from index to pinky, with little movement at the last joint.
        const spread = j === 0 ? 0.68 * curl - 0.065 : (j - 2.38) * (0.087 - 0.07 * curl)
        const amount =
          j === 0
            ? (0.043 + curl * 0.24) * (k === 1 ? 1 : 0.57)
            : (0.042 + 0.022 * j + curl * (0.38 + 0.114 * j)) * (k === 1 ? 0.77 : k === 2 ? 1 : 0.54)
        b.quaternion.copy(q).multiply(
          rot
            .copy(b.bind)
            .invert()
            .multiply(bend.setFromEuler(e.set(0, k === 1 ? s * spread : 0, -s * amount, 'YZX')))
            .multiply(b.bind),
        )
      }
      hand.getWorldPosition(v)
      if (s === 1) left.copy(v).addScaledVector(dir, 0.173)
      else {
        key.position
          .copy(v)
          .addScaledVector(dir, 0.141)
          .addScaledVector(up, 0.347 + 0.029 * sin(3 * time))
        key.position.x -= 0.051
        const title = f.state === 'ready' ? 1 : id === 'intro' ? 1 - smooth(0, 0.48, t) : 0
        const lifted = id === 'dial' ? smooth(1.33, 2.11, t) * (1 - smooth(5.3, 6.41, t)) : 0
        key.position.z += 0.215 - 0.045 * title + 0.172 * lifted
        // Smoothly clear the opposite hand as the arms cross in a turn.
        const bound = min(-0.49, left.x - 0.52)
        key.position.x =
          min(key.position.x, bound) - 0.035 * max(0, 1 - abs(key.position.x - bound) / 0.14) ** 2
        key.position.y -= 0.081 * title
        key.position.x += 0.034 * title
        // Let the palm open first, then the key turns in the air.
        const flourish = id === 'intro' ? smooth(2.48, 3.21, t) * (1 - smooth(3.33, 4.19, t)) : 0
        key.position.y += flourish * 0.058
        const dart = id === 'lunge' ? smooth(0.71, 1.07, t) * (1 - smooth(1.25, 1.87, t)) : 0
        const invert = id === 'hourglass' ? TAU * smooth(2.7, 4.29, t) : 0
        const swing =
          id === 'pendulum'
            ? 0.89 * sin((t - 1.36) * 2.49) * smooth(0, 0.56, t) * (1 - smooth(2.8, 3.56, t))
            : 0
        key.rotation.set(
          invert + 0.04 - 0.16 * sin(2.8 * time) - dart * 1.49,
          0.21 +
            0.34 * cos(2 * time) -
            0.46 * flourish +
            TAU * (id === 'echo' ? smooth(1.59, 3.81, t) : 0),
          -0.46 + bank + swing + 0.11 * sin(time * 3.4) + 0.13 * flourish + dart * 0.45,
          'YXZ',
        )
        key.scale.setScalar((1 - 0.25 * title + 0.23 * beat) * (1 - 0.94 * fall))
        clearGlove(hand)
        key.material.emissive.setRGB(0.07 + beat * 0.59, 0.007 + beat * 0.23, 0.031 + 0.22 * beat)
      }
    }
    root.rotation.y = stance.yaw + spin
    root.position.y = height
    root.updateMatrixWorld(true)
    bones.Head.getWorldPosition(focus)
    focus.y += 0.094
    key.getWorldPosition(jewel)
    key.localToWorld(tip.set(0, -0.71, 0))
    left.applyMatrix4(root.matrixWorld)
  }
  return { root, animate, focus, jewel, tip, left }
}
