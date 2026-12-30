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
  [
    'f',
    'Still Water',
    'Catch a blow on the draw to reset Q and double the final strike. Dodge after the crossing cut to break away.',
  ],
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
  a: move(38, 26, 523, 2.65, 1.86, 0, [[13, 1]], [[4, 'foil', 0.82, 1.07, -0.25]]),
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
      [4, 'whisk', 0.8, 1.15, 0.28],
      [16, 'foil', 0.81, 0.91, -0.36],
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
      [1, 'lift', 0.36, 1.27],
      [13, 'spear', 0.49, 1.12, 0.35],
      [20, 'spear', 0.53, 0.97, -0.35],
      [28, 'whisk', 0.94, 0.81, 0.27],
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
      [0, 'mirror', 0.37, 1.17],
      [15, 'spear', 0.64, 0.91, -0.55],
      [22, 'spear', 0.64, 0.79, 0.55],
      [30, 'foil', 0.95, 0.87, -0.26],
      [45, 'lace', 0.17, 1.32],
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
      [1, 'lift', 0.48, 1.16],
      [9, 'foil', 0.68, 1.13, -0.27],
      [33, 'whisk', 0.82, 1, 0.38],
      [49, 'foil', 0.83, 0.92, -0.35],
      [60, 'mirror', 0.28, 0.95],
      [77, 'spear', 0.47, 1.24, -0.46],
      [83, 'spear', 0.5, 1.07, 0.48],
      [89, 'spear', 0.52, 0.95],
      [92, 'dive', 0.41, 1.11],
      [110, 'lace', 0.19, 1.12],
    ],
  ),
  f: move(
    270,
    250,
    1043,
    11.5,
    3.7,
    8,
    [
      // The draw's original 0.85 is spread over the two cuts, sweep,
      // volley and pin. Reserve the 1.9 parry multiplier for the release.
      [32, 0.17],
      [62, 0.18],
      [87, 0.105],
      [108, 0.095],
      [137, 0.04],
      [146, 0.045],
      [155, 0.045],
      [164, 0.05],
      [194, 0.12],
      [229, 1.9],
    ],
    [
      [0, 'mirror', 0.38, 0.86],
      [21, 'foil', 0.76, 0.82, 0.33],
      [37, 'lace', 0.14, 1.38],
      [48, 'dive', 0.34, 1.01],
      [51, 'whisk', 0.78, 0.79, -0.39],
      [70, 'lift', 0.36, 1.23],
      [77, 'whisk', 0.89, 0.94, 0.38],
      [98, 'foil', 0.78, 0.81, -0.33],
      [116, 'refract', 0.41, 1.32],
      [131, 'spear', 0.46, 1.24, -0.61],
      [140, 'spear', 0.46, 1.15, 0.54],
      [149, 'spear', 0.48, 1.06, -0.29],
      [158, 'spear', 0.51, 0.97, 0.26],
      [165, 'mirror', 0.42, 0.96],
      [180, 'dive', 0.73, 0.89],
      [201, 'toll', 0.31, 1.14],
      [216, 'fall', 0.49, 1.33],
      [232, 'swell', 0.43, 1.27],
      [248, 'lace', 0.24, 0.86],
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
      [0, 'undertone', 0.34],
      [11, 'pour', 0.26, 1.18],
      [39, 'toll', 0.65, 0.89],
      [56, 'refract', 0.32, 1.31],
      [66, 'foil', 0.4, 1.13, -0.51],
      [77, 'foil', 0.38, 1.04, 0.49],
      [92, 'guard', 0.47, 0.83],
      [105, 'refract', 0.41, 1.13],
      [118, 'toll', 0.58, 0.82],
      [134, 'dive', 0.38, 0.91],
      [173, 'fall', 0.49, 1.04],
      [211, 'swell', 0.64, 0.93],
      [231, 'whisk', 0.8, 0.78, -0.37],
      [249, 'swell', 0.34, 1.28],
      [257, 'lace', 0.24, 0.94],
    ],
  ),
}
for (const [key, title] of entries) zephyr[key].name = title
// Real seconds of contact hold. Keep the mirror pair light enough to
// pass through the apex without freezing the descent.
zephyr.a.stop = [0.046]
zephyr.b.stop = [0.011, 0.038]
zephyr.c.stop = [0.007, 0.007, 0.052]
zephyr.f.stop = [0.014, 0.021, 0.016, 0.018, 0.006, 0.006, 0.006, 0.008, 0.059, 0.083]
zephyr.r.stop = [0.009, 0.072, 0.064]
// Signed screen impulses. The two heavy downbeats arrive from opposite sides.
zephyr.f.kick = [-0.19, 0.26, 0.23, -0.28, -0.1, 0.11, -0.12, 0.14, -0.91, 1]
// During the last hitstop the sword stays in contact, but the glass is
// already flying. Use the time consumed by this hold, then ease the debris
// back onto the authored timeline before recovery. Never advance on a miss.
function releasedFrame(a, remaining, i) {
  const d = (a.t - a.move.hit[i]) * 60
  if (!(a.confirmed & (1 << i)) || d < 0) return d
  const elapsed = max(0, a.move.stop[i] - remaining)
  return d + 60 * elapsed * (1 - s(6, 26, d))
}
export function fractureFrame(a, remaining = 0) {
  return releasedFrame(a, remaining, a.move.hit.length - 1)
}
// Water is already in flight during the two holds. Keep the motion of
// the foam and the light travelling together, independent of the wrist.
export function tideFrame(a, remaining = 0) {
  if (a.t < a.move.hit[1]) return a.t * 60
  const i = a.t >= a.move.hit[2] ? 2 : 1
  return a.move.hit[i] * 60 + releasedFrame(a, remaining, i)
}
// Key these by the resolved contact index. Wind-ups still play on a whiff.
// Each take starts with its cutting transient, then the body and reflections.
export const contacts = {
  a: [['zk_touch', 1.16, 1]],
  b: [
    ['zk_cleave', 0.86, 1.09],
    ['zk_touch', 1.08, 0.89],
  ],
  c: [
    ['zk_pierce', 0.67, 1.08, 0.14],
    ['zk_pierce', 0.72, 0.94, -0.14],
    ['zk_crack', 1, 1.07],
  ],
  q: [
    ['zk_pierce', 0.79, 0.96, -0.28],
    ['zk_pierce', 0.84, 0.83, 0.28],
    ['zk_crack', 1.03, 0.93],
  ],
  e: [
    ['zk_cleave', 0.93, 1.11],
    ['zk_touch', 1.02, 1.07],
    ['zk_cleave', 0.89, 0.95],
    ['zk_pierce', 0.63, 1.18, -0.25],
    ['zk_pierce', 0.68, 1, 0.26],
    ['zk_pierce', 0.74, 0.86],
    ['zk_break', 1.13, 1.03],
  ],
  f: [
    ['zk_touch', 1.08, 0.84],
    ['zk_cross', 1.03, 1.06],
    ['zk_cleave', 1.05, 0.92],
    ['zk_crack', 0.9, 1.13],
    ['zk_pierce', 0.65, 1.2, -0.41],
    ['zk_touch', 0.68, 1.25, 0.41],
    ['zk_pierce', 0.75, 1.04, -0.23],
    ['zk_cleave', 0.74, 1.13, 0.23],
    ['zk_break', 1.21, 0.88],
    ['zk_thunder', 1.35, 0.94],
  ],
  r: [
    ['zk_fold', 1.1, 1.04],
    ['zk_thunder', 1.46, 1],
    ['zk_return', 1.34, 0.92],
  ],
}
export const sounds = [
  ...new Set([
    ...Object.values(contacts)
      .flat()
      .map((c) => c[0]),
    ...Object.values(zephyr).flatMap((m) => m.cues.map((c) => c[1])),
  ]),
]

