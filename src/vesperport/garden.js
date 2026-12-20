import * as T from 'three'
import { rng } from '../mesh.js'
const { cos, sin, PI } = Math
// Rounded clumps are built from folded, two-tone leaf sprays and fine twigs.
// They live in the tree's local space so the canopy follows the uprooted trunk.
export function maple({ rod, put, lathe, gem }) {
  const rand = rng(173)
  lathe(0, -1.858, 0, 0.68, 0.47, 0.48, 0xa95849, 14)
  lathe(0, -1.608, 0, 0.74, 0.74, 0.115, 0xf4ce8c, 14)
  lathe(0, -1.56, 0, 0.58, 0.58, 0.065, 0x5a342f, 14)
  for (let i = 0; i < 12; i++)
    gem(0.594 * sin((i * PI) / 6), -1.832, 0.594 * cos((i * PI) / 6), 0.077, 0.147, 0.077, 0xefaa54)
  const timber = 0x553038
  rod(0, -1.56, 0, -0.16, -0.41, 0.09, 0.206, timber, 10)
  rod(-0.16, -0.42, 0.09, 0.09, 0.66, -0.083, 0.153, timber, 9)
  rod(0.09, 0.64, -0.083, 0.011, 1.93, 0.26, 0.093, timber, 8)
  const v = [],
    n = [],
    colors = [],
    index = []
  const a = new T.Vector3(),
    b = new T.Vector3(),
    h = new T.Vector3(),
    tint = new T.Color()
  for (let j = 0; j < 16; j++) {
    const t = 2.4 * j,
      r = j < 11 ? 1.18 + rand() * 0.55 : rand() * 0.84,
      x = sin(t) * r,
      z = cos(t) * r
    const y = 0.69 + j * 0.111 + rand() * 0.23
    rod(j < 9 ? -0.16 : 0.09, j < 9 ? -0.38 : 0.53, 0, x * 0.61, y - 0.55, z * 0.61, 0.066, timber, 6)
    for (let k = -1; k <= 1; k++) {
      const u = x + cos(t) * 0.43 * k,
        w = z - sin(t) * 0.43 * k
      rod(x * 0.61, y - 0.55, z * 0.61, u, y, w, 0.029, timber, 5)
      for (let i = 0; i < 22; i++) {
        const angle = rand() * 2 * PI,
          rad = Math.sqrt(rand()),
          l = 0.146 + rand() * 0.176
        const cx = u + 0.712 * cos(angle) * rad,
          cy = y + (1 - rad) * 0.71 + 0.5 * rand() - 0.18,
          cz = w + 0.691 * sin(angle) * rad
        a.set(cos(angle) * l, 0.28 * l * (rand() - 0.65), sin(angle) * l)
        b.set(sin(angle) * l * 0.65, l * 0.49 * (rand() - 0.53), -cos(angle) * l * 0.65)
        h.set(cos(angle) * rad, 0.64 + rand(), sin(angle) * rad).normalize()
        tint.setHSL(
          0.976 + 0.027 * cy + rand() * 0.049,
          0.55 + rand() * 0.33,
          0.27 + 0.1 * cy + rand() * 0.18,
          T.SRGBColorSpace,
        )
        const base = v.length / 3
        for (const [f, g, drop] of [
          [-1, 0, -0.012],
          [0, -1, 0],
          [1, 0, -0.11],
          [0, 1, 0],
          [0.04, 0, 0.056],
        ]) {
          v.push(cx + a.x * f + b.x * g, cy + a.y * f + b.y * g + drop, cz + a.z * f + b.z * g)
          n.push(h.x, h.y, h.z)
          const d = 0.72 + (f + 1) * 0.26
          colors.push(tint.r * d, tint.g * d, tint.b * d, 0)
        }
        index.push(
          base,
          base + 1,
          base + 4,
          base + 1,
          base + 2,
          base + 4,
          base + 2,
          base + 3,
          base + 4,
          base + 3,
          base,
          base + 4,
        )
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setIndex(index)
  put(g, 0xffffff, 0, 0, 0)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
}

export function festoon({ rod, lathe, gem, box, put }) {
  const at = (x) => 0.92 - 1.35 * (1 - (x * x) / 36)
  for (let i = -9; i < 9; i++) {
    const x = (i * 2) / 3,
      y = at(x),
      b = x + 2 / 3
    rod(x, y, 0, b, at(b), 0, 0.026, 0x3a2335)
    if (i % 3 === 0) {
      rod(x, y, 0, x, y - 0.47, 0, 0.015, 0xf4b064)
      const l = 1 + (i === 0 ? 0.46 : 0)
      put(
        new T.SphereGeometry(0.242, 10, 8).scale(l, 1.36 * l, l),
        i % 2 ? 0xff9041 : 0xffbd58,
        x,
        y - 0.587,
        0,
        0,
        0,
        0,
        1.76,
      )
      for (const sign of [-1, 1])
        lathe(x, y - 0.587 + sign * 0.294 * l, 0, 0.123 * l, 0.142 * l, 0.077, 0x522438)
      gem(x, y - 0.61 - 0.481 * l, 0, 0.075, 0.16, 0.075, 0xe65134)
    } else {
      const mat = i % 2 ? 0x9c213e : 0x204858
      box(x, y - 0.31, 0, 0.39, 0.57, 0.023, mat, 0, 0, 0.061 * x)
      gem(x, y - 0.61, 0, 0.199, 0.197, 0.025, mat)
      gem(x, y - 0.34, 0.019, 0.079, 0.156, 0.022, 0xffcd74, 0.35)
    }
  }
}
