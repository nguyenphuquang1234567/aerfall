// Two ways of pulling a string. All positions, including the embedded
// notches in the floor, live in the fixed deck frame until recovery.
import { smooth, turn, lerp } from '../combat.js'
import { rim } from '../rift/duel.js'
const { sin, cos, abs, min, max, hypot, atan2 } = Math

export const centipede = {
  name: 'The Ivory Centipede',
  length: 5.09,
  orders: [
    [1.34, 'coil', 0.94, 2240, 'fw_crack', 0.32],
    [2.22, 'whip', 0.76, 2410, 'fw_crack', 0.37],
    [2.98, 'skitter', 0.7, 2460, 'fw_snap', 0.4],
    [4.06, 'fork', 0.94, 3770, 'fw_split', 0.69],
  ],
  music: [
    [0.042, 'fw_pluck', 0.59],
    [0.21, 'fw_legs', 0.56, 1, -0.38],
    [0.53, 'fw_hiss', 0.38, 1.24, -0.36],
    [1.09, 'fw_swipe', 0.75, 1, 0.31],
    [1.55, 'fw_legs', 0.46, 1.56, 0.4],
    [2, 'fw_swipe', 0.71, 1.17, -0.39],
    [2.41, 'fw_pluck', 0.55, 1.44],
    [2.8, 'fw_swipe', 0.72, 1.33, 0.33],
    [3.12, 'fw_legs', 0.59, 1.12, -0.34],
    [3.14, 'fw_hiss', 0.55, 0.92, 0.28],
    [3.78, 'fw_swipe', 0.85, 0.88],
    [4.28, 'fw_legs', 0.38, 1.37, 0.29],
    [4.48, 'fw_pluck', 0.29, 0.79],
  ],
}
export const coffins = {
  name: 'Room for One',
  length: 5.24,
  orders: [
    [1.46, 'aisle', 1.05, 2480, 'fw_door', 0.34],
    [2.42, 'switch', 0.86, 2670, 'fw_door', 0.37],
    [3.25, 'vacancy', 0.75, 2890, 'fw_door', 0.42],
    [4.14, 'entomb', 0.79, 3910, 'fw_bury', 0.72],
  ],
  music: [
    [0.05, 'fw_wake', 0.38],
    [0.31, 'fw_latch', 0.59],
    [0.43, 'fw_bell', 0.46, 1, 0.44],
    [1.22, 'fw_swipe', 0.46, 1.08],
    [1.6, 'fw_bell', 0.52, 1.19, -0.44],
    [1.88, 'fw_latch', 0.46, 1.27],
    [2.22, 'fw_swipe', 0.47, 1.26],
    [2.53, 'fw_bell', 0.5, 1.5, 0.44],
    [2.74, 'fw_latch', 0.5, 1.46],
    [3.06, 'fw_swipe', 0.52, 1.34],
    [3.39, 'fw_latch', 0.78, 0.78],
    [3.59, 'fw_pluck', 0.67, 0.94],
    [3.84, 'fw_swipe', 0.68, 0.81],
    [4.27, 'fw_bell', 0.32, 0.684],
  ],
}
export const clips = [
  ...new Set(
    [centipede, coffins].flatMap((m) => [
      ...m.orders.map((row) => row[4]),
      ...m.music.map((row) => row[1]),
      'fw_contact',
    ]),
  ),
]
export const advice = {
  coil: 'Step across the spine',
  whip: 'Reverse the sidestep',
  skitter: 'Break your run',
  fork: 'Slip between the two spines',
  aisle: 'Enter the ivory aisle',
  switch: 'Change aisles',
  vacancy: 'One more opening',
  entomb: 'Get out of the aisle',
}
export function begin(a, f, hard) {
  a.funeral = true
  a.sx = f.ox
  a.sz = f.oz
  a.startYaw = f.yaw
  a.yaw = atan2(f.x - f.ox, f.z - f.oz)
  a.hard = hard
}

