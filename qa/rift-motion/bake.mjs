// Run after capture.mjs --bones. Bake the arena origin and the dancer's
// rotation into Hips. This keeps the rest of the Meshy skeleton unchanged.
import { NodeIO } from '@gltf-transform/core'
import { Vector3, Quaternion } from 'three'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const io = new NodeIO()
for (const name of ['Ilyra', 'Mirelle', 'Sayo']) {
  const dir = 'work/record/rift-motion/after/' + name
  const { clip, names, fps } = JSON.parse(readFileSync(dir + '/pose.json'))
  const asset = await io.read('public/assets/' + name.toLowerCase() + '.glb')
  const root = asset.getRoot()
  const bones = root.listSkins()[0].listJoints()
  assert.deepEqual(
    bones.map((n) => n.getName().replaceAll(':', '')),
    names,
  )
  bones.forEach((n, i) => n.setName(names[i]))
  assert.equal(names[0], 'Hips')
  assert.deepEqual(
    bones[0].getParentNode().getWorldMatrix(),
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  )
  const anim = asset.createAnimation(name + ' - approach')
  const acc = (type, arr) =>
    asset.createAccessor().setType(type).setArray(Float32Array.from(arr)).setBuffer(root.listBuffers()[0])
  const t = acc(
    'SCALAR',
    clip.map((_, i) => i / fps),
  )
  function channel(n, type, path, values) {
    const sampler = asset
      .createAnimationSampler()
      .setInput(t)
      .setOutput(acc(type, values))
      .setInterpolation('LINEAR')
    anim
      .addSampler(sampler)
      .addChannel(asset.createAnimationChannel().setTargetNode(n).setTargetPath(path).setSampler(sampler))
  }
  for (let j = 0; j < names.length; j++) {
    const q = new Quaternion(),
      last = new Quaternion()
    const rotation = [],
      position = []
    for (const frame of clip) {
      const data = frame[j + 1]
      q.fromArray(data, 3)
      if (j === 0) {
        const orient = new Quaternion().fromArray(frame[0], 3)
        q.premultiply(orient)
        position.push(
          ...new Vector3()
            .fromArray(data)
            .applyQuaternion(orient)
            .add(new Vector3().fromArray(frame[0]))
            .toArray(),
        )
      }
      if (q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
      rotation.push(...q.toArray())
      last.copy(q)
    }
    channel(bones[j], 'VEC4', 'rotation', rotation)
    if (!j) channel(bones[j], 'VEC3', 'translation', position)
  }
  await io.write(dir + '/preview.glb', asset)
  console.log(name, clip.length, 'frames', names.length, 'joints')
}
