import { Vector3, Quaternion, Euler } from 'three'
import { smooth, lerp, clamp, turn } from '../combat.js'
import { height } from './atlas.js'
const { sin, cos, exp, hypot, min, max, abs, PI } = Math
const pair = [-1, 1]
const gate = (x, a, b, c, d) => smooth(a, b, x) * (1 - smooth(c, d, x))
const ring = (t, k) => (t <= 0 ? 0 : sin(t * k) * exp(-9 * t))
const target = new Vector3(),
  pole = new Vector3(),
  u = new Vector3(),
  l = new Vector3(),
  ref = new Vector3()
const inv = new Quaternion(),
  lower = new Quaternion(),
  tip = new Quaternion(),
  euler = new Euler()

// The contact is a vertex on the sole. Leave it in island coordinates even
// when the torso turns, the player's target changes or the camera rebases.
export function soleData(feet, joints, model, position, ids) {
  for (let i = 0; i < 4; i++) {
    const part = feet[i]
    const joint = joints['Hip' + i].position
    const toe = new Vector3().fromBufferAttribute(position, ids[i])
    part.off = toe.clone().sub(joint).sub(part.rest).sub(part.sole)
    part.x = toe.x * model.scale.x
    part.z = toe.z * model.scale.x
    part.upper = part.rest.clone().normalize()
    part.lower = part.sole.clone().normalize()
    part.a = part.rest.length()
    part.b = part.sole.length()
  }
}
function diagonal(i, crab) {
  return Number(i === 1 || i === (crab ? 3 : 2))
}
function footprint() {
  return {
    x: 0,
    z: 0,
    yaw: 0,
    fromX: 0,
    fromZ: 0,
    fromYaw: 0,
    tx: 0,
    tz: 0,
    endYaw: 0,
    init: false,
    start: -10,
    end: -10,
    amplitude: 0,
  }
}
// A diagonal trot for the boar. On the crab the two rear spikes are
// indices 0/1 and the front ones 2/3, with a shorter side-stepping beat.
function steps(obj, e, v, crab, bound, stamp) {
  obj.footfall = 0
  const g = (v.ground ??= {
    feet: obj.feet.map(footprint),
    x: e.x,
    z: e.z,
    time: v.now,
    beat: 0,
    next: v.now,
  })
  const t = v.now,
    dt = max(0, t - g.time)
  const s = sin(v.yaw),
    c = cos(v.yaw)
  const hop = hypot(e.x - g.x, e.z - g.z)
  const reset = hop > 1.2 || dt > 0.16
  const vx = dt && !reset ? (e.x - g.x) / dt : 0,
    vz = dt && !reset ? (e.z - g.z) / dt : 0
  if (dt > 0) {
    g.time = t
    g.x = e.x
    g.z = e.z
  }
  const speed = max(hypot(vx, vz), abs(v.spin) * 0.91)
  const fast = clamp((speed - 0.9) / 2.6)
  const period = crab ? lerp(0.18, 0.106, fast) : lerp(0.216, 0.124, fast)
  let error = 0
  for (let i = 0; i < 4; i++) {
    const p = g.feet[i],
      rest = obj.feet[i]
    // Bring the more widely splayed hind legs slightly underneath the hips.
    const x = rest.x * (crab ? 0.966 : 0.97)
    const z = rest.z * (crab ? 0.94 : 0.92)
    p.homeX = e.x + c * x + s * z
    p.homeZ = e.z + c * z - s * x
    if (!p.init || reset || bound !== null) {
      p.x = p.homeX
      p.z = p.homeZ
      p.yaw = v.yaw
      p.start = p.end = -10
      p.init = true
    }
    if (p.end > 0 && t >= p.end) {
      if (i < 2) obj.footfall = i ? 1 : -1
      p.x = p.tx
      p.z = p.tz
      p.yaw = p.endYaw
      p.end = -10
    }
    p.error = hypot(p.homeX - p.x, p.homeZ - p.z)
    if (p.end < 0) error = max(error, p.error)
  }
  if (bound === null && t >= g.next - 1e-6 && error > (speed > 0.3 ? 0.055 : 0.103)) {
    let side = g.beat % 2
    if (t - g.next > 0.04 || speed < 0.18) {
      let best = -1
      for (let i = 0; i < 4; i++)
        if (g.feet[i].end < 0 && g.feet[i].error > best) {
          best = g.feet[i].error
          side = diagonal(i, crab)
        }
    }
    let started = false
    for (let i = 0; i < 4; i++) {
      const p = g.feet[i],
        r = obj.feet[i]
      if (diagonal(i, crab) !== side || p.end > 0) continue
      if (speed < 0.18 && p.error < 0.07) continue
      const lag = (i >= 2 ? 1 : 0) * (crab ? 0.11 : 0.063)
      const duration = period * (crab ? 1.025 : 1.14) + clamp(p.error * 0.084 - 0.017, 0, 0.034)
      const predict = duration * 0.5 + period * (0.97 + lag)
      const yaw = v.yaw + clamp(v.spin * predict, -0.57, 0.57)
      const x = r.x * (crab ? 0.966 : 0.97),
        z = r.z * (crab ? 0.94 : 0.92)
      const mult = min(1, 5.3 / max(0.01, speed))
      p.fromX = p.x
      p.fromZ = p.z
      p.fromYaw = p.yaw
      p.tx = e.x + mult * vx * predict + x * cos(yaw) + z * sin(yaw)
      p.tz = e.z + mult * vz * predict + z * cos(yaw) - x * sin(yaw)
      p.endYaw = turn(p.yaw, yaw, 1)
      p.start = t + lag * period
      p.end = p.start + duration
      p.amplitude = (crab ? 0.114 : 0.124) + fast * (crab ? 0.025 : 0.032)
      p.amplitude *= clamp(hypot(p.tx - p.x, p.tz - p.z) / 0.36, 0.48, 1)
      started = true
    }
    if (started) {
      g.beat = side + 1
      g.next = t + period
    }
  }
  let load = 0,
    beat = 0
  for (let i = 0; i < 4; i++) {
    const p = g.feet[i]
    p.flex = p.lift = p.push = 0
    if (p.end > 0) {
      const phase = clamp((t - p.start) / (p.end - p.start))
      // Peel the toe away before translating, and brake before planting.
      const travel = clamp((phase - 0.044) / 0.912)
      const a = 0.159
      const ramp = min(travel, 1 - travel)
      const y = (ramp < a ? (ramp * ramp) / (2 * a) : ramp - a * 0.5) / (1 - a)
      const progress = phase > 0.5 ? 1 - y : y
      p.x = lerp(p.fromX, p.tx, progress)
      p.z = lerp(p.fromZ, p.tz, progress)
      p.yaw = lerp(p.fromYaw, p.endYaw, progress)
      p.flex = sin(PI * phase) ** 1.03
      p.lift = p.amplitude * p.flex
      p.push = -0.094 * sin(phase * 2 * PI) * p.flex
    }

    if (bound !== null) {
      const front = i < 2
      const flight = gate(
        bound,
        front ? -0.18 : -0.044,
        front ? 0.036 : 0.104,
        front ? 0.22 : 0.26,
        0.371,
      )
      p.lift = flight * (front ? 0.176 : 0.146)
      p.push = flight * (front ? -0.41 : 0.52)
      const sweep = flight * (front ? 0.246 : -0.23)
      p.x += s * sweep
      p.z += c * sweep
    }
    if (!crab && i < 2 && stamp) {
      p.lift += stamp * (i ? 0.153 : 0.201)
      p.push -= stamp * 0.39
    }
    beat += (diagonal(i, crab) ? -1 : 1) * p.flex * 0.5
    load += p.flex * 0.5
  }
  g.load = load
  g.roll = beat
  return g
}

