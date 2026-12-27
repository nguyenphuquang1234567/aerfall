// The sleeve hangs from Drape1. Its roll passes through 180 degrees
// relative to the hand when the queen turns her palm up for the sword.
// Linear skinning between those two frames collapses the glove.
import assert from 'node:assert/strict'
import { MathUtils, Quaternion, Vector3 } from 'three'

const rolls = [0.77, 0.49, 0.2]
const axis = new Vector3(0, 1, 0)
const sides = ['Left', 'Right']
const helper = (side, j) => side + 'ForearmRoll' + j

// Follow the tube inside the loose fabric. Weld the UV seams for the
// search only and stop before the glove joins the outer sleeve.
function innerArm(p, sign) {
  const pos = p.getAttribute('POSITION').getArray()
  const links = new Map(),
    keys = new Map()
  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[3 * i] * sign
    if (x < 0.44) continue
    const key = pos.subarray(3 * i, 3 * i + 3).join(',')
    if (!keys.has(key)) keys.set(key, i)
    links.set(i, new Set([keys.get(key)]))
    links.get(keys.get(key)).add(i)
  }
  const tri = p.getIndices().getArray()
  for (let i = 0; i < tri.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = tri[i + j],
        b = tri[i + ((j + 1) % 3)]
      if (links.has(a) && links.has(b)) {
        links.get(a).add(b)
        links.get(b).add(a)
      }
    }
  }
  const hand = new Set([...links.keys()].filter((i) => pos[3 * i] * sign > 0.66))
  for (const i of hand) for (const j of links.get(i)) hand.add(j)
  assert.ok(hand.size > 1000 && hand.size < 1200)
  return hand
}

export function wrists(doc) {
  const root = doc.getRoot(),
    [skin] = root.listSkins(),
    [idle] = root.listAnimations()
  const [p] = root
    .listMeshes()
    .find((m) => m.getName() === 'Body')
    .listPrimitives()
  const pos = p.getAttribute('POSITION').getArray()
  const ids = p.getAttribute('JOINTS_0'),
    weights = p.getAttribute('WEIGHTS_0')
  const names = skin.listJoints().map((j) => j.getName().replace('mixamorig:', ''))
  const bind = skin.getInverseBindMatrices(),
    original = bind.getArray()
  const rows = [...original]
  const joints = [],
    w = [],
    q = new Quaternion()
  for (const side of sides) {
    const fore = names.indexOf(side + 'ForeArm'),
      hand = names.indexOf(side + 'Hand')
    const sign = side === 'Left' ? 1 : -1
    const drape = idle
      .listChannels()
      .find((c) => c.getTargetNode().getName() === side + 'Drape1' && c.getTargetPath() === 'rotation')
      .getSampler()
    const bone = skin.listJoints()[fore]
    const rings = rolls.map((fraction, j) => {
      const node = doc.createNode(helper(side, j))
      bone.addChild(node)
      const index = skin.listJoints().length
      skin.addJoint(node)
      rows.push(...original.subarray(16 * fore, 16 * (fore + 1)))
      const values = drape.getOutput().getArray().slice()
      for (let i = 0; i < values.length; i += 4) {
        const angle = 2 * Math.atan2(values[i + 1], values[i + 3])
        q.setFromAxisAngle(axis, fraction * angle).toArray(values, i)
      }
      const output = doc
        .createAccessor()
        .setBuffer(root.listBuffers()[0])
        .setType('VEC4')
        .setArray(values)
      const sampler = doc.createAnimationSampler().setInput(drape.getInput()).setOutput(output)
      idle
        .addSampler(sampler)
        .addChannel(
          doc.createAnimationChannel().setSampler(sampler).setTargetNode(node).setTargetPath('rotation'),
        )
      return index
    })
    for (const i of innerArm(p, sign)) {
      const x = pos[3 * i] * sign
      if (x > 0.65) continue
      weights.getElement(i, w)
      ids.getElement(i, joints)
      // Keep the thumb and finger bases. The three rings are located at
      // 460, 513 and 561 mm on the fitted rest mesh, proximal to the cuff.
      const finger = joints.map((id, j) =>
        names[id].startsWith(side + 'Hand') && id !== hand ? w[j] : 0,
      )
      const rest = 1 - finger.reduce((sum, v) => sum + v, 0)
      if (rest < 1e-6) continue
      const arm = x < 0.49 ? rings[0] : x < 0.54 ? rings[1] : x < 0.577 ? rings[2] : fore
      const flex = MathUtils.smoothstep(x, 0.574, 0.65)
      const influences = [
        [arm, rest * (1 - flex)],
        [hand, rest * flex],
      ]
      for (let j = 0; j < 4; j++) if (finger[j]) influences.push([joints[j], finger[j]])
      influences.sort((a, b) => b[1] - a[1])
      const sum = influences.slice(0, 4).reduce((s, a) => s + a[1], 0)
      for (let j = 0; j < 4; j++) {
        joints[j] = influences[j]?.[0] ?? 0
        w[j] = (influences[j]?.[1] ?? 0) / sum
      }
      ids.setElement(i, joints)
      weights.setElement(i, w)
    }
  }
  bind.setArray(Float32Array.from(rows))
}

// Bake after smoothing the cloth. Unwrap the signed roll to keep the
// intermediate joints continuous when the wrist crosses a half-turn.
export function rollSleeves(bones, frames) {
  for (const side of sides) {
    const drape = bones.findIndex((b) => b.name === side + 'Drape1')
    const rings = rolls.map((_, j) => bones.findIndex((b) => b.name === helper(side, j)))
    let roll = 0
    for (const frame of frames) {
      const { y, w } = frame[drape].q
      const d = 2 * Math.atan2(y, w) - roll
      roll += Math.atan2(Math.sin(d), Math.cos(d))
      rings.forEach((k, j) => frame[k].q.setFromAxisAngle(axis, roll * rolls[j]))
    }
  }
}
