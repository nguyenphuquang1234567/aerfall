import { Quaternion, Vector3 } from 'three'
import { prepareCurves, sampleCurve } from '../curves.js'
import { clamp, smooth, lerp } from '../combat.js'
import { height } from './atlas.js'

const { cos, sin, sqrt, PI, max, min, exp, hypot } = Math
const sides = [-1, 1]
const gate = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const rest = [0, 0, 0, 0, 0, 0, 0, 0, 0]
// Time relative to first impact. Body height in metres, chest pitch, neck,
// wing elevation and sweep, shoulders, forepaw lift, reach and chest twist.
// The three attacks transfer weight through different pairs of legs.
const stomp = [
  [-1.52, rest],
  [-1.19, [-0.34, 0.12, 0.13, -0.042, 0.17, -0.04, 0, 0, -0.13]],
  [-0.84, [-0.21, 0.014, -0.07, 0.11, 0.29, -0.072, 0.08, -0.08, -0.18]],
  [-0.43, [0.056, -0.216, -0.18, 0.362, 0.12, 0.032, 0.83, -0.46, -0.069]],
  [-0.214, [0.039, -0.233, -0.153, 0.396, 0.04, 0.057, 1.02, -0.52, 0.016]],
  [-0.14, [-0.052, -0.173, -0.118, 0.369, -0.026, 0.06, 0.91, -0.33, 0.046]],
  [0.022, [-0.47, 0.153, 0.182, 0.048, -0.29, 0.03, 0, 0.19, 0.112]],
  [0.136, [-0.62, 0.207, 0.174, -0.021, -0.293, -0.019, 0, 0.164, 0.131]],
  [0.39, [-0.27, 0.067, -0.018, 0.095, -0.114, -0.053, 0, 0.085, 0.086]],
  [0.72, [-0.139, -0.022, 0.042, 0.035, 0.069, 0.013, 0, 0, 0.042]],
  [1.17, rest],
]
const mantle = [
  [-1.48, rest],
  [-1.07, [-0.11, -0.036, 0.071, 0.16, -0.12, 0.063, 0, 0, 0.14]],
  [-0.57, [-0.43, 0.135, 0.216, 0.019, -0.48, -0.057, 0.11, -0.26, -0.132]],
  [-0.228, [-0.48, 0.16, 0.146, -0.038, -0.55, -0.078, 0.12, -0.24, -0.234]],
  [-0.122, [-0.436, 0.082, 0.052, 0.036, -0.508, -0.036, 0.09, -0.207, -0.173]],
  [0.048, [-0.044, -0.135, -0.267, 0.276, 0.061, 0.042, 0, 0.008, 0.171]],
  [0.28, [-0.015, -0.097, -0.16, 0.358, 0.174, 0.061, 0, 0, 0.204]],
  [0.53, [-0.152, 0.014, 0.014, 0.17, 0.258, 0.009, 0, 0, 0.089]],
  [0.96, rest],
]
const shower = [
  [-1.36, rest],
  [-1.02, [-0.296, 0.057, -0.04, 0.12, 0.131, -0.04, 0, 0, -0.061]],
  [-0.67, [-0.106, -0.15, -0.143, 0.294, 0.254, -0.077, 0.34, -0.28, -0.214]],
  [-0.34, [-0.142, -0.077, 0.06, 0.216, 0.089, -0.016, 0.15, -0.041, -0.041]],
  [0.136, [-0.264, 0.045, 0.084, 0.029, -0.16, 0.066, 0, 0.087, 0.192]],
  [0.7, rest],
]
prepareCurves({ stomp, mantle, shower })
const pose = new Float32Array(9),
  delayed = new Float32Array(9)
const a = new Vector3(),
  b = new Vector3(),
  goal = new Vector3(),
  bend = new Vector3(),
  pole = new Vector3()
const local = new Quaternion(),
  inv = new Quaternion(),
  axis = new Vector3(0, 1, 0)

