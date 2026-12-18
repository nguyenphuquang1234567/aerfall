// In arena coordinates. A stroke belongs to a swordswoman, not to the camera.
// The attack, the point of the puppet's sword and the glass inlay use this chord.
import { smooth, lerp } from '../combat.js'
const { sin, cos, abs, atan2, sqrt, max } = Math
export const vows = [
  [5.7, 'write', 2.28, 2400, 'carmine', 0.29],
  [7.42, 'read', 1.62, 2700, 'ivory', 0.34],
  [9.5, 'scissors', 1.94, 3400, 'carmine', 0.43],
  [13.7, 'filament', 3.88, 2910, 'ivory', 0.4],
  [15.5, 'pin', 1.55, 3100, 'carmine', 0.38],
  [19.45, 'filament', 3.75, 3300, 'ivory', 0.45],
  [21.18, 'prison', 1.57, 3450, 'carmine', 0.45],
  [25.05, 'filament', 3.7, 3700, 'ivory', 0.49],
  [28.6, 'fold', 3.21, 4300, 'harrow', 0.52],
  [32.1, 'locket', 3.14, 8300, 'coronet', 0.84],
]
export const cues = [
  [0, 'heirloom', 0.85],
  [0.54, 'spindle', 0.37, 0.72],
  [3.53, 'harrow', 0.28, 1.23],
  [9.5, 'ivory', 0.49],
  [10.08, 'spindle', 0.4],
  [15.99, 'spindle', 0.45, 1.06],
  [21.55, 'spindle', 0.46, 1.15],
  [25.52, 'harrow', 0.5, 0.78],
  [28.6, 'ivory', 0.42, 0.77],
  [32.1, 'carmine', 0.62, 0.67],
  [33.89, 'spindle', 0.17, 0.62],
]
export const verses = {
  write: 'Evade the crimson blade',
  read: 'She strikes your last position',
  scissors: 'Step between their blades',
  filament: 'Lead ivory through the rose',
  pin: 'Evade the blade · avoid the roses',
  prison: 'Leave the roses · sidestep',
  fold: 'Shelter inside either white petal',
  locket: 'Cross to the last white petal',
}
function across(q, x, z) {
  return (x - q.x) * cos(q.yaw) - (z - q.z) * sin(q.yaw)
}
export function bound(p, x, z) {
  if (p.petals) {
    const along = x * sin(p.yaw) + z * cos(p.yaw)
    const u = abs(across(p, x, z)),
      v = ((p.side ? p.side * along : abs(along)) - 7) / 5.85
    return u > p.r * (1 - v * v)
  }
  return p.nodes.some((q) => abs(across(q, x, z)) <= q.r) || (p.rim && Math.hypot(x, z) > p.rim) || false
}
function point(a, x, z) {
  return { x: x * cos(a.view) + z * sin(a.view), z: z * cos(a.view) - x * sin(a.view) }
}
function sword(p, white, x, z, yaw, r) {
  const q = { white, x, z, yaw, r }
  p.nodes.push(q)
  return q
}
function aim(p, x, z) {
  const q = p.nodes[0]
  if (Math.hypot(x - q.x, z - q.z) > 0.05) {
    // If the player runs behind the puppet keep the start of the
    // chord on her side of the nave instead of flipping her across it.
    const next = atan2(x - q.x, z - q.z)
    const front = atan2(-q.x, -q.z)
    q.yaw = cos(next - front) < 0 ? next + Math.PI : next
  }
  p.aligned = abs(across(q, p.knot.x, p.knot.z)) <= 1.16
  p.hint = p.locked
    ? p.aligned
      ? 'Sidestep now · cut the thread'
      : 'Sidestep the blade'
    : p.aligned
      ? 'Hold until the click'
      : verses.filament
}
export function inscribe(p, a) {
  const i = p.index
  const s = a.choice,
    angle = a.view - s * 0.65
  switch (p.kind) {
    case 'write':
      sword(p, false, p.x, p.z, angle, 1.8)
      break
    case 'read': {
      const h = a.marks[0]
      sword(p, true, h.x, h.z, a.view + s * 0.82, 2.26)
      break
    }
    case 'scissors':
      sword(p, false, p.x, p.z, angle, 1.75)
      sword(p, true, p.x, p.z, a.view + s * 0.78, 1.75)
      break
    case 'filament': {
      const j = (i - 3) / 2
      p.knot = point(a, s * [4.3, -4.7, 1.4][j], [-2.8, 0.55, 5.1][j])
      const origin = point(a, s * [-7.5, 8, -10][j], [-10, -9.6, 7][j])
      sword(p, true, origin.x, origin.z, a.view, 1.65 + 0.23 * j)
      p.freeze = p.time - [1.38, 1.22, 1.04][j]
      aim(p, p.x, p.z)
      break
    }
    case 'pin':
      sword(p, false, p.x, p.z, a.view - s * 1.15, 1.92)
      p.rim = 9.2
      break
    case 'prison':
      sword(p, false, p.x, p.z, a.view + s * 0.93, 2.14)
      p.rim = 7.2
      break
    default:
      p.petals = true
      p.x = p.z = 0
      p.yaw = a.view + s * (i === 8 ? 0.81 : -0.67)
      // Kurome keeps the half of the locket you just used. Only the other
      // half survives the twist. Side is recorded at impact, never while running.
      if (i === 9) p.side = -a.kept
      p.r = (i === 8 ? 2.68 : 1.89) + 0.59 * (a.freed || 0)
  }
}
export function listen(f, p, t) {
  if (!p?.knot || p.locked) return false
  p.locked = t >= p.freeze
  aim(p, f.x, f.z)
  return p.locked
}
// Trace the complete chord inside the stage. Both bodies recover into their
// own half of the nave. A cut at the rim never moves the player with the boss.
export function path(q, out) {
  const l = across(q, 0, 0) * -1,
    h = sqrt(max(0.01, 14 * 14 - l * l))
  const c = cos(q.yaw),
    s = sin(q.yaw)
  out.x = l * c - h * s
  out.z = -l * s - h * c
  out.X = l * c + h * s
  out.Z = -l * s + h * c
  out.length = h * 2
  return out
}
// The rose is fixed but the sword can be baited away. A missed pin
// must land *on* the locked chord, not at the player's earlier position.
// No simulation state is changed by sampling the visual contact.
export function bladeContact(mark, out) {
  if (!mark.knot) return mark
  if (mark.aligned) return mark.knot
  const q = mark.nodes[0]
  path(q, out)
  const s = sin(q.yaw),
    c = cos(q.yaw)
  const along = (mark.knot.x - out.x) * s + (mark.knot.z - out.z) * c
  const d = Math.min(out.length * 0.94, max(0.06 * out.length, along))
  out.x += s * d
  out.z += c * d
  return out
}