export function begin(g, a, prior) {
  // Do not flash back to daylight for one frame on a buffered link.
  a.entryLight =
    prior?.glass && prior.id !== 'dash' ? 1 - s(-15, 0, 60 * (prior.t - prior.move.length)) : 0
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
// At sword range the rear foot rolls onto its toe instead of lifting
// for the long approach. Let go once the other heel has taken the load.
export function glassSupport(a, side) {
  const first = a?.id === 'a'
  if ((!first && a?.id !== 'b') || side !== (first ? 0 : 1)) return 0
  const f = a.t * 60
  const weight = 1 - s(0.18, 0.49, a.range - (first ? 1.62 : 1.64))
  return weight * s(1, 4, f) * (1 - s(first ? 14 : 11, first ? 18 : 15, f))
}
export function flight(g, a) {
  const f = a.t * 60,
    d = a.range
  let r = d,
    arc = 0
  switch (a.id) {
    case 'a':
      r -= max(0, min(3.08, d - 1.62)) * s(4, 11, f)
      break
    case 'b':
      r -= max(0, min(2.96, d - 1.64)) * s(4, 10, f)
      arc = 0.76 * s(15, 25, f)
      break
    case 'c':
      r += 1.81 * s(6, 21, f) - (1.81 + min(4.1, d - 1.71)) * s(25, 38, f)
      arc = -0.48 * s(8, 35, f)
      break
    case 'q':
      r -= min(10.3, d - 1.54) * s(19, 38, f)
      arc = a.side * (0.36 * s(18, 32, f) + 0.27 * s(29, 38, f))
      break
    case 'e':
      r -= min(8.2, d - 1.65) * s(6, 16, f)
      r += 0.57 * (s(19, 31, f) - s(33, 44, f)) + 1.74 * (s(60, 81, f) - s(85, 103, f))
      arc = -1.15 * s(18, 41, f) + 1.51 * s(43, 60, f) + 0.33 * s(68, 101, f)
      break
    case 'f': {
      // Use the first descent to get back into sword range. The second
      // leap spends the remaining travel. Distant casts keep their reach.
      const advance = min(3.2, d - 0.61)
      const early = advance * 0.87 * (1 - s(4.42, 7, d))
      r += 1.09 * s(26, 38, f) - early * s(37, 48, f) - (advance - early) * s(69, 91, f)
      r += 2.24 * s(111, 163, f)
      arc = -0.41 * s(26, 48, f) + 0.83 * s(69, 91, f) - 0.63 * s(111, 189, f)
      arc -= 0.61 * s(145, 191, f)
      break
    }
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
