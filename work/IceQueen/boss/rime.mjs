// Bake the cast in its own reference frame. Run after pack.mjs or
// separately to replace only the second animation of the game model.
import { NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import fs from 'node:fs'
import { polishPose, addClip } from './bake.mjs'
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
const polish = polishPose.bind(null, bones)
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
const animation = addClip(doc, clipName, frames, bones, fps)
console.log(clipName, N, 'frames', animation.listChannels().length, 'tracks')
const file = await io.writeBinary(doc)
fs.writeFileSync(target, file)
