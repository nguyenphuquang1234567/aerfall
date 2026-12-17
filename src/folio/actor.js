import {portrait} from '../rift/meshy-face'
import * as T from 'three'
import { V, TAU, paint, sin, cos } from '../mesh'
import { posePlayer, landing, footwork, arcHeight } from '../rift/motion.js'
import { smooth, clamp, turn } from '../combat'
import { grimoire } from './craft'
import { spells } from './duel'

// Each arm has an upper direction, forearm direction, palm roll and finger curl.
// The last channel controls the weight transfer across the planted feet.
const read = [0.62, -0.79, 0.27, -0.36, 0.39, 1, -2.38, 0.14],
  tip = [0.98, -0.38, 0.19, -0.26, 0.65, 0.74, -1.13, 0.16],
  down = [0.38, -1, -0.16, 0.24, -0.84, 0.46, -1.27, 0.22],
  draw = [0.64, -0.75, 0.36, -0.87, 0.38, 0.73, -0.66, 0.33],
  sky = [0.61, 0.75, 0.22, 0.17, 0.95, 0.37, -0.64, 0.06],
  flick = [0.46, 0.08, 1, 0.13, 0.35, 1, -1.54, 0.061],
  spread = [1, 0.08, 0.05, 1, 0.3, 0.4, -1.93, 0.073],
  sweep = [0.53, -0.18, 0.86, 0.84, -0.14, 0.65, -0.48, 0.078],
  back = [0.84, -0.42, -0.46, 0.82, -0.4, -0.47, -1.18, 0.28],
  point = [0.33, -0.51, 0.92, -0.11, -0.51, 1, -0.4, 0.043],
  brace = [0.54, -0.91, 0.05, -0.35, -0.75, 0.82, -0.53, 0.41],
  bend = [0.75, -0.03, 0.62, -0.81, 0.96, 0.26, -1.3, 0.49]
const pose = (d, y, p, b, l, r, h = 0) => [d, y, p, b, ...l, ...r, h]
const idle = pose(0.046, -0.25, 0.057, 0.066, read, down, 0.019),
  welcome = pose(0.038, -0.15, 0.036, -0.067, read, tip, -0.018)
const turnPage = pose(0.119, -0.44, 0.19, -0.143, read, draw, -0.041),
  call = pose(0.044, 0.41, 0.074, 0.13, tip, flick, 0.044)
const high = pose(0.047, 0.16, -0.114, 0.106, read, sky, 0.026),
  plant = pose(0.229, 0.5, 0.39, 0.17, back, point, 0.068)
const fly = pose(0.06, -0.46, 0.14, -0.16, spread, back),
  open = pose(0.042, 0.13, -0.098, -0.027, spread, spread)
const gather = pose(0.167, 0.065, 0.212, -0.03, bend, bend),
  lift = pose(0.05, -0.028, -0.157, 0.036, sky, sky)
const drop = pose(0.267, -0.04, 0.43, 0.03, point, point),
  close = pose(0.12, -0.49, 0.27, -0.1, read, brace, -0.045)
