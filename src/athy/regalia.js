import * as T from 'three'
import { builder, gem } from './court'
import { rng, TAU } from '../mesh'
const { sin, cos, PI, pow, sqrt, max, abs } = Math
const brass = 0xffb454,
  ivory = 0xfff5d8,
  ruby = 0xe21d42,
  ink = 0x290d29
const bead = new T.SphereGeometry(1, 20, 14),
  pearl = new T.SphereGeometry(1, 10, 8)
const wire = new T.TorusGeometry(1, 0.062, 8, 36)
const jewel = new T.IcosahedronGeometry(1, 1)
// Surfaces are built once in local space. Vertex tints describe the folds,
// shafts and occluded roots. A second moving highlight is evaluated per pixel.
export function grid(cols, rows, sample) {
  const xyz = [],
    rgb = [],
    idx = [],
    c = new T.Color()
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const k = xyz.length / 3
      const [x, y, z] = sample(i / cols, j / rows, c)
      xyz.push(x, y, z)
      rgb.push(c.r, c.g, c.b)
      if (j && i) idx.push(k - cols - 2, k - cols - 1, k - 1, k - 1, k - cols - 1, k)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function tapered(points, radii, cols = 12, rows = 30) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const G = new T.TubeGeometry(path, rows, 1, cols)
  const attr = G.attributes.position,
    v = new T.Vector3()
  for (let j = 0; j <= rows; j++) {
    const p = path.getPointAt(j / rows)
    const a = (j / rows) * (radii.length - 1),
      i = Math.floor(a)
    const w = T.MathUtils.lerp(radii[i], radii[i + 1] ?? radii[i], a - i)
    for (let u = 0; u <= cols; u++) {
      const k = j * (cols + 1) + u
      v.fromBufferAttribute(attr, k).sub(p).multiplyScalar(w).add(p)
      attr.setXYZ(k, v.x, v.y, v.z)
    }
  }
  G.computeVertexNormals()
  return G
}
function plume(width, curve, bronze = false) {
  // A convex rachis and two scalloped barbs meeting at a raised fold.
  return grid(8, 21, (x, t, c) => {
    const u = 2 * x - 1,
      edge = abs(u)
    const w =
      width * pow(max(0.00001, sin(t * PI)), 0.63) * (1.14 - 0.29 * t) * (1 + 0.056 * sin(47 * t) * edge)
    const glint = (edge === 1 && t > 0.57) || (x === 0.5 && t < 0.72)
    c.set(bronze ? (glint ? 0xfff6bd : 0xffab4c) : glint ? 0xfffbe1 : 0xe9f4ff).multiplyScalar(
      (0.39 + 0.61 * t) * (1.1 - 0.24 * edge + 0.043 * cos(t * 56 - edge * 3)),
    )
    return [w * u + curve * t * t, t, w * (0.62 - 0.45 * edge) + (1 - cos(t * PI)) * 0.036]
  })
}
export function blossom() {
  const b = builder(),
    rand = rng(9301),
    inner = new T.Color(0x780627),
    mid = new T.Color(0xee1242),
    outer = new T.Color(0xff8281),
    tip = new T.Color(0xffdb9c)
  for (let j = 0; j < 38; j++) {
    const p = j / 38,
      theta = j * 2.39996
    const r = 0.054 + p * p * 0.51,
      h = 1.12 - 0.72 * p * p + 0.12 * rand()
    const petal = grid(17, 14, (x, t, c) => {
      const u = x * 2 - 1,
        v = abs(u),
        slope = p * 0.74 + 0.19
      const fold = 0.21 * sin(t * PI) - 0.21 * t ** 5
      const w = (0.086 + 0.37 * p) * (0.37 + t * 0.66) * sqrt(max(0.001, 1 - 0.51 * (t * 2 - 1) ** 2))
      const z =
        r * (0.31 + 0.74 * t) +
        t ** 2 * slope * 0.49 +
        0.16 * fold -
        (0.063 + p * 0.14) * u * u +
        0.081 * u * t +
        0.023 * sin(7 * u) * t ** 6
      c.copy(inner)
        .lerp(mid, t * 0.86)
        .lerp(outer, t ** 4 * 0.82)
        .lerp(tip, t ** 18 * 0.71)
        .multiplyScalar(0.54 + 0.38 * t + 0.21 * v + 0.064 * cos(15 * u + t))
      return [
        w * u,
        t * h * (1 - 0.18 * u * u) + 0.13 * fold - 0.043 * t ** 7 * cos(6 * u) + 0.08 * t * u,
        z,
      ]
    })
    b.add(petal, 0xffffff, 0, 0, 0, 1, 1, 1, 0, theta)
  }
  for (let i = 0; i < 9; i++)
    b.add(plume(0.155, 0.061), 0x399784, 0, 0, 0, 1.29, 1.13, 1, -1.34, (i * TAU) / 9, 0.21)
  return b.finish()
}
export function bramble() {
  const b = builder()
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7,
      h = 1.29 + 0.51 * sin(i * 7)
    const vine = tapered(
      [
        [0.11, -0.21, 0],
        [0.57, 0.21, -0.26],
        [0.66, h * 0.58, 0.06],
        [0.96, h * 0.83, 0.18],
        [1.36, h, 0.01],
        [1.62, h * 1.16, -0.22],
      ],
      [0.21, 0.136, 0.094, 0.047, 0.016, 0.001],
      9,
      30,
    )
    b.add(vine, 0x41102f, 0, 0, 0, 1, 1, 1, 0, a)
    b.add(vine, brass, 0, 0.02, 0, 0.98, 1.012, 0.95, 0, a + 0.061)
    for (let j = 0; j < 5; j++) {
      const t = 0.31 + 0.093 * j
      const v = vine.parameters.path.getPointAt(t).applyAxisAngle(new T.Vector3(0, 1, 0), a)
      b.add(
        tapered(
          [
            [0, 0, 0],
            [0.095, 0.19, 0],
            [0.11, 0.39, 0],
          ],
          [0.107, 0.063, 0.002],
          8,
          9,
        ),
        j % 2 ? 0xb41046 : 0x810531,
        v.x,
        v.y,
        v.z,
        1,
        1,
        1,
        j % 2 ? -0.8 : 0.91,
        a,
      )
    }
  }
  return b.finish()
}
export function sword(held = false) {
  const b = builder()
  // A diamond-section blade. Two hollow filigree fuller lines, curled guards,
  // an enamel teardrop, and a pommel cut in the shape of a second crown.
  const blade = grid(12, 54, (u, t, c) => {
    const a = u * TAU,
      x = sin(a),
      z = cos(a)
    const w =
      0.398 * Math.min(1, 0.021 + t * 7.8) * (0.87 + 0.18 * t + 0.16 * Math.exp(-((t - 0.88) ** 2) * 821))
    c.set(abs(x) < 0.22 ? ink : abs(x) < 0.67 ? 0xbc304a : abs(x) < 0.91 ? 0xffcf83 : ivory)
    return [x * w, t * 5.46, z * 0.141 * (1 - abs(x) * 0.8) * Math.min(1, 0.04 + t * 11)]
  })
  b.add(blade, 0xffffff, 0, 0, 0)
  for (let k of [-1, 1]) {
    b.add(
      tapered(
        [
          [0, 0.021, 0.001],
          [0.312, 0.69, 0.046],
          [0.384, 4.22, 0.039],
          [0.437, 4.81, 0.042],
          [0.421, 5.37, 0.031],
        ],
        [0.003, 0.038, 0.037, 0.052, 0.032],
        9,
        34,
      ),
      ivory,
      0,
      0,
      0,
      k,
      1,
      1,
    )
    for (let j = 0; j < 2; j++) {
      const path = tapered(
        [
          [0, 0.57, 0.136],
          [0.117, 1.1, 0.135],
          [0.14, 3.86, 0.14],
          [0.27, 4.73, 0.141],
          [0, 5.33, 0.18],
        ],
        [0.005, 0.013, 0.019, 0.032, 0.014],
        8,
        28,
      )
      b.add(path, brass, 0, 0, 0, k, 1, j ? -1 : 1)
      b.add(gem, brass, k * 0.14, 4.15, j ? -0.146 : 0.146, 0.076, 0.47, 0.073)
    }
    b.add(
      tapered(
        [
          [0, 5.43, 0],
          [0.71, 5.27, 0],
          [1.26, 5.57, 0],
          [1.61, 5.61, 0],
          [1.89, 5.29, 0],
        ],
        [0.187, 0.128, 0.066, 0.064, 0.004],
        12,
      ),
      brass,
      0,
      0,
      0,
      k,
      1,
      1,
    )
    b.add(
      tapered(
        [
          [0, 5.36, 0.01],
          [0.65, 5.07, 0.03],
          [1.29, 5.42, 0.02],
          [1.97, 5.57, 0],
        ],
        [0.12, 0.07, 0.032, 0.003],
        10,
      ),
      ivory,
      0,
      0,
      0,
      k,
      1,
      1,
    )
    for (let i = 0; i < 10; i++) {
      const h = 0.79 + 0.33 * sin(i * 0.35)
      b.add(
        plume(0.138, 0.157, i % 3 !== 0),
        i % 3 ? 0xffdda9 : ruby,
        k * (0.07 + i * 0.094),
        5.35 + i * 0.016,
        -0.05 * i,
        0.79,
        held ? h * 0.53 : h,
        1,
        -k * (0.198 + 0.11 * i),
      )
      b.add(pearl, ruby, k * (0.54 + i * 0.083), 5.29 + 0.037 * i, 0.089, 0.048, 0.051, 0.05)
    }
    const crest = held ? 0.64 : 1
    b.add(gem, brass, 0, 5.37, k * 0.106, 0.534, 0.946 * crest, 0.191)
    b.add(gem, ink, 0, 5.37, k * 0.171, 0.452, 0.829 * crest, 0.197)
    b.add(jewel, ruby, 0, 5.37, k * 0.26, 0.284, 0.52 * crest, 0.132)
    b.add(wire, brass, k * 0.69, 5.48, 0, 0.294, 0.313, 0.31)
  }
  for (let i = 0; i < 5; i++)
    b.add(gem, i % 2 ? ruby : brass, 0, 1.22 + 0.48 * i, 0.139, 0.055, 0.169, 0.021)
  // The duelling sword needs a one-handed hilt. Keep the long ceremonial
  // pommel and full-sized guard on the suspended execution swords.
  const radius = held ? 0.77 : 1
  const end = held ? 6.77 : 7.19
  const cap = held ? 0.47 : 1
  b.add(
    new T.CylinderGeometry(0.129 * radius, 0.121 * radius, end - 5.65, 20),
    ink,
    0,
    (end + 5.45) / 2,
    0,
  )
  for (let i = 0; i < (held ? 7 : 11); i++)
    b.add(wire, brass, 0, 5.87 + 0.111 * i, 0, 0.141 * radius, 0.141 * radius, 0.188, 0, 0, 1.57)
  b.add(wire, brass, 0, end, 0, 0.314, 0.451 * cap, 0.47)
  b.add(gem, brass, 0, end, 0, 0.27, 0.68 * cap, 0.24)
  b.add(jewel, ruby, 0, end + 0.02, 0.141, 0.18, 0.31 * cap, 0.133)
  return b.finish()
}
export function clasp() {
  const b = builder()
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    b.add(wire, brass, sin(a) * 0.48, 0.19, cos(a) * 0.48, 0.201, 0.55, 0.66, 0, a, PI / 2)
    b.add(gem, ivory, 0.8 * sin(a), 0.22, 0.8 * cos(a), 0.108, 0.15, 0.32, 0, a)
  }
  b.add(wire, brass, 0, 0.24, 0, 0.44, 0.44, 0.95, 0, 0, PI * 0.5)
  b.add(jewel, ruby, 0, 0.28, 0, 0.4, 0.4, 0.4)
  return b.finish()
}
