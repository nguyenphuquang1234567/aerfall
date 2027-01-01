// node qa/ice/hard/wardrobe.mjs
// Exercise the same morphs and bone interpolation as the animation viewer.
// Feed deformed triangles to Blender, without importing a second copy of the rig.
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
const waist = body.userData.fittedWaist
const { position, skinIndex, skinWeight } = body.geometry.attributes
const index = body.geometry.index,
  bones = body.skeleton.bones
const point = new T.Vector3(),
  local = new T.Matrix4()
const hips = actor.root.getObjectByName('mixamorigHips')
const inside = (i) => i >= waist.start && i < waist.start + waist.count
const bindKey = (i) => point.fromBufferAttribute(position, i).toArray().join(',')
const existing = new Map()
const seams = []
for (let k = 0; k < position.count; k++) {
  if (!inside(k)) existing.set(bindKey(k), k)
}
for (let k = waist.start; k < waist.start + waist.count; k++) {
  const other = existing.get(bindKey(k))
  if (other !== undefined) seams.push([k, other])
  const sum = skinWeight.getX(k) + skinWeight.getY(k) + skinWeight.getZ(k) + skinWeight.getW(k)
  assert.ok(Math.abs(sum - 1) < 1e-6)
}
assert.equal(seams.filter(([i]) => position.getY(i) < 0.74).length, 34)
assert.equal(seams.filter(([i]) => position.getY(i) > 1.14).length, 16)

// A pinched thigh can pass every collision check. Measure the last
// complete cross section above the trim in its own bone's bind frame.
const thighs = ['Left', 'Right'].map((side) => {
  const joint = bones.findIndex((b) => b.name === 'mixamorig' + side + 'UpLeg')
  const row = []
  for (let i = waist.start; i < waist.start + waist.count; i++) {
    if (Math.abs(position.getY(i) - 0.904) < 1e-5 && skinIndex.getX(i) === joint) row.push(i)
  }
  assert.equal(row.length, 32)
  const depth = row.map((i) => position.getZ(i))
  const rest = Math.max(...depth) - Math.min(...depth)
  const bind = new T.Matrix4()
  return () => {
    bind
      .multiplyMatrices(bones[joint].matrixWorld, body.skeleton.boneInverses[joint])
      .invert()
      .multiply(body.matrixWorld)
    let front = -Infinity,
      back = Infinity
    for (const i of row) {
      const { z } = body.getVertexPosition(i, point).applyMatrix4(bind)
      front = Math.max(front, z)
      back = Math.min(back, z)
    }
    return (front - back) / rest
  }
})

const verts = new Map()
function slot(k) {
  if (!verts.has(k)) verts.set(k, verts.size)
  return verts.get(k)
}
const cloth = [],
  legs = [],
  left = [],
  right = [],
  lining = []
for (let i = 0; i < index.count; i += 3) {
  const f = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
  const names = f.map((k) => bones[skinIndex.getX(k)].name)
  const heights = f.map((k) => position.getY(k))
  // Below the joined waist the two legs are separate surfaces. Keep
  // the boot ornaments and stocking bands in this contact check.
  if (Math.max(...heights) < 0.94 && names.some((n) => /Leg$|Foot$|ToeBase$/.test(n))) {
    const side = position.getX(f[0]) > 0 ? left : right
    side.push(f.map(slot))
  }
  // The attachment to the belt is intentional. Test the moving panels
  // against both legs, the settings, and the free part of the underlayer.
  if (f.every(inside)) {
    if (Math.max(...heights) < 1.122) lining.push(f.map(slot))
  } else if (names.some((n) => /Leg$/.test(n)) && Math.max(...heights) > 0.31) legs.push(f.map(slot))
  else if (names.some((n) => /Skirt|Pouch/.test(n)) && Math.min(...heights) < 1.129)
    cloth.push(f.map(slot))
}
assert.ok(cloth.length > 1000 && legs.length > 500 && lining.length > 3000)
assert.ok(left.length > 500 && right.length > 500)
const coordinates = new Float32Array(3 * verts.size)
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'aerfall-garment-'))
const fps = 60
try {
  const fd = fs.openSync(path.join(folder, 'positions.f32'), 'w')
  const casts = []
  let drift = 0
  let minDepth = Infinity,
    maxDepth = 0
  const other = new T.Vector3()
  try {
    for (const [id, move] of Object.entries({ ...hardIce, fallen: { length: 4 } })) {
      const fallen = id === 'fallen'
      if (fallen) actor.pose({ clock: 0, yaw: 0, hitAt: -10, state: 'ready' }, {}, 0, 0, 0)
      const count = 1 + Math.round(move.length * fps)
      casts.push({ id, count })
      for (let i = 0; i < count; i++) {
        const t = i / fps
        actor.pose(
          fallen
            ? { clock: t, result: t, yaw: 0, hitAt: 0, state: 'won' }
            : { clock: t, cast: { ...move, id, t }, yaw: 0, hitAt: -10, state: 'fight' },
          { reverseAngle: false },
          1 / fps,
          0,
          0,
        )
        local.copy(hips.matrixWorld).invert().multiply(body.matrixWorld)
        for (const [k, m] of verts)
          body
            .getVertexPosition(k, point)
            .applyMatrix4(local)
            .multiplyScalar(1000)
            .toArray(coordinates, 3 * m)
        assert.ok(coordinates.every(Number.isFinite))
        for (const thickness of thighs) {
          const fraction = thickness()
          minDepth = Math.min(minDepth, fraction)
          maxDepth = Math.max(maxDepth, fraction)
        }
        for (const [a, b] of seams) {
          body.getVertexPosition(a, point).applyMatrix4(local)
          body.getVertexPosition(b, other).applyMatrix4(local)
          drift = Math.max(drift, point.distanceTo(other) * 1000)
        }
        fs.writeSync(fd, coordinates)
      }
    }
  } finally {
    fs.closeSync(fd)
  }
  console.log({ seams: seams.length, maxSeamDriftMM: drift, minDepth, maxDepth })
  assert.ok(drift < 0.001)
  assert.ok(minDepth > 0.95 && maxDepth < 1.05)
  fs.writeFileSync(
    path.join(folder, 'skin.json'),
    JSON.stringify({ casts, verts: verts.size, cloth, legs, lining, left, right }),
  )
  const blender =
    process.env.BLENDER ||
    (process.platform === 'darwin' ? '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender')
  execFileSync(
    blender,
    ['-b', '--factory-startup', '--python-exit-code', '1', '-P', 'qa/ice/hard/wardrobe.py', '--', folder],
    { stdio: 'inherit' },
  )
} finally {
  fs.rmSync(folder, { recursive: true, force: true })
}
