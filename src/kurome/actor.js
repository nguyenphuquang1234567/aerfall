import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, mesh, V, TAU } from '../mesh'
import { makeGrip } from '../rift/grip'
import { posePlayer, footwork, landing } from '../rift/motion'
import { clamp, smooth, turn } from '../combat'
const { sin, cos, PI, exp, max, abs, sqrt } = Math
// Crouch, torso twist, inclination, side bend, left and right arm directions,
// thumb rotation around the blade, inclination of the chin.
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
  widow: [
    [0, idle],
    [0.29, P(0.136, -0.34, 0.26, -0.04, pluck, hilt, 0.25, 0.14)],
    [0.71, P(0.048, -0.62, -0.19, 0.09, high, arm, 1.35, -0.46)],
    [1.18, P(0.084, -0.82, -0.09, 0.14, command, high, 1.02, -0.26)],
    [1.37, P(0.17, -0.87, 0.18, 0.15, reach, high, 1.13, -0.08)],
    [1.46, P(0.18, -0.85, 0.21, 0.15, reach, high, 1.16, -0.06)],
    [1.62, P(0.265, 0.29, 0.51, -0.14, trail, reach, 0.43, 0.02)],
    [1.84, P(0.245, 0.67, 0.53, -0.23, trail, hilt, 0.17, 0.07)],
    [2.23, P(0.071, 0.52, -0.09, -0.12, high, hilt, -0.32, -0.21)],
    [2.69, P(0.11, 0.73, 0.08, -0.19, command, hilt, -0.57, -0.01)],
    [2.78, P(0.12, 0.73, 0.08, -0.2, command, hilt, -0.57, -0.01)],
    [2.96, P(0.23, -0.61, 0.39, 0.08, pull, arm, 0.8, 0.11)],
    [3.15, P(0.225, -0.92, 0.41, 0.15, pull, trail, 1.05, 0.06)],
    [3.64, P(0.099, -0.37, -0.08, -0.08, reach, arm, 1.17, -0.22)],
    [4.22, P(0.038, -0.14, -0.21, 0.05, high, high, 1.45, -0.39)],
    [4.37, P(0.046, -0.17, -0.2, 0.05, high, high, 1.43, -0.35)],
    [4.56, P(0.31, 0.58, 0.67, -0.13, pull, reach, 0.58, 0.12)],
    [4.76, P(0.33, 0.64, 0.73, -0.16, pull, low, 0.24, 0.17)],
    [5.13, P(0.14, 0.28, 0.28, -0.05, loose, low, -0.18, 0.08)],
    [5.52, idle],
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
  heir: [
    [0, idle],
    [0.39, P(0.14, -0.64, 0.17, -0.17, pull, hilt, 0.28, 0.18)],
    [1.08, P(0.25, -1.05, 0.38, 0.02, pluck, hilt, -0.15, 0.06)],
    [1.27, P(0.21, -0.83, 0.24, 0.09, command, hilt, -0.1, -0.13)],
    [1.36, P(0.13, 0.68, 0.09, -0.19, trail, arm, 1.28, -0.12)],
    [1.58, P(0.21, 1.19, 0.31, -0.11, trail, reach, 1.32, 0.2)],
    [1.99, P(0.06, 0.57, -0.1, 0.01, pluck, high, 0.64, -0.19)],
    [2.33, P(0.09, 0.61, -0.08, 0.16, command, high, 0.73, -0.09)],
    [2.41, P(0.18, -0.2, 0.3, -0.17, pull, arm, 0.12, 0.17)],
    [2.54, fold],
    [2.91, P(0.08, -1.1, -0.11, 0.31, trail, high, 1.37, -0.19)],
    [3.22, P(0.21, -0.89, 0.25, 0.07, pull, high, 1.12, 0.21)],
    [3.45, P(0.17, -0.73, 0.28, 0.11, pluck, high, 1.27, 0.18)],
    [3.56, P(0.27, 0.83, 0.51, 0.14, command, reach, 0.34, 0.2)],
    [3.73, P(0.31, 1.11, 0.66, 0.08, trail, hilt, 0.16, 0.24)],
    [4.32, idle],
  ],
  tailor: [
    [0, idle],
    [0.46, P(0.071, 0.47, 0.04, 0.16, pluck, hilt, 0.35, -0.15)],
    [1.17, P(0.15, -0.38, -0.13, -0.14, trail, arm, 1.25, -0.07)],
    [1.44, P(0.17, -0.31, -0.08, -0.07, trail, arm, 1.18, -0.12)],
    [1.56, P(0.19, 0.56, 0.26, 0.09, pull, hilt, -0.33, 0.23)],
    [1.72, P(0.22, 0.63, 0.32, 0.11, pull, hilt, -0.31, 0.2)],
    [2.34, P(0.09, 0.22, 0.04, 0.05, pluck, reach, 0.26, -0.2)],
    [2.8, P(0.19, 0.29, 0.26, 0.14, pull, hilt, 0.12, 0.16)],
    [2.98, P(0.08, -0.46, -0.16, -0.12, command, arm, 1.12, -0.17)],
    [3.17, P(0.07, -0.76, -0.11, -0.16, trail, arm, 1.41, -0.23)],
    [3.94, idle],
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
  casket: [
    [0, idle],
    [0.62, P(0.25, 0.09, 0.51, 0.09, loose, low, 0.28, 0.31)],
    [1.43, P(0.06, -0.57, -0.1, -0.05, command, high, 0.85, -0.26)],
    [1.73, P(0.05, -0.46, -0.09, -0.02, command, high, 0.9, -0.09)],
    [1.82, P(0.31, 0.16, 0.66, 0.09, pull, low, -0.56, 0.23)],
    [2.11, fold],
    [2.79, P(0.18, 0.39, 0.18, 0.21, pluck, arm, 0.03, 0.13)],
    [3.19, P(0.22, 0.71, 0.24, 0.06, pull, arm, 0.01, 0.22)],
    [3.39, P(0.04, -0.56, -0.08, -0.19, trail, high, 1.11, -0.14)],
    [3.6, P(0.05, -0.91, -0.09, -0.21, command, high, 1.36, -0.06)],
    [4.25, idle],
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
  ninth: [
    [0, idle],
    [0.74, P(0.04, 0.16, 0.13, 0.04, pluck, hilt, 0.06, 0.08)],
    [1.62, fold],
    [2.25, P(0.19, 0.09, 0.53, 0.1, loose, low, 0.44, 0.44)],
    [3.33, P(0.02, -0.35, -0.21, 0.16, trail, arm, 1.06, 0.05)],
    [4.65, P(0.06, -0.12, -0.17, 0.22, command, high, 0.71, -0.25)],
    [4.84, P(0.12, 0.23, 0.39, -0.27, pull, low, 0.44, 0.57)],
    [5.54, P(0.17, 0.38, 0.26, -0.13, loose, low, 0.21, 0.33)],
    [6.49, shy],
    [6.73, lift],
    [7.16, P(0.03, 0.1, -0.18, 0.05, trail, arm, 0.27, 0.09)],
    [8.96, P(0.071, 0.54, -0.08, -0.27, trail, high, 1.37, -0.32)],
    [9.12, P(0.18, -0.29, 0.55, 0.24, command, low, 0.24, 0.38)],
    [9.74, bow],
    [10.99, tug],
    [11.2, P(0.02, 0.18, -0.28, 0.06, trail, high, 1, -0.24)],
    ...[13.03, 14.71, 16.85].flatMap((t, i) => {
      const s = i === 1 ? -1 : 1
      return [
        [t - 0.63, P(0.06, -s * 0.8, -0.13, s * 0.3, pull, high, 1.71, -0.23)],
        [t - 0.1, P(0.07, -s * 0.58, 0.05, s * 0.2, trail, high, 1.4, 0.25)],
        [t, P(0.18, s * 0.61, 0.53, -0.15 * s, loose, reach, 0.14, 0.29)],
        [t + 0.26, P(0.15, 0.78 * s, 0.62, 0.13, loose, low, -0.12, 0.51)],
      ]
    }),
    [18.2, P(0.17, 0.09, 0.42, -0.04, loose, low, 0.04, 0.5)],
    [19.19, P(0.04, 0.06, -0.14, 0.14, trail, arm, 0.37, -0.25)],
    [20.17, P(0.02, 0.03, -0.29, 0.02, command, high, 0.82, -0.21)],
    [21.09, P(0.065, -0.92, -0.17, -0.12, pull, high, 1.31, -0.14)],
    [21.34, P(0.21, 1.2, 0.46, -0.12, trail, reach, 0.61, 0.18)],
    [21.56, P(0.294, 1.32, 0.61, -0.11, trail, hilt, 0.16, 0.33)],
    [22.06, fold],
    [22.72, bow],
    [23.53, shy],
    [24.4, idle],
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
      // T3 frontal projection crosses the depth discontinuity at the brow.
      // The bangs are 8–17 mm ahead of the face in bind units. Repair
      // only those front fragments; keep the brow and eyes on the rear surface.
      const motion = { value: new T.Vector2() }
      m.userData.motion = motion
      m.userData.candle = { value: 0 }
      m.onBeforeCompile = (s) => {
        s.uniforms.sway = motion
        s.uniforms.candle = m.userData.candle
        s.uniforms.thigh = { value: thigh }
        s.uniforms.patella = { value: patella }
        s.vertexShader =
          'uniform vec3 thigh[2], patella[2]; uniform vec2 sway; attribute float _panel; varying float panel; varying vec3 restPoint;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        restPoint=position; panel=_panel;
        float ends=smoothstep(.803,.831,position.y)*(1.-smoothstep(.835,.936,position.y));
        ends*=max(smoothstep(.061,.079,abs(position.x)),1.-smoothstep(-.006,.015,position.z));
        transformed.xz+=sway*ends;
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
          'uniform float candle; varying float panel; varying vec3 restPoint;\n' +
          s.fragmentShader.replace(
            '#include <map_fragment>',
            `
        #include <map_fragment>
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
        float projected=restPoint.z+9.1*restPoint.x*restPoint.x;
        float fringe=smoothstep(.108,.112,projected)*smoothstep(.881,.892,restPoint.y)
           *(1.-smoothstep(.922,.944,restPoint.y))*(1.-smoothstep(.043,.054,abs(restPoint.x)));
        float tip=abs(abs(restPoint.x)-.028)-.0065;
        float taper=smoothstep(.878,.891,restPoint.y-max(0.,tip)*1.7);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.023,.034)+.13*min(diffuseColor.rgb,vec3(.085)),fringe*taper);
        `,
          )
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float rim=pow(max(.0001,1.-abs(dot(normal,normalize(vViewPosition+vec3(1.e-6))))),3.);
 outgoingLight=diffuseColor.rgb*.84+outgoingLight*.27+vec3(.35,.095,.068)*rim+emissive;
 outgoingLight*=1.-candle*vec3(.13,.235,.226);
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
        (id === 'intro' ? f.intro : id === 'defeat' ? f.result : f.open ? 2.75 - f.open : a?.t || 0)
    const reset = f !== prev || time < last,
      dt = reset ? 0 : time - last
    prev = f
    last = time
    const p = play(f, id, t)
    const hanging = id === 'ninth' ? smooth(1.8, 3.42, t) * (1 - smooth(21.34, 21.94, t)) : 0
    const glide = id === 'ball' ? smooth(1.48, 2.92, t) * (1 - smooth(19.06, 19.33, t)) : 0
    const leap = f.leap ? sin(PI * smooth(0, f.leap.span, t - f.leap.start)) : 0
    const jump = flight ? sin(PI * smooth(0.13, 0.75, t)) : 0
    const boundLift =
      id === 'sisters'
        ? a.ku.lift + 0.36 * a.ku.lean + 1.05 * smooth(25.62, 27.09, t) * (1 - smooth(32, 33.17, t))
        : 0
    const height =
      boundLift +
      hanging * (1.36 + 0.18 * sin(3 * t) + 0.94 * smooth(17.4, 20.4, t)) +
      glide * (0.42 + 0.24 * cos(t * 3.2) + 2.46 * smooth(16.39, 18.96, t)) +
      leap * 1.13 +
      jump * 0.94
    const pose = land(
      id,
      dt,
      reset,
      height,
      Math.max(jump, leap, hanging, glide, Math.min(1, boundLift * 2)),
    )
    const air = pose.air
    const st = pivot(f.yaw, air, dt, reset)
    const hurt = exp(-max(0, time - f.hitAt) * 17),
      breath = sin(time * 2.5)
    const snap = id === 'sisters' && a.marks[a.fired - 1]?.cut ? t - a.marks[a.fired - 1].time : -1
    const recoil = snap >= 0 ? sin(16 * snap) * exp(-4 * snap) : 0
    const strain = id === 'widow' && a.tangled ? smooth(4.56, 4.82, t) * (1 - smooth(5.04, 5.52, t)) : 0
    const snapLight =
      id === 'widow' ? Math.max(0, 1 - 13 * Math.min(abs(t - 1.62), abs(t - 2.96), abs(t - 4.56))) : 0
    const y = p[1] + 0.32 * recoil,
      x = p[2] - 0.28 * recoil + 0.014 * breath - hurt * 0.11 - strain * 0.81,
      z = p[3] + st.lean + hanging * 0.092 * sin(t * 3.21)
    for (const m of mat) {
      m.emissive.setRGB(
        hurt * 0.38 + hanging * 0.073 + snapLight * 0.21,
        hurt * 0.13 + glide * 0.034,
        hurt * 0.07 + glide * 0.036,
      )
      m.userData.candle.value =
        id === 'sisters'
          ? smooth(0.0, 0.29, t) -
            smooth(2.62, 3.32, t) +
            smooth(33.12, 33.57, t) -
            smooth(35.92, 36.57, t)
          : 0
      const sway = m.userData.motion.value
      if (reset) sway.set(0, 0)
      const k = 1 - exp(-dt * 12)
      sway.x +=
        k * (0.007 * y + 0.009 * snapLight + 0.004 * air * sin(6 * time) + 0.002 * sin(3 * time) - sway.x)
      sway.y += k * (-0.009 * x - 0.008 * air + 0.002 * cos(3.6 * time) - sway.y)
    }
    root.visible = !hide
    root.rotation.y = 0
    root.position.y = 0
    root.updateMatrixWorld(true)
    const h = b.Hips
    h.position.copy(h.start)
    h.position.y -= p[0] + st.y + 0.006 * breath
    h.position.x += st.x - z * 0.12
    h.parent.worldToLocal(h.position)
    angle(h, 0.12 * x, 0.22 * y, 0.32 * z)
    angle(b.Spine02, 0.41 * x, 0.46 * y, 0.59 * z)
    angle(b.Spine01, 0.73 * x, 0.73 * y, 0.77 * z)
    body.setFromEuler(e.set(x, y, z, 'YXZ'))
    set(b.Spine, body)
    angle(b.neck, x * 0.6, y * 0.51, z * 0.52)
    angle(
      b.Head,
      0.22 * x + p[17],
      y * 0.22 + 0.045 * sin(time * 1.53),
      z * 0.36 - 0.04 * cos(time * 1.94),
    )
    for (const { leg, shin, ankle, arm, fore, wrist, s, lift, yaw } of legs) {
      const heading = turn(st.yaw, yaw, 1) - st.yaw
      leg.getWorldPosition(hip)
      foot
        .set(0.142 * s, ankle.start.y + lift + air * (s > 0 ? 0.08 : 0.19), s * 0.124 - air * 0.22)
        .applyAxisAngle(up, heading)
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
      angle(ankle, air * 0.53, heading + s * 0.14, 0)
      const i = s > 0 ? 4 : 10
      d.set(s * p[i], p[i + 1], p[i + 2]).applyQuaternion(body)
      dir.set(s * p[i + 3], p[i + 4], p[i + 5]).applyQuaternion(body)
      aim(arm, d)
      aim(fore, dir)
      aim(wrist, dir)
      wrist.getWorldPosition(v)
      if (s < 0) {
        grip.place(v, dir, body, p[16], 0, 0, 0)
        blade.position.copy(grip.joint)
        blade.quaternion.copy(grip.rot)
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
    root.localToWorld(hand)
    const release = id === 'sisters' ? smooth(32.26, 32.93, t) - smooth(36.18, 36.8, t) : 0
    blade.visible = release < 1 && !(id === 'heir' && t > 1.67 && t < 2.68)
    blade.scale.setScalar(1 - release)
    blade.localToWorld(tip.set(0.07, 1.027, 0))
    b.Head.getWorldPosition(focus)
    focus.y += 0.065
  }
  return { root, animate, tip, focus, hand, blade }
}
