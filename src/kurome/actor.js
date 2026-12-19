import {
  biscuitGrip,
  edgeKeys,
  snack,
  phrases,
  steps,
  tremor,
  expression,
  expressionAt,
} from './sweetPose'
import * as T from 'three'
import { separateFringe } from './fringe'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, mesh, V, TAU } from '../mesh'
import { makeGrip } from '../rift/grip'
import { posePlayer, footwork, landing } from '../rift/motion'
import { clamp, smooth, turn } from '../combat'
const { sin, cos, PI, exp, max, abs, sqrt } = Math
// Crouch, torso twist, inclination, side bend, left and right arm directions,
// thumb rotation around the blade, inclination of the chin.
// Blade bearing and elevation in the travelling hip frame. Separating the
// edge from the shoulder curve lets the wrist lead and then brake the steel.
const homeEdge = [
  [0.07, -1.11, -0.39],
  [0.26, -0.5, -0.52],
  [0.69, -1.36, 0.06],
  [0.944, -1.27, 1.031],
  [1.16, -2.33, 0.629],
  [1.29, -1.28, 0.369],
  [1.39, -0.18, -0.041],
  [1.56, 0.93, -0.38],
  [1.78, 1.12, -0.42],
  [2.044, -0.31, -0.17],
  [2.389, -1.51, 1.204],
  [2.78, -2.42, -0.104],
  [3.087, -2.74, 0.08],
  [3.28, -1.713, -0.328],
  [3.52, -1.48, -0.411],
  [3.94, -1.2, -0.37],
  [4.281, -0.771, -0.36],
  [4.588, -1.049, -0.337],
]
const phantomEdge = [
  [0.14, -1.35, -0.51],
  [0.418, -2.4, -0.25],
  [0.65, -2.14, 0.01],
  [0.76, -0.731, 0.028],
  [0.867, 1.55, 0.14],
  [1.062, 1.82, 0.46],
  [1.16, 0.872, 0.17],
  [1.264, -1.84, -0.29],
  [1.387, -1.22, 0.91],
  [1.48, -0.72, 1.14],
  [1.56, -0.636, -0.31],
  [1.663, 1.17, -0.39],
  [1.799, -1.39, -0.51],
  [1.88, -1.49, -0.38],
  [1.98, -0.479, 0.183],
  [2.102, 0.84, 1.22],
  [2.39, -1.44, -0.29],
  [2.665, -2.26, -0.21],
  [2.78, -0.841, 0.12],
  [2.875, 1.42, 0.11],
  [3.04, 1.541, -0.47],
  [3.202, 1.209, -0.672],
  [3.43, -1.21, -0.4],
]
const royalEdge = [
  [0.04, -1.24, -0.43],
  [0.67, 0.86, 0.22],
  [1.01, 1.46, 0.185],
  [1.51, 1.59, -0.082],
  [1.98, 1.28, 0.2],
  [2.34, 1.44, -0.35],
  [2.78, 0.91, -0.58],
  [12.26, -1.32, -0.41],
  [12.82, -1.51, 0.31],
  [13.38, -1.63, 1.29],
  [14.19, -1.91, 1.09],
  [14.29, -1.2, 1.17],
  [14.38, 0.29, -0.29],
  [14.55, 1.44, -0.56],
  [14.98, 1.83, -0.34],
  [15.72, -0.82, 0.18],
]
function edge(t, out, edgeKeys = phantomEdge) {
  let k = 1
  while (k < edgeKeys.length - 1 && edgeKeys[k][0] < t) k++
  const a = edgeKeys[k - 1],
    b = edgeKeys[k],
    u = clamp((t - a[0]) / (b[0] - a[0]))
  const w = u + 0.32 * u * (1 - u) * (2 * u - 1)
  const yaw = a[1] + (b[1] - a[1]) * w,
    pitch = a[2] + (b[2] - a[2]) * w
  return out.set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
}
const loose = [0.35, -1, -0.12, 0.2, -0.86, 0.42],
  pluck = [0.59, -0.34, 0.55, -0.22, 0.81, 0.56],
  command = [0.69, 0.02, 0.71, 0.22, 0.26, 1],
  pull = [0.72, -0.3, -0.4, -0.67, 0.33, 0.77],
  trail = [0.96, 0.17, -0.81, 0.48, -0.22, -0.79]
const P = (dip, twist, bend, bank, l, r, roll, chin = 0) => [
  dip,
  twist,
  bend,
  bank,
  ...l,
  ...r,
  roll,
  chin,
]
const low = [0.48, -1, -0.36, 0.32, -0.74, 0.62],
  hilt = [0.72, -0.75, 0.23, -0.75, 0.07, 0.82],
  arm = [0.89, -0.12, -0.35, 0.94, 0.23, 0.4],
  high = [0.59, 0.69, 0.18, 0.24, 0.96, -0.13],
  reach = [0.38, -0.27, 0.9, -0.56, 0.12, 1]
const idle = P(0.048, -0.19, 0.066, 0.018, loose, low, -0.24),
  ready = P(0.058, 0.13, 0.015, -0.01, pull, low, -0.08, -0.07),
  load = P(0.227, -0.93, 0.48, 0.13, command, arm, 0.02, 0.08),
  strike = P(0.175, 0.71, 0.35, -0.18, trail, reach, 1.18, -0.13),
  end = P(0.192, 1, 0.47, -0.07, trail, hilt, 0.33),
  returning = P(0.112, -0.87, 0.26, 0.09, pull, arm, 0.75),
  lift = P(0.048, -0.36, -0.14, -0.09, pluck, high, 1.43, -0.31),
  direct = P(0.115, 0.32, 0.27, 0.09, command, hilt, 1.34, 0.09),
  tug = P(0.067, -0.46, -0.045, -0.1, pull, low, -0.44, -0.18),
  bow = P(0.241, 0.05, 0.76, -0.16, loose, low, -0.34, 0.41),
  call = P(0.068, 0.27, -0.12, 0.04, command, arm, 0.66, -0.19),
  shy = P(0.041, -0.27, 0.05, 0.08, pluck, low, -0.31, 0.21),
  fold = P(0.325, -0.13, 0.65, 0.09, pull, low, -0.35, 0.68)
