// Author time in seconds. Action time advances with haste, world timers do not.
export const ground = ['a', 'b', 'c', 'd', 'rise']
export const aerial = ['talon', 'helix', 'relay', 'shear']
// The off hand tosses over the shoulder and is caught first. Transfer
// ownership only while both crescents are clear of the hand sockets.
export const exchange = {
  high: { release: 0.046, out: 0.282, back: 0.344, catch: 0.545 },
  low: { release: 0.11, out: 0.288, back: 0.367, catch: 0.685 },
  swap: 0.318,
  ready: 0.755,
}
export const wheel = { release: 0.024, lock: 0.254, hit: 0.411, split: 0.437, catch: 0.653 }
export const breaks = [0.26, 0.55, 0.84, 1.13, 1.54]
// Left blade cuts twice and returns. Right blade cuts twice and seats in the left grip.
export const orbit = {
  release: [breaks[2] - 0.175, breaks[0] - 0.175],
  catch: breaks[1] + 0.166,
  lock: breaks[4] - 0.206,
  drive: breaks[4] - 0.132,
  split: breaks[4] + 0.065,
  recover: 1.86,
  steer: [-0.86, -0.14, 0.38, -0.14, -0.42],
}
// Combat markers share the 60 fps frame numbers of the Blender actions.
export const rushChain = ['fang', 'rake', 'reel', 'sunder']
export const rushLimit = 12
export const rushTime = 9
export const impact = 27 / 60
export const laneWidth = (cuts) => 1.15 + 0.061 * cuts
const wake = {
  name: 'Blood Moon Rush',
  length: 22 / 60,
  cancel: 11 / 60,
  hit: [],
  cool: 22,
  reach: 13,
  cues: [
    [0, 'ln_draw', 0.86],
    [0.138, 'ln_clutch', 0.46, 1.42],
  ],
}
function rushCut(end, cancel, frames, power, reach, chase, hand) {
  const hit = frames.map((f) => f / 60)
  return {
    length: end / 60,
    cancel: cancel / 60,
    hit,
    power,
    reach,
    chase,
    rush: true,
    cues: hit.map((t, i) => [
      t - 0.096,
      i ^ hand ? 'ln_hook' : 'ln_rake',
      0.54,
      1 + (i ? 0.17 : 0),
      i ^ hand ? 0.34 : -0.34,
    ]),
  }
}
export const lunarCues =
  'clutch latch bearing throw return silk edge carve launch gust grit silver draw hook rake slip feather crown tear inhale close thunder'
    .split(' ')
    .map((s) => 'ln_' + s)
