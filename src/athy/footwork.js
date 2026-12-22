import * as T from 'three'
import { smooth, turn } from '../combat'
const { abs, sin, cos, sqrt, max, min, hypot, PI, acos } = Math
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
    // The retargeted bind already has a slight bend and a lateral offset.
    // Keep its own hinge and rest angles on each side, including the mirror.
    const axis = knee.position.clone().add(foot.position).normalize()
    const hinge = knee.position.clone().cross(foot.position).normalize()
    return {
      thigh,
      knee,
      foot,
      a,
      b,
      side: index ? -1 : 1,
      axis,
      hinge,
      rest: knee.position.angleTo(foot.position),
      flex: knee.position.angleTo(foot.position),
      upperAngle: knee.position.angleTo(axis),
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
    bend = new T.Vector3()
  const q = new T.Quaternion(),
    ankle = new T.Quaternion(),
    footAngles = new T.Euler()
  // Transport the bind plane to the target. The knee can only rotate on
  // its local hinge. Never stretch the two links or roll the shin sideways.
  function solve(l, x, y, z, yaw, pitch) {
    const { thigh, knee, foot, hinge, a, b, side } = l
    axis.set(x, y, z).sub(bones.Hips.position).sub(thigh.position)
    const d = max(0.001, axis.length())
    axis.divideScalar(d)
    const flex = acos(max(-1, min(cos(l.rest), (d * d - a * a - b * b) / (2 * a * b))))
    const alpha = Math.atan2(b * sin(flex), a + b * cos(flex))
    l.flex = flex
    const steer = max(-0.145, min(0.145, sin(yaw) * 0.39 - side * 0.065 * l.stance))
    thigh.quaternion
      .setFromUnitVectors(l.axis, axis)
      .multiply(q.setFromAxisAngle(l.axis, -steer))
      .multiply(q.setFromAxisAngle(hinge, l.upperAngle - alpha))
    knee.quaternion.setFromAxisAngle(hinge, flex - l.rest)
    bend.copy(knee.position).applyQuaternion(thigh.quaternion)
    // Measure against the socket in pelvis space. The lace has less
    // room on the outside of the knee than directly in front.
    const pressure = bend.z + 1.3 * max(0, side * bend.x)
    skirtReach.setComponent(side > 0 ? 0 : 1, max(0, pressure - 0.064))
    ankle.setFromEuler(footAngles.set(pitch, yaw, 0, 'YXZ'))
    foot.quaternion.multiplyQuaternions(thigh.quaternion, knee.quaternion).invert().multiply(ankle)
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
  // Intersect the height ranges above the ankles. If the current weight
  // shift would lock one leg, move the pelvis toward that ankle first.
  function settle(cy, sy, guard, dt) {
    const hip = bones.Hips.position
    const [left, right] = legs
    for (const l of legs) {
      l.dx = l.x * cy - l.z * sy - l.thigh.position.x
      l.dz = l.x * sy + l.z * cy - l.thigh.position.z
      // Bound the rate of flexion in angle space. Close to extension, a
      // few millimetres of ankle travel otherwise cause a sudden knee snap.
      const step = guard > 0 ? 2.8 * dt : PI
      const lower = l.rest + 0.071 * guard
      const upper = 0.55 - 0.17 * smooth(0, 0.21, guard)
      l.minBend = min(upper, max(lower, l.flex - step))
      l.maxBend = max(lower, min(upper, l.flex + step))
    }
    for (let pass = 0; pass < 3; pass++) {
      for (const l of legs) {
        const { a, b } = l
        const height = ankleY + l.lift - l.thigh.position.y
        const reach = a * a + b * b - (l.dx - hip.x) ** 2 - (l.dz - hip.z) ** 2
        l.high = height + sqrt(max(0, reach + 2 * a * b * cos(l.minBend)))
        l.low = height + sqrt(max(0, reach + 2 * a * b * cos(l.maxBend)))
      }
      const floor = max(left.low, right.low)
      const ceiling = min(left.high, right.high)
      if (floor <= ceiling || pass === 2) {
        hip.y = min(ceiling, max(floor, hip.y))
        break
      }
      const dx = left.dx - right.dx,
        dz = left.dz - right.dz
      const correction =
        ((left.high < right.high ? 1 : -1) * (floor - ceiling) * 0.86) / max(0.018, dx * dx + dz * dz)
      hip.x += dx * correction
      hip.z += dz * correction
    }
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
  // Keep the boot on a continuous arc as the lead changes or a leap
  // starts mid-step. Measure travel in the same frame as the thigh.
  function followArc(l, cy, sy, dt) {
    const dx = l.x * cy - l.z * sy - l.lastX
    const dz = l.x * sy + l.z * cy - l.lastZ
    const distance = hypot(dx, dz)
    const limit = 2.35 * dt
    if (distance > limit) {
      const remaining = 1 - limit / distance
      l.x -= (dx * cy + dz * sy) * remaining
      l.z -= (-dx * sy + dz * cy) * remaining
    }
  }
  function bind(l, yaw) {
    l.thigh.quaternion.identity()
    l.knee.quaternion.identity()
    l.foot.quaternion.identity()
    l.x = l.side * 0.051 * cos(yaw) + 0.068 * sin(yaw)
    l.z = -l.side * 0.051 * sin(yaw) + 0.068 * cos(yaw)
    l.yaw = yaw
    l.flex = l.rest
  }
  // During a fast return let the supporting heel swivel about the ball
  // of the boot before the ankle has to absorb the entire turn.
  function pivot(l, yaw) {
    const delta = turn(l.yaw, yaw, 1) - l.yaw
    if (abs(delta) <= 0.35) return
    const heading = l.yaw + delta - Math.sign(delta) * 0.35
    l.x += 0.102 * (sin(l.yaw) - sin(heading))
    l.z += 0.102 * (cos(l.yaw) - cos(heading))
    l.yaw = heading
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
  return function place(
    dt,
    yaw,
    speed,
    fresh,
    rest,
    guard,
    stride,
    recover,
    jump,
    leap,
    sign,
    hover,
    close,
  ) {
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
    const line = (0.132 * guard + 0.138 * stride) * (1 - 0.94 * turnSpeed)
    const width = 0.051 + 0.011 * stance + (0.059 * guard + 0.05 * stride) * (1 - turnSpeed)
    for (const l of legs) {
      const s = l.side
      l.stance = guard
      // The sword-side foot leads. Change from a court portrait to a
      // staggered guard by taking two steps instead of spreading the hips.
      l.lift = l.roll = 0
      l.tx = s * width
      l.tz = 0.068 - 0.043 * turnSpeed + 0.057 * stride + 0.026 * recover - s * line
      if (flying) {
        const lead = jump ? s < 0 : s === sign
        if (jump) {
          l.tx += (s * 0.15 - l.tx) * jump
          l.tz += ((lead ? 0.405 : -0.169) - l.tz) * jump
          l.lift = (lead ? 0.028 : 0.044) * jump
          l.roll = (lead ? 0.095 : 0.43) * jump
        } else if (leap) floatFoot(l, leap, lead, lead ? 0.064 : -0.164, 0.32)
        else floatFoot(l, hover, lead, lead ? 0.012 : -0.107, 0.36)
      }
      if (close) {
        l.tx = s * 0.051
        l.tz = 0.068
      }
      const x = l.tx
      l.tx = x * cos(anticipate) + l.tz * sin(anticipate)
      l.tz = -x * sin(anticipate) + l.tz * cos(anticipate)
      l.heading =
        anticipate +
        s * ((0.04 * stance + (s > 0 ? 0.14 : 0.017) * guard) * (1 - amount) + 0.065 * amount)
      if (close) l.heading = yaw
      l.err = hypot(l.tx - l.x, l.tz - l.z) + 0.088 * abs(turn(l.yaw, l.heading, 1) - l.yaw)
      if (fresh || flying || air) {
        l.x = l.tx
        l.z = l.tz
        l.yaw = l.heading
        if (jump && !fresh) followArc(l, cy, sy, dt)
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
        const longStep = smooth(0.105, 0.25, active.err)
        span = rest ? 0.16 : drawBack ? 0.19 : 0.17 - 0.074 * turnSpeed + 0.049 * longStep
        height = (0.009 - 0.003 * turnSpeed) * smooth(0, 0.048, active.err)
        startX = active.x
        startZ = active.z
        startYaw = active.yaw
      }
    }
    air = flying
    if (guard && !flying) for (const l of legs) if (active !== l) pivot(l, yaw)
    if (active) {
      phase = min(1, phase + dt / span)
      const k = smooth(0, 1, phase),
        arch = sin(PI * phase) ** 2
      active.x = startX + (active.tx - startX) * k
      active.z = startZ + (active.tz - startZ) * k
      active.yaw = turn(startYaw, active.heading, k)
      if (guard) active.yaw = yaw + max(-0.35, min(0.35, turn(yaw, active.yaw, 1) - yaw))
      const support = active === legs[0] ? legs[1] : legs[0]
      if (guard || close) followArc(active, cy, sy, dt)
      clearBoot(active, support)
      active.lift = arch * height
      active.roll = active.lift * (5 + 1.3 * cos(PI * phase))
      if (phase === 1) {
        prior = active
        active = null
      }
    }
    // An interrupted thrust can leave the front boot planted past guard.
    if (!rest || active || guard) {
      const returning = smooth(0.17, 0.27, max(hypot(legs[0].x, legs[0].z), hypot(legs[1].x, legs[1].z)))
      settle(cy, sy, max(guard, returning), fresh ? 1 : dt)
    }
    for (const l of legs) {
      l.lastX = l.x * cy - l.z * sy
      l.lastZ = l.x * sy + l.z * cy
      if (
        rest &&
        active !== l &&
        hypot(l.x - l.tx, l.z - l.tz) + 0.088 * abs(turn(l.yaw, yaw, 1) - l.yaw) < 0.00008
      )
        bind(l, yaw)
      else solve(l, l.lastX, ankleY + l.lift, l.lastZ, l.yaw - yaw, l.roll)
    }
  }
}
