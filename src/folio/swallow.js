import * as T from 'three'
import { surface, TAU, sin, cos } from '../mesh'
import { lathe, star, workshop } from './craft'
const { PI, pow } = Math
const ink = 0x20215c,
  azure = 0x3272c8,
  ivory = 0xfff7e8,
  gold = 0xffb84f,
  sea = 0x4df2e5
const sides = [-1, 1]
const tint = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k)
const bulb = (u, v) => {
  const w = pow(sin(PI * u), 0.55)
  return [w * sin(v * TAU), 2 * u - 1, w * cos(v * TAU)]
}

// One double-curved, keeled surface per feather. The two tapered
// streamers under the breast have independent trailing waves.
export function swallow(low, distant = false) {
  const { add, finish } = workshop()
  const egg = surface(distant ? 6 : 15, distant ? 8 : 18, bulb)
  add(
    surface(distant ? 9 : 23, distant ? 11 : 26, (u, v) => {
      const a = v * TAU,
        r = pow(sin(PI * u), 0.57) * (0.36 + 0.47 * u)
      return [
        r * sin(a),
        r * 0.86 * cos(a) + 0.17 * u,
        2.78 * u - 1.73,
        tint(ivory, azure, Math.max(0, cos(a)) * 0.81),
      ]
    }),
    ivory,
  )
  add(egg, ivory, 0, 0.47, 0.81, 0.505, 0.492, 0.535)
  add(egg, ink, 0, 0.617, 0.79, 0.513, 0.38, 0.542)
  add(egg, azure, 0, 0.738, 0.725, 0.475, 0.312, 0.492)
  const beak = lathe(
    [
      [0.151, 0],
      [0.156, 0.076],
      [0.048, 0.328],
      [0.001, 0.41],
    ],
    10,
  )
  add(beak, gold, 0, 0.423, 1.28, 1, 1, 0.68, 0, 1.78)
  const emblem = star()
  add(emblem, gold, 0, 0.722, 1.318, 0.137, 0.226, 0.117)
  add(emblem, gold, 0, -0.124, 1.019, 0.332, 0.441, 0.15, 0, -0.41)
  add(emblem, 0xff5287, 0, -0.103, 1.044, 0.172, 0.287, 0.17, 0, -0.41)
  for (const s of sides) {
    add(egg, ink, 0.275 * s, 0.512, 1.223, 0.066, 0.094, 0.038, s * 0.59)
    add(egg, ivory, 0.267 * s, 0.552, 1.255, 0.022, 0.028, 0.021)
    add(egg, 0xff9f87, 0.335 * s, 0.402, 1.174, 0.084, 0.028, 0.029, s * 0.59)
    add(egg, gold, 0.45 * s, 0.693, 0.63, 0.036, 0.039, 0.46, s * -0.18, 0.18)
    // swept crest
    for (let i = 0; i < 3; i++) {
      add(
        surface(15, 6, (u, v) => {
          const w = 0.093 * sin(PI * u)
          return [
            s * (0.13 + 0.19 * u + 0.078 * i) + w * sin(v * TAU),
            0.914 + (0.68 - 0.17 * i) * u * u - 0.084 * i + w * cos(v * TAU),
            0.76 - u * (1.04 + 0.18 * i),
            tint(azure, i ? sea : gold, u),
          ]
        }),
        ivory,
      )
    }
    for (let layer = 0; layer < (distant ? 2 : 3); layer++) {
      const n = (distant ? [9, 6] : [14, 11, 9])[layer]
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1),
          startX = 0.26 + 2.28 * k,
          startZ = -0.44 + 0.88 * k
        const tipX = 0.68 + 4.45 * pow(k, 0.78),
          tipZ = -2.13 + 2.66 * pow(k, 2.12)
        const scale = [1, 0.79, 0.64][layer]
        const base = [ink, azure, sea][layer]
        add(
          surface(distant ? 6 : low ? 10 : 19, distant ? 4 : low ? 5 : 8, (u, v) => {
            const a = v * TAU
            const width = (0.254 + 0.124 * k) * pow(sin(PI * u), 0.68) * (0.96 - 0.23 * u)
            const bend = sin(PI * u) * (0.17 + 0.51 * k)
            const reach = startX + u * (tipX * scale - startX) + 0.16 * bend
            const offset = width * cos(a)
            const x = s * (reach + offset * (1.04 - 0.67 * k))
            const y =
              0.22 +
              0.16 * reach +
              0.11 * reach * reach * 0.37 +
              0.057 * layer +
              0.115 * bend +
              0.27 * width * sin(a)
            const z =
              startZ +
              (tipZ * scale - startZ) * u +
              (0.46 + 0.28 * k) * bend -
              offset * (0.34 + 0.84 * k) +
              0.17 * layer
            const h = 0.45 + 0.5 * cos(a)
            let col = tint(base, ivory, Math.min(1, 0.24 + 0.66 * h + 0.18 * u))
            if (u > 0.82) col = tint(col, layer === 0 ? sea : gold, (u - 0.82) * 4.6)
            if (v === 0 || v === 1) col = tint(col, ink, 0.43)
            return [x, y, z, col]
          }),
          ivory,
        )
      }
    }
    add(
      surface(distant ? 12 : 28, distant ? 7 : 14, (u, v) => {
        const r = pow(sin(PI * u), 0.48) * (0.61 - 0.33 * u),
          x = 0.21 + 3.66 * u
        return [
          x * s,
          0.23 + 0.169 * x + 0.041 * x * x + 0.58 * r * cos(v * TAU),
          0.07 + 0.77 * u + 0.32 * sin(PI * u) + 1.32 * r * sin(v * TAU),
          tint(ivory, sea, 0.27 + 0.24 * cos(v * TAU)),
        ]
      }),
      ivory,
    )
    // Lines of gold in the leading edge.
    for (let i = 0; i < 2; i++)
      add(
        surface(distant ? 9 : 32, 5, (u, v) => {
          const x = 0.36 + 3.42 * u,
            w = (i ? 0.026 : 0.061) * sin(u * PI)
          return [
            x * s + w * sin(v * TAU),
            0.211 + 0.17 * x + 0.041 * x * x + w * cos(v * TAU) + 0.094 * i,
            0.29 + 0.72 * u + 0.738 * sin(PI * u),
          ]
        }),
        gold,
      )
    for (let i = 0; i < 3; i++) {
      add(
        surface(distant ? 13 : low ? 22 : 39, 6, (u, v) => {
          const rad = 0.213 * pow(sin(PI * u), 0.62) * (0.74 + 0.29 * cos(u * 13))
          return [
            s * (0.12 + 0.18 * i + (1.97 - 0.49 * i) * u + 0.29 * sin(u * TAU)) + sin(v * TAU) * rad,
            -0.13 - 0.79 * u + 0.38 * sin(6 * u + i * 0.6) + cos(v * TAU) * rad * 0.41,
            -1 - u * (5.12 - i * 1.13),
            tint(i === 1 ? gold : azure, i === 1 ? ivory : sea, u),
          ]
        }),
        ivory,
      )
    }
  }
  return finish()
}

