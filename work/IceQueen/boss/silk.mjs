// Guides for the Hard clips. Work in the arena frame so a change of heading
// doesn't rotate all the trailing sections at once. No runtime physics state.
import { polishPose } from './bake.mjs'
import { Vector3, Quaternion, MathUtils } from 'three'
const { min, max, sin, cos, exp, abs, tanh } = Math
const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const world = (o) => o.getWorldQuaternion(new Quaternion())
const direction = (a, b) => b.clone().sub(a).normalize()
const axis = vec(0, 1, 0)

// Move the embroidered tube around the forearm. Its swivel follows gravity
// and the drag on the free edge. The hand itself retains its authored pose.
export function cuff(r, dt) {
  const joint = r.list[0].parent
  const pivot = r.list[0].getWorldPosition(vec())
  const velocity = pivot
    .clone()
    .sub(r.pivot || pivot)
    .divideScalar(dt)
  r.pivot = pivot
  r.speed ??= vec()
  r.speed.lerp(velocity, 1 - exp(-dt * 14))
  const hanging = direction(pivot, r.list[1].getWorldPosition(vec()))
  const down = vec(0, -1, 0).addScaledVector(r.speed, -0.127)
  const along = axis.clone().applyQuaternion(world(joint))
  // The cross product gives signed torque without flipping at +/- pi.
  const target = 0.84 * tanh(hanging.cross(down).dot(along) * 1.53)
  r.roll ??= 0
  r.rate ??= 0
  for (let i = 0; i < 4; i++) {
    r.rate += (((target - r.roll) * 221 - r.rate * 20.8) * dt) / 4
    r.roll += (r.rate * dt) / 4
  }
  joint.rotateY(r.roll)
}

// A pressure front travels from nape to ends. Delayed samples of the
// attachment velocity and turn rate let the individual locks unfold on
// braking and make the lining follow the arm through a change of direction.
export function billow(r, t, dt, turn, wind, facing, pulse) {
  const { base, rest, n, hair, id, density, edge, length } = r
  const motion = base[0].clone().sub(r.origin || base[0])
  r.origin = base[0].clone()
  const rate = motion.clone().divideScalar(dt)
  r.flow ??= vec()
  r.flow.lerp(rate, 1 - exp(-dt * (hair ? 18 : 14)))
  const accel = r.flow
    .clone()
    .sub(r.last || r.flow)
    .divideScalar(dt)
  r.last = r.flow.clone()
  r.history ??= []
  const speed = Math.hypot(r.flow.x, r.flow.z)
  const pull = r.flow.clone().multiplyScalar(-1 / (hair ? 7.3 : 5.6))
  pull.y *= 0.53
  pull.addScaledVector(accel.clampLength(0, 72), hair ? -0.009 : -0.013)
  pull.addScaledVector(wind.clone().clampLength(0, 78), hair ? 0.01 : 0.006)
  pull.y = min(pull.y, hair ? 0.88 : 0.71)
  const lift = tanh(speed * 0.139 + 0.44 * abs(turn))
  r.history.push({ turn, pull, lift, pulse })
  const awake = MathUtils.smoothstep(t, 0, 0.42)
  for (let k = 1; k <= n; k++) {
    const u = k / n
    const delay = u ** 1.43 * (hair ? 0.225 * density + 0.056 * edge : 0.157)
    const sample = max(0, r.history.length - 1 - delay / dt),
      j = Math.floor(sample)
    const a = r.history[j],
      b = r.history[Math.ceil(sample)]
    const mix = sample - j
    const eddy = a.pull.clone().lerp(b.pull, mix)
    const spin = a.turn + (b.turn - a.turn) * mix
    const sweep = a.lift + (b.lift - a.lift) * mix
    const blast = a.pulse + (b.pulse - a.pulse) * mix
    const tangent = direction(base[k - 1], base[k])
    const wave = t - delay
    if (hair) {
      const spread = (id - 3) / 3
      // Root follows the parting, shoulder sections carry the volume.
      // The light, curved last sections can overtake the heavier centre.
      const ripple =
        sin(wave * 9.2 + id * 0.93 - 3.85 * u) + 0.42 * sin(wave * 14.36 + id * 1.73 - u * 3.09)
      const flare =
        cos(wave * 7.65 + id * 0.73 - 4.7 * u) + 0.38 * cos(wave * 12.6 + id * 2.61 - 2.44 * u)
      const bow = sin(Math.PI * u)
      const air = vec(
        0.14 * spread + (0.35 + 0.81 * u) * spin + 0.26 * ripple * u,
        0.11 * flare +
          (0.42 + 0.15 * density) * sweep +
          0.34 * blast +
          0.17 * abs(spin) +
          0.19 * bow -
          0.17,
        -0.23 - 0.32 * abs(spin) - 0.22 * bow + 0.28 * flare * u,
      ).applyQuaternion(facing)
      const influence = awake * MathUtils.smoothstep(u, 0.01, 0.72)
      tangent.addScaledVector(air, influence).addScaledVector(eddy, influence * (0.73 + 0.27 * edge))
      tangent.y += influence * (0.12 * sweep + 0.13 * blast + 0.19 * u * flare - 0.15)
      // Direct a reversing current around the shoulders, not through them.
      const local = tangent.clone().applyQuaternion(facing.clone().invert())
      local.z = min(local.z, -0.16 - 0.12 * bow + 0.09 * u)
      local.x += spread * (0.05 + 0.1 * sweep)
      tangent.copy(local.applyQuaternion(facing))
    } else {
      const hem = direction(rest[k - 1], rest[k])
      const air = vec(
        id * (0.24 + 0.13 * blast),
        -0.57 + 0.35 * sweep + 0.28 * blast,
        -0.19,
      ).applyQuaternion(facing)
      const ripple = sin(11.9 * wave + id * 2.57 - u * 4.31)
      tangent.lerp(hem, 0.36 + 0.41 * u)
      tangent.addScaledVector(eddy, 0.22 + 0.52 * u).addScaledVector(air, 0.73 * u)
      tangent.y += 0.17 * ripple * u - 0.14 * u
      tangent.x += 0.16 * u * cos(9.8 * wave - id - 4.1 * u)
    }
    rest[k].copy(rest[k - 1]).addScaledVector(tangent.normalize(), length[k])
    // Advect the old positions together. This preserves relative velocity
    // while stopping a 16 m/s jump from pulling every section string-tight.
    const advect = hair ? 0.96 - 0.095 * u : 0.86 - 0.09 * u
    r.pts[k].addScaledVector(motion, advect)
    r.old[k].addScaledVector(motion, advect)
  }
}

