import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'
import { Matrix4 } from 'three'
import { dedup, join, prune } from '@gltf-transform/functions'
const io = new NodeIO()
function primitive(doc) {
  return doc.getRoot().listMeshes()[0].listPrimitives()[0]
}
function jointNames(doc) {
  return doc
    .getRoot()
    .listSkins()[0]
    .listJoints()
    .map((j) => j.getName())
}

// Measure long edges in the same lower-face volume for each pair. A high
// percentile also catches large cheek polygons beside the denser mouth.
function span(prim, offset = 0) {
  const p = prim.getAttribute('POSITION')
  const ix = prim.getIndices().getArray()
  const spans = []
  const inside = ([x, y, z]) => Math.abs(x) < 0.054 && y > 1.645 && y < 1.719 && z + offset > 0.05
  for (let i = 0; i < ix.length; i += 3) {
    const tri = [0, 1, 2].map((j) => p.getElement(ix[i + j], []))
    for (let j = 0; j < 3; j++) {
      const a = tri[j],
        b = tri[(j + 1) % 3]
      if (inside(a) && inside(b)) spans.push(1000 * Math.hypot(...a.map((x, k) => x - b[k])))
    }
  }
  spans.sort((a, b) => a - b)
  return spans[Math.floor(spans.length * 0.95)]
}

