import { smooth } from '../combat.js'

// The army and its floor painting live in one frozen stage frame. In this
// frame +z is downstage, regardless of where the player orbits afterwards.
export const sentenceAt = 14.38
export const campaign = [
  [3.74, 'vanguard', 1.36, 3650, 'rankcut', 0.48],
  [4.97, 'volley', 1.13, 3120, 'quarrels', 0.36],
  [6.41, 'siege', 1.31, 4520, 'ironfall', 0.77],
  [9.88, 'port', 1.62, 4940, 'sepulchre', 0.84],
  [11.38, 'starboard', 1.39, 5220, 'sepulchre', 0.9],
  [sentenceAt, 'judgment', 2.73, 9190, 'regicide', 1.2],
]
export const marchMusic = [
  [0, 'requiemarmy', 0.54],
  [0.14, 'oathsteel', 0.62],
  [1.2, 'raise', 0.37, 1, -0.36],
  [2.26, 'shields', 0.57, 1, 0.48],
  [3.28, 'flankrun', 0.58, 1, -0.52],
  [4.31, 'drawbow', 0.72, 1, 0.54],
  [5.36, 'shields', 0.63, 0.77, -0.4],
  [5.77, 'dragiron', 0.6, 1.24, 0.28],
  [6.67, 'raise', 0.28, 0.78, 0.23],
  [7.45, 'chainsdeep', 0.57, 0.84, -0.28],
  [9.18, 'dragiron', 0.79, 1, -0.58],
  [10.62, 'dragiron', 0.8, 0.91, 0.62],
  [11.62, 'chainsdeep', 0.44, 1.28],
  [12.44, 'oathsteel', 0.54, 0.86],
  [14.13, 'flankrun', 0.51, 1.55],
  [14.69, 'extinguish', 0.36, 1, -0.27],
]
export const kingdomSounds = [...new Set([...campaign.map((r) => r[4]), ...marchMusic.map((r) => r[1])])]
export const decrees = {
  vanguard: 'Slip between the swords',
  volley: 'Cross the arrow rows',
  siege: 'Leave the twin hammers',
  port: 'Clear the descending fist',
  starboard: 'Switch sides at the seam',
  judgment: 'Stand between the blade and the ranks',
}
export function chapter(t) {
  return t < 2.38
    ? 'Awakening of the Dead'
    : t < 6.68
      ? 'March of the Dead'
      : t < 11.65
        ? 'The Forgotten Colossus'
        : t < 14.65
          ? 'Sovereign’s Judgment'
          : 'Return to Silence'
}
export function decree(p, a) {
  p.kingdom = true
  p.yaw = a.view
  p.s = Math.sin(a.view)
  p.c = Math.cos(a.view)
  p.side = a.sign * (p.index === 3 ? -1 : 1)
  p.u = p.c * p.x - p.s * p.z
  p.v = p.s * p.x + p.c * p.z
  // The last three attacks never follow the player. Lock the hands in
  // opposite aisles. The survivors must leave both aisles' outside edges.
  if (p.index > 2) {
    p.u = p.index === 5 ? 0 : 4.15 * p.side
    p.v = 0
    p.x = p.u * p.c
    p.z = -p.u * p.s
  }
  p.r = [1.22, 1.48, 3.22, 5.25, 5.25, 4.38][p.index]
  p.span = [4.65, 5.84, 1.95, 0, 0, 9.18][p.index]
}
export function condemned(p, x, z) {
  const u = Math.abs(p.c * x - p.s * z - p.u),
    v = Math.abs(p.s * x + p.c * z - p.v)
  switch (p.index) {
    case 0:
      return Math.abs(u - p.span * Math.min(2, Math.round(u / p.span))) <= p.r && v <= 2.28
    case 1:
      return Math.abs(v - p.span * Math.min(1, Math.round(v / p.span))) <= p.r
    case 2:
      return (u - p.span) ** 2 + v * v <= p.r * p.r
    case 5:
      return u <= p.r || u >= p.span
    default:
      return u <= p.r
  }
}
export function advance(f, g, a) {
  if (!a.chapter) g.emit('hush', true)
  if (a.t >= 14.7 && !a.resumed) {
    a.resumed = true
    g.emit('hush', false)
  }
  a.chapter = chapter(a.t)
  const step = 0.58 * smooth(11.75, 12.25, a.t) + 0.5 * smooth(12.27, 12.84, a.t)
  if (step > 0) f.move(g, Math.sin(a.view) * step, Math.cos(a.view) * step)
}
