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
  const air = v.air || 0,
    swoopU = e.swoopU ?? 1
  const stride = clamp(v.pace / 4.2),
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
  // Tuck limbs cleanly in flight, then extend front paws to brace before touchdown.
  const brace = air * smooth(0.68, 0.96, swoopU)
  const tuck = air * (1 - smooth(0.7, 0.95, swoopU))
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
    if (!foot.init || fold || air > 0.08) {
      foot.plant.set(tx, 0, tz)
      foot.init = true
      foot.active = false
    }
    const error = hypot(foot.plant.x - tx, foot.plant.z - tz)
    const turn = clamp(Math.abs(v.spin) * 0.42)
    const urgency = max(turn, stride)
    const front = i < 2
    // Diagonal gait coupling: [0,3] vs [1,2] prevents crippled single-leg shuffling.
    const diagPair = i === 0 || i === 3 ? 0 : 1
    const otherSameEnd = v.feet[i ^ 1].active
    const otherSideSamePair = v.feet[3 - i].active
    const threshold = (0.42 + 0.36 * urgency) * (otherSideSamePair ? 0.72 : 1)
    const raised = front ? lift * (i === 0 ? 0.95 : 0.71) : 0
    if (air <= 0.08 && !foot.active && error > threshold && (!otherSameEnd || error > 1.25)) {
      foot.start.copy(foot.plant)
      const anticipation = 0.24 + 0.14 * urgency
      const lead = clamp(v.spin * anticipation, -0.22, 0.22)
      foot.end.set(
        tx + (e.pace ? e.vx : 0) * anticipation + (z * c - x * s) * lead,
        0,
        tz + (e.pace ? e.vz : 0) * anticipation - (x * c + z * s) * lead,
      )
      foot.elapsed = 0
      foot.duration = 0.36 - 0.14 * urgency + diagPair * 0.025
      foot.active = true
      foot.height = 0.24 + 0.42 * urgency
    }
    let flex = 0
    if (foot.active) {
      foot.elapsed += dt
      const u = clamp(foot.elapsed / foot.duration)
      flex = sin(PI * u) ** 1.65
      foot.plant.lerpVectors(foot.start, foot.end, smooth(0, 1, u))
      if (u >= 1) foot.active = false
    }
    const dx = foot.plant.x - e.x,
      dz = foot.plant.z - e.z
    const slope = air > 0.08 ? 0 : clamp(height(foot.plant.x, foot.plant.z) - baseY, -0.68, 0.68)
    const tuckLift = tuck * (front ? 1.15 : 1.05) + brace * (front ? 0.28 : 0.45)
    const tuckFore = tuck * (front ? -0.45 : -0.75) + brace * (front ? 0.85 : -0.35)
    goal.set(
      (dx * c - dz * s + (i % 2 ? -1 : 1) * (fold * 0.167 + tuck * 0.18)) / scale,
      upper.position.y +
        rest.y +
        sole.y +
        (slope - clearance + (foot.height || 0) * flex + raised + tuckLift - dy * (1 - air * 0.7)) / scale,
      (dx * s + dz * c + (front ? reach : -0.218 * fold) + tuckFore) / scale,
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
    pole.set(i % 2 ? -0.43 : 0.43, 0.1 + (i === 2 ? 0.37 * fold : 0) + tuck * 0.32, front ? 1 : -1)
    bend.copy(pole).addScaledVector(goal, -pole.dot(goal)).normalize()
    a.copy(goal)
      .multiplyScalar(root)
      .addScaledVector(bend, sqrt(max(0, L * L - root * root)))
    b.copy(goal).multiplyScalar(d).sub(a)
    upper.quaternion.setFromUnitVectors(pole.copy(rest).normalize(), a.normalize())
    local.setFromUnitVectors(pole.copy(sole).normalize(), b.normalize())
    knee.quaternion.copy(upper.quaternion).invert().multiply(local)
    paw.quaternion.copy(local).invert().multiply(inv)
    paw.rotateX(-0.32 * flex + 0.38 * raised + 0.65 * tuck - 0.32 * brace)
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
  const w = clamp(v.pace / 4.2),
    stride = v.phase,
    air = v.air || 0,
    swoopU = e.swoopU ?? 1
  const land = gate(t - (e.landAt ?? -20), 0, 0.08, 0.2, 0.68)
  const climb = air * (1 - smooth(0.32, 0.68, swoopU))
  const dive = air * smooth(0.42, 0.88, swoopU)
  const wingPhase = v.wingPhase ?? clock * 1.85,
    tailPhase = v.tailPhase ?? clock * 1.75
  const cycle = sin(clock * 1.8),
    rise = sin(clock * 1.8 - 0.66)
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
  const dy =
    -0.132 +
    0.055 * cycle +
    lower +
    0.105 * w * (1 - air) * cos(stride * 2 - 0.35) -
    0.068 * change -
    0.38 * land
  obj.group.position.set(e.x, height(e.x, e.z) + dy + (v.airY || 0), e.z)
  obj.group.rotation.set(0, v.yaw, 0)
  obj.group.scale.setScalar(1)
  B.Body.rotation.set(
    0.38 * v.lean * (1 - air) +
      0.02 * rise +
      0.03 * pitch +
      0.038 * w * (1 - air) * cos(stride * 2) -
      0.22 * climb +
      0.16 * dive +
      0.16 * land,
    0.065 * w * (1 - air) * sin(stride) + twist * 0.15,
    0.34 * v.roll * (1 - air) + 0.052 * w * (1 - air) * sin(stride) + roll * 0.34 - v.bank * (0.24 + 0.34 * air),
  )
  B.Chest.rotation.set(
    pitch - 0.047 * fl - 0.028 * cycle - 0.11 * change + 0.08 * w * (1 - air) - 0.12 * climb + 0.18 * land,
    twist - 0.11 * v.bank,
    roll - 0.13 * v.bank + 0.02 * sin(clock * 1.36),
  )
  B.Neck.rotation.set(
    neck + 0.038 * rise + 0.11 * bark - 0.182 * change + 0.09 * w * (1 - air) - 0.14 * air - 0.2 * land,
    scan + v.bank * 0.48 + 0.06 * sin(clock * 1.12),
    -0.33 * roll + 0.04 * sin(clock * 1.6),
  )
  B.Head.rotation.set(
    -0.057 * fl + 0.032 * sin(clock * 1.92 - 1.49) + 0.063 * bark - 0.24 * pitch + 0.12 * air + 0.15 * land,
    0.075 * sin(clock * 0.92 - 0.7) - 0.36 * twist + 0.2 * v.bank,
    -0.046 * rise - 0.25 * roll,
  )
  const lash = (0.3 + 0.18 * w + 0.28 * air) * sin(tailPhase) - 0.44 * v.bank - 0.25 * twist
  B.Tail.rotation.set(
    -0.105 + 0.05 * rise - 0.24 * air + 0.18 * land,
    lash * 0.58,
    0.132 + 0.05 * cycle - 0.195 * lower,
  )
  B.TailTip.rotation.set(
    0.07 * cos(tailPhase - 0.57) - 0.14 * air,
    0.2 * sin(tailPhase - 0.69) + 0.26 * twist,
    0.074 + 0.042 * rise,
  )
  B.Curl.rotation.set(0.12 * sin(tailPhase - 1.05), -0.24 * cos(tailPhase - 0.44), 0.11 * rise)
  B.Plume.rotation.set(
    0.22 * cos(tailPhase - 1.66),
    0.25 * sin(tailPhase - 1.62),
    -0.16 * cos(tailPhase - 0.55),
  )
  const brakeFlare = air * smooth(0.66, 0.96, swoopU)
  for (const side of sides) {
    const time = wingPhase + side * 0.24
    const lag = 0.096 + 0.028 * side
    sampleCurve(track, age - lag, delayed)
    const beat = sin(time - 0.27),
      beatLag1 = sin(time - 0.95),
      beatLag2 = sin(time - 1.62)
    const wingAmp = 0.09 + 0.11 * w * (1 - air) + 0.48 * air
    const airSweep = air * (-0.3 * beat + 0.22 - 0.42 * brakeFlare)
    const hinge = wingAmp * beat + 0.24 * air + 0.28 * brakeFlare + lid + 0.15 * change + 0.024 * spread + 0.32 * land
    const elbow = lerp(lid, delayed[3], 0.64) + air * (0.4 * beatLag1 + 0.18 * brakeFlare) + 0.2 * land
    const sail = lerp(sweep, delayed[4], 0.61) + airSweep - 0.12 * w * (1 - air) - 0.24 * land
    B['Wing' + side].rotation.set(
      -0.1 * cycle - 0.083 * lid - 0.15 * air * beat + 0.12 * land,
      side * (sweep + airSweep + 0.14 - 0.1 * w * (1 - air) + 0.05 * cos(time) - 0.22 * land),
      side * (0.11 + hinge - 0.137 * lower) - (0.14 + 0.18 * air) * v.bank,
    )
    B['Elbow' + side].rotation.set(
      0.06 * rise + 0.21 * elbow,
      side * (0.09 + 0.52 * sail + 0.1 * change),
      side * (0.06 + 0.05 * beatLag1 + elbow * 0.5),
    )
    sampleCurve(track, age - lag * 1.81, delayed)
    B['Feather' + side].rotation.set(
      -0.085 * sin(time - 1.43) - 0.18 * air * beatLag2,
      side * (0.09 - 0.33 * sail),
      side * (0.09 + 0.07 * beatLag2 + 0.37 * delayed[3] - 0.19 * elbow + 0.38 * air * beatLag2),
    )
    B['Fan' + side].rotation.set(
      0.14 * sin(time - 1.17) - 0.41 * elbow,
      side * (0.045 + 0.22 * sail),
      side * (0.12 + 0.08 * beatLag2 + 0.28 * air * beatLag2),
    )
    B['Pinion' + side].rotation.set(
      0.09 * sin(time - 2.03),
      side * (0.085 * cos(time - 2.19) - 0.22 * delayed[4]),
      side * (0.05 + 0.11 * sin(time - 2.09) + 0.28 * (delayed[3] - lid) + 0.32 * air * beatLag2),
    )
    B['Mane' + side].rotation.set(
      0.09 * sin(time - 1.24) - 0.35 * neck + 0.2 * air + 0.18 * land,
      0.11 * side * rise,
      0.085 * side * cos(time - 0.77) + 0.068 * fl + 0.14 * side * air,
    )
  }
  solveFeet(obj, e, v, dy, lift, reach)
  obj.tint.rim.value = 0.46 * max(0, lid) + 0.36 * change + 0.12 * bark + 0.72 * air + 0.65 * land
}
