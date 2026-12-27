import { rim } from '../rift/duel.js'
import { smooth } from '../combat.js'

// Store the clipped ends once, at lock. Returning skaters traverse the
// exact same piece of the parabola with the opposite parameterisation.
export function traceCut(m, bend, hand) {
  let lo = 0,
    hi = 0
  for (let j = -64; j <= 64; j++) {
    const v = (m.h * j) / 64,
      u = bend * v * v
    if (Math.hypot(m.x + m.c * u + m.s * v, m.z - m.s * u + m.c * v) <= rim - 0.12) {
      lo = Math.min(lo, v)
      hi = Math.max(hi, v)
    }
  }
  Object.assign(m, { bend, hand, lo, hi })
}
export const direction = (m) => (m.reverse ? -1 : 1) * (m.hand === 1 ? -1 : 1)
export function skateAt(m, t) {
  // Leave the last 80 ms for the brace before the track breaks.
  const travel = smooth(m.start + 0.08, m.time - 0.08, t)
  return m.lo + (m.hi - m.lo) * (direction(m) === 1 ? travel : 1 - travel)
}