// Filter absolute orientations, then rebuild each parent-relative transform.
// Smoothing relative angles alone leaves the full angular velocity of the
// arm and head on every child. Keep the length of each link unchanged.
export function followThrough(frames, bones, rods, polish) {
  const links = rods.filter((r) => r.hair || r.sleeve)
  const indices = new Map(bones.map((o, i) => [o, i]))
  const worldTracks = []
  for (const row of frames) {
    const world = []
    function rotation(b) {
      const j = indices.get(b)
      if (j == null) return new Quaternion()
      return (world[j] ??= rotation(b.parent).clone().multiply(row[j].q))
    }
    for (const r of links) for (const joint of r.list) rotation(joint)
    worldTracks.push(world)
  }
  for (const r of links) {
    let parent = indices.get(r.list[0].parent)
    for (const [i, joint] of r.list.entries()) {
      const idx = indices.get(joint)
      const data = worldTracks.map((w) => [{ q: w[idx], p: axis }])
      const span = r.hair ? 3.71 + 0.62 * i : 4.1 + 0.58 * i
      polishPose([joint], data, span, undefined, (r.hair ? 0.46 : 0.39) * i)
      for (const [j, row] of frames.entries()) {
        const w = worldTracks[j]
        w[idx] = data[j][0].q
        row[idx].q.copy(w[parent]).invert().multiply(w[idx]).normalize()
      }
      parent = idx
    }
  }
  // The leading joint of a sleeve is attached to a moving elbow. Ease
  // that one relative channel too so its embroidered trim stays smooth.
  polish(frames, 2.26, (o) => /Sleeve/.test(o.name), 0, true)
  polish(frames, 3.16, (o) => /^Hair/.test(o.name), 0, true)
}
