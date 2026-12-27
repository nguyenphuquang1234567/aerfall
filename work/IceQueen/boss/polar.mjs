// Animation-only companion to the fitted game model. Reuse the actual skin
// for ground contacts and the original world-space hair and skirt solver.
import { Document, NodeIO } from '@gltf-transform/core'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import fs from 'node:fs'
import { rollSleeves } from './wrists.mjs'
import { pose } from './phrase.mjs'
import * as poses from './polarPose.mjs'
import { drape } from './drape.mjs'
import { addClip, polishPose } from './bake.mjs'
import { hardIce, mirrorSteps, mirrorYaw, mirrorX, mirrorZ } from '../../../src/ice/polar.js'
import { queenScale } from '../../../src/ice/ascent.js'

globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 4096, height: 4096 })
const { scene, animations } = await new GLTFLoader().parseAsync(
  Uint8Array.from(fs.readFileSync('public/assets/icequeen.glb')).buffer,
  '',
)
const doc = new Document(),
  rig = doc.createScene()
doc.createBuffer()
scene.scale.setScalar(queenScale)
const body = scene.getObjectByName('Body'),
  bones = body.skeleton.bones
const b = Object.fromEntries(bones.map((o) => [o.name.replace('mixamorig', ''), o]))
for (const bone of bones) rig.addChild(doc.createNode(bone.name))
const idle = animations[0]
const tracks = idle.tracks.map((tr) => {
  const [node, p] = tr.name.split('.')
  return [scene.getObjectByName(node)[p], tr.createInterpolant()]
})
const shoes = []
const skin = body.geometry.attributes.skinIndex
for (let i = 0; i < skin.count; i++) if (/(Foot|ToeBase)$/.test(bones[skin.getX(i)].name)) shoes.push(i)
const fps = 60,
  polish = polishPose.bind(null, bones)
const v = new T.Vector3()
for (const [id, move] of Object.entries(hardIce)) {
  const { side: traverse, front: advance, height: elevation } = move
  const frames = []
  scene.position.set(0, 0, 0)
  for (let i = 0; i <= move.length * fps; i++) {
    const t = i / fps
    for (const [prop, curve] of tracks) prop.fromArray(curve.evaluate((t + 0.12) % idle.duration))
    pose(b, t, poses[id])
    frames.push(bones.map((o) => ({ q: o.quaternion.clone(), p: o.position.clone() })))
  }
  polish(frames, 2.13, (o) => o !== b.Root)
  // Reverse the wrists, forearms and knees over several samples instead of
  // snapping an elbow through its arc. Symmetric forward/back projections
  // keep the centre of a reversal on the intended impact frame.
  const limbs = (o) => /(Arm|Hand|Leg|Foot)$/.test(o.name)
  const maxTurn = T.MathUtils.degToRad(5.73)
  for (const [j, bone] of bones.entries()) {
    if (!limbs(bone)) continue
    const rotations = frames.map((row) => row[j].q)
    const next = new T.Quaternion()
    for (let pass = 0; pass < 128; pass++) {
      let excess = 0
      for (let i = 1; i < rotations.length; i++) {
        const u = rotations[i - 1],
          v = rotations[i]
        const angle = u.angleTo(v)
        if (angle <= maxTurn) continue
        excess = Math.max(excess, angle - maxTurn)
        const blend = 0.5 * (1 - maxTurn / angle)
        next.copy(u).slerp(v, blend)
        v.slerp(u, blend)
        u.copy(next)
      }
      if (excess < 1e-5) break
      rotations.reverse()
    }
  }
  polish(frames, 1.45, limbs, 0, true)
  // Hold the supporting toe on the ice during stationary weight shifts.
  // For travelling steps only correct the vertical distance of the sole.
  const pivot = bones.indexOf(b.Root),
    hip = bones.indexOf(b.Hips)
  const toe = new T.Vector3()
  for (const [i, row] of frames.entries()) {
    const t = i / fps
    const height = elevation(t)
    if (height > 0.43) continue
    for (const [j, bone] of bones.entries()) {
      bone.position.copy(row[j].p)
      bone.quaternion.copy(row[j].q)
    }
    scene.position.set(traverse(t), 0, advance(t))
    scene.updateMatrixWorld(true)
    let low = Infinity
    for (const j of shoes)
      low = Math.min(low, body.getVertexPosition(j, v).applyMatrix4(body.matrixWorld).y)
    const sole = b.LeftToeBase.getWorldPosition(v)
    if (!i) toe.copy(sole)
    const plant = 1 - T.MathUtils.smoothstep(t, 1.65, 2.05)
    const correction = toe.clone().sub(sole).multiplyScalar(plant)
    correction.y = (height - low) * (1 - T.MathUtils.smoothstep(height, 0.17, 0.43))
    row[hip].p.add(correction.applyQuaternion(row[pivot].q.clone().invert()).divideScalar(queenScale))
  }
  // Anchor the leading knuckles or boot to the tilted pane during
  // compression. Move the pelvis in the root frame, never stretch a limb.
  if (id === 'palace')
    for (const m of mirrorSteps) {
      const pt = new T.Vector3(m.side * mirrorX, m.height, mirrorZ)
      const normal = new T.Vector3(-m.side * Math.sin(mirrorYaw), 0, Math.cos(mirrorYaw))
      pt.addScaledVector(normal, m.joint.endsWith('ToeBase') ? 0.09 : 0.068)
      for (const [i, row] of frames.entries()) {
        const t = i / fps,
          d = t - m.at
        if (Math.abs(d) > 0.26) continue
        for (const [j, bone] of bones.entries()) {
          bone.position.copy(row[j].p)
          bone.quaternion.copy(row[j].q)
        }
        scene.position.set(traverse(t), 0, advance(t))
        scene.updateMatrixWorld(true)
        const tip = b[m.joint].getWorldPosition(v)
        const delta = pt.clone().sub(tip)
        if (Math.abs(d) < 0.0084) console.log(m.joint, i, tip.toArray(), delta.length())
        const w = 1 - T.MathUtils.smoothstep(Math.abs(d), 0.027, 0.231)
        row[hip].p.add(
          delta.applyQuaternion(row[pivot].q.clone().invert()).multiplyScalar(w / queenScale),
        )
      }
    }
  const gust = (t) =>
    Math.max(...move.beats.map((at, i) => move.forces[i] * Math.exp(-(((at - t) * 5) ** 2))))
  drape({ b, bones, frames, scene, fps, traverse, advance, elevation, polish, gust })
  rollSleeves(bones, frames)
  const clip = addClip(doc, id, frames, bones, fps)
  console.log(id, frames.length, clip.listChannels().length)
}
await new NodeIO().write('public/assets/ice-polar.glb', doc)