const slash = (t) => [
  [t - 0.52, load],
  [t - 0.22, load],
  [t, strike],
  [t + 0.18, end],
]
const prayer = P(0.078, -0.21, -0.16, 0.06, pull, high, 1.08, -0.44)
const cradle = P(0.118, 0.22, 0.15, -0.14, pluck, hilt, -0.12, 0.27)
const tracks = {
  retainers: [
    [0, idle],
    [0.14, P(0.072, -0.42, 0.092, 0.05, pluck, hilt, -0.91, 0.18)],
    [0.29, P(0.027, -0.34, -0.106, 0.11, pull, high, -1.46, 0.23)],
    [0.355, P(0.05, -0.27, -0.019, 0.09, pull, high, -1.48, 0.31)],
    [0.47, P(0.216, 0.16, 0.42, -0.06, trail, hilt, -1.61, 0.41)],
    [0.57, P(0.22, 0.19, 0.46, -0.072, trail, hilt, -1.63, 0.36)],
    [0.9, P(0.117, 0.16, 0.157, -0.018, loose, hilt, -1.54, 0.085)],
    [1.24, P(0.104, 0.13, 0.086, -0.016, loose, hilt, -1.53, -0.085)],
    [2.64, P(0.098, 0.094, 0.056, -0.024, loose, hilt, -1.53, -0.061)],
    [3.39, P(0.104, 0.14, 0.09, -0.016, loose, hilt, -1.53, -0.039)],
    [3.83, P(0.15, 0.3, 0.23, 0.028, pluck, hilt, -1.52, 0.24)],
    [3.965, P(0.23, 0.39, 0.43, 0.044, pluck, hilt, -1.59, 0.26)],
    [4.1, P(0.115, -0.49, 0.074, 0.12, command, high, -0.33, -0.136)],
    [4.166, P(0.195, -1.026, 0.39, 0.19, command, [0.69, 0.29, -0.52, 0.4, 0.91, -0.06], 0.55, -0.15)],
    [4.253, P(0.26, -0.75, 0.64, 0.21, command, [0.9, 0.2, -0.19, 0.87, 0.56, 0.32], 1.26, -0.087)],
    [4.337, P(0.202, 0.29, 0.44, -0.125, trail, reach, 0.31, -0.1)],
    [4.434, P(0.285, 1.17, 0.59, -0.27, trail, [-0.21, -0.76, 0.48, -0.7, -0.38, 0.47], -0.39, 0.06)],
    [4.59, P(0.208, 1.31, 0.49, -0.14, trail, low, -0.68, 0.12)],
    [4.93, P(0.103, 1.07, 0.159, -0.06, loose, low, -0.41, -0.09)],
    [5.19, returning],
    [5.48, idle],
  ],
  sisters: [
    [0, idle],
    [0.51, shy],
    [1.45, P(0.034, 0.18, -0.13, -0.09, reach, low, -0.38, -0.39)],
    [2.18, prayer],
    [3.11, cradle],
    [3.75, call],
    [4.61, ready],
    ...slash(5.7),
    [6.41, cradle],
    [7.15, lift],
    [7.42, tug],
    [7.83, shy],
    [8.44, returning],
    ...slash(9.5),
    [10.32, cradle],
    ...[13.7, 19.45, 25.05].flatMap((t, i) => [
      [t - 2.61, i === 0 ? prayer : call],
      [t - 1.63, P(0.068, -0.51, -0.18, 0.13, high, trail, -0.73, -0.26)],
      [t - 1.01, direct],
      [t - 0.33, P(0.148, 0.37, 0.04, -0.06, reach, hilt, 0.7, -0.05)],
      [t, tug],
      [t + 0.31, P(0.18, -0.41, 0.34, 0.08, pull, arm, 0.57, 0.12)],
      ...(i === 0
        ? [...slash(15.5), [16.34, fold]]
        : i === 1
          ? [
              [20.21, bow],
              [20.88, lift],
              [21.18, P(0.28, -0.93, 0.48, 0.16, trail, reach, -1.03)],
              [21.47, returning],
              [22, shy],
            ]
          : []),
    ]),
    [25.87, shy],
    [26.65, cradle],
    [27.86, prayer],
    [28.39, lift],
    [28.6, direct],
    [29.09, bow],
    [30.05, P(0.09, 0.27, -0.13, 0.04, arm, trail, -0.23, -0.33)],
    [31.47, P(0.05, -0.13, -0.17, 0, high, high, -0.16, -0.54)],
    [31.92, prayer],
    [32.1, P(0.23, 0.29, 0.3, 0.05, pull, hilt, 0.82, 0.14)],
    [32.5, fold],
    // Let go of the hilt. The hands reach first, then close behind her back.
    [33.14, P(0.116, -0.22, 0.15, -0.04, pluck, low, -0.13, -0.27)],
    [
      33.79,
      P(
        0.048,
        0.06,
        -0.045,
        0.054,
        [0.57, -0.22, 0.83, -0.2, 0.52, 1],
        [0.73, -0.52, 0.52, 0.17, -0.18, 1],
        0.12,
        -0.25,
      ),
    ],
    [
      34.24,
      P(
        0.03,
        0.05,
        0.105,
        0.067,
        [0.44, -0.12, 1, -0.23, 0.17, 0.97],
        [0.63, -0.42, 1, -0.22, 0.35, 0.95],
        0.18,
        -0.144,
      ),
    ],
    [
      34.63,
      P(
        0.049,
        0.03,
        0.19,
        0.103,
        [0.99, -0.22, 0.55, 0.37, 0.38, 1],
        [-0.18, -0.39, 1, -0.6, 0.41, 1],
        0.18,
        0.03,
      ),
    ],
    [
      35.38,
      P(
        0.072,
        0.022,
        0.225,
        0.129,
        [0.98, -0.22, 0.56, 0.35, 0.4, 1],
        [-0.25, -0.36, 1, -0.6, 0.41, 1],
        0.21,
        0.13,
      ),
    ],
    [
      35.87,
      P(
        0.125,
        0.06,
        0.34,
        0.095,
        [0.35, -0.25, 0.91, -1, 0.56, 0.32],
        [0.24, -0.43, 0.9, -1, 0.52, 0.4],
        0.14,
        0.27,
      ),
    ],
    [36.33, bow],
    [36.8, idle],
  ],
  intro: [
    [0, ready],
    [1.34, shy],
    [2.55, tug],
    [3.18, call],
    [4.66, shy],
    [5.58, lift],
    [6.35, tug],
    ...slash(6.95),
    [8.4, idle],
  ],
  jump: [
    [0, idle],
    [0.14, bow],
    [0.41, call],
    [0.65, load],
    [0.72, bow],
    [0.82, idle],
  ],
  heir: phrases(P, idle),
  // Offer the empty hand, send the beast out with the point, draw the
  // blade behind the shoulder to jump, then absorb the skull's weight.
  tailor: [
    [0, idle],
    [0.19, P(0.14, -0.41, 0.32, 0.07, [0.33, -0.73, 0.62, 0.24, -0.33, 0.94], hilt, -0.42, 0.32)],
    [0.57, P(0.065, 0.29, -0.04, -0.12, [0.79, -0.41, 0.19, 0.68, 0.54, 0.37], arm, 0.32, -0.16)],
    [0.91, P(0.068, 0.44, -0.143, -0.083, [0.81, 0.05, 0.34, 0.61, 0.73, 0.48], high, 1.03, -0.29)],
    [1.092, P(0.153, -0.61, 0.09, 0.13, command, [0.92, 0.11, -0.45, 0.69, 0.74, -0.15], 1.22, -0.17)],
    [1.19, P(0.19, -0.81, 0.28, 0.175, command, arm, 0.97, -0.12)],
    [1.36, P(0.164, 0.027, 0.34, -0.063, trail, reach, 0.46, -0.024)],
    [1.56, P(0.251, 0.94, 0.59, -0.16, trail, [-0.06, -0.79, 0.61, -0.61, -0.48, 0.57], -0.53, 0.093)],
    [1.73, P(0.234, 1.07, 0.51, -0.171, trail, low, -0.68, 0.061)],
    [2.044, P(0.146, 0.402, 0.319, -0.027, pluck, hilt, -0.17, 0.21)],
    [2.39, P(0.083, -0.487, -0.12, 0.083, command, high, 0.96, 0.022)],
    [2.59, P(0.156, -0.711, 0.137, 0.11, command, arm, 0.34, -0.093)],
    [2.781, P(0.278, -0.77, 0.62, 0.193, [0.53, -0.28, 0.76, 0.23, -0.16, 1], trail, -0.48, -0.187)],
    [
      2.963,
      P(0.074, 0.067, 0.187, -0.07, command, [0.65, -0.43, -0.64, 0.59, -0.14, -0.75], -0.84, -0.172),
    ],
    [3.155, P(0.117, 0.41, 0.266, -0.136, [0.87, 0.07, 0.236, 0.47, 0.35, 0.87], arm, -0.46, -0.12)],
    [
      3.318,
      P(0.279, -0.37, 0.676, 0.165, [0.78, -0.482, 0.414, 0.63, -0.26, 0.756], trail, -0.75, 0.157),
    ],
    [3.489, P(0.291, -0.284, 0.566, 0.185, [0.69, -0.367, 0.671, 0.56, 0.024, 0.847], low, -0.59, 0.069)],
    [3.701, P(0.195, 0.096, 0.29, 0.13, [0.53, -0.673, 0.41, -0.23, 0.33, 0.91], low, -0.461, 0.337)],
    [3.973, P(0.154, 0.171, 0.337, 0.091, [0.44, -0.711, 0.42, -0.57, 0.46, 0.68], low, -0.33, 0.438)],
    [4.21, P(0.137, 0.109, 0.307, 0.054, [0.52, -0.78, 0.33, 0.081, -0.21, 0.92], hilt, -0.22, 0.37)],
    [4.46, P(0.064, -0.101, 0.14, 0.033, loose, low, -0.24, 0.117)],
    [4.66, idle],
  ],
  trace: [
    [0, idle],
    [0.46, P(0.041, 0.42, 0.05, 0.13, pluck, low, 0.28, 0.11)],
    [1.03, P(0.08, -0.11, 0.03, -0.1, command, low, -0.26, -0.16)],
    [1.62, P(0.072, -0.37, -0.03, -0.14, pull, arm, 0.16, 0.19)],
    [2.29, P(0.072, 0.26, -0.15, 0.12, pluck, high, 1.03, -0.17)],
    [2.52, P(0.29, -0.54, 0.58, -0.09, trail, reach, 0.22, 0.34)],
    [2.74, P(0.31, -0.69, 0.71, -0.08, trail, low, 0.12, 0.19)],
    [3.5, P(0.18, -0.41, 0.44, 0.07, loose, hilt, 0.16, 0.4)],
    [3.92, P(0.025, 0.69, -0.18, 0.18, command, high, 1.46, -0.28)],
    [4.19, P(0.05, 0.81, -0.21, 0.12, pluck, high, 1.62, 0.01)],
    [4.76, idle],
  ],
  phantom: [
    [0, idle],
    [0.158, P(0.137, -0.49, 0.26, 0.09, pull, [0.38, -0.84, -0.45, 0.57, -0.32, 0.81], -0.2, -0.05)],
    [0.361, P(0.267, -0.89, 0.56, 0.142, reach, [0.62, -0.55, -0.41, 0.78, -0.32, 0.39], 0.12, -0.14)],
    [0.433, P(0.252, -0.97, 0.67, 0.19, reach, arm, 0.18, -0.18)],
    // Right to left draw, off-hand counterweights the blade.
    [0.53, P(0.19, -0.82, 0.32, 0.07, command, arm, 0.06, -0.11)],
    [0.67, P(0.231, -1.09, 0.42, 0.161, reach, [0.59, 0.02, -0.79, 0.97, 0.07, 0.21], 0, -0.12)],
    [0.76, P(0.174, 0.16, 0.318, -0.06, trail, [0.01, -0.24, 0.98, -0.65, 0.04, 0.77], -0.1, -0.08)],
    [0.852, P(0.143, 1.17, 0.26, -0.14, low, [-0.36, -0.26, 0.96, -0.53, 0.16, 0.85], -0.24, -0.03)],
    // Reverse the wrist above the other shoulder.
    [0.964, P(0.092, 0.94, 0.19, -0.21, loose, [-0.46, 0.12, 0.94, -0.58, 0.42, 0.64], -0.33, -0.06)],
    [1.077, P(0.17, 1.08, 0.29, -0.14, trail, [-0.42, 0.05, 0.91, -0.68, 0.37, 0.61], -0.22, -0.08)],
    [1.16, P(0.207, -0.17, 0.44, 0.12, arm, [0.36, -0.17, 0.88, 0.69, -0.19, 0.64], 0.12, -0.14)],
    [1.267, P(0.251, -0.99, 0.48, 0.18, reach, [0.91, -0.38, -0.18, 0.83, -0.48, 0.21], 0.17, -0.1)],
    // Pirouette into a descending cut.
    [1.366, P(0.114, -0.89, 0.029, 0.17, arm, [0.8, 0.37, -0.34, 0.55, 0.86, 0.23], 0.44, -0.1)],
    [1.468, P(0.069, -0.54, -0.12, -0.11, pull, [0.6, 0.55, 0.04, 0.27, 0.95, 0.32], 0.78, 0.085)],
    [1.56, P(0.202, 0.22, 0.42, -0.2, trail, [0.27, -0.12, 0.96, -0.51, -0.36, 0.77], -0.48, -0.14)],
    [1.659, P(0.282, 0.872, 0.721, -0.27, trail, [-0.25, -0.46, 0.92, -0.52, -0.35, 0.76], -0.58, -0.23)],
    // Low skimming step. Uncoil from the back foot.
    [1.766, P(0.244, -0.35, 0.51, 0.26, pull, low, -0.47, -0.19)],
    [1.87, P(0.319, -0.86, 0.677, 0.33, command, [0.62, -0.75, -0.22, 0.83, -0.38, 0.14], -0.58, -0.17)],
    [1.98, P(0.165, 0.15, 0.228, 0.04, trail, [0.23, -0.21, 0.95, -0.59, 0.37, 0.68], 0.08, -0.13)],
    [2.071, P(0.051, 0.71, -0.188, -0.137, low, [0.3, 0.634, 0.7, -0.39, 0.79, 0.4], 0.61, -0.1)],
    [2.15, P(0.07, 0.83, -0.123, -0.16, loose, high, 0.72, -0.11)],
    // Long loaded hold, the wrist stays behind the hips until release.
    [2.392, P(0.164, -0.49, 0.31, 0.083, pluck, arm, 0.04, -0.12)],
    [2.568, P(0.291, -0.96, 0.64, 0.214, reach, [0.64, -0.42, -0.71, 0.71, -0.33, -0.48], -0.12, -0.16)],
    [2.68, P(0.321, -1.12, 0.749, 0.28, command, [0.87, -0.16, -0.53, 0.92, -0.23, -0.32], -0.17, -0.2)],
    [
      2.78,
      P(0.176, 0.024, 0.491, -0.093, trail, [0.197, -0.28, 0.94, -0.62, -0.04, 0.735], -0.02, -0.16),
    ],
    [2.87, P(0.238, 1.045, 0.61, -0.18, trail, [-0.34, -0.43, 0.88, -0.43, -0.27, 0.94], -0.15, -0.14)],
    [3.044, P(0.226, 0.899, 0.494, -0.047, low, [-0.16, -0.69, 0.74, -0.73, -0.43, 0.43], -0.34, -0.19)],
    [3.197, P(0.131, 0.59, 0.26, 0.07, loose, hilt, -0.25, -0.18)],
    [3.38, P(0.069, 0.12, 0.12, 0.073, pull, low, -0.22, -0.086)],
    [3.5, idle],
  ],
  ball: [
    [0, idle],
    [0.62, shy],
    [1.34, P(0.18, 0.15, 0.57, 0.04, pull, low, -0.15, 0.31)],
    [2.28, P(0.014, -0.22, -0.09, 0.06, command, arm, 0.55, -0.19)],
    [3.94, P(0.066, 0.36, 0.1, -0.17, pluck, hilt, 0.97, 0.12)],
    ...[5.47, 7.72, 9.77, 11.79, 13.94, 16.09].flatMap((t, i) => {
      const s = i % 2 ? 1 : -1
      return [
        [t - 0.66, P(0.07, -0.53 * s, -0.08, 0.16 * s, i % 2 ? pull : trail, high, 1.2, -0.12)],
        [t - 0.15, P(0.135, -0.69 * s, 0.08, 0.07 * s, pluck, arm, 0.86, 0.05)],
        [t, P(0.168, 0.57 * s, 0.28, -0.12 * s, command, i % 2 ? reach : hilt, 0.32, 0.18)],
        [t + 0.28, P(0.087, 0.82 * s, 0.05, -0.21 * s, trail, low, -0.13, -0.07)],
      ]
    }),
    [17.31, P(0.06, 0.22, -0.19, 0.11, command, high, 0.82, -0.38)],
    [18.75, P(0.021, -0.28, -0.08, -0.02, pluck, high, 1.48, -0.26)],
    [19.15, P(0.093, -0.52, 0.05, -0.06, pull, high, 1.52, -0.14)],
    [19.32, P(0.33, 0.24, 0.74, 0.16, loose, reach, -0.14, 0.36)],
    [19.72, fold],
    [20.88, shy],
    [21.8, idle],
  ],
  kingdom: [
    [0, idle],
    [0.38, shy],
    [0.9, P(0.058, -0.12, 0.012, 0.018, loose, [0.51, -0.84, 0.3, -0.29, 0.71, 0.65], 0.24, 0.11)],
    [1.56, P(0.023, 0.11, -0.045, -0.035, pluck, [0.38, -0.72, 0.48, -0.16, 0.51, 0.77], 0.38, 0.058)],
    [1.96, P(0.045, 0.27, 0.018, -0.04, pull, [0.56, -0.39, 0.67, -0.32, 0.64, 0.72], 0.61, -0.067)],
    [2.31, P(0.127, 0.58, 0.14, -0.12, trail, reach, 0.8, 0.012)],
    [2.88, ready],
    [3.32, tug],
    [3.62, direct],
    [3.94, call],
    [4.39, lift],
    [4.69, shy],
    [5.16, ready],
    [5.8, call],
    [6.23, direct],
    [6.51, shy],
    [6.94, lift],
    [7.88, P(0.02, -0.26, -0.112, 0.04, loose, high, 0.96, -0.18)],
    [8.81, call],
    [9.42, tug],
    [9.84, direct],
    [10.22, shy],
    [10.84, call],
    [11.37, P(0.126, -0.21, 0.23, 0.115, pull, reach, 0.54, 0.08)],
    [11.72, ready],
    [12.12, P(0.073, 0.14, 0.07, 0.025, pluck, low, -0.08, 0.13)],
    [12.69, P(0.04, -0.21, 0.01, -0.017, loose, hilt, -0.14, 0.03)],
    [13.32, lift],
    [13.99, P(0.068, -0.76, -0.08, 0.08, command, high, 1.08, -0.19)],
    [14.24, P(0.18, -0.92, 0.085, 0.11, command, [0.81, 0.38, -0.4, 0.24, 0.95, 0.31], 1.12, -0.117)],
    [14.38, P(0.26, 0.24, 0.53, -0.12, trail, reach, 0.06, 0.14)],
    [14.52, P(0.294, 1.16, 0.596, -0.23, trail, [-0.25, -0.72, 0.51, -0.76, -0.36, 0.54], -0.44, 0.04)],
    [14.92, P(0.214, 1.23, 0.42, -0.16, trail, hilt, -0.3, 0.082)],
    [15.56, P(0.058, 0.44, 0.113, 0.09, pull, arm, 0.18, 0.048)],
    [16.14, shy],
    [16.62, idle],
  ],
  broken: [
    [0, bow],
    [0.45, fold],
    [2.25, bow],
    [2.75, idle],
  ],
  defeat: [
    [0, idle],
    [0.34, tug],
    [0.69, bow],
    [0.91, fold],
    [1.19, bow],
    [1.94, fold],
  ],
}
function sword(parent, sheath = false) {
  const parts = [],
    C = (x) => new T.Color(x)
  const loft = (n, m, fn) => parts.push(surface(n, m, fn))
  function band(y, r, h, c, n = 0) {
    loft(8, 48, (u, v) => {
      const a = v * TAU,
        w = r * (0.84 + 0.16 * sin(u * PI)) * (1 + n * cos(a * 8))
      return [w * cos(a), y + u * h, w * sin(a), C(c)]
    })
  }
  if (sheath) {
    loft(42, 16, (u, v) => [
      0.033 * cos(TAU * v) + 0.057 * u * u,
      -0.91 * u,
      0.024 * sin(TAU * v),
      C(u < 0.12 || abs(u - 0.86) < 0.042 ? 0xaf2438 : 0x211928),
    ])
    band(-0.04, 0.043, 0.05, 0xd69a62)
    loft(1, 24, (u, v) => [0.035 * u * cos(TAU * v), 0.01, 0.035 * u * sin(TAU * v), C(0x231928)])
  } else {
    loft(64, 8, (u, v, i, j) => {
      const w = (0.032 - 0.013 * u) * (1 - smooth(0.947, 1, u))
      return [
        cos(TAU * v) * w + 0.068 * u * u,
        0.047 + u * 0.98,
        w * 0.34 * sin(TAU * v),
        C(j === 0 || j === 8 ? 0xfff6db : j === 1 || j === 7 ? 0xff4856 : j === 4 ? 0x191527 : 0x6e263b),
      ]
    })
    band(-0.263, 0.021, 0.299, 0x251b29)
    for (let j = 0; j < 11; j++)
      for (const s of [-1, 1])
        loft(2, 20, (u, v) => [
          0.0215 * cos(v * TAU),
          -0.254 + j * 0.025 + u * 0.009 + s * 0.014 * cos(v * TAU),
          0.0215 * sin(v * TAU),
          C(0x9e1d34),
        ])
    band(0.033, 0.084, 0.018, 0xb58259, 0.16)
    band(0.05, 0.036, 0.045, 0xf8b465)
    band(-0.279, 0.029, 0.031, 0xc09b78)
    loft(1, 24, (u, v) => [0.024 * u * cos(TAU * v), -0.279, 0.024 * u * sin(TAU * v), C(0xd49059)])
  }
  const obj = mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.22,
      roughness: 0.31,
      side: T.DoubleSide,
    }),
    parent,
  )
  obj.name = sheath ? 'Saya' : 'Yatsufusa'
  return obj
}
export function puppeteer(scene, model) {
  const root = new T.Group()
  root.name = 'Kurome'
  scene.add(root)
  root.add(model)
  model.scale.multiplyScalar(1.82)
  model.position.z = -0.08
  const Q = T.Quaternion,
    b = {},
    v = new V(),
    d = new V(),
    dir = new V(),
    q = new Q(),
    r = new Q(),
    body = new Q(),
    e = new T.Euler(),
    up = new V(0, 1, 0),
    tip = new V(),
    focus = new V(),
    hand = new V(),
    mat = []
  root.updateMatrixWorld(true)
  const thigh = [new V(), new V()],
    patella = [new V(), new V()]
  const sweet = { value: new T.Vector4() }
  const pinch = { value: 0 }
  let skin
  model.traverse((o) => {
    if (o.isMesh) {
      skin = o
      o.frustumCulled = false
      o.castShadow = true
      const map = o.material.map
      map.anisotropy = 8
      const m = (o.material = new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
      mat.push(m)
      // The separation between hair and face is baked per UV chart in work/kurome-portrait.mjs.
      const motion = { value: new T.Vector2() }
      m.userData.motion = motion
      m.userData.candle = { value: 0 }
      m.onBeforeCompile = (s) => {
        s.uniforms.sweet = sweet
        s.uniforms.pinch = pinch
        s.uniforms.sway = motion
        s.uniforms.candle = m.userData.candle
        s.uniforms.thigh = { value: thigh }
        s.uniforms.patella = { value: patella }
        s.vertexShader =
          'uniform float pinch; attribute vec3 pinchOffset; uniform vec4 sweet; uniform vec3 thigh[2], patella[2]; uniform vec2 sway; attribute float _panel; varying float panel; varying vec3 restPoint;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        restPoint=position; panel=_panel;
        float ends=smoothstep(.803,.831,position.y)*(1.-smoothstep(.835,.936,position.y));
        ends*=max(smoothstep(.061,.079,abs(position.x)),1.-smoothstep(-.006,.015,position.z));
        transformed.xz+=sway*ends;
        if(_panel==1.) transformed.xz+=sweet.x*sway*(1.-smoothstep(.47,.59,position.y))*.61;
        transformed+=pinch*pinchOffset;
        `,
          )
        // Push the outside of each pleat clear of the animated thigh.
        // Work in skinned object space so this remains stable through turns.
        s.vertexShader = s.vertexShader.replace(
          '#include <skinning_vertex>',
          `
        #include <skinning_vertex>
        if(_panel==1. && position.y<.56){
          for(int i=0;i<2;++i){
            vec3 axis=patella[i]-thigh[i];
            float k=clamp(dot(transformed-thigh[i],axis)/max(dot(axis,axis),.0001),0.,1.);
            vec3 sep=transformed-mix(thigh[i],patella[i],k);
            float push=max(0.,mix(.045,.058,smoothstep(.06,.4,k))-length(sep));
            transformed+=normalize(sep+vec3(.022*position.x,.012,.025*(position.z-.044)))*push;
          }
        }
        `,
        )
        s.fragmentShader =
          'uniform vec4 sweet; uniform float candle; varying float panel; varying vec3 restPoint;\n' +
          s.fragmentShader.replace(
            '#include <map_fragment>',
            `
        #include <map_fragment>
        ${expression}
        // The input sword lay against the pleats. Remove the red reflection
        // and skin spill only on the cloth island beneath the belt.
        if(panel>.5 && panel<1.5 && restPoint.y<.578){
          vec3 c=diffuseColor.rgb;
          float spill=max(smoothstep(.018,.06,c.r-c.g),smoothstep(.092,.18,c.g));
          diffuseColor.rgb=mix(c,vec3(.052,.037,.047),spill);
        }
        if(panel>1.5 && restPoint.y<.378 && restPoint.y>.165){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.057,.042,.053),smoothstep(.09,.18,diffuseColor.g));
        }
        `,
          )
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float rim=pow(max(.0001,1.-abs(dot(normal,normalize(vViewPosition+vec3(1.e-6))))),3.);
 outgoingLight=diffuseColor.rgb*.84+outgoingLight*.27+vec3(.35,.095,.068)*rim+emissive;
 outgoingLight*=1.-candle*vec3(.13,.235,.226);
 outgoingLight+=sweet.w*vec3(.82,.004,.026)*rim;
 outgoingLight+=candle*vec3(.67,.21,.068)*rim;
 #include <opaque_fragment>`,
        )
      }
    }
    if (o.isBone) {
      b[o.name] = o
      o.start = o.getWorldPosition(new V())
      o.bind = o.getWorldQuaternion(new Q())
    }
  })
  biscuitGrip(skin.geometry)
  separateFringe(skin)
  const legs = [1, -1].map((s) => {
    const bone = (n) => b[(s === 1 ? 'Left' : 'Right') + n],
      leg = bone('UpLeg'),
      shin = bone('Leg'),
      ankle = bone('Foot'),
      arm = bone('Arm'),
      fore = bone('ForeArm'),
      wrist = bone('Hand')
    for (const [a, c] of [
      [leg, shin],
      [shin, ankle],
      [arm, fore],
      [fore, wrist],
      [wrist, bone('Hand_End')],
    ]) {
      a.axis = c.start.clone().sub(a.start)
      a.len = a.axis.length()
      a.axis.normalize()
    }
    return { leg, shin, ankle, arm, fore, wrist, s }
  })
  function set(o, rot) {
    o.quaternion.copy(o.parent.getWorldQuaternion(q).invert().multiply(rot).multiply(o.bind))
    o.updateWorldMatrix(false, false)
  }
  function angle(o, x, y, z) {
    set(o, r.setFromEuler(e.set(x, y, z, 'YXZ')))
  }
  function aim(o, x) {
    set(o, r.setFromUnitVectors(o.axis, x.normalize()))
  }
  const grip = makeGrip(root, -1),
    blade = sword(root),
    scabbard = sword(root, true)
  grip.palm.material.color.setHex(0xb98690)
  // Pin the knuckles, not just the blade. Two-link arm solve lets the
  // shoulders settle and breathe without the guard skating across the floor.
  const socket = new V(),
    hinge = new V(),
    palmFrame = new T.Matrix4(),
    pin = new Q(),
    pinNormal = new V(),
    pinSide = new V(),
    down = new Q().setFromAxisAngle(new V(1, 0, 0), PI)
  const provisions = snack(scene, b)
  root.addEventListener('removed', provisions.dispose)
  // The left hand solves to the right forearm on recovery, so pose that arm first.
  const arms = [legs[1], legs[0]]
  const land = landing()
  const play = posePlayer(tracks, idle, ready, [4, 7, 10, 13], 0.145),
    pivot = footwork(legs, { threshold: 0.26, duration: 0.16, height: 0.055, shift: 0.027 })
  const hip = new V(),
    foot = new V(),
    knee = new V(),
    pole = new V(),
    fwd = new V(0, 0, 1)
  let prev,
    last = 0
  function animate(f, hide) {
    const a = f.cast,
      flight = f.flightPlan,
      id = flight
        ? 'jump'
        : f.state === 'intro'
          ? 'intro'
          : f.state === 'won'
            ? 'defeat'
            : f.open
              ? 'broken'
              : a?.id
    const time = f.clock,
      t =
        flight?.t ??
        (id === 'intro'
          ? f.intro
          : id === 'defeat'
            ? f.result
            : f.open
              ? 2.75 - f.open
              : (a?.poseTime ?? a?.t ?? 0))
    const reset = f !== prev || time < last,
      dt = reset ? 0 : time - last
    prev = f
    last = time
    const p = play(f, id, t)
    const glide = id === 'ball' ? smooth(1.48, 2.92, t) * (1 - smooth(19.06, 19.33, t)) : 0
    const home = id === 'tailor'
    const leap = home ? clamp((t - 2.79) / 0.49) : 0
    const spring = 4 * leap * (1 - leap)
    const flinch = home && a.severed ? sin(PI * smooth(0, 0.327, t - a.severed)) : 0
    const catchHead = home ? smooth(3.34, 3.71, t) - smooth(4.08, 4.44, t) : 0
    const madness = id === 'heir'
    const strain = madness ? tremor(t) : 0
    const tension = madness ? smooth(1.66, 2.11, t) - smooth(6.88, 7.64, t) : 0
    pinch.value = madness
      ? smooth(0.17, 0.354, t) -
        smooth(1.28, 1.69, t) +
        0.52 * (smooth(5.98, 6.39, t) - smooth(7.12, 7.57, t))
      : 0
    if (madness) expressionAt(sweet.value, t)
    else if (home) {
      const voice = t - (a.severed ? 3.391 : 3.552)
      const syllables =
        smooth(0.051, 0.152, voice) *
        (1 - smooth(a.severed ? 0.846 : 0.566, a.severed ? 1.071 : 0.754, voice))
      sweet.value.set(
        syllables,
        a.severed ? 0 : 0.51 * syllables,
        syllables * (0.27 + 0.196 * sin(voice * 32)),
        0,
      )
    } else sweet.value.set(0, 0, 0, 0)
    const bound = madness
      ? 0.72 * sin(PI * smooth(2.31, 2.648, t)) +
        1.8 * sin(PI * smooth(3.389, 3.695, t)) +
        1.23 * sin(PI * smooth(4.448, 4.694, t))
      : 0
    const jump = flight ? sin(PI * smooth(0.13, 0.75, t)) : 0
    const boundLift =
      id === 'sisters'
        ? a.ku.lift + 0.36 * a.ku.lean + 1.05 * smooth(25.62, 27.09, t) * (1 - smooth(32, 33.17, t))
        : 0
    const flightStep =
      id === 'retainers'
        ? Math.min(1, a.marks[3]?.draw ?? 0) * sin(PI * smooth(3.999, 4.16, t)) +
          0.66 * sin(PI * smooth(4.16, 4.438, t))
        : 0
    // Small retreat followed by a spring off the loaded leg. Both soles
    // clear the deck together, with a separate knee tuck in steps().
    const arcTime = madness ? clamp((t - 5.274) / 0.306) : 0
    const vault = 4 * arcTime * (1 - arcTime)
    const retreat = madness ? sin(PI * smooth(4.82, 5.108, t)) : 0
    const height =
      spring * 0.86 +
      0.19 * retreat +
      0.97 * vault +
      boundLift +
      0.122 * flightStep +
      glide * (0.42 + 0.24 * cos(t * 3.2) + 2.46 * smooth(16.39, 18.96, t)) +
      bound * 0.096 +
      jump * 0.94
    const pose = land(
      id,
      dt,
      reset,
      height,
      Math.max(
        spring,
        jump,
        bound,
        glide,
        vault * 0.75,
        retreat * 0.53,
        flightStep,
        Math.min(1, boundLift * 2),
      ),
    )
    const air = pose.air
    const flash = id === 'phantom',
      royal = id === 'kingdom'
    const st = pivot(
      f.yaw,
      air,
      dt,
      reset ||
        (home && spring > 0) ||
        (madness && t > 1.88 && t < 6.45) ||
        (flash && t > 0.435 && t < 3.12),
    )
    const seat = madness ? 0.89 * tension : flash ? smooth(0.09, 0.33, t) - smooth(3.09, 3.46, t) : 0
    let kick = 0,
      drive = 0,
      trailLeg = -1
    if (flash)
      for (const mark of a.marks) {
        const d = t - mark.time
        if (d < -0.16 || d > 0.19) continue
        const last = mark.index === 4
        drive = sin(PI * smooth(last ? -0.134 : -0.11, last ? 0.137 : 0.103, d))
        kick = sin(PI * smooth(-0.041, 0.181, d))
        trailLeg = mark.index === 1 || mark.index === 3 ? 1 : -1
        break
      }
    if (madness)
      for (const mark of a.marks) {
        if (t < mark.launch || t > mark.time + 0.147) continue
        drive = sin(PI * smooth(mark.launch, mark.time + 0.069, t))
        trailLeg = mark.index % 2 ? 1 : -1
        kick = sin(PI * smooth(mark.time - 0.06, mark.time + 0.147, t))
        break
      }
    const hurt = exp(-max(0, time - f.hitAt) * 17),
      breath =
        madness && t > 5.81
          ? sin(time * 2.5) + 2.62 * sin((t - 5.81) * 12) * (1 - smooth(6.7, 7.76, t))
          : sin(time * 2.5)
    const snap = id === 'sisters' && a.marks[a.fired - 1]?.cut ? t - a.marks[a.fired - 1].time : -1
    const recoil = snap >= 0 ? sin(16 * snap) * exp(-4 * snap) : 0
    const ritual = id === 'retainers'
    const planted = ritual ? smooth(0.058, 0.288, t) - smooth(3.964, 4.113, t) : 0
    const step = ritual ? smooth(0.08, 0.43, t) - smooth(4.15, 4.34, t) : 0
    const dash = ritual ? smooth(4.13, 4.33, t) - smooth(4.94, 5.24, t) : 0
    const glance = flash
      ? smooth(2.895, 3.128, t) - smooth(3.18, 3.46, t)
      : ritual
        ? smooth(4.49, 4.9, t) - smooth(4.93, 5.24, t)
        : 0
    const snapLight = home
      ? max(0, 1 - 9 * Math.min(abs(t - 1.416), abs(t - (a.severed || 3.32))))
      : ritual
        ? max(0, 1 - 12 * Math.min(abs(t - 0.46), abs(t - 4.34)))
        : 0
    // Counter-rotate the head on each footfall. Hips lead the shoulder
    // through the cut, then the trailing sleeve catches up during braking.
    const brace = home ? smooth(0.93, 1.39, t) - smooth(1.78, 2.14, t) : 0
    const torque = home
      ? 0.73 * brace - 0.48 * spring + 0.33 * catchHead
      : madness
        ? -drive * trailLeg
        : 0
    const shoulder = home && a.marks[1]?.side < 0 ? catchHead : 0
    const y = p[1] + 0.32 * recoil + 0.029 * strain - 0.69 * shoulder,
      x =
        p[2] -
        0.21 * flinch +
        (a?.severed ? 0.141 * catchHead : 0) -
        0.28 * recoil +
        0.014 * breath -
        hurt * 0.11,
      z = p[3] + st.lean + 0.012 * strain
    for (const m of mat) {
      m.emissive.setRGB(
        hurt * 0.38 + snapLight * 0.21,
        hurt * 0.13 + glide * 0.034,
        hurt * 0.07 + glide * 0.036,
      )
      m.userData.candle.value = home
        ? 0.41 * catchHead + 0.59 * snapLight
        : royal
          ? smooth(0.22, 0.86, t) - smooth(1.62, 2.25, t)
          : id === 'sisters'
            ? smooth(0.0, 0.29, t) -
              smooth(2.62, 3.32, t) +
              smooth(33.12, 33.57, t) -
              smooth(35.92, 36.57, t)
            : 0
      const swell = madness
        ? smooth(1.14, 1.33, t) - smooth(1.42, 1.93, t)
        : ritual
          ? smooth(0.38, 0.5, t) - smooth(0.55, 0.98, t)
          : 0
      m.userData.candle.value += 0.71 * swell
      const sway = m.userData.motion.value
      if (reset) sway.set(0, 0)
      const k = 1 - exp(-dt * 12)
      sway.x +=
        k *
        ((madness ? 0.013 : 0.007) * y +
          kick * 0.01 * y +
          0.009 * snapLight +
          0.011 * swell * sin(11 * t) +
          0.019 * spring +
          0.004 * air * sin(6 * time) +
          0.002 * sin(3 * time) -
          sway.x)
      sway.y +=
        k *
        (-(madness ? 0.034 : 0.016) * drive -
          0.009 * kick -
          0.009 * x -
          0.008 * air -
          0.017 * swell +
          0.002 * cos(3.6 * time) -
          sway.y)
    }
    root.visible = !hide && !a?.vanished
    root.rotation.y = 0
    root.position.y = 0
    root.updateMatrixWorld(true)
    const h = b.Hips
    h.position.copy(h.start)
    h.position.y -= p[0] + st.y + 0.006 * breath
    h.position.x += st.x - z * 0.12 + 0.061 * torque
    h.position.z += 0.063 * drive + 0.077 * step + 0.081 * dash
    h.parent.worldToLocal(h.position)
    angle(h, 0.12 * x, (0.22 + 0.23 * seat) * y + 0.248 * torque, 0.32 * z)
    angle(b.Spine02, 0.41 * x, 0.46 * y, 0.59 * z)
    angle(b.Spine01, 0.73 * x, 0.73 * y, 0.77 * z)
    body.setFromEuler(e.set(x, y, z, 'YXZ'))
    set(b.Spine, body)
    angle(b.neck, x * 0.6, y * 0.51, z * 0.52)
    angle(
      b.Head,
      0.22 * x + p[17] - flinch * 0.29,
      y * (madness && tension ? 0.11 : 0.22) +
        0.045 * sin(time * 1.53) +
        1.29 * glance +
        0.44 * catchHead -
        0.93 * shoulder +
        (home ? 0.47 * a.sign * (smooth(0.21, 0.66, t) - smooth(1.01, 1.38, t)) : 0),
      z * 0.36 - 0.04 * cos(time * 1.94) + (madness ? 0.111 * sweet.value.y : 0),
    )
    provisions.update(root, madness ? t : -1)
    for (const { leg, shin, ankle, arm, fore, wrist, s, lift, yaw } of madness ? arms : legs) {
      const heading = turn(st.yaw, yaw, 1) - st.yaw
      leg.getWorldPosition(hip)
      const stride = royal ? (s > 0 ? 0.58 * smooth(11.75, 12.25, t) : 0.5 * smooth(12.27, 12.84, t)) : 0
      const pace = royal ? 0.58 * smooth(11.75, 12.25, t) + 0.5 * smooth(12.27, 12.84, t) : 0
      foot
        .set(
          (0.142 + 0.049 * seat) * s,
          ankle.start.y +
            (royal ? 0.116 * sin((PI * stride) / (s > 0 ? 0.58 : 0.5)) : 0) +
            lift +
            (madness ? 0 : drive * (s === trailLeg ? 0.218 : 0.082)) +
            kick * (!madness && s === trailLeg ? 0.096 : 0) +
            air * (s > 0 ? 0.08 : 0.19) +
            (s > 0 ? 0.091 * sin(PI * step) : 0.115 * sin(PI * dash)),
          s * 0.124 +
            stride * 2 -
            pace -
            0.08 * smooth(0.1, 0.58, stride) * s +
            (madness ? 0 : seat * (s === trailLeg ? -0.194 : 0.214)) -
            drive * 0.18 -
            air * 0.22 +
            (s > 0 ? 0.161 * step + 0.16 * dash : -0.103 * dash),
        )
        .applyAxisAngle(up, heading)
      if (home) {
        // The lead foot steps through the first command, returns, then
        // folds underneath her in flight. Land wide before collecting.
        const plant = smooth(3.056, 3.28, t) - smooth(4.04, 4.46, t)
        const step = s > 0 ? brace : plant
        foot.x += s * (step * 0.082 + spring * 0.06)
        foot.y += 0.108 * sin(PI * step) + spring * (s > 0 ? 0.116 : 0.069)
        foot.z += step * (s > 0 ? 0.209 : -0.209) + spring * (s > 0 ? 0.374 : -0.163)
      }
      if (madness) steps(a, f, t, s, foot)
      v.subVectors(foot, hip)
      const l = clamp(v.length(), 0.05, leg.len + shin.len - 0.00001),
        mid = (l * l + leg.len ** 2 - shin.len ** 2) / (2 * l)
      v.normalize()
      pole.set(s * 0.215, 0, 1).applyAxisAngle(up, heading)
      pole.addScaledVector(v, -pole.dot(v)).normalize()
      knee
        .copy(hip)
        .addScaledVector(v, mid)
        .addScaledVector(pole, sqrt(max(0, leg.len ** 2 - mid ** 2)))
      aim(leg, d.subVectors(knee, hip))
      aim(shin, d.subVectors(foot, knee))
      angle(ankle, drive * (s === trailLeg ? 0.86 : -0.18) + air * 0.53, heading + s * 0.14, 0)
      const i = s > 0 ? 4 : 10
      d.set(s * p[i], p[i + 1], p[i + 2]).applyQuaternion(body)
      dir.set(s * p[i + 3], p[i + 4], p[i + 5]).applyQuaternion(body)
      if (s < 0 && planted > 0) {
        const raise = 0.328 * (1 - smooth(0.346, 0.46, t)) + 0.33 * smooth(3.96, 4.063, t)
        socket.set(-0.226, 1.067 + raise, 0.302)
        arm.getWorldPosition(hip)
        v.subVectors(socket, hip)
        const l = clamp(v.length(), 0.05, arm.len + fore.len - 0.00001)
        const m = (l * l + arm.len ** 2 - fore.len ** 2) / (2 * l)
        v.normalize()
        pole.set(-0.91, -0.73, -0.55)
        pole.addScaledVector(v, -pole.dot(v)).normalize()
        hinge
          .copy(hip)
          .addScaledVector(v, m)
          .addScaledVector(pole, sqrt(max(0, arm.len ** 2 - m * m)))
        d.normalize().lerp(v.subVectors(hinge, hip).normalize(), planted)
        dir.normalize().lerp(v.subVectors(socket, hinge).normalize(), planted)
      }
      if (madness) provisions.solve(arm, fore, s > 0, d, dir)
      aim(arm, d)
      aim(fore, dir)
      aim(wrist, dir)
      if (madness && s > 0) provisions.hand(wrist, dir, set)
      wrist.getWorldPosition(v)
      if (s < 0) {
        grip.place(v, dir, body, p[16], 0, 0, 0)
        grip.palm.scale.set(1 + 0.036 * tension, 1 - 0.035 * tension, 1 - 0.052 * tension)
        blade.position.copy(grip.joint)
        blade.quaternion.copy(grip.rot)
        if (flash || royal || madness || home) {
          const w = home
            ? smooth(0.029, 0.227, t) - smooth(4.36, 4.623, t)
            : madness
              ? smooth(0.03, 0.32, t) - smooth(7.51, 7.836, t)
              : royal
                ? smooth(0.08, 0.53, t) -
                  smooth(2.35, 2.86, t) +
                  smooth(12.25, 12.95, t) -
                  smooth(14.97, 15.75, t)
                : smooth(0.06, 0.297, t) - smooth(3.18, 3.436, t)
          const guide = edge(
            t,
            socket,
            home ? homeEdge : madness ? edgeKeys : royal ? royalEdge : phantomEdge,
          )
          if (home) {
            const limit = (0.155 - v.y) / 1.075
            if (guide.y < limit) guide.setY(limit).normalize()
          }
          if (madness) {
            // Aim the curved steel through the centre of the committed
            // footprint. This is in the planted hip frame, independent of
            // the player's live position. The outer edge bends 68 mm.
            for (const m of a.marks) {
              const weight = 1 - smooth(0, 0.093, abs(t - m.time))
              if (!weight) continue
              const along = m.reach - v.z - 0.075 * dir.z
              const side = v.x + 0.075 * dir.x + 0.068 * clamp(along / 1.075)
              guide.applyAxisAngle(up, weight * Math.atan2(-side, max(0.32, along)))
              break
            }
            guide.x += strain * 0.033
            guide.y += strain * 0.021
            guide.normalize()
            // A low wrist can tip the point under the floor in a deep crouch.
            const floor = (0.135 - v.y) / 1.075
            if (guide.y < floor) {
              const f = sqrt(max(0, 1 - floor * floor) / max(0.00001, 1 - guide.y * guide.y))
              guide.set(guide.x * f, floor, guide.z * f)
            }
          }
          // Keep the knuckles wrapped about the same axis as the tang.
          pole.copy(dir).addScaledVector(guide, -dir.dot(guide)).normalize()
          pole.multiplyScalar(0.933).addScaledVector(guide, 0.36).normalize()
          pinSide.copy(guide).addScaledVector(pole, -0.36).normalize()
          pinNormal.crossVectors(pinSide, pole)
          pin.setFromRotationMatrix(palmFrame.makeBasis(pinSide, pole, pinNormal))
          grip.palm.quaternion.slerp(pin, w)
          blade.quaternion.slerp(pin.setFromUnitVectors(up, guide), w)
          blade.position
            .copy(v)
            .add(dir.set(0, 0.075, 0.004).applyQuaternion(grip.palm.quaternion))
            .add(d.set(0, 0.048, 0).applyQuaternion(blade.quaternion))
        }
        if (planted > 0) {
          // Keep the leather around the tsuka even when rolling into reverse grip.
          pole.set(0.02, -0.36, sqrt(1 - 0.36 ** 2 - 0.02 ** 2))
          pinSide.copy(up).negate().addScaledVector(pole, -0.36).normalize()
          pinNormal.crossVectors(pinSide, pole)
          pin.setFromRotationMatrix(palmFrame.makeBasis(pinSide, pole, pinNormal))
          grip.palm.quaternion.slerp(pin, planted)
          blade.quaternion.slerp(down, planted)
          dir.set(0, 0.075, 0.004).applyQuaternion(grip.palm.quaternion)
          blade.position
            .copy(v)
            .add(dir)
            .add(d.set(0, 0.048, 0).applyQuaternion(blade.quaternion))
        }
      } else hand.copy(v).addScaledVector(dir, 0.121)
    }
    for (let i = 0; i < 2; i++) {
      skin.worldToLocal(legs[i].leg.getWorldPosition(thigh[i]))
      skin.worldToLocal(legs[i].shin.getWorldPosition(patella[i]))
    }
    scabbard.position
      .copy(h.getWorldPosition(v))
      .add(d.set(0.152, 0.041, 0.041).applyAxisAngle(up, 0.22 * y))
    scabbard.rotation.set(0.79, 0.14, 0.33, 'YXZ')
    root.rotation.y = st.yaw
    root.position.y = pose.height
    root.updateMatrixWorld(true)
    if (madness) provisions.sync(root)
    root.localToWorld(hand)
    const release = id === 'sisters' ? smooth(32.26, 32.93, t) - smooth(36.18, 36.8, t) : 0
    blade.visible = release < 1
    blade.scale.setScalar(1 - release)
    blade.localToWorld(tip.set(0.07, 1.027, 0))
    b.Head.getWorldPosition(focus)
    focus.y += 0.065
  }
  return {
    root,
    animate,
    tip,
    focus,
    hand,
    blade,
    cookie: provisions.cookie,
    bitePoint: provisions.bitePoint,
  }
}
