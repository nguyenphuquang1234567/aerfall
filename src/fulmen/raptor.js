import { V } from '../mesh.js'
import { mantle } from './mantle.js'
import { smooth, lerp } from '../combat.js'
import { ink, indigo, blue, ice, white, bronze, gold, sun } from './materials.js'
const { sin, cos, PI, max, min } = Math

// Falcon in a local flight frame. Shoulder, wrist and primaries have
// different phase lags. The bird pitches around the keel on the dive.
export function raptor(plume, armor, shine, touch) {
  const p = new V(),
    q = new V(),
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
  function feather(x, y, z, X, Y, Z, w, angle, bow, col, tipColor, count = touch ? 5 : 8) {
    place(root, x, y, z)
    place(tip, X, Y, Z)
    const dc = cos(angle),
      ds = sin(angle)
    place(side, x + w * dc, y + w * ds, z)
    side.sub(root)
    place(ridge, x, y + 0.016, z + w * 0.51)
    ridge.sub(root)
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
  const drawMantle = mantle(armor, place, touch)
  // Shorter vanes need fewer folds than the long flight feathers.
  function ruff(sign) {
    const n = touch ? 3 : 4
    // Swept crown and eyebrow. Let the tips separate from the wing spar.
    feather(
      sign * 0.11,
      1.16,
      1.14,
      sign * 0.67,
      1.97,
      -0.66,
      0.172,
      sign * -0.5,
      0.42 * sign,
      ink,
      blue,
      3,
    )
    feather(
      sign * 0.23,
      1.02,
      1,
      sign * 1.15,
      2.11,
      -0.91,
      0.182,
      sign * -0.55,
      0.64 * sign,
      bronze,
      gold,
      n,
    )
    feather(sign * 0.39, 0.94, 1.31, sign * 1.35, 1.72, 0.14, 0.159, 1.57, -0.18, indigo, ice, n)
    feather(sign * 0.38, 0.878, 1.49, sign * 1.19, 1.316, 0.71, 0.122, 1.57, -0.48, bronze, sun, 3)
    // Cheek feathers sweep back into the mantle, above the breast plates.
    feather(sign * 0.34, 0.315, 1.56, sign * 1.23, 0.586, 0.77, 0.143, 1.57, -0.75, blue, ice, n)
    feather(sign * 0.26, 0.244, 1.53, sign * 1.12, -0.065, 0.746, 0.173, 1.57, -0.67, ink, blue, n)
    for (let i = 0; i < 3; i++) {
      feather(
        sign * (0.22 + i * 0.08),
        0.19 - i * 0.283,
        1.195 - 0.15 * i,
        sign * (1.32 - 0.18 * i),
        -0.33 - i * 0.506,
        0.45 - i * 0.129,
        0.222,
        1.57 - sign * 0.392,
        -0.66,
        ink,
        i === 1 ? gold : ice,
        n,
      )
    }
  }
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
    drawMantle(alpha)
    feather(0, 1.19, 1.26, 0, 2.193 + 0.052 * beat, -0.56 - 0.37 * plunge, 0.192, 0, 0, indigo, ice, 5)
    for (let sign = -1; sign <= 1; sign += 2) {
      ruff(sign)
      plate(0.638 * sign, -0.62, 0.26, 0.944 * sign, -1.402, 0.577, 0.185, bronze, gold)
      for (let i = -1; i <= 1; i++)
        plate(
          0.879 * sign,
          -1.228,
          0.501,
          (0.976 + 0.207 * i) * sign,
          -1.696 + 0.077 * i * i,
          0.94,
          0.078,
          bronze,
          sun,
        )
    }
    // A small glint rides the inset keel stone without washing out its border.
    place(p, 0, -0.692, 0.951)
    place(q, 0, -0.423, 1.12)
    shine.point(p, q, 0.041 * scale, ice, white, alpha)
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
