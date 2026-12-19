// Sculpt the three suits in joint-local coordinates. Closed rows share
// seam normals. Colour, polish and the fabric's free length travel with
// each vertex, so a retainer still fits in a single opaque draw.
import * as T from 'three'
import { TAU } from '../mesh'

const { sin, cos, PI, abs, max } = Math
const sides = [-1, 1]
const dye = (hex, metal = 0) => [new T.Color(hex), metal]
const ink = dye(0x100e1c),
  leather = dye(0x241928, 0.16),
  dusk = dye(0x333049),
  iron = dye(0x333044, 0.89),
  blue = dye(0x514f68, 0.82),
  dark = dye(0x201a2c, 0.77),
  pale = dye(0x998b9b, 0.87),
  steel = dye(0xdfdad4, 0.92),
  brass = dye(0x94603d, 0.82),
  gold = dye(0xdeb370, 0.81),
  bone = dye(0xe7d7ba, 0.17),
  chalk = dye(0xffeed6, 0.14),
  claret = dye(0x580e28),
  wine = dye(0x9e1531),
  red = dye(0xed2840, 0.32),
  enamel = dye(0x8c0a21, 0.64),
  fire = [new T.Color(3.1, 0.037, 0.069), 0]
const bell = (u) => sin(PI * u)
const taper = (u) => Math.pow(max(0, bell(u)), 0.64)
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const blend = (a, b, u) => a.map((x, i) => x * (1 - u) + b[i] * u)
const curve = ([a, b, c], u) => blend(blend(a, b, u), blend(b, c, u), u)

