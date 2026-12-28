// node qa/ice/hard/arms.mjs
// A hand can be perfectly planted on a mirror with its elbow inside the
// rib cage. Measure the chain in chest space and check the actual skin too.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { queen } from '../../../src/ice/actor.js'
import { hardIce, mirrorSteps, mirrorX, mirrorZ, mirrorYaw } from '../../../src/ice/polar.js'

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
// Compare the rotations that actually deform the sleeve. Local bone axes
// differ between the arm and the cloth helpers even in the bind pose.
function skinRotation(bone) {
  const { bones, boneInverses } = body.skeleton
  const bind = boneInverses[bones.indexOf(bone)]
  return bone
    .getWorldQuaternion(new T.Quaternion())
    .multiply(new T.Quaternion().setFromRotationMatrix(bind))
}
const degrees = T.MathUtils.radToDeg
function wakePosition(t) {
  const { start, fps, paths } = actor.wake
  return new T.Vector3().fromArray(paths[0], 3 * Math.round((t - start) * fps)).multiplyScalar(0.001)
}
function checkDrive(step, side, offset, cast, reach, flex, where, thrust) {
  const normal = new T.Vector3(step.side * Math.sin(mirrorYaw), 0, -Math.cos(mirrorYaw))
  if (offset === -11 || offset === -6) {
    const tangent = new T.Vector3(-step.side * Math.cos(mirrorYaw), 0, -Math.sin(mirrorYaw))
    const yaw = (bone) => {
      const front = new T.Vector3(0, 0, 1).applyQuaternion(bone.getWorldQuaternion(new T.Quaternion()))
      return degrees(Math.atan2(front.dot(tangent), front.dot(normal)))
    }
    const turn = yaw(joints.Spine2) - yaw(joints.Hips)
    if (offset === -11) {
      // Brake in the pane's frame with the fist behind the waist and the opposite knee up.
      const other = side === 'Right' ? 'Left' : 'Right'
      const waist = joints.Hips.getWorldPosition(new T.Vector3())
      const fist = joints[step.joint].getWorldPosition(new T.Vector3())
      const lead = joints[other + 'HandMiddle1'].getWorldPosition(new T.Vector3())
      const knee = joints[other + 'Leg'].getWorldPosition(new T.Vector3())
      const travel = wakePosition(cast.t)
        .sub(wakePosition(cast.t - 0.1))
        .dot(normal)
      const pull = waist.dot(normal) - fist.dot(normal)
      const spread = lead.dot(normal) - fist.dot(normal)
      assert.ok(Math.abs(travel) < 0.08, where + ' hip must brake before release')
      assert.ok(turn > 25 && pull > 0.16 && spread > 0.8 && knee.y > waist.y, where + ' shallow windup')
      console.log(side + ' windup (degrees, metres)', { turn, travel, pull, spread })
      return
    }
    // Hips have turned into the punch with the arm still folded.
    assert.ok(Math.abs(yaw(joints.Hips)) < 8 && turn > 24 && flex > 125, where + ' hips must lead')
  }
  const delta = joints[step.joint].getWorldPosition(new T.Vector3())
  const armReach = delta.dot(normal) - joints[side + 'Arm'].getWorldPosition(point).dot(normal)
  delta.x += cast.side(cast.t) - step.side * mirrorX
  delta.y -= step.height
  delta.z += cast.front(cast.t) - mirrorZ
  const depth = delta.dot(normal)
  const offAxisMM = 1000 * delta.addScaledVector(normal, -depth).length()
  assert.ok(offAxisMM < 1, where + ' fist sweeps sideways or vertically on approach')
  if (offset >= -4) thrust.push({ depth, armReach, flex })
  if (offset !== 0) return
  // A fast leap can hide an arm that has already spent its reach.
  const extension = armReach - thrust[0].armReach
  assert.ok(thrust[0].flex > 130 && extension > 0.42, where + ' elbow unfolded too early')
  const speeds = thrust.slice(1).map((p, i) => (p.depth - thrust[i].depth) * 240)
  assert.ok(
    speeds.every((v, i) => v > (speeds[i - 1] ?? 0)),
    where + ' fist braked before impact',
  )
  console.log(side + ' final four frames', {
    extensionMM: extension * 1000,
    metresPerSecond: thrust
      .filter((_, i) => i % 4 === 0)
      .slice(1)
      .map((p, i) => (p.depth - thrust[4 * i].depth) * 60),
  })
  const forward = degrees(reach.angleTo(new T.Vector3(0, 0, 1)))
  const sideways = degrees(Math.atan2(reach.x, reach.z))
  assert.ok(flex < 5 && forward < 16 && Math.abs(sideways) < 6, where + ' arm must extend straight ahead')
  const arm = skinRotation(joints[side + 'Arm'])
  const band = skinRotation(joints[side + 'Drape0'])
  const relative = skinRotation(joints[side + 'Shoulder'])
    .invert()
    .multiply(arm)
  // In bind space the upper arm runs along X on both sides.
  const roll = degrees(2 * Math.atan2(Math.abs(relative.x), Math.abs(relative.w)))
  const seam = degrees(arm.angleTo(band))
  const cuff = degrees(band.angleTo(skinRotation(joints[side + 'Drape1'])))
  assert.ok(roll < 40 && seam < 25 && cuff < 20, where + ' twisted arm or sleeve')
  console.log(side + ' impact (degrees)', { flex, forward, sideways, roll, seam, cuff })
}
function sample(fd, step, offset, thrust) {
  const t = step.at + offset / 60
  const side = step.joint.split('Hand')[0]
  const cast = { ...hardIce.palace, id: 'palace', t }
  actor.pose({ clock: t, cast, state: 'duel', yaw: 0, hitAt: -10, open: 0 }, {}, 1 / 60, 0, 0)
  actor.root.updateMatrixWorld(true)
  // Keep world units while removing the chest's translation and rotation.
  chest.makeRotationFromQuaternion(joints.Spine2.getWorldQuaternion(new T.Quaternion()))
  chest.setPosition(joints.Spine2.getWorldPosition(point)).invert()
  const local = (key) => joints[side + key].getWorldPosition(new T.Vector3()).applyMatrix4(chest)
  const shoulder = local('Arm'),
    elbow = local('ForeArm'),
    wrist = local('Hand')
  const upper = elbow.clone().sub(shoulder),
    lower = wrist.clone().sub(elbow)
  const flex = T.MathUtils.radToDeg(upper.angleTo(lower))
  const wristAngle = T.MathUtils.radToDeg(lower.angleTo(local('HandMiddle1').sub(wrist)))
  const where = side + ' at ' + t.toFixed(4) + ' s'
  if (Number.isInteger(offset)) {
    const hip = joints.Hips.getWorldPosition(new T.Vector3())
    hip.x += cast.side(t)
    hip.z += cast.front(t)
    assert.ok(hip.distanceTo(wakePosition(t)) < 0.001, where + ' frost detached from hips')
  }
  if (offset >= -12 && offset <= -7) {
    assert.ok(
      step.side * upper.x > 0.13 && upper.z < -0.075,
      where + ' elbow must be behind and outside the shoulder',
    )
    assert.ok(step.side * wrist.x > 0.22 && flex > 115 && flex < 150, where + ' invalid guard')
  }
  if (offset >= -12 && offset <= step.hold * 60) assert.ok(wristAngle < 14, where + ' bent wrist')
  if (offset >= 0 && offset <= step.hold * 60 + 9) {
    assert.ok(flex < 4 && wristAngle < 8, where + ' arm folded during contact or takeoff')
  }
  if (offset === -11 || (offset >= -6 && offset <= 0))
    checkDrive(step, side, offset, cast, local('HandMiddle1').sub(shoulder), flex, where, thrust)
  if (offset === -9)
    console.log(side, {
      flex,
      behindMM: -1000 * upper.z,
      outsideMM: 1000 * step.side * upper.x,
      wristAngle,
    })
  let k = 0
  for (const m of meshes) {
    const matrix = new T.Matrix4().multiplyMatrices(chest, m.matrixWorld)
    for (let j = 0; j < m.geometry.attributes.position.count; j++) {
      m.getVertexPosition(j, point).applyMatrix4(matrix).multiplyScalar(1000).toArray(xyz, k)
      k += 3
    }
  }
  fs.writeSync(fd, xyz)
  samples.push([side[0], t, offset])
}
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'ice-arms-'))
try {
  const fd = fs.openSync(path.join(folder, 'mesh.bin'), 'w')
  try {
    const punches = mirrorSteps.filter((step) => step.joint.includes('Hand'))
    assert.equal(punches.length, 2)
    for (const step of punches) {
      // Quarter frames cover closure, impact, the straight hold and release.
      const thrust = []
      for (let n = -27 * 4; n < 39 * 4; n++) sample(fd, step, n / 4, thrust)
    }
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
