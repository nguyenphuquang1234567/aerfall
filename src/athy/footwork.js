import * as T from 'three'
import { smooth, turn } from '../combat'
const { abs, sin, cos, sqrt, max, min, hypot, PI } = Math

// Keep the ankle targets in court space. The render scene follows the boss,
// so a world-space plant must undo both her translation and her yaw.
export function footwork(bones) {
  const legs = ['Left', 'Right'].map((name, index) => {
    const thigh = bones[name + 'UpLeg'],
      knee = bones[name + 'Leg'],
      foot = bones[name + 'Foot']
    const a = knee.position.length(),
      b = foot.position.length()
    return {
      thigh,
      knee,
      foot,
      a,
      b,
      side: index ? -1 : 1,
      restKnee: knee.position.clone(),
      restFoot: foot.position.clone(),
      upper: knee.position.clone().normalize(),
      lower: foot.position.clone().normalize(),
      x: 0,
      z: 0,
      yaw: 0,
      tx: 0,
      tz: 0,
      heading: 0,
      err: 0,
      lift: 0,
      roll: 0,
    }
  })
  const axis = new T.Vector3(),
    pole = new T.Vector3(),
    bend = new T.Vector3(),
    v = new T.Vector3()
  const q = new T.Quaternion(),
    ankle = new T.Quaternion(),
    footAngles = new T.Euler()
  // Solve the two links on the plane facing the toe. A little extra reach
  // along each link is allowed at full extension. The hip socket stays fixed.
  function solve(l, x, y, z, yaw, pitch) {
    const { thigh, knee, foot, upper, lower, a, b, side } = l
    axis.set(x, y, z).sub(bones.Hips.position).sub(thigh.position)
    const d = max(0.001, axis.length())
    axis.divideScalar(d)
    const stretch = max(1, (d + 0.001) / (a + b))
    const along = (d * d + (a * a - b * b) * stretch * stretch) / (2 * d)
    const high = sqrt(max(0, a * a * stretch * stretch - along * along))
    const dir = side * 0.14 + max(-0.53, min(0.53, yaw * 0.48))
    pole.set(sin(dir), 0, cos(dir))
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    bend.copy(axis).multiplyScalar(along).addScaledVector(pole, high)
    knee.position.copy(upper).multiplyScalar(a * stretch)
    foot.position.copy(lower).multiplyScalar(b * stretch)
    thigh.quaternion.setFromUnitVectors(upper, v.copy(bend).normalize())
    q.copy(thigh.quaternion).invert()
    v.copy(axis).multiplyScalar(d).sub(bend).applyQuaternion(q).normalize()
    knee.quaternion.setFromUnitVectors(lower, v)
    ankle.setFromEuler(footAngles.set(pitch, yaw, 0, 'YXZ'))
    foot.quaternion.copy(knee.quaternion).invert().multiply(q).multiply(ankle)
  }
  function bind(l, yaw) {
    l.knee.position.copy(l.restKnee)
    l.foot.position.copy(l.restFoot)
    l.thigh.quaternion.identity()
    l.knee.quaternion.identity()
    l.foot.quaternion.identity()
    l.x = l.side * 0.051 * cos(yaw) + 0.068 * sin(yaw)
    l.z = -l.side * 0.051 * sin(yaw) + 0.068 * cos(yaw)
    l.yaw = yaw
  }
  let active = null,
    prior = null,
    startX = 0,
    startZ = 0,
    startYaw = 0,
    phase = 0,
    span = 0,
    air = false
  return function place(dt, yaw, speed, fresh, rest, guard, lunge, jump, leap, sign, hover) {
    const flying = jump > 0.00001 || leap > 0.001 || hover > 0.002
    if (fresh) {
      active = prior = null
      air = false
    }
    // Return to the same pose in the portrait, the intro and the fight.
    // Each ankle completes its own step before releasing the IK solver.
    const cy = cos(yaw),
      sy = sin(yaw)
    const turnSpeed = min(1, abs(speed) * 0.21)
    const stance = max(guard, smooth(0.09, 3.2, abs(speed)), leap, hover)
    const anticipate = flying || rest ? yaw : yaw + max(-0.51, min(0.51, speed * 0.092))
    for (const l of legs) {
      const s = l.side
      // The sword-side foot leads. Change from a court portrait to a
      // staggered guard by taking two steps instead of spreading the hips.
      const dx = s * (0.051 + 0.052 * stance + 0.035 * guard + 0.026 * lunge)
      const dz = 0.068 + 0.003 * stance - s * (0.038 * stance + 0.096 * guard + 0.137 * lunge)
      l.tx = dx * cos(anticipate) + dz * sin(anticipate)
      l.tz = -dx * sin(anticipate) + dz * cos(anticipate)
      l.heading = anticipate + s * (0.13 * stance + (s > 0 ? 0.36 : 0.04) * guard)
      l.lift = l.roll = 0
      l.err = hypot(l.tx - l.x, l.tz - l.z) + 0.088 * abs(turn(l.yaw, l.heading, 1) - l.yaw)
      if (fresh || flying || air) {
        l.x = l.tx
        l.z = l.tz
        l.yaw = l.heading
        if (flying) {
          const front = sign === s
          l.lift =
            (front ? 0.118 : 0.236) * leap +
            (s === 1 ? 0.173 : 0.058) * jump +
            hover * (s > 0 ? 0.046 : 0.12)
          l.roll = (front ? 0.23 : 0.73) * leap + (s === 1 ? 0.69 : -0.14) * jump + 0.34 * hover
          l.x += sy * leap * (front ? 0.24 : -0.31)
          l.z += cy * leap * (front ? 0.24 : -0.31)
        }
      }
    }
    if (fresh || flying || air) active = null
    else if (!active && dt > 0) {
      const [left, right] = legs
      const threshold = rest ? 0.00008 : guard > 0.1 ? 0.052 : 0.061
      const next = left.err > right.err ? left : right
      const other = next === left ? right : left
      if (next.err > threshold) {
        active = prior === next && other.err > threshold * 0.86 ? other : next
        phase = 0
        span = rest ? 0.147 : 0.19 - 0.079 * turnSpeed
        startX = active.x
        startZ = active.z
        startYaw = active.yaw
      }
    }
    air = flying
    if (active) {
      phase = min(1, phase + dt / span)
      const k = smooth(0, 1, phase),
        arch = sin(PI * phase)
      active.x = startX + (active.tx - startX) * k
      active.z = startZ + (active.tz - startZ) * k
      active.yaw = turn(startYaw, active.heading, k)
      const support = active === legs[0] ? legs[1] : legs[0]
      const dx = active.x - support.x,
        dz = active.z - support.z
      const gap = hypot(dx, dz)
      const clearance = 0.102 + 0.072 * stance * arch
      if (gap < clearance && gap > 0.0001) {
        active.x = support.x + (dx * clearance) / gap
        active.z = support.z + (dz * clearance) / gap
      }
      active.lift = arch * (0.049 + 0.043 * turnSpeed)
      active.roll = arch * (0.17 + 0.096 * cos(PI * phase))
      if (phase === 1) {
        prior = active
        active = null
      }
    }
    for (const l of legs) {
      if (
        rest &&
        active !== l &&
        hypot(l.x - l.tx, l.z - l.tz) + 0.088 * abs(turn(l.yaw, yaw, 1) - l.yaw) < 0.00008
      )
        bind(l, yaw)
      else solve(l, l.x * cy - l.z * sy, -0.791 + l.lift, l.x * sy + l.z * cy, l.yaw - yaw, l.roll)
    }
  }
}
