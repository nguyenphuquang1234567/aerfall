// Fit the actual Meshy T2.5 mesh to Liora's authored sockets. This is a
// repeatable local bake; neither this nor the animation build calls Meshy.
import { NodeIO } from '@gltf-transform/core'
import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const io = new NodeIO()
const doc = await io.read(fileURLToPath(new URL('Aster-T2.5-N1.glb', import.meta.url)))
const root = doc.getRoot()
const [node] = root.listNodes()
const [mesh] = root.listMeshes()
const [p] = mesh.listPrimitives()
const positions = p.getAttribute('POSITION').getArray()
const normals = p.getAttribute('NORMAL').getArray()
const uv = p.getAttribute('TEXCOORD_0').getArray()
const triangles = p.getIndices().getArray()
assert.equal(triangles.length, 16118 * 3, 'Expected the original Aster T2.5 task')

// A seam splits UVs but not a rigid part. Walk the welded connectivity
// without welding the render vertices or blending two different islands.
await simplify.ready
const parents = simplify.generatePositionRemap(positions, 3)
function component(i) {
  while (parents[i] !== i) {
    parents[i] = parents[parents[i]]
    i = parents[i]
  }
  return i
}
for (let i = 0; i < triangles.length; i += 3) {
  const id = component(triangles[i])
  parents[component(triangles[i + 1])] = id
  parents[component(triangles[i + 2])] = id
}
const islands = new Map()
for (let i = 0; i < parents.length; i++) {
  const id = component(i)
  if (!islands.has(id)) islands.set(id, { x: 0, top: -1, bottom: 1 })
  const box = islands.get(id)
  const x = positions[3 * i],
    y = positions[3 * i + 1]
  if (Math.abs(x) > Math.abs(box.x)) box.x = x
  box.top = Math.max(box.top, y)
  box.bottom = Math.min(box.bottom, y)
}
assert.equal(islands.size, 16)
// One gold scroll and the lowest left wing are fused in the source.
// Mirror the separate right scroll and two outer vanes with their N1 UVs
// to recover the chipped middle tip and keep both gold scrolls stationary.
for (const box of islands.values()) {
  const { x, top, bottom } = box
  const spread = Math.abs(x)
  const wing = spread > 0.11 && top > -0.22
  box.pair = (wing && top < -0.1) || (spread > 0.1 && top < -0.24)
  box.part = wing
    ? top > -0.1
      ? 3
      : top > -0.16
        ? 2
        : 1
    : top > 0.4
      ? 4
      : bottom < -0.27 && top > -0.16
        ? 5
        : top < -0.27 && bottom > -0.42
          ? 6
          : 0
}

const points = [],
  attr = [],
  parts = [],
  indices = [],
  used = new Map()
function vertex(i, mirror, part) {
  const key = mirror ? -1 - i : i
  if (used.has(key)) return used.get(key)
  const id = parts.length
  used.set(key, id)
  const sign = mirror ? -1 : 1
  let x = positions[i * 3],
    y = positions[i * 3 + 1],
    z = positions[i * 3 + 2]
  // Pommel, grip centre, jewel, point. Preserve the socket-to-tip distance
  // used by both the skinned hand and each portal's reflection.
  const height =
    y > -0.253
      ? 0.151 + (1.195 * (y + 0.253)) / (0.474854 + 0.253)
      : y > -0.347
        ? (0.151 * (y + 0.347)) / 0.094
        : (0.203 * (y + 0.347)) / (0.475342 - 0.347)
  if (part === 4) {
    // Centre the slightly off-axis point. The mesh has long straight
    // edges, so fit the shoulders gradually and avoid a kink at the tip.
    x += 0.00197 * Math.min(1, Math.max(0, (height - 0.34) / 0.046))
    x *=
      1 -
      0.062 * Math.exp(-(((height - 0.321) / 0.037) ** 2)) +
      0.061 * Math.exp(-(((height - 0.375) / 0.042) ** 2))
    z *= 1.46
  }
  if (part === 6 && height > -0.085 && height < 0.083) {
    const scale = 0.0093 / Math.max(0.0001, Math.hypot(x, z))
    x *= scale
    z *= scale
  }
  points.push(sign * 1.68 * x, height, z * 1.68)
  parts.push(part)
  attr.push(sign * normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2], uv[2 * i], uv[2 * i + 1])
  return id
}
for (let i = 0; i < triangles.length; i += 3) {
  const { x, pair, part } = islands.get(component(triangles[i]))
  if (pair && x < 0) continue
  for (const j of [0, 1, 2]) indices.push(vertex(triangles[i + j], false, part))
  if (pair) for (const j of [0, 2, 1]) indices.push(vertex(triangles[i + j], true, part))
}

// Spend the original triangle budget on the silhouette and the jewel.
// Aster is drawn up to six times in the same reflection pass.
const fixed = Uint8Array.from(parts, (k, i) => Number(k === 4 || (k === 5 && points[i * 3 + 1] < 0.21)))
const [lod, error] = simplify.simplifyWithAttributes(
  Uint32Array.from(indices),
  Float32Array.from(points),
  3,
  Float32Array.from(attr),
  5,
  [0.001, 0.001, 0.001, 0.003, 0.003],
  fixed,
  7776 * 3,
  0.004,
)
const [remap, count] = simplify.compactMesh(lod)
console.log('Aster', lod.length / 3, 'triangles', count, 'vertices, error', error)
assert.ok(lod.length / 3 <= 7800)
function pack(source, stride, offset, size) {
  const data = new Float32Array(count * size)
  for (let i = 0; i < remap.length; i++) {
    if (remap[i] >= count) continue
    for (let j = 0; j < size; j++) data[remap[i] * size + j] = source[i * stride + offset + j]
  }
  return data
}
p.getIndices().setArray(new Uint16Array(lod))
p.getAttribute('POSITION').setArray(pack(points, 3, 0, 3))
p.getAttribute('NORMAL').setArray(pack(attr, 5, 0, 3))
p.getAttribute('TEXCOORD_0').setArray(pack(attr, 5, 3, 2))
const part = doc.createAccessor('Aster rigid parts', root.listBuffers()[0]).setType('SCALAR')
p.setAttribute('_PART', part.setArray(pack(parts, 1, 0, 1)))
const mat = p.getMaterial().setName('Aster • N1').setMetallicFactor(0.67).setRoughnessFactor(0.26)
const color = mat.getBaseColorTexture()
assert.deepEqual(color.getSize(), [2048, 2048])
const jpeg = await sharp(color.getImage()).jpeg({ quality: 96, chromaSubsampling: '4:4:4' }).toBuffer()
color.setName('Meshy N1').setImage(jpeg).setMimeType('image/jpeg')
mesh.setName('Aster').setExtras({})
node.setName('Aster')
node.setExtras({
  task: '01a2ca92-f2a8-7621-914e-52e987466682',
  geometry: 'meshy-t2.5',
  texture: 'meshy-n1',
})
await io.write(fileURLToPath(new URL('../../../public/assets/zephyr.glb', import.meta.url)), doc)
