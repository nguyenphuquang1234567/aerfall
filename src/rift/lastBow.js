// One Last Bow. The first two strokes write Liora's positions into the score.
// The unison reads both back. Neither her subsequent motion nor the camera
// can steer a note that is already on the stave.
export const pickup = 2.24
export const entries = [2.7, 4.2, 5.85]
export const widths = [1.45, 1.45, 2.94]
export const oblique = 0.56
export const lastBow = {
  name: 'One Last Bow',
  cue: 'Leave the red score',
  beats: [3.9, 5.4, 7.5],
  length: 10,
  damage: [2040, 2260, 5820],
  forces: [0.33, 0.43, 0.94],
  ultimate: true,
}
export const bowCues = [
  [0, 'il_section', 0.8],
  [0.12, 'il_tap', 0.59, 1.18, -0.12],
  [0.84, 'il_snap', 0.8],
  [entries[0], 'il_tap', 0.47, 1.13, -0.5],
  [3.7, 'il_draw', 0.46, 1, -0.47],
  [entries[1], 'il_tap', 0.57, 1.35, 0.5],
  [5.18, 'il_draw', 0.52, 0.9, 0.47],
  [entries[2], 'il_snap', 0.69, 0.72],
  [7.16, 'il_snap', 0.64, 1.42],
  [8.22, 'il_solo', 0.51],
]
export const downbows = [
  ['il_left', 0.8, 1, -0.38],
  ['il_right', 0.84, 1, 0.38],
  ['il_tutti', 0.96],
]
export function writeBow(a, x, z) {
  const i = a.spots.length
  if (i === 2 || a.t < entries[i]) return
  const angle = a.yaw + (i ? -oblique : oblique)
  const c = Math.cos(angle),
    s = Math.sin(angle)
  a.spots.push({ x, z, angle, c, s })
}
function distance(p, x, z) {
  return p ? Math.abs((x - p.x) * p.c - (z - p.z) * p.s) : Infinity
}
export function inScore(a, i, x, z) {
  if (i !== 2) return distance(a.spots[i], x, z) < widths[i]
  return Math.min(distance(a.spots[0], x, z), distance(a.spots[1], x, z)) < widths[2]
}
export function bowHint(a, safe) {
  if (!a.spots.length) return 'First bow · keep moving'
  if (a.t < lastBow.beats[0]) return safe ? 'Clear · watch the next bow' : 'Leave the first stroke'
  if (a.t < entries[1]) return 'Second bow · keep moving'
  if (a.t < lastBow.beats[1]) return safe ? 'Clear · both will return' : 'Leave the second stroke'
  if (a.t < entries[2]) return 'Both strokes return wider'
  return safe ? 'Clear of both strokes' : 'Leave both · dash won’t block'
}
