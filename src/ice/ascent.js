// Flight in the cast frame. Positions are shared by the combat origin,
// the camera, the ledges and the trailing frost. All times are seconds.
import { smooth as s } from '../combat.js'
const { sin, PI } = Math
export const release = 5.55
export const plunge = 11.9
export const collapse = 14.12
export const recovery = 16.55
export const stepTimes = [1.62, 5.26, 6.84, 7.97, 8.97, 9.95]
export function traverse(t) {
  return (
    2.84 * s(4.17, 5.26, t) -
    6.87 * s(5.38, 6.84, t) +
    7.46 * s(6.95, 7.97, t) -
    6.62 * s(8.04, 8.97, t) +
    5.38 * s(9.07, 9.95, t) -
    2.19 * s(10.06, 11.57, t)
  )
}
export function advance(t) {
  return (
    -0.84 * s(1.69, 2.94, t) -
    1.6 * s(4.38, 5.26, t) +
    3.14 * s(5.35, 6.84, t) -
    2.01 * s(6.93, 7.97, t) +
    2.35 * s(8.03, 8.97, t) -
    2.79 * s(9.06, 9.95, t) +
    1.75 * s(10.05, 11.56, t)
  )
}
export function arc(t, from, to) {
  if (t <= from || t >= to) return 0
  const k = (t - from) / (to - from)
  return 4 * k * (1 - k)
}
export function elevation(t) {
  // The toe catches a thin ledge before each launch. Brief compression
  // and a ballistic climb give distinct beats to the crossing.
  return (
    0.48 * s(0.48, 1.48, t) +
    1.04 * arc(t, 0.53, 1.62) +
    4.27 * (1 - (1 - s(1.7, 3.45, t)) ** 2) -
    1.06 * s(3.45, 5.26, t) +
    0.27 * s(5.29, 6.84, t) -
    0.77 * s(6.91, 7.97, t) +
    0.52 * s(8.01, 8.97, t) -
    0.43 * s(9.01, 9.95, t) +
    2.13 * s(10.02, 11.24, t) -
    2.72 * s(11.33, 11.91, t) +
    1.54 * arc(t, 4.26, 5.26) +
    1.79 * arc(t, 5.33, 6.84) +
    1.35 * arc(t, 6.91, 7.97) +
    1.12 * arc(t, 8.04, 8.97) +
    1.08 * arc(t, 9.04, 9.95) +
    0.28 * sin((t - 11.92) * 3.25) * s(11.92, 12.56, t) * (1 - s(13.72, 14.29, t)) +
    0.47 * s(13.52, 14.08, t) -
    3.16 * s(14.09, 14.68, t)
  )
}
