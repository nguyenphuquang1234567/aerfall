// Arena coordinates throughout. Every lock records the target once, before
// the weapon starts moving. Neither the camera nor the dash can retarget it.
import { smooth, lerp } from '../combat.js'
const { sin, cos, hypot, atan2, max, min, sqrt, abs } = Math
export const riseAt = [0.59, 0.81, 1.04]
// The cutting edge sits below the shaft. Both the axe and the leading
// edge of its trail reach the landing point on the last part of the swing.
export const axePitch = (swing) => -2.28 + 2.64 * swing
// The pose holds through contact even on a miss. Hitstop needs a hit or parry.
export const thrust = (d) => smooth(-0.165, 0, d) - smooth(0.19, 0.51, d)
export const reap = (d) =>
  -2.22 * smooth(-0.71, -0.32, d) +
  1.96 * smooth(-0.155, 0, d) +
  2.18 * smooth(0.036, 0.198, d) -
  0.38 * smooth(0.205, 0.47, d)
export const cleave = (d) =>
  smooth(-0.173, 0, d) - 0.028 * smooth(0.09, 0.15, d) + 0.021 * smooth(0.15, 0.224, d)
export const blows = [
  [1.76, 'pierce', 0.77, 1570, 'pike', 0.35],
  [2.55, 'reap', 0.76, 1740, 'scythe', 0.46],
  [3.36, 'inter', 0.78, 2110, 'axe', 0.59],
  [4.34, 'execute', 0.94, 3080, 'verdict', 0.78],
]
export function muster(a, f) {
  a.yaw = atan2(f.x - f.ox, f.z - f.oz)
  a.bait = { x: f.x, z: f.z }
  a.origin = { x: f.ox, z: f.oz }
  // Spread in front of the player's shoulder. At the rail move the whole
  // group inward, so two knights can't come up in the same footprint.
  const k = min(1, 9.45 / max(0.001, hypot(f.x, f.z)))
  a.graves = [-1, 1, 0].map((side, i) => {
    const u = i === 2 ? 0.88 * a.sign : side * a.sign * (i ? 2.21 : 2.76),
      v = i === 2 ? 3.67 : 1.72
    return {
      x: f.x * k + u * cos(a.view) - v * sin(a.view),
      z: f.z * k - u * sin(a.view) - v * cos(a.view),
    }
  })
}
export function lock(p, a) {
  const i = p.index,
    b = i === 3 ? a.origin : a.graves[i]
  const dx = p.x - b.x,
    dz = p.z - b.z
  p.range = hypot(dx, dz)
  p.yaw = p.range > 0.001 ? atan2(dx, dz) : a.yaw
  p.s = sin(p.yaw)
  p.c = cos(p.yaw)
  p.r = [0.82, 3.28, 2.14, 1.13][i]
  p.sx = b.x
  p.sz = b.z
  if (i === 1) {
    // The reaper steps in, but the inside of his swing remains an escape.
    p.sx = p.x - 2.19 * p.s
    p.sz = p.z - 2.19 * p.c
    p.inner = 0.68
    p.arc = 1.97
  }
  if (i === 2) {
    p.sx = p.x
    p.sz = p.z
  }
  if (i === 0 || i === 3) {
    // Intersect the ray with the rim, not a clamped endpoint off the line.
    const dot = p.x * p.s + p.z * p.c
    const spare = sqrt(max(0, dot * dot + 13.5 ** 2 - p.x ** 2 - p.z ** 2)) - dot
    p.past = min(i === 0 ? 1.32 : 2.15, max(0, spare))
    if (i === 3) {
      // A melee bait otherwise stacks all three silhouettes inside Liora.
      // Show the backstep in the mark from the start, clipped to the rail.
      const back = dot + sqrt(max(0, dot * dot + 13.5 ** 2 - p.x ** 2 - p.z ** 2))
      p.draw = max(0, min(3.14, back) - p.range)
      p.sx -= p.s * p.draw
      p.sz -= p.c * p.draw
      p.range += p.draw
    }
    p.span = p.range + p.past
  }
}
export function inReach(p, x, z) {
  const u = (x - p.sx) * p.c - (z - p.sz) * p.s,
    v = (x - p.sx) * p.s + (z - p.sz) * p.c
  if (p.kind === 'inter') return hypot(u, v) <= p.r
  if (p.kind === 'reap') return hypot(u, v) >= p.inner && hypot(u, v) <= p.r && abs(atan2(u, v)) <= p.arc
  return abs(u) <= p.r && v >= -0.24 && v <= p.span + 0.24
}
export function cross(f, g, a) {
  const p = a.marks[3]
  if (!p || a.t < p.time - 0.341 || a.landed) return
  const t = a.t - p.time
  if (t < -0.18) {
    const lift = smooth(-0.341, -0.18, t)
    f.move(g, lerp(a.origin.x, p.sx, lift), lerp(a.origin.z, p.sz, lift))
    return
  }
  // Two Hermite segments meet at the locked point with the same speed.
  // Decelerate only after contact, unless there's no space at the rail.
  const speed = min((2 * p.range) / 0.18, (2 * p.past) / 0.105)
  const k = t < 0 ? 1 + t / 0.18 : min(1, t / 0.105)
  const d =
    t < 0
      ? p.range * smooth(0, 1, k) + speed * 0.18 * k * k * (k - 1)
      : p.range + p.past * smooth(0, 1, k) + speed * 0.105 * k * (1 - k) ** 2
  f.move(g, p.sx + p.s * d, p.sz + p.c * d)
  a.landed = t >= 0.105
}
// Same root paths for weapon, contact, shadow and the three return threads.
export function station(a, i, t, out) {
  const b = a.graves[i],
    p = a.marks[i],
    d = t - a.beats[i]
  const yaw = atan2(a.bait.x - b.x, a.bait.z - b.z)
  out.x = b.x
  out.z = b.z
  out.y = 0
  out.yaw = yaw
  if (!p) return out
  const turn = p.yaw - yaw
  out.yaw += atan2(sin(turn), cos(turn)) * smooth(p.start, p.start + 0.23, t)
  if (i === 0) {
    // Pull the haft clear before driving off the rear foot. The point is
    // 2.299 units ahead of the grip, plus the reach of the forward arm.
    const step = p.range - 3.012
    const stride =
      (min(step, 0) - 0.81) * smooth(-0.64, -0.29, d) +
      (max(step, 0) + 0.81) * smooth(-0.188, 0, d) +
      min(0.33, p.past) * smooth(0.047, 0.22, d)
    out.x += stride * p.s
    out.z += stride * p.c
  } else if (i === 1) {
    const step = smooth(-0.73, -0.26, d)
    out.x = lerp(b.x, p.sx, step)
    out.z = lerp(b.z, p.sz, step)
    out.y = 0.18 * sin(Math.PI * step)
  } else {
    // An early push, a suspended apex, then accelerate into the floor.
    const jump = smooth(-0.62, -0.025, d)
    out.x = lerp(b.x, p.x - 1.49 * p.s, jump)
    out.z = lerp(b.z, p.z - 1.49 * p.c, jump)
    const lift = min(1, max(0, (d + 0.62) / 0.28))
    const fall = min(1, max(0, (d + 0.266) / 0.266))
    out.y = 1.52 * (lift * (2 - lift) - fall * fall)
  }
  return out
}
