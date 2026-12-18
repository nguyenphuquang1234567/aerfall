// The same sleeping face appears in the palm and in miniature below each
// hook. Carve two complementary shells so the break is visible in profile.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { atelier } from './porcelain'
import { surface, TAU } from '../mesh'
const { sin, cos, PI, abs, sqrt, max, exp } = Math
const ink = 0x140e1e,
  plum = 0x3d172c,
  onyx = 0x211426,
  ruby = 0xbc0e3e
const bronze = 0x95523b,
  gold = 0xe8ad64,
  ivory = 0xffe4df
const sides = [-1, 1]

function relief(x, y) {
  const t = 1 - x * x - y * y
  const nose = 0.122 * exp(-x * x * 64 - (y + 0.14) ** 2 * 17)
  const eyes = 0.065 * exp(-((abs(x) - 0.44) ** 2) * 14 - (y - 0.093) ** 2 * 41)
  return 0.038 + 0.29 * max(0, t) + nose - eyes
}
function seam(y) {
  const v = y * 6.4
  return (0.064 * (1 - 2 * abs(v - Math.floor(v) - 0.5)) - 0.033) * (0.97 - y * y)
}
export function halfFace(s, small = false) {
  const b = atelier()
  // Make the rim wider at the temple, tapered at the chin.
  function shell(u, v, back = false) {
    const y = -cos(u * PI),
      width = sin(u * PI) * (0.868 + 0.154 * y)
    const x = seam(y) * (1 - v) + v * width * s
    return [x, y, relief(x, y) - (back ? 0.074 : 0)]
  }
  const rows = small ? 14 : 44,
    cols = small ? 9 : 19
  b.shape(
    surface(rows, cols, (u, v) => shell(u, v)),
    ivory,
  )
  b.shape(
    surface(rows, cols, (u, v) => shell(u, v, true)),
    plum,
  )
  for (const edge of [0, 1]) {
    b.shape(
      surface(rows, 1, (u, v) => shell(u, edge, v === 1)),
      edge ? bronze : ruby,
    )
    const line = []
    for (let i = 0; i <= rows; i++) line.push(shell(i / rows, edge))
    b.stem(line, edge ? 0.026 : 0.009, edge ? gold : bronze, 0.96, rows, 5)
  }
  const on = (x, y, h = 0.014) => [x * s, y, relief(x, y) + h]
  function paint(path, w, c, tip = 0.12) {
    b.stem(
      path.map(([x, y]) => on(x, y)),
      w,
      c,
      tip,
      small ? 6 : 14,
      5,
    )
  }
  b.shape(
    surface(small ? 10 : 24, 3, (u, v) => {
      const x = 0.142 + 0.628 * u
      return on(
        x,
        0.04 - 0.085 * sin(PI * u) + 0.15 * u ** 3 + (0.013 + 0.077 * sin(PI * u)) * (v - 0.5),
        0.022,
      )
    }),
    ink,
  )
  paint(
    [
      [0.21, 0.244],
      [0.36, 0.326],
      [0.608, 0.305],
      [0.752, 0.224],
    ],
    0.024,
    plum,
  )
  paint(
    [
      [0.445, -0.067],
      [0.458, -0.173],
      [0.456, -0.304],
    ],
    0.022,
    ruby,
    0.51,
  )
  b.gem(...on(0.456, -0.309, 0.026), 0.047, 0.102, ruby)
  paint(
    [
      [0.0, -0.472],
      [0.096, -0.486],
      [0.21, -0.453],
      [0.3, -0.382],
    ],
    0.028,
    plum,
  )
  if (!small) {
    for (let k = 0; k < 3; k++) {
      const x = 0.47 + k * 0.073
      paint(
        [
          [x, -0.027 + 0.04 * k],
          [x + 0.077, -0.07 + 0.054 * k],
          [x + 0.135, -0.054 + 0.07 * k],
        ],
        0.017,
        ink,
      )
    }
    paint(
      [
        [0.689, -0.165],
        [0.54, -0.248],
        [0.569, -0.396],
        [0.418, -0.505],
        [0.386, -0.616],
      ],
      0.014,
      bronze,
      0.46,
    )
    b.gem(...on(0.118, 0.59), 0.084, 0.19, gold)
    b.gem(...on(0.118, 0.59, 0.051), 0.049, 0.127, ruby)
    paint(
      [
        [0.13, 0.49],
        [0.29, 0.68],
        [0.396, 0.62],
        [0.364, 0.48],
        [0.298, 0.563],
      ],
      0.019,
      bronze,
    )
    for (let i = 0; i < 3; i++) {
      const y = 0.63 - 0.195 * i
      b.stem(
        [[seam(y), y, relief(0, y) + 0.022], on(0.069, y, 0.03), on(0.095, y, 0.01)],
        0.017,
        gold,
        0.74,
        6,
      )
    }
  }
  return b.finish()
}