function cut(length, cancel, at, power, reach, chase, sound, pitch, pan) {
  const offset = sound === 'silk' ? 0.102 : 0.14
  return {
    length,
    cancel,
    hit: [at],
    power,
    reach,
    chase,
    cues: [[at - offset / pitch, 'ln_' + sound, 0.57, pitch, pan]],
  }
}
export const lunarMoves = {
  a: cut(0.47, 0.307, 0.184, 302, 2.35, 3.1, 'silk', 1.02, 0.28),
  b: cut(0.51, 0.342, 0.212, 366, 2.48, 2.1, 'edge', 1.19, -0.41),
  c: cut(0.91, exchange.ready, 0.311, 435, 6.6, 1.4, 'throw', 1.17, 0.42),
  d: cut(0.86, wheel.catch + 0.06, wheel.hit, 517, 2.91, 4.3, 'edge', 0.84, -0.34),
  rise: cut(0.77, 0.516, 0.327, 691, 3.28, 3.6, 'launch', 1.1, 0.15),
  talon: cut(0.49, 0.317, 0.193, 356, 2.83, 3.4, 'silk', 1.24, -0.28),
  helix: cut(0.56, 0.38, 0.246, 399, 3.27, 2.75, 'edge', 0.99, 0.26),
  relay: cut(0.91, exchange.ready, 0.288, 475, 7.4, 1.72, 'throw', 1.31, -0.4),
  shear: cut(0.71, 0.513, 0.351, 598, 3.44, 3.8, 'edge', 0.78, 0.33),
  dash: {
    length: 0.49,
    cancel: 0.364,
    cool: 0.65,
    hit: [],
    reach: 0,
    cues: [[0.018, 'ln_launch', 0.47, 1.45]],
  },
  q: {
    name: 'Crescent Pursuit',
    length: 0.53,
    cancel: 0.326,
    hit: [],
    cool: 5,
    power: 810,
    reach: 21,
    cues: [
      [0, 'ln_clutch', 0.65, 1.15],
      [0.087, 'ln_throw', 0.81, 1.03, 0.26],
      [0.236, 'ln_bearing', 0.32, 1.17],
    ],
  },
  pursuit: {
    length: 0.862,
    cancel: 0.662,
    hit: [0.558],
    power: 1180,
    reach: 3.95,
    cues: [
      [0, 'ln_launch', 0.78, 1.2],
      [0.132, 'ln_return', 0.65, 1.23],
      [0.372, 'ln_latch', 0.77, 1.12],
      [0.4, 'ln_edge', 0.79, 0.88, -0.37],
    ],
  },
  e: {
    name: 'Orbit Breaker',
    length: 1.89,
    cancel: 1.71,
    hit: breaks,
    cool: 6,
    power: 434,
    mult: [0.92, 0.96, 1, 1.09, 2.13],
    reach: 3.6,
    chase: 7.5,
    cues: [
      [0, 'ln_clutch', 0.7, 1.4],
      ...breaks.map((v, i) => [
        v - [0.127, 0.084, 0.13, 0.076, 0.167][i],
        i % 2 ? 'ln_silk' : 'ln_edge',
        i === 4 ? 0.82 : 0.55,
        [1.11, 1.23, 1.08, 1.34, 0.84][i],
        [-0.33, -0.15, 0.33, 0.15, 0][i],
      ]),
      [orbit.lock, 'ln_latch', 0.79, 0.86],
    ],
  },
  f: {
    name: 'Gravity Waltz',
    length: 0.61,
    cancel: 0.435,
    cool: 8,
    hit: [0.34],
    power: 501,
    reach: 4.14,
    cues: [
      [0, 'ln_clutch', 0.49, 0.85],
      [0.172, 'ln_latch', 0.72, 0.9],
      [0.23, 'ln_launch', 0.69, 0.76],
    ],
  },
  shot: {
    length: 0.449,
    cancel: 0.304,
    hit: [],
    power: 376,
    reach: 27,
    cues: [[0.058, 'ln_silk', 0.52, 1.44]],
  },
  dive: {
    length: 0.96,
    cancel: 0.72,
    hit: [0.56],
    power: 1434,
    reach: 4.6,
    chase: 15,
    cues: [
      [0, 'ln_return', 0.6, 0.93],
      [0.36, 'ln_edge', 0.77, 0.74],
      [0.53, 'ln_carve', 0.86, 0.64],
      [0.582, 'ln_grit', 0.51, 1.56],
    ],
  },
  // 'r' is the key and cooldown. Neither action uses the game's cinematic 'r' id.
  r: wake,
  wake,
  fang: rushCut(24, 16, [10], 338, 2.76, 4.2, 0),
  rake: rushCut(26, 17, [11], 372, 2.97, 2.65, 1),
  reel: rushCut(38, 28, [10, 22], 282, 3.27, 3.4, 0),
  sunder: rushCut(37, 27, [13, 21], 356, 3.14, 3.9, 1),
  riposte: rushCut(33, 24, [12, 19], 417, 3.24, 5.6, 1),
  bloodstep: {
    length: 29 / 60,
    cancel: 18 / 60,
    cool: 0.65,
    hit: [15 / 60],
    power: 580,
    reach: 6.8,
    cues: [
      [0, 'ln_slip', 0.76],
      [0.172, 'ln_edge', 0.42, 1.3],
    ],
  },
  moonfall: {
    length: 64 / 60,
    cancel: 46 / 60,
    hit: [impact],
    reach: 9.4,
    power: 980,
    cues: [
      [0, 'ln_inhale', 0.88],
      [impact - 0.039, 'ln_close', 0.74],
    ],
  },
}
export const lunarEntries = [
  [
    'q',
    lunarMoves.q.name,
    'Aim with mouse or hold X / Z to throw up / down. Tap again within 4s to chase. The catch parries one hit.',
  ],
  [
    'e',
    lunarMoves.e.name,
    'Steer two throws and a closing strike. C changes targets. Cancel after any hit.',
  ],
  ['f', lunarMoves.f.name, 'Fly for 5s. X rises, Z dives, J fires, Space rolls. Tap F again to plunge.'],
  [
    'r',
    lunarMoves.r.name,
    '9s rush. Hold J and steer. Space after a hit cuts through. J retaliates. R again spends up to 12 blades on one strike. Wounds cost blades.',
  ],
]
