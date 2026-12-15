import { Vector3, Quaternion } from 'three'
import { clamp, smooth, turn } from '../combat.js'

// Directions in a pose are unit vectors in chest space. The rest of the
// channels (crouch, torsion, wrist roll, fingers...) are ordinary scalars.
function compile(keys, axes) {
  const rows = keys.map(([time, pose]) => {
    const value = Float64Array.from(pose)
    for (const i of axes) new Vector3().fromArray(value, i).normalize().toArray(value, i)
    return { time, value, slope: new Float64Array(value.length) }
  })
  for (let j = 1; j < rows.length - 1; j++) {
    const prev = rows[j - 1],
      next = rows[j + 1]
    const { time, value, slope } = rows[j]
    const left = time - prev.time,
      right = next.time - time
    // Harmonic mean keeps short beats from overshooting adjacent holds.
    for (let i = 0; i < value.length; i++) {
      const a = (value[i] - prev.value[i]) / left,
        b = (next.value[i] - value[i]) / right
      if (a * b > 0) slope[i] = (2 * a * b) / (a + b)
    }
    for (const i of axes) {
      const v = new Vector3().fromArray(value, i)
      // Tangents must lie on the sphere. Carry momentum around a corner,
      // stopping only at actual reversals and held keys.
      const incoming = new Vector3()
        .fromArray(prev.value, i)
        .projectOnPlane(v)
        .multiplyScalar(-1 / left)
      const outgoing = new Vector3()
        .fromArray(next.value, i)
        .projectOnPlane(v)
        .multiplyScalar(1 / right)
      const speed = Math.min(incoming.length(), outgoing.length())
      incoming
        .normalize()
        .add(outgoing.normalize())
        .multiplyScalar(speed * 0.5)
        .toArray(slope, i)
    }
  }
  return rows
}

export function posePlayer(book, rest, ready, axes, blendTime) {
  const tracks = Object.fromEntries(Object.entries(book).map(([id, keys]) => [id, compile(keys, axes)]))
  const idle = compile(
    [
      [0, rest],
      [1, ready],
    ],
    axes,
  )
  const from = new Vector3(),
    to = new Vector3(),
    arc = new Quaternion(),
    identity = new Quaternion()
  const out = new Float64Array(rest.length),
    source = out.slice(),
    velocity = out.slice(),
    carry = out.slice()
  let field, last, previous, start
  function interpolate(a, b, t) {
    const span = b.time - a.time
    const x = clamp((t - a.time) / span),
      h = x * x * (3 - 2 * x)
    const m = span * x * (1 - x) * (1 - x),
      n = -span * x * x * (1 - x)
    for (let i = 0; i < out.length; i++) {
      out[i] = a.value[i] + (b.value[i] - a.value[i]) * h + m * a.slope[i] + n * b.slope[i]
    }
    for (const i of axes) {
      from.fromArray(a.value, i)
      to.fromArray(b.value, i)
      arc.setFromUnitVectors(from, to).slerp(identity, 1 - h)
      from.applyQuaternion(arc).toArray(out, i)
      for (let k = i; k < i + 3; k++) out[k] += m * a.slope[k] + n * b.slope[k]
      from.fromArray(out, i).normalize().toArray(out, i)
    }
  }
  const prior = out.slice(),
    sum = out.slice()
  // Sample the authored curve on both sides of the beat. A symmetric
  // kernel rounds short direction changes without a frame of playback lag.
  // Shift the centre of mass first, the hand still arrives on the beat.
  const radius = Math.min(0.05, blendTime * 0.28)
  const weights = [1, 4, 6, 4, 1]
  function sample(track, t) {
    sum.fill(0)
    let k = 1
    for (let i = 0; i < 5; i++) {
      const u = t + (i - 2) * radius
      while (k < track.length - 1 && u > track[k].time) k++
      interpolate(track[k - 1], track[k], u)
      for (let j = 0; j < out.length; j++) {
        const lead =
          j < 4 ? 0.24 : (j >= axes[0] && j < axes[1]) || (j >= axes[2] && j < axes[3]) ? 0.12 : 0
        sum[j] += (out[j] * weights[i] * (1 + lead * (i - 2))) / 16
      }
    }
    out.set(sum)
    for (const i of axes) from.fromArray(out, i).normalize().toArray(out, i)
  }
  return function play(f, id, t) {
    const time = f.clock,
      reset = field !== f || time < last
    const dt = reset ? 0 : time - last
    const clip = tracks[id] || idle[f.state === 'ready' ? 1 : 0]
    if (reset || clip !== previous) {
      start = reset ? time - blendTime : time - dt
      source.set(out)
      carry.set(velocity)
      previous = clip
    }
    field = f
    last = time
    prior.set(out)
    if (!id) out.set(clip.value)
    else sample(clip, t)
    // An interruption can start halfway through a sweep. Ease the outgoing
    // velocity away instead of freezing that pose for the entire blend.
    const u = clamp((time - start) / blendTime)
    if (u < 1 && !reset) {
      const w = smooth(0, 1, u),
        tail = u * (1 - u) ** 2 * blendTime
      for (let i = 0; i < out.length; i++) out[i] = source[i] * (1 - w) + out[i] * w + carry[i] * tail
      for (const i of axes) from.fromArray(out, i).normalize().toArray(out, i)
    }
    if (reset) velocity.fill(0)
    else if (dt > 0)
      for (let i = 0; i < out.length; i++) velocity[i] = clamp((out[i] - prior[i]) / dt, -8, 8)
    return out
  }
}