for (const name of ['sayo', 'mirelle']) {
  const model = await io.read('public/assets/' + name + '.glb')
  const dir = name === 'mirelle' ? 'work/meshy/mirelle-manga/' : 'work/meshy/t3/'
  const source = await io.read(dir + name + '.glb')
  await source.transform(dedup(), join(), prune())
  const src = primitive(source),
    out = primitive(model)
  const joints = jointNames(model)
  const root = model.getRoot(),
    skin = root.listSkins()[0],
    bones = skin.listJoints()
  const raw = jointNames(source)
  assert.deepEqual(joints.slice(0, raw.length), raw)
  assert.deepEqual(
    joints.slice(raw.length),
    name === 'sayo'
      ? ['Left', 'Right'].flatMap((side) => [1, 2, 3, 4].map((i) => side + 'HandIndex' + i))
      : ['LeftSleeve', 'RightSleeve'],
  )
  assert.equal(root.listMeshes()[0].getExtras().topologyModel, 'meshy-t3-preview')
  assert.deepEqual(out.getMaterial().getBaseColorTexture().getSize(), [4096, 4096])
  assert.equal(out.getAttribute('TEXCOORD_0').getElementSize(), 2)
  let bindError = 0
  for (const [i, bone] of bones.entries()) {
    const inverse = new Matrix4().fromArray(skin.getInverseBindMatrices().getElement(i, []))
    const check = new Matrix4().fromArray(bone.getWorldMatrix()).multiply(inverse)
    check.elements.forEach((n, k) => {
      bindError = Math.max(bindError, Math.abs(n - (k % 5 === 0 ? 1 : 0)))
    })
  }
  assert.ok(bindError < 1e-5)
  const orig = src.getAttribute('POSITION'),
    pos = out.getAttribute('POSITION')
  const count = pos.getCount(),
    mask = out.getAttribute('_CHEEK')
  const base = await io.read(dir + name + '-base.glb')
  assert.deepEqual(out.getIndices().getArray(), src.getIndices().getArray())
  assert.deepEqual(out.getAttribute('TEXCOORD_0').getArray(), src.getAttribute('TEXCOORD_0').getArray())
  assert.deepEqual(root.listTextures()[0].getImage(), base.getRoot().listTextures()[0].getImage())
  if (name === 'mirelle') {
    // The new T3 source has separate legs. No seam cuts or socket remeshing.
    assert.deepEqual(pos.getArray(), orig.getArray())
    const edges = new Map()
    const ix = out.getIndices().getArray()
    for (let i = 0; i < ix.length; i += 3) {
      const tri = Array.from(ix.slice(i, i + 3), (j) => pos.getElement(j, []))
      if (tri.every((p) => p[1] < 0.85))
        assert.ok(
          tri.every((p) => p[0] * tri[0][0] > 0),
          'Mirelle boots joined',
        )
      for (let j = 0; j < 3; j++) {
        const a = tri[j],
          b = tri[(j + 1) % 3]
        if (Math.max(a[1], b[1]) >= 0.12) continue
        const key = [a.join(','), b.join(',')].sort().join('|')
        edges.set(key, (edges.get(key) ?? 0) + 1)
      }
    }
    assert.ok(edges.size > 500)
    for (const [edge, count] of edges) assert.equal(count, 2, 'Unsealed toe edge ' + edge)
    console.log('Mirelle closed toe edges', edges.size)
  }
  const peak = new Float32Array(joints.length)
  for (const attr of out.listAttributes()) {
    assert.equal(attr.getCount(), count)
    assert.ok(attr.getArray().every(Number.isFinite))
  }
  assert.ok(
    out
      .getIndices()
      .getArray()
      .every((i) => i >= 0 && i < count),
  )
  assert.ok(
    out
      .getAttribute('JOINTS_0')
      .getArray()
      .every((i) => i >= 0 && i < joints.length),
  )
  let rigidHead = 0,
    socket = 0
  let face = 0,
    weightError = 0,
    body = 0
  for (let i = 0; i < count; i++) {
    const v = pos.getElement(i, [])
    const weights = out.getAttribute('WEIGHTS_0').getElement(i, [])
    const ids = out.getAttribute('JOINTS_0').getElement(i, [])
    if (name === 'sayo') {
      const [x, y, z] = orig.getElement(i, [])
      assert.equal(v[0], x)
      assert.equal(v[1], y)
      if (v[2] !== z) {
        const ax = Math.abs(x)
        assert.ok(ax >= 0.012 && ax <= 0.058 && y >= 1.727 && y <= 1.762 && z >= 0.056)
        assert.ok(Math.abs(v[2] - z) < 0.014)
        socket++
      }
      if (Math.abs(x) < 0.12 && y > 1.66 && y < 1.805 && z > 0.013) {
        assert.ok(
          weights.some((w, k) => w === 1 && joints[ids[k]] === 'Head'),
          'Face vertex pulled by another bone at ' + i,
        )
        rigidHead++
      }
    }
    weights.forEach((value, k) => {
      assert.ok(value >= 0 && value <= 1)
      if (name === 'mirelle' && v[1] < 0.85 && value > 0) {
        assert.ok(
          joints[ids[k]].startsWith(v[0] > 0 ? 'Left' : 'Right'),
          'Cross-leg skin influence at ' + i,
        )
      }
      peak[ids[k]] = Math.max(peak[ids[k]], value)
    })
    if (name === 'mirelle' && v[1] > 1.61 && v[1] < 1.79 && Math.abs(v[0]) < 0.12 && v[2] > 0.02) {
      assert.ok(
        weights.some((w, k) => w === 1 && joints[ids[k]] === 'Head'),
        'Face weight ' + i,
      )
      rigidHead++
    }
    const w = mask?.getScalar(i) ?? 0
    assert.ok(w >= 0 && w <= 1)
    if (w > 0.5) face++
    weightError = Math.max(weightError, Math.abs(1 - weights.reduce((x, y) => x + y, 0)))
    if (v[1] < 1.63) {
      assert.equal(w, 0)
      body++
    }
  }
  let fingerCount = 0
  for (const side of ['Left', 'Right'])
    for (const finger of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
      let parent = side + 'Hand'
      for (const n of [1, 2, 3]) {
        const id = side + 'Hand' + finger + n,
          k = joints.indexOf(id)
        assert.ok(peak[k] > 0.1, id + ' must deform the glove')
        assert.equal(bones[k].getParentNode().getName(), parent)
        parent = id
        fingerCount++
      }
    }
  const before = span(src),
    after = span(out)
  console.log(name, {
    joints: joints.length,
    fingerCount,
    body,
    face,
    count,
    bindError,
    weightError,
    before,
    after,
  })
  assert.ok(weightError < 0.0001)
  assert.ok(body > 9000)
  if (name === 'sayo') {
    console.log({ rigidHead, socket })
    assert.ok(face > 2000 && rigidHead > 8000 && socket > 0)
    assert.equal(after, before)
  } else {
    console.log({ rigidHead })
    assert.ok(rigidHead > 4000)
    assert.equal(after, before)
  }
}
