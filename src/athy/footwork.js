import * as T from 'three'
import { smooth, turn } from '../combat'
const { abs, sin, cos, sqrt, max, min, hypot, PI } = Math
const ankleY = -0.791

// Keep the ankle targets in court space. The render scene follows the boss,
// so a world-space plant must undo both her translation and her yaw.
export function footwork(bones, skirtReach) {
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
  // A turned-out shoe should only steer the knee slightly. Most of the
  // turn happens below the knee, especially when changing lead.
  function solve(l, x, y, z, yaw, pitch) {
    const { thigh, knee, foot, upper, lower, a, b, side } = l
    axis.set(x, y, z).sub(bones.Hips.position).sub(thigh.position)
    const d = max(0.001, axis.length())
    axis.divideScalar(d)
    const stretch = max(1, (d + 0.00022) / (a + b))
    const along = (d * d + (a * a - b * b) * stretch * stretch) / (2 * d)
    const high = sqrt(max(0, a * a * stretch * stretch - along * along))
    const dir = side * 0.014 + max(-0.06, min(0.06, yaw * 0.07))
    pole.set(sin(dir), 0, cos(dir))
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    bend.copy(axis).multiplyScalar(along).addScaledVector(pole, high)
    // Measure against the socket in pelvis space. The lace has less
    // room on the outside of the knee than directly in front.
    const pressure = bend.z + 1.3 * max(0, side * bend.x)
    skirtReach.setComponent(side > 0 ? 0 : 1, max(0, pressure - 0.064))
    knee.position.copy(upper).multiplyScalar(a * stretch)
    foot.position.copy(lower).multiplyScalar(b * stretch)
    thigh.quaternion.setFromUnitVectors(upper, v.copy(bend).normalize())
    q.copy(thigh.quaternion).invert()
    v.copy(axis).multiplyScalar(d).sub(bend).applyQuaternion(q).normalize()
    knee.quaternion.setFromUnitVectors(lower, v)
    ankle.setFromEuler(footAngles.set(pitch, yaw, 0, 'YXZ'))
    foot.quaternion.copy(knee.quaternion).invert().multiply(q).multiply(ankle)
  }
  // In flight, pose one long leg and let the other foot trail with its
  // toe pointed. Choose the bend first, then derive the ankle height
  // from the actual link lengths. Lifting both ankles by a fixed amount
  // used to fold both knees and compound the ground stance.
  function floatFoot(l, amount, lead, z, point) {
    const { side, a, b, thigh } = l
    const flex = lead ? 0.15 : 0.39 + 0.12 * amount
    const hip = bones.Hips.position
    const x = -side * 0.018
    const drop = sqrt(a * a + b * b + 2 * a * b * cos(flex) - x * x - z * z)
    l.lift = (hip.y + thigh.position.y - drop - ankleY) * amount
    l.roll = (lead ? point : 0.54) * amount
    l.tx += (hip.x + thigh.position.x + x - l.tx) * amount
    l.tz += (hip.z + thigh.position.z + z - l.tz) * amount
  }
  // Let the pelvis settle into the long step. Compute the available
  // height above each ankle for 9–32° of flexion. When changing lead,
  // protect the loaded knee first if the two ranges briefly diverge.
  function settle(cy, sy) {
    const hip = bones.Hips.position
    let ceiling = hip.y,
      floor = -Infinity
    for (const { a, b, thigh, x, z, lift } of legs) {
      const dx = x * cy - z * sy - hip.x - thigh.position.x
      const dz = x * sy + z * cy - hip.z - thigh.position.z
      const height = ankleY + lift - thigh.position.y
      const reach = a * a + b * b - dx * dx - dz * dz
      ceiling = min(ceiling, height + sqrt(max(0, reach + 2 * a * b * cos(0.16))))
      floor = max(floor, height + sqrt(max(0, reach + 2 * a * b * cos(0.55))))
    }
    hip.y = max(floor, ceiling)
  }
  // In a pivot the toes can meet even when the heels are separated.
  // Project the heel, bow and toe widths onto the bisector of the two
  // shoe headings and move only the stepping foot to its own side.
  function clearBoot(step, support) {
    const half = (turn(support.yaw, step.yaw, 1) - support.yaw) * 0.5
    const mid = support.yaw + half
    const dx = step.side * cos(mid),
      dz = -step.side * sin(mid)
    const c = cos(half),
      s = step.side * sin(half)
    const width = max(0.088 * c + 0.062 * s, 0.102 * c - 0.122 * s, 0.081 * c - 0.244 * s)
    const distance = (step.x - support.x) * dx + (step.z - support.z) * dz
    const correction = max(0, width - distance)
    step.x += dx * correction
    step.z += dz * correction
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
    height = 0,
    air = false
  return function place(dt, yaw, speed, fresh, rest, guard, stride, recover, jump, leap, sign, hover) {
    skirtReach.set(0, 0)
    const amount = max(jump, leap, hover)
    const flying = amount > 0.00001
    if (fresh) {
      active = prior = null
      air = false
    }
    // Return to the same pose in the portrait, the intro and the fight.
    // Each ankle completes its own step before releasing the IK solver.
    const cy = cos(yaw),
      sy = sin(yaw)
    // Draw the leading boot back before her heading changes. Otherwise
    // a fast return carries the long step sideways across the skirt.
    const turnSpeed = max(smooth(0, 0.09, recover), min(1, abs(speed) * 0.21))
    const stance = max(guard, smooth(0.09, 3.2, abs(speed)))
    const anticipate = flying || rest ? yaw : yaw + max(-0.31, min(0.31, speed * 0.062))
    // Gambit lengthens the step along the blade. The rear foot stays
    // behind the hip at contact, the front knee takes the weight.
    const line = (0.109 * guard + 0.105 * stride) * (1 - 0.94 * turnSpeed)
    const width = 0.051 + 0.011 * stance + (0.034 * guard + 0.033 * stride) * (1 - turnSpeed)
    for (const l of legs) {
      const s = l.side
      // The sword-side foot leads. Change from a court portrait to a
      // staggered guard by taking two steps instead of spreading the hips.
      l.lift = l.roll = 0
      l.tx = s * width
      l.tz = 0.068 - 0.043 * turnSpeed + 0.057 * stride + 0.026 * recover - s * line
      if (flying) {
        const lead = jump ? s < 0 : s === sign
        if (jump) {
          l.tx += (bones.Hips.position.x + s * 0.128 - l.tx) * jump
          l.tz += ((lead ? 0.369 : -0.155) - l.tz) * jump
          l.lift = (lead ? 0.035 : 0.058) * jump
          l.roll = (lead ? 0.095 : 0.43) * jump
        } else if (leap) floatFoot(l, leap, lead, lead ? 0.064 : -0.164, 0.32)
        else floatFoot(l, hover, lead, lead ? 0.012 : -0.107, 0.36)
      }
      const x = l.tx
      l.tx = x * cos(anticipate) + l.tz * sin(anticipate)
      l.tz = -x * sin(anticipate) + l.tz * cos(anticipate)
      l.heading =
        anticipate +
        s * ((0.04 * stance + (s > 0 ? 0.14 : 0.017) * guard) * (1 - amount) + 0.065 * amount)
      l.err = hypot(l.tx - l.x, l.tz - l.z) + 0.088 * abs(turn(l.yaw, l.heading, 1) - l.yaw)
      if (fresh || flying || air) {
        l.x = l.tx
        l.z = l.tz
        l.yaw = l.heading
      }
    }
    if (fresh || flying || air) {
      active = null
      // A crossing thrust plants both boots. The sword foot must be
      // free to come back first, even if it took the last guard step.
      if (jump) prior = null
    } else if (!active && dt > 0) {
      const [left, right] = legs
      const threshold = rest ? 0.00008 : guard > 0.1 ? 0.026 : 0.038
      const next = left.err > right.err ? left : right
      const other = next === left ? right : left
      if (next.err > threshold) {
        active = prior === next && other.err > threshold * 0.86 ? other : next
        phase = 0
        const drawBack = recover && active === right && hypot(right.x, right.z) > 0.25
        span = rest ? 0.16 : drawBack ? 0.18 : 0.17 - 0.074 * turnSpeed
        height = (0.009 - 0.003 * turnSpeed) * smooth(0, 0.048, active.err)
        startX = active.x
        startZ = active.z
        startYaw = active.yaw
      }
    }
    air = flying
    if (active) {
      phase = min(1, phase + dt / span)
      const k = smooth(0, 1, phase),
        arch = sin(PI * phase) ** 2
      active.x = startX + (active.tx - startX) * k
      active.z = startZ + (active.tz - startZ) * k
      active.yaw = turn(startYaw, active.heading, k)
      const support = active === legs[0] ? legs[1] : legs[0]
      clearBoot(active, support)
      active.lift = arch * height
      active.roll = active.lift * (5 + 1.3 * cos(PI * phase))
      if (phase === 1) {
        prior = active
        active = null
      }
    }
    // An interrupted thrust can leave the front boot planted past guard.
    if (guard > 0.1 || (!flying && hypot(legs[1].x, legs[1].z) > 0.17)) settle(cy, sy)
    for (const l of legs) {
      if (
        rest &&
        active !== l &&
        hypot(l.x - l.tx, l.z - l.tz) + 0.088 * abs(turn(l.yaw, yaw, 1) - l.yaw) < 0.00008
      )
        bind(l, yaw)
      else solve(l, l.x * cy - l.z * sy, ankleY + l.lift, l.x * sy + l.z * cy, l.yaw - yaw, l.roll)
    }
  }
}