export function carver() {
  const points = [],
    colors = [],
    props = [],
    joints = [],
    idx = [],
    rings = []
  let joint = 0
  function patch(m, n, mat, point, round = false) {
    for (let i = 0; i <= m; i++) {
      if (round) rings.push([points.length / 3, points.length / 3 + n])
      for (let j = 0; j <= n; j++) {
        const u = i / m,
          v = j / n,
          k = points.length / 3
        const [x, y, z, shade = 1, flutter = 0] = point(u, v)
        const [c, metal] = mat
        points.push(x, y, z)
        colors.push(c.r * shade, c.g * shade, c.b * shade)
        props.push(metal, flutter)
        joints.push(joint)
        if (i && j) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  }
  // Each row gives height, half-width, depth, centre of depth, shading
  // and the drop at the middle of the armour plate.
  function loft(mat, rows, flute = 0, segments = 20, offset = 0) {
    patch(
      rows.length - 1,
      segments,
      mat,
      (u, v) => {
        const [y, w, d, z = 0, q = 1, fall = 0] = rows[Math.round(u * (rows.length - 1))],
          a = v * TAU,
          k = 1 + flute * cos(a * 8)
        return [offset + w * sin(a) * k, y - fall * max(0, cos(a)) ** 5, z + d * cos(a) * k, q]
      },
      true,
    )
  }
  // Bevelled strips, from curved blades to piping and feathers.
  function leaf(mat, path, width, axis = [1, 0, 0], ridge = [0, 0, 1], thick = 0.01, n = 9, tail = 0) {
    patch(n, 4, mat, (u, v) => {
      const w = (1 - u) ** 0.76 * (0.42 + u * 1.98),
        r = 2 * v - 1
      return [
        ...add(add(curve(path, u), axis, r * w * width), ridge, (1 - abs(r)) * thick * w),
        0.5 + 0.58 * bell(v) + 0.26 * u,
        tail * u * u,
      ]
    })
  }
  function seam(mat, path, r = 0.008, n = 8, taper = 0.45) {
    const line = new T.QuadraticBezierCurve3(...path.map((p) => new T.Vector3(...p)))
    const { normals, binormals } = line.computeFrenetFrames(n, false)
    const ps = line.getSpacedPoints(n)
    patch(
      n,
      5,
      mat,
      (u, v) => {
        const a = v * TAU,
          h = r * (1 + (taper - 1) * u)
        const i = Math.round(u * n)
        return ps[i]
          .clone()
          .addScaledVector(normals[i], h * cos(a))
          .addScaledVector(binormals[i], h * sin(a))
          .toArray()
      },
      true,
    )
  }
  function stud(mat, x, y, z, w, h = w, d = w) {
    patch(
      6,
      10,
      mat,
      (u, v) => [
        x + w * cos(TAU * v) * bell(u),
        y - h * cos(u * PI),
        z + d * sin(TAU * v) * bell(u),
        0.65 + 0.42 * u,
      ],
      true,
    )
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [key, arr, n] of [
      ['position', points, 3],
      ['color', colors, 3],
      ['finish', props, 2],
      ['joint', joints, 1],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n))
    g.setIndex(idx)
    g.computeVertexNormals()
    const normal = g.attributes.normal,
      a = new T.Vector3(),
      b = new T.Vector3()
    for (const [s, e] of rings) {
      a.fromBufferAttribute(normal, s).add(b.fromBufferAttribute(normal, e)).normalize()
      normal.setXYZ(s, a.x, a.y, a.z)
      normal.setXYZ(e, a.x, a.y, a.z)
    }
    return g
  }
  return {
    patch,
    loft,
    leaf,
    seam,
    stud,
    finish,
    bind(j) {
      joint = j
    },
  }
}

function brooch(b, x, y, z, size) {
  b.stud(brass, x, y, z, size, size * 1.38, size * 0.48)
  b.stud(gold, x, y, z + size * 0.17, size * 0.91, size * 1.23, size * 0.49)
  b.stud(enamel, x, y, z + size * 0.34, size * 0.72, size * 1.05, size * 0.56)
  b.stud(chalk, x - size * 0.22, y + size * 0.49, z + size * 0.81, size * 0.112, size * 0.19, size * 0.06)
}
function mail(b, i) {
  const heavy = i === 2,
    slender = i === 1,
    w = heavy ? 1.19 : slender ? 0.87 : 1
  b.loft(ink, [
    [-0.17, 0.135, 0.102],
    [-0.09, 0.199, 0.133],
    [0.11, 0.146, 0.122],
    [0.36, 0.249 * w, 0.143],
    [0.44, 0.227 * w, 0.144],
    [0.52, 0.084, 0.092],
    [0.658, 0.076, 0.076],
  ])
  // Cupped faulds overlap from the narrow waist up to the collar.
  for (let j = 0; j < 4; j++) {
    const h = 0.065 + j * 0.063,
      r = (0.151 + 0.022 * j) * w,
      d = 0.134 + 0.011 * j
    b.loft(
      slender ? leather : iron,
      [
        [h - 0.047, r * 0.86, d * 0.85, 0, 0.32, 0.043],
        [h, r, d, 0, 1.11, 0.056],
        [h + 0.055, r + 0.008, d, 0, 0.44, 0.061],
        [h + 0.087, r, d * 0.87, 0, 0.36, 0.05],
      ],
      0.023,
      24,
    )
    b.loft(
      j === 0 ? gold : heavy ? pale : brass,
      [
        [h - 0.006, r, d, 0, 0.8, 0.056],
        [h + 0.007, r + 0.003, d + 0.003, 0, 1.1, 0.056],
      ],
      0.023,
      24,
    )
  }
  b.loft(
    slender ? dusk : dark,
    [
      [0.262, 0.217 * w, 0.166, 0, 0.54, 0.094],
      [0.297, 0.255 * w, 0.198, 0, 1, 0.094],
      [0.39, 0.261 * w, 0.184, 0, 1],
      [0.48, 0.22 * w, 0.142],
      [0.548, 0.113, 0.104],
    ],
    0.028,
    32,
  )
  b.loft(leather, [
    [-0.084, 0.196 * w, 0.147, 0, 0.63, 0.022],
    [-0.009, 0.183 * w, 0.151, 0, 0.92, 0.022],
  ])
  for (const y of [-0.086, -0.012])
    b.loft(brass, [
      [y, 0.199 * w, 0.152, 0, 0.75, 0.022],
      [y + 0.009, 0.196 * w, 0.153, 0, 0.89, 0.022],
    ])
  for (const s of sides) {
    // Raised ribs bent around the chest. Leave dark recesses between.
    for (let j = 0; j < 4; j++) {
      const h = 0.254 + j * 0.046
      const path = [
        [s * 0.012, h - 0.094, 0.2],
        [s * 0.135 * w, h + 0.056, 0.206],
        [s * (0.25 - 0.012 * j) * w, h + 0.032, 0.071],
      ]
      b.leaf(
        slender ? bone : heavy ? blue : iron,
        path,
        j === 3 ? 0.049 : 0.037,
        [0, 1, 0],
        [0, 0, 1],
        0.019,
      )
      b.seam(j === 3 ? gold : slender ? brass : pale, path, 0.009, 8, 0.12)
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.048 * j - 0.099
      b.seam(
        j === 0 ? brass : gold,
        [
          [s * 0.191 * w, y + 0.089, 0],
          [s * 0.159 * w, y - 0.089, 0.132],
          [s * 0.046, y, 0.168],
        ],
        0.006,
        9,
        0.84,
      )
    }
  }
  b.leaf(
    gold,
    [
      [0, 0.411, 0.176],
      [0, 0.317, 0.221],
      [0, 0.06, 0.172],
    ],
    0.039,
  )
  brooch(b, 0, 0.369, 0.206, 0.047)
  brooch(b, 0, -0.052, 0.163, 0.031)
  // Gathered scarf, layered rather than a rigid neck cylinder.
  for (let j = 0; j < 3; j++) {
    const w = 0.213 - 0.027 * j
    b.patch(
      5,
      32,
      j === 0 ? claret : slender ? dusk : wine,
      (u, v) => {
        const a = v * TAU,
          r = w + 0.019 * bell(u) - 0.02 * u
        return [
          r * sin(a),
          0.395 + 0.046 * j + 0.112 * u - sin(a * 2 + j) * 0.019 - max(0, cos(a)) * 0.064 * (1 - u),
          0.01 + r * 0.93 * cos(a),
          0.36 + 0.67 * bell(u) + 0.2 * u,
        ]
      },
      true,
    )
  }
  for (const s of sides) {
    if (slender) continue
    // The padded undercap closes the armhole when the shoulder rolls.
    b.stud(
      dark,
      s * (heavy ? 0.298 : 0.253),
      0.399,
      0,
      heavy ? 0.192 : 0.136,
      0.144,
      heavy ? 0.176 : 0.129,
    )
    if (heavy) {
      // Gilt reliquaries over the armour, angled out from the gorget.
      const cap = (u, v, h = 0) => {
        const a = PI * (v - 0.5) * 1.31
        const r = (0.12 + 0.156 * bell(0.74 * u) + h) * (0.9 + 0.12 * cos(6 * a))
        return [
          s * (0.333 + sin(a) * r),
          0.661 - 0.312 * u + 0.076 * sin(a) - 0.082 * bell(v) * u ** 3,
          0.019 + r * cos(a),
          0.48 + 0.57 * bell(0.67 * u),
        ]
      }
      b.patch(9, 24, dark, cap)
      b.patch(1, 24, gold, (u, v) => cap(0.934 + 0.061 * u, v, 0.006))
      b.patch(1, 24, brass, (u, v) => cap(0.832 + 0.034 * u, v, 0.005))
      b.patch(2, 24, iron, (u, v) => blend([s * 0.273, 0.58, 0, 0.67], cap(0, v), u))
      for (const t of [-1, 1]) {
        b.patch(8, 1, brass, (u, v) => cap(u, 0.5 + t * (0.198 * (1 - u) + 0.041 + 0.015 * v), 0.006))
        b.leaf(
          gold,
          [
            [s * 0.333, 0.427, 0.313],
            [s * (0.333 + 0.129 * t), 0.52, 0.295],
            [s * (0.333 + 0.145 * t), 0.633, 0.18],
          ],
          0.018,
          [0.8, 0, 0],
          [0, 0, 1],
          0.014,
        )
      }
      brooch(b, 0.333 * s, 0.433, 0.309, 0.039)
    } else {
      for (let k = 0; k < 4; k++) {
        b.leaf(
          k === 0 ? pale : blue,
          [
            [s * 0.231, 0.328, 0.109],
            [s * 0.34, 0.55 - k * 0.043, 0.071],
            [s * (0.446 + 0.033 * k), 0.651 - 0.069 * k, -0.164],
          ],
          0.047,
          [0, 1, 0.36],
          [s, 0, 0.7],
          0.032,
        )
      }
    }
    // Swept pauldrons with a distinct lip, a shadow under the edge,
    // and a central ridge. Larger three-piece spaulders on the axe bearer.
    const span = heavy ? 0.27 : 0.142
    for (let j = 0; j < (heavy ? 3 : 2); j++) {
      const plate = (u, v, lift = 0) => {
        const a = (v - 0.5) * PI * 1.42
        const r = span * (0.64 + 0.22 * bell(u * 0.8) + 0.18 * u) * (1 - 0.083 * j) + lift
        return [
          s * (0.235 + 0.046 * j + r * cos(a) * (0.54 + 0.6 * u)),
          0.508 -
            0.072 * j -
            0.131 * u +
            (0.065 + 0.076 * u) * cos(a) ** 4 +
            0.052 * cos(a) -
            0.09 * abs(sin(a)),
          r * sin(a) - 0.01,
          0.46 + 0.66 * bell(0.8 * u) + 0.11 * cos(5 * a),
        ]
      }
      b.patch(6, 24, j === 0 ? blue : iron, plate)
      b.patch(3, 24, iron, (u, v) => blend([s * 0.163, 0.482 - 0.04 * j, -0.018, 0.32], plate(0, v), u))
      for (const t of [0.28, 0.5, 0.72])
        b.patch(5, 2, brass, (u, v) => plate(u, t + (v - 0.5) * 0.018 * (1 - u), 0.004))
      b.patch(2, 24, j ? brass : gold, (u, v) => plate(0.91 + 0.09 * u, v, 0.004))
      b.patch(1, 24, dark, (u, v) => blend(plate(1, v), [s * 0.246, 0.35 - 0.063 * j, 0, 0.22], u))
    }
  }
}

function tails(b, i) {
  const robe = i === 1
  // Wrap the hips. The front opening separates into two pleated panels
  // and the back trails the turn, weighted towards the free corners.
  const span = robe ? 3.07 : 2.73
  for (let layer = 0; layer < 2; layer++) {
    const panel = (u, v, extra = 0) => {
      const angle = 2 * v - 1,
        a = PI + angle * (span - 0.32 * layer - 0.28 * u)
      const fold = sin(10 * a + 0.57 * sin(a) * u) + 0.26 * cos(21 * a - 0.4)
      const r = 0.187 + 0.013 * layer + u * (0.19 + 0.09 * u + 0.045 * fold) + extra
      const f = abs(angle),
        point = 0.06 * cos(5 * a) + 0.018 * sin(19 * a)
      const length = robe ? 1.01 - 0.12 * f : (i === 2 ? 0.68 : 0.84) - 0.42 * f * f
      return [
        sin(a) * r,
        -0.007 - u * (length * (1 - 0.29 * layer) + point),
        r * cos(a) * 0.87 - u * u * 0.26,
        0.71 + 0.3 * fold - 0.25 * (1 - u),
        u * u,
      ]
    }
    b.patch(10, 64, layer ? (robe ? claret : dark) : robe ? ink : claret, panel)
    for (const row of [0.88, 0.975])
      b.patch(1, 64, layer ? brass : wine, (u, v) => panel(row + 0.016 * u, v, 0.003))
    for (const s of sides)
      b.patch(10, 2, layer ? gold : brass, (u, v) => panel(u, s > 0 ? 1 - 0.012 * v : 0.012 * v, 0.003))
  }
  for (const s of sides) {
    // Split heraldic front stole with a weighted brass hem.
    const part = (u, v, l = 0) => {
      const w = (2 * v - 1) * (0.047 + 0.021 * bell(u) - 0.024 * u)
      return [
        s * (0.041 + 0.068 * u + w),
        -0.07 - (robe ? 0.81 : 0.466) * u + 0.093 * u ** 4 * abs(2 * v - 1),
        0.161 + 0.252 * bell(u * 0.78) + 0.031 * sin(v * 5 + u * 2) + l,
        0.63 + 0.34 * bell(v),
        u * u * 0.55,
      ]
    }
    b.patch(14, 8, robe ? dusk : i === 2 ? dark : wine, part)
    if (i === 2) b.patch(14, 1, brass, (u, v) => part(u, 0.45 + v * 0.09, 0.003))
    b.patch(1, 8, gold, (u, v) => part(0.947 + u * 0.026, v, 0.003))
    if (robe) continue
    for (let k = 0; k < 3; k++) {
      const tasset = (u, v, lift = 0) => {
        const a = 0.41 + 2.22 * v,
          r = 0.209 + 0.035 * k + 0.05 * u + lift
        return [
          s * r * sin(a),
          -0.02 - 0.077 * k - u * (0.081 + 0.067 * bell(v)),
          r * cos(a) * 0.9 + 0.026,
          0.46 + 0.55 * u + 0.16 * sin(7 * a),
        ]
      }
      b.patch(4, 14, iron, tasset)
      b.patch(1, 14, k === 2 ? gold : brass, (u, v) => tasset(0.92 + 0.08 * u, v, 0.004))
    }
  }
}

function mantle(b, i) {
  const veiled = i === 1,
    heavy = i === 2
  const cloth = (u, v, lift = 0) => {
    const a = PI + (v - 0.5) * (veiled ? 5.32 - 1.74 * u : 3.95 - 1.03 * u)
    const pleat = cos(9 * a + 0.63 * bell(u)) + sin(17 * a + 0.1) * 0.34
    const r =
      0.138 +
      (veiled ? 0.234 : heavy ? 0.305 : 0.201) * Math.min(1, u * 4) ** 0.72 +
      0.157 * u +
      0.038 * pleat * u +
      lift
    const l = (veiled ? 1.46 : heavy ? 1.07 : 1.16) * (0.8 + 0.17 * cos(5 * a) + 0.065 * cos(11 * a))
    return [
      sin(a) * r,
      0.518 - u * l - 0.06 * bell(u),
      r * cos(a) * 0.83 - u * u * (veiled ? 0.52 : 0.41),
      0.76 + 0.24 * pleat - 0.3 * u,
      u * u,
    ]
  }
  b.patch(15, 64, veiled ? dark : heavy ? claret : wine, cloth)
  for (const y of [0.913, 0.952]) b.patch(1, 64, brass, (u, v) => cloth(y + u * 0.009, v, 0.004))
  // Gold thread along the central pleat. Follow the same deforming
  // rest surface as the cape rather than hanging a decal behind it.
  for (const s of sides) {
    const motif = (u, v, shift) =>
      cloth(0.198 + 0.513 * u, 0.5 + s * (shift + 0.044 * bell(u) ** 1.6 + 0.004 * v), 0.006)
    b.patch(20, 1, brass, (u, v) => motif(u, v, 0))
    b.patch(20, 1, gold, (u, v) => motif(u, v, 0.009))
    for (let k = 0; k < 3; k++)
      b.patch(8, 2, k === 1 ? gold : brass, (u, v) =>
        cloth(0.31 + 0.065 * k + 0.124 * u, 0.5 + s * (0.055 + 0.057 * u + 0.012 * bell(u) * v), 0.008),
      )
  }
  for (const s of sides) {
    b.patch(15, 1, veiled ? gold : brass, (u, v) => cloth(u, s < 0 ? 0.009 * v : 1 - 0.009 * v, 0.004))
    if (veiled) {
      // Fallen feather stole on the shoulders.
      for (let j = 0; j < 9; j++) {
        const a = j * 0.39,
          r = 0.29 + 0.048 * cos(4 * a)
        b.leaf(
          j % 2 ? bone : chalk,
          [
            [s * 0.118, 0.49, 0.04],
            [s * (0.25 + 0.073 * sin(a)), 0.49, 0.23 * cos(a)],
            [s * (0.206 + 0.14 * sin(a)), 0.157 + 0.071 * sin(a), r * cos(a)],
          ],
          0.069,
          [cos(a), 0, -s * sin(a)],
          [s * sin(a), 0, cos(a)],
          0.028,
        )
      }
    }
  }
}

// A hooked bevor, hinged cheek wings and a swept horsehair comb.
function rook(b) {
  b.loft(
    dark,
    [
      [-0.144, 0.051, 0.055, 0.022],
      [-0.083, 0.112, 0.119],
      [0.012, 0.121, 0.14],
      [0.076, 0.118, 0.135, -0.01],
      [0.141, 0.082, 0.086, -0.039],
      [0.169, 0.007, 0.023, -0.059],
    ],
    0.018,
    32,
  )
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      const t = j / 4
      b.leaf(
        j % 2 ? iron : blue,
        [
          [s * 0.081, -0.074, 0.056],
          [s * 0.16, 0.1 - 0.13 * t, -0.078],
          [s * (0.157 + 0.019 * j), 0.292 - 0.312 * t, -0.19 - 0.081 * t],
        ],
        0.052,
        [0, 1, 0.25],
        [s, 0, 0],
        0.023,
      )
    }
    const path = [
      [s * 0.022, 0.015, 0.145],
      [s * 0.122, 0.038, 0.108],
      [s * 0.19, 0.33, -0.169],
    ]
    b.seam(gold, path, 0.017, 14, 0.018)
    b.stud(brass, s * 0.121, 0.031, 0.052, 0.014, 0.038, 0.036)
    b.stud(enamel, s * 0.135, 0.031, 0.052, 0.009, 0.022, 0.022)
    b.leaf(
      fire,
      [
        [s * 0.012, 0.003, 0.152],
        [s * 0.067, 0.011, 0.149],
        [s * 0.114, 0.041, 0.088],
      ],
      0.013,
      [0, 1, 0],
    )
    b.leaf(
      blue,
      [
        [0, 0.061, 0.149],
        [s * 0.079, 0.083, 0.097],
        [s * 0.13, 0.121, -0.096],
      ],
      0.069,
      [0, 1, 0],
      [0, 0, 1],
      0.012,
    )
    const beak = (u, v, lift = 0) => [
      s * v * (0.108 - 0.036 * u),
      -0.005 + 0.043 * v - u * (0.171 - 0.054 * v),
      0.179 + 0.091 * u - 0.036 * u * u - v * (0.118 + 0.083 * u) + lift,
      0.99 - 0.49 * v + 0.18 * cos(v * 8),
    ]
    b.patch(8, 12, iron, beak)
    b.patch(8, 1, gold, (u, v) => beak(u, 0.061 * v, 0.003))
    for (let j = 0; j < 3; j++)
      b.patch(1, 8, pale, (u, v) => beak(0.26 + 0.19 * j + 0.035 * u, 0.25 + 0.73 * v, 0.003))
  }
  b.seam(
    gold,
    [
      [0, -0.022, 0.18],
      [0, 0.212, 0.138],
      [0, 0.172, -0.15],
    ],
    0.023,
    14,
    0.34,
  )
  for (let j = -4; j <= 4; j++) {
    const k = j / 4
    b.leaf(
      j % 3 === 0 ? claret : wine,
      [
        [0, 0.122, -0.008],
        [k * 0.11, 0.52 + 0.12 * cos(j * 1.15), -0.273],
        [k * 0.19, 0.063 + 0.148 * sin(j * 2.7), -0.68 + 0.184 * abs(k)],
      ],
      0.074,
      [0.33, 1, 0.03],
      [1, 0, 0],
      0.022,
      16,
      0.93,
    )
  }
}

