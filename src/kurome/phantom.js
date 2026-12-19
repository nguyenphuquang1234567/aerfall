// All coordinates below are arena coordinates. A second, unlit tell is
// visible during the previous cut. Once inscribed, neither tell can chase.
import { smooth, turn } from '../combat.js'
import { rim } from '../rift/duel.js'
const { sin, cos, min, max, hypot, abs, atan2, sqrt } = Math
export const slashes = [
  [0.76, 'flank', 0.72, 1090, 'razor', 0.14],
  [1.16, 'reverse', 0.7, 1150, 'returncut', 0.16],
  [1.56, 'oblique', 0.7, 1280, 'split', 0.2],
  [1.98, 'ascend', 0.7, 1340, 'upstroke', 0.2],
  [2.78, 'sentence', 0.72, 3140, 'endstroke', 0.55],
]
export const disappear = [0.436, 0.904, 1.304, 1.704, 2.126]
export const appear = [0.515, 0.953, 1.353, 1.764, 2.391]
export const sounds = [
  [0.056, 'latch', 0.54],
  [0.418, 'skip1', 0.55, 1, 0],
  [0.89, 'skip2', 0.47, 1, 1],
  [1.292, 'skip3', 0.53, 1, 2],
  [1.695, 'skip4', 0.55, 1, 3],
  [2.112, 'evaporate', 0.38],
  [2.38, 'skip5', 0.58, 1, 4],
  [3.169, 'settle', 0.5],
]
export const phantomClips = [...sounds.map((c) => c[1]), ...slashes.map((c) => c[4])]
const approach = [1.57, 0, -1.31, -2.79, 2.28]
const reach = [2.44, 2.16, 2.57, 2.89, 4.28]
const width = [0.84, 0.78, 0.77, 0.68, 1.05]
const flank = [0.43, -0.294, 0.415, 0.32, 0.61]
const extension = [1.79, 1.66, 1.87, 1.76, 3.62]
const contact = [-1.205, -1.048, -1.243, -1.12, -1.095]
const finish = [1.71, 1.57, 1.77, 1.67, 2.46]
// Inclination of the suspended cut, per metre across the blade.
const rake = [0.075, -0.23, -0.93, 1.29, 0.108]
export function lockCut(p, a) {
  const i = p.index
  let angle = a.back + approach[i] * a.sign
  // Near the rail, rotate the entrance the shortest way into the room.
  // Keep the entire chord legal, including the sideways passing shoulder.
  const r = hypot(p.x, p.z)
  const dist = reach[i],
    off = flank[i],
    len = hypot(dist, off)
  if (r + len > rim && r > 0) {
    const inward = atan2(-p.x, -p.z)
    const span = Math.acos(
      Math.max(-1, Math.min(1, (r * r + len * len - (rim - 0.08) ** 2) / (2 * len * r))),
    )
    const diff = turn(inward, angle - atan2(off, dist), 1) - inward
    angle = inward + max(-span, min(span, diff)) + atan2(off, dist)
  }
  p.yaw = angle + Math.PI
  p.s = sin(p.yaw)
  p.c = cos(p.yaw)
  p.r = width[i]
  p.rake = rake[i]
  p.from = dist
  p.to = extension[i]
  p.side = off
  // Find the exit on the actual offset line. An execution along the rim
  // turns into a planted draw instead of carrying Kurome through the rail.
  const x = p.x + p.c * off,
    z = p.z - p.s * off,
    dot = x * p.s + z * p.c
  const edge = sqrt(max(0, dot * dot + rim * rim - x * x - z * z)) - dot
  p.end = min(finish[i], edge - 0.015)
  p.entryX = x - p.s * dist
  p.entryZ = z - p.c * dist
  p.contact = min(contact[i], p.end)
  p.exitX = x + p.s * p.end
  p.exitZ = z + p.c * p.end
}
export function inCut(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z
  const u = abs(dx * p.c - dz * p.s),
    v = dx * p.s + dz * p.c
  // A narrow clipped kissaki at both ends. Same inequalities in the floor shader.
  return u <= p.r && min(p.from + v, p.to - v) >= u * 0.56
}
export function cueSide(p, view) {
  return p ? 0.66 * sin(view - p.yaw) : 0
}
// The two pieces of the pass meet with the same slope at the damage key.
function pass(p, d) {
  const last = p.index === 4,
    attack = last ? 0.132 : 0.108,
    settle = last ? 0.138 : 0.106
  const push = p.from + p.contact,
    brake = p.end - p.contact
  const peak = min((1.76 * push) / attack, (1.94 * brake) / settle)
  if (d < 0) {
    const t = max(0, 1 + d / attack)
    return -p.from + push * t * t * (3 - 2 * t) - peak * attack * t * t * (1 - t)
  }
  const t = min(1, d / settle)
  return p.contact + brake * t * t * (3 - 2 * t) + peak * settle * t * (1 - t) * (1 - t)
}
export function phantomStep(f, g, a, dt) {
  const t = a.t
  a.poseTime = t
  let i = a.fired
  if (i === 5 || (i && t < disappear[i])) i--
  let p = a.marks[i]
  const between = t >= disappear[i] && t < appear[i]
  a.vanished = between
  if (i === 0 && t < appear[0]) {
    f.yaw = turn(f.yaw, a.bearing, 1 - Math.exp(-dt * 13))
    return
  }
  // Freeze the departure stance through the shutter, even on a dropped frame.
  if (between) p = a.marks[--i]
  if (!p) return
  // A display frame can straddle contact by up to a full render step.
  // Show the authored contact pose on that frame, catching up during
  // follow-through. Never shift the combat clock or the next lock.
  const elapsed = t - p.time
  if (i === a.fired && elapsed >= 0) p.lag = min(0.036, elapsed)
  const d = elapsed - (p.lag || 0) * (1 - smooth(0, 0.068, elapsed - (p.lag || 0)))
  a.poseTime = p.time + d
  const drive = pass(p, d)
  const drift = i < 4 ? 0.36 * smooth(0.014, 0.089, d) : 0
  const x = p.x + p.c * p.side * (1 + drift) + p.s * drive
  const z = p.z - p.s * p.side * (1 + drift) + p.c * drive
  const fit = min(1, rim / max(0.001, hypot(x, z)))
  f.move(g, x * fit, z * fit)
  const face = p.yaw + (i === 2 ? -1.69 * (1 - smooth(-0.191, 0.01, d)) : 0)
  // Hold the blade down past the final stroke. Turn only on recovery.
  if (i === 4 && d > 0.339) {
    // Once she has turned her head, carry the same pivot through a
    // crossing behind her instead of flipping by half a turn.
    p.returnYaw = turn(p.returnYaw ?? face, atan2(g.x, g.z), 1)
    f.yaw = face + (p.returnYaw - face) * smooth(0.339, 0.71, d)
  } else f.yaw = face
}