function plant(obj, e, v, g, crab, dy) {
  const { joints: B, model } = obj
  const base = height(e.x, e.z) + dy + model.position.y,
    k = model.scale.x
  const c = cos(v.yaw),
    s = sin(v.yaw)
  inv.copy(B.Body.quaternion).invert()
  for (let i = 0; i < 4; i++) {
    const p = g.feet[i],
      data = obj.feet[i]
    const hip = B['Hip' + i],
      knee = B['Knee' + i],
      paw = B['Paw' + i]
    const dx = p.x - e.x,
      dz = p.z - e.z
    // The ankle counter-rotates against the knee throughout stance.
    if (!crab && (p.lastX !== p.x || p.lastZ !== p.z || p.lastYaw !== p.yaw)) {
      const u = sin(p.yaw) * 0.125,
        w = cos(p.yaw) * 0.125
      p.pitch = Math.atan((height(p.x - u, p.z - w) - height(p.x + u, p.z + w)) * 4)
      p.roll = Math.atan((height(p.x + w, p.z - u) - height(p.x - w, p.z + u)) * 4)
      p.lastX = p.x
      p.lastZ = p.z
      p.lastYaw = p.yaw
    }
    tip.setFromEuler(
      euler.set(
        p.push + (p.pitch || 0),
        p.yaw - v.yaw,
        crab ? -0.28 * Math.sign(data.x) * p.flex : p.roll,
        'YXZ',
      ),
    )
    target
      .set(dx * c - dz * s, height(p.x, p.z) - base + p.lift - 0.003, dx * s + dz * c)
      .multiplyScalar(1 / k)
      .sub(ref.copy(data.off).applyQuaternion(tip))
      .applyQuaternion(inv)
      .sub(hip.position)
    const length = max(0.0001, target.length())
    target.multiplyScalar(1 / length)
    const { a, b } = data,
      limit = (a + b) * 0.748,
      soft = a + b - limit
    // A folded hoof needs room below the bulky shoulder. Share the
    // shortening between both links near the top of the swing.
    const folded = (a + b) * (crab ? 0.738 : 0.73)
    const d =
      length > limit
        ? limit + soft * (1 - exp((limit - length) / soft))
        : length < folded
          ? folded - 0.037 * (1 - exp((length - folded) / 0.037))
          : length
    const projection = (a * a - b * b + d * d) / (2 * d)
    if (crab) pole.set(data.x, 0.55, data.z + 0.04)
    else pole.set(i % 2 ? -0.4 : 0.4, 0.16, i < 2 ? -1 : 1)
    pole.addScaledVector(target, -pole.dot(target)).normalize()
    u.copy(target)
      .multiplyScalar(projection)
      .addScaledVector(pole, Math.sqrt(max(0, a * a - projection * projection)))
    l.copy(target).multiplyScalar(d).sub(u)
    hip.quaternion.setFromUnitVectors(data.upper, u.normalize())
    lower.setFromUnitVectors(data.lower, l.normalize())
    knee.quaternion.copy(hip.quaternion).invert().multiply(lower)
    paw.quaternion.copy(lower).invert().multiply(inv).multiply(tip)
    const extension = clamp(length / d, 0.57, 1.38)
    knee.position.copy(data.rest).multiplyScalar(extension)
    paw.position.copy(data.sole).multiplyScalar(extension)
  }
}

