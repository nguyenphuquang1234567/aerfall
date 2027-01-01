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

// The reflection reaches the target at 'at'. The first three blades
// bracket it, then four triplets cut across it. Only the lead blade
// of each triplet owns a damage marker. Lanes run from high to low,
// even on the left, odd on the right. Offsets are in target space.
export const volley = [
  [125, 2, 0.38, 0.62],
  [129, 3, -0.47, 0.03],
  [133, 4, 0.16, -0.37],
  [137, 1, -0.08, 0.19, 0.04],
  [140, 2, 0.29, -0.28],
  [143, 5, -0.34, 0.5],
  [146, 0, 0.09, 0.06, 0.045],
  [149, 3, -0.46, -0.38],
  [152, 4, 0.44, 0.47],
  [155, 5, -0.12, 0.25, 0.045],
  [158, 0, -0.52, -0.21],
  [161, 1, 0.47, 0.06],
  [164, 2, 0.03, 0.14, 0.05],
  [167, 3, -0.05, 0.35],
  [170, 0, 0.28, -0.18],
].map(([at, lane, x, y, damage]) => ({ at, lane, x, y, damage, side: lane % 2 ? 1 : -1 }))
const flights = volley.map(({ at, lane, side, damage }, i) => {
  const rate = [1.02, 1.15, 0.92, 1.08, 0.98][i % 5]
  return [at - 5, i % 3 === 1 ? 'keel' : 'hiss', damage ? 0.49 : 0.37, rate, side * (0.3 + 0.08 * lane)]
})

export const zephyr = {
  a: move(38, 26, 523, 2.65, 1.86, 0, [[13, 1]], [[6, 'foil', 0.29, 1.11, -0.25]]),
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
      [5, 'whisk', 0.37, 1.21, 0.28],
      [18, 'foil', 0.42, 0.97, -0.36],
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
      [1, 'lift', 0.35, 1.27],
      [13, 'spear', 0.49, 1.12, 0.35],
      [20, 'spear', 0.53, 0.97, -0.35],
      [29, 'whisk', 0.51, 0.81, 0.27],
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
      [0, 'mirror', 0.59, 1.17],
      [15, 'spear', 0.64, 0.91, -0.55],
      [22, 'spear', 0.64, 0.79, 0.55],
      [31, 'foil', 0.45, 0.88, -0.26],
      [45, 'lace', 0.31, 1.32],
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
      [1, 'lift', 0.42, 1.16],
      [9, 'foil', 0.39, 1.16, -0.27],
      [33, 'whisk', 0.36, 0.97, 0.38],
      [50, 'foil', 0.36, 0.94, -0.35],
      [60, 'mirror', 0.42, 0.95],
      [77, 'spear', 0.47, 1.24, -0.46],
      [83, 'spear', 0.5, 1.07, 0.48],
      [89, 'spear', 0.52, 0.95],
      [93, 'dive', 0.32, 1.28],
      [110, 'lace', 0.36, 1.12],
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
      ...volley.filter((shot) => shot.damage).map(({ at, damage }) => [at, damage]),
      [194, 0.12],
      [229, 1.9],
    ],
    [
      [0, 'mirror', 0.38, 0.86],
      [22, 'foil', 0.4, 0.88, 0.33],
      [37, 'lace', 0.24, 1.21],
      [48, 'dive', 0.22, 1.04],
      [52, 'whisk', 0.37, 0.83, -0.39],
      [70, 'lift', 0.36, 1.23],
      [79, 'whisk', 0.33, 1.05, 0.38],
      [99, 'foil', 0.34, 0.88, -0.33],
      [111, 'refract', 0.98],
      ...flights,
      // The pin, release and R use the original mix. Keep their shared
      // layers separate from the new cuts, parry and E call-down.
      [165, 'sea_mirror', 0.42, 0.96],
      [182, 'sea_dive', 0.51, 1.18],
      [210, 'fall', 0.092, 1.43],
      [232, 'swell', 0.18, 1.24],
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
      [0, 'undertone', 1.34],
      [11, 'pour', 0.19, 1.18],
      [34, 'toll', 0.97, 1.13, -0.28],
      [62, 'toll', 1.05, 0.95, 0.28],
      [84, 'sea_refract', 0.45, 1.21],
      [112, 'sea_guard', 1.15, 0.84],
      [124, 'sea_refract', 0.77, 0.9],
      [149, 'sea_dive', 0.33, 0.92],
      // Leave a breath of quiet at the end of the drop, just before 208.
      [170, 'fall', 0.49, 1.12],
      [211, 'swell', 0.12, 1.61],
      [231, 'sea_mirror', 0.53, 1.47, -0.23],
      [248, 'swell', 0.35, 1.13],
      [257, 'sea_lace', 0.25, 0.94],
    ],
  ),
}
for (const [key, title] of entries) zephyr[key].name = title

