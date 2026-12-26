// All the inlays live in the same buffers as their host. One instance is
// a complete pinion, a clock face, an escapement hand or a belfry.
import { carving } from './sculpture'
import { TAU } from '../mesh'
const { sin, cos, PI } = Math
const pearl = 0xe0fcff,
  azure = 0x3288e6,
  ink = 0x0d1453,
  enamel = 0x373098,
  verdigris = 0x62fbff,
  gilt = 0xffb647

// The quill curves in depth. A split vane and individual cut barbs keep
// the silhouette legible when the two fans overlap during the downstroke.
export function pinion(simple = false) {
  const { loft, finish } = carving()
  for (const side of [-1, 1]) {
    loft(simple ? 11 : 22, 6, azure, (u, a, c, b) => {
      const taper = sin(PI * u) ** 0.73
      const cut = 1 - 0.14 * Math.max(0, sin(39 * u + side)) ** 6
      const w = side * taper * (0.56 + 0.47 * c) * cut
      return [
        w,
        u + 0.058 * Math.abs(w),
        0.037 * b * taper - 0.13 * u * u + 0.035 * w * w,
        c > 0.46 ? pearl : u < 0.23 ? enamel : side === 1 ? azure : verdigris,
      ]
    })
    if (!simple)
      for (let k = 1; k < 8; k++)
        loft(5, 3, k === 5 ? gilt : pearl, (v, a, c, b) => {
          const u = 0.098 * k + 0.14 * v,
            w = side * 0.89 * v * sin(PI * u) ** 0.74
          return [
            w + 0.017 * c,
            u + 0.058 * Math.abs(w),
            0.039 + 0.003 * b - 0.13 * u * u + 0.035 * w * w,
          ]
        })
  }
  loft(11, 5, pearl, (u, a, c, b) => [
    c * 0.043 * (1 - u),
    u,
    0.04 + b * 0.012 - 0.13 * u * u,
    u < 0.46 ? gilt : pearl,
  ])
  return finish()
}

export function belfry() {
  const { loft, finish } = carving()
  // Octagonal slate roofs, a recessed lancet gallery and two gold cornices.
  function shell(lo, hi, foot, tip, tint, N = 8) {
    loft(1, N, tint, (u, a, c, b) => {
      const r = foot + (tip - foot) * u
      return [r * c, lo + (hi - lo) * u, r * b]
    })
  }
  shell(-0.16, 0, 0, 0.59, ink)
  shell(0, 1.25, 0.59, 0.52, enamel)
  shell(0.07, 0.29, 0.7, 0.64, azure)
  shell(0.29, 0.34, 0.65, 0.64, gilt)
  shell(1.17, 1.26, 0.56, 0.67, pearl)
  shell(1.26, 1.35, 0.67, 0.65, gilt)
  shell(1.35, 1.52, 0.65, 0.68, ink)
  shell(1.52, 1.57, 0.7, 0.7, pearl)
  shell(1.57, 1.91, 0.7, 0.4, azure)
  shell(1.91, 2.02, 0.41, 0.39, enamel)
  shell(2.02, 2.06, 0.4, 0.4, gilt)
  shell(2.06, 2.28, 0.4, 0.26, ink)
  shell(2.28, 2.34, 0.26, 0.26, gilt)
  shell(2.34, 3.38, 0.26, 0, azure)
  // Four roof lanterns tied into the main steeple by flying buttresses.
  for (let j = 0; j < 4; j++) {
    const t = j * PI * 0.5
    for (const flank of [-1, 1]) {
      loft(9, 4, enamel, (u, a, c, b) => {
        const r = 0.71 + 0.083 * c,
          l = flank * u * 0.46 + 0.048 * b
        return [
          r * cos(t) - l * sin(t),
          1.49 + 0.87 * u * u,
          r * sin(t) + l * cos(t),
          u > 0.88 ? gilt : ink,
        ]
      })
    }
    loft(10, 6, azure, (u, a, c, b) => {
      const r = u < 0.36 ? 0.17 : u < 0.45 ? 0.23 : 0.22 * (1 - u) * 1.82
      return [
        0.72 * cos(t) + r * c,
        1.51 + u * 1.31,
        0.72 * sin(t) + r * b,
        u < 0.14 ? ink : u < 0.39 ? gilt : u > 0.8 ? pearl : enamel,
      ]
    })
  }
  shell(3.01, 3.54, 0.12, 0, gilt)
  for (let i = 0; i < 8; i++) {
    const t = (i * TAU) / 8,
      c = cos(t),
      b = sin(t)
    for (const inner of [false, true]) {
      loft(7, 4, inner ? gilt : ink, (u, a, x, z) => {
        const l = (inner ? 0.087 : 0.148) * (u < 0.7 ? 1 : (1 - u) / 0.3) * x
        const w = 0.558 - 0.032 * u + 0.022 * z + (inner ? 0.027 : 0)
        return [
          w * cos(t + PI / 8) - l * sin(t + PI / 8),
          0.45 + u * (inner ? 0.54 : 0.65),
          w * sin(t + PI / 8) + l * cos(t + PI / 8),
        ]
      })
    }
    loft(6, 4, pearl, (u, a, x, z) => {
      const w = 0.59 + Math.min(u, 0.76) * 0.176
      const r = u < 0.74 ? 0.084 : 0.091 * (1 - u) * 4
      return [w * c + r * x, 0.21 + u * 1.96, w * b + r * z]
    })
    loft(2, 4, verdigris, (u, a, x, z) => {
      const w = 0.414 * (1 - u)
      return [w * c + 0.023 * x, 2.04 + u * 1.37, w * b + 0.023 * z]
    })
  }
  return finish()
}

