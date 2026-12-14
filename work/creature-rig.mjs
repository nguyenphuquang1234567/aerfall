// Mesh-local joint pivots measured against front / side / top projections from qa/creature-views.mjs.
// This runs offline during packing. Keep 4 sparse influences per vertex with a seam-aware diffusion pass.
import { smooth, clamp } from '../src/combat.js'
const feet = {
  briarhog: [
    [0.251, 0.145],
    [-0.164, 0.238],
    [0.027, -0.407],
    [-0.265, -0.224],
  ],
  tempest: [
    [0.09, 0.263],
    [-0.185, 0.126],
    [0.227, -0.014],
    [-0.033, -0.134],
  ],
  iceclaw: [
    [-0.446, -0.272],
    [0.289, -0.437],
    [0.475, -0.141],
    [-0.468, 0.124],
  ],
}
// Hip, knee and ankle centres in Meshy bind space. The two meshes have
// asymmetric poses, so mirroring the left leg misses the right sole.
const chains = {
  briarhog: [
    [
      [0.173, -0.064, 0.088],
      [0.199, -0.177, 0.052],
      [0.247, -0.256, 0.12],
    ],
    [
      [-0.121, -0.063, 0.16],
      [-0.158, -0.185, 0.137],
      [-0.161, -0.245, 0.202],
    ],
    [
      [-0.02, -0.053, -0.262],
      [0.016, -0.17, -0.354],
      [0.031, -0.262, -0.417],
    ],
    [
      [-0.176, -0.048, -0.187],
      [-0.23, -0.165, -0.256],
      [-0.262, -0.255, -0.246],
    ],
  ],
  iceclaw: [
    [
      [-0.223, -0.012, -0.188],
      [-0.36, -0.079, -0.239],
      [-0.424, -0.202, -0.265],
    ],
    [
      [0.129, -0.016, -0.244],
      [0.226, -0.077, -0.357],
      [0.271, -0.204, -0.414],
    ],
    [
      [0.246, -0.01, -0.083],
      [0.38, -0.075, -0.126],
      [0.455, -0.205, -0.137],
    ],
    [
      [-0.245, -0.015, 0.069],
      [-0.374, -0.075, 0.1],
      [-0.445, -0.205, 0.124],
    ],
  ],
}
const sides = [-1, 1]
const species = ['briarhog', 'tempest', 'iceclaw', 'cinderfin', 'puffcap', 'warden', 'hydra']
const { abs, hypot } = Math
function anatomy(type, add) {
  add('Body', 0, 0, 0)
  const legs = feet[type],
    dragon = type === 'tempest',
    crab = type === 'iceclaw'
  if (dragon) add('Chest', 0, 0, 0.042)
  if (legs) {
    legs.forEach(([x, z], i) => {
      if (chains[type]) {
        const [hip, knee, ankle] = chains[type][i]
        add('Hip' + i, ...hip)
        add('Knee' + i, ...knee, 'Hip' + i)
        add('Paw' + i, ...ankle, 'Knee' + i)
        return
      }
      const w = 0.55
      add('Hip' + i, x * w, -0.038, z * w)
      add('Knee' + i, x * 0.89, -0.128, z * 0.84, 'Hip' + i)
      if (dragon) add('Paw' + i, x, -0.18, z - 0.016, 'Knee' + i)
    })
  }
  if (type === 'briarhog') {
    add('Withers', 0, 0.003, 0.018)
    add('Haunch', -0.048, -0.01, -0.149)
    add('Tuft', 0, 0.139, -0.088, 'Withers')
  }
  if (dragon || type === 'briarhog') {
    add('Neck', 0, 0.015, dragon ? 0.065 : 0.117, dragon ? 'Chest' : 'Withers')
    add('Head', 0, dragon ? 0.076 : 0.027, dragon ? 0.129 : 0.223, 'Neck')
    if (!dragon) for (const s of sides) add('Ear' + s, s * 0.117, 0.106, 0.223, 'Head')
    add(
      'Tail',
      dragon ? 0.076 : -0.091,
      dragon ? -0.039 : 0.033,
      dragon ? -0.046 : -0.322,
      dragon ? 'Body' : 'Haunch',
    )
    add('TailTip', dragon ? 0.287 : -0.136, dragon ? -0.122 : 0.005, dragon ? -0.171 : -0.385, 'Tail')
  }
  if (dragon) {
    add('Curl', 0.394, -0.116, -0.226, 'TailTip')
    add('Plume', 0.392, -0.057, -0.27, 'Curl')
    for (const s of sides) add('Mane' + s, s * 0.044, 0.119, 0.162, 'Head')
  }
  if (dragon || type === 'cinderfin') {
    for (const s of sides) {
      add('Wing' + s, s * 0.097, dragon ? 0.045 : -0.107, 0, dragon ? 'Chest' : 'Withers')
      add('Elbow' + s, s * 0.201, dragon ? 0.153 : -0.058, dragon ? 0.012 : -0.034, 'Wing' + s)
      add('Feather' + s, s * 0.348, dragon ? 0.117 : -0.017, dragon ? 0.008 : -0.062, 'Elbow' + s)
      if (dragon) {
        add('Pinion' + s, s * 0.398, 0.076, s * 0.037, 'Feather' + s)
        add('Fan' + s, s * 0.26, 0.089, s * 0.026 - 0.021, 'Elbow' + s)
      }
    }
    if (!dragon) {
      add('Tail', 0, 0.014, -0.085)
      add('TailTip', 0.082, 0.165, -0.125, 'Tail')
    }
  }
  if (crab)
    for (const s of sides) {
      add('Pincer' + s, s * 0.167, -0.061, 0.154)
      add('Claw' + s, s * 0.208, -0.128, 0.269, 'Pincer' + s)
      add('Jaw' + s, s * 0.173, -0.164, s < 0 ? 0.282 : 0.344, 'Claw' + s)
    }
  if (type === 'warden' || type === 'puffcap') {
    const owl = type === 'warden'
    add('Head', 0, owl ? 0.201 : -0.039, 0)
    add('Mantle', 0, owl ? 0.004 : -0.165, 0)
    for (const s of sides) {
      add('Arm' + s, s * (owl ? 0.175 : 0.113), owl ? 0.19 : -0.158, 0)
      add('Hand' + s, s * (owl ? 0.278 : 0.2), owl ? -0.044 : -0.169, owl ? 0.017 : 0.097, 'Arm' + s)
      if (owl) add('Crest' + s, s * 0.217, 0.238, -0.046)
    }
  }
  if (type === 'hydra') {
    for (const s of [-1, 0, 1]) {
      add('Stalk' + s, s * 0.112, -0.214, s * 0.096)
      add('Neck' + s, s * 0.181, s ? -0.041 : 0.086, s * 0.164, 'Stalk' + s)
      add('Head' + s, s * 0.23, s ? 0.016 : 0.218, s * 0.197, 'Neck' + s)
    }
  }
  // Return the anatomically distinct mask at a given bind-pose point.
  return (x, y, z, w) => {
    const s = x < 0 ? -1 : 1,
      a = abs(x)
    const ramp = (from, to, t) => smooth(from, to, t)
    function set(k, v) {
      const gain = clamp(v)
      for (const n in w) w[n] *= 1 - gain
      w[k] = (w[k] || 0) + gain
    }
    if (dragon) set('Chest', ramp(-0.05, 0.099, z) * ramp(-0.13, -0.026, y))
    if (type === 'briarhog') {
      set('Withers', ramp(-0.088, 0.133, z) * ramp(-0.197, -0.063, y))
      set('Haunch', ramp(-0.057, -0.263, z) * ramp(-0.195, -0.076, y))
      set('Tuft', ramp(0.132, 0.226, y) * ramp(0.191, 0.038, z))
    }
    if (chains[type]) {
      // Follow the bent centreline. The long outer legs are close to
      // the Frostclaw pincers in X, and separate from them in depth.
      let best = 1,
        index = 0
      for (const [i, [hip, knee, ankle]] of chains[type].entries()) {
        const h = ramp(hip[1], knee[1], y),
          l = ramp(knee[1], ankle[1], y)
        const d = hypot(
          x - hip[0] - (knee[0] - hip[0]) * h - (ankle[0] - knee[0]) * l,
          z - hip[2] - (knee[2] - hip[2]) * h - (ankle[2] - knee[2]) * l,
        )
        if (d < best) {
          best = d
          index = i
        }
      }
      const gain = crab
        ? ramp(0.176, 0.096, best) * ramp(0.252, 0.369, hypot(x, z + 0.043))
        : ramp(0.172, 0.096, best) * ramp(-0.046, -0.152, y)
      const k = crab ? ramp(-0.035, -0.129, y) : ramp(-0.133, -0.221, y)
      const toe = crab ? ramp(-0.162, -0.224, y) : ramp(-0.22, -0.259, y)
      set('Hip' + index, gain)
      set('Knee' + index, k * gain)
      set('Paw' + index, toe * gain)
    } else if (dragon) {
      let index = 0,
        best = Infinity
      for (const [i, [u, v]] of legs.entries()) {
        const d = hypot(u - x, v - z)
        if (d < best) {
          best = d
          index = i
        }
      }
      const leg = ramp(-0.034, -0.108, y) * ramp(0.19, 0.106, best)
      const knee = ramp(-0.083, -0.148, y)
      const paw = ramp(-0.151, -0.189, y)
      set('Hip' + index, leg)
      w['Knee' + index] = leg * knee
      w['Hip' + index] *= 1 - knee
      w['Paw' + index] = w['Knee' + index] * paw
      w['Knee' + index] *= 1 - paw
    }
    if (type === 'briarhog') {
      const head = z + 0.12 * x
      set('Neck', ramp(0.054, 0.245, head) * ramp(-0.155, -0.051, y))
      set('Head', ramp(0.177, 0.29, head) * ramp(-0.163, -0.089, y))
      set('Ear' + s, ramp(0.092, 0.178, a) * ramp(0.075, 0.149, y) * ramp(0.154, 0.227, z))
      set('Tail', ramp(-0.31, -0.418, z) * ramp(-0.09, 0.024, y) * ramp(0.119, -0.04, x))
      set('TailTip', ramp(-0.385, -0.462, z) * ramp(-0.087, 0.013, y) * ramp(0.026, -0.094, x))
    }
    if (crab) {
      const p = ramp(0.143, 0.226, z) * ramp(0.371, 0.29, a) * ramp(0.076, -0.036, y)
      set('Pincer' + s, p)
      set('Claw' + s, p * ramp(0.203, 0.316, z))
      set('Jaw' + s, p * ramp(0.19, 0.127, a) * ramp(-0.14, -0.207, y) * ramp(0.224, 0.302, z))
    }
    if (dragon) {
      const tail = ramp(0.07, 0.16, x) * ramp(-0.069, -0.122, z) * ramp(0.036, -0.038, y)
      // A curled return at the plume runs back in X, so Z and height distinguish it.
      set('Tail', tail)
      set('TailTip', tail * ramp(0.226, 0.34, x))
      set('Curl', tail * ramp(-0.162, -0.235, z) * ramp(0.249, 0.362, x))
      set('Plume', tail * ramp(-0.215, -0.273, z) * ramp(-0.123, -0.055, y))
      const face = ramp(0.044, 0.153, z) * ramp(-0.095, 0.01, y) * ramp(0.19, 0.089, a)
      set('Neck', face)
      set('Head', face * ramp(0.076, 0.194, z + 0.15 * y))
      set('Mane' + s, face * ramp(0.031, 0.082, a) * ramp(0.008, 0.085, y) * ramp(0.232, 0.169, z))
    }
    if (dragon || type === 'cinderfin') {
      // The two outer claws overlap the primaries in X/Z but sit below them.
      const flight = dragon ? Math.max(ramp(0.289, 0.361, a), ramp(-0.15, -0.074, y)) : 1
      const wing = dragon
        ? flight *
          ramp(0.081, 0.164, a) *
          ramp(-0.134, -0.06, z) *
          ramp(0.165, 0.11, z) *
          ramp(-0.115, -0.029, y + 0.46 * (a - 0.18) + 0.031 * s * -1)
        : ramp(0.068, 0.163, a) * ramp(0.205, 0.045, y)
      set('Wing' + s, wing)
      set('Elbow' + s, ramp(0.14, 0.293, a) * wing)
      set('Feather' + s, ramp(0.283, 0.407, a) * wing)
      if (dragon) {
        // The tips of the lowest primaries dip below the old torso mask.
        const wingZ = ramp(-0.146, -0.104, z) * ramp(0.178, 0.126, z)
        const distal = flight * ramp(0.211, 0.285, a) * wingZ
        set('Elbow' + s, distal)
        set('Feather' + s, distal * ramp(0.281, 0.37, a))
        set('Fan' + s, distal * ramp(0.396, 0.326, a) * ramp(0.109, 0.004, y))
        set('Pinion' + s, distal * ramp(0.339, 0.431, a) * ramp(0.146, 0.034, y))
      }
      if (!dragon) {
        const tail = ramp(0.027, 0.129, y)
        set('Tail', tail)
        set('TailTip', tail * ramp(0.136, 0.25, y + 0.11 * x))
      }
    }
    if (type === 'warden') {
      const arm = ramp(0.095, 0.212, a)
      set('Mantle', ramp(0.039, -0.133, y))
      set('Head', ramp(0.165, 0.269, y))
      set('Arm' + s, arm)
      set('Hand' + s, arm * ramp(0.021, -0.114, y))
      set(
        'Crest' + s,
        arm * Math.max(ramp(0.026, -0.085, z), ramp(0.28, 0.376, a)) * ramp(-0.267, 0.015, y),
      )
    }
    if (type === 'puffcap') {
      const arm =
        ramp(0.08, 0.182, a) * ramp(-0.31, -0.21, y) * ramp(-0.037, -0.102, y) * ramp(-0.087, 0.044, z)
      set('Mantle', ramp(-0.125, -0.286, y))
      set('Arm' + s, arm)
      set('Hand' + s, arm * ramp(0.165, 0.242, a))
      set('Head', ramp(-0.123, -0.021, y))
    }
    if (type === 'hydra') {
      const l = x * 0.72 + z * 0.61
      const id = y > 0.212 || abs(l) < 0.096 ? 0 : Math.sign(l)
      const mask = ramp(-0.26, -0.14, y)
      set('Stalk' + id, mask)
      set('Neck' + id, mask * ramp(id ? -0.134 : -0.068, id ? -0.015 : 0.146, y))
      set('Head' + id, mask * ramp(id ? -0.047 : 0.123, id ? 0.023 : 0.226, y))
    }
  }
}
export function rigCreature(doc, type) {
  if (!species.includes(type)) return
  const root = doc.getRoot(),
    buffer = root.listBuffers()[0],
    scene = root.listScenes()[0]
  const model = root.listNodes().find((n) => n.getMesh())
  if (model.getSkin() || root.listMeshes().length !== 1)
    throw Error('Expected a single unskinned Meshy model')
  const skin = doc.createSkin(type),
    bones = [],
    pivots = {},
    joints = {},
    inverses = []
  const add = (name, x, y, z, parent = 'Body') => {
    const origin = pivots[parent] ?? [0, 0, 0]
    const bone = doc.createNode(name).setTranslation([x - origin[0], y - origin[1], z - origin[2]])
    ;(joints[parent] ?? scene).addChild(bone)
    pivots[name] = [x, y, z]
    joints[name] = bone
    skin.addJoint(bone)
    bones.push(name)
    inverses.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1)
  }
  const weights = anatomy(type, add)
  function accessor(t, array) {
    return doc.createAccessor().setType(t).setBuffer(buffer).setArray(array)
  }
  skin.setSkeleton(joints.Body).setInverseBindMatrices(accessor('MAT4', new Float32Array(inverses)))
  for (const prim of model.getMesh().listPrimitives()) {
    const points = prim.getAttribute('POSITION'),
      n = points.getCount(),
      m = bones.length
    const ids = new Uint16Array(n * 4),
      ws = new Float32Array(n * 4)
    const shared = new Map(),
      verts = [],
      map = []
    for (let i = 0; i < n; i++) {
      const p = points.getElement(i, []),
        hash = p.map((v) => Math.round(v * 100000)).join(',')
      if (!shared.has(hash)) {
        const w = { Body: 1 }
        weights(...p, w)
        shared.set(hash, verts.length)
        verts.push({ w: bones.map((k) => w[k] || 0), near: new Set() })
      }
      map.push(shared.get(hash))
    }
    const index = prim.getIndices()?.getArray() || Array.from({ length: n }, (_, i) => i)
    for (let i = 0; i < index.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = map[index[i + j]],
          b = map[index[i + ((j + 1) % 3)]]
        verts[a].near.add(b)
        verts[b].near.add(a)
      }
    for (let pass = 0; pass < 4; pass++) {
      for (const v of verts) {
        const next = v.w.map((x) => x * 0.45)
        for (const b of v.near)
          for (let j = 0; j < m; j++) next[j] += (verts[b].w[j] * 0.55) / v.near.size
        v.next = next
      }
      for (const v of verts) v.w = v.next
    }
    for (let i = 0; i < n; i++) {
      const w = verts[map[i]].w,
        order = w
          .map((_, j) => j)
          .sort((a, b) => w[b] - w[a])
          .slice(0, 4)
      // Preserve a rigid sole after diffusion across the ankle seam.
      if (
        chains[type] &&
        bones[order[0]].startsWith('Paw') &&
        points.getElement(i, [])[1] < (type === 'iceclaw' ? -0.245 : -0.279)
      ) {
        w[order[0]] = 1
        for (let k = 1; k < 4; k++) w[order[k]] = 0
      }
      const sum = order.reduce((s, id) => s + w[id], 0)
      order.forEach((id, k) => {
        ids[i * 4 + k] = id
        ws[i * 4 + k] = w[id] / sum
      })
    }
    prim.setAttribute('JOINTS_0', accessor('VEC4', ids)).setAttribute('WEIGHTS_0', accessor('VEC4', ws))
  }
  model.setSkin(skin)
  console.log(type, bones.length, 'joints')
}