// Still Water: [Blender frame, playback frame] at 60 Hz, excluding hitstop.
// Keep the guard at real speed. Quicken the cuts and dive slightly more
// than the volley, then let the last strike settle before linking.
const stillTiming = [
  [24, 24],
  [108, 96],
  [171, 152],
  [229, 202],
  [270, 240],
].map(([clip, play]) => [clip / 60, play / 60])

function stillTime(t, from, to) {
  if (t <= stillTiming[0][from]) return t
  let i = 1
  while (i < stillTiming.length - 1 && t > stillTiming[i][from]) i++
  const a = stillTiming[i - 1],
    b = stillTiming[i]
  // Round-off from repeated clip conversions must not cost a tick at the end.
  if (Math.abs(t - b[from]) < 1e-10) return b[to]
  const u = (t - a[from]) / (b[from] - a[from])
  return a[to] + u * (b[to] - a[to])
}
zephyr.f.clock = {
  elapsed: (clip) => stillTime(clip, 0, 1),
  sample: (elapsed) => stillTime(elapsed, 1, 0),
}

// Real seconds of contact hold. Keep the mirror pair light enough to
// pass through the apex without freezing the descent.
zephyr.a.stop = [0.046]
zephyr.b.stop = [0.011, 0.038]
zephyr.c.stop = [0.007, 0.007, 0.052]
// Spend most of the existing hold on the planted edge. The airborne
// mirror hits no longer arrest the wielder for half a frame each.
zephyr.q.stop = [0.004, 0.004, 0.048]
zephyr.e.stop = [0.011, 0.01, 0.011, 0.002, 0.003, 0.003, 0.078]
zephyr.f.stop = [0.014, 0.021, 0.016, 0.018, 0.006, 0.006, 0.006, 0.008, 0.059, 0.083]
zephyr.r.stop = [0.009, 0.072, 0.064]
// Signed screen impulses for the draw. The volley, pin and release have dedicated recoil.
zephyr.f.kick = [-0.19, 0.26, 0.23, -0.28]
// A long tick can land several frames past the cut. Start both the blade
// and its reflection at contact, then absorb the excess in the follow-through.
export function cutTime(a, mark, at) {
  const end = mark + (a.id === 'b' ? 3.5 : 7) / 60
  return a.t < end ? a.t - (at - mark) * (1 - s(at, end, a.t)) : a.t
}