// The contact target lives in island coordinates, unaffected by targeting or
// camera rebases. Only a paw in swing changes its footprint.
export function solveFeet(obj, e, v, dy, lift, reach, fold = 0) {
  const B = obj.joints,
    scale = obj.model.scale.x,
    baseY = height(e.x, e.z)
  const stride = clamp(v.pace / 2.1),
    s = sin(v.yaw),
    c = cos(v.yaw)
  if (!v.feet)
    v.feet = obj.feet.map(() => ({
      plant: new Vector3(),
      start: new Vector3(),
      end: new Vector3(),
      active: false,
      init: false,
    }))
  const previous = v.lastFeet ?? v.now
  v.lastFeet = v.now
  const dt = clamp(v.now - previous, 0, 0.06)
  inv.copy(B.Body.quaternion).invert()
  for (let i = 0; i < 4; i++) {
    const upper = B['Hip' + i],
      knee = B['Knee' + i],
      paw = B['Paw' + i],
      foot = v.feet[i],
      { rest, sole, clearance } = obj.feet[i]
    const x = (upper.position.x + rest.x + sole.x) * scale,
      z = (upper.position.z + rest.z + sole.z) * scale
    const tx = e.x + x * c + z * s,
      tz = e.z + z * c - x * s
    if (!foot.init || fold) {
      foot.plant.set(tx, 0, tz)
      foot.init = true
      foot.active = false
    }
    const error = hypot(foot.plant.x - tx, foot.plant.z - tz)
    const turn = clamp(Math.abs(v.spin) * 0.46)
    const urgency = max(turn, stride)
    const front = i < 2,
      delay = i % 2 ? 0.067 : 0
    const raised = front ? lift * (i === 0 ? 0.95 : 0.71) : 0
    if (
      !foot.active &&
      error > 0.25 + (i === 0 || i === 3 ? 0.105 : 0.242) * urgency &&
      (!v.feet[i ^ 1].active || error > 0.84)
    ) {
      foot.start.copy(foot.plant)
      const anticipation = 0.205 * urgency
      const lead = clamp(v.spin * anticipation, -0.17, 0.17)
      foot.end.set(
        tx + (e.pace ? e.vx : 0) * anticipation + (z * c - x * s) * lead,
        0,
        tz + (e.pace ? e.vz : 0) * anticipation - (x * c + z * s) * lead,
      )
      foot.elapsed = 0
      foot.duration = 0.32 - 0.102 * urgency + delay * 0.34
      foot.active = true
      foot.height = 0.14 + 0.25 * urgency
    }
    let flex = 0
    if (foot.active) {
      foot.elapsed += dt
      const u = clamp(foot.elapsed / foot.duration)
      flex = sin(PI * u) ** 2
      foot.plant.lerpVectors(foot.start, foot.end, smooth(0, 1, u))
      if (u >= 1) foot.active = false
    }
    const dx = foot.plant.x - e.x,
      dz = foot.plant.z - e.z
    const slope = clamp(height(foot.plant.x, foot.plant.z) - baseY, -0.68, 0.68)
    goal.set(
      (dx * c - dz * s + (i % 2 ? -1 : 1) * fold * 0.167) / scale,
      upper.position.y +
        rest.y +
        sole.y +
        (slope - clearance + (foot.height || 0) * flex + raised - dy) / scale,
      (dx * s + dz * c + (front ? reach : -0.218 * fold)) / scale,
    )
    goal.applyQuaternion(inv).sub(upper.position)
    const len = max(0.001, goal.length())
    goal.multiplyScalar(1 / len)
    // Two segment IK with an outward pole. A soft limit near extension
    // prevents knee snaps and keeps the ankle oriented independently.
    const L = rest.length(),
      R = sole.length(),
      limit = (L + R) * 0.895,
      buffer = L + R - limit
    const d =
      len > limit ? limit + buffer * (1 - exp((limit - len) / buffer)) : max(Math.abs(L - R) + 0.001, len)
    const root = (d * d + L * L - R * R) / (2 * d)
    pole.set(i % 2 ? -0.43 : 0.43, 0.1 + (i === 2 ? 0.37 * fold : 0), front ? 1 : -1)
    bend.copy(pole).addScaledVector(goal, -pole.dot(goal)).normalize()
    a.copy(goal)
      .multiplyScalar(root)
      .addScaledVector(bend, sqrt(max(0, L * L - root * root)))
    b.copy(goal).multiplyScalar(d).sub(a)
    upper.quaternion.setFromUnitVectors(pole.copy(rest).normalize(), a.normalize())
    local.setFromUnitVectors(pole.copy(sole).normalize(), b.normalize())
    knee.quaternion.copy(upper.quaternion).invert().multiply(local)
    paw.quaternion.copy(local).invert().multiply(inv)
    paw.rotateX(-0.25 * flex + 0.38 * raised)
    paw.rotateOnWorldAxis(axis, 0.062 * flex * (i % 2 ? -1 : 1))
    // Permit a small amount of stretch during the last part of stance.
    const extend = clamp(len / d, 0.86, 1.2)
    knee.position.copy(rest).multiplyScalar(extend)
    paw.position.copy(sole).multiplyScalar(extend)
  }
}

