import { Vector3, Quaternion } from 'three'
import { ease, stepSupport } from './moves.js'
import { glassSupport } from '../zephyr/moves.js'

const { abs, atan2, sin, cos, sqrt, min, max, hypot, PI } = Math

// The authored poses already contain the leg sweep and toe-off. Preserve the
// footprint through direction changes, variable frame times and blended poses.
// Solve in metres in the unrotated character space used by the shared actor.
export function support(nodes, skin, scalar) {
  const v = () => new Vector3(),
    q = () => new Quaternion()
  const up = v().set(0, 1, 0),
    lateral = v().set(1, 0, 0)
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
  const identity = q(),
    original = v()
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
    const joints = [hip, knee, foot].map((bone) => ({ bone, before: q(), offset: q() }))
    return {
      hip,
      knee,
      foot,
      front,
      points,
      joints,
      inv: foot.rest.clone().invert(),
      planted: false,
      adjust: 0,
      release: 0,
    }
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
    // Preserve the clip's bend plane when the pinned toe moves relative
    // to the pelvis. Projecting against the new axis directly can flip it.
    original.subVectors(ankle, origin).normalize()
    pole.addScaledVector(original, -pole.dot(original))
    pole.applyQuaternion(delta.setFromUnitVectors(original, axis))
    if (pole.lengthSq() < 1e-7) pole.set(0, 0, 1)
    pole.setLength(sqrt(max(0, a * a - h * h))).addScaledVector(axis, h)
    aim(thigh, ray.subVectors(joint, origin), target.copy(pole))
    aim(shin, ray.subVectors(ankle, joint), target.copy(axis).multiplyScalar(d).sub(pole))
    hip.quaternion.copy(local.invert()).multiply(thigh)
    knee.quaternion.copy(thigh.invert()).multiply(shin)
    foot.quaternion.copy(shin.invert()).multiply(shoe)
  }
  let time,
    previous,
    landing = -1,
    stopTime = 0
  function reset() {
    for (const leg of legs) {
      leg.planted = false
      leg.push = null
      leg.adjust = leg.release = 0
      leg.recover = false
    }
    landing = -1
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
    // On a stop, transfer weight to the lower boot first. Once the other
    // foot accepts the weight, the support foot can return to guard.
    if (previous && !stride && !g.action) {
      landing = legs[0].planted ? 0 : legs[1].planted ? 1 : +(legs[1].lift < legs[0].lift)
      if (!legs[0].planted && !legs[1].planted && abs(legs[1].lift - legs[0].lift) < 0.13)
        landing = +(legs[1].foot.getWorldPosition(sole).z > legs[0].foot.getWorldPosition(ankle).z)
      stopTime = 0
    }
    if (stride || g.action) landing = -1
    if (landing >= 0) stopTime += dt
    previous = stride
    time = g.time
    // On a short step, take the extra compression as the planted leg
    // lengthens. The initial coil already folds the hips under the pistol.
    const brace = g.glass ? glassSupport : stepSupport
    const right = brace(g.action, 0)
    const left = brace(g.action, 1)
    const f = (g.action?.t ?? 0) * 60
    const distance = g.action?.cutDistance
    const shortCut = distance != null && (right > 0 || left > 0)
    // A short cut travels over the instep instead of following the high
    // arc of the chase. Rejoin the baked pelvis as the leading heel lands.
    const loading = (left + right) * (1 - blend)
    const arc = shortCut ? ease(2, 7, f) - ease(7, 12, f) : 0
    const drop = shortCut ? (right ? 22 : 18) * arc : 6.5 * ease(3.5, 6.5, f)
    nodes.Hips.position.y -= drop * loading
    for (let i = 0; i < 2; i++) {
      const leg = legs[i]
      const hold = i ? left : right
      // A compact leading step clears the floor without hiking the knee
      // to the height needed to chase. Bring the trailing foot up only
      // after the heel strike when the root has actually moved.
      let height = scalar(7 + i) * (1 - hold)
      if (shortCut && !hold) height *= 1 - 0.52 * loading * arc
      if (shortCut && right && !i)
        height = (height + 0.115 * right * ease(11, 13, f)) * ease(0.02, 0.17, distance)
      if (stride) leg.lift = height
      const catching = i === landing
      // Do not clamp an airborne foot to the *next* clip's floor
      // while the outgoing knee is still folded near the hip.
      if (changed) {
        leg.release = 0
        leg.recover = false
        leg.adjust = min(0.112, leg.adjust)
      }
      // Keep the takeoff footprint as a reference in the air. Switching
      // to the long stride when the sole just clears 25 mm can move it
      // half a metre, then pin it again with a fully extended knee.
      if (!shortCut || !hold || changed) leg.push = null
      else if (leg.planted && f <= 3) leg.push = g.action
      const push = !!leg.push && leg.push === g.action
      const unpin = height >= 0.025 || (push && !leg.planted)
      if (unpin && leg.planted) {
        if (changed) leg.adjust = 0.112
        else if (stride || (hold && !push)) leg.release = 0.085
        leg.planted = false
      }
      // Retain only the correction on toe-off and fade it over the
      // moving source pose. A hard IK switch here produces a lateral pop.
      if (leg.release) {
        leg.release = max(0, leg.release - dt)
        if (unpin) {
          const w = ease(0, 0.085, leg.release)
          for (const { bone, offset } of leg.joints)
            bone.quaternion.premultiply(delta.copy(identity).slerp(offset, w))
        } else leg.release = 0
      }
      if (unpin && !leg.adjust && !blend && !leg.release && !loading) continue
      leg.foot.getWorldPosition(ankle)
      leg.foot.getWorldQuaternion(shoe)
      relative.copy(shoe).multiply(leg.inv)
      if (push) {
        // Keep the heel lower while the pelvis is still over the foot.
        const pitch = Math.asin(max(-1, min(1, -sole.set(0, 0, 1).applyQuaternion(relative).y)))
        const flatten = max(0, pitch - (i ? 0.32 : 0.56)) * hold * (1 - ease(0.17, 0.38, distance))
        relative.multiply(delta.setFromAxisAngle(lateral, -flatten))
        shoe.copy(relative).multiply(leg.foot.rest)
      }
      // A trailing support boot must keep its heel raised while the
      // pelvis passes it. Flattening it here would straighten the knee
      // completely, followed by a snap as the player steps back to guard.
      if ((catching && leg.planted) || leg.recover) {
        const behind = -s * (leg.x - x) - c * (leg.z - z)
        const roll = ease(0.13, 0.49, behind) * ease(0, 0.087, stopTime)
        const pitch = Math.asin(max(-1, min(1, -sole.set(0, 0, 1).applyQuaternion(relative).y)))
        const extra = max(0, roll * 1.18 - pitch) * (leg.recover ? ease(0.034, 0.145, leg.adjust) : 1)
        relative.multiply(delta.setFromAxisAngle(lateral, extra))
        shoe.copy(relative).multiply(leg.foot.rest)
      }
      let clearance = Infinity
      if ((blend || catching) && !leg.planted) {
        for (const p of leg.points)
          clearance = min(clearance, ankle.y + sole.copy(p).applyQuaternion(relative).y)
      }
      const landingWeight = catching ? ease(0, 0.082, stopTime) : 0
      // Keep the swing boot on one descending arc until the pelvis has
      // settled. An early pin would force a second step a few frames later.
      const swing = landing >= 0 && !catching && !leg.planted ? 0.066 * sin(PI * blend) : 0
      const touching =
        !unpin && swing < 0.015 && (!blend || leg.planted || clearance * (1 - landingWeight) < 0.018)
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
        const gap = hypot(leg.x - worldX, leg.z - worldZ)
        const recover = catching && !blend && legs[1 - i].planted
        if (recover) landing = -1
        if (
          abs(turn) > 0.72 ||
          (recover && gap > 0.06) ||
          (!catching && ((changed && !stride) || (!push && gap > 0.28 + 0.27 * hold)))
        ) {
          leg.planted = false
          leg.push = null
          leg.recover = recover
          leg.adjust = recover ? 0.165 : 0.112
        }
      }
      if (leg.adjust) {
        leg.adjust = max(0, leg.adjust - dt)
        if (touching && leg.adjust < 0.006) leg.adjust = 0
        if (!leg.adjust) leg.recover = false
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
      if (leg.planted || leg.adjust || push) {
        let w = 1
        if (leg.adjust) w = leg.recover ? ease(0.034, 0.149, leg.adjust) : ease(0.045, 0.112, leg.adjust)
        else if (!leg.planted) {
          // Once the leading heel catches, falling clearance must not
          // draw the swing foot back toward its old contact.
          const release = max(ease(0.018, 0.07, height), ease(10, 12.5, f))
          w = 1 - (1 - hold) * release
        }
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
        const u = leg.adjust / (leg.recover ? 0.165 : 0.112)
        goal.y = max(goal.y, 0.002 - low + (leg.recover ? 0.063 : 0.09) * sin(PI * u))
      } else if (leg.planted || (push && !blend)) goal.y = 0.002 - low + height
      else if (catching) goal.y = 0.002 - low + max(0, clearance - 0.002) * (1 - landingWeight)
      else {
        // Pass the original toe-off clearance before releasing the pin.
        // During takeoff the guard blend may still be close to the floor.
        const lift = max(leg.release ? min(0.026, height) : 0, height * (1 - blend))
        goal.y = max(goal.y, 0.002 - low + lift)
      }
      if (swing) goal.y = max(goal.y, 0.002 - low + swing)
      const saveOffset = (stride || hold) && leg.planted
      if (saveOffset) for (const j of leg.joints) j.before.copy(j.bone.quaternion).invert()
      solveKnee(leg)
      if (saveOffset)
        for (const j of leg.joints) j.offset.multiplyQuaternions(j.bone.quaternion, j.before)
    }
  }
  return { reset, solve }
}
