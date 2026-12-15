import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, mesh, sin, cos, TAU } from '../mesh'
import { smooth } from '../combat'
const { PI } = Math
// Bake lap joints, gilded edges and ornaments into one vertex-coloured part.
export function workshop() {
  const parts = [],
    stamp = new T.Object3D(),
    color = new T.Color()
  function add(g, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) {
    stamp.position.set(x, y, z)
    stamp.rotation.set(rx, ry, rz, 'YXZ')
    stamp.scale.set(sx, sy, sz)
    stamp.updateMatrix()
    const part = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(stamp.matrix)
    const n = part.attributes.position.count
    if (!part.attributes.color) {
      const rgb = new Float32Array(3 * n)
      color.set(c)
      for (let i = 0; i < n; i++) color.toArray(rgb, 3 * i)
      part.setAttribute('color', new T.BufferAttribute(rgb, 3))
    }
    if (!part.attributes.uv) part.setAttribute('uv', new T.BufferAttribute(new Float32Array(2 * n), 2))
    parts.push(part)
  }
  return { add, finish: () => mergeGeometries(parts) }
}
export function star(sides = 4) {
  const p = new T.Shape()
  for (let i = 0; i < sides * 2; i++) {
    const a = (i * PI) / sides,
      w = i % 2 ? 0.32 : 1
    if (!i) p.moveTo(0, w)
    else p.lineTo(sin(a) * w, cos(a) * w)
  }
  p.closePath()
  return new T.ExtrudeGeometry(p, {
    depth: 0.15,
    bevelSize: 0.031,
    bevelThickness: 0.038,
    bevelSegments: 2,
  })
}
export function lathe(profile, n = 24) {
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
}
export function binding() {
  const { add, finish } = workshop()
  const cover = surface(5, 8, (u, v) => {
    const x = [-0.48, -0.5, -0.5, -0.48, 0.48, 0.5, 0.5, 0.48, -0.48],
      z = [0.5, 0.46, -0.46, -0.5, -0.5, -0.46, 0.46, 0.5, 0.5]
    const i = Math.round(v * 8),
      w = u === 0 || u === 1 ? 0.935 : 1
    return [w * x[i], u - 0.5, z[i] * w]
  })
  const paper = new T.BoxGeometry(0.98, 0.98, 0.87)
  add(paper, 0xffecc6)
  add(cover, 0x294268, 0, 0, 0, 1, 1, 0.955)
  for (const side of [-1, 1]) add(paper, 0x1d2852, 0, side * 0.487, 0, 1.056, 0.058, 1.16)
  for (const y of [-0.39, -0.31, 0.31, 0.39]) add(cover, 0xeab65c, 0, y, 0, 1.025, 0.036, 0.996)
  add(star(), 0xffd884, 0, 0, 0.497, 0.27, 0.142, 0.12)
  return finish()
}
export function grimoire(root) {
  const gold = 0xffba4f,
    ink = 0x243168
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.66 })
  const group = new T.Group()
  group.name = 'Lapin • the self-writing book'
  root.add(group)
  const halves = [],
    leaves = []
  for (const s of [-1, 1]) {
    const { add, finish } = workshop()
    // Bound spine at x=0. A barrel curve lifts the inner margin of every leaf.
    const leaf = surface(18, 6, (u, v) => [
      s * u * 0.232,
      0.018 * Math.sin(PI * u) - 0.017 * u,
      (v - 0.5) * 0.325,
    ])
    const board = new T.BoxGeometry(0.248, 0.021, 0.35)
    add(board, ink, s * 0.124, -0.035, 0)
    for (const q of [-1, 1]) {
      add(board, gold, s * 0.124, -0.031, q * 0.166, 1.02, 1.34, 0.055)
      add(board, gold, s * 0.224, -0.026, q * 0.148, 0.194, 2.1, 0.14)
    }
    for (let i = 0; i < 5; i++)
      add(leaf, i % 2 ? 0xf3c389 : 0xfff4d4, 0, -0.006 * i, 0, 1 + i * 0.009, 1, 1)
    // Follow the curvature of the vellum with the gold leaf and ink.
    function gild(u, v) {
      return [s * u * 0.232, 0.001 + 0.018 * sin(PI * u) - 0.017 * u, (v - 0.5) * 0.325]
    }
    for (let j = 0; j < 7; j++) {
      const width = j % 3 === 0 ? 0.438 : 0.687
      add(
        surface(10, 1, (u, v) => gild(0.15 + width * u, 0.51 + j * 0.051 + v * 0.012)),
        ink,
      )
    }
    add(
      surface(24, 1, (u, v) =>
        gild(0.5 + (0.205 + v * 0.027) * sin(TAU * u), 0.28 + (0.15 + 0.019 * v) * cos(TAU * u)),
      ),
      0xb77438,
    )
    add(star(5), gold, s * 0.116, 0.012, -0.072, 0.029, 0.035, 0.019, 0, -PI / 2)
    add(star(), gold, s * 0.126, -0.051, 0.005, 0.065, 0.085, 0.021, 0, PI / 2)
    const ear = surface(22, 10, (u, v) => {
      const r = 0.029 * Math.sin(PI * u) ** 0.63
      return [s * u * 0.038 + r * cos(v * TAU), u * 0.145, r * 0.59 * sin(v * TAU)]
    })
    add(ear, 0xfff2cf, s * 0.054, 0, -0.134)
    add(ear, 0xef8867, s * 0.054, 0.011, -0.126, 0.64, 0.85, 0.8)
    const wing = mesh(finish(), material, group)
    halves.push(wing)
    const page = mesh(leaf, new T.MeshLambertMaterial({ color: 0xfff1bd, side: T.DoubleSide }), group)
    leaves.push(page)
  }
  const clasp = mesh(
    lathe(
      [
        [0.001, -0.177],
        [0.026, -0.173],
        [0.019, -0.147],
        [0.018, 0.147],
        [0.026, 0.174],
        [0.001, 0.177],
      ],
      12,
    ),
    new T.MeshLambertMaterial({ color: gold }),
    group,
  )
  clasp.rotation.x = PI / 2
  clasp.position.y = -0.027
  return {
    group,
    update(t, beat, fold) {
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1
        halves[i].rotation.z = s * (0.238 + 0.057 * sin(t * 2.5) + 0.31 * beat + 1.05 * fold)
        const p = (t * 1.17 + i * 0.48) % 1
        leaves[i].rotation.z = s * (0.27 + 2.52 * smooth(0.28, 0.89, p))
        leaves[i].visible = p > 0.28 && p < 0.89 && fold < 0.15
      }
    },
  }
}
