// Bake the last hit in the Queen's floor frame. The head, fringe, train,
// gloves and boots use the same skin and bind transforms as the combat rig.
import * as T from 'three'
import { phrase } from './phrase.mjs'
import { rollSleeves } from './wrists.mjs'
import { addClip, polishPose } from './bake.mjs'
import { queenScale } from '../../../src/ice/ascent.js'
import { sever, headDrop, bounce, firstKnee, lastKnee, chestDrop } from '../../../src/ice/ending.js'

const { sin, cos, sqrt, exp, PI, max, min } = Math
const deg = PI / 180
const v = (...a) => new T.Vector3(...a)
const q = () => new T.Quaternion()
const rot = (x = 0, y = 0, z = 0) => q().setFromEuler(new T.Euler(x * deg, y * deg, z * deg, 'YXZ'))
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
const unit = (a, b, t) => T.MathUtils.clamp((t - a) / (b - a), 0, 1)
const point = (o) => o.getWorldPosition(v())
const world = (o) => o.getWorldQuaternion(q())
const orient = (o, r) => o.quaternion.copy(world(o.parent).invert().multiply(r)).normalize()
const align = (o, p) => o.position.copy(o.parent.worldToLocal(p.clone()))
const tip = (o, d) =>
  o.quaternion
    .multiply(
      q().setFromUnitVectors(v(0, 1, 0), d.clone().normalize().applyQuaternion(world(o).invert())),
    )
    .normalize()
const throat = v(0, 1.439, 0.001)
const centre = v(0, 1.553, 0.006)
const sides = ['Left', 'Right']

// Thorax angle, yaw, bank and head turn. First she tries to straighten,
// then the shoulders recoil. After the knees land the torso hangs for a beat.
const trunk = phrase([
  [0, 3, 2, 0, -3, 0],
  [0.15, 25, 14, -8, 11, -12],
  [0.37, 12, 5, -4, -8, -9],
  [0.55, -4, -6, 3, -5, 2],
  [sever, -6, -7, 3, 0, 0],
  [0.74, -16, -22, 11, 0, 0],
  [1.03, -8, -13, 6, 0, 0],
  [1.21, -10, -10, 9, 0, 0],
  [1.46, 2, 4, -9, 0, 0],
  [firstKnee, 9, 8, -11, 0, 0],
  [lastKnee, 18, -5, 6, 0, 0],
  [1.77, 24, -12, 8, 0, 0],
  [1.99, 5, -6, 4, 0, 0],
  [2.18, 9, 2, 5, 0, 0],
  [2.4, 28, 10, 7, 0, 0],
  [2.61, 75, 4, 2, 0, 0],
  [chestDrop, 101, 3, -1, 0, 0],
  [2.73, 94, 2, -2, 0, 0],
  [2.83, 100, 1, -1, 0, 0],
  [3.16, 98.5, 1, -1, 0, 0],
])
// Arm directions in the lake frame. Wrists continue independently of
// the torso, and neither palm reaches the ice in time to break the fall.
const limp = phrase([
  [0, 29, 10, 18, 36, 0],
  [0.17, 18, 23, 13, 76, 0.44],
  [0.48, 28, -13, 25, 16, 0.62],
  [0.65, 21, -21, 26, -8, 0.38],
  [0.85, 47, -33, 34, -24, 0.1],
  [1.22, 17, -8, 17, 11, 0.28],
  [1.53, 42, -18, 47, -5, 0.14],
  [1.8, 24, 1, 18, 23, 0.12],
  [2.11, 12, -8, 19, 0, 0.21],
  [2.38, 24, -22, 32, -12, 0.17],
  [2.54, 39, -29, 55, -26, 0.13],
  [chestDrop, 48, -74, 72, -65, 0.05],
  [2.77, 49, -83, 75, -85, 0.07],
  [3.08, 47, -83, 74, -81, 0.06],
])