export function groundMotion(obj, e, v, fl) {
  const B = obj.joints,
    t = v.now,
    clock = t + e.id * 0.73,
    crab = e.type === 'iceclaw'
  const age = t - (e.finish ?? -20),
    stun = v.stun
  const rush = !crab && e.bound
  const bound = rush && age > -0.18 && age < 0.38 && e.mode !== 'broken' ? age : null
  const stamp = !crab && !rush ? gate(age, -0.53, -0.226, -0.14, 0.018) : 0
  const g = steps(obj, e, v, crab, bound, stamp)
  const lean = v.lean,
    roll = v.roll,
    beat = g.roll
  let dy
  obj.group.scale.setScalar(1)
  B.Body.scale.setScalar(1)
  if (crab) {
    const double = e.attack % 2 === 1
    let twist = 0,
      raise = 0,
      slam = 0
    for (const s of pair) {
      const a = age - (double && s > 0 ? 0.52 : 0)
      const draw = gate(a, double ? -0.704 : -1.11, -0.218, -0.163, 0.025)
      const rake = gate(a, -0.171, 0.004, 0.044, 0.36)
      const tremor = ring(a - 0.022, 25)
      const fold = 0.047 * sin(clock * 3.1 + s * 1.81) + 0.087 * beat * s
      const lift =
        (s === 1 ? 0.356 : 0.224) + draw * (double ? 0.65 : 0.92) - rake * 0.15 + 0.024 * tremor + fold
      B['Pincer' + s].rotation.set(
        -lift - 0.107 * fl,
        s * (0.097 + draw * 0.43 - rake * (double ? 0.527 : 0.167)),
        s * (0.11 * draw - 0.09 * rake + 0.08 * beat),
      )
      B['Claw' + s].rotation.set(
        0.134 * draw - 0.139 * rake + 0.068 * sin(clock * 3.1 + s - 0.7),
        s * (0.061 + 0.224 * draw - 0.23 * rake),
        s * (0.28 * draw - 0.326 * rake + 0.06 * tremor),
      )
      B['Jaw' + s].rotation.set(
        0.121 + 0.18 * draw - 0.162 * rake + 0.059 * sin(clock * 3.54 + s),
        s * (0.15 * draw - 0.08 * rake),
        s * 0.18 * draw,
      )
      twist += s * (0.152 * draw - 0.265 * rake + 0.024 * tremor)
      raise += draw * 0.5
      slam += rake * 0.5
    }
    const scuttle = 0.078 * beat + 0.068 * v.bank
    dy = -0.027 + 0.017 * sin(clock * 2.68) + g.load * 0.036 + raise * 0.058 - 0.069 * slam
    B.Body.rotation.set(
      lean - 0.053 * raise + 0.09 * slam - 0.1 * fl,
      twist + 0.057 * beat,
      roll + scuttle - 0.42 * twist,
    )
  } else {
    const draw = gate(age, rush ? -0.86 : -0.69, -0.237, -0.162, 0.031) * (1 - stun)
    const thrust = gate(age, -0.16, 0.013, 0.066, 0.31) * (1 - stun)
    const landing = rush ? gate(age, 0.268, 0.395, 0.437, 0.666) : 0
    const impact = rush ? landing : thrust
    const air = rush ? gate(age, 0, 0.178, 0.21, 0.37) : 0
    const spring = ring(age - (rush ? 0.38 : 0.015), 22)
    const sway = 0.035 * sin(clock * 3.13)
    const head = 0.22 * v.graze + 0.196 * draw - 0.157 * thrust + 0.128 * impact + 0.22 * stun
    dy =
      -0.062 +
      0.014 * sin(clock * 2.34) +
      0.061 * g.load -
      0.094 * draw +
      0.149 * air -
      0.108 * impact -
      0.021 * spring +
      0.061 * stamp
    B.Body.rotation.set(
      lean + 0.102 * draw - 0.09 * thrust + 0.126 * impact + 0.052 * spring - 0.082 * fl + 0.142 * stun,
      0.049 * beat,
      roll + 0.046 * beat + 0.098 * v.bank,
    )
    B.Withers.rotation.set(
      -0.049 * g.load + 0.093 * draw + 0.06 * impact - 0.143 * stamp,
      0.064 * beat + 0.13 * v.bank,
      0.068 * beat,
    )
    B.Haunch.rotation.set(0.063 * g.load - 0.156 * draw + 0.092 * air, -0.102 * beat, 0.038 * beat)
    B.Neck.rotation.set(
      head + 0.031 * sin(clock * 2.47) - 0.049 * g.load,
      0.28 * v.bank - 0.076 * beat,
      sway,
    )
    B.Head.rotation.set(
      -0.106 * stamp - 0.166 * fl + 0.033 * cos(clock * 3.16) + 0.047 * spring + 0.04 * stun,
      0.067 * sin(clock * 1.72),
      -0.5 * sway,
    )
    B.Tail.rotation.set(
      0.067 * cos(clock * 3.1) + 0.17 * draw,
      0.31 * sin(clock * 3.8) + 0.63 * v.bank + 0.21 * beat,
      0.08 * stun,
    )
    B.TailTip.rotation.set(
      0.073 * sin(clock * 4.74),
      0.42 * sin(clock * 3.8 - 0.9) + 0.13 * beat,
      0.08 * sway,
    )
    B.Tuft.rotation.set(
      0.074 * cos(clock * 3.14) - 0.23 * impact + 0.14 * air - 0.133 * spring,
      0.13 * v.bank,
      0.107 * beat,
    )
    for (const s of pair)
      B['Ear' + s].rotation.set(
        0.093 * sin(clock * 4.1 + s) - 0.268 * thrust + 0.19 * spring,
        0.051 * beat,
        s * (0.099 * draw + 0.095 * g.load + 0.133 * fl),
      )
  }
  obj.group.position.set(e.x, height(e.x, e.z) + dy, e.z)
  obj.group.rotation.set(0, v.yaw, 0)
  plant(obj, e, v, g, crab, dy)
}
