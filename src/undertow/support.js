import { Vector3, Quaternion } from 'three'
import { ease } from './moves.js'

const { abs, atan2, sin, cos, sqrt, min, max, hypot, PI } = Math

// The authored poses already contain the leg sweep and toe-off. Preserve the
// footprint through direction changes, variable frame times and blended poses.
// Solve in metres in the unrotated character space used by the shared actor.
export function support(nodes, skin, scalar) {
  const v = () => new Vector3(),
    q = () => new Quaternion()
  const up = v().set(0, 1, 0)
  const sole = v(),
    toe = v(),
    sideways = v(),
    relative = q(),
    yaw = q()
  const origin = v(),
    joint = v(),
    ankle = v(),
    goal = v(),
    pole = v(),
    axis = v()
  const local = q(),
    thigh = q(),
    shin = q(),
    shoe = q(),
    delta = q(),
    ray = v(),
    target = v()
  const verts = skin.geometry.attributes.position
  const legs = ['Right', 'Left'].map((side, i) => {
    const hip = nodes[side + 'UpLeg'],
      knee = nodes[side + 'Leg'],
      foot = nodes[side + 'Foot']
    foot.getWorldPosition(ankle)
    const points = []
    for (let k = 0; k < verts.count; k++) {
      if (verts.getY(k) > 0.073 || +(verts.getX(k) > 0) !== i) continue
      // The bind vertices are in metres, while bone translations are cm.
      points.push(v().fromBufferAttribute(verts, k).sub(ankle))
    }
    // Roll around the toe of the actual boot, including the raised heel.
    const front = points.reduce((a, b) => (a.y - 0.45 * a.z < b.y - 0.45 * b.z ? a : b))
    return { hip, knee, foot, front, points, inv: foot.rest.clone().invert(), planted: false, adjust: 0 }
  })
  function aim(out, direction, wanted) {
    delta.setFromUnitVectors(direction.normalize(), wanted.normalize())
    out.premultiply(delta)
  }
  function solveKnee({ hip, knee, foot }) {
    hip.getWorldPosition(origin)
    knee.getWorldPosition(joint)
    hip.parent.getWorldQuaternion(local)
    hip.getWorldQuaternion(thigh)
    knee.getWorldQuaternion(shin)
    const a = origin.distanceTo(joint),
      b = joint.distanceTo(ankle)
    axis.subVectors(goal, origin)
    const d = min(a + b - 0.0001, max(abs(a - b) + 0.0001, axis.length()))
    axis.normalize()
    const h = (a * a + d * d - b * b) / (2 * d)
    pole.subVectors(joint, origin)
    pole.addScaledVector(axis, -pole.dot(axis))
    if (pole.lengthSq() < 1e-7) pole.set(0, 0, 1)
    pole.setLength(sqrt(max(0, a * a - h * h))).addScaledVector(axis, h)
    aim(thigh, ray.subVectors(joint, origin), target.copy(pole))
    aim(shin, ray.subVectors(ankle, joint), target.copy(axis).multiplyScalar(d).sub(pole))
    hip.quaternion.copy(local.invert()).multiply(thigh)
    knee.quaternion.copy(thigh.invert()).multiply(shin)
    foot.quaternion.copy(shin.invert()).multiply(shoe)
  }
  let time, previous
  function reset() {
    for (const leg of legs) {
      leg.planted = false
      leg.adjust = 0
    }
    time = previous = undefined
  }
  function solve(g, dt, blend, stride) {
    if (time > g.time || (dt >= 0.1 && !g.action?.t) || nodes.Hips.position.y > 140) {
      reset()
      if (nodes.Hips.position.y > 140) return
    }
    const x = g.x + (g.field?.ox ?? 0),
      z = g.z + (g.field?.oz ?? 0)
    const s = sin(g.yaw),
      c = cos(g.yaw)
    const changed = previous !== stride
    previous = stride
    time = g.time
    for (let i = 0; i < 2; i++) {
      const leg = legs[i],
        height = scalar(7 + i)
      const touching = height < 0.025
      if (!touching && leg.planted && changed) leg.adjust = 0.112
      if (!touching) leg.planted = false
      if (!touching && !leg.adjust && !blend) continue
      leg.foot.getWorldPosition(ankle)
      leg.foot.getWorldQuaternion(shoe)
      relative.copy(shoe).multiply(leg.inv)
      toe.copy(leg.front).applyQuaternion(relative)
      // Recover the yaw from the boot's transverse axis. Pitch around
      // that axis can change during a toe roll without rotating the heel.
      sideways.set(1, 0, 0).applyQuaternion(relative)
      const heading = g.yaw + atan2(-sideways.z, sideways.x)
      const tx = ankle.x + toe.x,
        tz = ankle.z + toe.z
      const worldX = x + c * tx + s * tz,
        worldZ = z - s * tx + c * tz
      // Take a short lifted step rather than twisting a pinned knee through
      // a sharp reversal, or dragging the last running stride into guard.
      if (leg.planted) {
        const turn = atan2(sin(leg.angle - g.yaw), cos(leg.angle - g.yaw))
        if ((changed && !stride) || abs(turn) > 0.72 || hypot(leg.x - worldX, leg.z - worldZ) > 0.28) {
          leg.planted = false
          leg.adjust = 0.112
        }
      }
      if (leg.adjust) {
        leg.adjust = max(0, leg.adjust - dt)
        if (!touching && !blend && height > 0.055 && leg.adjust < 0.045) leg.adjust = 0
      }
      if (touching && !leg.planted && !leg.adjust) {
        leg.planted = true
        leg.x = worldX
        leg.z = worldZ
        leg.angle = g.yaw
        leg.heading = heading
      }
      goal.copy(ankle)
      if (leg.planted || leg.adjust) {
        const w = leg.planted ? 1 : ease(0.045, 0.112, leg.adjust)
        const turn = leg.heading - heading
        yaw.setFromAxisAngle(up, atan2(sin(turn), cos(turn)) * w)
        shoe.premultiply(yaw)
        relative.premultiply(yaw)
        toe.applyQuaternion(yaw)
        goal.x += (c * (leg.x - x) - s * (leg.z - z) - toe.x - ankle.x) * w
        goal.z += (s * (leg.x - x) + c * (leg.z - z) - toe.z - ankle.z) * w
      }
      let low = Infinity
      for (const p of leg.points) low = min(low, sole.copy(p).applyQuaternion(relative).y)
      if (leg.adjust) {
        const u = leg.adjust / 0.112
        goal.y = max(goal.y, 0.002 - low + 0.09 * sin(PI * u))
      } else if (leg.planted) goal.y = 0.002 - low + height
      else goal.y = max(goal.y, 0.002 - low + height * (1 - blend))
      solveKnee(leg)
    }
  }
  return { reset, solve }
}
