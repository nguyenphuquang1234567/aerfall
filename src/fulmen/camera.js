import { smooth, lerp } from '../combat.js'
const { sin, cos, min, max } = Math
// Stage axes are locked to the cast, even as Liora changes sides in flight.
export function skyShot(g, aspect, path, look, eye, target, fov, reduced) {
  const a = g.action,
    t = a.t,
    b = a.bearing
  const pad = max(0, min(2.1, 1.62 / aspect - 1))
  let mix, view
  if (a.id === 'r') {
    // Cut on the backswing. Interpolating across the shoulder here
    // drives the lens through Liora and the target for adjacent frames.
    const entry = reduced ? smooth(0, 0.81, t) : Number(t >= 0.16)
    mix = entry * (1 - smooth(4.65, 5.177, t))
    if (!reduced && t < 0.653) {
      const u = smooth(0.139, 0.641, t),
        az = b + 2.36 + 0.41 * u,
        d = 2.86 + 0.27 * u + pad * 0.51
      look.set(g.x + cos(b) * 0.23, 1.457 + 0.34 * u + g.loft, g.z - sin(b) * 0.23)
      path.set(g.x + sin(az) * d, 0.82 + 0.36 * u + g.loft, g.z + cos(az) * d)
      view = 43 + 5 * pad
    } else {
      const reveal = smooth(0.647, 1.472, t),
        swing = smooth(1.37, 2.57, t)
      const open = smooth(2.36, 2.966, t),
        dive = smooth(3.396, 3.998, t)
      const strike = smooth(3.999, 4.385, t),
        fall = smooth(4.336, 4.879, t)
      const az =
        b +
        (reduced ? 0.19 : -0.99 + 0.6 * reveal + 0.56 * swing - 0.26 * open + 0.32 * dive + 0.25 * strike)
      let d = reduced
        ? 16
        : 9.43 + 4.55 * reveal - 2.38 * swing + 4.51 * open - 4.67 * dive + 2.41 * strike - 5.55 * fall
      d += pad * (reduced ? 5.1 : 2.4 + 3.1 * reveal - 2.4 * fall)
      const focus = reduced
        ? 4.56
        : 2.51 + 3.53 * reveal + 0.35 * swing - 1.41 * open - 3.25 * dive + 1.2 * strike - 1.23 * fall
      const up = reduced
        ? 3.81
        : 1.23 + 2.71 * reveal + 1.98 * swing - 2.51 * open - 1.85 * dive + 2.11 * strike - 0.31 * fall
      // In a tall frame, widening by distance alone pulls the eye past
      // the edge of the terrace and shows a second horizon below the floor.
      const narrow = smooth(0.0, 1.22, pad)
      const inset = reduced
        ? 13.83
        : 10.76 + 3.64 * reveal - 1.52 * swing + 1.81 * open - 2.89 * dive + 1.25 * strike - 3.92 * fall
      d = lerp(d, min(d, inset), narrow)
      const z = reduced ? 0.4 : 2.35 * (1 - reveal) - 0.81 * swing + 1.16 * open + 1.33 * fall
      path.set(sin(az) * d, up, cos(az) * d)
      look.set(sin(b) * z, focus, cos(b) * z)
      view =
        (reduced ? 54 : 50 - 5 * swing + 6 * open - 4 * dive + 4 * strike) + pad * (10 + 1.98 * narrow)
    }
  } else {
    const hook = a.id === 'e',
      pinball = a.id === 'f'
    if (!hook && !pinball) return fov
    const last = a.move.length
    mix = smooth(0, 0.208, t) * (1 - smooth(last - 0.29, last, t))
    const d = g.distance,
      far = max(0, d - 5)
    const az = a.track
    const radius = (hook ? 8.31 : 8.7) + pad * 2.5 + far * 0.83
    look.set(g.x * 0.41, 1.24 + g.loft * 0.54, g.z * 0.41)
    path.set(
      look.x + sin(az) * radius,
      2.44 + g.loft * 0.41 + (pinball ? 1.19 : 0.43),
      look.z + cos(az) * radius,
    )
    view = (hook ? 51 : 47) + pad * 9
    if (reduced && !hook) mix *= aspect < 0.82 ? 0.73 : 0.37
  }
  target.lerp(look, mix)
  eye.lerp(path, mix)
  return lerp(fov, view, mix)
}