// A clock built as architectural tracery with openwork between the leaves.
// Its hour scale includes individually modelled Roman numerals.
export function dial() {
  const { loft, jewel, finish } = carving()
  function bezel(r, w, z, h, tint) {
    loft(96, 6, tint, (u, a, c, b) => [(r + w * c) * sin(u * TAU), (r + w * c) * cos(u * TAU), z + h * b])
  }
  bezel(0.91, 0.12, -0.04, 0.038, ink)
  bezel(0.775, 0.042, 0, 0.051, azure)
  bezel(0.798, 0.008, 0.034, 0.012, gilt)
  bezel(0.99, 0.014, 0.029, 0.015, gilt)
  bezel(1.039, 0.036, -0.024, 0.061, pearl)
  bezel(0.64, 0.018, 0, 0.027, gilt)
  bezel(0.28, 0.048, 0, 0.09, enamel)
  bezel(0.245, 0.012, 0.075, 0.025, gilt)
  jewel(0, 0, 0, 0.23, 0.23, 0.15, verdigris)
  function bar(angle, r, shift, len, w, z, tilt, tint) {
    loft(1, 4, tint, (u, a, c, b) => {
      const x = shift + c * w + tilt * (u - 0.5),
        y = r + len * (u - 0.5)
      return [sin(angle) * y + cos(angle) * x, cos(angle) * y - sin(angle) * x, z + b * w]
    })
  }
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (let j = 0; j < 60; j++) {
    const t = (j * TAU) / 60
    bar(t, 1.087, 0, j % 5 ? 0.077 : 0.182, j % 5 ? 0.029 : 0.052, -0.012, 0, j % 5 ? enamel : gilt)
    bar(t, 0.716, 0, j % 5 ? 0.035 : 0.117, 0.011, 0.06, 0, j % 5 ? verdigris : gilt)
    if (j % 5) continue
    const label = numerals[j / 5]
    for (let n = 0; n < label.length; n++) {
      const ch = label[n],
        x = (n - (label.length - 1) * 0.5) * 0.051
      if (ch === 'I') bar(t, 0.896, x, 0.123, 0.009, 0.041, 0, pearl)
      else
        for (const side of [-1, 1])
          bar(
            t,
            0.896,
            x + (ch === 'V' ? side * 0.012 : 0),
            0.123,
            0.008,
            0.041,
            side * (ch === 'V' ? 0.027 : 0.044),
            pearl,
          )
    }
    for (const side of [-1, 1]) {
      loft(17, 5, j % 2 ? pearl : verdigris, (u, a, c, b) => {
        const r = 0.24 + 0.51 * u,
          x = 0.024 * c + side * sin(PI * u) * 0.103
        return [r * sin(t) + x * cos(t), r * cos(t) - x * sin(t), 0.027 * b + 0.046 * sin(u * PI)]
      })
    }
    const w = j % 3 ? 0.057 : 0.084
    jewel(0.58 * sin(t), 0.58 * cos(t), 0.04, w, w, 0.055, j % 3 ? azure : gilt, 3)
    loft(7, 5, j % 3 ? pearl : verdigris, (u, a, c, b) => {
      const r = 1.07 + u * (j % 3 ? 0.24 : 0.47),
        x = 0.086 * c * sin(u * PI) ** 0.72
      return [r * sin(t) + x * cos(t), r * cos(t) - x * sin(t), 0.062 * b]
    })
  }
  return finish()
}
export function clockHand() {
  const { loft, jewel, finish } = carving()
  loft(10, 4, gilt, (u, a, c, b) => {
    const w = u < 0.7 ? 0.026 : 0.092 * sin(((u - 0.7) * PI) / 0.3)
    return [w * c, u * 1.22 - 0.26, b * 0.037, u < 0.69 ? gilt : pearl]
  })
  for (const sign of [-1, 1]) {
    loft(4, 4, ink, (u, a, c, b) => [sign * 0.029 + 0.01 * c, u * 0.72, 0.01 * b])
    loft(11, 5, gilt, (u, a, c, b) => [
      sign * 0.093 * sin(PI * u) + 0.011 * c,
      0.55 + 0.371 * u,
      0.012 * b,
    ])
    loft(7, 4, azure, (u, a, c, b) => [
      sign * 0.052 * sin(PI * u) + 0.008 * c,
      0.17 + 0.394 * u,
      0.018 * b + 0.026,
    ])
    loft(7, 4, ink, (u, a, c, b) => [
      sign * 0.058 * sin(PI * u) + 0.008 * c,
      0.603 + 0.269 * u,
      0.015 * b + 0.029,
    ])
  }
  loft(5, 4, verdigris, (u, a, c, b) => [0.018 * c * sin(PI * u), 0.58 + 0.358 * u, 0.052 + 0.013 * b])
  jewel(0, 0, 0.036, 0.09, 0.09, 0.067, gilt, 5)
  jewel(0, 0, 0.081, 0.061, 0.061, 0.048, ink, 6)
  jewel(0, 0, 0.124, 0.035, 0.035, 0.028, verdigris, 4)
  jewel(0, 0.71, 0.04, 0.045, 0.072, 0.02, azure, 4)
  return finish()
}
