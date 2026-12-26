import { atelier } from './enamel'
const { sin, cos, PI } = Math

// A tapered, two-edged blade. The central hollow is set below the raised
// fuller on either face. All six volleys reuse the same indexed sword.
export function wintersThorn(small) {
  const { plume: P, oval: O, grid: G, finish } = atelier(small)
  const pearl = 0xddeaff,
    gold = 0xffc87d,
    purple = 0x584299,
    night = 0x281748,
    rose = 0xff85b2
  G(26, 24, pearl, 4, (u, a, c, b) => {
    const h = 0.32 * (0.33 + 0.67 * u + 0.28 * u ** 9) * sin(PI * 0.51 * u) ** 0.59
    return [
      h * c,
      u * 4.12,
      0.39 * h * b * (1 - 0.44 * b ** 14),
      Math.abs(c) > 0.84 ? pearl : Math.abs(c) > 0.47 ? 0xb0beff : purple,
    ]
  })
  for (const sign of [-1, 1]) {
    const flip = (points) => points.map(([x, ...p]) => [x * sign, ...p])
    P(
      [
        [0, 0.58, 0.014 * sign, 0.002],
        [0, 2.06, 0.049 * sign, 0.038],
        [0, 3.19, 0.062 * sign, 0.075],
        [0, 4.2, 0.094 * sign, 0.045],
      ],
      rose,
      2,
      14,
      8,
      0,
      [1, 0, 0],
    )
    for (const k of [-1, 1]) {
      P(
        flip([
          [0.17, 2.06, k * 0.018, 0.001],
          [0.14, 2.9, k * 0.065, 0.021],
          [0.098, 3.57, k * 0.096, 0.028],
          [0.23, 3.91, k * 0.084, 0.049],
          [0.51, 4.2, k * 0.062, 0.004],
        ]),
        gold,
        1,
      )
      P(
        flip([
          [0, 3.56, k * 0.074, 0.013],
          [0.19, 3.9, k * 0.18, 0.04],
          [0.27, 4.19, k * 0.15, 0.06],
          [0, 4.5, k * 0.118, 0.032],
        ]),
        gold,
        1,
        15,
      )
    }
    // Swept bract with a second open curl, ivory edge and falling stamen.
    P(
      flip([
        [0.07, 4.21, 0, 0.16, 0.094],
        [0.51, 4.05, 0, 0.145, 0.09],
        [0.94, 4.31, 0, 0.11, 0.064],
        [1.21, 4.71, 0, 0.001],
      ]),
      pearl,
      4,
      20,
      10,
    )
    P(
      flip([
        [0.11, 4.09, 0, 0.053],
        [0.52, 3.93, 0, 0.041],
        [0.95, 4.2, 0, 0.037],
        [1.21, 4.7, 0, 0.001],
      ]),
      gold,
      1,
      20,
    )
    P(
      flip([
        [0.11, 4.21, 0, 0.13, 0.074],
        [0.44, 4.34, 0, 0.091, 0.062],
        [0.61, 4.73, 0, 0.055],
        [0.59, 5.09, 0, 0.001],
      ]),
      0x9b83ed,
      4,
      19,
      9,
    )
    P(
      flip([
        [0.24, 4.21, 0, 0.11],
        [0.55, 3.88, 0, 0.084],
        [0.57, 3.49, 0, 0.069],
        [0.41, 3.15, 0, 0.001],
      ]),
      purple,
      0,
      16,
    )
    P(
      flip([
        [0.16, 4.2, 0, 0.021],
        [0.63, 4.05, 0, 0.037],
        [0.85, 3.81, 0, 0.022],
        [0.85, 3.44, 0, 0.008],
      ]),
      gold,
      1,
      16,
      5,
    )
    O(0.85 * sign, 3.45, 0, 0.058, 0.139, 0.058, rose, 2, 6)
  }
  O(0, 4.12, 0, 0.195, 0.315, 0.22, 0xef5299, 2, 11)
  O(0, 4.97, 0, 0.122, 0.62, 0.118, night, 3, 10)
  for (let i = 0; i < 2; i++) {
    G(48, 6, gold, 1, (u, a, c, b) => {
      const phi = u * 14 + i * PI,
        w = 0.1 + 0.026 * c
      return [w * sin(phi), 4.42 + u * 0.97 + 0.013 * b, w * cos(phi)]
    })
  }
  O(0, 4.48, 0, 0.19, 0.081, 0.19, gold, 1, 7)
  O(0, 5.41, 0, 0.167, 0.09, 0.166, gold, 1, 7)
  O(0, 5.59, 0, 0.118, 0.183, 0.105, rose, 2, 8)
  return finish()
}