function mourner(b) {
  // Recess the porcelain over each socket. A shadow behind the mask
  // continues down the cheeks, under the veil.
  b.loft(ink, [
    [-0.162, 0.068, 0.086],
    [-0.046, 0.123, 0.137],
    [0.084, 0.127, 0.139],
    [0.169, 0.06, 0.081],
  ])
  const face = (u, v) => {
    const h = 2 * v - 1,
      x = 0.118 * h * (0.41 + 0.59 * bell(0.83 * u + 0.04) ** 0.7)
    const y = -0.163 + 0.308 * u + 0.036 * h * h * (1 - u)
    const dip = Math.exp(-((abs(x) - 0.052) ** 2) * 1010 - y * y * 1430)
    const nose = Math.exp(-x * x * 2680 - (y + 0.035) ** 2 * 655)
    return [
      x,
      y,
      0.151 + 0.031 * bell(u) - 0.079 * h * h - 0.02 * dip + 0.026 * nose,
      0.59 + 0.51 * bell(u) - 0.35 * dip,
    ]
  }
  b.patch(18, 24, bone, face)
  for (const s of sides) {
    const slot = (u, v) => [
      s * (0.012 + 0.089 * u),
      -0.019 + 0.048 * u + (2 * v - 1) * 0.028 * taper(u),
      0.183 - 0.049 * u * u + 0.006 * bell(v),
      0.56,
    ]
    b.patch(12, 6, ink, slot)
    b.leaf(
      fire,
      [
        [s * 0.025, -0.016, 0.19],
        [s * 0.045, -0.009, 0.19],
        [s * 0.082, 0.017, 0.166],
      ],
      0.006,
      [0, 1, 0],
    )
    b.leaf(
      dark,
      [
        [s * 0.055, -0.008, 0.181],
        [s * 0.045, -0.072, 0.183],
        [s * 0.036, -0.146, 0.133],
      ],
      0.01,
    )
    b.seam(
      brass,
      [
        [s * 0.089, 0.011, 0.157],
        [s * 0.081, -0.08, 0.159],
        [s * 0.023, -0.152, 0.149],
      ],
      0.006,
      10,
      0.03,
    )
    b.leaf(
      ink,
      [
        [0, -0.099, 0.177],
        [s * 0.021, -0.095, 0.174],
        [s * 0.046, -0.086, 0.154],
      ],
      0.004,
      [0, 1, 0],
    )
  }
  // Deep pointed hood folded around the face and drawn down over the chest.
  const hood = (u, v, lift = 0) => {
    const a = (2 * v - 1) * PI,
      k = sin(a * 0.5),
      l = cos(a * 0.5)
    const w = 0.169 + 0.041 * bell(u) - 0.088 * u ** 4
    return [
      w * sin(a) * (1 + 0.06 * cos(8 * a)) * (1 - 0.86 * u ** 5),
      0.005 +
        (0.221 + 0.017 * cos(6 * a)) * l * l -
        0.386 * k * k +
        0.135 * bell(u) -
        0.186 * u * u +
        0.083 * abs(sin(a)) -
        0.118 * u ** 4 +
        0.034 * lift,
      0.231 - 0.498 * u + 0.065 * k * k - 0.043 * sin(4 * a) * k * k + lift,
      0.43 + 0.44 * bell(1.46 * u + 0.06) + 0.19 * cos(a * 8),
    ]
  }
  b.patch(16, 48, dusk, hood)
  b.patch(2, 48, gold, (u, v) => hood(0.018 + u * 0.024, v, 0.006))
  b.patch(1, 48, brass, (u, v) => hood(0.064 + u * 0.013, v, 0.005))
  for (const s of sides) {
    b.leaf(
      gold,
      [
        [0, 0.097, 0.185],
        [s * 0.083, 0.161, 0.226],
        [s * 0.166, 0.265, 0.115],
      ],
      0.016,
      [0, 1, 0],
    )
    b.seam(
      brass,
      [
        [s * 0.123, 0.141, 0.152],
        [s * 0.229, 0.041, 0.08],
        [s * 0.183, -0.174, 0.122],
      ],
      0.007,
    )
    brooch(b, s * 0.179, -0.176, 0.122, 0.018)
  }
  brooch(b, 0, 0.135, 0.202, 0.028)
}

