// Transfer the weight onto one kneecap at a time. The hip describes an
// arc about the knee line, independent of the pitch of the lower spine.
import { MathUtils, Vector3 } from 'three'
import { firstKnee, lastKnee, chestDrop } from '../../../src/ice/ending.js'
import { phrase } from './phrase.mjs'

const { sin, cos, sqrt, PI } = Math
const deg = PI / 180
const v = (...xyz) => new Vector3(...xyz)
const { smoothstep, lerp, clamp } = MathUtils
const descent = phrase([
  // hip centre in the floor frame
  [0, 0, 1.026, 0.012],
  [0.19, -0.035, 0.964, -0.046],
  [0.46, -0.012, 0.998, -0.021],
  [0.65, 0.003, 1.021, 0.009],
  [0.85, -0.037, 1.002, -0.021],
  [1.04, -0.022, 0.988, -0.015],
  [1.19, 0.006, 0.943, 0.022],
  [1.35, 0.026, 0.821, 0.096],
  [1.48, 0.041, 0.64, 0.195],
  [firstKnee, 0.027, 0.48, 0.31],
])
const rocker = phrase([
  [1.23, -43],
  [1.39, -36],
  [1.5, -29],
  [firstKnee, -24],
  [lastKnee, -29],
  [1.84, -34],
  [2.03, -29],
  [2.19, -17],
  [2.34, 1],
  [2.48, 23],
  [2.59, 50],
  [chestDrop, 74.5],
  [2.721, 76.75],
  [2.83, 75.3],
  [3.12, 76.5],
])

export function kneel(legs, b, { rot, delta, tip, align, point, world }) {
  const line = rot(0, -5)
  const centre = v(0.008, 0.0385, 0.472)
  const middle = b.LeftUpLeg.position.clone().lerp(b.RightUpLeg.position, 0.5)
  // Width to the centre of each kneecap, allowing for the thickness
  // of the stockings when the thigh folds over the shin.
  const across = v(1, 0, 0).applyQuaternion(line)
  const stance = 0.05
  const span = b.LeftLeg.position.length()
  const weight = phrase([
    [1.21, 0],
    [1.5, -9],
    [firstKnee, -12],
    [lastKnee, 0],
  ])
  const anchors = legs.map(({ sign }) =>
    v(stance * sign, 0, 0)
      .applyQuaternion(line)
      .add(centre),
  )
  return (t, pitch, yaw, bank) => {
    const [lean] = rocker(t)
    const transfer = smoothstep(t, 1.27, firstKnee)
    const roll = weight(t)[0] + bank * 0.2 * (1 - transfer)
    const pelvis = rot(pitch, lerp(yaw * 0.28, -5, transfer), roll)
    delta(b.Hips, pelvis)
    const fulcrum = anchors[0]
      .clone()
      .sub(b.LeftUpLeg.position.clone().sub(middle).applyQuaternion(world(b.Hips)))
    const shift = 0.031 * (1 - smoothstep(t, firstKnee, lastKnee))
    const lateral = stance - b.LeftUpLeg.position.x - shift
    const radius = sqrt(span ** 2 - lateral ** 2)
    const pivot = v(...descent(t)).lerp(
      fulcrum.add(v(-lateral, radius * cos(lean * deg), radius * sin(lean * deg)).applyQuaternion(line)),
      transfer,
    )
    align(b.Hips, pivot.sub(middle.clone().applyQuaternion(world(b.Hips))))
    for (const [i, leg] of legs.entries()) {
      const { thigh, shin, foot, shoe, end, sign } = leg
      const hip = point(thigh),
        anchor = anchors[i]
      const lower = foot.position.length()
      const rollOver = smoothstep(t, end - (i ? 0.52 : 0.59), end + 0.044)
      // The trailing foot lifts later and higher. Roll both insteps
      // towards the same side once the chest has taken the weight.
      const release = smoothstep(t, 2.4, 2.85 + 0.07 * sign)
      const settle = smoothstep(t, chestDrop - 0.065 + 0.024 * sign, 3.03 + 0.085 * sign)
      const flick = sin(PI * smoothstep(t, chestDrop - 0.09 + 0.022 * sign, 2.97 + 0.078 * sign))
      const ankle = rot(
        (120 - settle * (6.25 - sign * 2.75)) * rollOver - 5 * flick,
        lerp(6 * sign, -5 + sign * (4 - 2.8 * settle) - 3 * settle, rollOver),
        rollOver * (sign * (6 - 2 * settle) + 3 * release),
      )
      ankle.premultiply(rot(0, 0, (25 - 4 * sign) * settle + 4 * flick))
      const up = v(0, -1, 0).applyQuaternion(ankle.clone().invert())
      let floor = 0
      for (const p of shoe) floor = Math.max(floor, p.dot(up))
      const rise = floor + 0.003 + flick * (0.046 + 0.021 * sign)
      // Keep the initial support under each hip. Gather the heels on
      // the turn over the toes, then let them trail the same oblique line.
      const gather = smoothstep(t, end - 0.55, end)
      const sweep = 0.023 + release * 0.029
      const splay = 0.012 - 0.0035 * release
      const heelX = sweep + sign * splay
      const dz = sqrt(lower ** 2 - (rise - anchor.y) ** 2 - heelX ** 2)
      const heel = anchor.clone().add(v(heelX, rise - anchor.y, -dz))
      // Until the transfer, solve the thigh and shin together from the
      // planted shoe. Once down, rotate the calf around the fixed knee.
      let knee = anchor
      if (t < end) {
        // Keep the original standing footprint until the heel peels up.
        const supportX = centre.x + sign * (0.109 * across.x - 0.025)
        const supportZ = centre.z + sign * 0.109 * across.z - sqrt(lower ** 2 - (rise - 0.064) ** 2)
        heel.x = lerp(supportX, heel.x, gather)
        heel.z = lerp(supportZ, heel.z, gather)
        heel.z += (-0.028 + 0.014 * sign - 0.042 * sin(PI * rollOver)) * (1 - rollOver)

        const direction = heel.clone().sub(hip)
        const reach = direction.length()
        const axial = (span ** 2 + reach ** 2 - lower ** 2) / (2 * reach)
        const height = sqrt(Math.max(0, span ** 2 - axial ** 2))
        direction.normalize()
        // The knee moves on a circle around the hip-to-ankle axis.
        // Guide its inside edge to the landing without pulling the toe
        // along or changing the lengths of the two leg segments.
        const center = hip.clone().addScaledVector(direction, axial)
        const outward = across.clone().addScaledVector(direction, -across.dot(direction))
        const offset = anchor.clone().sub(center).dot(across) + sign * 0.005 * (1 - gather)
        const side = clamp(offset / Math.max(1e-6, height * outward.length()), -0.98, 0.98)
        const guide = direction
          .clone()
          .cross(across)
          .setLength(sqrt(1 - side * side))
          .addScaledVector(outward.normalize(), side)
        const pole = v(0.146 * sign, 0, 1)
        pole.addScaledVector(direction, -pole.dot(direction)).normalize()
        pole.lerp(guide, smoothstep(t, 0.7, end - 0.39)).normalize()
        knee = center.addScaledVector(pole, height)
      }
      delta(thigh, rot(0))
      tip(thigh, knee.clone().sub(hip))
      delta(shin, rot(0))
      tip(shin, heel.sub(knee))
      delta(foot, ankle)
    }
  }
}
