// The paths drive encounter travel, the offline cloth simulation and the ice
// drawn behind the dancer. Coordinates are in the cast's fixed horizontal frame.
import { path } from './ascent.js'

export const polarClips =
  'floe gallery ricochet bevel chaff edge heel train moonpull leviathan gale supernova corolla'.split(' ')
// The pane axes, cast path and the off-line shoe / palm constraints share
// these four contacts. X and Z are in the fixed frame of the cast.
export const mirrorYaw = 0.71
export const mirrorX = 5.78
export const mirrorZ = -2.25
export const mirrorSteps = [
  { at: 2.99, side: -1, joint: 'RightHandMiddle1', height: 4.05 },
  { at: 3.96, side: 1, joint: 'LeftToeBase', height: 3.09 },
  { at: 5.24, side: -1, joint: 'RightToeBase', height: 2.89 },
  { at: 6.36, side: 1, joint: 'LeftHandMiddle1', height: 4.29 },
]
export const hardIce = {
  palace: {
    name: 'Palace of Mirrors',
    hardOnly: true,
    cue: 'Leave red, return to blue',
    tells: [2.38, 3.72, 4.65, 5.6, 6.49, 7.4, 8.26, 9.19, 10.06],
    beats: [3.66, 4.58, 5.54, 6.43, 7.34, 8.2, 9.13, 10.0, 11.89],
    length: 15,
    finalHold: 0.74,
    power: [1530, 2190, 1650, 2240, 1760, 2320, 1870, 2550, 3550],
    forces: [0.39, 0.45, 0.48, 0.52, 0.57, 0.62, 0.65, 0.74, 0.95],
    cast: 'gallery',
    hit: ['bevel', 'floe', 'bevel', 'floe', 'bevel', 'floe', 'bevel', 'floe', 'supernova'],
    rates: [1.17, 1.1, 1.03, 0.98, 0.92, 0.91, 0.83, 0.79, 1.16],
    sounds: [
      [0.42, 'moonpull', 0.27, 1.37],
      [1.09, 'gallery', 0.51, 0.91],
      [1.64, 'floe', 0.4, 1.28],
      [2.22, 'train', 0.5, 0.84, -0.29],
      [2.99, 'bevel', 0.61, 0.87, -0.5],
      [3.37, 'ricochet', 0.72, 1.05, 0.56],
      [3.96, 'bevel', 0.59, 1.21, 0.48],
      [4.16, 'train', 0.42, 1.25, -0.53],
      [4.66, 'edge', 0.54, 1.16, 0.39],
      [5.24, 'bevel', 0.72, 0.97, -0.61],
      [5.64, 'chaff', 0.39, 1.34, 0.43],
      [6.1, 'train', 0.49, 1.4, 0.27],
      [6.36, 'bevel', 0.61, 0.89, -0.36],
      [7.03, 'ricochet', 0.66, 1.17, 0.46],
      [7.4, 'gallery', 0.42, 1.24],
      [7.94, 'train', 0.47, 1.27, -0.28],
      [8.68, 'ricochet', 0.67, 0.77, 0.4],
      [9.24, 'moonpull', 0.36, 1.44],
      [9.86, 'train', 0.4, 1.55],
      [10.07, 'bevel', 0.56, 1.51],
      [10.29, 'chaff', 0.57, 0.86],
      [11.32, 'gale', 0.52, 1.43],
      [11.93, 'heel', 0.66, 0.79],
      [12.16, 'corolla', 0.67, 0.83],
      [12.34, 'chaff', 0.44, 0.78],
      [13.72, 'floe', 0.32, 1.29],
    ],
    side: path([
      [0, 0],
      [1.64, 0.0],
      [1.94, 0.24],
      [2.39, -1.36, -7.23],
      [2.88, -4.99, -3.44],
      [2.99, -5.13],
      [3.08, -5.06, 3.71],
      [3.42, -0.62, 17.13],
      [3.88, 4.96, 3.8],
      [3.96, 5.08],
      [4.06, 5.04, -2.64],
      [4.53, 1.31, -12.37],
      [5.04, -4.36, -6.02],
      [5.24, -5.17],
      [5.34, -5.1, 2.96],
      [5.77, -0.17, 14.86],
      [6.27, 5.0, 3.04],
      [6.36, 5.09],
      [6.49, 4.91, -4.35],
      [7.17, -1.26],
      [7.84, 0],
      [15, 0],
    ]),
    front: path([
      [0, 0],
      [1.75, 0],
      [2.16, 0.39],
      [2.64, -0.91, -2.86],
      [2.99, -1.54],
      [3.44, 1.04],
      [3.96, -1.42],
      [4.56, 0.38],
      [5.24, -1.48],
      [5.78, 0.94],
      [6.36, -1.54],
      [7.14, -3.06],
      [7.95, -1.35],
      [9.6, -0.8],
      [11.4, 0],
      [15, 0],
    ]),
    height: path([
      [0, 0],
      [1.95, 0],
      [2.28, 0.81, 5.91],
      [2.63, 2.73],
      [2.99, 2.4],
      [3.49, 3.37],
      [3.96, 2.03],
      [4.46, 3.02],
      [5.24, 1.64],
      [5.84, 3.66],
      [6.36, 2.49],
      [7.19, 4.08],
      [7.96, 2.72, -0.31],
      [8.53, 2.94, 0.53],
      [9.44, 3.46],
      [10.06, 3.14],
      [10.56, 3.65, 1.62],
      [11.36, 4.69],
      [11.76, 3.83, -7.7],
      [11.99, 1.93],
      [12.56, 2.73],
      [13.48, 1.27, -2.12],
      [14.14, 0],
      [15, 0],
    ]),
  },
  solstice: {
    name: 'Winter Solstice',
    ultimate: true,
    hardOnly: true,
    cue: 'Cross the skate tracks',
    tells: [5.94, 7.31, 8.31, 9.31, 10.42, 11.97, 13.06, 14.14, 15.23, 16.2],
    beats: [7.24, 8.24, 9.24, 10.35, 11.9, 12.99, 14.07, 15.16, 16.13, 17.32],
    length: 21,
    finalHold: 1.03,
    power: [1670, 1810, 1990, 2110, 2220, 2290, 2790, 2950, 2450, 4480],
    forces: [0.45, 0.49, 0.54, 0.64, 0.7, 0.71, 0.57, 0.63, 0.8, 1],
    cast: 'floe',
    hit: ['heel', 'bevel', 'heel', 'bevel', 'gale', 'gale', 'floe', 'floe', 'bevel', 'supernova'],
    rates: [0.93, 1.23, 1.08, 0.81, 1.21, 1.38, 0.92, 0.83, 0.71, 0.92],
    sounds: [
      [0.82, 'corolla', 0.36, 1.43],
      [1.71, 'train', 0.37, 1.3],
      [2.51, 'edge', 0.42, 0.81, -0.3],
      [3.33, 'train', 0.49, 1.07, 0.36],
      [3.8, 'edge', 0.48, 1.29, 0.31],
      [4.3, 'ricochet', 0.55, 0.87, -0.46],
      [4.97, 'edge', 0.57, 0.87],
      [5.74, 'heel', 0.7, 0.86],
      [5.85, 'chaff', 0.35, 1.17],
      [6.19, 'moonpull', 0.31, 1.05],
      [6.86, 'train', 0.57, 0.74],
      [7.81, 'gallery', 0.55, 1.37],
      [8.55, 'train', 0.56, 0.92],
      [9.34, 'floe', 0.58, 0.75],
      [9.7, 'moonpull', 0.48, 0.95],
      [10.42, 'leviathan', 0.62, 1.09, 0.2],
      [11.3, 'gale', 0.48, 0.94, 0.42],
      [11.91, 'heel', 0.58, 0.7],
      [12.56, 'ricochet', 0.69, 0.65, -0.41],
      [13, 'heel', 0.56, 0.87],
      [13.38, 'gallery', 0.46, 1.52],
      [13.82, 'ricochet', 0.56, 0.96, 0.4],
      [14.12, 'chaff', 0.39, 1.3],
      [14.83, 'ricochet', 0.56, 0.88, -0.4],
      [15.16, 'heel', 0.52, 0.91],
      [15.54, 'train', 0.55, 0.69],
      [16.35, 'moonpull', 0.39, 2.15],
      [17.33, 'heel', 0.68, 0.74],
      [17.4, 'chaff', 0.56, 0.77],
      [17.86, 'gale', 0.37, 0.91],
      [18.53, 'corolla', 0.74, 0.74],
      [19.96, 'floe', 0.38, 1.12],
    ],
    side: path([
      [0, 0],
      [2, 0],
      [2.58, 0.26, 1.44],
      [3.37, 1.62],
      [4.26, -0.45, -3.42],
      [4.82, -1.53],
      [5.74, 0],
      [6.12, 0.12],
      [6.48, 0.52],
      [7.24, -1.84],
      [8.39, 1.37],
      [9.54, 0],
    ]),
    front: path([
      [0, 0],
      [2, 0],
      [3.51, -0.83],
      [4.61, 0.24, 1.45],
      [5.74, 1.12],
      [7.42, -1.18],
      [8.23, 0.3],
      [9.67, 0],
    ]),
    height: path([
      [0, 0],
      [3.8, 0],
      [4.18, 0.045],
      [4.75, 0],
      [5.74, 0],
      [6.26, 0],
      [6.43, 0.37, 4.73],
      [6.97, 2.41, 1.63],
      [7.48, 2.96],
      [7.97, 2.52, -1.52],
      [8.94, 1.63],
      [9.88, 2.09],
      [10.84, 2.81],
      [11.92, 2.34],
      [12.55, 2.93],
      [13.15, 2.59],
      [13.73, 3.72],
      [14.14, 3.11],
      [14.74, 3.64],
      [15.21, 2.97],
      [15.42, 3.01],
      [16.68, 3.82],
      [17.13, 3.52, -1.66],
      [17.43, 2.08],
      [18.21, 3.4],
      [19.3, 0.27],
      [19.64, 0],
    ]),
  },
}