// A hollow setting and a garnet suspended in the star's centre.
export function pendant() {
  const { add, finish } = workshop()
  const gem = star()
  add(gem, gold, 0, 0, 0, 0.88, 1, 0.46)
  add(gem, ivory, 0, 0, 0.089, 0.614, 0.83, 0.41)
  add(gem, 0xff6188, 0, 0, 0.17, 0.218, 0.33, 0.26)
  const points = surface(10, 5, (u, v) => [0.035 * cos(TAU * v), u * 1.15, 0.035 * sin(TAU * v)])
  for (let i = 0; i < 4; i++) add(points, gold, 0, 0, 0, 0.71, 0.69, 0.71, 0, 0, PI * (0.25 + i * 0.5))
  return finish()
}

// Crescent sculpted in section, with a point at each horn.
export function luna() {
  const { add, finish } = workshop()
  const crescent = (r, offset) =>
    surface(65, 15, (u, v) => {
      const a = (u - 0.5) * 4.28,
        w = r * pow(sin(PI * u), 1.44),
        b = v * TAU
      const d = 1 - w + w * cos(b) - offset
      return [d * sin(a), -d * cos(a), w * 0.61 * sin(b), tint(gold, ivory, 0.61 + 0.36 * sin(b))]
    })
  add(crescent(0.237, 0), gold)
  add(crescent(0.015, -0.065), gold)
  const jewel = star(4)
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = s * (0.56 + j * 0.187),
        top = -Math.sqrt(1 - x * x),
        len = 0.23 + 0.26 * j
      add(
        lathe(
          [
            [0.003, -1],
            [0.003, 0],
          ],
          5,
        ),
        gold,
        x,
        top,
        0,
        1,
        len,
        1,
      )
      add(jewel, ivory, x, top - len, 0, 0.041, 0.115, 0.051)
    }
  }
  add(jewel, ivory, 0, 0.028, 0, 0.202, 0.4, 0.29)
  add(jewel, sea, 0, 0.03, 0.07, 0.081, 0.227, 0.1)
  return finish()
}

