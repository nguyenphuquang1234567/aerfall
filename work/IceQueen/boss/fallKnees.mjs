// Transfer the weight onto one kneecap at a time. The hip describes an
// arc about the knee line, independent of the pitch of the lower spine.
import { MathUtils, Vector3 } from 'three'
import { firstKnee, lastKnee, chestDrop } from '../../../src/ice/ending.js'
import { phrase } from './phrase.mjs'

const { sin, cos, sqrt, PI } = Math
const deg = PI / 180
const v = (...xyz) => new Vector3(...xyz)
const { smoothstep, lerp } = MathUtils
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
  [2.59, 53],
  [chestDrop, 78],
  [2.721, 80.6],
  [2.83, 78.8],
  [3.12, 80],
])

export function kneel(legs, b, { rot, delta, tip, align, point, world }) {
  const line = rot(0, -5)
  const centre = v(0.008, 0.064, 0.472)
  const middle = b.LeftUpLeg.position.clone().lerp(b.RightUpLeg.position, 0.5)
  const stance = 0.109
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
      const release = smoothstep(t, 2.38, 2.83 + 0.04 * sign)
      const flick = sin(PI * smoothstep(t, 2.51, 2.98 + 0.057 * sign))
      const ankle = rot(
        125 * rollOver - 8 * flick,
        sign * (6 + 7 * rollOver),
        sign * rollOver * (6 + 10 * release),
      )
      const up = v(0, -1, 0).applyQuaternion(ankle.clone().invert())
      let floor = 0
      for (const p of shoe) floor = Math.max(floor, p.dot(up))
      const rise = floor + 0.003 + flick * (0.046 + 0.021 * sign)
      const spread = sign * (0.046 * rollOver + 0.042 * release)
      const dz = sqrt(lower ** 2 - (rise - anchor.y) ** 2 - spread ** 2)
      const heel = anchor.clone().add(v(spread, rise - anchor.y, -dz))
      // Until the transfer, solve the thigh and shin together from the
      // planted shoe. Once down, rotate the calf around the fixed knee.
      let knee = anchor
      if (t < end) {
        heel.z += (-0.028 + 0.014 * sign - 0.042 * sin(PI * rollOver)) * (1 - rollOver)
        heel.x -= sign * 0.025 * (1 - rollOver)
        const direction = heel.clone().sub(hip)
        const reach = direction.length()
        const axial = (span ** 2 + reach ** 2 - lower ** 2) / (2 * reach)
        const height = sqrt(Math.max(0, span ** 2 - axial ** 2))
        direction.normalize()
        const pole = v(0.146 * sign, 0, 1).lerp(
          anchor.clone().sub(hip).normalize(),
          smoothstep(t, end - 0.29, end),
        )
        pole.addScaledVector(direction, -pole.dot(direction)).normalize()
        knee = hip.clone().addScaledVector(direction, axial).addScaledVector(pole, height)
      }
      delta(thigh, rot(0))
      tip(thigh, knee.clone().sub(hip))
      delta(shin, rot(0))
      tip(shin, heel.sub(knee))
      delta(foot, ankle)
    }
  }
}