function headsman(b) {
  b.loft(
    dark,
    [
      [-0.177, 0.082, 0.101, 0.018],
      [-0.069, 0.137, 0.149],
      [0.051, 0.148, 0.154],
      [0.124, 0.115, 0.127],
      [0.151, 0.046, 0.066],
      [0.162, 0.004, 0.006],
    ],
    0.04,
    32,
  )
  // Tall barred face with empty negative space under a gilded brow.
  for (let j = -5; j <= 5; j++) {
    const a = j / 5
    b.seam(
      j === 0 ? gold : blue,
      [
        [0.127 * a, 0.013 + 0.045 * abs(a), 0.181 - 0.09 * a * a],
        [0.128 * a, -0.086, 0.175 - 0.083 * a * a],
        [0.071 * a, -0.195 + 0.093 * a * a, 0.15 - 0.081 * a * a],
      ],
      0.011,
      6,
      0.39,
    )
  }
  for (const s of sides) {
    b.leaf(
      fire,
      [
        [s * 0.014, 0.03, 0.177],
        [s * 0.062, 0.042, 0.166],
        [s * 0.123, 0.076, 0.114],
      ],
      0.012,
      [0, 1, 0],
    )
    b.seam(
      gold,
      [
        [0, 0.043, 0.19],
        [s * 0.103, 0.091, 0.158],
        [s * 0.158, 0.074, -0.026],
      ],
      0.014,
      10,
      0.73,
    )
    b.leaf(
      iron,
      [
        [s * 0.112, -0.121, 0.06],
        [s * 0.192, 0.011, 0.025],
        [s * 0.164, 0.18, -0.122],
      ],
      0.094,
      [0, 0, 1],
      [s, 0, 0],
      0.047,
    )
  }
  for (let j = 0; j < 10; j++) {
    const a = j * PI * 0.2,
      r = sin(a),
      z = cos(a)
    const point = (u, v, lift = 0) => {
      const t = a + (v - 0.5) * 0.71 * (1 - u * u)
      const w = 0.152 + 0.023 * u + 0.024 * u * u + 0.026 * bell(v) * bell(u) + lift
      return [
        w * sin(t),
        0.078 +
          0.034 * abs(r) +
          u * (j % 2 ? 0.105 : 0.221 + 0.042 * z) -
          0.05 * z ** 6 * bell(v) * (1 - u),
        w * cos(t),
        0.44 + 0.48 * bell(v) + 0.27 * u,
      ]
    }
    b.patch(7, 6, j % 2 ? brass : iron, point)
    for (const s of sides) b.patch(7, 1, gold, (u, v) => point(u, s > 0 ? 1 - 0.08 * v : 0.08 * v, 0.004))
  }
  brooch(b, 0, 0.116, 0.206, 0.021)
}