// Cutaway chapters drift behind the book. Tops, windows, needles and
// inverted cliff strata are baked once into a single instanced island.
export function island(low) {
  const { add, finish } = workshop()
  const sky = 0x594499,
    stone = 0x302966
  add(
    lathe(
      [
        [0, -3.1],
        [0.41, -1.84],
        [1.36, -0.72],
        [2.32, -0.25],
        [2.13, 0.14],
        [0, 0.13],
      ],
      17,
    ),
    stone,
  )
  add(
    lathe(
      [
        [2.26, -0.25],
        [2.31, -0.17],
        [2.29, -0.093],
      ],
      34,
    ),
    gold,
  )
  const turret = lathe(
    [
      [0, 0],
      [0.69, 0],
      [0.51, 0.27],
      [0.46, 2.51],
      [0.59, 2.72],
      [0.57, 2.82],
      [0, 2.82],
    ],
    low ? 8 : 14,
  )
  const roof = lathe(
    [
      [0, 2.81],
      [0.75, 2.81],
      [0.53, 3.03],
      [0.29, 3.64],
      [0.026, 4.69],
    ],
    low ? 8 : 13,
  )
  const finial = lathe(
    [
      [0, 4.48],
      [0.086, 4.55],
      [0.03, 4.64],
      [0.01, 4.96],
    ],
    7,
  )
  const pane = lathe(
    [
      [0.042, 1.71],
      [0.047, 2.17],
      [0.01, 2.26],
    ],
    5,
  )
  for (let i = 0; i < 8; i++) {
    const x = i ? 1.39 * sin((TAU * i) / 7) : 0,
      z = i ? 1.39 * cos((TAU * i) / 7) : 0
    const w = i ? 0.53 + 0.14 * cos(i * 2) : 1.21,
      h = i ? 0.63 + 0.22 * sin(i * 4) : 1.38
    add(turret, i % 2 ? sky : 0x8274bd, x, 0, z, w, h, w)
    add(roof, i % 2 ? ink : 0x365399, x, 0, z, w, h, w)
    add(finial, gold, x, 0, z, w, h, w)
    for (let j = 0; j < 6; j++)
      add(
        pane,
        0xffde8a,
        x + 0.464 * w * sin((TAU * j) / 6),
        0,
        z + 0.464 * w * cos((TAU * j) / 6),
        w,
        h,
        w,
      )
  }
  return finish()
}

// The open atlas has separate boards, fore edges and six independent
// turning sheets. Its spine runs along Z, with free outer corners.
export function atlas(low) {
  return surface(low ? 40 : 72, low ? 12 : 25, (u, v) => [u, 0, v - 0.5])
}

// The sun is a pierced, domed brooch. The four long gilded rays recall
// the star at Lapin's clasp. Each petal folds through its own radial rib.
export function daystar(low) {
  const { add, finish } = workshop()
  const shell = surface(18, 64, (u, v) => {
    const k = 0.75 * u,
      a = v * TAU
    const z = 0.28 * sqrtPositive(1 - u * u)
    return [sin(a) * k, cos(a) * k, z, tint(0xfffad0, 0xff6b46, u * u)]
  })
  add(shell, ivory)
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU
    const length = i % 8 === 0 ? 1.62 : i % 4 === 0 ? 1.38 : i % 2 === 0 ? 1.22 : 1.02
    add(
      surface(low ? 8 : 14, 6, (u, v) => {
        const w = 0.105 * pow(sin(PI * u), 0.8)
        return [
          w * cos(TAU * v),
          0.71 + (length - 0.71) * u,
          w * sin(TAU * v),
          tint(0xf9913a, 0xffefac, u),
        ]
      }),
      gold,
      0,
      0,
      0.01,
      1,
      1,
      1,
      0,
      0,
      a,
    )
  }
  const core = star(4)
  add(core, 0x8e3856, 0, 0, 0.303, 0.38, 0.61, 0.37)
  add(core, gold, 0, 0, 0.38, 0.283, 0.476, 0.36)
  add(core, ivory, 0, 0, 0.444, 0.181, 0.39, 0.27)
  return finish()
}
function sqrtPositive(v) {
  return Math.sqrt(Math.max(0, v))
}
