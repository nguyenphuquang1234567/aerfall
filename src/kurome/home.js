// Stay With Me. Both attacks freeze an arena-space drawing. The second
// drawing is the beast's own spine, laid on its back with the ribs open.
import { smooth, turn, lerp } from '../combat.js'
import { rim } from '../rift/duel.js'

const { sin, cos, abs, hypot, atan2, min, max } = Math
export const bite = 1.56,
  close = 3.32,
  length = 4.66
export const reveal = 2.04,
  exposed = 2.34,
  seal = 3.075,
  reach = 0.89
export const orders = [
  [bite, 'maw', 1.03, 2930, 'sw_bite', 0.38],
  [close, 'embrace', close - reveal, 4080, 'sw_shut', 0.57],
]
export const music = [
  [0.055, 'sw_bell', 0.55],
  [0.18, 'sw_bones', 0.48, 1.14, 0.36],
  [0.29, 'sw_call', 0.44, 0.92, 0.32],
  [1.01, 'sw_snarl', 0.52, 1.13, 0.29],
  [1.199, 'sw_dive', 0.75],
  [1.77, 'sw_under', 0.35, 0.93],
  [2.055, 'sw_bones', 0.62, 0.86, -0.41],
  [2.29, 'sw_bell', 0.54, 1.28, 0.38],
  [2.44, 'sw_bones', 0.46, 1.24, 0.41],
  [2.71, 'sw_silk', 0.39],
  [3.083, 'sw_dive', 0.55, 1.57],
  [3.348, 'sw_sigh', 0.31, 0.93],
  [3.391, 'sw_stay', 0.88],
  [3.552, 'sw_welcome', 0.96],
  [4.185, 'sw_bell', 0.159, 0.89],
]
export const clips = [
  ...new Set([...music.map((row) => row[1]), ...orders.map((row) => row[4]), 'sw_split', 'sw_hit']),
]
export const advice = { maw: 'Leave the jaws', embrace: 'Escape or strike the heart' }
export function call(a, f) {
  a.sx = f.ox
  a.sz = f.oz
  a.yaw = atan2(f.x - f.ox, f.z - f.oz)
  a.startYaw = f.yaw
}
export function lock(p, a) {
  p.home = true
  p.bearing = atan2(p.x - a.sx, p.z - a.sz)
  p.yaw = p.bearing - (p.index ? 0 : a.sign * 0.91)
  p.s = sin(p.yaw)
  p.c = cos(p.yaw)
  if (!p.index) {
    p.r = 1.31
    p.span = 1.67
    return
  }
  p.r = 1.59
  p.span = 4.24
  // Bend the spine into the arena. Put the heart on the shoulder with
  // room to walk to it, including a player standing flush against the rail.
  const lateral = p.x * p.c - p.z * p.s
  const depth = p.x * p.s + p.z * p.c
  p.side = abs(lateral) < 0.3 ? a.sign : lateral > 0 ? -1 : 1
  p.bend = depth > 0 ? -0.107 : 0.107
  p.heart = 1.54 * p.side
  const v = p.bend * p.heart * p.heart
  p.hx = p.x + p.c * p.heart + p.s * v
  p.hz = p.z - p.s * p.heart + p.c * v
  // Catch the returning skull on the left forearm, in melee range.
  const x = p.x - p.s * 1.94,
    z = p.z - p.c * 1.94
  const k = min(1, (rim - 0.04) / max(0.001, hypot(x, z)))
  p.tx = x * k
  p.tz = z * k
}
export function inside(p, x, z) {
  const u = (x - p.x) * p.c - (z - p.z) * p.s,
    v = (x - p.x) * p.s + (z - p.z) * p.c
  if (!p.index) return abs(v) <= p.span && abs(u) <= p.r * (1 - 0.36 * abs(v / p.span))
  return abs(u) <= p.span && abs(v - p.bend * u * u) <= p.r
}
export function nearHeart(p, f) {
  return hypot(f.x - p.hx, f.z - p.hz) <= reach
}
export function hint(a, f) {
  const p = a.marks[1]
  if (a.severed) return a.t < 3.15 ? 'Heart broken' : 'Heart broken · strike now'
  if (a.fired === 2) return 'Strike now'
  if (!p) return a.fired ? 'Watch for the heart' : advice.maw
  if (a.t > seal) return 'Clear the ribs'
  if (a.t >= exposed && nearHeart(p, f)) return 'Attack now · break the heart'
  return advice.embrace
}
export function advance(f, g, a, dt) {
  const p = a.marks[1],
    t = a.t
  const y = a.marks[0]?.bearing ?? a.yaw
  f.yaw = turn(a.startYaw, y, smooth(0, 0.81, t))
  if (!p) return
  f.yaw = turn(f.yaw, p.yaw, smooth(reveal, 2.79, t))
  const hand = g.action
  // Use the start of a real basic swing. Its eventual damage frame, reach
  // and auto-lunge differ for each kit and are resolved against Kurome only.
  if (
    !p.canceled &&
    hand &&
    t - hand.t >= exposed &&
    t - hand.t <= seal &&
    (hand.id === 'a' || hand.id === 'b' || hand.id === 'c') &&
    hand.t <= dt + 0.00001 &&
    nearHeart(p, f)
  ) {
    a.severed = t
    p.canceled = true
    f.poise = max(0, f.poise - 3150)
    g.stop = max(0.043, g.stop)
    g.emit('cue', ['kn_sw_split', 0.91, 1, p.side * 0.26])
    g.emit('cue', ['kn_sm_gasp', 0.68])
  }
  const fly = smooth(2.79, 3.28, t)
  if (t >= 2.79 && t - dt < 3.28) {
    // If the heart breaks, Kurome reaches past it to intercept the skull.
    // A late break can only bend the remaining part of her jump.
    const divert = a.severed
      ? smooth(max(a.severed, 2.79), 3.28, t) * (1 - 0.69 * smooth(2.84, 3.21, a.severed))
      : 0
    const x = lerp(a.sx, p.tx, fly) + divert * (p.side * p.c * 2.41 + p.s * 0.69)
    const z = lerp(a.sz, p.tz, fly) + divert * (-p.side * p.s * 2.41 + p.c * 0.69)
    const k = min(1, (rim - 0.04) / max(0.001, hypot(x, z)))
    f.move(g, x * k, z * k)
  }
  if (t > 3.91) f.yaw = turn(f.yaw, atan2(g.x, g.z), smooth(3.91, length, t))
}
