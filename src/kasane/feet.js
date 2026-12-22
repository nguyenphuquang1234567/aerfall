import { Vector3 as V, Quaternion } from 'three'
import { clamp, smooth } from '../combat'
const { sin, cos, hypot, PI, abs, min, max } = Math

// Each grounded sole holds a world position (including floating arena origin).
// Once the hip leaves its support polygon, swing the trailing foot ahead.
// During a bound, the ankles tuck up and both are free to seek the next plant.
export function footwork(nodes, skin) {
  const soles = []
  const pos = skin.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.012) soles.push(i)
  const angle = new Quaternion(),
    temp = new V()
  const steps = [nodes.RightFoot, nodes.LeftFoot].map((foot) => ({
    foot,
    ankle: new V(),
    inv: foot.rest.clone().invert(),
    pitch: 0,
  }))
  const feet = [-1, 1].map((s) => ({ s, x: 0, z: 0, lift: 0, startX: 0, startZ: 0 }))
  let px = 0,
    pz = 0,
    heading = 0,
    valid = false,
    phase = 0,
    active = -1
  return {
    reset() {
      valid = false
    },
    stride(run, twin) {
      // Compensate for lost sole height when folding between the wide
      // guard and the narrow run. The rig uses centimetres.
      nodes.Hips.position.y += run * (0.35 + (1 - run) * 8)
      nodes.Spine.rotation.x += 0.1 * run
      nodes.neck.rotation.x -= 0.081 * run
      // During a partial stride the planted ankle and the clip can disagree
      // on toe pitch. Correct only penetration, preserving the flight phase.
      if (twin && run < 1) {
        for (const { foot } of steps) foot.updateWorldMatrix(true, true)
        let low = 0
        for (const i of soles)
          low = min(low, skin.getVertexPosition(i, temp).applyMatrix4(skin.matrixWorld).y)
        nodes.Hips.position.y -= low * 100
      }
      for (const step of steps) {
        step.foot.getWorldPosition(step.ankle)
        step.foot.getWorldQuaternion(angle).multiply(step.inv)
        temp.set(0, 0, 1).applyQuaternion(angle)
        step.pitch = Math.atan2(-temp.y, temp.z)
      }
    },
    land(w) {
      // Fade ankle targets instead of knee rotations when an attack
      // starts mid-stride. Keep the toe clear until the heel comes down.
      for (let i = 0; i < 2; i++) {
        const { ankle, pitch } = steps[i],
          o = feet[i]
        o.localX += (ankle.x - o.localX) * w
        o.localZ += (ankle.z - o.localZ) * w
        o.height += (ankle.y - (i ? 0.165 : 0.155) - o.height) * w
        o.pitch += (pitch - o.pitch) * w
        o.height = Math.max(o.height, 0.155 * Math.abs(Math.sin(o.pitch)))
      }
    },
    solve(g, p, dt, amount) {
      const x = g.x + (g.field?.ox ?? 0),
        z = g.z + (g.field?.oz ?? 0),
        yaw = g.yaw + (p[18] * PI) / 180
      const s = sin(yaw),
        c = cos(yaw)
      const dx = x - px,
        dz = z - pz,
        travel = hypot(dx, dz)
      const change = abs(Math.atan2(sin(yaw - heading), cos(yaw - heading)))
      const reset = !valid || travel > 1.8
      const speed = dt && !reset ? travel / dt : 0
      const leap = smooth(6, 13, speed)
      const air = max(leap, smooth(-0.04, 0.045, p[0]), min(1, p[19] * 1.6))
      if (reset) {
        phase = 0
        active = -1
      }
      let worst = 0.165,
        step = -1
      for (let i = 0; i < 2; i++) {
        const o = feet[i],
          k = o.s
        const shift = p[20] + k * p[5]
        const lead = k * p[4] - 0.05
        o.goalX = x + shift * c + lead * s
        o.goalZ = z - shift * s + lead * c
        if (reset || air > 0.75) {
          o.x = o.goalX
          o.z = o.goalZ
          o.lift = 0
          active = -1
        }
        const dist = hypot(o.x - o.goalX, o.z - o.goalZ)
        if (dist > worst) {
          step = i
          worst = dist
        }
      }
      if (active < 0 && step >= 0) {
        active = step
        phase = 0
        const o = feet[step]
        o.startX = o.x
        o.startZ = o.z
      }
      if (active >= 0 && dt) {
        const o = feet[active]
        phase = min(1, phase + dt * 5.9 + travel * 1.14 + change * 0.43)
        const u = smooth(0, 1, phase),
          look = min(0.24, speed * 0.052) / max(0.0001, travel)
        o.x = o.startX + (o.goalX + dx * look - o.startX) * u
        o.z = o.startZ + (o.goalZ + dz * look - o.startZ) * u
        o.lift = sin(PI * phase) * (0.073 + 0.069 * amount)
        if (phase >= 1) active = -1
      }
      for (let i = 0; i < 2; i++) {
        const o = feet[i],
          k = o.s
        const tx = o.x - x,
          tz = o.z - z
        const stride = (g.gait.phase + (i ? 0.5 : 0) + 0.179) % 1
        const runZ = stride < 0.24 ? 0.354 - 2.92 * stride : -0.347 + 0.701 * smooth(0.24, 1, stride)
        const runY = stride < 0.24 ? 0 : 0.26 * sin((PI * (stride - 0.24)) / 0.76)
        const footX = clamp(tx * c - tz * s - p[20], k * 0.16 - 0.29, k * 0.16 + 0.29) + p[20]
        const footZ = clamp(tx * s + tz * c, -0.484, 0.408)
        o.localX = footX * (1 - amount) + k * 0.144 * amount
        o.localZ = footZ * (1 - amount) + runZ * amount - air * (k < 0 ? 0.34 : 0.018)
        o.height = o.lift * (1 - amount) + runY * amount + max(0, p[0]) + air * (k > 0 ? 0.29 : 0.131)
        o.pitch = runY * amount * 2 + air * (k > 0 ? 0.67 : 0.4)
      }
      px = x
      pz = z
      heading = yaw
      valid = true
      return feet
    },
  }
}
