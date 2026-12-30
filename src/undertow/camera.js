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
      // Start on her eyes. Keep the passing barrel to the side of the lens.
      const face = a.dir + 0.986 - 0.38 * u
      const d = 0.77 + 0.76 * s(14, 31, f)
      look.set(g.x + sin(a.dir) * 0.085, 1.535 - 0.256 * s(17, 32, f), g.z + cos(a.dir) * 0.085)
      eye.set(look.x + sin(face) * d, look.y + 0.061 - 0.166 * u, look.z + cos(face) * d)
      return 26 + 11 * s(12, 34, f)
    } else {
      // The ascent and fluke shot compose around the rider. Cut to the
      // landing mark as the blade crosses the lens, then track the recoil.
      const cut = f >= 36 ? 1 - s(211, 255, f) : 0
      const approach = max(0, g.distance - 5.2) * (1 - s(36, 69, f))
      const hook = s(57, 85, f)
      const takeoff = s(37, 75, f)
      const load = s(86, 127, f)
      const jump = s(128, 145, f)
      const plummet = s(145, 164, f)
      const land = s(160, 184, f)
      const retreat = s(202, 220, f)
      const ride = 1 - s(135, 158, f)
      const follow = s(169, 199, f)
      k = mix(
        k,
        0.55 +
          0.17 * hook +
          0.16 * load -
          0.55 * (1 - ride) +
          0.31 * follow +
          min(0.29, 0.06 * approach),
        cut,
      )
      h = mix(
        h,
        1.36 +
          5.98 * takeoff -
          0.68 * hook +
          0.5 * load +
          0.31 * jump -
          4.14 * plummet -
          1.91 * land +
          0.14 * retreat,
        cut,
      )
      range = mix(
        range,
        5.94 +
          1.5 * takeoff -
          2.09 * hook -
          1.18 * load +
          0.77 * jump +
          4.82 * s(139, 160, f) -
          3.23 * follow +
          1.63 * retreat +
          0.74 * approach,
        cut,
      )
      const side = a.dir - 1.16 + 0.37 * hook - 0.27 * load - 0.47 * (1 - ride) - 0.54 * follow
      az += Math.atan2(sin(side - az), cos(side - az)) * cut
      tilt = mix(
        tilt,
        -0.106 -
          0.235 * takeoff +
          0.213 * hook -
          0.071 * load +
          0.08 * jump -
          0.143 * plummet +
          0.28 * land +
          0.064 * retreat,
        cut,
      )
      fov = mix(fov, 49 - 6 * hook - 1.4 * load + 7.3 * s(128, 157, f) - 6 * land + 4 * retreat, cut)
    }
  }
  if (!steady && id !== 'r') {
    // Give the first lunge and the two swings enough screen height to
    // read the hands. Track the extension rather than changing heading.
    const push = id === 'e' ? 0.43 : id === 'f' ? 0.51 : 0.86
    range -= (push + 0.32) * (1 - s(3, 8, g.distance))
    if (id === 'e') {
      const drop = s(101, 138, f) - s(144, 165, f)
      tilt += 0.08 * (s(92, 108, f) - s(122, 133, f)) - 0.32 * drop
      h -= 0.33 * drop
    }
  }
  if (narrow) range *= min(2.12, 1.17 / aspect)
  look.x = mix(look.x, anchor.x * k, weight)
  look.z = mix(look.z, anchor.z * k, weight)
  look.y = mix(look.y, h, weight)
  const d = mix(distance, range, weight)
  eye.set(look.x + sin(az) * cos(tilt) * d, look.y + sin(tilt) * d, look.z + cos(az) * cos(tilt) * d)
  // Ease out the plunge before a low manual view goes through the floor.
  // Match the incoming slope at 0.5 m and leave 0.3 m for the impact kick.
  if (id === 'e' && eye.y < 0.5) eye.y = 0.3 + 1.25 * max(0, eye.y - 0.1) ** 2
  if (!steady) fov += kick * 2.1
  return fov
}
