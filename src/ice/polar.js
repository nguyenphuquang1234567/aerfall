// The paths drive encounter travel, the offline cloth simulation and the ice
// drawn behind the dancer. Coordinates are in the cast's fixed horizontal frame.
import { path } from './ascent.js'

export const polarClips =
  'floe gallery ricochet bevel chaff edge heel train moonpull leviathan gale supernova corolla whiteout hammerfall cleaver whistle permafrost wallop'.split(
    ' ',
  )
// The pane axes, cast path and the off-line shoe / knuckle constraints share
// these four contacts. X and Z are in the fixed frame of the cast.
export const mirrorYaw = 0.71
export const mirrorX = 5.78
export const mirrorZ = -2.25
// Vertical distance from the flat boot sole to the fitted toe joint.
export const toeDepth = 0.063
// From the middle knuckle to the outside of the closed, skinned fist.
export const fistDepth = 0.01532
export const mirrorSteps = [
  { at: 3, side: -1, joint: 'RightHandMiddle1', height: 4.05, hold: 8 / 60 },
  { at: 3.96, side: 1, joint: 'LeftToeBase', height: 3.09, hold: 0.273 },
  { at: 5.24, side: -1, joint: 'RightToeBase', height: 2.89, hold: 0.277 },
  { at: 6.35, side: 1, joint: 'LeftHandMiddle1', height: 4.29, hold: 10 / 60 },
]
// Pivot on the ball of the supporting foot. Times are ground contacts,
// with the hip correction blended through the airborne part of each leap.
export const palaceSteps = [
  ['Left', 0, 1.93, 0],
  ['Right', 7.78, 8.29, 7.93],
  ['Left', 13.96, 14.35, 14.12],
]
export const solsticeSteps = [
  ['Left', 0, 2.51, 0],
  ['Right', 2.97, 3.6, 3.1],
  ['Right', 4.04, 5.13, 4.14],
  ['Left', 5.74, 6.2, 5.89],
  ['Left', 19.37, 20.34, 19.64],
]
export const hardIce = {
  palace: {
    name: 'Palace of Mirrors',
    hardOnly: true,
    cue: 'Leave red, return to blue',
    tells: [2.38, 3.42, 4.46, 5.56, 6.6, 7.64, 8.68, 9.72, 10.76],
    beats: [3.36, 4.4, 5.5, 6.54, 7.58, 8.62, 9.66, 10.7, 11.89],
    length: 15,
    finalHold: 0.6,
    power: [1300, 1860, 1400, 1900, 1500, 1970, 1590, 2170, 3020],
    forces: [0.81, 0.72, 0.94, 0.74, 0.83, 0.98, 0.73, 0.96, 1.16],
    cast: 'gallery',
    hit: [
      'cleaver',
      'hammerfall',
      'permafrost',
      'cleaver',
      'hammerfall',
      'cleaver',
      'bevel',
      'hammerfall',
      'supernova',
    ],
    rates: [0.87, 1.19, 1.14, 1.11, 0.92, 0.76, 0.83, 0.72, 0.88],
    sounds: [
      [0.42, 'moonpull', 0.27, 1.37],
      [1.09, 'gallery', 0.51, 0.91],
      [1.64, 'floe', 0.4, 1.28],
      [1.94, 'heel', 0.42, 1.43, -0.17],
      [2.11, 'train', 0.51, 0.83, -0.39],
      [2.86, 'edge', 0.47, 1.48, -0.25],
      [3, 'wallop', 1.04, 1.04, -0.32],
      [3.028, 'hammerfall', 0.42, 0.89, -0.38],
      [3.128, 'whistle', 0.48, 1.56, -0.29],
      [3.96, 'heel', 0.73, 0.79, 0.46],
      [3.98, 'bevel', 0.51, 1.24, 0.48],
      [4.225, 'ricochet', 0.54, 1.31, 0.26],
      [4.49, 'train', 0.45, 1.17, -0.39],
      [5.24, 'heel', 0.79, 0.67, -0.45],
      [5.252, 'cleaver', 0.54, 1.34, -0.57],
      [5.488, 'whistle', 0.61, 1.18, 0.31],
      [5.71, 'edge', 0.36, 1.38, -0.32],
      [6.13, 'train', 0.55, 1.29, 0.28],
      [6.35, 'wallop', 1.1, 0.86, 0.29],
      [6.365, 'permafrost', 0.56, 1.13, 0.39],
      [6.512, 'ricochet', 0.49, 0.93, 0.31],
      [7.16, 'whistle', 0.56, 1.47, -0.46],
      [7.53, 'chaff', 0.41, 1.24],
      [7.78, 'heel', 0.55, 1.41],
      [7.91, 'train', 0.39, 1.14, 0.43],
      [8.39, 'hammerfall', 0.59, 1.21, -0.49],
      [8.83, 'moonpull', 0.39, 1.21],
      [9.24, 'cleaver', 0.64, 1.24, 0.41],
      [9.47, 'train', 0.44, 1.44],
      [9.72, 'whistle', 0.69, 0.98],
      [10.105, 'bevel', 0.55, 1.38, -0.44],
      [10.34, 'chaff', 0.42, 0.86, 0.43],
      [11.24, 'gale', 0.53, 1.43],
      [11.59, 'whistle', 0.61, 0.93],
      [11.89, 'permafrost', 0.68, 0.84],
      [12.16, 'corolla', 0.67, 0.83],
      [12.34, 'chaff', 0.44, 0.78],
      [13.96, 'heel', 0.39, 1.33],
    ],
    side: path([
      [0, 0],
      [1.82, 0],
      [1.93, -0.13, -3.13],
      [3, -5.09, -2.94],
      [3.11, -5.22],
      [3.2, -5.02, 5.91],
      [3.505, -0.34, 14.75],
      [3.96, 5.02, 6.55],
      [4.075, 5.18],
      [4.232, 5.01, -5.73],
      [4.73, 0.1, -12.07],
      [5.24, -4.97, -6.76],
      [5.36, -5.17],
      [5.52, -4.94, 7.38],
      [5.935, 0.05, 14.02],
      [6.36, 5.07, 4.49],
      [6.47, 5.21],
      [6.6, 5, -3.94],
      [6.98, 1.26, -7.46],
      [7.54, -0.26],
      [7.78, 0],
      [15, 0],
    ]),
    front: path([
      [0, 0],
      [1.93, 0],
      [2.19, 0.12],
      [2.99, -1.54, -2.8],
      [3.11, -1.64],
      [3.2, -1.52, 3.9],
      [3.52, 0.56],
      [3.96, -1.37, -4.74],
      [4.07, -1.54],
      [4.23, -1.34, 4.27],
      [4.73, 0.49],
      [5.24, -1.38, -4.83],
      [5.36, -1.55],
      [5.52, -1.32, 4.59],
      [5.94, 0.46],
      [6.35, -1.54, -4.05],
      [6.5, -1.68],
      [6.6, -1.48, 3.8],
      [6.97, -2.61],
      [7.78, -0.52],
      [8.29, -0.52],
      [9.27, -0.91],
      [11.4, 0],
      [15, 0],
    ]),
    height: path([
      [0, 0],
      [1.93, 0],
      [2.14, 1.42, 5.73],
      [2.64, 2.98],
      [2.99, 2.41, -2.82],
      [3.2, 2.45, 3.37],
      [3.493, 3.44],
      [3.96, 1.88, -3.36],
      [4.12, 1.73],
      [4.233, 1.99, 4.69],
      [4.72, 3.28],
      [5.24, 1.64, -4.46],
      [5.38, 1.53],
      [5.52, 1.91, 5.33],
      [5.98, 3.66],
      [6.36, 2.49, -3.11],
      [6.6, 2.63, 3.54],
      [6.95, 3.73],
      [7.49, 1.72, -6.83],
      [7.71, 0.29, -5.93],
      [7.78, 0],
      [8.29, 0],
      [8.43, 0.63, 6.81],
      [8.91, 3.22, 2.55],
      [9.44, 3.56],
      [10.06, 3.08],
      [10.56, 3.65, 1.62],
      [11.36, 4.69],
      [11.76, 3.83, -7.7],
      [11.99, 1.93],
      [12.56, 2.73],
      [13.67, 0.92, -3.61],
      [13.96, 0],
      [15, 0],
    ]),
  },
  solstice: {
    name: 'Winter Solstice',
    ultimate: true,
    hardOnly: true,
    cue: 'Cross the skate tracks',
    tells: [5.94, 7.24, 8.1, 9.49, 10.42, 11.97, 13.06, 14.14, 15.23, 16.2],
    beats: [7.18, 8.04, 9.43, 10.32, 11.9, 12.99, 14.07, 15.16, 16.13, 17.32],
    length: 21,
    finalHold: 1.03,
    power: [1670, 1810, 1990, 2110, 2220, 2290, 2790, 2950, 2450, 4480],
    forces: [0.78, 0.85, 0.69, 0.98, 0.91, 0.94, 0.76, 0.86, 1.12, 1.18],
    cast: 'floe',
    hit: [
      'cleaver',
      'hammerfall',
      'cleaver',
      'hammerfall',
      'heel',
      'hammerfall',
      'cleaver',
      'hammerfall',
      'permafrost',
      'supernova',
    ],
    rates: [1.16, 1.09, 0.86, 0.74, 0.71, 1.19, 0.74, 0.9, 0.91, 0.77],
    sounds: [
      [0.82, 'corolla', 0.36, 1.43],
      [1.71, 'train', 0.37, 1.3],
      [2.38, 'train', 0.33, 1.27, -0.21],
      [2.97, 'edge', 0.31, 1.56, 0.31],
      [3.58, 'train', 0.52, 1.14, 0.38],
      [4.04, 'cleaver', 0.54, 1.21, -0.13],
      [4.76, 'edge', 0.41, 1.38, -0.36],
      [5.14, 'train', 0.44, 0.89, 0.25],
      [5.74, 'heel', 0.69, 0.91],
      [6.19, 'moonpull', 0.28, 1.11],
      [6.23, 'bevel', 0.53, 0.78],
      [6.93, 'whistle', 0.55, 1.44, 0.54],
      [7.66, 'train', 0.41, 1.26, -0.33],
      [7.87, 'edge', 0.46, 1.46, -0.37],
      [8.135, 'cleaver', 0.46, 1.38, 0.34],
      [8.27, 'chaff', 0.36, 1.46, 0.51],
      [9.1, 'whistle', 0.64, 0.86, 0.23],
      [9.505, 'edge', 0.53, 1.18, 0.52],
      [9.62, 'hammerfall', 0.58, 1.33, -0.49],
      [9.68, 'moonpull', 0.34, 0.97],
      [10.09, 'train', 0.68, 0.81, -0.38],
      [10.41, 'leviathan', 0.69, 0.89, -0.32],
      [11.31, 'train', 0.43, 1.4, -0.48],
      [11.79, 'whiteout', 0.86, 0.91, -0.31],
      [12.39, 'train', 0.33, 1.45, -0.54],
      [12.88, 'whiteout', 0.85, 1.19, -0.15],
      [13.39, 'gallery', 0.36, 1.45],
      [13.78, 'edge', 0.54, 1.21, 0.49],
      [14.21, 'bevel', 0.46, 1.38, -0.57],
      [14.78, 'whistle', 0.48, 0.84, -0.4],
      [15.31, 'chaff', 0.37, 1.21, 0.53],
      [15.64, 'train', 0.64, 0.91],
      [15.94, 'whistle', 0.38, 1.48],
      [16.38, 'chaff', 0.39, 0.87, 0.41],
      [16.59, 'moonpull', 0.33, 1.91],
      [17.33, 'heel', 0.71, 0.69],
      [17.4, 'floe', 0.29, 0.65],
      [17.86, 'chaff', 0.35, 0.77],
      [18.53, 'corolla', 0.74, 0.74],
      [19.96, 'floe', 0.38, 1.12],
    ],
    side: path([
      [0, 0],
      [2.45, 0],
      [2.65, 0.21, 2.66],
      [2.97, 1.04],
      [3.52, 1.04],
      [3.8, 0.15, -4.52],
      [4.04, -0.67],
      [5.11, -0.67],
      [5.43, -0.42, 1.4],
      [5.73, 0],
      [6.21, 0],
      [6.53, -0.81, -3.31],
      [7.1, -2.18],
      [7.49, -1.5, 3.64],
      [8.21, 1.14, 1.88],
      [8.68, 1.47],
      [9.63, 0],
    ]),
    front: path([
      [0, 0],
      [2.45, 0],
      [2.66, -0.17, -1.6],
      [2.97, -0.56],
      [3.53, -0.56],
      [3.82, -0.21, 1.55],
      [4.04, 0.12],
      [5.1, 0.12],
      [5.43, 0.59, 1.93],
      [5.73, 1.12],
      [6.21, 1.12],
      [6.86, -0.48, -2.63],
      [7.41, -1.15],
      [8.02, 0.26, 1.46],
      [8.4, 0.53],
      [9.67, 0],
    ]),
    height: path([
      [0, 0],
      [2.51, 0],
      [2.62, 0.19, 1.19],
      [2.74, 0.26],
      [2.91, 0.116, -1.66],
      [2.97, 0],
      [3.6, 0],
      [3.68, 0.185, 1.78],
      [3.82, 0.31],
      [3.97, 0.163, -2.01],
      [4.04, 0],
      [5.13, 0],
      [5.23, 0.328, 2.62],
      [5.427, 0.596],
      [5.64, 0.304, -2.56],
      [5.74, 0],
      [6.2, 0],
      [6.34, 0.64, 7.46],
      [6.63, 2.21, 3.67],
      [7.18, 3.29],
      [7.71, 2.78, -1.96],
      [8.23, 1.94],
      [8.79, 2.39],
      [9.56, 1.78],
      [10.7, 2.77],
      [11.63, 2.46, -0.23],
      [11.92, 2.14],
      [12.41, 2.86],
      [12.97, 2.47],
      [13.18, 2.56, 0.89],
      [13.91, 3.73],
      [14.14, 3.22],
      [14.96, 3.63],
      [15.23, 3.08],
      [15.96, 3.41],
      [16.18, 3.2],
      [16.86, 3.93],
      [17.22, 3.52, -2.77],
      [17.41, 2.62],
      [17.98, 3.66],
      [18.44, 2.93, -2.16],
      [19.06, 0.94, -3.89],
      [19.37, 0],
      [21, 0],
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
    if (i === 8) return star(first(7), dir + 0.12, 1.36)
    if (i % 2) return refuge(first(i - 1), 2.8 - 0.05 * i)
    const angle = moving ? dir : yaw + bias * (0.37 + i * 0.73)
    area(x, z, 1.68 + 0.03 * i, 28, true, angle)
    if (i) area(x, z, 1.16 + 0.032 * i, 28, true, angle + PI / 2 + bias * 0.18)
    return
  }
  if (i < 4) {
    const angle = moving ? dir : yaw + bias * [0.8, -0.48, 1.49, -0.94][i]
    area(x, z, 1.95, 19, true, angle)
    a.spots.at(-1).bend = (i % 2 ? -1 : 1) * bias * 0.064
    if (i > 0) {
      area(x, z, 1.57, 19, true, angle + PI / 2)
      a.spots.at(-1).bend = (i % 2 ? 1 : -1) * bias * 0.051
      a.spots.at(-1).crossing = true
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