// Preserve the takeoff, apex and contact times. Horizontal travel and
// collision still use the authored timeline in the encounter.
export function arcHeight(t, start, end) {
  const p = clamp((t - start) / (end - start))
  return p === 0 || p === 1 ? 0 : Math.sin(Math.PI * p) ** 2
}

// Each foot keeps its own world-space heading until it is unloaded.
// One stance per actor, advanced only by the encounter's simulation clock.
export function footwork(legs, { threshold, duration, height, shift }) {
  let step,
    airborne = false
  const stance = { x: 0, y: 0, lean: 0, yaw: 0 }
  let speed = 0
  return function update(yaw, air, dt, reset) {
    if (reset) {
      step = null
      airborne = false
      stance.yaw = yaw
      stance.x = stance.y = stance.lean = 0
      speed = 0
      for (const leg of legs) {
        leg.yaw = yaw
        leg.lift = 0
      }
    }
    // Follow the live target without snapping into a full-speed pivot.
    // Airborne turns are choreographed and must arrive on the contact frame.
    if (air > 0 || airborne) {
      if (!airborne) stance.takeoff = turn(yaw, stance.yaw, 1) - yaw
      if (air >= 0.35 || !air) stance.takeoff = 0
      stance.yaw = turn(stance.yaw, yaw, 1) + stance.takeoff * (1 - smooth(0, 0.35, air))
      speed = 0
    } else if (dt > 0) {
      const offset = turn(yaw, stance.yaw, 1) - yaw
      const k = 29,
        decay = Math.exp(-k * dt)
      const v = speed + k * offset
      const delta = (offset + v * dt) * decay - offset
      const next = clamp((speed - k * v * dt) * decay, -6.5, 6.5)
      // Limit angular acceleration too, particularly after Sayo's reverse sweep.
      const limit = 62 * dt
      if (Math.abs(next - speed) > limit || Math.abs(delta) > 6.5 * dt) {
        const old = speed
        speed += clamp(next - speed, -limit, limit)
        stance.yaw += 0.5 * (speed + old) * dt
      } else {
        speed = next
        stance.yaw += delta
      }
    }
    yaw = stance.yaw
    let weight = 0,
      side = 0
    if (air > 0) {
      if (!airborne) {
        stance.takeoffX = stance.x
        stance.takeoffY = stance.y
        stance.takeoffLean = stance.lean
        for (const leg of legs) {
          leg.depart = turn(yaw, leg.yaw, 1) - yaw
          leg.departLift = leg.lift
        }
      }
      airborne = true
      step = null
      const fade = 1 - smooth(0, 0.39, air)
      if (!fade) stance.takeoffX = stance.takeoffY = stance.takeoffLean = 0
      stance.x = stance.takeoffX * fade
      stance.y = stance.takeoffY * fade
      stance.lean = stance.takeoffLean * fade
      for (const leg of legs) {
        if (!fade) leg.depart = leg.departLift = 0
        leg.yaw = yaw + leg.depart * fade
        leg.lift = leg.departLift * fade
      }
      return stance
    }
    airborne = false
    if (!step) {
      const a = turn(yaw, legs[0].yaw, 1) - yaw,
        b = turn(yaw, legs[1].yaw, 1) - yaw
      const size = Math.max(Math.abs(a), Math.abs(b))
      if (size > threshold) {
        const lead = Math.abs(a - b) < 0.001 ? (a > 0 ? 1 : 0) : Math.abs(a) > Math.abs(b) ? 0 : 1
        const leg = legs[lead]
        step = {
          leg,
          start: leg.yaw,
          end: turn(leg.yaw, yaw, 1) + clamp(speed * duration * 0.68, -0.62, 0.62),
          elapsed: 0,
          length: duration * (1 - 0.35 * smooth(0.32, 1.1, size)),
        }
      }
    }
    if (step) {
      step.elapsed += dt
      const { leg, start, elapsed, length } = step
      const u = clamp(elapsed / length)
      weight = Math.sin(Math.PI * u) ** 2
      side = leg.s
      // Aim ahead of the pivot. Set a fixed landing point so the sole
      // has zero horizontal velocity on both contact frames.
      leg.yaw = start + (step.end - start) * smooth(0, 1, u)
      leg.lift = height * weight
      if (u >= 1) {
        leg.lift = 0
        step = null
      }
    }
    const blend = reset ? 1 : 1 - Math.exp(-dt * 22)
    stance.x += (-side * shift * weight - stance.x) * blend
    stance.y += (0.012 * weight - stance.y) * blend
    stance.lean += (side * 0.021 * weight - stance.lean) * blend
    return stance
  }
}

// Stagger, defeat and skipping an intro can all cancel a jump. Keep the
// current altitude and remaining spin until the interrupted pose lands.
export function landing() {
  let previous, drop
  const pose = { height: 0, air: 0, spin: 0 }
  return (id, dt, reset, height, air, spin = 0) => {
    if (reset || height > 0) drop = null
    else if (!drop && previous !== id && pose.height > 0.001) {
      drop = { ...pose, elapsed: 0, duration: Math.min(0.46, 0.13 + 0.18 * Math.sqrt(pose.height)) }
    }
    previous = id
    if (drop) {
      drop.elapsed += dt
      const u = smooth(0, drop.duration, drop.elapsed)
      height = drop.height * (1 - u)
      air = drop.air * (1 - u)
      spin = turn(drop.spin, 0, u)
      if (u === 1) drop = null
    }
    pose.height = height
    pose.air = air
    pose.spin = spin
    return pose
  }
}
