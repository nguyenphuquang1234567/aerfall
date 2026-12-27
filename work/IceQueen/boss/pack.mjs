// First run Blender on physics/Ice Queen - Gentle.blend with -P work/IceQueen/boss/face.py.
import { NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { wrists } from './wrists.mjs'
import { knees } from './knees.mjs'
import { tailoring } from './tailoring.mjs'
import { hipFolds } from './hipFolds.mjs'
import { nape } from './nape.mjs'

const io = new NodeIO().registerExtensions([KHRMaterialsUnlit])
const doc = await io.read('work/IceQueen/physics/IceQueen-Gentle.glb')
const root = doc.getRoot()
for (const map of root.listTextures()) {
  const { width, height, format } = await sharp(map.getImage()).metadata()
  assert.deepEqual([width, height, format], [4096, 4096, 'png'])
  console.log(map.getName(), width, height, format)
}

// Blender's glTF exporter splits vertices at UV seams. Copy the same delta
// to all split vertices, rejecting an ambiguous or changed basis.
const dir = 'work/record/ice-face/'
const names = JSON.parse(readFileSync(dir + 'keys.json'))
const file = readFileSync(dir + 'face.f32')
const offsets = new Float32Array(file.buffer, file.byteOffset, file.length / 4)
const stride = offsets.length / (names.length + 1)
const posKey = (p, i) => p[i] + ',' + p[i + 1] + ',' + p[i + 2]
const indices = new Map()
for (let i = 0; i < stride; i += 3) indices.set(posKey(offsets, i), i)
assert.equal(indices.size, stride / 3)
const mesh = root.listMeshes().find((m) => m.getName() === 'Head')
const [primitive] = mesh.listPrimitives()
const position = primitive.getAttribute('POSITION').getArray()
const lookup = []
for (let i = 0; i < position.length; i += 3) {
  const j = indices.get(posKey(position, i))
  assert.notEqual(j, undefined, 'Head does not match Gentle basis at ' + i / 3)
  lookup.push(j)
}
assert.equal(new Set(lookup).size, indices.size)
names.forEach((name, k) => {
  const delta = new Float32Array(position.length)
  lookup.forEach((j, i) => {
    const start = stride * (k + 1) + j
    delta.set(offsets.subarray(start, start + 3), 3 * i)
  })
  const accessor = doc
    .createAccessor(name)
    .setType('VEC3')
    .setBuffer(root.listBuffers()[0])
    .setArray(delta)
    .setSparse(true)
  primitive.addTarget(doc.createPrimitiveTarget(name).setAttribute('POSITION', accessor))
})
mesh.setWeights(names.map(() => 0)).setExtras({ ...mesh.getExtras(), targetNames: names })
// Neutral Workbench-style contact shading, stored separately from the paint.
for (const m of root.listMeshes()) {
  const src = readFileSync(dir + m.getName() + '.bin')
  const a = new Float32Array(src.buffer, src.byteOffset, src.length / 4)
  const table = new Map()
  for (let i = 0; i < a.length; i += 4) table.set([a[i], a[i + 2], -a[i + 1]].join(','), a[i + 3])
  const [p] = m.listPrimitives()
  const v = p.getAttribute('POSITION').getArray()
  const colors = new Uint8Array(v.length)
  for (let i = 0; i < v.length; i += 3) {
    const occ = table.get(posKey(v, i))
    assert.notEqual(occ, undefined)
    const shade = Math.min(0.25, occ * 0.41)
    colors.fill(Math.round(255 * (1 - shade)), i, i + 3)
  }
  p.setAttribute(
    'COLOR_0',
    doc
      .createAccessor()
      .setType('VEC3')
      .setBuffer(root.listBuffers()[0])
      .setArray(colors)
      .setNormalized(true),
  )
}
const pattern = tailoring(doc)
knees(doc)
hipFolds(doc, pattern)
wrists(doc)
nape(doc)
const out = 'public/assets/icequeen.glb'
await io.write(out, doc)
const packed = (await io.read(out)).getRoot()
const head = packed.listMeshes().find((m) => m.getName() === 'Head')
assert.deepEqual(
  head
    .listPrimitives()[0]
    .listTargets()
    .map((t) => t.getName()),
  names,
)
assert.equal(packed.listAnimations()[0].listChannels().length, 516)
for (const m of packed.listMeshes()) {
  const [orig] = root
    .listMeshes()
    .find((src) => src.getName() === m.getName())
    .listPrimitives()
  const [next] = m.listPrimitives()
  for (const attr of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']) {
    assert.deepEqual(next.getAttribute(attr).getArray(), orig.getAttribute(attr).getArray())
  }
  assert.deepEqual(next.getIndices().getArray(), orig.getIndices().getArray())
}
packed
  .listTextures()
  .forEach((map, i) => assert.ok(Buffer.from(map.getImage()).equals(root.listTextures()[i].getImage())))
console.log(
  lookup.length,
  'head vertices,',
  names.length,
  'expressions,',
  packed.listAnimations()[0].listChannels().length,
  'animation channels',
)

// Ship the cast and the Gentle idle in the same fitted model.
await import('./rime.mjs')
