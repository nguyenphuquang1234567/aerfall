import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, surface, TAU, mesh } from '../mesh'
const { sin, cos, PI } = Math
export function turn(rows, n = 36) {
  return new T.LatheGeometry(
    rows.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
}
export function wire(points, r, n = 22, sides = 7) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new V(...p))), n, r, sides)
}
export function jewel(w, h, d = w, n = 12) {
  return surface(n, 8, (u, v) => {
    const a = u * TAU,
      r = sin(v * PI)
    return [r * cos(a) * w, -h * cos(v * PI), r * sin(a) * d]
  })
}
// Combine the differently coloured castings of one object before instancing it.
export function atelier() {
  const parts = []
  return {
    add(g, tint, x = 0, y = 0, z = 0) {
      const attr = g.attributes.position
      const col = new T.Color(tint),
        data = new Float32Array(3 * attr.count)
      for (let i = 0; i < attr.count; i++) col.toArray(data, i * 3)
      g.setAttribute('color', new T.BufferAttribute(data, 3))
      g.translate(x, y, z)
      parts.push(g)
    },
    finish() {
      return mergeGeometries(parts)
    },
  }
}
export function butterflyKey(parent) {
  const { add, finish } = atelier(),
    gold = 0xfab44d,
    plum = 0x5a1743,
    rose = 0xfa4d89
  add(
    turn(
      [
        [0.002, -0.72],
        [0.037, -0.65],
        [0.016, -0.61],
        [0.024, -0.58],
        [0.016, -0.56],
        [0.016, -0.19],
        [0.043, -0.17],
        [0.018, -0.11],
        [0.05, -0.04],
        [0.02, 0.11],
        [0, 0.17],
      ],
      22,
    ),
    gold,
  )
  add(
    turn(
      [
        [0.015, -0.51],
        [0.023, -0.47],
        [0.023, -0.25],
        [0.016, -0.23],
      ],
      16,
    ),
    plum,
  )
  for (let i = 0; i < 3; i++)
    add(
      wire(
        [
          [0.012, -0.52 - i * 0.041, 0],
          [0.062, -0.52 - i * 0.041, 0],
          [0.108 - 0.025 * (i % 2), -0.52 - i * 0.041, 0],
        ],
        0.016,
        6,
      ),
      gold,
    )
  for (const k of [-1, 1])
    for (const top of [true, false]) {
      const a = top ? 0.31 : 0.22,
        b = top ? 0.32 : -0.21
      const points = [
        [0, 0, 0],
        [0.47, 0.78, -0.19],
        [1, 1, -0.34],
        [0.9, 0.43, -0.11],
        [0.63, 0.12, 0],
        [0, 0, 0],
      ].map(([x, y, z]) => [x * k * a, y * b, z * a])
      add(wire(points, 0.014), gold)
      const path = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
      add(
        surface(32, 6, (u, v) => {
          const p = path.getPoint(u).multiplyScalar(0.89)
          return [
            p.x * v + 0.096 * k * (1 - v),
            p.y * v + 0.3 * b * (1 - v),
            p.z * v + 0.01 * sin(v * PI),
          ]
        }),
        top ? rose : plum,
      )
      add(
        wire(
          [
            [0.015 * k, 0, 0.02],
            [0.52 * k * a, 0.27 * b, 0.006],
            [0.87 * k * a, 0.86 * b, -0.07],
          ],
          0.007,
        ),
        gold,
      )
      for (let tier = 0; tier < 2; tier++) {
        const m = 0.49 + tier * 0.18
        add(
          wire(
            [
              [0.065 * k, 0, 0.026],
              [k * a * m, 0.13 * b, 0.018],
              [k * a * (m + 0.13), 0.28 * b, 0.012],
              [k * a * (m - 0.13), 0.51 * b, 0.01],
              [k * a * 0.77, 0.79 * b, -0.015],
            ],
            0.004,
            18,
            5,
          ),
          gold,
        )
      }
      add(jewel(0.029, 0.044, 0.016), 0x7dffee, 0.69 * a * k, 0.53 * b, -0.018)
    }
  add(jewel(0.085, 0.113, 0.046), gold)
  add(jewel(0.053, 0.082, 0.04, 8), 0x13baba, 0, 0, 0.035)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    add(jewel(0.007, 0.014, 0.009, 7).rotateZ(-a), 0xffefab, 0.067 * sin(a), 0.092 * cos(a), 0.031)
  }
  for (const s of [-1, 1])
    add(
      wire(
        [
          [0, 0.066, 0],
          [s * 0.019, 0.16, 0],
          [s * 0.096, 0.24, 0],
          [s * 0.037, 0.265, 0],
          [s * 0.027, 0.227, 0],
        ],
        0.006,
      ),
      gold,
    )
  add(jewel(0.012, 0.024, 0.008, 6), 0xfffbe0, -0.019, 0.032, 0.073)
  const key = mesh(
    finish(),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.21,
      emissive: 0x260911,
      side: T.DoubleSide,
    }),
    parent,
  )
  key.name = 'Wishkeeper'
  return key
}