const { cos, sin, hypot, atan2, PI } = Math
// Red tracks and the rhombus they leave behind are locked once, including
// at the rim. On a blue beat, the outside of the diamond is the hitbox.
export function polarMark(a, i, x, z, yaw, dir, moving, area) {
  const first = (n) => a.spots.find((p) => p.i === n)
  const bias = a.serial % 2 ? 1 : -1
  function refuge(src, w) {
    area(src.x, src.z, w, w * 1.16, false, src.yaw)
    a.spots.at(-1).refuge = true
  }
  function star(src, angle, w) {
    for (let j = 0; j < 3; j++) {
      area(src.x, src.z, w, 28, true, angle + (j * PI) / 3)
      a.spots.at(-1).petal = true
    }
  }
  if (a.id === 'palace') {
    if (i === 8) return star(first(7), dir + 0.12, 1.69)
    if (i % 2) return refuge(first(i - 1), 2.27 - 0.065 * i)
    const angle = moving ? dir : yaw + bias * (0.37 + i * 0.73)
    area(x, z, 2.19 + 0.045 * i, 28, true, angle)
    if (i) area(x, z, 1.47 + 0.046 * i, 28, true, angle + PI / 2 + bias * 0.18)
    return
  }
  if (i < 4) {
    const angle = moving ? dir : yaw + bias * [0.8, -0.48, 1.49, -0.94][i]
    area(x, z, 1.95, 19, true, angle)
    a.spots.at(-1).bend = (i % 2 ? -1 : 1) * bias * 0.064
    if (i > 0) {
      area(x, z, 1.57, 19, true, angle + PI / 2)
      a.spots.at(-1).bend = (i % 2 ? 1 : -1) * bias * 0.051
    }
  } else if (i === 4 || i === 5) {
    // The dragon brands two shelters. Keep B within running distance of
    // A, even if the player dashed across the entire first blast.
    let angle = yaw
    if (i === 5) {
      const m = first(4),
        dx = x - m.x,
        dz = z - m.z
      const d = hypot(dx, dz)
      angle = d > 0.01 ? atan2(dx, dz) : dir
      let X = m.x + sin(angle) * 3.92,
        Z = m.z + cos(angle) * 3.92
      if (hypot(X, Z) > 13.22) {
        angle = atan2(-m.x, -m.z) + 0.87 * bias
        X = m.x + sin(angle) * 3.92
        Z = m.z + cos(angle) * 3.92
      }
      x = X
      z = Z
    }
    area(x, z, 2.95, 3.41, false, angle)
    a.spots.at(-1).brand = i - 3
  } else if (i <= 7) refuge(first(i - 2), i === 6 ? 2.03 : 1.88)
  else if (i === 8) {
    const b = first(5)
    area(b.x, b.z, 3.16, 3.16, false, b.yaw)
  } else {
    const b = first(5)
    const angle = hypot(x - b.x, z - b.z) > 0.001 ? atan2(x - b.x, z - b.z) : dir
    star(b, angle, 2.17)
  }
}