const edge = {}
export function dancerPose(a, white, out) {
  const t = a.t
  const home = white ? -5.5 * a.choice : 0
  const x = (home || 0) * cos(a.view) - (white ? 6 : 0) * sin(a.view),
    z = -(home || 0) * sin(a.view) - (white ? 6 : 0) * cos(a.view)
  out.x = x
  out.z = z
  out.yaw = a.view
  out.lean = out.lift = out.strike = 0
  for (const p of a.marks) {
    const dt = t - p.time
    if (dt > 1.22) continue
    for (const q of p.nodes) {
      if (q.white !== white) continue
      path(q, edge)
      const enter = smooth(p.start, p.start + Math.min(0.81, p.lead * 0.5), t),
        back = smooth(0.32, 1.22, dt)
      const dash = smooth(-0.19, 0.17, dt),
        mix = enter * (1 - back)
      out.x = lerp(out.x, lerp(edge.x, edge.X, dash) * 0.985, mix)
      out.z = lerp(out.z, lerp(edge.z, edge.Z, dash) * 0.985, mix)
      out.yaw += Math.atan2(sin(q.yaw - out.yaw), cos(q.yaw - out.yaw)) * mix
      out.lift += Math.sin(Math.PI * enter) * 0.9 + Math.sin(Math.PI * back) * 1.2
      out.lean += smooth(-0.68, -0.19, dt) - smooth(0.08, 0.47, dt)
      out.strike += smooth(-0.17, 0.05, dt) - smooth(0.24, 0.91, dt)
    }
  }
  return out
}
