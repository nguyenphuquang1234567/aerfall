import { Quaternion, Vector3, Vector4 } from 'three'
import { smooth, clamp, lerp } from '../combat.js'
import { height, terrainY } from './atlas.js'
import { solveFeet } from './vael.js'
import { vanish } from '../vanish.js'

const { sin, cos, exp, min, max, PI } = Math
const sides = [-1, 1],
  heads = [-1, 0, 1]
const up = new Vector3(0, 1, 0),
  identity = new Quaternion()
const rotation = new Quaternion(),
  offset = new Vector3(),
  probe = new Vector3()
const colors = {
  briarhog: 0xff8c36,
  iceclaw: 0x6beaff,
  puffcap: 0xff90ad,
  cinderfin: 0xff7335,
  warden: 0xffc14a,
  hydra: 0xd48aff,
  tempest: 0x79ccff,
}

const hulls = new WeakMap()
function supportVertices(geometry, type) {
  if (hulls.has(geometry)) return hulls.get(geometry)
  // Sample the skin hull in many directions, per joint. A tipping mantle or
  // wing can touch the slope before the old lowest point of the bind pose.
  const { position: p, skinIndex } = geometry.attributes
  const cells = new Map()
  const density = type === 'warden' || type === 'tempest' || type === 'briarhog' ? 16 : 10
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const key =
      skinIndex.getX(i) * 32768 +
      Math.floor((x + 0.6) * density) * 1024 +
      Math.floor((y + 0.6) * density) * 32 +
      Math.floor((z + 0.6) * density)
    let cell = cells.get(key)
    if (!cell) {
      cell = [i, i, i, i, i, i]
      cells.set(key, cell)
    }
    if (x < p.getX(cell[0])) cell[0] = i
    if (x > p.getX(cell[1])) cell[1] = i
    if (y < p.getY(cell[2])) cell[2] = i
    if (y > p.getY(cell[3])) cell[3] = i
    if (z < p.getZ(cell[4])) cell[4] = i
    if (z > p.getZ(cell[5])) cell[5] = i
  }
  const support = Uint32Array.from(new Set([...cells.values()].flat()))
  hulls.set(geometry, support)
  return support
}
// Bucket hull samples by the first joint below the trunk. This also
// separates the head from the hindquarters, and the two claws from the shell.
function contactGroups(skin, joints, support, bones) {
  const body = joints.Body
  const limbs = body.children.filter((b) => b.isBone)
  const index = skin.skeleton.bones.map((bone) => {
    while (bone !== body && bone.parent !== body) bone = bone.parent
    return limbs.indexOf(bone) + 1
  })
  const { skinIndex } = skin.geometry.attributes
  const legs = bones.map((bone) => (/^(Hip|Knee|Paw)/.test(bone.name) ? +bone.name.slice(-1) : -1))
  return {
    limbs,
    legs,
    relaxed: false,
    settled: null,
    slots: Uint8Array.from(support, (i) => index[skinIndex.getX(i)]),
    gaps: new Float32Array(limbs.length + 1),
  }
}
export function fallingRig(model, joints, type) {
  const skin = model.getObjectByProperty('isSkinnedMesh', true)
  const bones = Object.values(joints)
  const rest = bones.map((n) => n.position.clone())
  const support = supportVertices(skin.geometry, type)
  const grounded =
    type === 'briarhog' || type === 'iceclaw' ? contactGroups(skin, joints, support, bones) : null
  const sweep = grounded ? new Vector4() : null
  const fade = vanish(model, colors[type], sweep)
  return { skin, rest, bones, support, fade, grounded, sweep }
}