// During the last hitstop the sword stays in contact, but the glass is
// already flying. Use the time consumed by this hold, then ease the debris
// back onto the authored timeline before recovery. Never advance on a miss.
function releasedFrame(a, remaining, i, rejoin = 26) {
  const mark = a.move.hit[i]
  if (!(a.confirmed & (1 << i)) || a.t < mark) return (a.t - mark) * 60
  const t = a.contactAt != null && i >= 8 ? cutTime(a, mark, a.contactAt) : a.t
  const d = (t - mark) * 60
  const elapsed = max(0, a.move.stop[i] - remaining)
  return d + 60 * elapsed * (1 - s(min(6, rejoin / 4), rejoin, d))
}
export function fractureFrame(a, remaining = 0) {
  return releasedFrame(a, remaining, a.move.hit.length - 1)
}
// The impact travels down the reflection while the hand is held at
// contact. Rejoin the animation clock before winding up the second cut.
export function stillFrame(a, remaining = 0) {
  if (a.t < a.move.hit[8]) return a.t * 60
  const i = a.t < a.move.hit[9] ? 8 : 9
  return a.move.hit[i] * 60 + releasedFrame(a, remaining, i)
}
// F's last fragments are still falling when the next cut lands at 87.
// Join that cut's clock before borrowing its hold, then settle by 97.
export function tideFrame(a, remaining = 0) {
  const i = a.t >= a.move.hit[2] ? 2 : 1
  if (a.t < a.move.hit[i]) return a.t * 60
  const rejoin = a.id !== 'f' ? 26 : i === 1 ? 25 : 10
  return a.move.hit[i] * 60 + releasedFrame(a, remaining, i, rejoin)
}
// Key these by the resolved contact index. Wind-ups still play on a whiff.
// Each take starts with its cutting transient, then the body and reflections.
export const contacts = {
  a: [['zk_touch', 1.07, 1]],
  b: [
    ['zk_cleave', 0.93, 1.1],
    ['zk_back', 1.14, 0.97],
  ],
  c: [
    ['zk_pierce', 0.69, 1.13, 0.14],
    ['zk_stitch', 0.78, 0.95, -0.14],
    ['zk_crack', 1.47, 1],
  ],
  q: [
    ['zk_stitch', 0.8, 1.14, -0.28],
    ['zk_pierce', 0.88, 0.88, 0.28],
    ['zk_cross', 1.51, 0.94],
  ],
  e: [
    ['zk_cleave', 0.92, 0.95],
    ['zk_ascend', 1.15, 1.05],
    ['zk_back', 0.93, 1.17],
    ['zk_splinter', 0.62, 1.19, -0.25],
    ['zk_stitch', 0.67, 1.08, 0.26],
    ['zk_splinter', 0.75, 0.89],
    ['zk_break', 1.67, 1],
  ],
  f: [
    ['zk_touch', 1.01, 0.86],
    ['zk_scissor', 1.28, 1],
    ['zk_cleave', 0.92, 1.16],
    ['zk_sweep', 1.08, 0.95],
    ['zk_bolt', 0.85, 1.04, 0.16],
    ['zk_shred', 0.89, 1.08, -0.19],
    ['zk_bolt', 0.94, 0.89, 0.32],
    ['zk_cascade', 1.04, 1, -0.28],
    ['zk_pin', 1.48, 1],
    ['zk_rift', 1.73, 1],
  ],
  r: [
    ['zk_fold', 1.53, 1.04],
    ['zk_thunder', 1.66, 1],
    ['zk_return', 1.6, 0.95],
  ],
}
export const sounds = [
  ...new Set([
    'zk_guard', // Triggered by guard() and callDown() outside the move timeline.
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
  if (a?.id === 'e' && side === 0) {
    const f = a.t * 60
    return (1 - s(1.81, 2.14, a.range)) * s(1, 4, f) * (1 - s(12, 15, f))
  }
  const first = a?.id === 'a'
  if ((!first && a?.id !== 'b') || side !== (first ? 0 : 1)) return 0
  const f = a.t * 60
  const weight = 1 - s(0.18, 0.49, a.range - (first ? 1.62 : 1.64))
  return weight * s(1, 4, f) * (1 - s(first ? 14 : 10, first ? 18 : 12, f))
}

// Integrate a speed profile with separate toe-off and braking intervals.
// Coast between them. Sampling distance (not velocity) keeps the same
// footprints on a buffered link, early E, or a long render frame.
function stride(f, start, end, push, brake) {
  if (f <= start) return 0
  if (f >= end) return 1
  const span = end - start - (push + brake) / 2
  const t = f - start
  const left = end - f
  if (t < push) return (t * t) / (2 * push * span)
  if (left < brake) return 1 - (left * left) / (2 * brake * span)
  return (t - push / 2) / span
}
export function flight(g, a) {
  const f = a.t * 60,
    d = a.range
  let r = d,
    arc = 0
  switch (a.id) {
    case 'a':
      r -= max(0, min(3.08, d - 1.62)) * stride(f, 4, 11, 1.8, 2.4)
      break
    case 'b':
      // Travel only between left toe-off and the right heel strikes.
      r -= max(0, min(2.96, d - 1.64)) * stride(f, 3, 10, 1.9, 2.6)
      arc = 0.76 * stride(f, 15.5, 25, 2.5, 3)
      break
    case 'c':
      // A quick kick off the front leg. Fold back over the sword as the
      // second mirror fires, then accelerate into the descending cut.
      r += 1.22 * stride(f, 6, 23, 2.4, 12) - (1.22 + min(4.1, d - 1.71)) * stride(f, 23, 38, 11, 2.4)
      arc = -0.48 * stride(f, 7, 38, 5, 5)
      break
    case 'q':
      r -= min(10.3, d - 1.54) * stride(f, 19, 38, 3, 4)
      arc = a.side * 0.63 * stride(f, 19, 38, 5, 3)
      break
    case 'e':
      // Low approach, rising cut, outside plant. Only reverse once the
      // boot has caught the body. The final dive follows the somersault.
      r -= min(8.2, d - 1.65) * stride(f, 6, 15, 2, 2.6)
      // Keep the original evasion radius at the apex. Carry the turn
      // across it and square up just before the heel catches the dive.
      r += 1.74 * (stride(f, 56, 80, 4, 17) - stride(f, 80, 103, 19, 2))
      arc = -0.63 * stride(f, 16, 44, 3, 4) + 1.32 * stride(f, 51, 100, 4, 5)
      break
    case 'f': {
      const advance = min(2.11, d - 1.7)
      const early = advance * 0.86 * (1 - s(4.42, 7, d))
      r += 0.58 * stride(f, 26, 36, 2, 6) - (0.58 + early) * stride(f, 36, 47, 7, 2)
      r -= (advance - early) * stride(f, 70, 91, 4, 6)
      // Land the pin 2.04 m from a nearby target and hold both footprints
      // through the return. Distant casts keep the original 0.7 m dive.
      const retreat = 1.85
      const dive = min(1.91, d - advance + retreat - 2.04)
      const travel = dive + (0.7 - dive) * s(4.2, 5.9, d)
      r += retreat * stride(f, 111, 147, 4, 14) - travel * stride(f, 163, 192, 19, 3)
      arc = -0.41 * stride(f, 26, 47, 3, 4) + 0.83 * stride(f, 70, 91, 3, 4)
      arc -= 0.78 * stride(f, 111, 147, 4, 10) + 0.46 * stride(f, 163, 192, 3, 6)
      break
    }
    case 'r':
      // Make room for the wings on launch, not while falling. The
      // backswing carries the body out and the blade pulls it back in.
      r -= min(13.6, d - 4.56) * stride(f, 32, 72, 6, 22)
      r += 0.64 * (stride(f, 165, 183, 3, 11) - stride(f, 184, 207, 19, 2))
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
