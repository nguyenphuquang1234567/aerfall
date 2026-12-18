// Authoring space is the front elevation of Sis.png, with the centre seam at x=0.
// The portrait and brooch use UVs in the original illustration. No projected hair or brows on skin.
import { Document, NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'
import * as T from 'three'
import sharp from 'sharp'
const { cos, sin, abs, PI, sqrt, min, max, pow, exp } = Math,
  TAU = 2 * PI
const doc = new Document(),
  scene = doc.createScene('Akame'),
  buffer = doc.createBuffer()
doc.getRoot().setDefaultScene(scene)
// Package only the two small UV islands used on the face and collar.
const art = sharp(process.argv[2] || '../Sis.png')
const atlas = doc
  .createTexture()
  .setImage(await art.extract({ left: 1358, top: 106, width: 150, height: 226 }).png().toBuffer())
  .setMimeType('image/png')
const unlit = doc.createExtension(KHRMaterialsUnlit)
const materials = ['Enamel', 'Portrait'].map((name) =>
  doc.createMaterial(name).setDoubleSided(true).setExtension('KHR_materials_unlit', unlit.createUnlit()),
)
materials[1].setBaseColorTexture(atlas)
const V = T.Vector3,
  C = T.Color,
  unit = 0.00224,
  point = ([x, y, z]) => new V(x, 776 - y, z).multiplyScalar(unit)
const joints = [],
  nodes = {},
  pivot = {},
  inverses = [],
  skin = doc.createSkin('Sister')
function bone(name, parent, ...pos) {
  const obj = doc.createNode(name),
    v = point(pos)
  pivot[name] = v
  obj.setTranslation(
    v
      .clone()
      .sub(pivot[parent] || new V())
      .toArray(),
  )
  ;(nodes[parent] || scene).addChild(obj)
  nodes[name] = obj
  joints.push(name)
  skin.addJoint(obj)
  inverses.push(...new T.Matrix4().makeTranslation(-v.x, -v.y, -v.z).toArray())
}
bone('Pelvis', null, 0, 333, 0)
bone('Chest', 'Pelvis', 0, 266, 0)
bone('Head', 'Chest', 0, 121, -3)
bone('Fall', 'Chest', 0, 128, -47)
bone('Tips', 'Fall', 0, 302, -70)
bone('Tie', 'Chest', 0, 165, 30)
bone('Lids', 'Head', 0, 91, 0)
bone('Eyes', 'Head', 0, 91, 0)
for (const side of ['R', 'L']) bone(side + 'Smile', 'Head', 0, 111.6, 37.5)
for (const side of [-1, 1]) {
  const a = side < 0 ? 'R' : 'L'
  bone(a + 'Arm', 'Chest', side * 62, 164, 0)
  bone(a + 'Fore', a + 'Arm', side * 148, 165, 0)
  bone(a + 'Hand', a + 'Fore', side * 223, 165, 0)
  bone(a + 'Digits', a + 'Hand', side * 249, 167, 0)
  bone(a + 'Leg', 'Pelvis', side * 31, 341, 0)
  bone(a + 'Shin', a + 'Leg', side * 33, 520, 0)
  bone(a + 'Foot', a + 'Shin', side * 37, 710, 0)
}
const sat = (x) => max(0, min(1, x)),
  mix = (a, b, t) => a + (b - a) * t
const ease = (a, b, x) => {
  let t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const hue = (c, f = 1) => new C(c).multiplyScalar(f)
const blend = (a, b, t) => new C(a).lerp(new C(b), sat(t))
const black = 0x19131f,
  hair = 0x302635,
  gloss = 0x815d81,
  pearl = 0xffdfd6,
  rose = 0xb73847,
  edge = 0x5c1c30,
  cloth = 0x382e40,
  steel = 0xb8adbd
let joint = 'Head',
  store = []
function rows(keys, t) {
  const d = t * (keys.length - 1),
    i = min(keys.length - 2, Math.floor(d)),
    w = d - i
  const a = keys[max(0, i - 1)],
    b = keys[i],
    c = keys[i + 1],
    r = keys[min(i + 2, keys.length - 1)]
  return b.map(
    (v, k) =>
      v +
      0.5 *
        w *
        (c[k] - a[k] + w * (2 * a[k] - 5 * v + 4 * c[k] - r[k] + w * (3 * (v - c[k]) + r[k] - a[k]))),
  )
}
function grid(n, m, at, flip = false) {
  const p = [],
    col = [],
    uv = [],
    ix = [],
    j = [],
    wt = []
  for (let i = 0; i <= n; i++)
    for (let k = 0; k <= m; k++) {
      const [x, y, z, color, U, W] = at(i / n, k / m, i, k)
      p.push(...point([x, y, z]).toArray())
      col.push(...hue(color).toArray())
      if (U !== undefined) uv.push((U - 1358) / 150, (W - 106) / 226)
      const [a, b, w = 0] = typeof joint === 'function' ? joint(x, y, z) : [joint]
      if (!nodes[a] || (w && !nodes[b])) throw Error('joint ' + a + ' ' + b)
      const amount = Math.round(255 * w)
      j.push(amount === 255 ? 0 : joints.indexOf(a), amount ? joints.indexOf(b) : 0, 0, 0)
      wt.push((255 - amount) / 255, amount / 255, 0, 0)
      if (i < n && k < m) {
        const q = i * (m + 1) + k,
          l = q + m + 1
        ix.push(...(flip ? [q, q + 1, l, l, q + 1, l + 1] : [q, l, q + 1, l, l + 1, q + 1]))
      }
    }
  store.push({ p, col, uv, ix, j, wt })
}
function tube(path, rad, c, n = 12, m = 7) {
  const curve = new T.CatmullRomCurve3(path.map((p) => new V(...p)))
  const fr = curve.computeFrenetFrames(n, false)
  grid(n, m, (u, v, i) => {
    const a = TAU * v,
      r = typeof rad === 'number' ? rad : rad(u)
    return [
      ...curve
        .getPointAt(u)
        .addScaledVector(fr.normals[i], r * cos(a))
        .addScaledVector(fr.binormals[i], r * sin(a))
        .toArray(),
      typeof c === 'function' ? c(u, v) : c,
    ]
  })
}
function loft(profile, color, m = 48, warp = null, steps = 4) {
  grid((profile.length - 1) * steps, m, (u, v) => {
    const [y, w, h, z = 0, x = 0] = rows(profile, u),
      a = v * TAU
    const P = [x + w * sin(a), y, z + h * cos(a)]
    if (warp) warp(P, a, u)
    return [
      ...P,
      typeof color === 'function' ? color(...P, a, u) : hue(color, 0.65 + 0.35 * cos(a - 0.45) ** 2),
    ]
  })
}
function oval(x, y, z, w, h, d, c, n = 16) {
  grid(n, 2 * n, (u, v) => {
    const a = v * TAU,
      r = sin(u * PI)
    return [
      x + w * r * sin(a),
      y - h * cos(PI * u),
      z + d * r * cos(a),
      hue(c, 0.62 + 0.38 * sat(0.6 * r * cos(a + 0.54) + 0.52 * cos(PI * u))),
    ]
  })
}
// Chin, jaw break, forehead, and a shallow nose bridge, fitted independently to front and profile.
const jaw = [
  [30, 0.2, 1, -3],
  [38, 24, 26, -3],
  [56, 37, 39, -3],
  [76, 39, 41, 0],
  [91, 36, 39.4, 2],
  [102, 31, 35, 5],
  [112, 24, 28, 9],
  [120, 14, 20, 15],
  [125, 5, 11, 22],
  [127, 0.3, 1, 32],
]
function profileAt(y) {
  let a = 0,
    b = 1
  for (let i = 0; i < 14; i++) {
    const t = (a + b) * 0.5
    if (rows(jaw, t)[0] < y) a = t
    else b = t
  }
  return rows(jaw, (a + b) * 0.5)
}
const bridge = (x, y) =>
  2.98 * exp((-x * x) / 9 - (y - 102) ** 2 / 13) + 1.7 * exp((-x * x) / 19 - (y - 97) ** 2 / 61)
function cheek(x, y) {
  const [, w, d, z] = profileAt(y)
  return z + d * pow(max(0, 1 - (x / w) ** 2), 0.32) + bridge(x, y)
}
loft(
  jaw,
  (x, y, z, a) =>
    blend(
      0xffe5da,
      0xcb8d89,
      0.35 * ease(20, 35, abs(x)) +
        0.14 * exp(-((y - 100) ** 2) / 36) * ease(9, 20, abs(x)) +
        0.38 * ease(90, 67, y),
    ),
  96,
  (p, a, t) => {
    if (cos(a) > 0) {
      const [, w, d, z] = rows(jaw, t)
      p[2] = z + d * pow(cos(a), 0.64) + bridge(p[0], p[1])
    }
  },
  9,
)
for (const s of [-1, 1]) {
  oval(s * 36, 94, 2, 5, 10, 6, 0xf5c4bc)
  oval(s * 39, 94, 2, 2.6, 7, 3.6, 0xcd817e, 8)
  const curve = (points, r, c) =>
    tube(
      points.map(([x, y]) => [x * s, y, cheek(x, y) + 0.43]),
      r,
      c,
    )
  curve(
    [
      [4, 83],
      [10, 81],
      [20, 78.6],
      [27, 78.5],
    ],
    (u) => 0.08 + 0.7 * pow(sin(u * PI), 0.51),
    0x331d29,
  )
  joint = 'Eyes'
  // Inner/outer corners and lash arches sampled from the large face study.
  grid(
    32,
    14,
    (u, v) => {
      const x = 7 + u * 20.55,
        k = sin(u * PI),
        y = 92.3 - 3.05 * u + (-5.65 + v * 10.7) * pow(k, 0.61)
      const U = (s > 0 ? 1453.3 : 1412.9) + s * 45.4 * u,
        W = 145 - 9 * u + (-13.5 + 25 * v) * pow(k, 0.59)
      return [x * s, y, cheek(x, y) + 0.46 + 0.7 * k * sin(PI * v), 0xffffff, U, W]
    },
    s < 0,
  )
  curve(
    [
      [6.85, 92.5],
      [11, 87.9],
      [18, 85.57],
      [24.8, 86],
      [27.2, 88.2],
      [29.55, 85.41],
    ],
    (t) => 0.05 + 1.27 * sin(PI * t) ** 0.75,
    0x180f19,
  )
  curve(
    [
      [11.9, 84.2],
      [16.2, 83.2],
      [23, 83.56],
    ],
    (t) => 0.06 + 0.28 * sin(PI * t),
    0x995559,
  )
  joint = 'Lids'
  curve(
    [
      [6.9, 90.49],
      [12, 91.97],
      [18, 92.44],
      [24, 91.59],
      [28.98, 89.69],
    ],
    (t) => 0.069 + 1.14 * sin(PI * t) ** 0.7,
    0x21121e,
  )
  curve(
    [
      [8.5, 88.8],
      [16, 89.37],
      [23, 88.1],
    ],
    (t) => 0.02 + 0.34 * sin(PI * t),
    0xb16e71,
  )
  for (let i = 0; i < 3; i++)
    curve(
      [
        [20 + i * 2, 92 - i * 0.26],
        [23 + i * 2, 92.8 - i * 0.46],
        [24.1 + i * 2, 92.81 - i * 0.64],
      ],
      (t) => 0.59 * (1 - t),
      black,
    )
  joint = s === 1 ? 'LSmile' : 'RSmile'
  curve(
    [
      [0.36, 111.55],
      [2.4, 111.6],
      [4.6, 111.98],
    ],
    (t) => 0.09 + 0.28 * sin(t * PI),
    0x693c48,
  )
}
joint = 'Head'
tube(
  [
    [-0.55, 100.8, cheek(-0.55, 100.8) + 0.15],
    [-0.21, 102, cheek(0, 102) + 0.46],
    [0.13, 103, cheek(0, 103) + 0.11],
  ],
  (t) => 0.08 + 0.25 * sin(PI * t),
  0x945b59,
)
joint = (x, y) => ['Chest', 'Head', ease(143, 121, y)]
loft(
  [
    [107, 14, 12, 0],
    [124, 12.7, 13, -1],
    [143, 14, 14, -1],
    [158, 23, 18, 0],
  ],
  (x, y) => blend(0x9a5659, pearl, ease(123, 154, y)),
  36,
)
joint = 'Chest'
loft(
  [
    [141, 15, 11, 0],
    [148, 38, 17, 0],
    [153, 57, 19, 0],
    [166, 58, 20, 0],
    [183, 46, 16, 0],
    [189, 42, 13, 0],
  ],
  pearl,
)
joint = (x, y) => ['Chest', 'Pelvis', ease(230, 311, y)]
loft(
  [
    [144, 18, 16, 0],
    [151, 37.5, 21.8, 0],
    [170, 43, 25, 1],
    [188, 47, 29, 4],
    [203, 47, 32, 5],
    [218, 43, 29, 4],
    [240, 39, 24, 1],
    [268, 37, 22, 0],
    [273, 38, 22, 0],
    [283, 41, 24, 0],
    [301, 48, 28, 0],
    [327, 56, 33, 0],
    [365, 59, 34, 0],
  ],
  (x, y, z, a) =>
    hue(
      cloth,
      (0.67 + 0.37 * max(0, cos(a + 0.5)) + 0.09 * sin(10 * a)) *
        (1 - 0.43 * ease(206, 209, y + 4 * cos(0.14 * x)) * ease(236, 210, y)) *
        (1 - 0.21 * exp(-((abs(x) - 32) ** 2) / 4)),
    ),
  72,
  (p, a) => {
    p[2] += max(0, cos(a)) * 4 * exp(-((p[1] - 202) ** 2) / 379) * (1 - cos(p[0] * 0.14))
  },
)
for (const s of [-1, 1]) {
  joint = 'Chest'
  grid(
    17,
    18,
    (u, v) => {
      const [x, y, z, w] = rows(
        [
          [14, 132, -3, 3],
          [15, 134, 9, 5],
          [16, 145, 17, 5],
          [20, 153, 21, 6],
          [24, 162, 23, 5],
        ],
        u,
      )
      return [
        s * (x + (2 * v - 1) * w),
        y - (v - 0.5) * 8,
        z + sin(v * PI) * 1.5,
        v < 0.1 || v > 0.91 || abs(v - 0.51) < 0.09 ? black : hue(0xfff8fa, 0.68 + 0.29 * sin(v * PI)),
      ]
    },
    s === 1,
  )
  tube(
    [
      [s * 12, 134, -2],
      [s * 12, 141, 11],
      [s * 17, 155, 18],
      [s * 23, 163, 19],
    ],
    3,
    cloth,
  )
  tube(
    [
      [s * 25, 155, 15],
      [s * 12, 159, 22],
      [0, 162, 26],
    ],
    4,
    edge,
  )
  tube(
    [
      [s * 22, 155, 18],
      [s * 12, 159, 24],
      [0, 162, 28],
    ],
    2.5,
    rose,
  )
}
joint = 'Tie'
grid(30, 12, (u, v) => {
  const [y, w, z] = rows(
    [
      [163, 2, 29],
      [180, 5.6, 37],
      [203, 9, 44],
      [225, 10.5, 36],
      [248, 11, 29],
      [266, 12, 26],
      [281, 0.1, 26],
    ],
    u,
  )
  return [
    w * (v * 2 - 1),
    y,
    z + 1.4 * sin(PI * v),
    hue(rose, 0.64 + 0.44 * sin(v * PI) ** 0.4 + 0.1 * cos(8 * u)),
  ]
})
joint = 'Chest'
oval(0, 162, 30, 8.6, 8.7, 3.5, edge)
grid(12, 40, (u, v) => [
  u * 7 * cos(v * TAU),
  162 + u * 7 * sin(v * TAU),
  34 + 1.1 * (1 - u * u),
  0xffffff,
  1435 + u * 26 * cos(v * TAU),
  298 + u * 24 * sin(v * TAU),
])
// Layered sword-tip locks. Break the specular band into reflected slivers across each clump.
function lock(keys, id = 0, long = false, depth = 0.39) {
  grid(long ? 34 : 38, long ? 10 : 14, (u, v) => {
    const [x, y, z, w] = rows(keys, u),
      a = TAU * v,
      k = sin(a),
      h = cos(a)
    const light = long
      ? 302 + 25 * cos(x * 0.023) + sin(id * 8) + k * 7
      : 45 + 3 * sin(x * 0.076) + k * 2.4
    const d = abs(y - light),
      edge = 0.65 + 0.24 * h + 0.12 * cos(1.6 * id)
    const glint =
      (0.72 + sin(id + 1.1) * 0.24) *
      ease(long ? 19 : 5.6, 0, d + 1.85 * cos(17 * a + id)) *
      (h > 0.1 || long ? 1 : 0)
    return [
      x + k * w,
      y,
      z + h * w * depth,
      hue(blend(hair, gloss, glint), edge * (1 - 0.43 * ease(0.74, 1, abs(k))) + 0.08 * ease(0.75, 1, u)),
    ]
  })
}
joint = 'Head'
loft(
  [
    [24, 0.1, 0.1, -5],
    [26, 13, 13, -6],
    [32, 26, 24, -6],
    [45, 37, 37, -5],
    [65, 44, 44, -4],
    [82, 44, 45, -4],
    [95, 40, 43, -3],
    [109, 34, 36, -6],
    [121, 25, 24, -10],
  ],
  (x, y, z, a) =>
    hue(blend(hair, gloss, 0.31 * ease(6, 0, abs(y - 45 - 2 * cos(5 * a)))), 0.9 + 0.08 * cos(17 * a)),
  72,
  (p, a, t) => {
    const h = ease(0.68, 1, cos(a))
    p[1] -= 60 * h * pow(t, 2.2)
    p[2] -= 36 * h * t ** 3
  },
)
for (const s of [-1, 1]) {
  lock(
    [
      [s * 3, 25, 0, 2],
      [s * 19, 33, 11, 12],
      [s * 32, 55, 17, 12],
      [s * 39, 81, 16, 8],
      [s * 46, 94, 10, 3.5],
      [s * 54, 100, 4, 0.15],
    ],
    s,
  )
  lock(
    [
      [s * 6, 26, 3, 2],
      [s * 20, 32, 16, 8],
      [s * 33, 54, 24, 9],
      [s * 35, 80, 26, 8],
      [s * 31, 96, 27, 5],
      [s * 22, 108, 33, 0.06],
    ],
    s + 3,
  )
  lock(
    [
      [s * 4, 26, 7, 1],
      [s * 19, 36, 24, 10],
      [s * 26, 53, 32, 9.7],
      [s * 27, 74, 35, 6],
      [s * 27, 86, 33, 0.02],
    ],
    s + 6,
  )
  lock(
    [
      [s * 9, 30, 16, 2],
      [s * 17, 43, 31, 7],
      [s * 18, 61, 39, 5],
      [s * 20, 78, 40, 1.7],
      [s * 21, 88, 39, 0.04],
    ],
    s + 7,
  )
  lock(
    [
      [s * 24, 37, 17, 1],
      [s * 40, 68, 18, 6],
      [s * 39, 97, 19, 6],
      [s * 37, 119, 21, 5],
      [s * 36, 140, 24, 6],
      [s * 33, 162, 31, 5],
      [s * 29, 177, 37, 2.9],
      [s * 26, 183, 40, 0.03],
    ],
    s + 8,
  )
  lock(
    [
      [s * 34, 54, 18, 0.25],
      [s * 41, 90, 17, 4],
      [s * 39, 117, 19, 4],
      [s * 42, 146, 20, 3.8],
      [s * 48, 172, 21, 0.03],
    ],
    s + 9,
  )
  lock(
    [
      [s * 26, 37, 14, 0.3],
      [s * 41, 64, 11, 4.2],
      [s * 43, 81, 11, 3.4],
      [s * 51, 109, 12, 0.02],
    ],
    s + 10,
  )
}
lock(
  [
    [-1, 25, -1, 0.7],
    [-10, 34, 22, 12],
    [-12, 49, 37, 9],
    [-10, 68, 44, 6],
    [-8, 84, 46, 2.1],
    [-2, 96, 44, 0.03],
  ],
  0,
)
lock(
  [
    [3, 26, 3, 1],
    [8, 36, 24, 9],
    [10, 55, 41, 9],
    [10, 71, 46, 5.6],
    [6.6, 93, 45, 0.1],
  ],
  2,
)
lock(
  [
    [-1, 24, 2, 1.3],
    [-5, 32, 24, 8],
    [-5, 46, 38, 11],
    [-3, 66, 45, 10],
    [-0.2, 82, 47, 7.5],
    [3.2, 91, 46, 3.45],
    [7.2, 98, 43, 0.05],
  ],
  4,
)
lock(
  [
    [1, 25, 1, 0.4],
    [-1, 37, 32, 3.5],
    [0, 54, 45, 4.4],
    [6, 71, 49, 3.2],
    [9, 85, 46, 0.035],
  ],
  7,
)
for (const s of [-1, 1]) {
  lock(
    [
      [s * 17, 29, 11, 0.3],
      [s * 37, 54, 13, 4.2],
      [s * 42, 77, 8, 3.4],
      [s * 47, 92, 8, 1.4],
      [s * 51, 103, 8, 0.03],
    ],
    s + 10,
  )
  lock(
    [
      [s * 21, 34, 10, 1],
      [s * 35, 60, 27, 3],
      [s * 36, 84, 30, 2],
      [s * 23, 109, 30, 0.01],
    ],
    s + 12,
  )
  lock(
    [
      [s * 1, 25, 1, 0.1],
      [s * 9, 41, 33, 1.3],
      [s * 11, 60, 43, 1.5],
      [s * 11, 78, 44, 0.75],
      [s * 8, 91, 43, 0.01],
    ],
    s + 8,
  )
}
joint = (x, y) => (y < 200 ? ['Head', 'Fall', ease(75, 157, y)] : ['Fall', 'Tips', ease(240, 369, y)])
for (let j = -7; j <= 7; j++) {
  const s = j / 7,
    f = abs(s)
  lock(
    [
      [s * 16, 30, -23 + f * 8, 3],
      [s * 35, 51, -43 + f * f * 24, 9],
      [s * 42, 105, -52 + f * f * 35, 11],
      [s * 43, 153, -47 + f * f * 15, 11],
      [s * 57, 223, -53 + f * f * 9, 14],
      [s * 99, 330, -74 + f * 17, 16],
      [s * 116, 427, -97 + f * 24, 13],
      [s * 88 + sin(j * 5) * 9, 510 - 31 * f + 14 * cos(j * 3), -110 + f * 28, 0.05],
    ],
    j,
    true,
    0.71,
  )
}
for (const s of [-1, 1])
  for (let j = 0; j < 3; j++)
    lock(
      [
        [s * 36, 83, -22, 2],
        [s * 44, 149, -31, 8],
        [s * 82, 260, -32 + j * 6, 11],
        [s * (129 + j * 8), 383, -45 + j * 11, 10 - j * 3],
        [s * (132 + j * 10), 446 - j * 4, -39 + j * 9, 6 - j * 2],
        [s * (87 + j * 23), 516 - j * 7, -22, 0.1],
      ],
      j + 10,
      true,
      0.61,
    )
// Pleats, belt and split coat.
joint = 'Pelvis'
loft(
  [
    [293, 45, 26, 0],
    [321, 54, 33, 0],
    [354, 63, 40, 1],
    [404, 74, 49, 3],
    [405, 73, 48, 3],
    [405, 67, 42, 2],
  ],
  (x, y, z, a) =>
    hue(
      cloth,
      0.59 + 0.51 * max(0, cos(a)) + 0.12 * cos(a * 18) - 0.32 * max(0, cos(18 * a + 2.68)) ** 6,
    ),
  180,
  (p, a, u) => {
    const q = ((a * 18) / TAU + 0.5) % 1
    const d = 1 + 0.084 * (q - 0.5) * min(1, u * 3)
    p[0] *= d
    p[2] *= d
    p[1] += 4 * (cos(a) - 0.6) * u + 1.5 * q * u
  },
)
// The back hem stops at the calf. Two faced panels turn inward at the pointed front corners.
grid(32, 72, (u, v) => {
  const a = (v - 0.5) * 3.25
  return [
    sin(a) * (45 + 98 * u),
    298 + u * (272 + 26 * abs(sin(a)) ** 6 + 3 * cos(a * 9)),
    -cos(a) * (27 + u * 40) - u * 17 - 12 + 3 * sin(a * 8),
    hue(cloth, 0.43 + 0.086 * cos(a * 9)),
  ]
})
for (const s of [-1, 1]) {
  grid(
    40,
    12,
    (u, v) => {
      const [x, y, z, w, d] = rows(
        [
          [46, 303, 2, 7, 11],
          [62, 357, 5, 9, 17],
          [77, 409, 4, 11, 19],
          [101, 485, 0, 17, 20],
          [125, 566, -6, 21, 22],
          [132, 607, -10, 17, 18],
          [115, 667, -23, 0.04, 0.1],
        ],
        u,
      )
      return [
        s * (x + (2 * v - 1) * w),
        y,
        z + v * d + 1.83 * sin(PI * v),
        hue(cloth, 0.81 + 0.46 * v + 0.74 * ease(0.87, 1, v)),
      ]
    },
    s === 1,
  )
}
loft(
  [
    [291, 44, 29],
    [293, 47, 30],
    [311, 52, 33],
    [312, 50, 32],
  ],
  (x, y, z, a) => hue(rose, (y < 293 || y > 311 ? 0.49 : 0.9) * (0.65 + 0.35 * cos(a) ** 2)),
)
for (const s of [-1, 1]) {
  tube(
    [
      [s * 12, 293, 31],
      [s * 12, 302, 33],
      [s * 12, 312, 35],
    ],
    1.4,
    steel,
  )
  tube(
    [
      [-12, 302 + s * 9, 33 + s * 2],
      [0, 302 + s * 9, 34 + s * 2],
      [12, 302 + s * 9, 33 + s * 2],
    ],
    1.36,
    steel,
  )
  tube(
    [
      [s * 30, 290, 24],
      [s * 31, 301, 26],
      [s * 33, 313, 27],
    ],
    3.2,
    black,
  )
}
tube(
  [
    [-12, 302, 35],
    [-9, 302, 35],
    [-5, 302, 35],
  ],
  1,
  steel,
)
// Lacquered scabbard and diamond braid at the left hip.
const blade = (u, o = 0) => [61 + 0.211 * u, 231 + u, 12 + o]
for (const [a, b, r, c] of [
  [0, 68, 5.3, black],
  [71, 289, 6.8, 0x281528],
  [0, 4, 6, steel],
  [76, 90, 7.5, rose],
  [279, 289, 7, rose],
  [66, 72, 8, edge],
]) {
  tube([blade(a), blade(mix(a, b, 0.5)), blade(b)], r, c, 18, 12)
}
oval(...blade(69), 15, 3.8, 13, 0x97674d)
for (let i = 0; i < 8; i++)
  for (const s of [-1, 1])
    tube(
      [
        [57 + i * 1.47, 235 + i * 7, 15],
        [63 + i * 1.47, 238 + i * 7, 12 + s * 6],
        [68 + i * 1.47, 241 + i * 7, 14],
      ],
      1.5,
      rose,
      7,
    )
for (let j = 0; j < 2; j++) {
  const x = 38 + 11 * j
  tube(
    [
      [x, 294, 22],
      [x + 4, 316, 26],
      [x + 10, 344, 32],
    ],
    5.9,
    rose,
  )
  tube(
    [
      [x, 294, 28],
      [x + 4, 316, 32],
      [x + 10, 344, 38],
    ],
    1,
    edge,
  )
  oval(x + 5, 313, 31, 4.3, 2.6, 2, steel)
}
tube(
  [
    [42, 301, 12],
    [60, 307, 13],
    [79, 303, 12],
  ],
  5.2,
  edge,
)
for (const s of [-1, 1]) {
  const side = s < 0 ? 'R' : 'L',
    arm = side + 'Arm',
    fore = side + 'Fore',
    hand = side + 'Hand'
  joint = (x) => {
    const q = abs(x)
    return q < 105
      ? ['Chest', arm, ease(43, 69, q)]
      : q < 194
        ? [arm, fore, ease(130, 165, q)]
        : [fore, hand, ease(213, 234, q)]
  }
  function armBand(ks, col, range = 1) {
    grid(
      (ks.length - 1) * 4,
      24,
      (u, v) => {
        const [x, r, y = 165, d = r] = rows(ks, u),
          a = (v - 0.5) * range * TAU + 0.48
        return [
          s * x,
          y - r * cos(a),
          d * sin(a),
          hue(col, 0.61 + 0.41 * sat(cos(a - 0.16)) + 0.35 * exp(-((a - 0.83) ** 2) / 0.026)),
        ]
      },
      s < 0,
    )
  }
  armBand(
    [
      [34, 9, 161],
      [53, 16.1, 164],
      [67, 16.8, 164],
      [87, 13.1, 165],
      [118, 11.8, 165],
      [141, 10.5, 165],
      [157, 11, 165],
      [181, 9, 165],
    ],
    pearl,
  )
  armBand(
    [
      [143, 9],
      [143, 13],
      [147, 15],
      [158, 14],
      [171, 13],
      [206, 9.6],
      [224, 8.3],
      [237, 7.8],
    ],
    cloth,
  )
  for (const [x, r] of [
    [148, 16],
    [164, 15.2],
    [190, 13],
    [218, 10.5],
  ]) {
    armBand(
      [
        [x - 3, r - 0.7],
        [x - 2, r],
        [x + 2, r],
        [x + 3, r - 0.6],
      ],
      edge,
    )
    oval(s * x, 166, r + 0.18, 1.57, 1.46, 0.73, steel, 6)
  }
  for (let i = 0; i < 4; i++) {
    const x = 145 + i * 18.9,
      r = 17.5 - i * 1.56
    armBand(
      [
        [x, r - 4.5],
        [x, r - 0.3],
        [x + 1, r + 1.3],
        [x + 12, r + 0.72],
        [x + 18, r],
        [x + 18.7, r - 4.8],
      ],
      i % 2 ? 0xa03145 : rose,
      0.46,
    )
    // Turn the lip under the glove along both sides of each armour plate.
    for (const a of [0.48 - 0.23 * TAU, 0.48 + 0.23 * TAU]) {
      grid(12, 2, (u, v) => {
        const radius = r + 1.12 - u - 5 * v
        return [s * (x + 18.5 * u), 165 - radius * cos(a), radius * sin(a), edge]
      })
    }
    armBand(
      [
        [x + 16, r + 0.43],
        [x + 18, r + 0.12],
      ],
      edge,
      0.46,
    )
    armBand(
      [
        [x + 0.9, r + 1.31],
        [x + 1.6, r + 1.32],
      ],
      0xee9390,
      0.42,
    )
  }
  armBand(
    [
      [219, 9.7],
      [223, 9.88],
      [227, 10.3],
    ],
    0x631929,
  )
  joint = hand
  oval(s * 238, 165.4, 0, 17, 7.7, 13.9, cloth)
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 6.2
    tube(
      [
        [s * 227, 160, z * 0.75],
        [s * 238, 158, z],
        [s * 249, 161, z],
      ],
      0.62,
      0x644757,
      8,
    )
  }
  tube(
    [
      [s * 232, 166, 7],
      [s * 239, 172, 15],
      [s * 250, 178, 20],
      [s * 258, 180, 21],
    ],
    (u) => 5.71 - 2.55 * u - 2.83 * ease(0.85, 1, u),
    cloth,
  )
  joint = (x) => [hand, side + 'Digits', ease(246, 257, abs(x))]
  for (let j = 0; j < 4; j++) {
    const z = 9.45 - j * 6.3,
      end = [283, 292, 285, 275][j]
    tube(
      [
        [s * 243, 166, z],
        [s * 251, 166.8, z],
        [s * (end - 8), 168 + j * 0.37, z * 1.34],
        [s * end, 171 + j, z * 1.43],
      ],
      (u) => 3.4 - 0.72 * u - 2.47 * ease(0.92, 1, u),
      j % 2 ? cloth : 0x2e2332,
      14,
      8,
    )
  }
  joint = (x, y) =>
    y < 430
      ? ['Pelvis', side + 'Leg', ease(347, 401, y)]
      : y < 610
        ? [side + 'Leg', side + 'Shin', ease(490, 542, y)]
        : [side + 'Shin', side + 'Foot', ease(680, 722, y)]
  const leg = (ks, c, warp) =>
    loft(
      ks.map(([y, r, d, z, x = 35]) => [y, r, d, z, x * s]),
      c,
      32,
      warp,
    )
  leg(
    [
      [348, 28, 27, 0, 31],
      [382, 28, 29, 0, 31],
      [422, 26, 26, 1, 32],
      [492, 18, 19, 2, 33],
      [518, 16, 18, 3, 33],
      [552, 19, 20, 1],
      [576, 19, 20, 0],
    ],
    (x, y, z, a) => hue(pearl, (0.81 + 0.19 * cos(a - 0.5)) * (0.61 + 0.39 * ease(402, 427, y))),
  )
  for (const k of [-1, 1]) {
    tube(
      [
        [s * 33 + k * 9.8, 501, 18.8],
        [s * 33 + k * 11, 516, 16.8],
        [s * 33 + k * 7.1, 523, 19.4],
      ],
      (u) => 0.62 * sin(PI * u),
      0xd29c98,
      10,
    )
  }
  leg(
    [
      [559, 21, 22, 0],
      [574, 22, 22, 0],
      [605, 20, 21, -1],
      [679, 13, 14, -2, 37],
      [701, 14, 15, 0, 37],
      [719, 16, 19, 2, 37],
      [729, 19, 25, 9, 37],
    ],
    cloth,
  )
  leg(
    [
      [559, 23, 23, 0],
      [564, 23, 24, 0],
      [566, 22, 23, 0],
    ],
    rose,
  )
  for (const k of [-1, 1])
    tube(
      [
        [s * 35 + k * 15, 563, 17],
        [s * 35 + k * 11, 581, 21],
        [s * 35, 595, 23],
        [s * 37, 680, 13],
        [s * 37, 707, 16],
      ],
      0.91,
      rose,
    )
  leg(
    [
      [698, 15, 16, 0, 37],
      [703, 16, 17, 0, 37],
      [709, 16, 17, 1, 37],
    ],
    black,
  )
  leg(
    [
      [704, 14, 16, 0, 37],
      [730, 18, 26, 10, 37],
      [746, 21, 45, 24, 40],
      [758, 21, 48, 25, 40],
      [767, 20, 47, 25, 40],
    ],
    cloth,
  )
  leg(
    [
      [759, 21, 48, 25, 40],
      [769, 22, 49, 25, 40],
      [775, 21, 47, 24, 40],
      [775.4, 0.1, 0.1, 24, 40],
    ],
    black,
  )
  tube(
    [
      [s * 40 - 19, 750, 50],
      [s * 40 - 15, 742, 48],
      [s * 40, 736, 48],
      [s * 40 + 15, 742, 48],
      [s * 40 + 19, 750, 50],
    ],
    1.3,
    rose,
  )
}
// Bake the bind matrices and indexed geometry, keeping two material batches across the whole rig.
function accessor(name, type, array) {
  return doc.createAccessor(name).setType(type).setArray(array).setBuffer(buffer)
}
skin
  .setSkeleton(nodes.Pelvis)
  .setInverseBindMatrices(accessor('Bind', 'MAT4', new Float32Array(inverses)))
nodes.Lids.setScale([0.0001, 0.0001, 0.0001])
const mesh = doc.createMesh('Akame')
for (let i = 0; i < 2; i++) {
  const chunks = store.filter((c) => !!c.uv.length === !!i),
    ids = []
  let offset = 0
  for (const c of chunks) {
    for (const n of c.ix) ids.push(n + offset)
    offset += c.p.length / 3
  }
  const data = (k) => new Float32Array(chunks.flatMap((c) => c[k]))
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(data('p'), 3))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  const N = geo.attributes.normal
  for (let i = 0; i < N.count; i++)
    if (N.getX(i) ** 2 + N.getY(i) ** 2 + N.getZ(i) ** 2 < 0.5) N.setXYZ(i, 0, 1, 0)
  const prim = doc
    .createPrimitive()
    .setMaterial(materials[i])
    .setIndices(
      accessor('Indices', 'SCALAR', offset > 65535 ? new Uint32Array(ids) : new Uint16Array(ids)),
    )
  for (const [id, key, type] of [
    ['POSITION', 'p', 'VEC3'],
    ['NORMAL', 'n', 'VEC3'],
    ['COLOR_0', 'col', 'VEC3'],
    ['WEIGHTS_0', 'wt', 'VEC4'],
    ['JOINTS_0', 'j', 'VEC4'],
    ['TEXCOORD_0', 'uv', 'VEC2'],
  ]) {
    if (key === 'uv' && !i) continue
    const array =
      key === 'n' ? geo.attributes.normal.array : key === 'j' ? new Uint16Array(data(key)) : data(key)
    if (!array.every(Number.isFinite)) throw Error(id)
    if (key === 'j') prim.setAttribute(id, accessor(id, type, new Uint8Array(array)))
    else if (key === 'wt' || key === 'col')
      prim.setAttribute(
        id,
        accessor(
          id,
          type,
          Uint8Array.from(array, (x) => Math.round(sat(x) * 255)),
        ).setNormalized(true),
      )
    else prim.setAttribute(id, accessor(id, type, array))
  }
  mesh.addPrimitive(prim)
  console.log(offset, 'vertices', ids.length / 3, 'faces')
}
scene.addChild(doc.createNode('Sister').setMesh(mesh).setSkin(skin))
await new NodeIO()
  .registerExtensions([KHRMaterialsUnlit])
  .write(process.argv[3] || 'public/assets/akame.glb', doc)
