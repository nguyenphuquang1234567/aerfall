import { smooth as s } from '../combat'
import { fangs } from './crystal'

const { sin, cos, PI, atan2 } = Math

// A pair of jaws with long canines, shorter incisors and a second outward
// row of prongs. The hinge stays low until the last snap. Opposite canines
// interleave across the centre line as both jaws close.
export function jaws(ctx) {
  const teeth = fangs(ctx, 144)
  const count = ctx.pipe.touch ? 11 : 15
  const { spark, breath, noise } = ctx
  function bite(m, t) {
    const d = t - m.time
    if (d > 0.48) return
    const open = s(0, 0.46, t - m.start),
      fall = 1 - s(0.073, 0.43, d)
    const size = open * fall
    if (size < 0.001) return
    const strain = s(-0.58, -0.19, d)
    const snap = s(-0.142, 0.011, d)
    for (let side = -1; side <= 1; side += 2)
      for (let j = 0; j < count; j++) {
        const a = ((2 * (j + 0.5)) / count - 1) * 1.54 + side * 0.033
        const flank = cos(a),
          y = sin(a),
          seed = noise[51 + j * 3 + side]
        const x = side * (m.w + 0.07 + 0.22 * strain - 1.14 * snap) * flank
        const z = m.h * y * (1 - 0.16 * snap)
        const X = m.x + x * m.c + z * m.s,
          Z = m.z - x * m.s + z * m.c
        const yaw = m.yaw + atan2(-side * flank, -y * 0.66)
        const canine = j === Math.floor(count * 0.26) || j === Math.floor(count * 0.72)
        const long = canine || j === Math.floor(count * 0.5)
        const h = (0.68 + (canine ? 1.72 : long ? 1.33 : 0.53 + 0.49 * seed) * flank) * size
        const pitch = -0.13 - 0.32 * strain + 1.22 * snap
        const w = (canine ? 0.46 : 0.318) * size * (15 / count)
        // A little rake along the hinge distinguishes left from right.
        teeth.put(
          X,
          0.09 * size,
          Z,
          w,
          h,
          h,
          pitch,
          yaw,
          0.19 * y + side * 0.12,
          side < 0 ? 0.04 : 0.79,
          seed,
        )
        if (j % 2 === 1) {
          const r = side * 0.27
          teeth.put(
            X + r * m.c,
            0.03,
            Z,
            w * 0.82,
            0.71 * h,
            0.58 * h,
            -0.89 + 0.46 * snap,
            yaw,
            0.11 * side,
            side < 0 ? 0.78 : 0.23,
            seed + 0.09,
          )
        }
        if (long) {
          const reach = h * (sin(pitch) + 0.34 * cos(pitch))
          const top = h * (cos(pitch) - 0.34 * sin(pitch))
          spark(
            X + sin(yaw) * reach,
            top,
            Z + cos(yaw) * reach,
            0.38 + 0.23 * strain,
            1,
            0.08,
            size * (0.42 + 0.51 * snap),
            0.37 * PI,
          )
        }
      }
    breath(m.x, m.z, m.w, t - m.start, size)
  }
  return (a) => {
    teeth.reset()
    if (a?.id === 'maw') for (const m of a.spots) if (m.i >= (a.clearedBeats || 0)) bite(m, a.t)
    teeth.flush()
  }
}
