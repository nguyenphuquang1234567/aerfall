// Bake the cast in its own reference frame. Run after pack.mjs or
// separately to replace only the second animation of the game model.
import { NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { rollSleeves } from './wrists.mjs'
import { pose } from './phrase.mjs'
import { drape } from './drape.mjs'
import {
  traverse,
  advance,
  elevation,
  recovery,
  stepTimes,
  queenScale,
  rimeClip as clipName,
} from '../../../src/ice/ascent.js'
const target = 'public/assets/icequeen.glb'
const io = new NodeIO().registerExtensions([KHRMaterialsUnlit])
const doc = await io.read(target)
const root = doc.getRoot(),
  old = root.listAnimations().find((a) => a.getName() === clipName)
if (old) {
  const accessors = new Set()
  for (const ch of old.listChannels()) ch.dispose()
  for (const sampler of old.listSamplers()) {
    accessors.add(sampler.getInput())
    accessors.add(sampler.getOutput())
    sampler.dispose()
  }
  old.dispose()
  for (const a of accessors) a.dispose()
}
// The bake samples only skeletons and vertex weights. Leave the embedded
// PNGs in the original glTF document untouched.
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 4096, height: 4096 })
const { scene, animations } = await new GLTFLoader().parseAsync(
  Uint8Array.from(fs.readFileSync(target)).buffer,
  '',
)
const model = scene.getObjectByName('Body')
scene.scale.setScalar(queenScale)
const bones = model.skeleton.bones
const b = Object.fromEntries(bones.map((o) => [o.name.replace('mixamorig', ''), o]))
const idle = animations[0]
const tracks = idle.tracks.map((track) => {
  const [id, prop] = track.name.split('.')
  return [scene.getObjectByName(id)[prop], track.createInterpolant()]
})
const fps = 60,
  N = 1 + Math.round(fps * recovery)
