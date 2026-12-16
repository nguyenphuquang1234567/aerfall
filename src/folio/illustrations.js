// Folded creatures are modelled in local space, including the embossed details.
// The tail, fins, paper corners and quill barbs bend in the vertex shader.
import { surface, TAU, sin, cos } from '../mesh'
import { lathe, workshop, star } from './craft'
import * as T from 'three'
const { PI, abs, pow } = Math
const vellum = 0xfff4cd,
  brass = 0xffb235,
  navy = 0x251d51,
  mint = 0x3edbda,
  ruby = 0xef5959

function fold(u, v) {
  const t = v * TAU
  const r = pow(sin(u * PI), 0.59) * (1.16 - 0.36 * u)
  return [r * cos(t), u * 2 - 1, r * sin(t)]
}
export function rabbit() {
  const { add, finish } = workshop()
  const creased = surface(9, 12, fold)
  add(creased, vellum, 0, 0.51, -0.14, 0.41, 0.449, 0.56)
  add(creased, vellum, 0, 0.91, 0.252, 0.466, 0.41, 0.431)
  add(creased, vellum, 0, 0.567, -0.708, 0.168, 0.187, 0.163)
  for (const s of [-1, 1]) {
    add(creased, vellum, 0.221 * s, 1.49, 0.18, 0.136, 0.503, 0.103, 0, -0.19, -s * 0.172)
    add(creased, 0xff9187, 0.231 * s, 1.51, 0.248, 0.091, 0.371, 0.065, 0, -0.19, -s * 0.172)
    add(creased, navy, s * 0.214, 0.976, 0.635, 0.049, 0.066, 0.047)
    add(creased, vellum, s * 0.239, 0.973, 0.671, 0.012, 0.021, 0.015)
    add(creased, 0xee8d70, s * 0.305, 0.847, 0.56, 0.087, 0.036, 0.019, s * 0.83)
    add(creased, vellum, s * 0.265, 0.193, 0.259, 0.159, 0.154, 0.23)
    add(creased, vellum, s * 0.322, 0.264, -0.337, 0.232, 0.259, 0.283)
    add(creased, ruby, s * 0.198, 0.68, 0.551, 0.203, 0.141, 0.067, 0, 0, 0.39 * s)
  }
  add(creased, ruby, 0, 0.87, 0.679, 0.052, 0.036, 0.023)
  add(star(), brass, 0, 0.663, 0.633, 0.109, 0.154, 0.07)
  return finish()
}
export function whale() {
  const { add, finish } = workshop()
  // The ink fades from a blue back to a pleated ivory belly.
  add(
    surface(58, 48, (u, v) => {
      const a = TAU * v,
        h = cos(a),
        s = sin(a)
      const r = pow(sin(PI * u), 0.46) * (3.03 - 2.26 * u + 0.56 * cos(PI * u))
      const y = 0.91 * u * u + h * (0.76 * r + 0.13 * u)
      const pigment = new T.Color(
        h < -0.27
          ? cos(29 * a + 2 * u) > 0.69
            ? 0x90d9ef
            : 0xc4fff5
          : h < -0.17
            ? brass
            : h < 0.249
              ? 0x217ec8
              : 0x23367c,
      )
      return [s * (0.87 * r + 0.143 * u), y, 5.1 - 10.2 * u, pigment]
    }),
  )
  for (const s of [-1, 1]) {
    const fin = (fluke) =>
      surface(26, 16, (u, v) => {
        const a = TAU * v,
          w = sin(PI * u) ** 0.68
        const c = new T.Color(u > 0.88 ? brass : cos(a) > 0.05 ? 0x3155a8 : mint)
        return [
          s * (u * (fluke ? 2.57 : 2.74)),
          0.21 * w * cos(a) + (fluke ? 0.69 : -0.67) * u * u,
          w * sin(a) * 0.806 - (fluke ? 1.18 : 2.61) * u,
          c,
        ]
      })
    add(fin(true), mint, 0, 0.82, -4.57)
    add(fin(false), mint, s * 1.521, -0.32, 1.67, 1, 1, 1, 0, 0, s * 0.13)
    const orb = surface(8, 13, fold)
    add(orb, brass, s * 1.868, 0.088, 3.216, 0.217, 0.276, 0.326)
    add(orb, navy, s * 1.939, 0.102, 3.26, 0.176, 0.209, 0.264)
    add(orb, vellum, s * 2.088, 0.147, 3.34, 0.078, 0.085, 0.076)
    for (let k = 0; k < 8; k++) {
      const u = 0.203 + k * 0.082,
        r = pow(sin(PI * u), 0.46) * (3.03 - 2.26 * u + 0.56 * cos(PI * u))
      const q = (k % 3 === 0 ? 0.176 : 0.084) * r
      add(
        star(),
        k % 2 ? 0xffeead : 0x69fffc,
        s * (0.844 * r + 0.148 * u),
        0.91 * u * u + 0.21 * r,
        5.1 - 10.2 * u,
        q,
        q,
        0.17,
        s * (1.3 + u * 0.67),
        0,
        -s * 0.21,
      )
    }
  }
  add(
    surface(18, 12, (u, v) => [
      0.173 * sin(v * TAU) * sin(u * PI),
      u * 1.38 + 0.59 * cos(v * TAU) * sin(PI * u),
      -u * 2.39,
    ]),
    0x23367c,
    0,
    1.053,
    -0.94,
  )
  return finish()
}
export function quill() {
  const { add, finish } = workshop()
  add(
    lathe(
      [
        [0, 0],
        [0.155, 0.337],
        [0.087, 0.581],
        [0.065, 1.16],
        [0.041, 2.04],
        [0, 3.25],
      ],
      10,
    ),
    brass,
  )
  for (const s of [-1, 1]) {
    for (let j = 0; j < 16; j++) {
      const u = j / 16,
        w = sin(PI * (0.084 + 0.898 * u)) ** 0.6 * (s > 0 ? 0.445 : 0.686)
      add(
        surface(7, 3, (v, t) => [
          s * w * v,
          0.748 + u * 2.03 + v * 0.619 + 0.219 * sin(v * PI) + t * 0.176 * (1 - v * v),
          v * 0.098 + 0.139 * v * v + u * u * 0.21,
        ]),
        j % 5 === 0 ? brass : s < 0 ? 0x4d4195 : 0x6475ca,
      )
    }
  }
  add(star(), brass, 0, 0.624, 0.114, 0.197, 0.248, 0.066)
  add(star(), mint, 0, 0.624, 0.134, 0.108, 0.157, 0.037)
  const collar = lathe(
    [
      [0.107, 0],
      [0.141, 0.031],
      [0.135, 0.079],
      [0.077, 0.13],
    ],
    12,
  )
  add(collar, navy, 0, 0.425)
  add(collar, brass, 0, 0.475)
  for (const side of [-1, 1]) {
    add(
      surface(18, 5, (u, v) => [
        side * 0.224 * sin(PI * u) * (1 - 0.08 * v),
        u * 0.49,
        (v - 0.5) * 0.1 + 0.04,
      ]),
      brass,
    )
  }
  return finish()
}
export function castle() {
  const { add, finish } = workshop()
  const roof = lathe(
    [
      [0, -0.018],
      [0.93, 0],
      [0.891, 0.082],
      [0.6, 0.31],
      [0.28, 0.89],
      [0.11, 1.37],
      [0, 1.53],
    ],
    8,
  )
  const wall = lathe(
    [
      [0.93, 0],
      [0.93, 0.25],
      [0.74, 0.32],
      [0.74, 2.15],
      [0.82, 2.31],
      [0.83, 2.5],
    ],
    8,
  )
  add(wall, vellum)
  add(roof, 0x4260a4, 0, 2.49)
  add(roof, brass, 0, 3.79, 0, 0.225, 0.366, 0.225)
  // Faceted roof lips and recessed midnight trim under the eaves.
  const canopy = lathe(
    [
      [0.72, 0],
      [0.935, 0.04],
      [0.916, 0.087],
      [0.7, 0.137],
    ],
    8,
  )
  add(canopy, navy, 0, 2.39)
  add(canopy, brass, 0, 2.476, 0, 1, 0.33, 1)
  add(canopy, brass, 0, 2.775, 0, 0.692, 0.43, 0.692)
  add(canopy, brass, 0, 3.288, 0, 0.354, 0.29, 0.354)
  add(canopy, navy, 0, 0.59, 0, 0.91, 0.63, 0.91)
  const window = lathe(
    [
      [0, 0],
      [0.142, 0.011],
      [0.14, 0.619],
      [0, 0.81],
    ],
    6,
  )
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4
    add(window, navy, 0.657 * sin(a), 1, 0.657 * cos(a), 1, 1, 0.393, a)
    add(window, brass, 0.694 * sin(a), 1.06, 0.694 * cos(a), 0.58, 0.8, 0.27, a)
  }
  for (const y of [0.32, 2.23, 2.43])
    add(
      lathe(
        [
          [0.73, 0],
          [0.866, 0.021],
          [0.866, 0.098],
          [0.73, 0.102],
        ],
        8,
      ),
      brass,
      0,
      y,
    )
  return finish()
}
export function marker() {
  const { add, finish } = workshop()
  const ribbon = surface(12, 8, (u, v) => [
    v - 0.5,
    1.97 * u + (1 - u) * 0.71 * (0.5 - abs(v - 0.5)),
    0.13 * sin(PI * u * 2),
  ])
  add(ribbon, mint)
  for (const s of [-1, 1]) add(ribbon, vellum, 0.44 * s, 0.09, 0.03, 0.047, 0.938, 1)
  add(star(), brass, 0, 1.42, -0.21, 0.627, 0.687, 1.88)
  add(star(), vellum, 0, 1.42, 0.102, 0.39, 0.473, 1)
  return finish()
}
export const sheet = (u, v) => [u, 0.119 * sin(PI * u) + 0.061 * cos(PI * v * 2) * u, (v - 0.5) * 2]
export const swell = (u, v) => {
  const t = u * TAU,
    r = 1 + 0.144 * sin(PI * v) - 0.088 * v + 0.064 * v * sin(t * 13)
  return [sin(t) * r, v * (1 + 0.13 * sin(t * 9) + 0.17 * cos(18 * t)), cos(t) * r]
}
export const loop = (u, v) => {
  const a = (u * 1.38 + 0.079 * v) * TAU
  const r = 1 - 0.52 * u + 0.127 * (v - 0.5)
  return [r * sin(a), u - 0.105 * v + 0.046 * sin(6 * a), r * cos(a)]
}
export const ward = (u, v) => {
  const a = u * TAU,
    t = PI * v,
    r = sin(t)
  return [r * cos(a), cos(t), r * sin(a)]
}