const loose=[.336,-1,.668,-.138,-.65,1,-1.66,.367]
const knees = pose(.671, .018, .36, -.048, loose, loose,-.004)
const { hare, fold, keep, quill, whale, final } = spells
const tracks = {
  starpost: [
    [0, idle],
    [0.46, pose(0.16, -0.54, 0.22, -0.11, read, draw, -0.044)],
    [1.02, pose(0.082, -0.37, -0.08, -0.16, tip, sky, -0.054)],
    [1.32, pose(0.062, 0.53, 0.18, 0.14, back, flick, 0.066)],
    [1.59, pose(0.13, 0.69, 0.28, 0.16, down, sweep, 0.055)],
    [2.22, pose(0.19, 0.35, 0.34, 0.1, bend, point, 0.04)],
    [2.57, pose(0.042, -0.38, -0.14, -0.11, flick, spread, -0.056)],
    [2.86, pose(0.046, -0.42, -0.095, -0.13, sky, tip, -0.037)],
    [3.54, idle],
  ],
  mosaic: [
    [0, idle],
    [0.6, close],
    [1.21, pose(0.07, -0.3, -0.12, -0.04, tip, sky)],
    [2.26, pose(0.04, -0.56, -0.12, -0.19, sky, spread, -0.046)],
    [2.61, pose(0.18, 0.23, 0.32, 0.14, point, sweep, 0.042)],
    [2.81, pose(0.16, 0.47, 0.35, 0.13, brace, down)],
    [3.79, pose(0.047, 0.56, -0.13, 0.17, spread, sky, 0.053)],
    [4.14, pose(0.14, -0.21, 0.27, -0.11, sweep, point, -0.039)],
    [4.41, turnPage],
    [5.32, pose(0.056, -0.05, -0.17, 0, sky, sky)],
    [5.63, gather],
    [5.86, close],
    [6.48, open],
    [7.0, lift],
    [7.28, drop],
    [7.55, pose(0.235, 0.24, 0.47, 0.07, down, point)],
    [8.09, welcome],
    [8.72, idle],
  ],
  intro: [
    [0, welcome],
    [0.97, idle],
    [1.56, turnPage],
    [2.13, high],
    [2.62, call],
    [3.16, pose(0.051, -0.2, 0.03, -0.11, read, bend)],
    [4.13, welcome],
    [4.61, gather],
    [5.15, open],
    [5.94, high],
    [6.51, plant],
    [7.04, close],
    [7.66, call],
    [8.4, idle],
  ],
  jump: [
    [0, idle],
    [0.165, gather],
    [0.436, fly],
    [0.73, open],
    [0.933, close],
    [1.08, idle],
  ],
  hare: [
    [0, idle],
    [0.27, turnPage],
    [0.65, high],
    [hare.beats[0], call],
    [1.36, turnPage],
    [1.68, pose(0.06, -0.18, -0.03, -0.09, sky, draw)],
    [hare.beats[1], pose(0.082, -0.43, 0.15, -0.13, flick, read, -0.044)],
    [2.24, gather],
    [2.57, lift],
    [hare.beats[2], drop],
    [2.97, close],
    [hare.length, idle],
  ],
  quill: [
    [0, idle],
    [0.36, turnPage],
    [0.917, pose(0.107, -0.81, 0.05, 0.12, draw, spread, -0.063)],
    [quill.beats[0], pose(0.13, 0.62, 0.21, -0.16, back, draw, 0.056)],
    [1.39, pose(0.17, 0.8, 0.25, -0.18, back, sweep, 0.064)],
    [1.87, high],
    [quill.beats[1], plant],
    [2.5, close],
    [quill.length, idle],
  ],
  fold: [
    [0, idle],
    [0.432, gather],
    [1.14, open],
    [1.31, pose(0.085, 0.19, -0.18, -0.106, spread, sky, -0.044)],
    [fold.beats[0], gather],
    [1.7, drop],
    [2.12, pose(0.12, -0.32, -0.017, 0.104, bend, sky)],
    [2.46, turnPage],
    [fold.beats[1], open],
    [2.92, pose(0.08, 0.3, -0.06, -0.08, sweep, spread, 0.052)],
    [fold.length, idle],
  ],
  keep: [
    [0, idle],
    [0.36, close],
    [0.77, pose(0.223, -0.38, 0.32, 0.09, brace, brace, -0.046)],
    [1.088, gather],
    [keep.beats[0], lift],
    [1.57, open],
    [2.03, high],
    [2.21, pose(0.097, -0.42, -0.24, -0.174, spread, sky, -0.044)],
    [keep.beats[1], plant],
    [2.62, close],
    [keep.length, idle],
  ],
  whale: [
    [0, idle],
    [0.48, turnPage],
    [1.19, pose(0.078, -0.47, -0.09, 0.18, bend, sky)],
    [1.73, open],
    [2.51, pose(0.119, -0.89, -0.17, 0.2, draw, spread)],
    [whale.beats[0], call],
    [3.34, plant],
    [3.813, turnPage],
    [4.49, pose(0.115, 0.86, -0.061, -0.149, spread, draw)],
    [whale.beats[1], pose(0.136, -0.48, 0.139, 0.16, flick, back, -0.036)],
    [5.63, fly],
    [6.18, drop],
    [6.5, close],
    [whale.length, idle],
  ],
  // The right hand writes and conducts. The left hand carries Lapin.
  final: [
    [0, idle],
    [0.47, pose(0.078, -0.38, 0.131, -0.081, read, draw, -0.032)],
    [1.07, pose(0.062, -0.58, 0.152, -0.103, read, bend, -0.018)],
    [1.62, pose(0.049, -0.14, 0.015, -0.075, read, flick)],
    [2.57, pose(0.036, 0.32, -0.18, 0.135, tip, sky)],
    [3.28, pose(0.051, 0.45, -0.145, 0.153, read, spread)],
    [4.31, pose(0.063, -0.47, 0.03, -0.116, read, draw)],
    [4.91, pose(0.047, -0.33, -0.06, -0.114, read, flick)],
    [final.beats[0], pose(0.066, 0.4, 0.091, 0.084, read, sweep)],
    [5.66, pose(0.046, 0.67, 0.021, 0.141, tip, spread)],
    [6.63, pose(0.042, 0.65, -0.083, 0.102, read, tip)],
    [final.beats[1], pose(0.071, -0.33, 0.07, -0.108, read, draw)],
    [7.69, pose(0.069, -0.55, 0.099, -0.125, tip, draw)],
    [8.84, pose(0.047, -0.21, -0.113, 0.028, read, sky)],
    [9.31, pose(0.042, -0.073, -0.117, 0.048, read, sky)],
    [final.beats[2], pose(0.055, 0.22, 0.074, 0.083, read, flick)],
    [9.91, pose(0.064, 0.36, 0.097, 0.096, tip, point)],
    [10.96, pose(0.046, 0.22, -0.092, 0.055, tip, bend)],
    [11.42, pose(0.041, 0.15, -0.111, 0.003, read, bend)],
    [final.beats[3], pose(0.065, -0.34, 0.073, -0.089, read, point)],
    [12.05, pose(0.074, -0.4, 0.118, -0.121, read, draw)],
    [12.88, pose(0.048, -0.25, -0.043, -0.062, tip, flick)],
    [13.78, pose(0.041, 0.04, -0.144, 0.01, spread, spread)],
    [14.53, pose(0.048, 0.097, -0.12, 0.04, spread, sky)],
    [final.beats[4], pose(0.063, 0.19, 0.06, 0.065, tip, sweep)],
    [15.36, pose(0.072, 0.29, 0.084, 0.087, read, down)],
    [16.52, pose(0.057, -0.52, 0.144, -0.08, read, draw)],
    [17.16, pose(0.045, -0.55, 0.091, -0.088, read, bend)],
    [17.42, pose(0.045, -0.55, 0.091, -0.088, read, bend)],
    [final.beats[5], pose(0.066, -0.47, 0.144, -0.068, read, draw)],
    [17.99, pose(0.085, -0.28, 0.152, 0.04, read, brace)],
    [18.94, pose(0.09, -0.15, 0.062, 0.08, read, down)],
    [19.43, pose(0.12, -0.23, 0.127, 0.053, read, down, 0.029)],
    [final.length, idle],
  ],
  broken: [
    [0, idle],
    [0.19, open],
    [0.55, pose(0.292, -0.416, 0.45, 0.17, down, brace)],
    [1.95, close],
    [2.56, gather],
    [2.75, idle],
  ],
  fall: [
    [0, idle],
    [0.24, pose(0.061, -0.18, -0.215, -0.073, tip, back)],
    [0.52, pose(0.118, -0.1, -0.08, -0.097, spread, down, -0.037)],
    [0.798, pose(0.274, 0.108, 0.152, 0.092, brace, sweep, 0.041)],
    [1.14, pose(0.601, 0.032, 0.227, 0.011, loose, brace, 0.013)],
    [1.31, pose(0.642, 0.023, 0.363, -0.034, loose, loose)],
    [1.54, pose(0.618, 0.008, 0.261, -0.036, loose, loose)],
    [2.16, knees],
  ],
}

