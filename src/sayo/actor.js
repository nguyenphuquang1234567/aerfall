import { acting as actingTracks } from './acting'
import { arcHeight, footwork, landing, posePlayer } from '../rift/motion.js'
import * as T from 'three'
import { V, paint, TAU, surface, mesh } from '../mesh'
import { clamp, smooth, turn } from '../combat'
import { eyes } from './eyes'
import { mantle } from './mantle'
const { sin, cos, PI, exp, max, min, sqrt, abs } = Math
// A low guard and asymmetric silhouettes. Directions are in chest space.
// Each arm has upper and lower direction, flexion, curl and pronation.
const slack = [0.23, -1, -0.28, 0.26, -0.93, 0.24, 0.05, 0.47, -0.98],
  back = [0.81, -0.56, -0.62, 0.92, -0.28, 0.01, 0.13, 0.25, -0.81],
  guard = [0.42, -0.91, 0.23, -0.67, 0.24, 0.93, 0.15, 0.81, -1.5],
  wind = [0.47, -0.91, -0.54, -0.56, -0.16, 0.87, 0.1, 0.84, -1.79],
  high = [0.74, 0.85, 0.21, -0.24, 0.93, 0.46, -0.08, 0.83, -1.31],
  fan = [1, 0.17, 0.02, 1, -0.21, 0.32, -0.16, 0.13, -0.95],
  cut = [0.48, -0.21, 0.92, -0.69, 0.2, 1, 0.07, 0.86, -0.51],
  thrust = [0.27, -0.16, 0.95, -0.17, 0.07, 1, -0.13, 0.49, -1.36],
  mark = [0.36, -0.92, 0.51, -0.57, 0.89, 0.49, 0.09, 0.33, -1.64],
  pin = [0.46, -0.91, 0.26, -0.11, -0.83, 0.71, 0.07, 0.63, -1.39],
  cast = [0.71, 0.46, 0.41, 0.71, 0.81, 0.39, 0.16, 0.1, -1.17]
const pose = (y, twist, lean, roll, l, r) => [
  y,
  twist,
  lean,
  roll,
  ...l.slice(0, 8),
  ...r.slice(0, 8),
  l[8],
  r[8],
]
const ready = pose(
    0.061,
    -0.32,
    0.09,
    -0.054,
    slack,
    [0.56, -0.9, -0.08, 0.51, -0.39, 0.85, -0.07, 0.36, -1.03],
  ),
  rest = pose(0.113, -0.65, 0.21, -0.06, wind, back),
  load = pose(0.275, -0.96, 0.47, -0.16, guard, wind),
  rush = pose(0.18, -0.49, 0.67, -0.17, thrust, back),
  strike = pose(0.096, 0.84, 0.19, 0.147, back, cut),
  finish = pose(0.181, 1.02, 0.34, 0.16, wind, fan),
  kneel = pose(0.428, -0.26, 0.82, 0.08, pin, back),
  oath = pose(0.068, -0.13, 0.053, 0.031, wind, mark),
  wings = pose(0.071, 0.17, -0.12, 0.05, fan, cast),
  fold = pose(0.151, -0.14, 0.23, 0.04, guard, guard),
  falling = pose(0.16, 0.47, 0.51, 0.18, slack, pin)
