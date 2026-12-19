import { NodeIO } from '@gltf-transform/core'
import assert from 'node:assert/strict'
const doc = await new NodeIO().read('public/assets/kurome.glb')
const root = doc.getRoot(),
  mesh = root.listMeshes()[0].listPrimitives()[0]
const pos = mesh.getAttribute('POSITION'),
  normal = mesh.getAttribute('NORMAL'),
  weight = mesh.getAttribute('WEIGHTS_0'),
  joint = mesh.getAttribute('JOINTS_0'),
  panel = mesh.getAttribute('_PANEL')
const bones = root
  .listSkins()[0]
  .listJoints()
  .map((n) => n.getName())
const indices = mesh.getIndices().getArray(),
  used = new Set(indices)
let sumError = 0,
  normalError = 0,
  degenerates = 0,
  bad = 0,
  crosses = 0,
  head = 0,
  hem = 0
for (const i of used) {
  assert.ok(i < pos.getCount())
  const [x, y, z] = pos.getElement(i, []),
    n = normal.getElement(i, []),
    w = weight.getElement(i, []),
    j = joint.getElement(i, [])
  assert.ok([x, y, z, ...n, ...w, ...j].every(Number.isFinite))
  const active = j.filter((_, k) => w[k] > 0.00001).map((id) => bones[id])
  const side = x > 0 ? 'Left' : 'Right'
  if (y <= 0.065) assert.deepEqual(active, [side + 'Foot'])
  if (y >= 0.122 && y < 0.19) assert.deepEqual(active, [side + 'Leg'])
  if (y > 0.065 && y < 0.122) {
    const t = (y - 0.065) / 0.057
    const shin = w[j.findIndex((id) => bones[id] === side + 'Leg')] ?? 0
    assert.ok(Math.abs(shin - t * t * (3 - 2 * t)) < 0.0001)
  }
  bad += Number(active.includes(undefined) || w.some((x) => x < 0 || x > 1.00001))
  sumError = Math.max(sumError, Math.abs(w.reduce((s, v) => s + v, 0) - 1))
  normalError = Math.max(normalError, Math.abs(1 - Math.hypot(...n)))
  if (y > 0.823) {
    head++
    assert.deepEqual(active, ['Head'])
  }
  if (panel.getScalar(i) === 1) {
    hem++
    assert.ok(active.every((b) => /^(Hips|LeftUpLeg|RightUpLeg)$/.test(b)))
  }
  if (y < 0.46 && Math.abs(x) > 0.005 && active.some((b) => b.startsWith(x > 0 ? 'Right' : 'Left')))
    crosses++
}
for (let i = 0; i < indices.length; i += 3) {
  const [a, b, c] = [0, 1, 2].map((k) => pos.getElement(indices[i + k], []))
  const [x, y, z] = b.map((v, k) => v - a[k]),
    [u, v, w] = c.map((p, k) => p - a[k])
  if (Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) < 1e-12) degenerates++
}
console.log({
  vertices: used.size,
  triangles: indices.length / 3,
  bones: bones.length,
  map: mesh.getMaterial().getBaseColorTexture().getSize(),
  head,
  hem,
  degenerates,
  normalError,
  sumError,
  bad,
  crosses,
})
assert.ok(
  head > 100 &&
    hem > 100 &&
    bad === 0 &&
    crosses === 0 &&
    sumError < 1e-4 &&
    normalError < 1e-4 &&
    degenerates === 0,
)

// Only the three fringe charts may soften over the face, including the four
// neighbouring texels touched by bilinear filtering along each chart's seams.
const { chartRoots, bangs } = await import('../../src/kurome/fringe.js')
const { default: sharp } = await import('sharp')
const map = mesh.getMaterial().getBaseColorTexture()
assert.equal(mesh.getMaterial().getAlphaMode(), 'MASK')
const { data: alpha, info } = await sharp(map.getImage())
  .extractChannel('alpha')
  .raw()
  .toBuffer({ resolveWithObject: true })
const roots = chartRoots({
  attributes: { position: { count: pos.getCount() } },
  index: { array: indices },
})
const uv = mesh.getAttribute('TEXCOORD_0').getArray()
let fringeTriangles = 0,
  transparent = 0,
  soft = 0
for (let i = 0; i < indices.length; i += 3) {
  const a = indices[i] * 2,
    b = indices[i + 1] * 2,
    c = indices[i + 2] * 2
  const fringe = bangs.includes(roots[indices[i]])
  if (fringe) fringeTriangles++
  for (let j = 0; j <= 5; j++)
    for (let k = 0; k <= 5 - j; k++) {
      const coord = (axis, size) =>
        Math.floor(((j * uv[a + axis] + k * uv[b + axis] + (5 - j - k) * uv[c + axis]) * size) / 5 - 0.5)
      const x = coord(0, info.width),
        y = coord(1, info.height)
      for (let u = x; u <= x + 1; u++)
        for (let v = y; v <= y + 1; v++) {
          const opacity =
            alpha[((u + info.width) % info.width) + info.width * ((v + info.height) % info.height)]
          if (!fringe) assert.equal(opacity, 255, `Unexpected coverage at triangle ${i / 3}`)
          else if (opacity === 0) transparent++
          else if (opacity < 255) soft++
        }
    }
}
assert.equal(fringeTriangles, 508)
assert(transparent > 0 && soft > 0)
console.log({ fringeTriangles, transparent, soft })
