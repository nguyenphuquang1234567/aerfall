// The white parts of a moth's print are holes. A second wingbeat turns
// those exact holes red. All five prints live in the deck's fixed frame.
import { smooth, turn, lerp } from '../combat.js'
import { rim } from '../rift/duel.js'
const { abs, cos, sin, hypot, atan2, min, max, exp } = Math

export const name = 'Death’s-Head Silk',
  duration = 6.62
export const strikes = [
  [1.78, 'wings', 0.96, 2200, 'mh_beat', 0.38],
  [2.59, 'pleat', 0.75, 2050, 'mh_stitch', 0.36],
  [3.55, 'ocelli', 0.9, 2510, 'mh_beat', 0.45],
  [4.34, 'blink', 0.73, 2240, 'mh_snap', 0.42],
  [5.49, 'pinned', 1.09, 3850, 'mh_pin', 0.89],
]
export const advice = {
  wings: 'Slip between the wings',
  pleat: 'Leave the seam',
  ocelli: 'Enter either ivory eye',
  blink: 'Get out of both eyes',
  pinned: 'Leave the moth or parry',
}
export const music = [
  [0.04, 'mh_hatch', 0.58],
  [0.28, 'mh_sigh', 0.32],
  [0.63, 'mh_open', 0.77],
  [1.06, 'mh_string', 0.5, 1.07, -0.35],
  [1.42, 'mh_sweep', 0.65, 1, 0.52],
  [1.99, 'mh_string', 0.55, 1.34, 0.32],
  [2.28, 'mh_flock', 0.64, 1.17, -0.45],
  [2.76, 'mh_open', 0.6, 1.16],
  [2.96, 'mh_string', 0.6, 0.87, 0.41],
  [3.23, 'mh_sweep', 0.69, 1.12, -0.52],
  [3.77, 'mh_string', 0.51, 1.49, -0.36],
  [3.98, 'mh_flock', 0.65, 1, 0.54],
  [4.47, 'mh_hatch', 0.58, 1.27],
  [4.74, 'mh_dive', 0.86],
  [5.69, 'mh_shed', 0.55],
]
export const clips = [
  ...new Set([...music.map((row) => row[1]), ...strikes.map((row) => row[4]), 'mh_wound']),
]
export function begin(a, f) {
  a.moth = true
  a.bearing = f.yaw
  a.yaw = atan2(f.x - f.ox, f.z - f.oz)
}
// Non-positive distance means danger, including the boundary.
// Keep these constants shared with the fragment shader for the deck.
export const eyeOffset = 3.14,
  aspect = 1.28
export const waist = (v) => 0.54 * (1 - exp(-0.069 * v * v))
export function distance(p, u, v) {
  const x = abs(u)
  if (p.index === 4) {
    const h = v + 0.46,
      k = v - 1.07
    return min(
      hypot(x * 0.72, v) - 2.23,
      hypot((x - 2.28) * 0.75, h + 0.33 * x) - 1.92,
      hypot(x - 1.83, k - 0.34 * x) - 1.61,
    )
  }
  const d = p.index < 2 ? x - waist(v) : hypot(x - eyeOffset, v / aspect)
  return (d - p.r) * (p.shelter ? -1 : 1)
}
export function inside(p, x, z) {
  return distance(p, (x - p.x) * p.c - (z - p.z) * p.s, (x - p.x) * p.s + (z - p.z) * p.c) <= 0
}
export function lock(p, a, f) {
  const i = p.index
  p.moth = true
  p.shelter = i === 0 || i === 2
  p.r = [0.89, 2.01, 1.44, 2.13, 0][i]
  p.yaw = a.view + a.sign * (i === 0 ? 0.24 : -0.48)
  if (i === 1 || i === 3) {
    const prior = a.marks[i - 1]
    p.yaw = prior.yaw
    p.x = prior.x
    p.z = prior.z
  } else if (i === 0) {
    // At the rail put the waist on the inside, never outside the deck.
    const c = cos(p.yaw),
      s = sin(p.yaw),
      side = (p.x * c - p.z * s) * a.sign > 7.5 ? -a.sign : a.sign
    p.x += side * 3.03 * c
    p.z -= side * 3.03 * s
  } else if (i === 2) {
    // Fit both pupils on the deck. At the edge align the pair to the rail
    // and allow for the curvature of the platform between their centres.
    const r = hypot(p.x, p.z)
    if (r > rim - 0.68 - eyeOffset) {
      const tangent = atan2(p.x, p.z)
      p.yaw = tangent + (cos(p.yaw - tangent) < 0 ? Math.PI : 0)
      const inset = min(1, 12.38 / r)
      p.x *= inset
      p.z *= inset
    }
  } else if (i === 4) p.yaw = atan2(p.x - f.ox, p.z - f.oz)
  // Her flight also commits at the tell. Each destination is reached
  // before the next one is picked. Never chase a player through a dodge.
  p.fromX = f.ox
  p.fromZ = f.oz
  p.bearing = f.yaw
  const side = a.sign * [1.22, -1.53, -0.78, 1.44, 0][i]
  const reach = i === 4 ? 1.19 : 4.36
  const facing = i === 4 ? p.yaw : a.view
  const x = p.x + cos(facing) * side - sin(facing) * reach
  const z = p.z - sin(facing) * side - cos(facing) * reach
  p.tx = x
  p.tz = z
  // At the rail slide the landing around the mark, preserving the
  // sword's reach. A radial clamp would put the caster on the target.
  const limit = rim - 0.08
  if (hypot(x, z) > limit) {
    const r = hypot(p.x, p.z),
      length = hypot(side, reach)
    const arc = Math.acos(min(1, max(-1, (r * r + length * length - limit * limit) / (2 * r * length))))
    const yaw = atan2(p.x, p.z) + (p.x * z - p.z * x < 0 ? -arc : arc)
    p.tx = p.x - length * sin(yaw)
    p.tz = p.z - length * cos(yaw)
  }
  p.face = atan2(p.x - p.tx, p.z - p.tz)
  if (i === 4) p.yaw = p.face
  p.s = sin(p.yaw)
  p.c = cos(p.yaw)
}
export function advance(f, g, a) {
  const t = a.t,
    p = a.marks.at(-1)
  if (!p) {
    f.yaw = turn(a.bearing, a.yaw, smooth(0, 0.55, t))
    return
  }
  const d = t - p.time,
    dive = p.index === 4
  const u = smooth(dive ? -0.34 : -p.lead, dive ? -0.008 : -0.16, d)
  const swing = a.sign * (p.index % 2 ? -1 : 1) * sin(Math.PI * u) * (dive ? 0.33 : 0.76)
  const x = lerp(p.fromX, p.tx, u) + cos(a.view) * swing,
    z = lerp(p.fromZ, p.tz, u) - sin(a.view) * swing
  const k = min(1, rim / max(0.001, hypot(x, z)))
  f.move(g, x * k, z * k)
  f.yaw = turn(p.bearing, p.face, smooth(-p.lead, -0.21, d))
  if (dive) f.yaw = turn(f.yaw, atan2(g.x, g.z), smooth(0.47, 1.13, d))
}
