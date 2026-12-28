// Bake the last hit in the Queen's floor frame. The head, fringe, train,
// gloves and boots use the same skin and bind transforms as the combat rig.
import * as T from 'three'
import { kneel } from './fallKnees.mjs'
import { fallingHair } from './fallHair.mjs'
import { phrase } from './phrase.mjs'
import { rollSleeves } from './wrists.mjs'
import { addClip, polishPose } from './bake.mjs'
import { queenScale } from '../../../src/ice/ascent.js'
import { sever, headDrop, bounce, firstKnee, lastKnee, chestDrop } from '../../../src/ice/ending.js'

const { sin, cos, exp, PI, max } = Math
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
  [0.79, -18, -24, 12, 0, 0],
  [1.05, -10, -17, 6, 0, 0],
  [1.26, -4, -8, 2, 0, 0],
  [1.44, 7, 4, -8, 0, 0],
  [firstKnee, 14, 6, -13, 0, 0],
  [lastKnee, 24, -1, -5, 0, 0],
  [1.81, 29, -11, 5, 0, 0],
  [2.066, 19, -14, 11, 0, 0],
  [2.19, 21, -10, 10, 0, 0],
  [2.38, 36, 2, 6, 0, 0],
  [2.54, 65, 9, 2, 0, 0],
  [2.62, 88, 7, 1, 0, 0],
  [chestDrop, 104, 5, -2, 0, 0],
  [2.76, 98, 3, -3, 0, 0],
  [2.93, 101, 1, -2, 0, 0],
  [3.28, 100, 1, -1, 0, 0],
])
// Each arm swings from the shoulder under its own weight. The left
// trails behind the hip while the right unwinds along the ice.
// Upper arm spread and swing, forearm spread and swing, wrist, roll, curl.
const trail = phrase([
  [0, 28, 10, 19, 31, -7, 5, 0.08],
  [0.23, 21, 18, 8, 62, 14, 31, 0.43],
  [0.46, 31, -11, 17, 29, 16, 15, 0.52],
  [0.68, 25, -23, 22, -4, -10, 7, 0.32],
  [0.94, 49, -39, 36, -26, 7, -10, 0.09],
  [1.28, 24, -24, 17, -9, -8, 5, 0.23],
  [1.56, 37, -31, 30, -23, -14, 14, 0.08],
  [1.72, 31, -19, 38, -8, -9, 12, 0.09],
  [1.92, 14, -7, 24, 16, 9, 17, 0.18],
  [2.13, 21, -20, 12, -6, 11, 7, 0.23],
  [2.41, 34, -36, 26, -32, -12, -4, 0.12],
  [2.58, 43, -54, 35, -59, -15, -17, 0.08],
  [chestDrop, 51, -75, 32, -82, -7, -28, 0.08],
  [2.74, 53, -71, 28, -77, -3, -21, 0.16],
  [2.92, 49, -69, 23, -79, -6, -16, 0.14],
  [3.27, 47, -70, 21, -78, -5, -18, 0.13],
])
const reach = phrase([
  [0, 27, 8, 17, 32, -4, 7, 0.12],
  [0.21, 19, 32, -32, 88, -14, 36, 0.58],
  [0.43, 27, 31, -28, 67, -23, 25, 0.52],
  [0.66, 18, 34, -21, 61, -16, 14, 0.37],
  [0.91, 41, 14, 9, 42, -12, -2, 0.13],
  [1.21, 29, 20, 6, 51, -18, -11, 0.21],
  [1.46, 21, 29, -14, 56, -14, 2, 0.15],
  [1.72, 26, 44, -24, 74, -21, 21, 0.05],
  [1.91, 20, 37, -19, 51, -18, 29, 0.19],
  [2.13, 17, 31, -7, 41, -8, 22, 0.19],
  [2.34, 22, 39, 6, 56, -19, 8, 0.08],
  [2.51, 34, 23, 7, 47, -19, -6, 0.04],
  [2.61, 46, 47, 4, 69, -18, -12, 0.03],
  [chestDrop, 49, 69, 5, 80, -4, -17, 0.08],
  [2.73, 46, 68, 3, 82, 4, -23, 0.12],
  [2.89, 44, 70, -3, 80, 1, -15, 0.13],
  [3.17, 42, 71, -6, 79, 4, -12, 0.17],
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

  const knees = kneel(legs, b, { rot, delta, tip, align, point, world })
  const hair = fallingHair(b, centre, fps)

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
  const fallAngle = phrase([
    [0, 4],
    [0.2, 14],
    [0.61, 2],
    [0.87, -6],
    [1.18, -2],
    [1.38, 8],
    [firstKnee, 15],
    [1.71, 21],
    [1.94, 8],
    [2.14, 11],
    [2.34, 21],
    [2.53, 49],
    [2.62, 68],
    [chestDrop, 78],
    [2.725, 81],
    [2.85, 79],
    [3.12, 80],
  ])
  for (let frame = 0; frame <= fps * 4; frame++) {
    reset()
    const t = frame / fps
    const [chest, yaw, bank, nod, look] = trunk(t)
    const [pitch] = fallAngle(t)
    const prone = smooth(2.22, chestDrop, t)
    const load = smooth(1.17, 1.67, t)
    const recoil = sin(PI * unit(sever, 0.93, t))
    knees(t, pitch, yaw, bank)
    const drop = max(0, t - chestDrop)
    const land = exp(-16 * drop) * sin(35 * drop)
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
      const score = i ? reach : trail
      const [a, p, h, l, bend, roll] = score(t)
      const forward = smooth(2.32, 2.78, t)
      const axis = (out, lean) =>
        v(sign * sin(out * deg), -cos(out * deg) * cos(lean * deg), cos(out * deg) * sin(lean * deg))
      // The first sweep clears the train. Open the trailing shoulder a
      // little more as the left hip rolls under the ribs.
      const open = (1 - smooth(2.32, 2.54, t)) * (0.72 + 0.28 * smooth(0.22, 0.5, t))
      const flutter = smooth(0.35, 0.64, t) * (1 - smooth(0.86, 1.29, t))
      const avoid = smooth(1.52, 1.86, t) * (1 - smooth(2.14, 2.38, t))
      const out = i ? 3 * open : 15 * open + 8 * smooth(2.3, 2.61, t)
      const swing = i ? 0 : 16 * flutter
      const elbow = axis(
        a + open * (i ? 16 + 5 * flutter + 7 * sin(PI * smooth(1.08, 1.72, t)) : 17 + 22 * avoid),
        p + (i ? 0 : 31) * flutter,
      )
      const wrist = axis(h + out, l + swing)
      const shrug =
        -5 * sin(PI * smooth(0.12, 0.53, t)) +
        9 * sin(PI * smooth(0.64, 1.09, t)) -
        7 * sin(PI * smooth(1.49, 2.2, t)) +
        8 * sin(PI * smooth(2.25, 2.85, t))
      const collar = b[side + 'Shoulder']
      collar.quaternion.premultiply(rot(0, -sign * (p * 0.16 + 5) * (1 - forward), sign * shrug))
      const turn = (o, d, roll) => {
        const r = q().setFromUnitVectors(v(sign, 0, 0), d.clone().normalize())
        delta(o, r.multiply(rot(roll * sign)))
        tip(o, d)
      }
      turn(arm, elbow, -0.19 * p - 22 * forward)
      turn(fore, wrist, roll * 0.74)
      turn(b[palm], axis(h + sign * 3 * (1 - forward) + out, l + bend + swing), roll)
      for (const [finger, digit] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) {
        for (let j = 1; j <= 3; j++) {
          const curl = score(t - 0.028 - 0.021 * finger - 0.014 * j)[6]
          const phalanx = b[palm + digit + j]
          phalanx.rotateZ(sign * (0.06 + curl * (0.76 + 0.09 * finger) + 0.032 * j))
          if (j === 1) phalanx.rotateX(sign * (finger - 1.5) * (0.048 - 0.032 * curl))
        }
      }
      b[palm + 'Thumb1'].rotateY(sign * (0.29 * score(t - 0.07)[6] - 0.08))
      const quiet = 1 - smooth(2.59, 3.42, t)
      const lag = 0.24 * sin(11 * t + sign) * exp(-0.11 * t) * quiet
      for (let j = 1; j <= 4; j++) {
        const sleeve = b[side + 'Sleeve' + j]
        delta(sleeve, rot(12 + lag * 45))
        const drift = score(t - 0.048 * j)[3] - l
        const drape = v(
          sign * (i ? 0.87 : 0.63 + 0.18 * lag),
          -1,
          (i ? -0.24 : -0.84) - lag - 0.22 * recoil + drift * 0.014,
        )
        const brush = smooth(1.02, 1.64, t)
        if (i)
          drape.z += 0.68 * open + 0.54 * recoil + 0.31 * flutter + 0.88 * sin(PI * smooth(1.08, 1.71, t))
        else {
          drape.lerp(v(0.47, -0.97, 0.53 + 0.16 * lag + drift * 0.009 + 0.51 * avoid), brush)
          drape.x += 1.3 * sin(PI * brush) + 0.2 * avoid
        }
        // Keep a gap along the palm as the sleeve swings past the glove.
        const excess = Math.max(0, drape.dot(wrist) - 0.26)
        drape.addScaledVector(wrist, -excess)
        const touch = smooth(i ? 2.32 : 2.17, 2.66 + 0.028 * j, t)
        drape.lerp(
          v(sign * 0.89, -0.05 - 0.13 * land, (i ? -0.53 : 0.22) + quiet * 0.12 * sin(12 * t - j)),
          touch,
        )
        tip(sleeve, drape)
      }
    }
    // Let the inner edge of the pleats follow the thighs as they fold
    // under the queen. The train keeps travelling past the pelvis.
    const pelvis = world(b.Hips).multiply(rest.get(b.Hips).q.clone().invert())
    const folds = legs.map(({ thigh, shin }) => {
      const d = point(shin).sub(point(thigh)).applyQuaternion(pelvis.clone().invert())
      return Math.max(0, Math.atan2(d.z, -d.y) / deg)
    })
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6,
        side = sin(a),
        front = cos(a)
      const lift = front > 0.01 ? (i === 0 ? Math.max(...folds) : folds[side > 0 ? 0 : 1]) : 0
      const back = max(0, -front)
      const gather = load * (1 - prone)
      for (let j = 1; j <= 5; j++) {
        const panel = b['Skirt' + String(i).padStart(2, '0') + j]
        if (!panel) continue
        const lag = smooth(2.4, 2.58 + 0.068 * j, t)
        const sweep =
          3 * sin(7 * t + front - 0.34 * j) * (1 - smooth(2.66, 3.36, t)) + 6 * recoil + 10 * land
        const flare =
          5 + 11 * smooth(1.02, 1.24, t) * (1 - smooth(1.65, 1.86, t)) + (j > 1 ? 2 : 0) + 2 * prone
        const pleat = front > 0.01 ? -(lift * 0.97 + 6) * Math.sqrt(front) : 0
        const drape = back * (7 + 19 * gather + 9 * (prone - lag) - lag * [0, 6, 15, 34, 65, 82][j])
        const roll = rot(pleat + drape - sweep * front, side * 4, side * flare)
        delta(panel, pelvis.clone().multiply(roll))
      }
    }
    skull(t)
    hair.advance(t)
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
  hair.finish(frames, bones)
  rollSleeves(bones, frames)
  addClip(doc, 'fallen', frames, bones, fps).setExtras({
    fall: { fps, paths, heads, collar: collar.toArray(), jaw: socket(b.Head, throat).toArray() },
  })
  reset()
  scene.scale.setScalar(queenScale)
}