function limb(b, i, lower, leg) {
  const w = (leg ? 0.084 : 0.063) * (i === 2 ? 1.32 : i === 1 ? 0.83 : 0.92)
  const r = w * (leg ? 1 : 1.08)
  // Y runs from the proximal joint to the next. Guards overlap the
  // articulation and the tapered glove or sabaton at the other end.
  b.loft(
    leather,
    [
      [-0.12, 0.65 * w, 0.65 * w],
      [0.064, w, w],
      [0.28, 1.14 * w, 1.09 * w],
      [0.71, 0.88 * w, 0.83 * w],
      [1.09, 0.71 * w, 0.76 * w],
    ],
    0,
    12,
  )
  if (!lower) {
    b.loft(
      i === 1 ? claret : dark,
      [
        [0.059, 1.07 * w, w],
        [0.34, 1.18 * w, 1.14 * w],
        [0.48, 1.14 * w, 1.09 * w],
        [0.64, w, w],
        [0.744, 0.99 * w, 0.93 * w],
      ],
      0.044,
      16,
    )
    for (const y of [0.51, 0.7])
      b.loft(
        y < 0.6 ? brass : wine,
        [
          [y, 1.13 * w, 1.11 * w],
          [y + 0.044, 1.1 * w, 1.09 * w],
        ],
        0,
        12,
      )
  } else {
    b.loft(
      iron,
      [
        [-0.19, 0.46 * r, 0.59 * r, 0, 0.62],
        [-0.045, 1.08 * r, 1.06 * r],
        [0.094, 1.19 * r, 1.23 * r],
        [0.26, r, r],
        [0.38, 1.1 * r, 1.12 * r],
        [0.72, 0.846 * r, 0.88 * r],
        [1, 0.687 * r, 0.679 * r],
      ],
      0.04,
      16,
    )
    for (let j = 0; j < 3; j++) {
      const t = 0.17 + j * 0.169,
        d = r * (1.33 - 0.097 * j)
      b.loft(
        j === 2 ? dark : blue,
        [
          [t, d, d, 0, 1, 0.13],
          [t + 0.054, d, d, 0, 0.94, 0.132],
          [t + 0.279, d * 0.73, d * 0.71, 0, 0.36, 0.087],
        ],
        0.031,
        16,
      )
      b.loft(
        j === 0 ? gold : brass,
        [
          [t, d * 1.04, d * 1.04, 0, 1, 0.131],
          [t + 0.029, d * 1.04, d * 1.04, 0, 0.86, 0.131],
        ],
        0.028,
        16,
      )
    }
    b.leaf(
      i === 2 ? dark : i === 1 ? brass : blue,
      [
        [0, -0.158, r * 0.52],
        [0, 0.169, 1.91 * r],
        [0, 0.76, 0.87 * r],
      ],
      r * 0.67,
      [1, 0, 0],
      [0, 0, 1],
      r * 0.34,
    )
    if (leg) {
      // Raised poleyn and shin ridge, buried at each end.
      const kneecap = (u, v, lift = 0) => {
        const x = v * 2 - 1,
          rise = taper(0.01 + 0.98 * u)
        return [
          x * r * rise,
          -0.213 + u * 0.659,
          r * (0.808 + 0.74 * rise - 0.56 * x * x * rise + 0.184 * (1 - abs(x))) + lift,
          0.55 + 0.54 * bell(v),
        ]
      }
      b.patch(10, 8, i === 2 ? dark : blue, kneecap)
      for (const s of sides)
        b.patch(9, 1, i === 2 ? gold : pale, (u, v) => kneecap(u, 0.5 + s * (0.322 + 0.064 * v), 0.003))
      if (i === 2) brooch(b, 0, 0.101, r * 1.709, 0.024)
    }
    b.loft(
      brass,
      [
        [0.849, r * 0.856, r * 0.856],
        [0.896, 0.899 * r, 0.899 * r],
      ],
      0,
      14,
    )
  }
}
function boot(b, i) {
  const w = i === 2 ? 0.109 : 0.075
  b.loft(
    dark,
    [
      [0.006, w * 0.69, 0.138, 0.054],
      [0.008, w, 0.149, 0.059],
      [0.037, w, 0.172, 0.074],
      [0.073, w, 0.179, 0.084],
      [0.145, w * 0.84, 0.094, 0.016],
      [0.213, w * 0.7, 0.071],
    ],
    0,
    16,
  )
  b.loft(
    brass,
    [
      [0.025, w * 1.02, 0.177, 0.077],
      [0.037, w * 1.02, 0.179, 0.077],
    ],
    0,
    16,
  )
  for (let j = 0; j < 4; j++) {
    const z = 0.064 + j * 0.046,
      y = 0.174 - j * 0.023
    b.patch(3, 10, j === 3 ? blue : iron, (u, v) => {
      const wj = w * (1 - 0.14 * j - 0.12 * u)
      return [
        wj * cos(v * PI),
        0.032 + (y - 0.037 * u - 0.035) * sin(PI * v),
        z + 0.077 * u + 0.017 * bell(v),
        0.48 + 0.55 * u,
      ]
    })
  }
}
function fist(b, s) {
  b.stud(leather, 0.021 * s, 0, 0, 0.055, 0.067, 0.077)
  for (let j = 0; j < 4; j++) {
    const z = (j - 1.5) * 0.031
    b.patch(3, 12, j === 0 ? brass : blue, (u, v) => {
      const a = 0.32 + v * PI * 1.31,
        r = 0.041 + 0.017 * bell(u)
      return [-s * r * sin(a), r * cos(a), z + 0.032 * (u - 0.5), 0.47 + 0.56 * bell(u)]
    })
  }
  b.stud(iron, 0.04 * s, 0.045, 0.038, 0.028, 0.029, 0.057)
}