const { PI, exp, max, sqrt, abs } = Math
export function witch(scene, model) {
  const root = new T.Group()
  root.name = 'Nemi'
  root.add(model)
  scene.add(root)
  const dye = paint(model, 1.24)
  const expression=portrait(model)
  const tome = grimoire(root)
  const book = new V(),
    anchor = new V()
  const bones = {},
    sides = [],
    Q = T.Quaternion,
    inv = new Q(),
    rot = new Q(),
    body = new Q(),
    e = new T.Euler()
  const wrist = new Q(),
    pending = new Q(),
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
    right = new V(),
    left = new V()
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
    sides.push({ s, leg, shin, ankle, arm, fore, hand, fingers, yaw: 0, neutral })
  }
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
  const play = posePlayer(tracks, idle, welcome, [4, 7, 12, 15], 0.152)
  const pivot = footwork(sides, { threshold: 0.26, duration: 0.192, height: 0.051, shift: 0.033 })
  let previous,
    lastTime = 0
  function animate(f, hide) {
    const a = f.cast,
      flight = f.flightPlan,
      won = f.state === 'won',
      broken = f.open > 0
    const id = won ? 'fall' : f.state === 'intro' ? 'intro' : broken ? 'broken' : flight ? 'jump' : a?.id
    const t = won ? f.result : f.open ? 2.75 - f.open : (flight?.t ?? a?.t ?? f.intro),
      time = f.clock
    const reset = previous !== f || time < lastTime,
      dt = reset ? 0 : time - lastTime
    previous = f
    lastTime = time
    const P = play(f, id, t)
    const [dip, yaw, pitch] = P

    const leap = flight ? arcHeight(t, 0.168, 0.86) : id === 'intro' ? arcHeight(t, 4.58, 6.51) : 0
    const hover =
      id === 'mosaic'
        ? smooth(0.7, 1.86, t) * (1 - smooth(6.86, 7.28, t))
        : id === 'whale'
          ? smooth(0.45, 1.65, t) * (1 - smooth(5.18, 5.89, t))
          : id === 'final'
            ? smooth(1.24, 3.18, t) * (1 - smooth(17.66, 19.38, t))
            : 0
    const pirouette = id === 'intro' ? smooth(4.63, 5.64, t) : 0
    const fall = won ? smooth(.42,1.135,t) : 0
    const sunk = won ? smooth(1.09,2.1,t) : 0
    const idleWeight=1-fall
    const { air, height, spin } = landMotion(
      id,
      dt,
      reset,
      leap * (flight ? 1.08 : 0.92) +
        hover *
          ((id === 'final' ? 1.21 + 1.56 * smooth(11.85, 13.83, t) + 0.17 * sin(t * 1.84) : 1.72) +
            0.08 * sin(time * 4.1)),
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
    dye.rim.value = 0.23 * hover + 0.32 * beat
    expression(f)
    root.visible = !hide
    root.rotation.y = 0
    root.position.y = 0
    root.updateMatrixWorld(true)
    const pelvis = bones.Hips
    pelvis.position.copy(pelvis.start)
    pelvis.position.x += P[20] + stance.x + idleWeight * (.012 * sin(1.71 * time) - .167 * bank)
    pelvis.position.y -= stance.y + dip + 0.006 * (1 - fall) * sin(2.6 * time)
    // After contact, the pelvis rocks back on the arc of the thighs.
    // The knees are the pivots now, not the soles of the boots.
    const seat = won ? smooth(.95,1.14,t) : 0
    const hingeZ=.17
    const kneeY=.019-.0023*sunk
    const hipToKnee = Math.min(.375,.983-dip-kneeY)
    pelvis.position.z += (won?smooth(.82,1.125,t):0)*(hingeZ+.009-sqrt(max(0,.4**2-hipToKnee**2))-pelvis.position.z)
    pelvis.parent.worldToLocal(pelvis.position)
    orient(pelvis, pitch * 0.16, yaw * 0.28, bank * 0.32)
    orient(bones.Spine02, pitch * 0.42, yaw * 0.51, bank * 0.5)
    orient(bones.Spine01, pitch * 0.71 - recoil * 0.11, yaw * 0.81, bank * 0.76)
    body.setFromEuler(e.set(pitch + idleWeight * 0.018 * sin(time * 2.6) - recoil * 0.19, yaw, bank, 'YXZ'))
    set(bones.Spine, rot.copy(body).multiply(bones.Spine.bind))
    orient(bones.neck, 0.63 * pitch, 0.47 * yaw, 0.46 * bank)
    orient(
      bones.Head,
      (id === 'intro' ? 0.16 * (1 - smooth(1.84, 2.77, t)) : 0.017) +
        pitch * 0.38 +
        0.163 * fall + .205*sunk +
        idleWeight * 0.033 * sin(time * 1.91) -
        0.135 * recoil,
      yaw * 0.19 + idleWeight * 0.06 * sin(1.5 * time),
      bank * 0.34 - 0.024 + idleWeight * 0.034 * cos(time * 2),
    )
    for (const l of sides) {
      const { s, arm, fore, hand, ankle, leg, shin } = l
      const lift = l.lift,
        heading = turn(stance.yaw, l.yaw, 1) - stance.yaw
      leg.getWorldPosition(hip)
      const bendFoot=won?smooth(s<0?.49:.61,s<0?1.03:1.13,t):0
      const rollFoot=2.36*bendFoot
      // Two extreme vertices on each shoe trace the toe as it rolls under.
      const toeHeight=.00035*bendFoot+max(
        ankle.start.y*cos(rollFoot)+.233*sin(rollFoot),
        (s>0?.119:.114)*cos(rollFoot)+(s>0?.219:.22)*sin(rollFoot)
      )
      const restZ=s*.1-.016
      const groundZ=hingeZ-shin.len
      foot.set(
        s*(.167-.062*tuck-.015*bendFoot),
        toeHeight+tuck*(s>0?.13:.37)+lift+.006*sin(PI*bendFoot),
        restZ+(groundZ-restZ)*bendFoot-tuck*(s<0?.24:0)
      ).applyAxisAngle(up,heading*(1-fall))
      v.subVectors(foot, hip)
      const length = clamp(v.length(), 0.045, leg.len + shin.len - 0.00001)
      const mid = (leg.len * leg.len - shin.len * shin.len + length * length) / (2 * length)
      v.normalize()
      forward.set((.36-.338*fall)*s,0,1).applyAxisAngle(up,heading*(1-fall))
      forward.addScaledVector(v, -v.dot(forward)).normalize()
      knee
        .copy(hip)
        .addScaledVector(v, mid)
        .addScaledVector(forward, sqrt(max(0, leg.len ** 2 - mid ** 2)))
      if(seat>0){
        // Lock the knee once the cloth touches the floor. The two thigh
        // lengths differ slightly, so solve the forward reach per side.
        const x=.136*s
        const z=hip.z+sqrt(max(.0135,leg.len**2-(hip.y-kneeY)**2-(hip.x-x)**2))
        knee.lerp(forward.set(x,kneeY,z),seat)
        // Project the blended thigh back onto its fixed-length arc. Solve
        // the shin from the actual joint so the boot stays at floor height.
        v.subVectors(knee,hip).setLength(leg.len)
        knee.copy(hip).add(v)
        foot.z=knee.z-sqrt(max(.0001,shin.len**2-(foot.y-knee.y)**2-(foot.x-knee.x)**2))
      }
      aim(leg, v.subVectors(knee, hip))
      aim(shin, v.subVectors(foot, knee))
      orient(ankle, .66 * tuck + rollFoot, (heading+s*.18)*(1-fall), 0)
      const i = s > 0 ? 4 : 12
      upper.set(s * P[i], P[i + 1] + idleWeight * 0.016 * sin(2.47 * time), P[i + 2]).normalize()
      foreDir.set(s * P[i + 3], P[i + 4] + idleWeight * 0.021 * sin(time * 2 + s), P[i + 5]).normalize()
      upperFrame.setFromUnitVectors(arm.axis, upper)
      set(arm, rot.copy(body).multiply(upperFrame).multiply(arm.bind))

      // Roll the glove around its own axis. An independent elbow frame
      // maintains the volume of the upper arm during a mirrored sweep.
      elbow.setFromUnitVectors(upper, foreDir).multiply(upperFrame)
      const roll = P[i + 6] + idleWeight * 0.033 * sin(2 * time + s)
      wrist
        .copy(body)
        .multiply(rot.setFromUnitVectors(zAxis, foreDir))
        .multiply(bend.setFromAxisAngle(zAxis, s * roll))
        .multiply(l.neutral)
      set(fore, rot.copy(body).multiply(elbow).slerp(wrist, 0.54).multiply(fore.bind))

      pending.copy(hand.quaternion)
      set(hand, rot.copy(wrist).multiply(hand.bind))
      if (!reset) {
        hand.quaternion.copy(pending.rotateTowards(hand.quaternion, dt * 9.41))
        hand.updateWorldMatrix(false, false)
        hand.getWorldQuaternion(wrist).multiply(rot.copy(hand.bind).invert())
      }
      dir.set(s, 0, 0).applyQuaternion(wrist)
      for (const { b, q, j, i: k } of l.fingers) {
        const curl = P[i + 7] + idleWeight * 0.028 * sin(2.7 * time - j * 0.38 - k * 0.17)
        const amount =
          j === 0
            ? 0.087 + 0.31 * curl
            : (0.07 + 0.027 * j + curl * (0.73 + 0.086 * j)) * (k === 1 ? 0.94 : k === 2 ? 1 : 0.64)
        // Meshy digits run along local Y. Convert the bend from bind space.
        bend.setFromEuler(
          e.set(
            0,
            k === 1 ? s * (j === 0 ? curl * 0.49 : (j - 2.3) * (0.055 - 0.05 * curl)) : 0,
            -s * amount,
            'YZX',
          ),
        )
        b.quaternion.copy(q).multiply(rot.copy(b.bind).invert().multiply(bend).multiply(b.bind))
      }
      hand.getWorldPosition(v)
      const point = s === 1 ? left : right
      point.copy(v).addScaledVector(dir, 0.105)
    }
    // Lapin floats a palm above the hand. Shift the spine to the outside
    // during cross-body casts so the two covers clear the sleeves and bangs.
    anchor.copy(left)
    anchor.x = max(0.425, left.x + 0.05)
    anchor.y += 0.155 + 0.029 * sin(time * 3.4) + 0.069 * beat
    anchor.z = max(0.235, left.z + 0.087)
    const o = tome.group
    o.position.lerp(anchor, reset ? 1 : 1 - exp(-dt * 19))
    o.rotation.set(
      0.48 + 0.1 * sin(time * 2) - 0.24 * beat,
      -0.49 + 0.55 * yaw,
      0.07 * cos(time * 3) + bank,
      'YXZ',
    )
    const closeBook = won
      ? smooth(0.21, 1.19, t)
      : id === 'intro'
        ? (1 - smooth(1.31, 1.69, t)) * 0.92
        : 0
    const shut = id === 'final' ? 0.96 * smooth(17.29, 17.52, t) * (1 - smooth(18.81, 19.76, t)) : 0
    const stamp = id === 'mosaic' ? 0.79 * beat : id === 'starpost' ? 0.44 * beat : 0
    tome.update(time, beat, closeBook + stamp + shut)
    o.scale.setScalar(.932*(1-fall))
    o.visible=fall<.998
    root.rotation.y = stance.yaw + spin
    root.position.y = height
    root.updateMatrixWorld(true)
    bones.Head.getWorldPosition(focus)
    focus.y += 0.062
    o.localToWorld(book.set(0, 0.05, 0))
    right.applyMatrix4(root.matrixWorld)
  }
  return { root, animate, focus, book, right }
}