// Capture before a pooled slot can be assigned to a different creature.
// State is attached to the individual, and reused for its next life.
export function remember(obj, v) {
  const { bones, fade } = obj.fall
  const frame = (v.frame ??= new Float32Array(bones.length * 7 + 8))
  for (let i = 0; i < bones.length; i++) {
    bones[i].quaternion.toArray(frame, i * 7)
    bones[i].position.toArray(frame, i * 7 + 4)
  }
  obj.group.quaternion.toArray(frame, bones.length * 7)
  frame[bones.length * 7 + 4] = obj.group.position.y
  frame[bones.length * 7 + 5] = obj.group.scale.y
  frame[bones.length * 7 + 6] = obj.joints.Body.scale.y
  fade.value = 0
}
const pulse = (t, a, b, c) => smooth(a, b, t) * (1 - smooth(b, c, t))
const wobble = (t, f) => (t > 0 ? sin(t * f) * exp(-9 * t) : 0)
// Local hip/knee/ankle angles fitted to the four individual Meshy limbs.
// The meshes start in asymmetric stances. Mirroring one side leaves one
// hoof (or the tip of one ice leg) bearing the weight of the entire body.
const boarLegs = [
  [0.293, 0.168, -1.04, -0.324, -0.424, 0],
  [0.497, -0.273, -0.968, 0.335, -0.265, 0],
  [0.162, 0.242, 0.654, 0.199, 0.619, 0],
  [0.336, -0.277, 0.788, -0.241, 0.665, 0],
]
const crabLegs = [
  [0.143, -0.296, 0.153, -0.47, 0.08, 0.12],
  [0.242, 0.295, 0.143, 0.393, 0.08, -0.208],
  [0.129, 0.272, 0.142, 0.455, 0.08, -0.128],
  [-0.069, -0.239, -0.089, -0.494, 0.08, 0.064],
]
function fold(B, legs) {
  for (let i = 0; i < 4; i++) {
    const [hx, hz, kx, kz, ax, az] = legs[i]
    B['Hip' + i].rotation.set(hx, 0, hz)
    B['Knee' + i].rotation.set(kx, 0, kz)
    B['Paw' + i].rotation.set(ax, 0, az)
  }
}
function slump(B, crab, t, hit, side, back) {
  // End the residual motion before the dissolve. Tilt around the trunk,
  // keeping the root under it rather than orbiting around a ground pivot.
  const weight = smooth(0.165, hit, t)
  const recoil = wobble(t - hit, 27) * (1 - smooth(hit + 0.1, hit + 0.34, t))
  const give = pulse(t, 0.15, 0.315, hit)
  if (crab) {
    fold(B, crabLegs)
    B.Body.rotation.set(
      -0.052 * weight - 0.048 * back + 0.024 * give,
      0,
      0.005 * weight + side * 0.037 * give,
    )
    // Pincers recoil, open out, then land a few frames apart.
    for (const s of sides) {
      const release = smooth(0.135, hit + (s === side ? 0.085 : 0), t)
      const wide = pulse(t, 0.055, 0.284, hit + 0.137)
      B['Pincer' + s].rotation.set(
        (s < 0 ? -0.614 : -0.525) - 0.36 * wide + 0.013 * recoil,
        s * (0.51 * release + 0.16 * wide),
        s * (s < 0 ? 0.659 : 0.722) * release,
      )
      B['Claw' + s].rotation.set(
        (s < 0 ? -0.228 : -0.34) * release - 0.112 * wide,
        -0.18 * s * release,
        s * (0.32 * wide - (s < 0 ? 0.198 : 0.176) * release),
      )
      B['Jaw' + s].rotation.set(
        (s < 0 ? 0.008 : 0.068) * release + 0.24 * wide,
        0.03 * s * release,
        0.1 * s * release,
      )
    }
    return 1 - 0.056 * weight - 0.044 * recoil
  }
  const front = smooth(0.065, hit - 0.101, t)
  const rear = smooth(0.203, hit, t)
  const head = smooth(0.24, hit + 0.066, t)
  const trail = smooth(0.273, hit + 0.165, t)
  fold(B, boarLegs)
  B.Body.rotation.set(
    -0.028 * weight - 0.057 * back + 0.125 * give,
    0,
    0.012 * weight + 0.048 * side * give,
  )
  B.Withers.rotation.set(0.025 * front + 0.043 * give, 0.084 * side * give, 0)
  B.Haunch.rotation.set(-0.45 * rear, 0, -0.06 * rear)
  B.Neck.rotation.set(
    (side > 0 ? 0.354 : 0.223) * head - 0.151 * back - 0.031 * recoil,
    0.42 * side * head,
    (side > 0 ? 0.091 : -0.045) * head,
  )
  B.Head.rotation.set(
    (side > 0 ? 0.221 : 0.148) * head,
    0.17 * side * head,
    (side > 0 ? 0.414 : -0.358) * head,
  )
  B.Tail.rotation.set(-0.13 * trail + 0.56 * give, 0.19 * side * give, -0.05 * trail)
  B.TailTip.rotation.set(-0.26 * trail, -0.18 * trail - 0.26 * side * recoil, 0)
  B.Tuft.rotation.x = -0.2 * give + 0.18 * recoil
  for (const s of sides) B['Ear' + s].rotation.z = s * (0.31 * head + 0.17 * recoil)
  return 1 - 0.09 * weight - 0.032 * recoil
}
export function fall(obj, e, v, elapsed) {
  const { group, tint, joints: B } = obj
  const { bones, rest, skin, support, fade, grounded, sweep } = obj.fall
  const duration = e.fallDuration,
    t = max(0, elapsed),
    frame = v.frame
  const hit = e.landing,
    slow = e.boss ? 1.6 : e.elite ? 1.2 : 1
  const j = bones.length * 7
  const blend = smooth(0, 0.235 * slow, t)
  const side = e.fallSide
  const back = pulse(t, 0, 0.133 * slow, 0.41 * slow)
  const drop = smooth(0.132 * slow, hit, t)
  const inertia = wobble(t - hit, 22)
  const late = smooth(hit - 0.084, hit + 0.295 * slow, t)
  fade.value = smooth(duration - (e.boss ? 1.19 : 0.65), duration, t)
  tint.flash.value = 0.34 * exp(-14 * t)
  tint.rim.value = 0.16 * back + 0.29 * sin(fade.value * PI)
  tint.shade.value = 0.21 * drop
  if (grounded) {
    // The remainder is a material dissolve. Reuse the resting pose only
    // while this render slot still belongs to the same individual.
    const still = t >= hit + 0.34
    if (still && grounded.settled === v) return
    grounded.settled = still ? v : null
    grounded.relaxed = true
  }
  const drift = grounded ? 0.082 * smooth(0, 0.24, t) + 0.029 * back : 0.17 * back + 0.107 * drop
  let compression = 1
  let pitch = 0,
    roll = 0,
    yaw = 0,
    air = 0
  for (let i = 0; i < bones.length; i++) {
    bones[i].position.copy(rest[i])
    bones[i].quaternion.identity()
    bones[i].scale.setScalar(1)
  }
  switch (e.type) {
    case 'briarhog':
    case 'iceclaw': {
      compression = slump(B, e.type === 'iceclaw', t, hit, side, back)
      break
    }
    case 'puffcap':
    case 'warden': {
      const owl = e.type === 'warden'
      air = (e.hover + 0.16 * back) * (1 - smooth(0.105, hit, t) ** 1.56) + max(0, inertia) * 0.137
      pitch = -0.19 * back + (owl ? 1.31 : 0.41) * drop + (owl ? 0.29 : 0.18) * late - 0.106 * inertia
      roll = side * ((owl ? 0.31 : 0.92) * drop + 0.13 * inertia)
      yaw = (owl ? 0.21 : 1.28) * side * drop
      B.Head.rotation.set(-0.23 * back + 0.44 * late, 0.21 * side * drop, 0.14 * side * late)
      B.Mantle.rotation.set(0.19 * back - 0.36 * drop, 0.09 * side * late, 0.16 * inertia)
      for (const s of sides) {
        const lag = smooth(0.19 + s * 0.066, hit + 0.147 + s * 0.079, t)
        B['Arm' + s].rotation.set(0.63 * lag, -0.18 * s * drop, s * (0.57 * back - 0.38 * lag))
        B['Hand' + s].rotation.set(0.27 * drop + 0.26 * inertia, 0.18 * s * late, -0.46 * s * late)
        if (owl) B['Crest' + s].rotation.set(-0.29 * lag, s * 0.31 * lag, s * (0.22 * back - 0.39 * late))
      }
      break
    }
    case 'cinderfin': {
      const diving = clamp((t - 0.115) / (hit - 0.115))
      air = (1 - diving * diving) * e.hover + 0.136 * back + max(0, inertia) * 0.13
      pitch = -0.23 * back + 0.49 * drop - 0.32 * late
      roll = side * (0.53 * drop + 0.11 * inertia - 0.37 * late)
      yaw = side * 0.82 * drop
      for (const s of sides) {
        const wing = smooth(0.16 + 0.071 * s, hit + 0.033 * s, t)
        B['Wing' + s].rotation.set(
          0.084 * wing,
          s * 0.56 * wing,
          s * (0.46 * back - 0.26 * wing + 0.08 * inertia),
        )
        B['Elbow' + s].rotation.set(0.11 * late, s * 0.44 * wing, s * (0.17 * back - 0.11 * late))
        B['Feather' + s].rotation.z = s * (0.19 * inertia - 0.31 * late)
      }
      B.Tail.rotation.set(-0.32 * drop + 0.44 * late, -0.37 * side * drop, 0)
      B.TailTip.rotation.y = 0.41 * side * late
      break
    }
    case 'hydra': {
      for (const s of heads) {
        const d = s === 0 ? 0.22 : s === side ? 0 : 0.127
        const wilt = smooth(0.12 + d, 0.76 + d, t),
          bow = smooth(0.24 + d, 1.03 + d, t)
        B['Stalk' + s].rotation.set(0.48 * wilt - 0.17 * back, 0.26 * s * wilt, -s * 0.59 * wilt)
        B['Neck' + s].rotation.set(0.63 * bow - 0.14 * back, s * 0.26 * bow, -s * 0.44 * bow)
        B['Head' + s].rotation.set(
          0.44 * bow + 0.14 * wobble(t - 0.8 - d, 18),
          -0.21 * s * bow,
          0.22 * side * bow,
        )
      }
      roll = side * 0.054 * drop
      break
    }
    case 'tempest': {
      const brace = smooth(0.29, 0.861, t)
      const sink = smooth(0.69, 1.33, t)
      const slump = smooth(0.91, 1.52, t)
      // Fold the forelegs first and follow with the haunches. Keep each
      // ankle low as the centre of mass descends between the four paws.
      const weight = 0.16 + 0.49 * brace + 0.81 * sink + 0.067 * inertia
      B.Body.rotation.set(
        0.147 * brace - 0.124 * sink + 0.027 * inertia,
        0.042 * side * slump,
        0.038 * side * slump,
      )
      solveFeet(obj, e, v, -weight, 0, 0.19 * brace, weight / 1.46)
      B.Chest.rotation.set(
        -0.131 * back + 0.168 * brace + 0.037 * inertia,
        -0.082 * side * brace,
        0.072 * side * drop,
      )
      B.Neck.rotation.set(-0.211 * back + 0.339 * slump, 0.176 * side * slump, 0.17 * side * late)
      B.Head.rotation.set(-0.094 * back + 0.184 * late, 0.131 * side * late, 0.117 * inertia)
      B.Tail.rotation.set(
        -0.074 * back + 0.068 * sink,
        0.228 * side * brace,
        0.113 + 0.193 * drop - (side > 0 ? 0.121 : 0.022) * late,
      )
      B.TailTip.rotation.set(0.19 * sink, -0.16 * side * sink, 0.105 * late)
      B.Curl.rotation.y = -0.39 * late
      B.Plume.rotation.z = 0.31 * smooth(1.4, 2.1, t)
      for (const s of sides) {
        const lag = 0.096 * s * side
        const fold = smooth(0.29 + lag, 1.26 + lag, t),
          sag = smooth(0.71 + lag, 1.52 + lag, t)
        const settle = s === side ? smooth(1.01 + lag, 1.76 + lag, t) : 0
        B['Wing' + s].rotation.set(
          -0.13 * fold,
          s * (0.08 + 0.62 * fold),
          s * (0.27 * back + 0.128 + 0.206 * fold - 0.082 * settle),
        )
        B['Elbow' + s].rotation.set(
          -0.12 * fold,
          s * (0.14 + 0.37 * sag),
          s * (0.12 * back - 0.073 * sag - 0.154 * settle),
        )
        B['Feather' + s].rotation.set(0.166 * sag, -s * 0.52 * sag, s * (0.22 * fold - 0.23 * sag))
        B['Pinion' + s].rotation.z = s * (0.18 * late + 0.096 * wobble(t - 1.46, 16))
        B['Fan' + s].rotation.x = -0.17 * sag
        B['Mane' + s].rotation.set(0.22 * late, 0, -s * 0.19 * late)
      }
      pitch = -v.lean
      roll = -v.roll
      break
    }
  }
  // Blend each leg directly from the last walk or attack pose. Passing
  // through a straight bind leg can lift the torso during a collapse.
  for (let i = 0; i < bones.length; i++) {
    const foot = grounded ? grounded.legs[i] : -1
    let k = blend
    if (foot >= 0) {
      if (e.type === 'iceclaw') k = smooth(0.073 + 0.012 * foot, hit, t)
      else k = foot < 2 ? smooth(0.048, hit - 0.085, t) : smooth(0.092, hit, t)
    }
    bones[i].quaternion.slerp(rotation.fromArray(frame, i * 7), 1 - k)
    bones[i].position.lerp(offset.fromArray(frame, i * 7 + 4), 1 - k)
  }
  B.Body.scale.y = lerp(frame[j + 6], compression, blend)
  group.scale.set(1, lerp(frame[j + 5], 1, blend), 1)
  if (grounded) {
    // Sample the slope even if the creature died on its first frame.
    const dx = sin(v.yaw) * 0.87,
      dz = cos(v.yaw) * 0.87
    const grade = (u, w) => (terrainY(e.x + u, e.z + w) - terrainY(e.x - u, e.z - w)) / 1.74
    rotation.setFromUnitVectors(up, offset.set(-grade(dz, -dx), 1, -grade(dx, dz)).normalize())
    // Measure the dissolve plane along the grade in the local skin space.
    const crab = e.type === 'iceclaw'
    const span = crab ? 0.85 : 1.05
    const dir = -obj.model.scale.x / span
    sweep.set(offset.x * dir, offset.y * dir, offset.z * dir, 1 - (crab ? 0.246 : 0.418) / span)
    rotation.slerp(identity, 1 - blend)
    B.Body.quaternion.premultiply(rotation)
    group.rotation.set(0, v.yaw, 0)
  } else group.rotation.set(pitch + v.lean, v.yaw + yaw, roll + v.roll, 'YXZ')
  group.quaternion.slerp(rotation.fromArray(frame, j), 1 - blend)
  const x = e.x - sin(v.yaw) * drift,
    z = e.z - cos(v.yaw) * drift
  group.position.set(x, height(x, z), z)
  // SkinnedMesh refreshes its inverse bind only in updateMatrixWorld.
  group.parent.updateWorldMatrix(true, false)
  group.updateMatrixWorld(true)
  const origin = group.matrixWorld.elements
  let lowest = 1e4
  const gaps = grounded?.gaps
  if (gaps) gaps.fill(1e4)
  const surface = grounded ? terrainY : height
  for (let i = 0; i < support.length; i++) {
    skin.getVertexPosition(support[i], probe).applyMatrix4(skin.matrixWorld)
    const y = probe.y - origin[13] + group.position.y
    const gap = y - surface(probe.x - origin[12] + x, probe.z - origin[14] + z)
    lowest = min(lowest, gap)
    if (gaps) {
      const slot = grounded.slots[i]
      gaps[slot] = min(gaps[slot], gap)
    }
  }
  if (grounded && t > hit - 0.11) {
    // Once the belly bears the weight, let the relaxed limbs conform to
    // local bumps. A lone raised foot must never prop the torso up again.
    const load = smooth(hit - 0.11, hit + 0.032, t)
    const base = min(gaps[0], lowest + 0.22)
    offset.copy(up).applyQuaternion(rotation.copy(B.Body.quaternion).invert()).divide(B.Body.scale)
    for (let i = 0; i < grounded.limbs.length; i++) {
      const dy = clamp(base - gaps[i + 1], -0.19, 0.22)
      grounded.limbs[i].position.addScaledVector(offset, (dy * load) / obj.model.scale.x)
    }
    lowest = lerp(lowest, base, load)
  }
  group.position.y = lerp(
    frame[j + 4],
    group.position.y - lowest + air - (grounded ? 0.007 : 0.012),
    grounded ? smooth(0, 0.081, t) : blend,
  )
}
