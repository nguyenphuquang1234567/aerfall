import { s } from './moves.js'
const { sin, cos, min, max } = Math
// Keep world yaw during turns. Only the held ultimate cuts to the reverse.
export function glassShot(g, aspect, anchor, eye, look, fov, reduced, yaw, pitch, weight, kick, rig) {
  const a = g.action,
    id = a?.id,
    f = 60 * (a?.t ?? 0)
  const narrow = aspect < 1.12,
    still = g.bare || reduced
  let d = eye.distanceTo(look) + max(0, g.distance - 2.9) * 0.49,
    h = 1.07,
    k = 0.47,
    tilt = pitch
  const lift =
    id === 'e'
      ? s(6, 28, f) - s(93, 114, f)
      : id === 'c'
        ? s(5, 19, f) - s(27, 42, f)
        : id === 'f'
          ? s(20, 36, f) - s(42, 56, f)
          : id === 'b'
            ? s(10, 21, f) - s(24, 34, f)
            : 0
  if (id === 'e') {
    const high = s(50, 73, f) - s(94, 110, f)
    h += 1.29 * lift + 0.51 * high
    d += 1.19 * lift + 0.76 * high
    tilt += 0.081 * lift
    fov += 3.1 * lift
  } else if (id === 'r') {
    const raise = s(28, 64, f) - s(190, 219, f)
    const spread = s(12, 54, f) - s(252, 308, f)
    d += spread * (still ? 3.87 : 2.14)
    h += 1.77 * raise + 0.34 * spread
    if (!still && f >= 12 && f < 201) {
      const face = rig.face,
        view = a.dir
      let az,
        dist,
        level,
        pan = 0
      if (f < 43) {
        const u = s(12, 43, f)
        az = view - 0.86 + 0.42 * u
        dist = 1.53 + 0.34 * u
        level = 0.12 - 0.42 * u
        look.copy(rig.gem).lerp(face, 0.52 + 0.06 * u)
        fov = 32 + 9 * u
      } else if (f < 70) {
        const u = s(43, 70, f)
        az = view + 0.67 - 0.25 * u
        dist = 4.92 - 1.69 * u
        level = -1.26
        look.copy(face)
        look.y -= 0.49
        fov = 42
      } else if (f < 116) {
        const u = s(70, 116, f)
        az = view - 0.75 + 0.48 * u
        dist = 1.83 - 0.65 * u
        level = -0.71 + 0.52 * u
        pan = -0.11
        look.copy(face)
        look.y -= 0.19 - 0.18 * u
        fov = 39 - 6 * u
      } else if (f < 164) {
        const u = 1 - (1 - s(116, 162, f)) ** 2
        az = view - 0.32 + 0.31 * u
        dist = 5.91 + 6.64 * u
        level = -2.08 - 2.1 * u
        look.copy(face)
        look.y += 0.55 + 1.08 * u
        fov = 49 + 6 * u
      } else {
        const u = s(164, 201, f)
        az = view + 1.81 + 0.24 * u
        dist = 10.5 - 2.12 * u
        level = -2.7 + 2.12 * u
        look.copy(face)
        look.y += 1.42 + 0.36 * u
        pan = -1.71 + 0.72 * u
        fov = 54 - 6 * u
      }
      look.y -= g.field?.elevation || 0
      look.x += cos(az) * pan
      look.z -= sin(az) * pan
      if (narrow) dist *= min(2.12, 1.13 / aspect)
      eye.set(look.x + sin(az) * dist, look.y + level, look.z + cos(az) * dist)
      return fov
    }
    if (!still && f >= 201) {
      const u = 1 - s(259, 311, f),
        slam = s(202, 212, f) - s(216, 245, f)
      const turn = a.dir + Math.PI + 0.78 - yaw
      yaw += max(-0.84, min(0.84, Math.atan2(sin(turn), cos(turn)))) * u
      h += 0.42 * u
      tilt += (0.038 - tilt) * u
      k += 0.045 * u
      d += u * (0.81 * slam - 0.91)
      fov += u * (1.2 + 2.6 * slam)
    }
  } else {
    h += 0.51 * lift
    d += 0.74 * lift
    if (id === 'q') d += 1.42 * (s(2, 15, f) - s(31, 50, f))
  }
  const depth = sin(yaw) * anchor.x + cos(yaw) * anchor.z
  d += max(0, depth) * 0.32
  d += max(0, 1.01 / aspect - 1) * min(6, g.distance) * 0.73
  const x = anchor.x * k,
    z = anchor.z * k
  look.x += (x - look.x) * weight
  look.y += (h - look.y) * weight
  look.z += (z - look.z) * weight
  eye.x += (x + sin(yaw) * cos(tilt) * d - eye.x) * weight
  eye.y += (max(0.45, h + sin(tilt) * d) - eye.y) * weight
  eye.z += (z + cos(yaw) * cos(tilt) * d - eye.z) * weight
  return fov + (still ? 0 : kick * 2.4)
}
