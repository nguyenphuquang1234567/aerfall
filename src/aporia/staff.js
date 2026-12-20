import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, TAU, sin, cos } from '../mesh.js'
import { smooth } from '../combat.js'

// All lengths are metres in the glove's grip frame. Bake the filigree into
// vertex colours so the enamel, gold inlay and brass ribs share a draw.
export function makeStaff(grip) {
  const staff = new T.Group()
  staff.name = 'Aporia'
  grip.add(staff)
  const dark = 0x161532,
    blue = 0x21408b,
    gold = 0xf9af49,
    light = 0xffe8a5,
    ice = 0x86fdff
  const pieces = []
  function add(geo, tint) {
    const g = geo.index ? geo.toNonIndexed() : geo
    const c = new T.Color(tint)
    const color = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < color.count; i++) color.setXYZ(i, c.r, c.g, c.b)
    g.setAttribute('color', color)
    pieces.push(g)
  }
  function bake(parent, name) {
    const shape = mergeGeometries(pieces)
    for (const g of pieces) g.dispose()
    pieces.length = 0
    const mat = new T.MeshPhongMaterial({
      vertexColors: true,
      specular: 0x967348,
      shininess: 22,
      side: T.DoubleSide,
    })
    const mesh = new T.Mesh(shape, mat)
    mesh.name = name
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  function axle(bottom, top, r1, r2, color) {
    add(new T.CylinderGeometry(r2, r1, top - bottom, 12).translate(0, (top + bottom) * 0.5, 0), color)
  }
  function jewel(x, y, z, w, h, d, color, rot = 0) {
    add(new T.OctahedronGeometry().scale(w, h, d).rotateZ(rot).translate(x, y, z), color)
  }
  function wire(points, r, color) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
    add(new T.TubeGeometry(curve, Math.max(14, points.length * 2), r, 6, false), color)
  }
  // A convex, double-bevelled wing. A light spine separates the facets.
  function wing(sign, outline, color, depth, offset = 0) {
    const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(sign * x, y)))
    const blade = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSegments: 1,
      bevelSize: 0.004,
      bevelThickness: 0.009,
    })
    add(blade.translate(0, 0, offset - depth * 0.5), color)
  }
  axle(-0.777, 0.69, 0.019, 0.027, dark)
  axle(-0.102, 0.12, 0.019, 0.019, 0x452135)
  axle(-0.843, -0.66, 0.002, 0.037, gold)
  jewel(0, -0.682, 0, 0.049, 0.113, 0.049, blue)
  for (const y of [-0.626, -0.587, -0.154, -0.118, 0.109, 0.149, 0.45, 0.52, 0.63]) {
    const r = y > 0.4 ? 0.038 : 0.028
    axle(y - 0.012, y + 0.011, r, r * 0.93, gold)
    axle(y + 0.009, y + 0.015, r, r, light)
  }
  for (let j = 0; j < 4; j++) {
    const a = (TAU * j) / 4
    for (const start of [-0.578, 0.159]) {
      const points = []
      for (let i = 0; i <= 12; i++) {
        const t = i / 12,
          r = start < 0 ? 0.0215 : 0.027
        points.push([r * cos(a + t * 4), start + t * (start < 0 ? 0.413 : 0.286), r * sin(a + t * 4)])
      }
      wire(points, 0.0036, j % 2 ? gold : blue)
    }
  }
  axle(0.47, 0.72, 0.026, 0.051, blue)
  axle(0.592, 0.748, 0.022, 0.064, gold)
  jewel(0, 0.746, 0, 0.081, 0.17, 0.065, dark)
  bake(staff, 'Aporia.Haft')
  const crown = new T.Group()
  staff.add(crown)
  crown.position.y = 0.97
  for (const s of [-1, 1]) {
    wing(
      s,
      [
        [0.01, -0.221],
        [0.207, -0.05],
        [0.247, 0.094],
        [0.165, 0.323],
        [0.174, 0.112],
        [0.119, -0.024],
      ],
      dark,
      0.047,
    )
    wing(
      s,
      [
        [0.014, -0.19],
        [0.188, -0.02],
        [0.206, 0.12],
        [0.165, 0.313],
        [0.153, 0.119],
        [0.127, 0.026],
      ],
      gold,
      0.055,
    )
    wing(
      s,
      [
        [0.051, -0.132],
        [0.172, 0.001],
        [0.188, 0.092],
        [0.168, 0.175],
        [0.149, 0.037],
      ],
      blue,
      0.064,
    )
    wing(
      s,
      [
        [0.074, -0.15],
        [0.153, -0.129],
        [0.332, 0.151],
        [0.233, 0.072],
      ],
      gold,
      0.018,
    )
    wing(
      s,
      [
        [0, -0.234],
        [0.061, -0.204],
        [0.207, -0.124],
        [0.117, -0.23],
        [0.05, -0.25],
      ],
      light,
      0.022,
    )
    wire(
      [
        [0, -0.21, 0],
        [s * 0.095, -0.101, 0],
        [s * 0.137, 0.038, 0],
        [s * 0.118, 0.129, 0],
        [s * 0.072, 0.196, 0],
      ],
      0.009,
      light,
    )
    wire(
      [
        [s * 0.019, -0.254, 0],
        [s * 0.166, -0.189, 0],
        [s * 0.26, -0.034, 0],
        [s * 0.267, 0.071, 0],
      ],
      0.007,
      gold,
    )
    jewel(s * 0.262, 0.077, 0, 0.022, 0.049, 0.022, ice, -s * 0.45)
    jewel(s * 0.078, 0.198, 0, 0.017, 0.044, 0.016, gold, s * 0.48)
    wire(
      [
        [s * 0.17, -0.162, 0],
        [s * 0.184, -0.235, 0],
        [s * 0.182, -0.315, 0],
      ],
      0.0035,
      light,
    )
    jewel(s * 0.182, -0.325, 0, 0.018, 0.046, 0.016, gold)
    for (const side of [-1, 1]) {
      jewel(s * 0.178, 0.042, side * 0.042, 0.012, 0.046, 0.009, ice, -s * 0.27)
      jewel(0, -0.217, 0.061 * side, 0.041, 0.078, 0.023, gold)
      jewel(0, -0.217, 0.078 * side, 0.029, 0.055, 0.016, ice)
    }
  }
  jewel(0, 0.271, 0, 0.043, 0.119, 0.031, gold)
  jewel(0, 0.28, 0, 0.023, 0.067, 0.045, ice)
  bake(crown, 'Aporia.Vanes')
  const star = new T.Group()
  crown.add(star)
  jewel(0, 0, 0, 0.089, 0.145, 0.071, gold)
  jewel(0, 0, 0, 0.126, 0.031, 0.063, light)
  jewel(0, 0, 0, 0.045, 0.177, 0.05, light)
  jewel(0, 0, 0, 0.063, 0.114, 0.101, blue)
  const iris = bake(star, 'Aporia.Iris')
  const pupil = new T.Mesh(new T.OctahedronGeometry(), new T.MeshBasicMaterial({ color: ice }))
  pupil.scale.set(0.037, 0.074, 0.12)
  star.add(pupil)
  const tip = new V()
  staff.visible = false
  return {
    root: staff,
    tip,
    update(g, p) {
      if (!staff.visible) return
      const a = g.action,
        t = a?.t ?? 0
      const light =
        a && a.id !== 'dash'
          ? smooth(0, 0.19, t) * (1 - smooth(g.moves[a.id].cancel, g.moves[a.id].length, t))
          : 0
      // Keep the wings facing out even while the gloved hand rolls.
      crown.rotation.y = ((p[23] - p[21]) * Math.PI) / 180
      star.position.y = 0.024 + 0.016 * sin(3 * g.time)
      star.rotation.y = g.time * 1.83 + light * 4.3
      star.scale.setScalar(0.92 + 0.17 * light)
      iris.material.emissive.setRGB(0.03, 0.13, 0.26).multiplyScalar(1 + light * 2)
      pupil.material.color.setRGB(0.52 + light, 1.42 + 1.33 * light, 2.18 + 1.48 * light)
      star.getWorldPosition(tip)
    },
    dispose() {
      staff.removeFromParent()
      staff.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
    },
  }
}
