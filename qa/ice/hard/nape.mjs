// A projected overlap from one camera can hide daylight between the
// skull and the underlayer. Intersect sections of the real triangles
// behind the jaw. Only immutable triangles bound entirely to Head count.
import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'

const io = new NodeIO().registerExtensions([KHRMaterialsUnlit])
const root = (await io.read('public/assets/icequeen.glb')).getRoot()
function surface(name) {
  const node = root.listNodes().find((o) => o.getMesh()?.getName() === name)
  const [mesh] = node.getMesh().listPrimitives()
  const head = node
    .getSkin()
    .listJoints()
    .findIndex((j) => j.getName() === 'mixamorig:Head')
  const positions = mesh.getAttribute('POSITION')
  const indices = mesh.getIndices().getArray()
  const ids = mesh.getAttribute('JOINTS_0'),
    weights = mesh.getAttribute('WEIGHTS_0')
  const shapes = mesh.listTargets().map((t) => t.getAttribute('POSITION'))
  const vertices = Array.from({ length: positions.getCount() }, (_, i) => {
    const p = positions.getElement(i, [])
    if (p[1] < 1.415 || p[1] > 1.56 || Math.abs(p[0]) > 0.112 || p[2] > 0.026 || p[2] < -0.112)
      return null
    const k = ids.getElement(i, []).indexOf(head)
    if (k < 0 || weights.getElement(i, [])[k] < 0.999999) return null
    if (shapes.some((target) => target.getElement(i, []).some((x) => x !== 0))) return null
    return p
  })
  const tris = []
  for (let j = 0; j < indices.length; j += 3) {
    const a = vertices[indices[j]],
      b = vertices[indices[j + 1]],
      c = vertices[indices[j + 2]]
    if (a && b && c) tris.push([a, b, c])
  }
  return tris
}
function cut(triangles, x) {
  const segments = []
  for (const t of triangles) {
    const s = []
    for (let k = 0; k < 3; k++) {
      const a = t[k],
        b = t[(k + 1) % 3]
      if (a[0] < x === b[0] < x) continue
      const u = (x - a[0]) / (b[0] - a[0])
      s.push([a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u])
    }
    if (s.length === 2 && Math.min(s[0][1], s[1][1]) < 0) segments.push(s)
  }
  return segments
}
function side([a, b], p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
}
const hair = surface('Hair'),
  skull = surface('Head')
const gaps = []
for (let j = -150; j <= 150; j++) {
  const x = j * 0.0005
  const jaw = cut(skull, x)
  const seated = cut(hair, x).some((a) =>
    jaw.some((b) => side(a, b[0]) * side(a, b[1]) < 0 && side(b, a[0]) * side(b, a[1]) < 0),
  )
  if (!seated) gaps.push(j * 0.5)
}
assert.deepEqual(gaps, [], 'Open nape sections in mm: ' + gaps)
console.log('Nape: 301 closed sections across 150 mm follow the head in every pose.')
