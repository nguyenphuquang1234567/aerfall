import { ease as s } from './moves.js'
const { sin, cos, min, max } = Math
const mix = (a, b, w) => a + (b - a) * w
// Keep the horizon and the player's heading through both pendulum swings.
// Only R gets a reverse angle. The take-off cuts on the grapnel report.
export function broadside(g, aspect, anchor, eye, look, fov, reduced, yaw, pitch, weight, kick) {
  const a = g.action,
    id = a?.id,
    f = (a?.t ?? 0) * 60
  const narrow = aspect < 1.12,
    steady = reduced || narrow || g.bare
  const distance = eye.distanceTo(look)
  let range = distance + 0.31 + max(0, g.distance - 3) * 0.42
  let az = yaw,
    tilt = pitch,
    h = 1.12,
    k = 0.46
  const depth = sin(yaw) * anchor.x + cos(yaw) * anchor.z
  range += max(0, depth) * 0.36
  if (id === 'e') {
    const first = s(1, 22, f) - s(32, 55, f),
      second = s(51, 80, f) - s(102, 128, f)
    const lift = s(2, 21, f) - s(135, 158, f)
    h += 0.92 * first + 1.18 * second + 0.27 * lift
    range += 0.91 * lift + 1.06 * second
    tilt += (steady ? 0.047 : 0.18) * lift
    fov += 4 * lift
  } else if (id === 'f' || id === 'b' || id === 'c') {
    const u =
      id === 'f'
        ? s(8, 26, f) - s(42, 60, f)
        : id === 'b'
          ? s(12, 25, f) - s(30, 40, f)
          : s(6, 18, f) - s(26, 41, f)
    h += u * (id === 'f' ? 0.68 : 0.4)
    range += u * 0.71
  } else if (id === 'r') {
    const rise = s(29, 76, f) - s(140, 174, f)
    const wide = s(29, 66, f) - s(202, 247, f)
    if (steady) {
      range += wide * 6.05
      h += 4.3 * rise + 1.56 * (s(32, 75, f) - s(176, 224, f))
      tilt = mix(tilt, 0.11, wide)
    } else if (f >= 10 && f < 36) {
      const u = s(10, 36, f)
      const face = a.dir - 0.37 + 0.12 * u
      const d = 1.36 - 0.23 * u
      look.set(g.x + sin(a.dir) * 0.085, 1.542 - 0.268 * s(18, 34, f), g.z + cos(a.dir) * 0.085)
      eye.set(look.x + sin(face) * d, look.y + 0.094 - 0.19 * u, look.z + cos(face) * d)
      return 35 + 4 * (1 - u)
    } else {
      const cut = f >= 36 ? 1 - s(209, 255, f) : 0
      const approach = max(0, g.distance - 5.8) * (1 - s(36, 69, f))
      const focus = s(73, 107, f) - s(120, 147, f)
      const slam = s(140, 164, f) - s(168, 199, f)
      const framing = s(36, 71, f) - s(141, 173, f)
      const held = s(149, 166, f) - s(199, 238, f)
      k = mix(k, 0.22 + 0.55 * focus + 0.19 * held + min(0.27, 0.073 * approach), cut)
      h = mix(h, 2.14 + 4.96 * framing - 0.29 * focus + 0.52 * slam - 0.46 * held, cut)
      range = mix(
        range,
        7.77 + 2.66 * framing - 6.61 * focus + 3.41 * slam + 0.39 * held + 0.8 * approach,
        cut,
      )
      const side = a.dir - 1.19 - 0.25 * s(60, 124, f) - 0.39 * held
      az += Math.atan2(sin(side - az), cos(side - az)) * cut
      tilt = mix(tilt, -0.128 - 0.15 * framing + 0.18 * focus + 0.285 * held, cut)
      fov = mix(fov, 46.5 - 6 * focus + 4.5 * slam, cut)
    }
  }
  if (narrow) range *= min(2.12, 1.17 / aspect)
  look.x = mix(look.x, anchor.x * k, weight)
  look.z = mix(look.z, anchor.z * k, weight)
  look.y = mix(look.y, h, weight)
  const d = mix(distance, range, weight)
  eye.set(look.x + sin(az) * cos(tilt) * d, look.y + sin(tilt) * d, look.z + cos(az) * cos(tilt) * d)
  if (!steady) fov += kick * 2.1
  return fov
}
