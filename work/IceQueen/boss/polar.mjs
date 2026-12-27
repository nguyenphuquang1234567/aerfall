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
import {
  hardIce,
  solsticeSteps,
  palaceSteps,
  mirrorSteps,
  mirrorYaw,
  mirrorX,
  mirrorZ,
} from '../../../src/ice/polar.js'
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
  // Travel is relative to the boss. Fit the pelvis in world space, then
  // rotate its offset back into the parent frame to keep all limbs rigid.
  const pivot = bones.indexOf(b.Root),
    hip = bones.indexOf(b.Hips)
  const landings = id === 'solstice' ? solsticeSteps : palaceSteps
  function position(i) {
    for (const [j, bone] of bones.entries()) {
      bone.position.copy(frames[i][j].p)
      bone.quaternion.copy(frames[i][j].q)
    }
    scene.position.set(traverse(i / fps), 0, advance(i / fps))
    scene.updateMatrixWorld(true)
  }
  const plants = landings.map(([side, start, end, at]) => {
    position(Math.round(fps * at))
    const joint = b[side + 'ToeBase']
    return {
      start,
      end,
      joint,
      sole: shoes.filter((j) => bones[skin.getX(j)].name.includes(side)),
      anchor: joint.getWorldPosition(new T.Vector3()),
    }
  })
  for (const [i, row] of frames.entries()) {
    const t = i / fps
    const height = elevation(t)
    if (height > 0.82) continue
    position(i)
    let low = Infinity
    for (const j of shoes)
      low = Math.min(low, body.getVertexPosition(j, v).applyMatrix4(body.matrixWorld).y)
    for (const { start, end, sole } of plants) {
      if (t < start || t > end) continue
      // The other boot can touch down too early and lift the planted leg.
      // Check the actual skin, independently of the horizontal toe lock.
      let support = Infinity
      for (const j of sole)
        support = Math.min(support, body.getVertexPosition(j, v).applyMatrix4(body.matrixWorld).y)
      if (support - low > 0.001)
        throw Error('Sole lost contact at ' + t + ' s by ' + (support - low) + ' m')
    }
    const correction = new T.Vector3()
    for (const { start, end, joint, anchor } of plants) {
      const span = 0.21
      const w = 1 - T.MathUtils.smoothstep(Math.max(0, start - t, t - end), 0, span)
      if (w) correction.addScaledVector(joint.getWorldPosition(v).sub(anchor), -w)
    }
    correction.y = (height - low) * (1 - T.MathUtils.smoothstep(height, 0.17, 0.82))
    row[hip].p.add(correction.applyQuaternion(row[pivot].q.clone().invert()).divideScalar(queenScale))
  }
  // Anchor the leading knuckles or boot to the tilted pane during
  // compression. Move the pelvis in the root frame, never stretch a limb.
  if (id === 'palace') {
    const pelvis = frames.map((_, i) => {
      position(i)
      return b.Hips.getWorldPosition(new T.Vector3())
    })
    function offset(i, delta) {
      const row = frames[i]
      row[hip].p.add(
        delta.clone().applyQuaternion(row[pivot].q.clone().invert()).divideScalar(queenScale),
      )
      pelvis[i].add(delta)
    }
    // Match entry and exit velocity in world space. Blending a pinned
    // joint into an already-fast crossing used to double the takeoff speed.
    function bridge(from, to) {
      const n = to - from
      const v0 = pelvis[from]
        .clone()
        .sub(pelvis[from - 1])
        .multiplyScalar(n)
      const v1 = pelvis[to + 1].clone().sub(pelvis[to]).multiplyScalar(n)
      for (let i = from + 1; i < to; i++) {
        const u = (i - from) / n
        const target = pelvis[from].clone().lerp(pelvis[to], u * u * (3 - 2 * u))
        target.addScaledVector(v0, u * (1 - u) ** 2).addScaledVector(v1, -u * u * (1 - u))
        offset(i, target.sub(pelvis[i]))
      }
    }
    for (const m of mirrorSteps) {
      const pt = new T.Vector3(m.side * mirrorX, m.height, mirrorZ)
      const normal = new T.Vector3(-m.side * Math.sin(mirrorYaw), 0, Math.cos(mirrorYaw))
      pt.addScaledVector(normal, m.joint.endsWith('ToeBase') ? 0.09 : 0.068)
      const arrival = Math.floor(m.at * fps) - 1,
        release = Math.ceil((m.at + m.hold) * fps)
      for (let i = arrival; i <= release; i++) {
        position(i)
        offset(i, pt.clone().sub(b[m.joint].getWorldPosition(v)))
      }
      bridge(arrival - 17, arrival)
      bridge(release, release + 18)
    }
    bridge(116, 136)
    bridge(445, 466)
    bridge(498, 517)
    bridge(817, 837)
  }
  const gust = (t) =>
    Math.max(...move.beats.map((at, i) => move.forces[i] * Math.exp(-(((at - t) * 5) ** 2))))
  drape({
    b,
    bones,
    frames,
    scene,
    fps,
    traverse,
    advance,
    elevation,
    polish,
    gust,
    winter: id === 'solstice',
  })
  rollSleeves(bones, frames)
  const clip = addClip(doc, id, frames, bones, fps)
  console.log(id, frames.length, clip.listChannels().length)
}
await new NodeIO().write('public/assets/ice-polar.glb', doc)
