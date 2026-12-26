import { crossing } from './plant.js'
const { sin, cos, atan2, min, max, PI } = Math
function ease(from, to, x) {
  const u = min(1, max(0, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
const entry = (frames, cancel, hit, power, reach, chase, cues, other = {}) => ({
  length: frames / 60,
  cancel: cancel / 60,
  hit: hit.map((n) => n / 60),
  power,
  reach,
  chase,
  cues: cues.map(([n, k, v, r = 1, pan = 0]) => [n / 60, 'tx_' + k, v, r, pan]),
  ...other,
})
export const spearMoves = {
  a: entry(30, 19, [12], 331, 2.45, 2.85, [
    [3, 'reed', 0.44, 1.35, 0.23],
    [7, 'snap', 0.41, 1.32],
  ]),
  b: entry(35, 24, [13], 423, 2.25, 1.61, [
    [0, 'reed', 0.42, 1.14, -0.28],
    [10, 'hand', 0.49, 0.89],
  ]),
  c: entry(
    51,
    40,
    [19, 33],
    392,
    2.52,
    2.46,
    [
      [3, 'fly', 0.42, 1.62, -0.57],
      [15, 'snap', 0.4, 1.64],
      [25, 'reed', 0.52, 1.2],
      [33, 'pin', 0.46, 1.2],
    ],
    { mult: [0.67, 1.5] },
  ),
  dash: entry(28, 18, [], 0, 0, 0, [[0, 'reed', 0.46, 1.34, -0.38]], {
    cool: 0.65,
    move: [0.025, 0.35, 3.48],
  }),
  q: entry(
    87,
    70,
    [14, 62],
    1110,
    2.63,
    8.8,
    [
      [0, 'reed', 0.44, 1.2],
      [14, 'pin', 0.71],
      [18, 'spring', 0.61, 1.07],
      [24, 'fly', 0.43, 1.15, -0.66],
      [45, 'hand', 0.38],
      [52, 'reed', 0.56, 1.26],
      [58, 'snap', 0.51, 1.25],
    ],
    { name: 'Cloud Vault', cool: 4, mult: [0.53, 1.41], area: 2.13 },
  ),
  e: entry(
    104,
    90,
    [18, 44, 82],
    913,
    2.69,
    8.4,
    [
      [0, 'hand', 0.27, 1.42],
      [8, 'reed', 0.51, 1.49, -0.64],
      [14, 'snap', 0.4, 1.3],
      [28, 'reed', 0.56, 1.18, 0.73],
      [39, 'snap', 0.41, 0.98],
      [49, 'fly', 0.61, 1.29, -0.5],
      [74, 'reed', 0.57, 0.89],
      [77, 'snap', 0.48, 0.86],
    ],
    { name: 'Three Roads', cool: 6, mult: [0.76, 0.89, 1.48], area: 2.87 },
  ),
  f: entry(
    109,
    91,
    [76],
    2920,
    5.42,
    3.75,
    [
      [1, 'hand', 0.36],
      [10, 'reed', 0.51, 0.86],
      [17, 'fly', 0.69, 1.03, 0.55],
      [35, 'sting', 0.29, 1.45],
      [54, 'hand', 0.75, 1.05],
      [63, 'spring', 0.51, 1.27],
      [70, 'snap', 0.73, 0.93],
      [75, 'pin', 0.55, 1.16],
      [85, 'reed', 0.35, 0.73],
      [94, 'hand', 0.46, 0.92],
    ],
    { name: 'Wayward Needle', cool: 7, area: 2.21 },
  ),
  r: entry(
    318,
    318,
    [20, 43, 260],
    1940,
    3.49,
    16,
    [
      [0, 'sting', 0.5, 0.85],
      [3, 'reed', 0.43, 0.89],
      [12, 'fly', 0.5, 1.45, -0.72],
      [31, 'reed', 0.49, 1.06, 0.39],
      [43, 'pin', 0.81, 0.72],
      [43, 'palace', 0.67, 0.91],
      [56, 'hoist', 0.59, 1.66],
      [64, 'wind', 0.42, 1.11],
      [100, 'reed', 0.37, 0.88],
      [119, 'hand', 0.4, 0.77],
      [142, 'sting', 0.24, 1.27],
      [166, 'spring', 0.67, 0.92],
      [171, 'fly', 0.55, 0.96, 0.61],
      [208, 'hand', 0.81, 0.92],
      [209, 'clash', 0.33, 0.76],
      [219, 'dive', 0.73, 1.3],
      [232, 'reed', 0.51, 0.77],
      [255, 'snap', 0.73, 1.14],
      [260, 'thunder', 0.93, 0.91],
      [262, 'porcelain', 0.65, 0.92, 0.21],
      [272, 'palace', 0.38, 1.32],
      [284, 'reed', 0.42, 0.89],
      [302, 'hand', 0.56],
    ],
    { name: 'Burglary of Heaven', cool: 19, mult: [0.56, 1.02, 4.86], area: 8.7 },
  ),
}
export const spearCues = [
  ...new Set(
    Object.values(spearMoves)
      .flatMap((m) => m.cues.map((c) => c[1]))
      .concat('tx_strike'),
  ),
]
export const spearEntries = [
  [
    'q',
    'Cloud Vault',
    'Plant the point, vault past your target and stab back. Evade one blow while inverted.',
  ],
  [
    'e',
    'Three Roads',
    'Steer the first and last dash with movement. Link from either low stance into a skill or dodge.',
  ],
  [
    'f',
    'Wayward Needle',
    'Toss the spear and retreat. Parry during the flip for +50% damage and an instant Q refresh.',
  ],
  [
    'r',
    'Burglary of Heaven',
    'Scale the pole, steal the sun and drive it down. The last strike shatters the ground around the target.',
  ],
]
export function spearLink(a, key) {
  if (!a || a.t >= a.move.cancel) return true
  if (!key || key === 'attack' || a.id === 'r' || a.id === 'dash') return false
  const f = a.t * 60
  return a.id === 'e'
    ? (f >= 20 && f < 27) || (f >= 46 && f < 52) || f >= 86
    : a.id === 'q'
      ? f >= 65
      : a.id === 'f'
        ? f >= 83
        : f >= a.move.hit.at(-1) * 60 + 2
}
export function spearGuard(g, power) {
  const a = g.action
  if (!a || a.parried || power <= 0) return false
  const f = a.t * 60
  if (a.id === 'f' ? f < 17 || f > 55 : a.id !== 'q' || f < 23 || f > 49) return false
  a.parried = true
  if (a.id === 'f') g.cd.q = 0
  g.emit('cue', ['tx_clash', 0.79, 1.32])
  return true
}
function pickSide(g, a, fallback) {
  const input = g.moveDir == null ? 0 : sin(g.moveDir - a.dir)
  return Math.abs(input) > 0.17 ? Math.sign(input) : fallback
}
export function beginSpear(g, a) {
  a.move = g.moves[a.id]
  a.range = g.distance
  a.side = pickSide(g, a, 1)
  a.endSide = a.side
  a.bearing = a.dir + PI
  a.prevX = 0
  a.prevZ = -a.range
  a.vault = false
}
// Integrate differences of the authored route. Obstacles can shorten it
// without pulling the hero through a wall on the following tick.
export function moveSpear(g, a) {
  const f = a.t * 60,
    id = a.id,
    d = a.range
  let x = 0,
    z = -d,
    heading = a.dir
  const close = (goal, start, end) => -d + min(a.move.chase, d - goal) * ease(start, end, f)
  if (id === 'q') {
    z = close(1.64, 4, 14)
    const i = min(59, Math.floor(f))
    z += 3.25 * (crossing[i] + (crossing[i + 1] - crossing[i]) * min(1, f - i))
    a.vault = f >= 17 && f < 57
    // The return thrust is animated on the root, so do not rotate it twice.
  } else if (id === 'e') {
    if (f < 8) a.side = pickSide(g, a, a.side)
    if (f < 54) a.endSide = pickSide(g, a, a.side)
    const first = a.side * 1.03,
      second = -a.side * 1.12
    const angle =
      first * ease(5, 18, f) +
      (second - first) * ease(26, 44, f) +
      (a.endSide * 0.68 - second) * ease(50, 82, f)
    const radius =
      -close(1.71, 4, 17) +
      0.62 * ease(21, 30, f) -
      0.79 * ease(30, 44, f) +
      1.38 * ease(48, 63, f) -
      1.16 * ease(67, 82, f)
    x = radius * sin(angle)
    z = -radius * cos(angle)
    heading -= angle
  } else if (id === 'f') {
    z += min(3.08, max(0, 4.17 - d)) * -ease(17, 55, f) + min(3.75, max(0, d - 4.17)) * ease(62, 76, f)
    z += 0.48 * ease(66, 76, f) - 0.25 * ease(84, 94, f)
  } else if (id === 'r') {
    z = close(1.71, 8, 20) + 0.16 * ease(25, 43, f) + 0.185 * ease(170, 260, f)
  } else if (id === 'c') {
    // Tuck close enough for the boot, then make room for the point.
    z = close(1.31, 8, 19) - 0.45 * ease(20, 30, f)
  } else z = close(id === 'b' ? 1.53 : 1.76, 3, 12)
  const dx = x - a.prevX,
    dz = z - a.prevZ
  a.prevX = x
  a.prevZ = z
  g.x += cos(a.dir) * dx + sin(a.dir) * dz
  g.z += -sin(a.dir) * dx + cos(a.dir) * dz
  g.yaw = heading + atan2(sin(a.from - heading), cos(a.from - heading)) * (1 - ease(0, 7, f))
}