const book = {
  knot: [
    [0, rest],
    [0.29, pose(0.074, -0.12, 0.04, 0.06, cast, wind)],
    [0.79, pose(0.154, 0.62, 0.19, 0.1, fan, guard)],
    [1.13, pose(0.223, 0.86, 0.34, 0.16, back, mark)],
    [1.34, pose(0.116, -0.54, 0.29, -0.12, cut, back)],
    [1.49, pose(0.19, -0.91, 0.35, -0.18, thrust, wind)],
    [1.82, pose(0.084, -0.66, 0.08, -0.09, guard, cast)],
    [2.32, pose(0.257, -0.94, 0.5, -0.13, guard, wind)],
    [2.55, pose(0.122, 0.63, 0.16, 0.13, back, thrust)],
    [2.74, finish],
    [3.46, rest],
  ],
  moonfall: [
    [0, rest],
    [0.51, pose(0.28, 0.06, 0.45, 0.01, pin, guard)],
    [1.25, pose(0.05, -0.68, -0.13, -0.12, mark, high)],
    [1.96, pose(0.09, -0.93, 0.09, -0.17, guard, high)],
    [2.24, strike],
    [2.52, finish],
    [3.34, pose(0.14, 0.96, 0.22, 0.12, high, wind)],
    [3.67, pose(0.12, -0.8, 0.25, -0.14, cut, back)],
    [3.92, pose(0.17, -1, 0.3, -0.17, fan, wind)],
    [4.69, pose(0.047, -0.25, -0.13, -0.06, high, high)],
    [5.02, pose(0.21, 0.48, 0.47, 0.13, slack, pin)],
    [5.36, pose(0.2, 0.75, 0.28, 0.13, back, guard)],
    [6.04, pose(0.079, 0.05, -0.06, 0, fan, fan)],
    [6.41, pose(0.09, -0.26, 0.09, -0.08, cast, cast)],
    [6.66, pose(0.32, -0.04, 0.58, 0, cut, cut)],
    [6.9, kneel],
    [7.61, oath],
    [8.24, rest],
  ],
  intro: [
    [0, ready],
    [0.94, pose(0.068, -0.89, 0.16, -0.1, wind, slack)],
    [1.84, rest],
    [2.38, fold],
    [2.89, pose(0.096, -0.42, 0.05, 0.04, slack, fan)],
    [3.62, ready],
    [4.51, oath],
    [5.14, load],
    [5.62, strike],
    [5.94, finish],
    [6.35, rush],
    [6.71, kneel],
    [7.23, load],
    [8.4, rest],
  ],
  jump: [
    [0, rest],
    [0.17, load],
    [0.36, rush],
    [0.57, falling],
    [0.65, kneel],
    [0.8, rest],
  ],
  sever: [
    [0, rest],
    [0.55, fold],
    [0.83, load],
    [0.91, rush],
    [1.14, strike],
    [1.36, finish],
    [1.85, pose(0.13, 0.22, 0.13, -0.1, mark, fan)],
    [2.04, fold],
    [2.39, ready],
    [2.88, rest],
  ],
  rake: [
    [0, rest],
    [0.48, pose(0.143, -0.69, 0.09, 0.06, guard, high)],
    [0.74, load],
    [0.94, strike],
    [1.14, finish],
    [1.37, pose(0.18, 0.58, 0.33, 0.03, wind, guard)],
    [1.69, pose(0.126, -0.35, 0.13, -0.08, cast, guard)],
    [1.86, pose(0.244, -0.82, 0.51, -0.21, cut, back)],
    [2.17, kneel],
    [2.62, rest],
  ],
  wire: [
    [0, rest],
    [0.6, oath],
    [1.16, fold],
    [1.4, pose(0.126, -0.27, 0.12, 0.1, fan, fan)],
    [1.98, wings],
    [2.41, pose(0.056, 0.56, -0.13, 0.09, cast, slack)],
    [2.85, pose(0.124, 0.74, 0.19, 0.16, fan, wind)],
    [3.03, pose(0.27, -0.5, 0.51, -0.11, cut, guard)],
    [3.29, load],
    [3.68, rest],
  ],
  dive: [
    [0, rest],
    [0.43, kneel],
    [0.56, load],
    [0.89, pose(0.09, 0.4, -0.16, 0.14, back, high)],
    [1.28, pose(0.11, 0.84, 0.05, 0.16, guard, high)],
    [1.56, kneel],
    [1.86, pose(0.39, -0.41, 0.72, 0.2, pin, fan)],
    [2.13, finish],
    [2.98, ready],
    [3.91, rest],
  ],
  murder: [
    [0, rest],
    [0.73, fold],
    [1.47, pose(0.05, -0.43, -0.09, -0.1, wind, high)],
    [1.89, pose(0.216, 0.62, 0.35, 0.12, back, thrust)],
    [2.65, wings],
    [3.57, pose(0.087, 0.56, -0.07, 0.07, high, fan)],
    [3.89, pose(0.199, -0.64, 0.32, -0.1, thrust, back)],
    [4.82, oath],
    [5.64, pose(0.049, 0.16, -0.2, 0, high, high)],
    [5.94, pose(0.27, -0.21, 0.39, 0.13, slack, pin)],
    [6.81, fold],
    [7.8, wings],
    [8.14, kneel],
    [8.52, load],
    [9.38, rest],
  ],
  ...actingTracks(pose, rest),
  broken: [
    [0, rest],
    [0.21, falling],
    [0.55, kneel],
    [1.94, pose(0.35, -0.24, 0.63, 0.12, pin, slack)],
    [2.59, load],
    [2.75, rest],
  ],
  fall: [
    [0, rest],
    [0.37, pose(0.134, 0.35, -0.19, 0.21, fan, slack)],
    [0.86, falling],
    [1.42, pose(0.646, -0.26, 0.5, 0.08, pin, back)],
    [2.49, pose(0.638, 0.1, 0.87, 0.24, pin, slack)],
  ],
}
export function assassin(scene, model, print = false) {
  const root = new T.Group()
  root.name = print ? 'Ink double' : 'Sayo'
  scene.add(root)
  root.add(model)

  const dye = paint(model, 1.32),
    expression = eyes(model)
  // The T3 bind pose, glove weights and both index chains are fitted at pack time.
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
  const palm = new V(),
    focus = new V(),
    right = new V(),
    tip = new V(),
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

  const silk = mantle(root, bones)
  const moons = sides.map(({ s }) => {
    const shape = surface(42, 10, (u, v) => {
      const t = u * 4.53 - 2.24,
        w = sin(PI * u) ** 0.68,
        r = 0.284 + w * (0.043 * cos(TAU * v) + 0.023)
      const gold = v < 0.18 || v > 0.82
      const color = new T.Color(gold ? 0xf6eada : v < 0.39 || v > 0.61 ? 0x5596c9 : 0x421127)
      return [s * (0.096 + r * cos(t)), 0.015 + r * sin(t), 0.014 * w * sin(TAU * v), color]
    })
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.24,
      roughness: 0.23,
      side: T.DoubleSide,
    })
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    outgoingLight=mix(outgoingLight,diffuseColor.rgb,.65)+vec3(.51,.65,.8)*edge;
    #include <opaque_fragment>`,
      )
    }
    const obj = mesh(shape, mat, root)
    obj.name = s > 0 ? 'Waxing' : 'Waning'
    return obj
  })
  const landMotion = landing()
  const play = posePlayer(book, rest, ready, [4, 7, 12, 15], 0.13)
  const pivot = footwork(sides, { threshold: 0.23, duration: 0.17, height: 0.048, shift: 0.031 })
  let previous,
    lastTime = 0
  function animate(f, hide) {
    const a = f.cast ?? f.lastStroke,
      flight = f.flightPlan,
      won = f.state === 'won',
      broken = f.open > 0
    const acting = a?.id === 'alibi'
    const id = print
      ? 'accomplice'
      : won
        ? 'fall'
        : f.state === 'intro'
          ? 'intro'
          : broken
            ? 'broken'
            : flight
              ? 'jump'
              : a?.id
    const t = won ? f.result : f.open ? 2.75 - f.open : (flight?.t ?? a?.t ?? f.intro),
      time = f.clock
    const reset = previous !== f || time < lastTime,
      dt = reset ? 0 : time - lastTime
    previous = f
    lastTime = time
    const P = play(f, acting && a.side < 0 ? id + 'Reverse' : id, t)
    const [dip, yaw, pitch] = P
    const leap = flight
      ? arcHeight(t, 0.17, 0.59)
      : id === 'sever'
        ? arcHeight(t, 0.84, 1.14)
        : id === 'dive'
          ? arcHeight(t, 0.55, 1.56)
          : id === 'rake'
            ? arcHeight(t, 1.37, 1.84)
            : id === 'intro'
              ? arcHeight(t, 5.36, 6.71)
              : 0
    const hover =
      id === 'moonfall'
        ? smooth(0.52, 1.44, t) * (1 - smooth(6.19, 6.66, t))
        : id === 'murder'
          ? smooth(0.9, 1.68, t) * (1 - smooth(7.75, 8.13, t))
          : 0
    const pirouette =
      id === 'moonfall'
        ? smooth(5.07, 6.58, t)
        : id === 'intro'
          ? smooth(5.41, 6.36, t)
          : id === 'dive'
            ? smooth(0.58, 1.39, t)
            : 0
    const fall = won ? smooth(0.6, 1.58, t) : 0,
      { air, height, spin } = landMotion(
        id,
        dt,
        reset,
        leap * (flight ? 0.52 : id === 'dive' ? 3.64 : id === 'intro' ? 1.1 : 0.23) + 2.18 * hover,
        max(leap, hover),
        pirouette * TAU,
      )
    // Clear the ground before folding the trailing knee, extend before landing.
    const tuck = air * air * (2 - air)
    const stance = pivot(print ? 0 : f.yaw, air, dt, reset)
    const bank = P[3] + stance.lean
    const push = a ? exp(-abs(a.t - a.beats[0]) * 8) : 0
    let beat = push
    if (a) for (let k = 1; k < a.beats.length; k++) beat = max(beat, exp(-abs(a.t - a.beats[k]) * 8))
    const hurt = time - f.hitAt,
      recoil = sin(19 * hurt) * exp(-hurt * 9)
    dye.flash.value = 0.56 * exp(-hurt * 22)
    const bowHead = acting && !print ? smooth(7.44, 7.93, t) * (1 - smooth(10.56, 11.46, t)) : 0
    dye.rim.value = acting ? 0.21 * beat + 0.11 * bowHead : 0
    expression(f)
    root.visible = !hide
    root.rotation.y = 0
    root.position.y = 0
    root.updateMatrixWorld(true)
    const pelvis = bones.Hips
    pelvis.position.copy(pelvis.start)
    pelvis.position.x += stance.x + 0.012 * sin(1.71 * time) - 0.167 * bank
    pelvis.position.y -= stance.y + dip + 0.006 * (1 - fall) * sin(2.6 * time)
    pelvis.position.z -= 0.015 * fall
    pelvis.parent.worldToLocal(pelvis.position)
    orient(pelvis, pitch * 0.16, yaw * 0.28, bank * 0.32)
    orient(bones.Spine02, pitch * 0.42, yaw * 0.51, bank * 0.5)
    orient(bones.Spine01, pitch * 0.71 - recoil * 0.11, yaw * 0.81, bank * 0.76)
    body.setFromEuler(e.set(pitch + 0.018 * sin(time * 2.6) - recoil * 0.19, yaw, bank, 'YXZ'))
    set(bones.Spine, rot.copy(body).multiply(bones.Spine.bind))
    orient(bones.neck, 0.63 * pitch, 0.47 * yaw, 0.46 * bank)
    orient(
      bones.Head,
      pitch * 0.33 + 0.31 * bowHead + 0.54 * fall + 0.033 * sin(time * 1.91) - 0.135 * recoil,
      yaw * 0.19 - 0.28 * bowHead + 0.06 * sin(1.5 * time),
      bank * 0.34 - 0.024 + 0.034 * cos(time * 2),
    )
    for (const l of sides) {
      const { s, arm, fore, hand, ankle, leg, shin } = l
      const lift = l.lift,
        heading = turn(stance.yaw, l.yaw, 1) - stance.yaw
      leg.getWorldPosition(hip)
      foot
        .set(
          s * (0.203 - 0.076 * tuck),
          ankle.start.y +
            tuck * (s > 0 ? 0.13 : 0.37) +
            lift +
            (s < 0 ? 0.022 * fall + 0.064 * sin(PI * fall) : 0),
          s * 0.179 - tuck * (s < 0 ? 0.24 : 0) - (s < 0 ? 0.28 : 0) * fall,
        )
        .applyAxisAngle(up, heading)
      v.subVectors(foot, hip)
      const length = clamp(v.length(), 0.045, leg.len + shin.len - 0.00001)
      const mid = (leg.len * leg.len - shin.len * shin.len + length * length) / (2 * length)
      v.normalize()
      forward.set(0.36 * s, s < 0 ? -1.5 * fall : 0, 1).applyAxisAngle(up, heading)
      forward.addScaledVector(v, -v.dot(forward)).normalize()
      knee
        .copy(hip)
        .addScaledVector(v, mid)
        .addScaledVector(forward, sqrt(max(0, leg.len ** 2 - mid ** 2)))
      aim(leg, v.subVectors(knee, hip))
      aim(shin, v.subVectors(foot, knee))
      orient(ankle, 0.66 * tuck + (s < 0 ? 1.52 : 0) * fall, heading + s * 0.18, 0)
      const i = s > 0 ? 4 : 12
      upper.set(s * P[i], P[i + 1] + 0.016 * sin(2.47 * time), P[i + 2]).normalize()
      foreDir.set(s * P[i + 3], P[i + 4] + 0.021 * sin(time * 2 + s), P[i + 5]).normalize()
      upperFrame.setFromUnitVectors(arm.axis, upper)
      set(arm, rot.copy(body).multiply(upperFrame).multiply(arm.bind))

      // Roll the glove around its own axis. An independent elbow frame
      // maintains the volume of the upper arm during a mirrored sweep.
      elbow.setFromUnitVectors(upper, foreDir).multiply(upperFrame)
      const roll = P[s > 0 ? 20 : 21] + 0.033 * sin(2 * time + s)
      wrist
        .copy(body)
        .multiply(rot.setFromUnitVectors(zAxis, foreDir))
        .multiply(bend.setFromAxisAngle(zAxis, s * roll))
        .multiply(l.neutral)
      set(fore, rot.copy(body).multiply(elbow).slerp(wrist, 0.54).multiply(fore.bind))
      wrist.multiply(bend.setFromAxisAngle(zAxis, -s * P[i + 6]))
      pending.copy(hand.quaternion)
      set(hand, rot.copy(wrist).multiply(hand.bind))
      if (!reset) {
        hand.quaternion.copy(pending.rotateTowards(hand.quaternion, dt * 9.41))
        hand.updateWorldMatrix(false, false)
        hand.getWorldQuaternion(wrist).multiply(rot.copy(hand.bind).invert())
      }
      dir.set(s, 0, 0).applyQuaternion(wrist)
      for (const { b, q, j, i: k } of l.fingers) {
        const curl = P[i + 7] + 0.028 * sin(2.7 * time - j * 0.38 - k * 0.17)
        const pinch =
          acting && !print && s < 0 && j === 1
            ? smooth(0, 0.23, t) * (1 - smooth(1.21, 1.47, t)) +
              smooth(10.18, 10.51, t) * (1 - smooth(10.53, 10.64, t))
            : 0
        const amount =
          j === 0
            ? 0.087 + 0.31 * curl
            : (1 - 0.91 * pinch) *
              (0.07 + 0.027 * j + curl * (0.73 + 0.086 * j)) *
              (k === 1 ? 0.94 : k === 2 ? 1 : 0.64)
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
      point.copy(v).addScaledVector(dir, 0.154)
      const o = moons[s === 1 ? 0 : 1]
      o.position.copy(point).addScaledVector(dir, 0.034)
      // Floating crescents follow the gloved hands, their facets track the horizon.
      const spread = clamp((Math.abs(point.x) - 0.23) / 0.56)
      o.position.x += s * (0.18 - 0.112 * spread)
      o.position.z += 0.092
      o.quaternion.setFromEuler(
        e.set(
          0.21 * sin(time * 1.61 + s) + P[i + 6],
          yaw * 0.48 - s * 0.38,
          s * (0.48 + 0.67 * beat + 0.24 * sin(time * 1.98 + s)),
          'YXZ',
        ),
      )
      const form =
        (f.state === 'intro' ? smooth(s === 1 ? 4.81 : 2.41, s === 1 ? 5.42 : 2.91, t) : 1) *
        (1 - smooth(0.19, 0.86, f.result))
      const show =
        !acting || print
          ? 1
          : 1 -
            smooth(0.01, 0.31, t) +
            smooth(2.21, 2.75, t) -
            smooth(7.24, 7.9, t) +
            smooth(12.25, 12.88, t)
      o.scale.setScalar(show * form * (s === 1 ? 0.63 : 0.89) * (1 + 0.28 * beat))
      o.material.emissive.setRGB(0.08 + 0.57 * beat, 0.033 + 0.16 * beat, 0.046 + 0.13 * beat)
    }
    root.rotation.y = stance.yaw + spin
    root.position.y = height
    root.updateMatrixWorld(true)
    bones.Head.getWorldPosition(focus)
    focus.y += 0.09
    moons[1].localToWorld(tip.set(-0.38, 0.021, 0))
    if (acting) {
      bones.RightHandIndex3.getWorldPosition(palm)
    }
    left.applyMatrix4(root.matrixWorld)
    right.applyMatrix4(root.matrixWorld)
    silk(
      time,
      air,
      beat + (acting ? 0.68 * smooth(7.4, 8.54, t) * (1 - smooth(11.41, 12.7, t)) : 0),
      bank,
      dt,
    )
  }
  return { root, animate, focus, tip, left, right, palm, moons }
}
