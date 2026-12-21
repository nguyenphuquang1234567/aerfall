import { V } from '../mesh.js'
import { smooth, lerp } from '../combat.js'
import { ink, indigo, blue, ice, white, bronze, gold, sun } from './materials.js'
const { sin, cos, PI, max, min } = Math

// Falcon in a local flight frame. Shoulder, wrist and primaries have
// different phase lags. The bird pitches around the keel on the dive.
export function raptor(plume, armor, shine, touch) {
  const p = new V(),
    q = new V(),
    r = new V(),
    s = new V(),
    lo = new V(),
    hi = new V()
  const root = new V(),
    tip = new V(),
    side = new V(),
    ridge = new V(),
    left = new V(),
    right = new V(),
    spine = new V()
  const lastL = new V(),
    lastR = new V(),
    lastM = new V()
  let c, b, cp, sp, cy, cz, roll, alpha, scale, beat, spread, plunge, flare, t
  function place(o, x, y, z) {
    const dx = x * cos(roll) - y * sin(roll)
    const h = y * cos(roll) + x * sin(roll)
    const depth = (h * sp + z * cp) * scale + cz
    return o.set(c * dx * scale + b * depth, (h * cp - z * sp) * scale + cy, c * depth - b * dx * scale)
  }
  function plate(x, y, z, X, Y, Z, w, body, light) {
    place(lo, x, y, z)
    place(hi, X, Y, Z)
    armor.point(lo, hi, w * scale, body, light, alpha)
  }
  function feather(x, y, z, X, Y, Z, w, angle, bow, col, tipColor) {
    place(root, x, y, z)
    place(tip, X, Y, Z)
    const dc = cos(angle),
      ds = sin(angle)
    place(side, x + w * dc, y + w * ds, z)
    side.sub(root)
    place(ridge, x, y + 0.016, z + w * 0.51)
    ridge.sub(root)
    const count = touch ? 5 : 8
    for (let j = 0; j <= count; j++) {
      const v = j / count
      const width = max(0.001, sin(PI * (v * 0.87 + 0.13))) * (0.93 + 0.14 * cos(9 * v))
      spine
        .lerpVectors(root, tip, v)
        .addScaledVector(side, bow * sin(v * PI))
        .addScaledVector(ridge, 1.17 * sin(v * PI))
      left.copy(spine).addScaledVector(side, width)
      right.copy(spine).addScaledVector(side, -width * 0.81)
      spine.addScaledVector(ridge, width * 0.72)
      if (j > 0) {
        plume.quad(lastL, lastM, left, spine, col, tipColor, alpha, alpha, (j - 1) / count, 0, v, 0.5)
        plume.quad(lastM, lastR, spine, right, tipColor, col, alpha, alpha, (j - 1) / count, 0.5, v, 1)
      }
      lastL.copy(left)
      lastR.copy(right)
      lastM.copy(spine)
    }
  }
  function wing(sign) {
    const first = touch ? 11 : 15
    for (let row = 0; row < 3; row++) {
      const n = first - 2 * row
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1),
          w = 1 - u
        const lift = sin((t - 2.7) * 6.79 - u * 1.26)
        const wave = beat * (0.57 + 0.29 * lift)
        const f = spread * (1 - 0.071 * row)
        const x = 0.45 + u * 3.36 * f,
          y = 0.57 + 0.67 * u + wave * u
        const X = 1.35 + f * (2.47 + 5.98 * u) - row * (0.68 + 1.14 * u)
        const Y = -2.34 + row * 1.22 + 4.31 * u + 2.06 * u * u + wave * (0.43 + u * 2.46) + 0.19 * lift
        const Z = -1.27 - 1.36 * u + 0.69 * row
        const fold = plunge * (0.84 - 0.13 * w)
        feather(
          sign * x,
          y,
          -0.24 + 0.31 * row,
          sign * lerp(X, x + 0.63, fold),
          lerp(Y, Y * 0.65 + 2.89, fold),
          Z - fold * 5.59,
          0.54 + 0.094 * w,
          sign > 0 ? 1.99 : 1.15,
          -0.52 + u * 0.86,
          row === 0 ? ink : row === 1 ? indigo : bronze,
          row === 0 ? blue : row === 1 ? ice : gold,
        )
      }
    }
    // Bony leading spar, feathered shoulder shield and swept wrist spur.
    const wrist = sign * (1.1 + 2.56 * spread),
      wy = 1.58 + beat * 0.46
    plate(0.41 * sign, 0.39, 0.13, wrist, wy, 0.56, 0.62, indigo, ice)
    plate(0.47 * sign, 0.41, 0.59, wrist, wy + 0.31, 0.64, 0.29, bronze, sun)
    plate(wrist * 0.76, wy - 0.21, 0.53, wrist * 1.32, wy + 1.36, 0.16, 0.25, bronze, gold)
    for (let i = 0; i < 5; i++) {
      const x = sign * (0.42 + i * 0.47 * spread),
        y = 0.68 + i * 0.15 + beat * i * 0.12
      feather(
        x,
        y,
        0.67,
        x + sign * (1.34 + spread * 0.78),
        y + 0.31 + i * 0.33,
        0.64 - 0.08 * i,
        0.26,
        1.57,
        -0.75,
        ink,
        i % 2 ? gold : ice,
      )
    }
  }
  // Faceted elliptical sections give the breast, neck, head and hooked bill
  // solid volume. A central crest and two swept horns echo the hammer faces.
  function hull(profile, shade, rim) {
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1],
        d = profile[i]
      for (let j = 0; j < 18; j++) {
        const az = (j * PI) / 9,
          az1 = ((j + 1) * PI) / 9
        place(p, a[0] * cos(az), a[1] + a[2] * sin(az), a[3])
        place(q, a[0] * cos(az1), a[1] + a[2] * sin(az1), a[3])
        place(r, d[0] * cos(az), d[1] + d[2] * sin(az), d[3])
        place(s, d[0] * cos(az1), d[1] + d[2] * sin(az1), d[3])
        armor.quad(p, q, r, s, sin(az) > 0.22 ? rim : shade, sin(az1) > 0.51 ? rim : shade, alpha, alpha)
      }
    }
  }
  const body = [
    [0.02, -0.21, 0.05, -2.1],
    [0.69, -0.06, 0.67, -1.17],
    [1.04, 0.01, 1.23, -0.15],
    [0.78, -0.06, 1.12, 0.64],
    [0.39, 0.12, 0.69, 1.01],
    [0.07, 0.53, 0.13, 1.32],
  ]
  const skull = [
    [0.08, 0.61, 0.09, 0.16],
    [0.63, 0.68, 0.62, 0.68],
    [0.69, 0.66, 0.58, 1.12],
    [0.46, 0.6, 0.41, 1.52],
    [0.09, 0.52, 0.09, 1.71],
  ]
  const bill = [
    [0.34, 0.53, 0.25, 1.32],
    [0.28, 0.45, 0.23, 1.73],
    [0.15, 0.29, 0.18, 2.03],
    [0.007, -0.065, 0.01, 2.09],
  ]
  function falcon() {
    for (let i = -4; i <= 4; i++)
      feather(
        0.132 * i,
        -0.31,
        -1.1,
        0.624 * i,
        -3.97 + 0.13 * i * i,
        -3.46 + 0.27 * cos(i + t * 7),
        0.394,
        0,
        sin(i) * 0.31,
        indigo,
        i % 2 ? blue : ice,
      )
    wing(-1)
    wing(1)
    hull(body, ink, blue)
    hull(skull, ink, blue)
    hull(bill, bronze, gold)
    for (let sign = -1; sign <= 1; sign += 2) {
      plate(0.42 * sign, 0.81, 0.79, 1.34 * sign, 2.25, -0.72, 0.251, bronze, sun)
      plate(0.24 * sign, 0.67, 1.57, 1.23 * sign, 1.26, 0.68, 0.21, bronze, sun)
      plate(0.178 * sign, 0.561, 1.619, 0.81 * sign, 0.859, 1.213, 0.141, ink, ice)
      plate(0.234 * sign, 0.582, 1.65, 0.657 * sign, 0.767, 1.39, 0.071, white, ice)
      for (let i = 0; i < 5; i++) {
        feather(
          0.359 * sign,
          0.39 - i * 0.149,
          1.19 - i * 0.05,
          sign * (1.52 - 0.154 * i),
          0.25 - i * 0.46,
          0.72 - i * 0.062,
          0.235,
          1.52,
          -0.36,
          indigo,
          i % 2 ? blue : ice,
        )
      }
      plate(0.08 * sign, -0.99, 0.94, 1.15 * sign, 0.24, 0.98, 0.165, bronze, sun)
      plate(0.64 * sign, -0.48, 0.11, 0.97 * sign, -1.51, 0.47, 0.226, bronze, gold)
      for (let i = -1; i <= 1; i++)
        plate(0.92 * sign, -1.2, 0.38, (1.09 + 0.21 * i) * sign, -1.78, 0.88, 0.083, bronze, sun)
    }
    plate(0, 0.83, 1.25, 0, 1.96, 0.28, 0.218, bronze, gold)
    plate(0, -1.36, 1.05, 0, 0.166, 1.26, 0.36, bronze, sun)
    plate(0, -1.132, 1.34, 0, -0.019, 1.41, 0.219, ice, white)
    place(p, 0, -0.754, 1.55)
    place(q, 0, -0.311, 1.59)
    shine.point(p, q, 0.079, white, sun, alpha)
  }
  return function soar(a) {
    t = a.t
    alpha = smooth(2.52, 2.835, t) * (1 - smooth(4.236, 4.719, t))
    if (!alpha) return
    const az = a.bearing + 0.061 * cos(t * 5)
    c = cos(az)
    b = sin(az)
    const rise = smooth(2.5, 2.986, t),
      u = min(1, max(0, (t - 3.456) / 0.529)),
      dive = u * u * (0.72 + 0.28 * u)
    flare = smooth(3.98, 4.299, t)
    plunge = smooth(3.291, 3.89, t) * (1 - smooth(3.947, 4.286, t))
    spread = 0.14 + 0.86 * rise - 0.57 * plunge
    beat = sin((t - 2.73) * 7.16) * 0.82 - 0.53 * plunge + 0.26 * flare
    scale = (0.27 + 0.73 * rise) * (1 - 0.39 * plunge) * (a.caught ? 1.109 : 1) * (1 - 0.18 * flare)
    cy =
      5.87 -
      0.76 * rise +
      1.35 * smooth(3.04, 3.5, t) -
      5.18 * dive +
      2.09 * flare +
      3.28 * smooth(4.298, 4.76, t)
    cz = -1.36 - 1.33 * rise + 1.13 * dive + 0.49 * flare
    roll = 0.086 * sin(6 * t) + plunge * 0.36 - 0.25 * flare * (1 - smooth(4.28, 4.68, t))
    const pitch = 0.037 + 0.978 * plunge - 0.076 * flare
    cp = cos(pitch)
    sp = sin(pitch)
    falcon()
  }
}
