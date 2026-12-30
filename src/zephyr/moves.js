// Times are authored at 60 Hz in the Blender score. Cue offsets include
// the pre-roll of the sampled transient. Damage uses independent markers.
const { min, max, sin, cos, atan2 } = Math
export function s(a, b, t) {
  const k = min(1, max(0, (t - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
export const entries = [
  ['q', 'Twin Reflections', 'Lunge between two mirrors. Steer the approach left or right.'],
  ['e', 'Skylark', 'Rise through a crossing cut. Tap E at the apex to call the three swords down early.'],
  ['f', 'Still Water', 'Catch one blow during the draw to reset Q and double the returning strike.'],
  ['r', 'The Inverted Sea', 'Lift the ocean overhead. Fold six swords into a single falling edge.'],
]
function move(end, link, power, reach, area, cool, contacts, cues) {
  return {
    length: end / 60,
    cancel: link / 60,
    power,
    reach,
    area,
    cool,
    hit: contacts.map(([f]) => f / 60),
    mult: contacts.map((c) => c[1]),
    cues: cues.map(([f, key, gain, rate = 1, pan = 0]) => [f / 60, 'zk_' + key, gain, rate, pan]),
  }
}
export const zephyr = {
  a: move(38, 26, 523, 2.65, 1.86, 0, [[13, 1]], [[5, 'foil', 0.65, 1.12, -0.26]]),
  b: move(
    51,
    38,
    395,
    2.95,
    2.23,
    0,
    [
      [12, 0.86],
      [26, 1.2],
    ],
    [
      [4, 'whisk', 0.56, 1.17, 0.28],
      [18, 'foil', 0.63, 0.94, -0.4],
      [29, 'lace', 0.25, 1.48],
    ],
  ),
  c: move(
    72,
    56,
    522,
    5.3,
    2.85,
    0,
    [
      [18, 0.63],
      [25, 0.68],
      [39, 1.48],
    ],
    [
      [6, 'lift', 0.49, 1.32],
      [14, 'spear', 0.54, 1.3, 0.34],
      [21, 'spear', 0.55, 1.15, -0.28],
      [31, 'whisk', 0.69, 0.93],
      [39, 'crack', 0.5, 1.27],
    ],
  ),
  dash: {
    ...move(29, 18, 0, 0, 0, 0.65, [], [[0, 'whisk', 0.47, 1.32, -0.23]]),
    move: [4 / 60, 17 / 60, 3.58],
  },
  q: move(
    77,
    56,
    813,
    11.8,
    2.82,
    4.1,
    [
      [21, 0.7],
      [28, 0.7],
      [40, 1.61],
    ],
    [
      [0, 'mirror', 0.55, 1.38],
      [14, 'spear', 0.69, 0.95, -0.51],
      [21, 'spear', 0.73, 0.83, 0.51],
      [26, 'whisk', 0.63, 0.84],
      [32, 'foil', 0.7, 0.89],
      [40, 'crack', 0.55, 1.11],
      [48, 'lace', 0.32, 1.37],
    ],
  ),
  e: move(
    140,
    120,
    795,
    9.6,
    3.65,
    7,
    [
      [17, 0.78],
      [42, 0.71],
      [59, 0.72],
      [82, 0.43],
      [88, 0.43],
      [94, 0.43],
      [104, 1.81],
    ],
    [
      [4, 'lift', 0.61, 1.05],
      [10, 'foil', 0.58, 1.19],
      [33, 'whisk', 0.66, 1.02, 0.39],
      [51, 'foil', 0.66, 0.91, -0.36],
      [59, 'mirror', 0.57, 1.04],
      [78, 'spear', 0.48, 1.46, -0.5],
      [84, 'spear', 0.55, 1.23, 0.47],
      [90, 'spear', 0.6, 1.03],
      [93, 'dive', 0.67, 1.14],
      [104, 'break', 0.82, 1.18],
      [111, 'lace', 0.48],
    ],
  ),
  f: move(
    97,
    81,
    1043,
    11.5,
    3.7,
    8,
    [
      [32, 0.85],
      [62, 1.9],
    ],
    [
      [0, 'mirror', 0.53, 0.82],
      [18, 'lift', 0.52, 1.13],
      [24, 'foil', 0.65, 0.98, 0.46],
      [33, 'lace', 0.46, 1.33],
      [47, 'dive', 0.52, 0.85],
      [54, 'whisk', 0.71, 0.87, -0.31],
      [62, 'crack', 0.68, 0.91],
      [64, 'swell', 0.52, 1.43],
    ],
  ),
  r: move(
    312,
    312,
    2010,
    17,
    8.1,
    19,
    [
      [164, 0.73],
      [208, 3.76],
      [244, 1.98],
    ],
    [
      [0, 'undertone', 0.74],
      [5, 'pour', 0.46],
      [16, 'mirror', 0.61, 0.8],
      [39, 'toll', 0.53, 1.11],
      [51, 'refract', 0.69],
      [67, 'foil', 0.34, 0.82, -0.48],
      [78, 'foil', 0.34, 0.92, 0.48],
      [89, 'foil', 0.37, 1.04],
      [99, 'toll', 0.54, 0.78],
      [114, 'lift', 0.68, 0.69],
      [134, 'dive', 0.52, 0.81],
      [164, 'crack', 0.83, 0.93],
      [165, 'spear', 0.51, 0.68],
      [173, 'fall', 0.64],
      [190, 'whisk', 0.39, 1.54],
      [208, 'thunder', 0.89],
      [209, 'break', 0.78, 0.8],
      [214, 'swell', 0.62, 0.78],
      [229, 'dive', 0.58, 0.94],
      [244, 'crack', 0.83, 0.79],
      [245, 'toll', 0.56, 1.22],
      [248, 'swell', 0.64],
      [260, 'lace', 0.59, 0.84],
    ],
  ),
}
for (const [key, title] of entries) zephyr[key].name = title
export const sounds = [
  ...new Set(['zk_touch', 'zk_guard', ...Object.values(zephyr).flatMap((m) => m.cues.map((c) => c[1]))]),
]

export function begin(g, a) {
  a.move = zephyr[a.id]
  a.range = g.distance
  a.prevX = 0
  a.prevZ = -a.range
  a.confirmed = 0
  a.side = g.moveDir != null && sin(g.moveDir - a.dir) > 0.12 ? 1 : -1
}
export function guard(g, power) {
  const a = g.action
  if (power <= 0 || a?.id !== 'f' || a.parried || a.t < 6 / 60 || a.t > 24 / 60) return false
  a.parried = true
  g.cd.q = 0
  g.emit('cue', ['zk_guard', 0.81, 0.9])
  return true
}
export function callDown(g) {
  const a = g.action
  if (a?.id !== 'e' || a.t < 58 / 60 || a.t >= 80 / 60 || a.called) return false
  // Compress the suspension, never skip a pose, cue or damage window.
  a.called = true
  g.emit('cue', ['zk_guard', 0.44, 1.55])
  return true
}
export function contactRange(a, i) {
  if ((a.id === 'q' && i === 2) || (a.id === 'e' && i < 3)) return 3.05
  return a.move.reach
}
export function flight(g, a) {
  const f = a.t * 60,
    d = a.range
  let r = d,
    arc = 0
  switch (a.id) {
    case 'a':
      r -= min(3.08, d - 1.62) * s(4, 12, f)
      break
    case 'b':
      r -= min(2.96, d - 1.64) * s(4, 11, f)
      arc = 0.76 * s(15, 26, f)
      break
    case 'c':
      r += 1.81 * (s(6, 21, f) - s(22, 39, f)) - min(4.1, d - 1.71) * s(22, 39, f)
      arc = -0.48 * s(8, 35, f)
      break
    case 'q':
      r -= min(10.3, d - 1.54) * s(19, 39, f)
      arc = a.side * (0.36 * s(18, 32, f) + 0.27 * s(29, 40, f))
      break
    case 'e':
      r -= min(8.2, d - 1.65) * s(6, 16, f)
      r += 0.57 * (s(19, 31, f) - s(33, 44, f)) + 1.74 * (s(60, 81, f) - s(85, 103, f))
      arc = -1.15 * s(18, 41, f) + 1.51 * s(43, 60, f) + 0.33 * s(68, 101, f)
      break
    case 'f':
      r += 2.08 * s(26, 49, f)
      arc = -0.53 * s(26, 48, f)
      break
    case 'r':
      r -= min(13.6, d - 3.4) * s(32, 111, f)
      r += 1.16 * s(166, 207, f)
      break
  }
  // A distant Expedition lock must not turn a sidestep into a 20 m sweep.
  arc *= Math.min(1, 6 / Math.max(0.01, r))
  const x = r * sin(arc),
    z = -r * cos(arc),
    dx = x - a.prevX,
    dz = z - a.prevZ
  g.x += cos(a.dir) * dx + sin(a.dir) * dz
  g.z += -sin(a.dir) * dx + cos(a.dir) * dz
  a.prevX = x
  a.prevZ = z
  const yaw = a.dir - arc
  g.yaw = yaw + atan2(sin(a.from - yaw), cos(a.from - yaw)) * (1 - s(0, 7, f))
}