// A rag doll suspended from the needle tip at (0,0,0). The little
// ceramic face, its rim and the black bonnet follow a common pivot.
export function poppet() {
  const b = atelier()
  b.stem(
    [
      [0, 0, 0],
      [0, -0.14, 0],
      [0, -0.44, 0],
    ],
    0.04,
    gold,
    1,
    6,
  )
  const faces = []
  b.egg(0, -0.69, -0.08, 0.67, 0.683, 0.505, onyx)
  for (const s of sides) {
    const mask = halfFace(s, true)
    mask.scale(0.626, 0.615, 0.61)
    faces.push(mask.rotateX(-0.18).translate(0, -0.662, 0.303))
    b.egg(s * 0.604, -0.743, -0.057, 0.109, 0.138, 0.186, bronze)
    b.gem(s * 0.616, -0.92, 0.041, 0.081, 0.154, ruby)
  }
  b.post(0, -1.357, 0, 0.157, 0.246, gold)
  // Pleated mourning collar, tapered waist, and bell skirt with ruched hem.
  function fold(u, v) {
    const a = v * TAU,
      fold = cos(a * 10 + u * 0.91)
    const r = 0.31 - 0.134 * sin(u * PI * 1.35) + 0.357 * u * u + 0.069 * fold * u
    return [r * sin(a), -1.44 - u * 1.31 + u * u * 0.082 * fold, 0.78 * r * cos(a)]
  }
  b.shape(surface(12, 40, fold), plum)
  for (const [from, to, c] of [
    [0.0, 0.12, ivory],
    [0.32, 0.44, ruby],
    [0.848, 0.89, gold],
    [0.92, 1, ink],
  ])
    b.shape(
      surface(3, 40, (u, v) => {
        const [x, y, z] = fold(from + u * (to - from), v)
        return [x * 1.037, y, z * 1.037]
      }),
      c,
    )
  b.shape(
    surface(5, 36, (u, v) => {
      const a = v * TAU,
        r = 0.17 + 0.417 * u
      return [r * sin(a), -1.217 - 0.29 * u + 0.064 * cos(9 * a) * u, r * cos(a)]
    }),
    ivory,
  )
  b.gem(0, -1.47, 0.42, 0.156, 0.225, ruby)
  for (const s of sides) {
    b.egg(0.43 * s, -1.51, 0, 0.179, 0.135, 0.153, gold)
    b.stem(
      [
        [0.24 * s, -2.54, 0],
        [0.226 * s, -2.83, 0],
        [0.26 * s, -3.11, 0.02],
      ],
      0.089,
      ivory,
      0.79,
      7,
    )
    b.egg(0.27 * s, -3.14, 0.027, 0.116, 0.161, 0.135, ink, 0, -0.45)
  }
  faces.push(b.finish())
  const complete = mergeGeometries(faces)
  for (const part of faces) part.dispose()
  return complete
}

export function sleeve() {
  const b = atelier()
  b.shape(
    surface(9, 14, (u, v) => {
      const a = v * TAU,
        r = 0.108 + 0.08 * sin(PI * u * 1.5) + 0.158 * u * u
      return [r * sin(a), -0.82 * u, r * cos(a)]
    }),
    ruby,
  )
  b.post(0, -0.789, 0, 0.2, 0.111, bronze, 0.91)
  b.egg(0, -0.884, 0, 0.103, 0.191, 0.119, ivory)
  b.gem(0, -0.166, 0.18, 0.058, 0.124, gold)
  return b.finish()
}

// The link follows a flattened racetrack with an octagonal bevel. A
// polished ridge down the outside catches the light when the chain twists.
export function link(mobile) {
  const b = atelier()
  function rail(u, v, radius) {
    const a = TAU * u,
      p = TAU * v
    const w = 0.41 + 0.041 * cos(2 * a)
    const x = w * sin(a),
      z = 0.862 * cos(a)
    const d = 1 / sqrt((0.862 * sin(a)) ** 2 + (w * cos(a)) ** 2)
    const bevel = radius * (0.92 + 0.072 * cos(4 * p))
    return [x + 0.862 * sin(a) * d * cos(p) * bevel, bevel * sin(p), z + w * cos(a) * d * cos(p) * bevel]
  }
  const steps = mobile ? 16 : 24
  b.shape(
    surface(steps, mobile ? 6 : 8, (u, v) => rail(u, v, 0.149)),
    0x35223b,
  )
  b.shape(
    surface(steps, 2, (u, v) => rail(u, v * 0.096 + 0.207, 0.165)),
    0xd2a985,
  )
  b.shape(
    surface(steps, 2, (u, v) => rail(u, v * 0.102 + 0.7, 0.165)),
    0xd9d2cf,
  )
  for (const s of sides) {
    const x = 0.45 * s
    b.shape(
      surface(6, 8, (u, v) => {
        const radius = 0.189 + 0.039 * sin(PI * u)
        return [x + radius * cos(TAU * v), radius * sin(TAU * v), 0.434 * (u - 0.5)]
      }),
      bronze,
    )
    b.gem(x, 0.203, 0, 0.111, 0.071, gold)
    b.gem(x, 0.253, 0, 0.079, 0.058, ruby)
  }
  return b.finish()
}
