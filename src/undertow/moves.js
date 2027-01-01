// Author in Blender frames. A cue is the onset of a sample, a hit is the
// frame that resolves damage. They cross the same simulation clock.
const { sin, cos, atan2, min, max } = Math
const entry = (frames, cancel, power, reach, chase, area, contacts, cues, cool = 0) => ({
  length: frames / 60,
  cancel: cancel / 60,
  power,
  reach,
  chase,
  area,
  hit: contacts.map((c) => c[0] / 60),
  mult: contacts.map((c) => c[1]),
  kinds: contacts.map((c) => c[2]),
  cues: cues.map(([f, sound, level, pitch = 1, pan = 0]) => [f / 60, 'ut_' + sound, level, pitch, pan]),
  cool,
})
export const undertowEntries = [
  ['q', 'Boarding Hook', 'Shoot a hook and reel yourself in. Parry one blow on the zip to reload F.'],
  [
    'e',
    'Flying Dutchman',
    'Steer left or right on takeoff. Dash in midair to slip a hit without dropping the line.',
  ],
  [
    'f',
    'Crossfire',
    'Flip away, fire three rounds and pull both fuses tight. You can dash during the flip.',
  ],
  [
    'r',
    'Dead Reckoning',
    'Ride a falling anchor. Kick clear as it lands and shoot the powder in its heart.',
  ],
]
export const tideKit = {
  a: entry(
    38,
    26,
    335,
    2.44,
    3.06,
    1.55,
    [
      [12, 1, 'cut'],
      [21, 0.55, 'shot'],
    ],
    [
      [3, 'cut', 0.69, 1.12, -0.24],
      [19, 'pistol', 0.53, 1.25, 0.22],
    ],
  ),
  b: entry(
    53,
    42,
    414,
    2.7,
    2.65,
    1.91,
    [
      [13, 0.75, 'cut'],
      [32, 1.18, 'cut'],
    ],
    [
      [3, 'rip', 0.59, 1.16, 0.27],
      [19, 'air', 0.39, 1.68],
      [23, 'cut', 0.69, 1.09, -0.43],
    ],
  ),
  c: entry(
    66,
    51,
    537,
    7.1,
    2.6,
    2.48,
    [
      [14, 0.63, 'shot'],
      [35, 1.46, 'cut'],
    ],
    [
      [4, 'lock', 0.32],
      [12, 'pistol', 0.58, 0.97],
      [17, 'reel', 0.37, 1.44],
      [24, 'rip', 0.76, 0.91, -0.41],
      [46, 'lock', 0.29, 1.19],
    ],
  ),
  dash: {
    ...entry(28, 18, 0, 0, 0, 0, [], [[0, 'air', 0.47, 1.5, -0.42]], 0.65),
    move: [4 / 60, 18 / 60, 3.48],
  },
  q: entry(
    67,
    54,
    950,
    11,
    9.8,
    2.28,
    [
      [12, 0.39, 'hook'],
      [33, 1.29, 'cut'],
      [46, 0.75, 'shot'],
    ],
    [
      [1, 'lock', 0.42, 1.28],
      [8, 'pistol', 0.61, 1.18],
      [9, 'reel', 0.69, 1.36, 0.24],
      [17, 'air', 0.57, 1.09, -0.39],
      [24, 'cut', 0.79, 0.98],
      [44, 'pistol', 0.7, 0.94, 0.24],
    ],
    4,
  ),
  e: entry(
    173,
    156,
    670,
    9,
    8.1,
    3.03,
    [
      [21, 0.55, 'shot'],
      [54, 1.05, 'cut'],
      [83, 0.51, 'shot'],
      [95, 0.51, 'shot'],
      [116, 0.72, 'cut'],
      [126, 0.71, 'cut'],
      [142, 1.92, 'plunge'],
    ],
    [
      [0, 'air', 0.49, 1.18],
      [19, 'pistol', 0.65, 1.18, 0.23],
      [26, 'reel', 0.64, 1.14, -0.31],
      [33, 'chain', 0.42, 1.57],
      [42, 'rip', 0.78, 0.88, -0.46],
      [57, 'air', 0.5, 1.06, 0.42],
      [72, 'lock', 0.41],
      [81, 'pistol', 0.63, 1.11],
      [93, 'pistol', 0.62, 0.97],
      [97, 'reel', 0.67, 1.31],
      [107, 'cut', 0.59, 1.28, 0.32],
      [117, 'rip', 0.57, 1.38, -0.3],
      [129, 'air', 0.57, 1.26],
      [142, 'crash', 0.73, 1.37],
      [144, 'glass', 0.42, 1.26],
      [150, 'surf', 0.34, 1.63],
    ],
    7,
  ),
  f: entry(
    105,
    86,
    810,
    12,
    3.2,
    3.41,
    [
      [14, 0.55, 'cut'],
      [33, 0.48, 'shot'],
      [40, 0.48, 'shot'],
      [47, 0.48, 'shot'],
      [72, 1.99, 'cross'],
    ],
    [
      [3, 'cut', 0.62, 0.97],
      [14, 'air', 0.5, 1.27],
      [31, 'pistol', 0.57, 1.38, 0.27],
      [38, 'pistol', 0.55, 1.24, -0.23],
      [45, 'pistol', 0.64, 1.13],
      [49, 'reel', 0.57, 1.64],
      [61, 'lock', 0.58, 0.84],
      [72, 'broadside', 0.78, 1.09],
      [74, 'glass', 0.46, 1.08],
    ],
    8,
  ),
  r: entry(
    256,
    256,
    1980,
    17,
    16,
    8.3,
    [
      [28, 0.49, 'hook'],
      [164, 3.98, 'anchor'],
      [204, 1.87, 'broadside'],
    ],
    [
      [0, 'swell', 0.65, 1.08],
      [6, 'lock', 0.54, 0.86],
      [24, 'pistol', 0.7, 0.82],
      [29, 'reel', 0.58, 0.92, 0.2],
      [39, 'air', 0.59, 0.82, -0.3],
      [48, 'chain', 0.57, 0.84],
      [76, 'iron', 0.46, 0.67],
      [85, 'glass', 0.41, 0.77, 0.48],
      [102, 'chain', 0.56, 0.89],
      [117, 'lock', 0.49, 0.72],
      [130, 'rip', 0.73, 0.75],
      [140, 'fall', 0.83, 1.1],
      [164, 'crash', 0.89, 0.81],
      [164, 'iron', 0.68, 0.64],
      [166, 'surf', 0.66, 1.03],
      [170, 'glass', 0.48, 0.91, -0.37],
      [186, 'lock', 0.61, 1.1],
      [200, 'pistol', 0.67, 0.92],
      [204, 'broadside', 0.93, 0.82],
      [206, 'glass', 0.57, 0.82, 0.33],
      [211, 'surf', 0.56, 1.17],
      [236, 'lock', 0.44, 1.23],
    ],
    19,
  ),
}
for (const [id, title] of undertowEntries) tideKit[id].name = title
export const tideCues = [
  ...new Set([...Object.values(tideKit).flatMap((m) => m.cues.map((c) => c[1])), 'ut_hit', 'ut_iron']),
]
export function ease(a, b, t) {
  const u = min(1, max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
export function tideLink(a, key) {
  if (!a || a.t >= a.move.cancel) return true
  if (!key || key === 'attack' || a.id === 'dash' || a.id === 'r') return false
  const f = a.t * 60
  if (a.id === 'e') return f >= 151 || (f >= 53 && f < 58 && key === 'dash')
  return f >= { a: 17, b: 39, c: 43, q: 39, f: 82 }[a.id]
}
// An airborne dash changes the swing plane instead of cutting to a ground pose.
// One slip per airtime, with the same shared cooldown as a ground dash.
export function slipLine(g) {
  const a = g.action
  if (!a || g.cd.dash > 0) return false
  const f = a.t * 60
  const stop = a.id === 'e' ? (f < 51 ? 54 : f >= 58 ? 142 : 0) : a.id === 'f' ? 53 : 0
  if (f < 9 || f > stop - 4 || stop === a.slipStop) return false
  a.slipStart = f
  a.slipStop = stop
  a.slipSide = flank(g, a)
  g.next = null
  for (const kit of g.kits) kit.dash = tideKit.dash.cool
  g.emit('cue', ['ut_air', 0.61, 1.73, 0.47 * a.slipSide])
  return true
}
export function tideCatch(g, power) {
  const a = g.action
  if (!a || a.parried || power <= 0 || a.id !== 'q' || a.t < 14 / 60 || a.t > 30 / 60) return false
  a.parried = true
  g.cd.f = 0
  g.emit('cue', ['ut_iron', 0.7, 1.4])
  return true
}
function flank(g, a) {
  const bias = g.moveDir == null ? 0 : sin(g.moveDir - a.dir)
  return Math.abs(bias) > 0.23 ? Math.sign(bias) : a.side
}
export function castLine(g, a) {
  a.move = tideKit[a.id]
  a.range = g.distance
  // Only close a gap. Inside sword range a step comes from the pose,
  // so a point-blank cut never pulls the planted boots backwards.
  if (a.id === 'a' || a.id === 'b') a.cutDistance = min(a.move.chase, max(0, a.range - strides[a.id][0]))
  a.side = 1
  a.side = flank(g, a)
  a.prevX = 0
  a.prevZ = -a.range
  a.confirmed = 0
}
// Independent contact ranges prevent a missed zip from extending a sword cut.
export function tideReach(a, i) {
  return a.move.kinds[i] === 'cut' ? min(2.7, a.move.reach) : a.move.reach
}
// Integral of a smooth velocity ramp. Once the toe leaves the floor the
// body carries its momentum until the other leg reaches out to brake.
function travel(first, last, frame, ramp = 0.19) {
  const u = min(1, max(0, (frame - first) / (last - first)))
  const t = min(u, 1 - u)
  const k = t / ramp
  const distance = (t < ramp ? ramp * k ** 3 * (1 - 0.5 * k) : t - 0.5 * ramp) / (1 - ramp)
  return u < 0.5 ? distance : 1 - distance
}

// A close-range cut keeps one boot in contact throughout the transfer.
// With room to chase, use the longer airborne stride baked in Blender.
// A and B push off on 2, catch on 11 and compress into the cut on 12/13.
const strides = { a: [1.58, 2, 11, 0], b: [1.61, 2, 11, 1], f: [1.77, 4, 12, 0] }
export function stepSupport(a, side) {
  const stride = strides[a?.id]
  if (!stride || stride[3] !== side) return 0
  const [reach, start, end] = stride
  const frame = a.t * 60
  if (a.id === 'f') {
    const weight = 1 - ease(0.22, 0.65, Math.abs(a.range - reach))
    return weight * (ease(start - 3, start - 0.5, frame) - ease(end + 1.5, end + 5, frame))
  }
  // Carry a short stride on the back boot until the new heel is down.
  // On a longer draw let the rear knee fold before it reaches extension.
  const distance = a.cutDistance
  const release = end - (a.id === 'a' ? 3.5 * ease(0.25, 0.55, distance) : 0)
  return (1 - ease(0.25, 0.95, distance)) * (1 - ease(release, a.id === 'a' ? 15 : 16, frame))
}

function approach(a, f, end, first, last) {
  return a.range - min(a.move.chase, a.range - end) * travel(first, last, f)
}

// Sample the route without advancing the action. The cutlass stroke uses the
// stance at contact, even while the player is still closing the distance.
export function tidePath(a, f, out) {
  const d = a.range,
    s = ease
  let r = d,
    angle = 0
  if (a.cutDistance != null) {
    const [, push, plant] = strides[a.id]
    r -= a.cutDistance * travel(push, plant, f)
  }
  if (a.id === 'b') {
    // Orbit on the vault. Stop the return at the usual 1.47 m or
    // the existing range if already closer than that.
    const advance = min(0.14, max(0, r - 1.47))
    r += 0.31 * s(17, 25, f) - (0.31 + advance) * s(25, 34, f)
    angle = 0.84 * travel(17, 34, f, 0.26)
  }
  if (a.id === 'c') {
    r = approach(a, f, 1.57, 18, 33) + 1.28 * (s(7, 18, f) - s(18, 33, f))
    angle = -0.66 * travel(11, 33, f, 0.27)
  }
  if (a.id === 'q') {
    r = approach(a, f, 1.5, 15, 31)
    angle = a.side * 0.87 * travel(16, 31, f, 0.32)
  }
  if (a.id === 'e') {
    r =
      approach(a, f, 1.67, 27, 51) +
      1.51 * (s(8, 28, f) - s(28, 51, f)) +
      2.86 * (s(57, 84, f) - s(99, 118, f)) +
      0.44 * (s(118, 133, f) - s(133, 140, f))
    angle =
      a.side *
      (-0.67 * s(14, 31, f) +
        1.45 * s(31, 51, f) +
        0.33 * s(57, 76, f) -
        1.82 * s(92, 130, f) +
        0.48 * s(131, 140, f))
  }
  if (a.id === 'f') {
    r = approach(a, f, ...strides.f) + 3.35 * travel(16, 50, f, 0.15)
    angle = -a.side * 0.59 * travel(16, 50, f, 0.23)
  }
  if (a.id === 'r') r = approach(a, f, 2.45, 40, 75) + 1.96 * travel(135, 177, f, 0.15)
  if (a.slipStart != null) {
    // Keep the dodge input window. Finish lateral travel before heel strike.
    const start = a.id === 'f' ? max(16, a.slipStart) : a.slipStart,
      stop = a.id === 'f' ? 50 : a.slipStop === 54 ? 51 : 140,
      span = min(23, stop - start),
      u = (f - start) / span
    angle += a.slipSide * s(0, 15, span) * min(0.54, 1.68 / r) * (s(0, 0.39, u) - s(0.39, 1, u))
  }
  out.x = r * sin(angle)
  out.z = -r * cos(angle)
  out.yaw = a.dir - angle
}
const step = {}
export function haul(g, a) {
  const f = a.t * 60
  if (a.id === 'e' && f < 14) a.side = flank(g, a)
  tidePath(a, f, step)
  const { x, z, yaw: to } = step
  const dx = x - a.prevX,
    dz = z - a.prevZ
  g.x += cos(a.dir) * dx + sin(a.dir) * dz
  g.z += -sin(a.dir) * dx + cos(a.dir) * dz
  a.prevX = x
  a.prevZ = z
  g.yaw = to + atan2(sin(a.from - to), cos(a.from - to)) * (1 - ease(0, 8, f))
}