// Local +v runs from tail to mask, +u is across the body. The second
// spine of the final cast uses the orthogonal frame (-v,u).
export const amplitude = 0.79,
  frequency = 0.61
export function spine(p, v) {
  return p.bend * sin(v * frequency)
}
export function lock(p, a, g) {
  p.funeral = true
  p.view = a.view
  p.wall = a.id === 'trace'
  const j = p.index
  const hand = j % 2 ? -a.sign : a.sign
  if (!p.wall) {
    p.bend = amplitude * hand
    p.span = 6.48
    p.r = (j === 3 ? 1.22 : 1.37) + (a.hard ? 0.17 : 0)
    // Cut ahead of a running target. Once the red edge is drawn there is
    // no homing, even during a reversal, dash or camera orbit.
    const speed = hypot(g.vx, g.vz)
    const lead = min(a.hard ? 0.45 : 0.35, 1.97 / max(0.001, speed))
    p.x += g.vx * lead
    p.z += g.vz * lead
    const k = min(1, rim / max(0.001, hypot(p.x, p.z)))
    p.x *= k
    p.z *= k
    p.yaw =
      j === 2 && speed > 2.2
        ? atan2(g.vx, g.vz)
        : a.view + hand * (j === 0 ? 1.04 : j === 1 ? 0.87 : j === 2 ? 0.28 : Math.PI / 4)
    p.s = sin(p.yaw)
    p.c = cos(p.yaw)
    p.double = j === 3
  } else if (j === 3) {
    // Betray the actual third opening, even if the player already left.
    const last = a.marks[2]
    p.yaw = last.yaw
    p.s = last.s
    p.c = last.c
    p.x = last.x
    p.z = last.z
    p.r = last.r + 1.02
    p.shut = true
  } else {
    p.yaw = a.view + hand * (j === 1 ? 0.24 : 0.125)
    p.s = sin(p.yaw)
    p.c = cos(p.yaw)
    const u = p.x * p.c - p.z * p.s
    const distance = (a.hard ? 2.99 : 2.68) - j * 0.19
    // Pick a side with a walkable path at the rail. At a tangent a
    // little inward motion makes room for the entire width of the gap.
    p.side = abs(u + distance * hand) > rim - 1.5 ? -hand : hand
    const x = p.x + distance * p.side * p.c,
      z = p.z - distance * p.side * p.s
    const k = min(1, (rim - 0.36) / max(0.001, hypot(x, z)))
    p.x = x * k
    p.z = z * k
    p.r = (a.hard ? 1.03 : 1.26) - j * 0.055
  }
  if (j === 3) {
    // Land just behind the locked finish. No late target correction.
    const x = p.x - 2.05 * sin(a.yaw),
      z = p.z - 2.05 * cos(a.yaw)
    const k = min(1, (rim - 0.18) / max(0.001, hypot(x, z)))
    a.tx = x * k
    a.tz = z * k
  }
}
export function inside(p, x, z) {
  const u = (x - p.x) * p.c - (z - p.z) * p.s,
    v = (x - p.x) * p.s + (z - p.z) * p.c
  if (p.wall) return p.shut ? abs(u) <= p.r : abs(u) > p.r
  return (
    (abs(v) <= p.span && abs(u - spine(p, v)) <= p.r) ||
    (p.double && abs(u) <= p.span && abs(-v - spine(p, u)) <= p.r)
  )
}
export function advance(f, g, a) {
  const t = a.t,
    jump = a.beats[3] - 0.43,
    land = a.beats[3] + 0.024
  f.yaw = turn(a.startYaw, a.yaw, smooth(0, 0.37, t))
  if (t < jump) return
  const u = smooth(jump, land, t)
  f.move(g, lerp(a.sx, a.tx, u), lerp(a.sz, a.tz, u))
  f.yaw = turn(f.yaw, atan2(g.x, g.z), smooth(land + 0.16, a.length, t))
}