// Real bevels along the honed edge, a recessed dark fuller and a
// narrower strip of red lacquer down the back of the blade.
function weapon(b, i) {
  const len = [1.54, 1.89, 1.12][i]
  const butt = [-0.413, -0.305, -0.464][i]
  const shaft = (mat, z0, z1, r, d = r) =>
    b.patch(
      1,
      12,
      mat,
      (u, v) => {
        const a = v * TAU,
          w = r + (d - r) * u
        return [w * sin(a), w * cos(a), z0 + (z1 - z0) * u]
      },
      true,
    )
  shaft(dark, butt, len + 0.1, 0.031, 0.026)
  for (const z of [butt, 0.32, len - 0.38, len - 0.273, len - 0.124, len + 0.046]) {
    shaft(brass, z - 0.015, z + 0.036, 0.047, 0.042)
    shaft(gold, z, z + 0.019, 0.048)
  }
  for (let j = 0; j < 15; j++)
    shaft(j % 2 ? leather : claret, -0.286 + j * 0.041, -0.246 + j * 0.041, 0.035, 0.031)
  for (const s of sides) {
    b.seam(
      gold,
      [
        [0, 0, len - 0.49],
        [s * 0.123, 0, len - 0.119],
        [0, 0, len + 0.095],
      ],
      0.016,
      9,
      0.14,
    )
    b.leaf(
      blue,
      [
        [0, 0, butt + 0.04],
        [s * 0.04, 0, butt - 0.03],
        [0, 0, butt - 0.063],
      ],
      0.032,
      [1, 0, 0],
      [0, 1, 0],
      0.026,
    )
  }
  const forge = (n, fn) => {
    const profile = [
      [-1, 0.02],
      [-0.76, 0.66],
      [-0.39, 1],
      [-0.3, 0.91],
      [-0.21, 0.67],
      [0.31, 0.55],
      [0.46, 0.96],
      [0.8, 0.71],
      [1, 0.08],
    ]
    for (const s of sides)
      for (let k = 0; k < profile.length - 1; k++) {
        b.patch(n, 1, [steel, blue, gold, brass, dark, enamel, iron, pale][k], (u, v) => {
          const [w, d] = profile[k + v]
          return [...fn(u, w, d * s), 0.78 + 0.31 * bell(u) + 0.17 * v]
        })
      }
  }
  if (i === 0) {
    forge(15, (u, w, d) => [
      w * 0.11 * taper(u) * (1.5 - u),
      d * 0.036 * taper(u),
      len - 0.197 + 0.956 * u,
    ])
    for (const s of sides) {
      b.leaf(
        gold,
        [
          [0, 0, len + 0.032],
          [s * 0.219, 0, len + 0.19],
          [s * 0.146, 0, len - 0.215],
        ],
        0.051,
        [1, 0, 0],
        [0, 1, 0],
        0.022,
      )
      b.leaf(
        wine,
        [
          [s * 0.01, 0, len - 0.17],
          [s * 0.087, -0.117, len - 0.49],
          [s * 0.05, -0.084, len - 0.74],
        ],
        0.049,
        [1, 0.45, 0],
        [0, 1, 0],
        0.01,
        10,
        0.45,
      )
    }
  } else if (i === 1) {
    forge(26, (u, w, d) => [
      1.71 * u - 0.37 * u * u,
      d * 0.049 * taper(0.21 + 0.79 * u),
      len + 0.445 * bell(u) - 0.608 * u * u + w * 0.162 * (1 - u) ** 0.73 * (1.1 + 0.27 * bell(u)),
    ])
    for (let j = 0; j < 3; j++) {
      const start = 0.17 * j
      b.leaf(
        j === 0 ? gold : blue,
        [
          [start, 0, len + 0.07 + start],
          [0.117 + start, 0, len + 0.431 + start * 0.41],
          [-0.39 + start, 0, len + 0.285 + 0.13 * j],
        ],
        0.093,
        [0, 0, 1],
        [0, 1, 0],
        0.056,
      )
    }
    b.seam(
      gold,
      [
        [0, 0.053, len - 0.263],
        [0.2, 0.055, len + 0.273],
        [0.787, 0.034, len + 0.184],
      ],
      0.019,
      14,
      0.02,
    )
  } else {
    // A crescent axe with a socket that encloses the haft. The blade's
    // downward edge, not the staff, meets the floor.
    forge(30, (u, w, d) => {
      const edge = -0.43 - 0.231 * bell(u) - 0.041 * (1 - u)
      const shoulder = -0.423 + 0.413 * bell(u) ** 0.7 + 0.078 * bell(2 * u)
      return [d * 0.096 * taper(u), edge + (1 + w) * 0.5 * (shoulder - edge), len - 0.609 + 1.182 * u]
    })
    for (const s of sides) {
      b.leaf(
        iron,
        [
          [0.035 * s, 0.047, len - 0.267],
          [0.044 * s, 0.21, len],
          [0.003 * s, 0.343, len + 0.161],
        ],
        0.177,
        [0, 0, 1],
        [s, 0, 0],
        0.048,
      )
      b.seam(
        gold,
        [
          [s * 0.045, 0.108, len - 0.12],
          [s * 0.114, -0.41, len - 0.021],
          [s * 0.063, -0.397, len + 0.343],
        ],
        0.026,
        12,
        0.035,
      )
      b.stud(brass, 0.073 * s, -0.217, len + 0.033, 0.046, 0.205, 0.137)
      b.stud(enamel, 0.106 * s, -0.217, len + 0.033, 0.037, 0.142, 0.087)
    }
    shaft(iron, len - 0.31, len + 0.19, 0.082)
    shaft(gold, len + 0.18, len + 0.469, 0.083, 0.002)
  }
  b.stud(brass, 0, 0, len, 0.087, 0.071, 0.124)
  for (const s of sides) b.stud(enamel, 0, 0.054 * s, len, 0.055, 0.036, 0.082)
}

export function regalia(i) {
  const b = carver()
  mail(b, i)
  b.bind(1)
  ;[rook, mourner, headsman][i](b)
  b.bind(2)
  mantle(b, i)
  b.bind(3)
  weapon(b, i)
  for (const s of sides) {
    const j = s < 0 ? 4 : 10
    for (let k = 0; k < 4; k++) {
      b.bind(j + k)
      limb(b, i, k % 2, k < 2)
    }
    b.bind(j + 4)
    boot(b, i)
    b.bind(j + 5)
    fist(b, s)
  }
  b.bind(16)
  tails(b, i)
  return b.finish()
}
