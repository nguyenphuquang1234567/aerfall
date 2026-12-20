// One clock for the rig, telegraph, audio and damage. Recasting skips only
// the stationary part of the wind-up. No movement, hits or audio live there.
export const staffMoves = {
  a: {
    length: 0.54,
    cancel: 0.39,
    hit: [0.259],
    reach: 15,
    power: 328,
    cues: [[0.01, 'ap_swish', 0.43, 1.52, 0.23]],
  },
  b: {
    length: 0.59,
    cancel: 0.42,
    hit: [0.285],
    reach: 15,
    power: 412,
    cues: [[0.032, 'ap_swish', 0.44, 1.15, -0.23]],
  },
  c: {
    length: 0.86,
    cancel: 0.69,
    hit: [0.424],
    reach: 16,
    power: 793,
    cues: [
      [0.01, 'ap_rise', 0.34, 1.97],
      [0.28, 'ap_ray', 0.31, 1.44],
    ],
  },
  q: {
    name: 'Parallax',
    length: 1.55,
    cancel: 1.32,
    cool: 3.4,
    reach: 19,
    area: 2.6,
    align: [0.46, 0.74],
    release: 0.94,
    hit: [1.086],
    power: 1710,
    cues: [
      [0, 'ap_swish', 0.44, 0.8],
      [0.12, 'ap_rise', 0.39, 1.82],
      [0.995, 'ap_ray', 0.74, 1.22],
    ],
  },
  e: {
    name: 'Stolen Hour',
    length: 2.18,
    cancel: 1.94,
    cool: 6.4,
    reach: 15,
    area: 4.1,
    align: [0.58, 0.9],
    release: 1.12,
    hit: [1.248, 1.697],
    power: 1380,
    mult: [0.72, 1.28],
    rapidUntil: 1,
    cues: [
      [0, 'ap_ratchet', 0.49, 1.56],
      [0.09, 'ap_rise', 0.48, 1.32],
      [1.14, 'ap_swish', 0.4, 0.85],
      [1.35, 'ap_rise', 0.5, 1.94],
    ],
  },
  f: {
    name: 'Roche Limit',
    length: 2.37,
    cancel: 2.14,
    cool: 7.2,
    reach: 17,
    area: 5.7,
    align: [0.74, 1.04],
    release: 1.27,
    hit: [1.418, 1.902],
    power: 2100,
    mult: [0.46, 1.14],
    rapidUntil: 1,
    cues: [
      [0, 'ap_well', 0.27, 2.38],
      [0.099, 'ap_binary', 0.41, 1.52, -0.47],
      [1.29, 'ap_binary', 0.51, 2.12, 0.48],
    ],
  },
  r: {
    name: 'The Last Witness',
    length: 5.68,
    cancel: 5.68,
    cool: 15,
    reach: 22,
    area: 9.8,
    hit: [2.046, 3.186, 4.078],
    power: 3000,
    mult: [0.6, 0.79, 2.86],
    rapidUntil: 2,
    cues: [
      [0.01, 'ap_rise', 0.61, 0.82],
      [0.16, 'ap_key', 0.32, 0.58],
      [0.46, 'ap_choir', 0.78, 0.94],
      [1.046, 'ap_well', 0.56, 1.14],
      [1.98, 'ap_binary', 0.41, 1.32, -0.4],
      [2.755, 'ap_blink', 0.91, 1.03],
      [3.23, 'ap_rise', 0.49, 0.915],
      [4.08, 'ap_creation', 0.83, 1.08],
      [4.45, 'ap_dust', 0.72, 1.14],
      [4.99, 'ap_key', 0.37, 0.95],
    ],
  },
}

export const staffEntries = [
  ['q', staffMoves.q.name, 'Tap again on gold to split the ray into four paths for +60% damage.'],
  [
    'e',
    staffMoves.e.name,
    'Tap again on gold to catch one dodgeable hit. Return up to 2,200 when the glass breaks.',
  ],
  [
    'f',
    staffMoves.f.name,
    'Collide two stars. Tap again on gold for a stronger finish as enemy HP falls.',
  ],
  ['r', staffMoves.r.name, 'Land the final hit to make your next Q, E or F instant and perfectly timed.'],
]
export function alignStaff(a, move) {
  if (!move.align || a.t < 0.32 || a.t >= move.release) return
  a.aligned = a.t >= move.align[0] && a.t <= move.align[1]
  a.t = move.release
}
export function staffPower(a, i, hp, max) {
  if (a.id === 'q') return 1.6
  if (a.id === 'f' && i === 1) return 1.2 + 0.8 * (1 - Math.min(1, hp / Math.max(1, max)))
  return 1
}
