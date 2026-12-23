// Shared loft, seam and inlay builders for the legion and the moth.
import * as T from 'three'
import { TAU } from '../mesh'

const { sin, cos, PI, abs, max } = Math
const bell = (u) => sin(PI * u)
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