export function vael(obj, e, v, fl) {
  const B = obj.joints,
    t = v.now,
    clock = t + e.id * 0.87
  const w = clamp(v.pace / 2.1),
    stride = v.phase
  const cycle = sin(clock * 1.77),
    rise = sin(clock * 1.77 - 0.66)
  const age = t - (e.castAt ?? -20),
    attack = e.castType
  const track = attack === 1 ? mantle : attack === 2 ? shower : stomp
  sampleCurve(track, age, pose)
  const change = gate(t - (e.phaseAt ?? -20), 0, 0.26, 0.35, 1.17)
  let bark = 0,
    scan = 0,
    spread = 0
  if (attack === 1) {
    const hits = e.castPhase === 3 ? 2 : 1
    for (let i = 1; i <= hits; i++) {
      const z = age - (i === 1 ? 1.21 : 2.62)
      const ready = gate(z, -0.62, -0.23, -0.158, 0.071)
      const snap = gate(z, -0.166, 0.048, 0.096, 0.57)
      pose[0] += -0.29 * snap - 0.18 * ready
      pose[1] += 0.124 * snap - 0.091 * ready
      pose[2] += 0.16 * snap - 0.21 * ready
      pose[3] += 0.24 * ready - 0.034 * snap
      pose[4] += 0.24 * ready - 0.29 * snap
      pose[5] += (0.085 * ready - 0.05 * snap) * (i % 2 ? 1 : -1)
      pose[8] += (0.17 * ready - 0.13 * snap) * (i % 2 ? 1 : -1)
    }
  } else if (attack === 2) {
    const n = e.castPhase * 2 + 1
    for (let j = 0; j < n; j++) {
      const z = age + 0.64 - j * 0.28
      bark += gate(z, -0.134, 0.029, 0.045, 0.19)
      scan += (j - e.castPhase) * 0.13 * gate(z, -0.29, -0.052, 0.09, 0.33)
      spread += gate(z, -0.23, -0.112, 0.06, 0.315)
    }
    if (e.castPhase >= 2) {
      const z = age - 1.58
      const cast = gate(z, -0.38, -0.092, -0.058, 0.26)
      pose[3] += 0.247 * cast
      pose[2] -= 0.18 * cast
      pose[0] -= 0.21 * gate(z, -0.12, 0.09, 0.18, 0.6)
    }
  }
  const [lower, pitch, neck, lid, sweep, roll, lift, reach, twist] = pose
  const dy = -0.132 + 0.053 * cycle + lower + 0.065 * w * cos(stride * 2 - 0.35) - 0.068 * change
  obj.group.position.set(e.x, height(e.x, e.z) + dy, e.z)
  obj.group.rotation.set(0, v.yaw, 0)
  obj.group.scale.setScalar(1)
  B.Body.rotation.set(
    0.38 * v.lean + 0.017 * rise + 0.026 * pitch + 0.019 * w * cos(stride * 2),
    0.043 * w * sin(stride) + twist * 0.15,
    0.34 * v.roll + 0.034 * w * sin(stride) + roll * 0.34,
  )
  B.Chest.rotation.set(
    pitch - 0.047 * fl - 0.024 * cycle - 0.11 * change,
    twist - 0.063 * v.bank,
    roll - 0.091 * v.bank + 0.014 * sin(clock * 1.36),
  )
  B.Neck.rotation.set(
    neck + 0.034 * rise + 0.11 * bark - 0.182 * change,
    scan + v.bank * 0.43 + 0.06 * sin(clock * 1.12),
    -0.33 * roll + 0.038 * sin(clock * 1.6),
  )
  B.Head.rotation.set(
    -0.057 * fl + 0.029 * sin(clock * 1.92 - 1.49) + 0.063 * bark - 0.24 * pitch,
    0.074 * sin(clock * 0.92 - 0.7) - 0.36 * twist + 0.16 * v.bank,
    -0.046 * rise - 0.25 * roll,
  )
  const lash = 0.27 * sin(clock * 1.61) - 0.37 * v.bank - 0.25 * twist
  B.Tail.rotation.set(-0.105 + 0.041 * rise, lash * 0.56, 0.132 + 0.041 * cycle - 0.195 * lower)
  B.TailTip.rotation.set(
    0.053 * cos(clock * 1.61 - 0.57),
    0.156 * sin(clock * 1.61 - 0.69) + 0.23 * twist,
    0.074 + 0.036 * rise,
  )
  B.Curl.rotation.set(0.109 * sin(clock * 1.61 - 1.05), -0.226 * cos(clock * 1.26 - 0.44), 0.109 * rise)
  B.Plume.rotation.set(
    0.21 * cos(clock * 1.61 - 1.66),
    0.23 * sin(clock * 1.42 - 1.62),
    -0.151 * cos(clock * 1.5 - 0.55),
  )
  for (const side of sides) {
    const time = clock * 1.77 + side * 0.29
    const lag = 0.096 + 0.028 * side
    sampleCurve(track, age - lag, delayed)
    const hinge = 0.047 * sin(time - 0.27) + lid + 0.13 * change + 0.024 * spread
    const elbow = lerp(lid, delayed[3], 0.64)
    const sail = lerp(sweep, delayed[4], 0.61)
    B['Wing' + side].rotation.set(
      -0.087 * cycle - 0.083 * lid,
      side * (sweep + 0.12 + 0.041 * cos(time)),
      side * (0.085 + hinge - 0.137 * lower) - 0.11 * v.bank,
    )
    B['Elbow' + side].rotation.set(
      0.051 * rise + 0.19 * elbow,
      side * (0.085 + 0.51 * sail + 0.09 * change),
      side * (0.051 + 0.042 * sin(time - 1.07) + elbow * 0.46),
    )
    sampleCurve(track, age - lag * 1.81, delayed)
    B['Feather' + side].rotation.set(
      -0.08 * sin(time - 1.43),
      side * (0.091 - 0.32 * sail),
      side * (0.084 + 0.06 * sin(time - 1.64) + 0.37 * delayed[3] - 0.19 * elbow),
    )
    B['Fan' + side].rotation.set(
      0.138 * sin(time - 1.17) - 0.41 * elbow,
      side * (0.04 + 0.21 * sail),
      side * (0.115 + 0.067 * sin(time - 1.61)),
    )
    B['Pinion' + side].rotation.set(
      0.087 * sin(time - 2.03),
      side * (0.083 * cos(time - 2.19) - 0.21 * delayed[4]),
      side * (0.044 + 0.104 * sin(time - 2.09) + 0.28 * (delayed[3] - lid)),
    )
    B['Mane' + side].rotation.set(
      0.083 * sin(time - 1.24) - 0.35 * neck,
      0.09 * side * rise,
      0.074 * side * cos(time - 0.77) + 0.068 * fl,
    )
  }
  solveFeet(obj, e, v, dy, lift, reach)
  obj.tint.rim.value = 0.46 * max(0, lid) + 0.36 * change + 0.12 * bark
}
