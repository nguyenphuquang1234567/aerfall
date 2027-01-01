// Animation-only companion to the fitted game model. Reuse the actual skin
// for ground contacts and the original world-space hair and skirt solver.
import { Document, NodeIO } from '@gltf-transform/core'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import fs from 'node:fs'
import { bakeFall } from './fall.mjs'
import { rollSleeves } from './wrists.mjs'
import { pose } from './phrase.mjs'
import * as poses from './polarPose.mjs'
import { drape } from './drape.mjs'
import { addClip, polishPose } from './bake.mjs'
import { hardIce } from '../../../src/ice/polar.js'
import { fitContacts } from './plants.mjs'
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
const bind = bones.map((o) => ({ p: o.position.clone(), q: o.quaternion.clone() }))
const idle = animations[0]
const tracks = idle.tracks.map((tr) => {
  const [node, p] = tr.name.split('.')
  return [scene.getObjectByName(node)[p], tr.createInterpolant()]
})
const fps = 60,
  polish = polishPose.bind(null, bones)
for (const [id, move] of Object.entries(hardIce)) {
  const { side: traverse, front: advance, height: elevation } = move
  const frames = []
  scene.position.set(0, 0, 0)
  for (let i = 0; i <= move.length * fps; i++) {
    const t = i / fps
    for (const [prop, curve] of tracks) prop.fromArray(curve.evaluate((t + 0.12) % idle.duration))
    pose(b, t, poses[id])
    if (poses[id].ribbon) {
      const tilt = T.MathUtils.degToRad(poses[id].ribbon(t)[0])
      b.Ribbon.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), tilt))
    }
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
  const interpolated = new T.Vector3(),
    rotation = new T.Quaternion()
  function position(i, u = 0, weight = 1) {
    const t = (i + u) / fps
    if (weight < 1) for (const [prop, curve] of tracks) prop.fromArray(curve.evaluate(t % idle.duration))
    for (const [j, bone] of bones.entries()) {
      const current = frames[i][j]
      interpolated.copy(current.p)
      rotation.copy(current.q)
      if (u) {
        interpolated.lerp(frames[i + 1][j].p, u)
        rotation.slerp(frames[i + 1][j].q, u)
      }
      if (weight < 1) {
        bone.position.lerp(interpolated, weight)
        bone.quaternion.slerp(rotation, weight)
      } else {
        bone.position.copy(interpolated)
        bone.quaternion.copy(rotation)
      }
    }
    scene.position.set(traverse(t), 0, advance(t))
    scene.updateMatrixWorld(true)
  }
  const pin = fitContacts({ id, move, fps, bones, b, body, frames, position, maxTurn })
  const gust = (t) => {
    let pressure = Math.max(
      ...move.beats.map((at, i) => move.forces[i] * Math.exp(-(((at - t) * 5) ** 2))),
    )
    if (id === 'palace') {
      const lift = T.MathUtils.smoothstep(t, 1.82, 2.53) - T.MathUtils.smoothstep(t, 11.53, 12.2)
      pressure += 0.73 * lift
      for (const end of move.beats.slice(0, -1))
        pressure += 1.28 * Math.exp(-(((end - 0.34 - t) * 5.1) ** 2))
    }
    return pressure
  }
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
  if (id === 'palace') {
    // Wind catches the side panel before the free knee changes sides.
    // The skirt pivots in hip space, so the hem can clear the lining.
    const panel = bones.indexOf(b.Skirt101)
    const axis = new T.Vector3(-0.5, 0, -0.866).normalize()
    for (const [i, row] of frames.entries()) {
      const flare =
        T.MathUtils.smoothstep(i / fps, 4.49, 4.81) - T.MathUtils.smoothstep(i / fps, 4.97, 5.26)
      row[panel].q.premultiply(new T.Quaternion().setFromAxisAngle(axis, 0.125 * flare))
    }
  }
  rollSleeves(bones, frames)
  const clip = addClip(doc, id, frames, bones, fps)
  pin(doc, clip)
  // Socket history belongs to this take. Keep paths in millimetres in
  // the cast frame so a skipped frame, pause or seek draws the same silk.
  function sockets(start, end, joints) {
    const paths = joints.map(() => [])
    const socket = new T.Vector3()
    for (let i = Math.round(start * fps); i <= Math.round(end * fps); i++) {
      position(i)
      for (const [k, joint] of joints.entries()) {
        joint.getWorldPosition(socket).multiplyScalar(1000).round()
        paths[k].push(socket.x, socket.y, socket.z)
      }
    }
    return { start, fps, paths }
  }
  if (id === 'solstice') {
    clip.setExtras({ frost: sockets(1.8, 5.8, [b.RightHandIndex3, b.LeftHandIndex3, b.LeftToeBase]) })
  }
  console.log(id, frames.length, clip.listChannels().length)
}
bakeFall(doc, scene, body, bones, b, bind)
await new NodeIO().write('public/assets/ice-polar.glb', doc)