export function bakeFall(doc, scene, body, bones, b, bind) {
  const fps = 60,
    frames = [],
    paths = [],
    heads = []
  scene.position.set(0, 0, 0)
  scene.scale.setScalar(1)
  function reset() {
    for (let k = 0; k < bones.length; k++) {
      bones[k].quaternion.copy(bind[k].q)
      bones[k].position.copy(bind[k].p)
    }
  }
  reset()
  const rest = new Map(bones.map((o) => [o, { p: point(o), q: world(o) }]))
  const delta = (o, r) => orient(o, r.clone().multiply(rest.get(o).q))
  const socket = (o, p) => p.clone().sub(rest.get(o).p).applyQuaternion(rest.get(o).q.clone().invert())
  const collar = socket(b.Neck, throat)
  const origin = socket(b.Head, centre)
  const legs = sides.map((side, i) => {
    const thigh = b[side + 'UpLeg'],
      shin = b[side + 'Leg'],
      foot = b[side + 'Foot']
    const shoe = []
    const { position, skinIndex } = body.geometry.attributes
    for (let j = 0; j < position.count; j++) {
      const bone = bones[skinIndex.getX(j)]
      if (bone === foot || bone === b[side + 'ToeBase'])
        shoe.push(v().fromBufferAttribute(position, j).sub(point(foot)))
    }
    return { thigh, shin, foot, shoe, end: i ? lastKnee : firstKnee, sign: i ? -1 : 1 }
  })

  const locks = []
  for (const [j, name] of [
    ...Array.from({ length: 7 }, (_, i) => 'Hair' + i),
    'LeftLock',
    'RightLock',
  ].entries()) {
    const fringe = j >= 7
    const list = Array.from({ length: fringe ? 3 : 5 }, (_, k) => b[name + (k + 1)])
    const starts = list.map(point)
    starts.push(
      starts
        .at(-1)
        .clone()
        .add(
          starts
            .at(-1)
            .clone()
            .sub(starts.at(-2))
            .setLength(fringe ? 0.078 : 0.094),
        ),
    )
    locks.push({
      list,
      j,
      fringe,
      starts,
      old: starts.map((p) => p.clone()),
      pts: starts.map((p) => p.clone()),
    })
  }

  // Sweep the real crown against the ice as it turns. Only the rigid
  // cap participates in this support radius, the free lengths have their
  // own gravity, bending and floor contacts.
  const support = []
  for (const name of ['Head', 'Hair']) {
    const { position, skinIndex, skinWeight } = scene.getObjectByName(name).geometry.attributes
    for (let i = 0; i < position.count; i++) {
      if (bones[skinIndex.getX(i)] !== b.Head || skinWeight.getX(i) < 0.975) continue
      support.push(v().fromBufferAttribute(position, i).sub(centre))
    }
  }
  let start, startQ
  function skull(t) {
    if (t <= sever) {
      start = b.Head.localToWorld(origin.clone())
      startQ = world(b.Head)
      return
    }
    const u = unit(sever, headDrop, t),
      hop = unit(headDrop, bounce, t)
    const slide = 1 - (1 - unit(bounce, 2.33, t)) ** 2
    const settle = max(0, t - 2.19)
    const wobble = sin(24 * settle) * exp(-8 * settle)
    const spin = 1.11 * u + 0.24 * hop + 0.19 * slide + 0.109 * wobble
    const tilt = rot(-11 * u + 9 * slide, 27 * u - 31 * slide, -spin / deg).multiply(startQ)
    const axis = v(0, -1, 0).applyQuaternion(tilt.clone().invert())
    let radius = 0
    for (const p of support) radius = max(radius, p.dot(axis))
    const t0 = headDrop - sever
    const centreNow = v(
      start.x + 1.16 * u + 0.155 * sin(PI * u) + 0.173 * hop + 0.21 * slide,
      T.MathUtils.lerp(start.y, radius + 0.003, u) +
        5.21 * t0 * t0 * u * (1 - u) +
        0.263 * hop * (1 - hop),
      start.z + 0.64 * u + 0.106 * hop + 0.129 * slide,
    )
    orient(b.Head, tilt)
    align(b.Head, centreNow.sub(origin.clone().applyQuaternion(tilt)))
  }
  function hair(t) {
    const rotation = world(b.Head)
    const center = b.Head.localToWorld(origin.clone())
    for (const { j, list, pts, old, starts, fringe } of locks) {
      const pivot = starts[0].clone().sub(centre).applyQuaternion(rotation).add(center)
      const carry = pivot.clone().sub(pts[0])
      align(list[0], pivot)
      pts[0].copy(pivot)
      const fall = smooth(sever, headDrop, t)
      for (let i = 1; i < pts.length; i++) {
        const fraction = i / list.length
        const at = pts[i],
          last = pts[i - 1]
        const velocity = at
          .clone()
          .sub(old[i])
          .multiplyScalar(t > headDrop ? 0.82 : 0.917)
        old[i].copy(at)
        at.add(velocity).addScaledVector(carry, (0.37 - 0.31 * fraction) * fall)
        at.y -= 0.0031
        const def = starts[i].clone().sub(starts[i - 1])
        const length = def.length()
        const dir = def.clone().applyQuaternion(rotation)
        const flung = smooth(sever - 0.02, sever + 0.33, t)
        const spread = fringe ? (j === 7 ? 1 : -1) : (j - 3) / 3
        const sweep = smooth(0.84, 1.36, t)
        const train = v(
          -0.94 + 1.68 * sweep + 0.52 * spread,
          -0.82 + 0.78 * sweep,
          fringe ? 0.75 : -1.51 + 0.59 * spread,
        )
        dir.lerp(train.normalize().multiplyScalar(length), flung * (0.56 + 0.38 * fraction))
        const target = last.clone().add(dir.normalize().multiplyScalar(length))
        at.lerp(target, (0.19 - 0.078 * fraction) * (1 - 0.46 * fall))
        // Redirect a falling strand along the floor before a hard contact.
        // Without this turn the final projection can fold a lock backwards.
        const brush = 1 - smooth(0.0, 0.37, at.y)
        if (brush > 0) {
          const glide = v(0.64 + 0.57 * spread, 0.0, fringe ? 0.85 : -1.02).normalize()
          const tangent = last.clone().addScaledVector(glide, length)
          tangent.y = at.y
          at.lerp(tangent, 0.53 * brush)
        }
        const ground = (fringe ? 0.026 : 0.057) + 0.012 * sin(j * 2.1) ** 2
        for (let k = 0; k < 4; k++) {
          const away = at.clone().sub(center)
          if (away.length() < 0.15) at.copy(center).addScaledVector(away.normalize(), 0.15)
          if (at.y < ground) {
            at.y = ground
            old[i].lerp(at, 0.42)
          }
          at.sub(last).setLength(length).add(last)
        }
        const bone = list[i - 1]
        // Transport the orientation along the strand without a 180° roll
        // at a ground contact.
        const swing = q().setFromUnitVectors(
          def.clone().applyQuaternion(rotation).normalize(),
          at.clone().sub(last).normalize(),
        )
        delta(bone, swing.multiply(rotation))
      }
    }
  }
  const fallAngle = phrase([
    [0, 4],
    [0.2, 14],
    [0.61, 2],
    [0.87, -6],
    [1.21, -3],
    [1.5, 11],
    [1.7, 18],
    [1.86, 5],
    [2.16, 9],
    [2.37, 18],
    [2.59, 56],
    [chestDrop, 80],
    [2.71, 83],
    [2.78, 79],
    [2.92, 82],
    [3.2, 81],
  ])
  for (let frame = 0; frame <= fps * 4; frame++) {
    reset()
    const t = frame / fps
    const [chest, yaw, bank, nod, look] = trunk(t)
    const [pitch] = fallAngle(t)
    const prone = smooth(2.22, chestDrop, t)
    const load = smooth(1.17, 1.67, t)
    const recoil = sin(PI * unit(sever, 0.93, t))
    const thighs = []
    for (const { thigh, shin, foot, shoe, end, sign } of legs) {
      // Roll over the toe. Measure the rotated boot to find the ankle
      // height, then hinge around the knee once the kneecap hits the ice.
      const lose = unit(end - 0.46, end, t)
      const down = lose ** (sign < 0 ? 1.2 : 1.42)
      const spring = max(0, t - end)
      const thump = 0.022 * sin(31 * spring) * exp(-12 * spring)
      const kneeY = 0.056 + thump
      const lock = smooth(0.48, 1, down)
      const punt = sin(PI * unit(2.55, 2.98 + sign * 0.045, t))
      const ankle = rot(
        144 * down - 13 * punt + 3 * recoil,
        sign * (7 + 9 * down),
        sign * down * (7 + 9 * prone),
      )
      const up = v(0, -1, 0).applyQuaternion(ankle.clone().invert())
      let floor = 0
      for (const p of shoe) floor = max(floor, p.dot(up))
      const rise = Math.max(floor + 0.003, 0.046 * down) + punt * (0.12 + 0.04 * sign)
      const a = shin.position.length(),
        length = foot.position.length()
      const flex = 0.15 + 0.14 * sin(PI * unit(0.02, 0.55, t)) + 0.09 * recoil
      const heel = Math.acos(T.MathUtils.clamp((kneeY - rise) / length, -1, 1))
      const bend = flex + (heel - flex) * down
      const knee = rise + length * cos(bend)
      const fold = 0.13 + 0.38 * sin(PI * lose) + 0.13 * sin(PI * unit(0, 0.55, t))
      const tilt = T.MathUtils.lerp(-fold, (pitch - 24 * (1 - prone)) * deg, lock)
      thighs.push({
        thigh,
        shin,
        foot,
        sign,
        ankle,
        bend,
        knee,
        a,
        tilt,
        down,
        h: knee + a * cos(tilt),
        z: 0.01 + length * sin(bend) + a * sin(tilt),
      })
    }
    const [L, R] = thighs
    const drop = max(0, t - chestDrop)
    const land = exp(-16 * drop) * sin(35 * drop)
    const yShift = L.h + 0.016 * prone
    // The planted knee bears the weight before the second one folds.
    const pivot = v(-0.042 * recoil + 0.038 * (L.down - R.down), yShift, L.z)
    const pelvis = rot(pitch, yaw * 0.23, bank * 0.19 * (1 - load))
    delta(b.Hips, pelvis)
    const middle = b.LeftUpLeg.position
      .clone()
      .lerp(b.RightUpLeg.position, 0.5)
      .applyQuaternion(world(b.Hips))
    align(b.Hips, pivot.sub(middle))
    for (const { thigh, shin, foot, sign, ankle, bend, knee, a, tilt, down } of thighs) {
      const side = sign * (0.032 + 0.034 * down)
      const vY = T.MathUtils.clamp((knee - point(thigh).y) / a, -1, 1)
      const reach = -sin(tilt)
      const stagger = sign < 0 ? smooth(1.17, 1.39, t) * (1 - smooth(1.63, 1.72, t)) : 0
      const flex = Math.acos(T.MathUtils.clamp(-vY, 0.69, 1))
      tip(
        thigh,
        v(side, T.MathUtils.lerp(-cos(tilt), vY, stagger), T.MathUtils.lerp(reach, sin(flex), stagger)),
      )
      delta(shin, rot(0))
      tip(shin, v(0, -cos(bend), -sin(bend)))
      delta(foot, ankle)
    }
    // Split trunk flexion over all three lumbar links. Root action stays
    // in the pelvis to avoid a floating, rigid rotation about the feet.
    for (const [k, x] of [
      ['Spine', 0.36],
      ['Spine1', 0.68],
      ['Spine2', 1],
    ])
      delta(b[k], rot(pitch + (chest - pitch) * x, yaw * (0.23 + 0.77 * x), bank * x))
    delta(b.Neck, rot(chest + nod * 0.42, yaw + look * 0.4, bank))
    delta(b.Head, rot(chest + nod, yaw + look, bank))
    for (const [i, side] of sides.entries()) {
      const sign = i ? -1 : 1
      const palm = side + 'Hand',
        arm = b[side + 'Arm'],
        fore = b[side + 'ForeArm']
      const [a, p, h, l, flex] = limp(t - (i ? 0 : 0.052) * smooth(0, 0.38, t))
      const forward = smooth(2.39, 2.72, t)
      const axis = (out, lean) =>
        v(sign * sin(out * deg), -cos(out * deg) * cos(lean * deg), cos(out * deg) * sin(lean * deg))
      const drag = sign > 0
      const elbow = axis(a + sign * 6, p + sign * 6)
      const wrist = axis(h + sign * 3, l + sign * 12)
      elbow.lerp(drag ? v(0.76, -0.22 - 0.08 * land, -0.62) : v(-0.81, -0.24, 0.56), forward)
      wrist.lerp(drag ? v(0.44, -0.142, -0.89) : v(-0.09, -0.142, 0.99), forward)
      const turn = (o, d, roll) => {
        const r = q().setFromUnitVectors(v(sign, 0, 0), d.clone().normalize())
        delta(o, r.multiply(rot(roll * sign)))
        tip(o, d)
      }
      turn(arm, elbow, -5 - 25 * forward)
      turn(fore, wrist, 9 - 19 * forward)
      turn(b[palm], wrist.clone().add(v(0, -0.22 * (1 - forward), 0.07)), 18 - 32 * forward)
      for (const digit of ['Index', 'Middle', 'Ring', 'Pinky']) {
        for (let j = 1; j <= 3; j++) b[palm + digit + j].rotateZ(sign * (0.12 + flex * 0.84 + 0.08 * j))
      }
      const lag = 0.24 * sin(11 * t + sign) * exp(-0.11 * t)
      for (let j = 1; j <= 4; j++) {
        const sleeve = b[side + 'Sleeve' + j]
        delta(sleeve, rot(12 + lag * 45))
        const drape = v(sign * (0.25 + 0.12 * lag), -1, -0.26 - lag - 0.43 * recoil)
        drape.lerp(v(sign * 0.83, -0.04, -0.53), smooth(2.27, 2.68 + 0.024 * j, t))
        tip(sleeve, drape)
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6,
        side = sin(a),
        front = cos(a)
      const hem = b['Skirt' + String(i).padStart(2, '0') + '1']
      const flare = load * 0.11 + prone * 0.17
      const sweep = 0.065 * sin(t * 7 + front) + 0.14 * recoil + 0.19 * land
      const back = max(0, -front)
      const gather = load * (1 - prone)
      const flip = back * (gather * 24 - prone * 28)
      delta(
        hem,
        rot(pitch - (sweep * front) / deg + flip, side * 3, -bank * 0.31 + (side * (0.05 + flare)) / deg),
      )
      for (let j = 2; j <= 5; j++) {
        const panel = b['Skirt' + String(i).padStart(2, '0') + j]
        if (!panel) continue
        // The rear train unrolls over the calves. The shorter apron
        // wrinkles on contact and the two side panels fan out.
        const lag = smooth(2.47, 2.66 + 0.056 * j, t)
        const change = -lag * (j === 2 ? 13 : 8) + 9 * (prone - lag)
        delta(
          panel,
          rot(
            pitch - (sweep * front) / deg + flip + back * (gather * 7 + change),
            side * 11,
            side * (load * 11 + prone * 12),
          ),
        )
      }
    }
    skull(t)
    hair(t)
    const pack = (p) =>
      p
        .multiplyScalar(1000 * queenScale)
        .round()
        .toArray()
    paths.push(pack(b.Neck.localToWorld(collar.clone())))
    heads.push(pack(b.Head.localToWorld(origin.clone())))
    frames.push(bones.map((o) => ({ q: o.quaternion.clone(), p: o.position.clone() })))
  }
  polishPose(bones, frames, 1.05, (o) => /Sleeve|Skirt/.test(o.name), 0, true)
  // Preserve the rigid roots while distributing the tip impulse over
  // neighbouring samples. This keeps the scalp attached on the bounce.
  polishPose(bones, frames, 1.86, (o) => /^Hair|Lock/.test(o.name), 0, true)
  rollSleeves(bones, frames)
  addClip(doc, 'fallen', frames, bones, fps).setExtras({
    fall: { fps, paths, heads, collar: collar.toArray(), jaw: socket(b.Head, throat).toArray() },
  })
  reset()
  scene.scale.setScalar(queenScale)
}