const weight = (a, b, t) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
const world = new T.Vector3()
// Locate both soles from the fitted mesh. Keep the support foot planted
// through the compression even as the pelvis takes the rest of the turn.
const shoes = [[], []]
const skin = model.geometry.attributes
for (let j = 0; j < skin.position.count; j++) {
  const name = bones[skin.skinIndex.getX(j)].name
  if (/(Foot|ToeBase)$/.test(name)) shoes[+name.includes('Right')].push(j)
}
function ground(t) {
  const a = Math.max(1 - weight(0.47, 0.64, t), weight(14.51, 14.69, t))
  const gap = Math.min(...stepTimes.map((time) => Math.abs(t - time)))
  const lock = Math.max(a, 1 - weight(0.04, 0.24, gap))
  if (!lock) return
  const min = shoes.map((points) => {
    let lowest = Infinity
    for (const i of points) {
      model.getVertexPosition(i, world).applyMatrix4(model.matrixWorld)
      if (world.y < lowest) lowest = world.y
    }
    return lowest
  })
  const sole = Math.min(...min)
  const ledge = gap < 0.45 ? -0.025 : 0
  return (elevation(t) + ledge - sole) * lock
}
function take() {
  const frames = []
  for (let i = 0; i < N; i++) {
    const t = i / fps
    for (const [prop, curve] of tracks) prop.fromArray(curve.evaluate((t + 0.12) % idle.duration))
    pose(b, t)
    frames.push(bones.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone() })))
  }
  return frames
}
// A short symmetric filter rounds the joins on the fastest joints without
// introducing a phase shift at a foot plant or a strike.
function polish(frames, width, mask = () => true, lag = 0, rotationOnly = false) {
  const radius = Math.ceil(3 * width + lag)
  const weights = Array.from({ length: radius * 2 + 1 }, (_, i) =>
    Math.exp(-0.5 * ((i - radius + lag) / width) ** 2),
  )
  const sum = weights.reduce((a, b) => a + b, 0)
  for (const [j, b] of bones.entries()) {
    if (!mask(b)) continue
    const data = frames.map((row) => row[j])
    for (let i = 0; i < N; i++) {
      const p = new T.Vector3(),
        q = new T.Quaternion(0, 0, 0, 0)
      for (let k = -radius; k <= radius; k++) {
        const a = data[Math.min(N - 1, Math.max(0, i + k))],
          w = weights[k + radius] / sum
        p.addScaledVector(a.p, w)
        const r = a.q.dot(data[i].q) < 0 ? -w : w
        q.set(q.x + a.q.x * r, q.y + a.q.y * r, q.z + a.q.z * r, q.w + a.q.w * r)
      }
      frames[i][j] = { q: q.normalize(), p: rotationOnly ? data[i].p : p }
    }
  }
}
const frames = take()
polish(frames, 3.17, (o) => o.name !== 'Root')
// Keep the ball of the shoe in contact as the rest of the body
// rotates past it. Pin in arena coordinates, then convert the correction
// back into the pelvis parent frame. Ease out before the next step.
function plant() {
  const ankle = [],
    hip = bones.indexOf(b.Hips),
    heights = []
  for (const [i, row] of frames.entries()) {
    const t = i / fps
    for (const [j, bone] of bones.entries()) {
      bone.position.copy(row[j].p)
      bone.quaternion.copy(row[j].q)
    }
    scene.position.set(traverse(t), 0, advance(t))
    scene.updateMatrixWorld(true)
    const support = t >= 6 && t < 9.4 ? b.RightToeBase : b.LeftToeBase
    ankle.push(support.getWorldPosition(new T.Vector3()))
    heights.push(ground(t) || 0)
  }
  const idle = ankle[0]
  const root = bones.indexOf(b.Root)
  for (const [i, row] of frames.entries()) {
    const t = i / fps
    let fade = Math.max(1 - weight(0.46, 0.69, t), weight(14.48, 14.71, t)),
      anchor = idle
    for (const time of stepTimes) {
      const gap = Math.abs(t - time)
      if (gap > 0.42) continue
      fade = Math.exp(-0.5 * (gap / 0.084) ** 2)
      const sample = time * fps,
        index = Math.floor(sample)
      anchor = ankle[index].clone().lerp(ankle[index + 1], sample - index)
    }
    const correction = anchor.clone().sub(ankle[i]).multiplyScalar(fade)
    correction.y = heights[i]
    row[hip].p.add(correction.applyQuaternion(row[root].q.clone().invert()).divideScalar(queenScale))
  }
}
plant()
drape({ b, bones, frames, scene, fps, traverse, advance, elevation, polish })
rollSleeves(bones, frames)
const animation = doc.createAnimation(clipName)
const nodes = new Map(root.listNodes().map((o) => [T.PropertyBinding.sanitizeNodeName(o.getName()), o]))
const buffer = root.listBuffers()[0]
const times = doc
  .createAccessor()
  .setType('SCALAR')
  .setBuffer(buffer)
  .setArray(Float32Array.from({ length: N }, (_, j) => j / fps))
for (const [j, bone] of bones.entries()) {
  const node = nodes.get(bone.name)
  assert.ok(node, bone.name)
  for (const [name, path, size] of [
    ['q', 'rotation', 4],
    ['p', 'translation', 3],
  ]) {
    const out = new Float32Array(N * size)
    for (let i = 0; i < N; i++) {
      const a = frames[i][j][name]
      if (i && name === 'q' && a.dot(frames[i - 1][j].q) < 0) a.set(-a.x, -a.y, -a.z, -a.w)
      a.toArray(out, i * size)
    }
    assert.ok(out.every(Number.isFinite), bone.name)
    if (name === 'p' && !out.some((x, i) => Math.abs(x - out[i % size]) > 1e-5)) continue
    const values = doc
      .createAccessor()
      .setBuffer(buffer)
      .setType('VEC' + size)
      .setArray(out)
    const sampler = doc
      .createAnimationSampler()
      .setInput(times)
      .setOutput(values)
      .setInterpolation('LINEAR')
    animation.addSampler(sampler)
    animation.addChannel(
      doc.createAnimationChannel().setSampler(sampler).setTargetNode(node).setTargetPath(path),
    )
  }
}
console.log(clipName, N, 'frames', animation.listChannels().length, 'tracks')
const file = await io.writeBinary(doc)
fs.writeFileSync(target, file)
