// node qa/ice/hard/arms.mjs
// Sample both arms throughout Tornado, including the overhead wind-up.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { queen } from '../../../src/ice/actor.js'
import { hardIce } from '../../../src/ice/polar.js'

globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 4096, height: 4096 })
const load = (file) =>
  new GLTFLoader().parseAsync(
    Uint8Array.from(fs.readFileSync('public/assets/' + file + '.glb')).buffer,
    '',
  )
const model = await load('icequeen')
const actor = queen(new T.Scene(), model, false, (await load('ice-polar')).animations)
const body = model.scene.getObjectByName('Body')
const names = body.skeleton.bones.map((b) => b.name.replace('mixamorig', ''))
const joints = Object.fromEntries(names.map((name, i) => [name, body.skeleton.bones[i]]))
const point = new T.Vector3()
const chest = new T.Matrix4()
const faces = {},
  meshes = []
let count = 0

// Segment in bind space. Use the majority joint for faces across a weight seam.
// Keep the base of the upper arm separate from the suspended silk.
function label(name, x) {
  if (!/^(Left|Right)(Arm|Drape|Drop|Hand|Fore|Sleeve)/.test(name)) return 'Body'
  const side = name[0]
  if (name.includes('Sleeve')) return side + 'silk'
  if (name.includes('Drape0')) return side + 'elbow'
  if (name.includes('Drape1')) return side + 'cuff'
  if (name.includes('Hand')) return side + 'fist'
  if (/Arm$|Drop/.test(name) && Math.abs(x) < 0.3) return side + 'upper'
  return side + 'forearm'
}
const majority = ([a, b, c]) => (b === c ? b : a)
function add(key, face) {
  ;(faces[key] ??= []).push(face)
}
for (const name of ['Body', 'Head', 'Hair']) {
  const mesh = model.scene.getObjectByName(name)
  const { position, skinIndex } = mesh.geometry.attributes
  const index = mesh.geometry.index.array
  for (let i = 0; i < index.length; i += 3) {
    const ids = [index[i], index[i + 1], index[i + 2]]
    const face = ids.map((j) => count + j)
    if (mesh !== body) {
      add(name, face)
      continue
    }
    const bones = ids.map((j) => names[skinIndex.getX(j)])
    const x = ids.reduce((sum, j) => sum + position.getX(j), 0) / 3
    add(majority(bones.map((n) => label(n, x))), face)
    if (bones.every((n) => n.includes('Hand'))) {
      const digit = majority(bones.map((n) => n.replace(/Hand|\d/g, '')))
      if (/Thumb|Index|Middle|Ring|Pinky/.test(digit))
        add(
          digit.replace(/^(Right|Left)/, (s) => s[0]),
          face,
        )
    }
  }
  meshes.push(mesh)
  count += position.count
}
const xyz = new Float32Array(3 * count)
const samples = []
const hz = Number(process.env.ICE_HZ || 60)
assert.ok(Number.isInteger(hz) && hz > 0)
function sample(fd, t) {
  const cast = { ...hardIce.palace, id: 'palace', t }
  actor.pose({ clock: t, cast, state: 'duel', yaw: 0, hitAt: -10, open: 0 }, {}, 1 / 60, 0, 0)
  actor.root.updateMatrixWorld(true)
  // Keep world units while removing the chest's translation and rotation.
  chest.makeRotationFromQuaternion(joints.Spine2.getWorldQuaternion(new T.Quaternion()))
  chest.setPosition(joints.Spine2.getWorldPosition(point)).invert()
  let k = 0
  for (const m of meshes) {
    const matrix = new T.Matrix4().multiplyMatrices(chest, m.matrixWorld)
    for (let j = 0; j < m.geometry.attributes.position.count; j++) {
      m.getVertexPosition(j, point).applyMatrix4(matrix).multiplyScalar(1000).toArray(xyz, k)
      k += 3
    }
  }
  fs.writeSync(fd, xyz)
  samples.push(t)
}
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'ice-arms-'))
try {
  const fd = fs.openSync(path.join(folder, 'mesh.bin'), 'w')
  try {
    for (let i = 0; i <= 15 * hz; i++) sample(fd, i / hz)
  } finally {
    fs.closeSync(fd)
  }
  fs.writeFileSync(path.join(folder, 'mesh.json'), JSON.stringify({ faces, count, samples }))
  const blender =
    process.env.BLENDER ||
    (process.platform === 'darwin' ? '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender')
  execFileSync(
    blender,
    ['-b', '--factory-startup', '--python-exit-code', '1', '-P', 'qa/ice/hard/arms.py', '--', folder],
    { stdio: 'inherit' },
  )
} finally {
  fs.rmSync(folder, { recursive: true, force: true })
}
