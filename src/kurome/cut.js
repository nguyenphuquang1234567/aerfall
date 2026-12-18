// Stage coordinates. At contact the centre of the stitched jaw, the knot in the
// suspension and station 61% along the katana are the same point.
import { smooth, lerp } from '../combat.js'
import { moves } from './duel.js'
const { sin, cos } = Math
export const CONTACT = moves.ninth.beats.at(-1)
export const SEAM_Y = 6.96,
  SEAM_Z = -2.81,
  STATION = 0.61
const angle = -1.12,
  size = 5.33,
  reach = 3.29 * size * STATION,
  curve = 0.166 * STATION * STATION * size
const hitX = -sin(angle) * reach - cos(angle) * curve
const hitZ = SEAM_Z - cos(angle) * reach + sin(angle) * curve
export function execution(t, out) {
  const dt = t - CONTACT,
    wind = smooth(-1.42, -0.284, dt)
  // Ease into guard, stop, accelerate into the clasp. A short catch in the
  // metal lets the eye see the blade entering before it exits the other side.
  const approach = smooth(-0.247, 0.018, dt) / smooth(-0.247, 0.018, 0)
  const cut = Math.min(1, approach),
    exit = smooth(0.034, 0.288, dt),
    drift = smooth(0.278, 1.21, dt)
  out.x = lerp(10.68 + 1.51 * wind, hitX, cut) - 5.31 * exit - 1.4 * drift
  out.y = lerp(7.49 + 1.12 * wind, SEAM_Y, smooth(-0.237, -0.076, dt)) - 0.63 * drift
  out.z = lerp(-6.37 - 1.13 * wind, hitZ, cut) + 0.84 * exit - 0.48 * drift
  out.az = lerp(-0.48 + 0.68 * wind, angle, cut) - 0.42 * exit - 0.18 * drift
  out.elev = lerp(0.13 + 0.121 * wind, 0, smooth(-0.213, -0.064, dt)) + 0.096 * smooth(0.157, 0.52, dt)
  out.size = size * smooth(17.66, 18.86, t) * (1 - smooth(0.94, 1.34, dt))
  return out
}
export function bladePoint(out, p, u) {
  const reach = 3.29 * p.size * u,
    w = 0.166 * u * u * p.size
  const depth = reach * cos(p.elev)
  return out.set(
    p.x + sin(p.az) * depth + cos(p.az) * w,
    p.y + reach * sin(p.elev),
    p.z + cos(p.az) * depth - sin(p.az) * w,
  )
}
