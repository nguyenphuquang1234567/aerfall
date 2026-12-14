import { groundMotion, soleData } from './ground.js'
import { fallingRig, remember, fall } from './fall.js'
import { vael } from './vael.js'
import { Group } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { fit, paint, TAU } from '../mesh.js'
import { clamp, lerp, smooth, turn } from '../combat.js'
import { height } from './atlas.js'
import { species } from './field.js'

const { sin, cos, exp, max, min } = Math
const sides = [-1, 1]
export function actor(asset, type, root) {
  const group = new Group(),
    model = fit(clone(asset.scene), species[type].size),
    joints = {}
  group.add(model)
  root.add(group)
  group.name = 'Wild.' + type
  const tint = paint(model, 1.11)
  model.traverse((o) => {
    if (o.isBone) joints[o.name] = o
    if (!o.isMesh) return
    const mat = o.material,
      base = mat.onBeforeCompile
    mat.customProgramCacheKey = () => 'fieldSkin'
    mat.onBeforeCompile = (s) => {
      base(s)
      s.fragmentShader = s.fragmentShader.replace(
        'void main() {',
        'void main() { if(vViewPosition.z<.58) discard;',
      )
    }
  })
  const feet = []
  // Use the actual weighted sole vertices to establish neutral paw positions.
  if (joints.Knee0) {
    const mins = [Infinity, Infinity, Infinity, Infinity],
      lowest = []
    model.traverse((o) => {
      if (!o.isSkinnedMesh) return
      const { position, skinWeight, skinIndex } = o.geometry.attributes
      const slots = o.skeleton.bones.map((b) =>
        b.name.startsWith('Knee')
          ? Number(b.name.slice(4))
          : b.name.startsWith('Paw')
            ? Number(b.name.slice(3))
            : -1,
      )
      for (let i = 0; i < position.count; i++) {
        const j = slots[skinIndex.getX(i)]
        if (j < 0 || skinWeight.getX(i) < 0.55) continue
        if (position.getY(i) < mins[j]) {
          mins[j] = position.getY(i)
          lowest[j] = i
        }
      }
      for (let j = 0; j < 4; j++) {
        if (lowest[j] === undefined) throw new Error(type + ' missing foot ' + j)
        feet[j] = {
          rest: joints['Knee' + j].position.clone(),
          sole: joints['Paw' + j].position.clone(),
          clearance: mins[j] * model.scale.x + model.position.y,
        }
      }
      if (type !== 'tempest') soleData(feet, joints, model, position, lowest)
    })
  }
  return { group, tint, joints, model, feet, fall: fallingRig(model, joints, type) }
}
// Pose state belongs to an individual, not to its recycled renderer slot.
const states = new WeakMap()
function follow(e, now, t) {
  let v = states.get(e)
  if (!v || now - v.now > 0.35 || now < v.now) {
    v = {
      now,
      t,
      yaw: e.yaw,
      bank: 0,
      pace: 0,
      graze: 0,
      stun: 0,
      phase: e.id * 2.4,
      lean: 0,
      roll: 0,
      guard: 0,
      spin: 0,
      air: 0,
      airY: 0,
      wingPhase: e.id * 0.87,
      tailPhase: e.id * 0.87,
    }
    states.set(e, v)
  }
  const dt = clamp(now - v.now, 0, 0.06),
    step = 1 - exp(-dt * 12),
    k = 1 - exp(-dt * 7.4)
  v.now = now
  v.t = t
  const delta = turn(v.yaw, e.yaw, 1) - v.yaw
  const wind = e.mode === 'wind',
    speed = e.type === 'briarhog' || e.type === 'iceclaw' ? (wind ? 5.26 : 3.32) : wind ? 11 : 7.8
  if (e.boss) {
    // Closed-form critically damped turn. No overshoot when a target changes sides.
    const omega = wind ? 7.1 : 5.6,
      u = exp(-dt * omega),
      rate = clamp(v.spin - omega * delta, -26, 26)
    v.yaw += delta * (1 - u) + rate * dt * u
    v.spin = (v.spin - omega * rate * dt) * u
  } else {
    v.spin = lerp(v.spin, clamp(delta * (wind ? 15 : 10), -speed, speed), 1 - exp(-dt * 27))
    v.yaw += v.spin * dt
  }
  v.bank = lerp(v.bank, clamp(delta * (e.boss ? 0.9 : 1), -0.55, 0.55), 1 - exp(-dt * 5.2))
  v.pace = lerp(v.pace, min(e.pace, e.boss ? 14 : 6), 1 - exp(-dt * 8))
  v.air = lerp(v.air ?? 0, e.air || 0, 1 - exp(-dt * 12))
  v.airY = lerp(v.airY ?? 0, e.airY || 0, 1 - exp(-dt * 14))
  if (e.boss) {
    const wNorm = clamp(v.pace / 4.2)
    v.wingPhase = (v.wingPhase ?? 0) + dt * (1.85 + 1.05 * wNorm + 5.6 * v.air)
    v.tailPhase = (v.tailPhase ?? 0) + dt * (1.75 + 0.8 * wNorm + 2.4 * v.air)
  }
  v.stun = lerp(v.stun, +(e.mode === 'broken'), k)
  v.graze = lerp(v.graze, +(e.mode === 'graze' || e.mode === 'drink'), k)
  v.guard = lerp(v.guard, +e.guard, step)
  if (e.boss) v.phase += TAU * dt * min(3.4, v.pace / 4.6)
  const x = sin(v.yaw),
    z = cos(v.yaw),
    r = e.boss ? 1.77 : 0.59
  const slope = (a, b) =>
    clamp((height(e.x - r * a, e.z - r * b) - height(e.x + r * a, e.z + r * b)) / (2 * r), -0.37, 0.37)
  if (!e.hover) {
    v.lean = lerp(v.lean, slope(x, z), k)
    v.roll = lerp(v.roll, -slope(z, -x), k)
  }
  return v
}
function wings(B, t, w, a) {
  const beat = t * 5.23,
    amp = 0.34
  for (const s of sides) {
    const angle = (lag) => amp * sin(beat - lag) + w * 0.31 - a * 0.48
    B['Wing' + s].rotation.set(-0.06 * w, 0.083 * s * (w - a), s * angle(0))
    B['Elbow' + s].rotation.set(0.052 * sin(beat - 0.72), -0.12 * s * (w - a), s * angle(0.87) * 0.72)
    B['Feather' + s].rotation.set(0, 0.06 * s * cos(beat - 1.6), s * angle(1.64) * 0.59)
  }
}
export function animate(obj, e, t, now) {
  const v = (!e.hp && states.get(e)) || follow(e, now, t)
  if (!e.hp) {
    if (!v.frame) {
      pose(obj, e, t, now, v)
      remember(obj, v)
    }
    fall(obj, e, v, t - e.defeatedAt)
    return
  }
  pose(obj, e, t, now, v)
  remember(obj, v)
}
function pose(obj, e, t, now, v) {
  const { group, tint, joints: B } = obj
  // Contact corrections on a collapsed animal belong to that life only.
  const { grounded, bones, rest: bind } = obj.fall
  if (grounded?.relaxed) {
    for (let i = 0; i < bones.length; i++) bones[i].position.copy(bind[i])
    grounded.relaxed = false
    grounded.settled = null
  }
  const stride = clamp(v.pace / 1.35),
    rest = v.graze
  const offset = e.type === 'puffcap' && e.attack % 3 !== 2 ? 0.36 : 0
  const age = now - (e.finish ?? -10) + offset,
    duration = e.finish - e.start - offset || 1
  // Each contact passes through the same curve even when a frame crosses the release marker.
  const strength = 1 - v.stun
  const pull = strength * smooth(-duration, -0.14, age) * (1 - smooth(-0.115, 0.035, age))
  const punch = (d) => strength * smooth(-0.12, 0.046, d) * (1 - smooth(0.048, 0.39, d))
  const followHit =
    e.type === 'puffcap' && e.attack % 3 === 0
      ? punch(age - 0.66)
      : e.type === 'cinderfin'
        ? (punch(age - 0.23) + punch(age + 0.23)) * 0.48
        : 0
  const hit = punch(age) + followHit,
    settle = age > 0 ? sin(age * 13) * exp(-age * 5) * 0.17 : 0
  const flinch = t - e.hit,
    fl = sin(22 * flinch) * exp(-11 * flinch),
    stun = v.stun
  const time = now + e.id * 1.782,
    beat = sin(time * 2.8),
    breath = 0.013 * beat

  const recoil = hit + settle
  let pitch = v.lean,
    roll = v.roll,
    y = 0,
    scaleY = 1
  tint.flash.value = 0.76 * exp(-17 * flinch)
  tint.rim.value = v.guard * 1.18 + pull * 0.53
  tint.shade.value = stun * 0.34
  B.Body.rotation.set(0, 0, 0)
  B.Body.scale.set(1, 1 + breath * 0.52, 1)
  if (e.boss) {
    B.Body.scale.setScalar(1)
    vael(obj, e, v, fl)
    return
  }
  if (e.type === 'briarhog' || e.type === 'iceclaw') {
    groundMotion(obj, e, v, fl)
    return
  }
  if (e.type === 'cinderfin') {
    wings(B, time, pull, recoil)
    y = 0.17 * sin(time * 5.23 - 0.42) + 0.43 * pull - 0.22 * recoil
    roll = -0.49 * v.bank + 0.09 * beat
    pitch = -0.24 * pull + 0.32 * recoil + 0.066 * sin(time * 3.6)
    B.Tail.rotation.set(0.18 * cos(time * 3), 0.28 * sin(time * 3) + v.bank * 0.38, 0)
    B.TailTip.rotation.set(0.21 * cos(time * 3 - 0.96), 0.31 * sin(time * 3 - 0.96), 0)
  } else if (e.type === 'puffcap' || e.type === 'warden') {
    const owl = e.type === 'warden'
    y = (owl ? 0.108 : 0.139) * beat + pull * (owl ? 0.31 : 0.29) - recoil * 0.2
    pitch += 0.105 * stride - 0.126 * pull + 0.18 * recoil
    roll += -0.24 * v.bank + sin(time * 2.1) * 0.043
    B.Head.rotation.set(
      0.087 * sin(time * 2.8 - 0.72) + 0.17 * pull - 0.18 * fl,
      -0.46 * v.bank,
      0.081 * cos(time * 2),
    )
    B.Mantle.rotation.set(-0.12 * stride + 0.14 * sin(time * 2.8 - 0.81), v.bank * 0.43, 0.066 * beat)
    for (const s of sides) {
      const raised = owl ? 0.26 : 0.58
      B['Arm' + s].rotation.set(
        owl ? 0.47 * pull - 0.94 * recoil : -0.14 * hit,
        s * (-0.23 * pull + 0.14 * hit),
        s * (raised * pull + 0.093 * sin(time * 2.8 + s)),
      )
      B['Hand' + s].rotation.set(
        0.47 * pull + 0.15 * recoil,
        s * 0.28 * recoil,
        s * (0.24 * pull - 0.21 * recoil + 0.1 * beat),
      )
      if (owl)
        B['Crest' + s].rotation.set(
          -0.11 * pull,
          s * 0.23 * v.guard,
          s * (0.19 * pull + 0.15 * v.guard + 0.053 * beat),
        )
    }
  } else {
    // The three necks throw in sequence. Keep their root mass planted during each snap.
    for (const s of [-1, 0, 1]) {
      const lag = (s + 1) * 0.31,
        whip = punch(age - lag + 0.4)
      const curl = sin(time * 2.3 + s * 2)
      B['Stalk' + s].rotation.set(
        -0.18 * pull + 0.089 * whip + 0.12 * stun,
        0.133 * curl,
        0.066 * curl - 0.06 * s * pull,
      )
      B['Neck' + s].rotation.set(
        0.13 * cos(time * 2.3 + s) - 0.19 * pull + 0.27 * whip + 0.24 * stun,
        -0.15 * s - 0.2 * v.bank,
        -0.12 * curl,
      )
      B['Head' + s].rotation.set(
        0.135 * sin(time * 3 + s) - 0.23 * fl + 0.16 * whip,
        0.135 * curl - 0.23 * s,
        0.17 * cos(time * 2.5 + s),
      )
    }
    scaleY -= 0.045 * pull
  }
  group.rotation.set(pitch - 0.13 * fl + stun * 0.18, v.yaw, roll + 0.125 * stun, 'YXZ')
  group.position.set(e.x, height(e.x, e.z) + (e.hover || 0) + y, e.z)
  group.scale.set(1, scaleY, 1)
}
