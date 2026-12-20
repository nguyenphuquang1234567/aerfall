// Build a single skinned mesh per distant avatar. The near mesh, facial
// targets and joint assignments in the prepared GLBs remain unchanged.
import fs from 'node:fs'
import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import { citizenModels } from '../../src/vesperport/roster.js'
await simplify.ready
const sizes = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }
const formats = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }
for (const [name] of citizenModels) {
  const path = new URL('../../public/assets/' + name, import.meta.url)
  const source = fs.readFileSync(path)
  const end = 20 + source.readUInt32LE(12)
  const gltf = JSON.parse(source.subarray(20, end))
  if (gltf.extras.distant) continue
  const chunks = [source.subarray(end + 8)]
  let size = chunks[0].length
  function read(i) {
    const a = gltf.accessors[i]
    return new formats[a.componentType](
      source.buffer,
      source.byteOffset + end + 8 + gltf.bufferViews[a.bufferView].byteOffset,
      a.count * sizes[a.type],
    )
  }
  function append(data, type, componentType, target, bounds = false) {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    const bufferView =
      gltf.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: bytes.length, target }) - 1
    chunks.push(bytes)
    const pad = -bytes.length & 3
    if (pad) chunks.push(Buffer.alloc(pad))
    size += bytes.length + pad
    const accessor = { bufferView, componentType, count: data.length / sizes[type], type }
    if (bounds) {
      accessor.min = [Infinity, Infinity, Infinity]
      accessor.max = [-Infinity, -Infinity, -Infinity]
      data.forEach((v, i) => {
        accessor.min[i % 3] = Math.min(v, accessor.min[i % 3])
        accessor.max[i % 3] = Math.max(v, accessor.max[i % 3])
      })
    }
    return gltf.accessors.push(accessor) - 1
  }
  const vertices = { POSITION: [], NORMAL: [], TEXCOORD_0: [], JOINTS_0: [], WEIGHTS_0: [] }
  const combined = []
  let total = 0
  for (const mesh of gltf.meshes)
    for (const prim of mesh.primitives) {
      const a = prim.attributes
      const indices = new Uint32Array(read(prim.indices))
      total += indices.length
      const target = Math.max(90, Math.floor((indices.length * 0.18) / 3) * 3)
      const [result] = simplify.simplifyWithAttributes(
        indices,
        read(a.POSITION),
        3,
        read(a.TEXCOORD_0),
        2,
        [0.13, 0.13],
        null,
        target,
        0.02,
        ['Permissive', 'Regularize'],
      )
      const [remap, count] = simplify.compactMesh(result)
      const base = vertices.POSITION.length / 3
      for (const index of result) combined.push(index + base)
      for (const key of Object.keys(vertices)) {
        const data = read(a[key])
        const dim = sizes[gltf.accessors[a[key]].type]
        const dst = vertices[key]
        const start = dst.length
        dst.length += count * dim
        for (let i = 0; i < remap.length; i++)
          if (remap[i] !== 0xffffffff)
            for (let k = 0; k < dim; k++) dst[start + remap[i] * dim + k] = data[i * dim + k]
      }
    }
  const attributes = {}
  for (const [key, values] of Object.entries(vertices)) {
    if (values.includes(undefined) || values.some((v) => !Number.isFinite(v)))
      throw Error('Invalid ' + key)
    const a = gltf.accessors[gltf.meshes[0].primitives[0].attributes[key]]
    attributes[key] = append(
      new formats[a.componentType](values),
      a.type,
      a.componentType,
      34962,
      key === 'POSITION',
    )
  }
  if (vertices.POSITION.length / 3 >= 65536) throw Error('Too many vertices')
  const indices = append(new Uint16Array(combined), 'SCALAR', 5123, 34963)
  const mesh =
    gltf.meshes.push({ name: 'Distant citizen', primitives: [{ attributes, indices, material: 0 }] }) - 1
  const node = gltf.nodes.push({ name: 'StreetDistance', mesh, skin: 0, extras: { distant: true } }) - 1
  gltf.scenes[0].nodes.push(node)
  gltf.extras.distant = { triangles: combined.length / 3 }
  gltf.buffers[0].byteLength = size
  const json = Buffer.from(JSON.stringify(gltf))
  const padding = Buffer.alloc(-json.length & 3, 32)
  const head = Buffer.from(source.subarray(0, 20))
  head.writeUInt32LE(28 + json.length + padding.length + size, 8)
  head.writeUInt32LE(json.length + padding.length, 12)
  const bin = Buffer.from(source.subarray(end, end + 8))
  bin.writeUInt32LE(size)
  fs.writeFileSync(path, Buffer.concat([head, json, padding, bin, ...chunks]))
  console.log(name, total / 3, '->', combined.length / 3)
}
