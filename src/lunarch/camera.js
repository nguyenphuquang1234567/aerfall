import { smooth as S, lerp } from '../combat.js'
import { impact } from './moves.js'

const { sin, cos, atan2, max } = Math
// Keep the same horizon and screen direction from the throw to the catch.
// The rider and blades cross the frame. Steering the hunt never orbits the lens.
export function lunarShot(g, aspect, path, look, eye, target, fov, reduced) {
  const a = g.action,
    t = a.t
  const portrait = aspect < 1.1
  const wide = portrait ? 1.26 / aspect : 1
  const mix = S(0, 0.73, t) * (1 - S(12, 13, t))
  const yaw = atan2(eye.x - target.x, eye.z - target.z)
  const hunt = S(0.74, 2.32, t),
    eclipse = S(4.87, 6.69, t)
  const strike = S(8.25, impact, t),
    land = S(10.82, 11.98, t)
  const rim = eclipse * (1 - strike)
  const rise = S(0.75, 1.98, t)
  // Ease above the arena once. The five crossings share a single wide shot.
  look.set(g.x, g.loft + 1.41, g.z)
  const arena = hunt * (1 - eclipse)
  look.x *= 1 - arena
  look.z *= 1 - arena
  look.y = lerp(look.y, 6.4, arena)
  const plunge = Math.min(1, max(0, (t - 8) / (impact - 8))) ** 3
  look.y = lerp(look.y, 25.25 - 10.24 * plunge, eclipse * (1 - land))
  let d = 5.66 + 12.85 * hunt + 21.5 * eclipse
  d = lerp(d, 5.16, land)
  let pitch = 0.14 + 0.049 * rise - 0.19 * rim - 0.113 * strike
  let lens = 47 + 7 * hunt + 2 * eclipse - 9 * land
  if (reduced) {
    pitch = 0.14
    lens = 55
    look.y = lerp(look.y, 1.34 + g.loft * 0.52, S(9.63, 10.44, t) * (1 - land))
    d += 1.6 + 2.7 * rim
  } else if (t >= 7.09 && t < 8.405) {
    // Matched cut to the boots on the saddle. Keep the background stationary.
    look.set(g.x, g.loft + 0.99, g.z)
    d = 4.05
    pitch = -0.001
  } else if (t >= 9.96) {
    // Cut to the point of contact. No whip tilt down the falling edge.
    const hit = S(9.96, impact, t)
    look.set(0.94 * cos(a.stage), 5.5 - 3.11 * hit, -0.94 * sin(a.stage))
    look.x = lerp(look.x, g.x, land)
    look.y = lerp(look.y, g.loft + 1.15, land)
    look.z = lerp(look.z, g.z, land)
    d = lerp(12.6, 5.16, land)
    pitch = 0.068 + 0.032 * land
  }
  d *= wide
  path.set(look.x + sin(yaw) * d, max(0.4, look.y + Math.tan(pitch) * d), look.z + cos(yaw) * d)
  eye.lerp(path, mix)
  target.lerp(look, mix)
  return lerp(fov, lens + (portrait ? 8 : 0), mix)
}
