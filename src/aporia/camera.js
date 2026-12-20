import { smooth, lerp } from '../combat.js'
import { spanAt } from './sky.js'
const { sin, cos, PI } = Math

// Keep the main axis open between Liora and the target. The reverse shot
// sees her turn the key, then the camera pulls out under the horizon.
export function witnessShot(t, portrait, d, local, path, look) {
  if (t < 1.12) {
    const u = smooth(0.16, 1.12, t)
    local(path, -1.19 + 0.89 * u, 1.38 + 0.29 * u, 2.62 - 0.38 * u)
    // Keep the crown and the casting hand in the same letterboxed frame.
    local(look, -0.16, 1.677 + 0.204 * u + 0.08 * smooth(0.84, 1.12, t), 0.1)
    return (portrait ? 61 : 46) - u * 2
  }
  const open = smooth(1.12, 2.32, t)
  const stare = smooth(2.36, 3.68, t)
  const close = smooth(3.73, 4.117, t)
  const fall = smooth(4.09, 4.83, t)
  // At a ranged opener, dolly back with the caster and narrow the orbit.
  // A fixed orbit passes between her and the boss at about nine metres.
  const reach = Math.max(0, d - 4.85)
  const side =
    (portrait ? 0.32 : 1) * (-0.69 + 0.24 * open - 0.126 * stare + 0.19 * close) * (4.85 / (4.85 + reach))
  const dist = (portrait ? 14.1 : 9.73) + reach + 0.92 * open - 1.3 * stare + 1.01 * close - 1.18 * fall
  local(
    path,
    sin(side) * dist,
    0.95 + 0.62 * open - 0.54 * stare + 2.41 * close - 1.48 * fall,
    d - cos(side) * dist,
  )
  const lift = 2.47 * (spanAt(d) - 1) * (1 - close)
  local(look, 0, 2.41 + 0.85 * open + 0.43 * stare - 2.28 * close + 0.1 * fall + lift, d + 0.45)
  return (portrait ? 70 : 50) + 4 * open - 2 * stare + 3 * close - 6 * fall
}
export function staffView(a, g, portrait, path, look, eye, target, fov) {
  const id = a.id,
    t = a.t,
    move = g.moves[id]
  const w =
    smooth(0.02, 0.32, a.foreseen ? t - move.release : t) *
    (1 - smooth(move.cancel - 0.095, move.length, t))
  const mid = Math.min(g.distance * 0.47, 4.6)
  const az = a.dir + PI + (portrait ? 0.23 : id === 'q' ? 0.99 : id === 'e' ? 0.57 : 0.45)
  const dist = (portrait ? 8.93 : id === 'q' ? 5.63 : 6.86) + Math.max(0, g.distance - 4.4) * 0.68
  look.set(g.x + sin(a.dir) * mid, id === 'q' ? 1.36 : 1.55, g.z + cos(a.dir) * mid)
  path.set(look.x + sin(az) * dist, id === 'q' ? 1.83 : id === 'e' ? 2.77 : 2.01, look.z + cos(az) * dist)
  eye.lerp(path, w)
  target.lerp(look, w)
  return lerp(fov, portrait ? (id === 'f' ? 69 : 63) : id === 'q' ? 43 : 48, w)
}
