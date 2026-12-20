import { maple, festoon } from './garden.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
// Architectural kit in local metres. Each prefab is batched once, then moves
// as a single piece with its corresponding collider, trim and glazing included.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng } from '../mesh.js'
const { sin, cos, PI } = Math
const ivory = 0xffe3ba,
  gold = 0xf3ad55,
  iron = 0x242237,
  wood = 0x773d38,
  slate = 0x214157,
  blue = 0x3da49c,
  light = 0xffc667
const brick = 0xcb8665
const random = rng(74)
export function craft() {
  const parts = []
  function put(g, color, x, y, z, rx = 0, ry = 0, rz = 0, glow = 0) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    if (!g.attributes.uv)
      g.setAttribute(
        'uv',
        new T.Float32BufferAttribute(new Float32Array(2 * g.attributes.position.count), 2),
      )
    const c = new T.Color(color),
      a = []
    for (let i = 0; i < g.attributes.position.count; i++) a.push(c.r, c.g, c.b, glow)
    g.setAttribute('color', new T.Float32BufferAttribute(a, 4))
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    parts.push(g)
    return g
  }
  function box(x, y, z, w, h, d, c, ...r) {
    return put(new T.BoxGeometry(w, h, d), c, x, y, z, ...r)
  }
  function lathe(x, y, z, rt, rb, h, c, n = 8, ...r) {
    return put(new T.CylinderGeometry(rt, rb, h, n), c, x, y, z, ...r)
  }
  function gem(x, y, z, w, h, d, c, glow = 0) {
    return put(new T.OctahedronGeometry().scale(w, h, d), c, x, y, z, 0, 0, 0, glow)
  }
  function ball(x, y, z, w, h, d, c, detail = 0) {
    return put(new T.DodecahedronGeometry(1, detail).scale(w, h, d), c, x, y, z)
  }
  function rod(x, y, z, a, b, d, r, c, n = 5) {
    const start = new T.Vector3(x, y, z),
      end = new T.Vector3(a, b, d),
      v = end.clone().sub(start)
    const geo = new T.CylinderGeometry(r, r, v.length(), n)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()))
    return put(geo, c, (x + a) / 2, (y + b) / 2, (z + d) / 2)
  }
  function ring(x, y, z, r, w, c, arc = 2 * PI, rx = 0, ry = 0, rz = 0) {
    return put(
      new T.TorusGeometry(r, w, 5, Math.ceil((20 * arc) / (2 * PI)), arc),
      c,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    )
  }
  function merge() {
    const g = mergeGeometries(parts)
    parts.forEach((p) => p.dispose())
    return g
  }
  return { put, box, lathe, gem, ball, rod, ring, merge }
}
// Avoid a rectangular silhouette on broken stone. Matching chipped ends are
// recessed underneath the pilasters and horizontal mouldings when undamaged.
function ashlar() {
  const p = new T.Shape()
  p.moveTo(-1.79, -1.8)
  for (const [x, y] of [
    [1.77, -1.8],
    [1.8, -1.13],
    [1.68, -0.73],
    [1.8, -0.54],
    [1.74, 0.04],
    [1.79, 0.19],
    [1.8, 1.78],
    [-1.8, 1.78],
    [-1.78, 1],
    [-1.66, 0.8],
    [-1.8, 0.64],
    [-1.73, -0.58],
    [-1.8, -0.84],
  ])
    p.lineTo(x, y)
  p.closePath()
  return new T.ExtrudeGeometry(p, { depth: 0.57, bevelEnabled: false })
}
export function prefab(kind) {
  const { put, box, lathe, rod, gem, ball, ring, merge } = craft()
  if (['shop', 'arcade', 'lancet', 'balcony'].includes(kind)) {
    const shop = kind === 'shop',
      low = shop || kind === 'arcade',
      bal = kind === 'balcony'
    put(ashlar(), low ? 0xd69469 : 0xedbc96, 0, 0, -0.285)
    box(0, 1.61, 0, 3.59, 0.34, 0.71, ivory)
    box(0, 1.38, 0.31, 3.6, 0.11, 0.29, wood)
    box(0, 1.52, 0.35, 3.6, 0.084, 0.32, gold)
    box(0, -1.64, 0.01, 3.59, 0.26, 0.79, low ? slate : brick)
    for (const s of [-1, 1]) {
      box(1.64 * s, -0.08, 0.29, 0.29, 3.21, 0.27, ivory)
      box(1.64 * s, 1.18, 0.39, 0.36, 0.26, 0.31, brick)
      box(1.64 * s, 1.04, 0.4, 0.34, 0.065, 0.29, gold)
      box(1.64 * s, -1.36, 0.39, 0.34, 0.32, 0.26, slate)
      for (let n = 0; n < 3; n++) box(1.29 * s, n * 0.44 - 1.11, 0.3, 0.42, 0.033, 0.04, brick)
    }
    const count = low ? 1 : 2
    for (let i = 0; i < count; i++) {
      const x = low ? 0 : i ? -0.596 : 0.596,
        r = low ? 1.14 : 0.477,
        y = low ? 0.07 : 0.52,
        h = low ? 1.75 : 1.6
      box(x, y - h * 0.5, 0.304, r * 2, h, 0.079, iron)
      lathe(x, y, 0.32, r, r, 0.07, iron, 16, PI / 2)
      const bulb = shop || bal || i === 0
      const col = bulb ? 0xffb258 : 0x29617a
      lathe(x, y, 0.354, r * 0.84, r * 0.84, 0.035, col, 16, PI / 2, 0, 0, bulb ? 0.84 : 0.22)
      box(x, y - h * 0.46, 0.352, r * 1.7, h * 0.96, 0.039, col, 0, 0, 0, bulb ? 0.77 : 0.2)
      ring(x, y, 0.377, r + 0.032, 0.083, ivory, PI)
      box(x, y, 0.39, r * 2, 0.085, 0.084, wood)
      box(x, y - h * 0.48, 0.39, 0.055, h, 0.072, wood)
      box(x, y - 0.42 * h, 0.389, r * 1.83, 0.063, 0.066, wood)
      for (const s of [-1, 1]) {
        box(x + s * r, y - h * 0.5, 0.382, 0.105, h, 0.14, ivory)
        box(x + s * r * 0.32, y + 0.34 * r, 0.387, 0.059, r * 0.93, 0.056, iron, 0, 0, s * 0.82)
      }
      if (low) for (const s of [-1, 1]) box(s * 0.63, -0.79, 0.42, 0.097, 1.76, 0.1, wood)
      gem(x, y + r, 0.427, 0.135, 0.216, 0.1, gold)
    }
    box(0, -1.13, 0.407, 2.76, 0.148, 0.302, ivory)
    if (bal) {
      box(0, -1.29, 0.76, 2.99, 0.22, 1.12, slate)
      box(0, -0.45, 1.24, 2.94, 0.093, 0.14, gold)
      for (let i = -5; i <= 5; i++) box(0.278 * i, -0.8, 1.24, 0.05, 0.77, 0.054, iron)
      for (const s of [-1, 1]) {
        box(s * 1.39, -0.45, 0.8, 0.11, 0.104, 0.9, iron)
        box(s * 1.18, -0.395, 1.26, 0.53, 0.27, 0.32, wood)
        for (let i = 0; i < 5; i++)
          ball(
            s * 1.18 + random() * 0.53 - 0.27,
            -0.24 + random() * 0.12,
            1.25 + random() * 0.18,
            0.17,
            0.12,
            0.15,
            i % 2 ? 0xff4066 : 0x438566,
          )
      }
    }
    if (shop) {
      for (let i = 0; i < 11; i++) {
        const col = i % 2 ? ivory : 0xc02a4c,
          x = (i - 5) * 0.29
        box(x, 0.81, 0.98, 0.292, 0.09, 1.66, col, 0.38)
        box(x, 0.4, 1.74, 0.292, 0.26, 0.076, col)
        gem(x, 0.29, 1.74, 0.146, 0.13, 0.039, col)
      }
      for (const s of [-1, 1]) rod(s * 1.45, 0, 0.34, s * 1.45, 0.5, 1.72, 0.025, gold)
    }
    if (kind === 'arcade') {
      box(0, -0.984, 0.41, 2.27, 1, 0.075, wood)
      rod(-1.45, 1.18, 0.48, -1.45, 1.18, 1.47, 0.042, iron)
      rod(-1.45, 0.8, 0.48, -1.45, 1.17, 1.18, 0.032, gold)
      rod(-1.45, 1.16, 1.29, -1.45, 0.68, 1.29, 0.027, gold)
      lathe(-1.45, 0.65, 1.29, 0.35, 0.35, 0.103, slate, 8, 0, 0, PI / 2)
      gem(-1.45, 0.65, 1.29, 0.081, 0.26, 0.14, gold, 1.02)
      for (let i = -4; i <= 4; i++) box(i * 0.252, -1, 0.46, 0.216, 0.93, 0.03, brick)
    }
  } else if (kind === 'passage') {
    for (const s of [-1, 1]) {
      const x = s * 1.45
      box(x, -0.06, 0, 0.69, 3.46, 0.58, slate)
      for (const z of [-0.36, 0.36]) {
        lathe(x, -0.42, z, 0.186, 0.225, 2.59, ivory, 7)
        lathe(x, -1.56, z, 0.26, 0.31, 0.45, brick, 7)
        lathe(x, 0.53, z, 0.31, 0.22, 0.24, gold, 7)
        lathe(x, 1.04, z, 0.19, 0.24, 0.74, blue, 7)
        gem(x, 1.08, z * 1.6, 0.12, 0.33, 0.09, light, 0.61)
      }
    }
    box(0, 1.51, 0, 3.59, 0.56, 0.7, brick)
    for (const s of [-1, 1]) {
      box(0, 1.61, 0.43 * s, 3.61, 0.13, 0.27, ivory)
      ring(0, 0.4, s * 0.35, 1.176, 0.14, gold, PI)
      ring(0, 0.4, s * 0.39, 1.044, 0.046, slate, PI)
      for (let j = -3; j <= 3; j++) {
        const b = j * 0.42
        box(1.21 * sin(b), 0.4 + 1.21 * cos(b), s * 0.426, 0.25, 0.32, 0.17, ivory, 0, 0, -b)
      }
      gem(0, 1.48, 0.58 * s, 0.19, 0.33, 0.11, blue)
    }
  } else if (kind === 'dome' || kind === 'lantern') {
    const spire = kind === 'lantern',
      base = spire ? -3.9 : -3.1
    lathe(0, base + 1.62, 0, 2.19, 2.19, 3.24, slate, 12)
    const y = base + 3.25
    lathe(0, y, 0, 2.67, 2.68, 0.35, gold, 12)
    lathe(0, y + 0.68, 0, 2.17, 2.26, 1.19, 0x71a59c, 12)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6,
        x = sin(a) * 2.22,
        z = cos(a) * 2.22
      box(x, y + 0.71, z, 0.68, 0.91, 0.09, light, 0, a, 0, 0.75)
      box(x, y + 0.71, z, 0.04, 0.97, 0.12, wood, 0, a)
    }
    if (!spire) {
      put(
        new T.SphereGeometry(2.54, 20, 10, 0, 2 * PI, 0, PI * 0.5).scale(1, 0.77, 1),
        0x297c86,
        0,
        y + 1.31,
        0,
      )
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        for (let j = 0; j < 6; j++) {
          const u = (j * PI) / 12,
            v = u + PI / 12
          rod(
            2.56 * cos(u) * sin(a),
            y + 1.31 + 1.97 * sin(u),
            2.56 * cos(u) * cos(a),
            2.56 * cos(v) * sin(a),
            y + 1.31 + 1.97 * sin(v),
            2.56 * cos(v) * cos(a),
            0.05,
            gold,
          )
        }
      }
      gem(0, y + 3.5, 0, 0.4, 1.02, 0.4, gold)
    } else {
      for (let j = 0; j < 3; j++) {
        const r = 2.83 - j * 0.62
        lathe(0, y + 1.93 + j * 1.34, 0, r * 0.4, r, 1.56, j % 2 ? 0x7d2043 : 0x273552, 8)
        lathe(0, y + 1.22 + j * 1.34, 0, r, r + 0.13, 0.15, gold, 8)
      }
      lathe(0, y + 6.1, 0, 0, 0.76, 3.42, blue)
      gem(0, y + 7.88, 0, 0.21, 0.64, 0.21, gold)
    }
  } else if (kind === 'floor') {
    box(0, 0, 0, 5.37, 0.25, 5.37, 0x866354)
    for (let i = -2; i <= 2; i++) box(i * 1.06, -0.12, 0, 0.14, 0.18, 5.38, wood)
  } else if (kind === 'mansard') {
    const v = [
      -6, -1.55, 1.93, 6, -1.55, 1.93, 2.16, 1.54, -1.93, -2.16, 1.54, -1.93, -2.16, -1.55, -1.93, 2.16,
      -1.55, -1.93,
    ]
    const hip = new T.BufferGeometry()
    const faces = [0, 1, 2, 0, 2, 3, 0, 3, 4, 1, 5, 2, 4, 3, 2, 4, 2, 5, 0, 4, 5, 0, 5, 1]
    hip.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        faces.flatMap((i) => v.slice(i * 3, i * 3 + 3)),
        3,
      ),
    )
    hip.computeVertexNormals()
    put(hip, slate, 0, 0, 0)
    for (let i = 0; i < 10; i++) {
      const t = i / 10
      box(0, -1.49 + t * 3.09, 1.93 - 3.86 * t, 12.24 - t * 7.68, 0.084, 0.109, i === 0 ? gold : 0x427985)
    }
    for (let i = -3; i <= 3; i++)
      rod(i * 2, -1.52, 1.98, i * 0.72, 1.58, -1.92, 0.067, i % 3 === 0 ? gold : blue)
    for (const s of [-1, 1]) {
      const x = 2.6 * s
      box(x, -0.83, 1.27, 1.31, 1.25, 1.22, ivory)
      lathe(x, 0.08, 1.25, 0.01, 1.34, 0.91, blue, 4, 0, PI / 4)
      box(x, -0.83, 1.9, 0.76, 0.88, 0.07, iron)
      box(x, -0.83, 1.95, 0.54, 0.71, 0.05, light, 0, 0, 0, 0.73)
      box(x, -0.83, 1.99, 0.054, 0.78, 0.056, wood)
      gem(x, 0.68, 1.25, 0.12, 0.32, 0.12, gold)
    }
  } else if (kind === 'crown' || kind === 'belfry') {
    const high = kind === 'belfry',
      y = high ? -2 : 1.3
    box(0, y - 1.95, 0, 4.41, 2.17, 4.41, slate)
    if (high) {
      lathe(0, -0.55, 0, 2.1, 2.43, 4.68, brick, 8, 0, PI / 8)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          x = sin(a),
          z = cos(a)
        lathe(2.26 * x, -0.44, 2.26 * z, 0.15, 0.21, 4.37, ivory, 6)
        lathe(2.26 * x, 1.92, 2.26 * z, 0.001, 0.29, 1.18, gold, 6)
      }
      for (let i = 0; i < 4; i++) {
        const a = i * PI * 0.5
        ring(2.31 * sin(a), -0.31, 2.31 * cos(a), 1.04, 0.09, gold, PI * 2, 0, a)
        put(new T.CircleGeometry(0.98, 30), light, 2.34 * sin(a), -0.31, 2.34 * cos(a), 0, a, 0, 0.85)
        for (let k = 0; k < 12; k++) {
          const b = (k * PI) / 6,
            u = 0.82 * sin(b),
            xx = 2.36 * sin(a) + cos(a) * u,
            zz = 2.36 * cos(a) - sin(a) * u
          gem(xx, -0.31 + 0.82 * cos(b), zz, 0.064, 0.09, 0.064, iron)
        }
        rod(
          2.38 * sin(a),
          -0.31,
          2.38 * cos(a),
          2.38 * sin(a) + cos(a) * 0.63,
          0.02,
          2.38 * cos(a) - sin(a) * 0.63,
          0.055,
          iron,
        )
        rod(2.38 * sin(a), -0.31, 2.38 * cos(a), 2.38 * sin(a), 0.51, 2.38 * cos(a), 0.046, iron)
      }
    }
    const a = high ? 1.5 : 0.21
    lathe(0, a, 0, 2.39, 2.56, 0.25, gold, 8)
    lathe(0, a + 1.31, 0, 0.32, 2.55, 2.68, blue, 8)
    for (let i = 0; i < 8; i++)
      rod(2.5 * sin((i * PI) / 4), a, 2.5 * cos((i * PI) / 4), 0, a + 3, 0, 0.054, gold)
    gem(0, a + 3, 0, 0.27, 1, 0.27, gold)
    lathe(0, a + 3.96, 0, 0.027, 0.045, 1.7, iron)
    gem(0, a + 4.82, 0, 0.21, 0.43, 0.21, light, 1)
  } else if (kind === 'tree') {
    maple({ rod, lathe, put, gem })
  } else if (kind === 'festoon') {
    festoon({ rod, lathe, gem, box, put })
  } else if (kind === 'paving') {
    box(0, -0.012, 0, 1.995, 0.11, 3.993, 0x56465a)
    for (let j = 0; j < 12; j++) {
      const left = j % 2 === 0
      for (let i = 0; i < (left ? 4 : 5); i++) {
        const w = left ? 0.493 : i === 0 || i === 4 ? 0.243 : 0.493
        const x = left ? (i - 1.5) * 0.5 : i === 0 ? -0.875 : i === 4 ? 0.875 : (i - 2) * 0.5
        box(
          x,
          0.04,
          (j - 5.5) / 3,
          w,
          0.04,
          0.324,
          [0x695c6b, 0x676175, 0x726577, 0x60556a][(i * 3 + j) % 4],
        )
      }
    }
    for (const x of [-0.88, 0.88]) box(x, 0.062, 0, 0.036, 0.004, 3.98, 0xe8b77e)
  } else if (kind === 'lamp') {
    lathe(0, -0.12, 0, 0.058, 0.099, 3.31, iron)
    lathe(0, -1.69, 0, 0.16, 0.27, 0.59, slate)
    for (const h of [-1.4, 0.7, 1.1]) lathe(0, h, 0, 0.14, 0.14, 0.112, gold)
    for (const s of [-1, 1]) {
      rod(0, 0.76, 0, 0.65 * s, 1.25, 0, 0.045, iron)
      lathe(0.64 * s, 1.5, 0, 0.197, 0.132, 0.52, light, 6, 0, 0, 0, 2)
      lathe(0.64 * s, 1.85, 0, 0, 0.26, 0.24, iron, 6)
      gem(0.64 * s, 1.21, 0, 0.11, 0.13, 0.11, gold)
    }
    gem(0, 1.67, 0, 0.14, 0.47, 0.14, gold)
  } else if (kind === 'stall') {
    box(0, -0.83, 0, 2.7, 0.79, 1.52, wood)
    for (const s of [-1, 1]) box(1.21 * s, 0, 0, 0.096, 2.46, 0.09, iron)
    for (let j = -4; j <= 4; j++)
      for (const s of [-1, 1]) {
        box(j * 0.33, 1.02, 0.53 * s, 0.33, 0.09, 1.26, j % 2 ? ivory : blue, s * 0.41)
        for (let k = 0; k < 3; k++)
          ball(
            j * 0.295,
            -0.4 + random() * 0.17,
            s * random() * 0.65,
            0.154,
            0.14,
            0.155,
            j % 2 ? 0xf23733 : gold,
          )
      }
  } else if (kind === 'crate' || kind === 'cask' || kind === 'bench') {
    if (kind === 'cask') {
      lathe(0, 0, 0, 0.42, 0.42, 1.1, 0xa8242a, 12)
      for (const h of [-0.44, 0, 0.44]) lathe(0, h, 0, 0.437, 0.437, 0.075, gold, 12)
      gem(0, 0.59, 0, 0.13, 0.19, 0.13, light, 1.5)
    } else if (kind === 'bench') {
      for (const s of [-1, 1]) box(s * 0.76, -0.23, 0, 0.12, 0.53, 0.61, iron)
      for (let i = -1; i <= 1; i++) box(0, 0, 0.218 * i, 2, 0.09, 0.19, brick)
      box(0, 0.23, -0.295, 2, 0.43, 0.082, wood, -0.13)
    } else {
      box(0, 0, 0, 1.12, 1.08, 1.05, brick)
      for (const s of [-1, 1]) {
        box(0.43 * s, 0, 0, 0.11, 1.13, 1.12, wood)
        box(0, 0, s * 0.55, 1.23, 0.12, 0.065, ivory, 0, 0, 0.78)
      }
    }
  } else if (kind === 'car') {
    // Electric fiacre, brass roof rails, carriage lamps, spare wheel.
    box(0, -0.37, 0, 1.71, 0.44, 3.64, iron)
    put(new RoundedBoxGeometry(1.63, 0.53, 3.58, 2, 0.146), 0xac3646, 0, -0.07, 0)
    for (const side of [-1, 1]) {
      put(new RoundedBoxGeometry(0.24, 0.22, 3.23, 2, 0.1), 0x28213a, side * 0.843, -0.15, -0.04)
      box(0.818 * side, -0.019, -0.358, 0.05, 0.063, 2.04, gold)
      box(0.813 * side, 0.08, -0.193, 0.053, 0.04, 0.227, ivory)
      for (let j = 0; j < 6; j++) box(0.815 * side, 0.05, 0.88 + j * 0.112, 0.05, 0.14, 0.042, iron)
      for (const z of [-1.2, 1.2]) {
        put(
          new T.TorusGeometry(0.41, 0.059, 7, 16, Math.PI),
          0x201c2c,
          0.925 * side,
          -0.46,
          z,
          0,
          Math.PI / 2,
        )
        for (let j = 0; j < 6; j++) box(1.01 * side, -0.46, z, 0.02, 0.024, 0.56, gold, (j * Math.PI) / 6)
      }
    }
    put(new RoundedBoxGeometry(1.47, 0.79, 2.13, 2, 0.087), 0x315065, 0, 0.35, -0.33, 0, 0, 0, 0.18)
    put(new RoundedBoxGeometry(1.76, 0.204, 2.43, 2, 0.095), slate, 0, 0.81, -0.33)
    box(0, 0.695, -0.33, 1.72, 0.064, 2.39, gold)
    for (const s of [-1, 1]) {
      for (const z of [-1.33, -0.26, 0.7]) box(0.737 * s, 0.41, z, 0.084, 0.78, 0.103, gold)
      for (const z of [-1.2, 1.2]) {
        lathe(0.84 * s, -0.46, z, 0.39, 0.39, 0.24, iron, 12, 0, 0, PI / 2)
        lathe(0.98 * s, -0.46, z, 0.218, 0.218, 0.055, gold, 8, 0, 0, PI / 2)
      }
      lathe(0.59 * s, -0.045, 1.81, 0.164, 0.164, 0.17, light, 8, PI / 2, 0, 0, 1.62)
      box(0.69 * s, -0.06, -1.8, 0.16, 0.155, 0.09, 0xff1919, 0, 0, 0, 1)
    }
    box(0, -0.11, 1.8, 0.69, 0.57, 0.12, iron)
    for (let i = -2; i <= 2; i++) box(i * 0.132, -0.1, 1.875, 0.06, 0.55, 0.045, gold)
    lathe(0, 0, -1.83, 0.47, 0.47, 0.19, iron, 12, PI / 2)
    lathe(0, 0, -1.95, 0.24, 0.24, 0.09, gold, 8, PI / 2)
  } else if (kind === 'orrery') {
    for (let j = 0; j < 4; j++)
      lathe(0, -3.41 + j * 0.32, 0, 2.45 - j * 0.34, 2.69 - j * 0.34, 0.34, j % 2 ? slate : ivory, 12)
    lathe(0, -1.94, 0, 0.47, 0.98, 2, blue)
    for (let i = 0; i < 3; i++) ring(0, 0.62, 0, 1.92 + i * 0.37, 0.094, gold, 2 * PI, i * 1.26, i * 0.82)
    put(new T.SphereGeometry(1.09, 28, 16), 0x133452, 0, 0.62, 0, 0, 0, 0, 0.24)
    for (let k = 0; k < 5; k++) ring(0, 0.62, 0, 1.123, 0.029, gold, PI * 2, 0, k * 0.63)
    for (let k = -2; k <= 2; k++)
      ring(0, 0.62 + k * 0.368, 0, Math.sqrt(1.235 - k * k * 0.134), 0.017, gold, PI * 2, PI / 2)
    for (let k = 0; k < 24; k++) {
      const u = (k * PI) / 12
      rod(2.57 * sin(u), 0.62 + 2.57 * cos(u), 0, 2.77 * sin(u), 0.62 + 2.77 * cos(u), 0, 0.034, ivory)
      lathe(1.52 * sin(u), -2.38, 1.52 * cos(u), 0.076, 0.138, 1.26, k % 2 ? slate : gold)
    }
    for (let k = 0; k < 6; k++) {
      const u = (k * PI) / 3
      put(
        new T.SphereGeometry(0.226, 12, 8),
        k % 2 ? blue : light,
        2.29 * sin(u),
        0.62 + 2.29 * cos(u),
        0.06,
        0,
        0,
        0,
        0.92,
      )
    }
    for (let i = 0; i < 12; i++)
      gem(2.69 * sin((i * PI) / 6), 0.62 + 2.69 * cos((i * PI) / 6), 0, 0.105, 0.21, 0.105, ivory, 1)
    gem(0, 3.57, 0, 0.26, 0.89, 0.26, light, 1)
  } else {
    lathe(0, -0.37, 0, 0.21, 0.46, 2.95, slate, 6)
    lathe(0, 1.03, 0, 0.43, 0.32, 0.22, gold)
    gem(0, 1.54, 0, 0.31, 0.59, 0.31, light, 1)
  }
  return merge()
}
