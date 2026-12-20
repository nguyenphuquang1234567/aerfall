import { NodeIO } from '@gltf-transform/core'
import { weld } from '@gltf-transform/functions'
import { Matrix4, Vector3 } from 'three'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { smooth } from '../src/combat.js'

const io = new NodeIO(),
  doc = await io.read('work/meshy/veyra/veyra.glb')
const root = doc.getRoot(),
  skin = root.listSkins()[0],
  m = root.listMeshes()[0].listPrimitives()[0]
const path = 'work/record/veyra/'
mkdirSync(path, { recursive: true })
writeFileSync(
  path + 'dump.json',
  JSON.stringify([...m.listAttributes(), m.getIndices()].map((x) => [...x.getArray()])),
)
execFileSync('python3', ['work/veyra-parts.py'])
const parts = readFileSync(path + 'parts.bin')
const pos = m.getAttribute('POSITION'),
  joints = m.getAttribute('JOINTS_0'),
  weights = m.getAttribute('WEIGHTS_0'),
  normal = m.getAttribute('NORMAL')
const bones = skin.listJoints(),
  names = bones.map((b) => b.getName())
if (pos.getCount() !== 84639 || bones.length !== 66) throw Error('Expected the December Veyra reference')
function attach(name, parent, x, y, z) {
  const b = doc.createNode(name),
    p = bones[names.indexOf(parent)]
  b.setMatrix(
    new Matrix4()
      .fromArray(p.getWorldMatrix())
      .invert()
      .multiply(new Matrix4().makeTranslation(x, y, z))
      .toArray(),
  )
  p.addChild(b)
  skin.addJoint(b)
  bones.push(b)
  names.push(name)
}
for (let s of [-1, 1]) {
  const side = s === 1 ? 'Left' : 'Right'
  attach(side + 'Cuff', side + 'ForeArm', s * 0.49, 1.41, 0.02)
  attach(side + 'Train', 'Hips', s * 0.14, 1.12, -0.064)
  attach(side + 'Lock', 'Spine', s * 0.135, 1.42, -0.156)
  attach(side + 'Mantle', 'Spine', s * 0.156, 1.433, 0.01)
}
attach('Pleats', 'Hips', 0, 1.123, 0.125)
const bind = new Float32Array(bones.length * 16)
bones.forEach((b, i) =>
  new Matrix4()
    .fromArray(b.getWorldMatrix())
    .invert()
    .toArray(bind, 16 * i),
)
skin.getInverseBindMatrices().setArray(bind)
const normals = new Map(),
  keys = [],
  v = new Vector3()
for (let i = 0; i < pos.getCount(); i++) {
  const [x, y, z] = pos.getElement(i, []),
    r = Math.abs(x),
    part = parts[i]
  const side = x > 0 ? 'Left' : 'Right'
  const key = [part, Math.round(x * 1e5), Math.round(y * 1e5), Math.round(z * 1e5)].join(',')
  keys.push(key)
  if (!normals.has(key)) normals.set(key, new Vector3())
  normals.get(key).add(v.fromArray(normal.getElement(i, [])))
  function set(...pairs) {
    const joint = [0, 0, 0, 0],
      w = [0, 0, 0, 0]
    let k = 0,
      total = 0
    for (const [name, weight] of pairs)
      if (weight > 1e-6) {
        const b = names.indexOf(name)
        if (b < 0 || k >= 4) throw Error(name)
        joint[k] = b
        w[k++] = weight
        total += weight
      }
    if (total < 0.99) throw Error('underweight ' + i)
    joints.setElement(i, joint)
    weights.setElement(
      i,
      w.map((n) => n / total),
    )
  }
  const blend = (a, b, t) => set([a, 1 - t], [b, t])
  if ([0, 25].includes(part)) {
    // Keep the generated individual digit chains, never borrow the billowing cuff.
    const w = weights.getElement(i, []),
      j = joints.getElement(i, [])
    const keep = j.map((b, k) => [names[b], w[k]]).filter(([name]) => name.startsWith(side + 'Hand'))
    const total = keep.reduce((s, a) => s + a[1], 0)
    if (r > 0.618 && total > 0.1) set(...keep.map(([n, a]) => [n, a / total]))
    else blend(side + 'ForeArm', side + 'Hand', smooth(0.535, 0.61, r))
  } else if ([11, 12, 16, 18, 20].includes(part)) {
    if (y > 0.91) blend(side + 'UpLeg', 'Hips', smooth(0.91, 1.06, y))
    else if (y > 0.36) blend(side + 'Leg', side + 'UpLeg', smooth(0.55, 0.737, y))
    else blend(side + 'Foot', side + 'Leg', smooth(0.13, 0.32, y))
  } else if ([2, 7, 8, 15, 19, 21, 22, 24].includes(part)) {
    set(['Head', 1])
  } else if ([3, 5, 6, 9, 14, 23].includes(part)) {
    const lock = (1 - smooth(1.15, 1.438, y)) * (1 - smooth(-0.12, 0.05, z))
    const h = smooth(1.397, 1.535, y)
    const left = smooth(-0.074, 0.074, x)
    set(
      ['Head', h],
      ['Spine', (1 - h) * (1 - lock)],
      ['LeftLock', lock * left * (1 - h)],
      ['RightLock', lock * (1 - left) * (1 - h)],
    )
  } else if (part === 4) {
    blend('Spine', side + 'Mantle', smooth(0.135, 0.259, r))
  } else if (part === 1 && y > 1.047 && (y > 1.24 || r > 0.255) && r > 0.167 && y < 1.49) {
    const arm = smooth(0.168, 0.267, r),
      fore = Math.min(arm, smooth(0.259, 0.424, r + 0.049 * (1 - smooth(1.23, 1.4, y))))
    const cuff = fore * (1 - smooth(1.101, 1.407, y))
    set(
      ['Spine', 1 - arm],
      [side + 'Arm', arm - fore],
      [side + 'ForeArm', fore - cuff],
      [side + 'Cuff', cuff],
    )
  } else if (y > 1.4) {
    if (y > 1.502) set(['Head', 1])
    else blend('Spine', 'Head', smooth(1.442, 1.504, y))
  } else if (y < 1.14) {
    // The lower corners of the train curve back in front of z=0. Fade out
    // the front pleats by height before reaching either corner.
    const k = 1 - smooth(0.984, 1.13, y),
      front = smooth(-0.152, 0.136, z) * smooth(0.525, 0.915, y),
      left = smooth(-0.184, 0.184, x)
    set(
      ['Hips', 1 - k],
      ['Pleats', front * k],
      ['LeftTrain', (1 - front) * k * left],
      ['RightTrain', (1 - front) * k * (1 - left)],
    )
  } else if (y < 1.245) blend('Hips', 'Spine02', smooth(1.15, 1.245, y))
  else if (y < 1.34) blend('Spine02', 'Spine01', smooth(1.245, 1.34, y))
  else blend('Spine01', 'Spine', smooth(1.34, 1.4, y))
}
for (let i = 0; i < keys.length; i++) normal.setElement(i, normals.get(keys[i]).normalize().toArray())
await doc.transform(weld())
console.log('Veyra', bones.length, 'joints', m.getAttribute('POSITION').getCount(), 'vertices')
await io.write('work/meshy/veyra/editable/Veyra-Fitted.glb', doc)
