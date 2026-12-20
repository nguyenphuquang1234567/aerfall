// Bake the actual browser poses, including IK, finger curls, and secondary motion.
// Keep web delivery lean: this standalone export never enters the asset loader.
import { NodeIO } from '@gltf-transform/core'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { readFileSync, mkdirSync } from 'node:fs'
import { spells } from '../src/veil/duel.js'
import assert from 'node:assert/strict'
const io = new NodeIO(),
  doc = await io.read('work/meshy/veyra/editable/Veyra-Fitted.glb')
const root = doc.getRoot(),
  joints = root.listSkins()[0].listJoints()
const buffer = root.listBuffers()[0],
  invBind = root.listSkins()[0].getInverseBindMatrices().getArray()
const bind = joints.map((b, i) => new Matrix4().fromArray(invBind, i * 16).invert())
const parents = joints.map((b) => joints.indexOf(b.getParentNode()))
const data = JSON.parse(readFileSync('work/record/veyra/motion.json', 'utf8'))
const tracks = new Map()
for (const [id, n, encoded] of data.frames) {
  const b = Buffer.from(encoded, 'base64')
  const m = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4)
  if (!tracks.has(id)) tracks.set(id, [])
  tracks.get(id).push(m)
}
const titles = {
  idle: 'Idle',
  turn: 'Pivot',
  intro: 'Prologue',
  jump: 'Mirror Step',
  broken: 'Guard Break',
  defeat: 'Dissolve',
}
const write = (path, type, arr) =>
  doc.createAccessor(path).setType(type).setArray(Float32Array.from(arr)).setBuffer(buffer)
const v = new Vector3(),
  q = new Quaternion(),
  prior = new Quaternion()
const temp = new Matrix4()
const file = 'work/meshy/veyra/editable/Veyra-Animated.glb'
for (const [id, poses] of tracks) {
  const anim = doc.createAnimation(spells[id]?.name ?? titles[id])
  const times = write(
    id,
    'SCALAR',
    poses.map((_, j) => j / 60),
  )
  const values = joints.map(() => []),
    pos = []
  const matrices = bind.map(() => new Matrix4())
  for (const m of poses) {
    matrices.forEach((w, i) => w.fromArray(m, i * 16).multiply(bind[i]))
    matrices.forEach((w, i) => {
      const p = parents[i],
        local = p < 0 ? w : temp.copy(matrices[p]).invert().multiply(w)
      const arr = values[i]
      q.setFromRotationMatrix(local).normalize()
      if (arr.length && prior.fromArray(arr, arr.length - 4).dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
      arr.push(q.x, q.y, q.z, q.w)
      v.setFromMatrixPosition(local)
      if (p < 0) pos.push(v.x, v.y, v.z)
      else assert.ok(v.distanceTo(new Vector3().fromArray(joints[i].getTranslation())) < 0.00001)
    })
  }
  function channel(i, path, type, arr) {
    const s = doc
      .createAnimationSampler()
      .setInput(times)
      .setOutput(write(path, type, arr))
      .setInterpolation('LINEAR')
    anim.addSampler(s)
    anim.addChannel(
      doc.createAnimationChannel().setTargetNode(joints[i]).setTargetPath(path).setSampler(s),
    )
  }
  channel(0, 'translation', 'VEC3', pos)
  values.forEach((arr, i) => channel(i, 'rotation', 'VEC4', arr))
}
mkdirSync('work/meshy/veyra/editable', { recursive: true })
await io.write(file, doc)
const saved = (await io.read(file)).getRoot()
assert.equal(saved.listAnimations().length, tracks.size)
assert.equal(saved.listSkins()[0].listJoints().length, 75)
let error = 0
const m = new Matrix4(),
  world = joints.map(() => new Matrix4()),
  one = new Vector3(1, 1, 1)
for (const [k, poses] of [...tracks.values()].entries()) {
  const channels = saved.listAnimations()[k].listChannels()
  const pos = channels[0].getSampler().getOutput().getArray()
  const rot = channels.slice(1).map((c) => c.getSampler().getOutput().getArray())
  for (let j = 0; j < poses.length; j++) {
    for (let i = 0; i < joints.length; i++) {
      const p = parents[i]
      if (p < 0) v.fromArray(pos, j * 3)
      else v.fromArray(joints[i].getTranslation())
      world[i].compose(v, q.fromArray(rot[i], j * 4), one)
      if (p >= 0) world[i].premultiply(world[p])
      m.fromArray(invBind, i * 16).premultiply(world[i])
      for (let n = 0; n < 16; n++) error = Math.max(error, Math.abs(m.elements[n] - poses[j][i * 16 + n]))
    }
  }
}
console.log(file, tracks.size, 'animations, max skin matrix difference', error)
assert.ok(error < 1e-5)
