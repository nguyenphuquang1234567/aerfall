// A suspended Gothic facade, carved as connected ribs, lancets, pinnacles
// and a twelve-petal rose. No scenery cards or painted silhouettes.
import { atelier } from './enamel'
const { sin, cos, PI, abs, max } = Math
const blue = 0x4059aa,
  periwinkle = 0x839be9,
  milk = 0xe0faff,
  violet = 0xb5adff
function mark(geometry, id, depth = -Infinity) {
  const { position, carve } = geometry.attributes
  for (let j = 0; j < position.count; j++) if (position.getZ(j) > depth) carve.setY(j, id)
  return geometry
}
export function cathedralStone(small) {
  const { grid, plume, finish } = atelier(small)
  function rib(pts, w, col = periwinkle, metal = 1, n = 8) {
    plume(
      pts.map(([x, y, z, k = 1]) => [x, y, z, k * w]),
      col,
      metal,
      n,
      5,
    )
  }
  function tower(x, y, z, w, h, invert = 1) {
    grid(9, 10, blue, 0, (u, a, c, b) => {
      const r = w * (u < 0.66 ? 0.9 - 0.25 * u : (0.75 * (1 - u)) / 0.34) * (0.92 + 0.115 * cos(a * 5))
      return [x + r * c, y + invert * u * h, z + r * b, u > 0.7 ? milk : periwinkle]
    })
    for (let i = 0; i < 5; i++) {
      const v = (2 * i * PI) / 5
      const X = x + cos(v) * w * 0.85,
        Z = z + sin(v) * w * 0.85
      rib(
        [
          [X, y, Z, 0.86],
          [X, y + invert * h * 0.58, Z],
          [X, y + invert * h * 0.69, Z, 0.76],
          [X, y + invert * h * 0.84, Z, 0.001],
        ],
        w * 0.127,
        milk,
        1,
        6,
      )
    }
    for (const k of [0.13, 0.54, 0.62]) {
      grid(3, 9, periwinkle, 1, (u, a, c, b) => {
        const r = w * (0.78 + 0.26 * sin(u * PI))
        return [x + r * c, y + invert * (k * h + (u - 0.5) * w * 0.62), z + r * b]
      })
    }
  }
  function arch(x, y, z, r, h, w, lit = 1) {
    const spring = y + h - 1.54 * r
    for (const side of [-1, 1]) {
      const X = x + r * side
      rib(
        [
          [X, y, z, 0.4],
          [X, spring, z],
          [x + side * 0.89 * r, spring + 0.62 * r, z],
          [x + side * 0.48 * r, y + h - 0.43 * r, z],
          [x, y + h, z, 0.83],
        ],
        w,
        lit ? milk : periwinkle,
        lit,
        15,
      )
    }
  }
  function pane(x, y, z, w, h, tint = blue) {
    grid(9, 4, tint, 3, (u, a, c, b) => {
      const r = w * (u < 0.72 ? 1 : Math.sqrt(max(0, 1 - ((u - 0.72) / 0.28) ** 1.32)))
      return [x + c * r, y + h * u, z + b * 0.18, u > 0.76 ? violet : tint]
    })
    arch(x, y, z + 0.21, w, h, w * 0.096)
    rib(
      [
        [x, y, z + 0.23],
        [x, y + h * 0.58, z + 0.23],
        [x, y + h * 0.88, z + 0.23, 0.01],
      ],
      w * 0.073,
      milk,
      1,
    )
  }
  function rose(x, y, z, r, n) {
    for (const k of [0.245, 0.86, 1]) {
      grid(n * 5, 5, k === 0.86 ? periwinkle : milk, 1, (u, a, c, b) => {
        const rr = r * (k + 0.024 * c)
        return [x + rr * sin(u * 2 * PI), y + rr * cos(u * 2 * PI), z + r * 0.038 * b]
      })
    }
    for (let j = 0; j < n; j++) {
      const theta = (2 * PI * j) / n
      const p = (u, v, d = 0) => [
        x + r * (sin(theta) * u + cos(theta) * v),
        y + r * (cos(theta) * u - sin(theta) * v),
        z + d * r,
      ]
      const w = 1.87 / n
      for (const s of [-1, 1]) {
        rib(
          [p(0.19, 0), p(0.47, s * w * 0.71), p(0.69, s * w, 0.017), p(0.83, s * w * 0.56), p(0.86, 0)],
          r * 0.0175,
          milk,
          2,
          9,
        )
      }
      grid(6, 5, j % 2 ? blue : violet, 3, (u, a, c, b) =>
        p(0.21 + 0.65 * u, c * sin(PI * u) * w * 0.74, -0.074 + 0.053 * b),
      )
      rib([p(0.22, 0, 0.01), p(0.52, 0, 0.019), p(0.69, 0, 0.02)], r * 0.01, periwinkle, 1, 5)
      rib([p(0.85, 0, 0.01), p(0.92, 0, 0.07), p(1.14, 0, 0).concat(0.01)], r * 0.036, milk, 1, 4)
    }
  }
  // Recessed inner ambulatory, visible through the open entrance.
  for (let i = -4; i <= 4; i++) {
    const h = 16 - 1.28 * abs(i)
    pane(i * 2.7, 1, -4.2 + 0.18 * abs(i), 1.18, h)
    tower(i * 2.7, 1 + h * 0.83, -4.4, 0.5, 12 - abs(i))
  }
  for (let k = 0; k < 4; k++)
    arch(0, 0.54, -k * 0.65, 4.19 - 0.34 * k, 12.16 - 0.53 * k, 0.23 - 0.03 * k, k % 2)
  arch(0, 0.38, 0.04, 4.89, 21.26, 0.28)
  arch(0, 0.38, 0.42, 4.61, 20.68, 0.079)
  rose(0, 15.48, 0.82, 3.36, 12)
  rose(0, 8.8, -1.85, 1.35, 8)
  tower(0, 20.45, -0.51, 0.55, 6.31)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (8.61 + 6.38 * i),
        y = 1.62 + 0.67 * i,
        z = 1.16 + i * 2.02
      const h = 14.76 - 1.48 * i
      tower(x - s * 3.26, y - 0.83, z, 1.01, 22.18 - i * 3.9)
      tower(x - s * 3.26, y - 0.74, z, 0.72, 3.63, -1)
      arch(x, y, z, 3.24, h + 0.48, 0.25)
      arch(x, y, z + 0.19, 2.98, h, 0.092)
      for (let j = -1; j <= 1; j++) {
        const b = h - 5.12 + (j === 0 ? 1.03 : 0)
        pane(x + 1.63 * j, y, z - 0.57, 0.76, b, j === 0 ? violet : blue)
        tower(x + 1.62 * j, y, z - 0.57, 0.34, 3.58 + 0.81 * cos(j * 3.9 + i), -1)
      }
      rose(x, y + h - 3.14, z + 0.26, 1.61, 8)
      for (let j = 0; j < 2; j++) {
        const X = x + s * (j - 0.5) * 2.11
        tower(X, y + h - 1.8, z - 0.47, 0.54, 6.28 - i * 1.31)
      }
      // Flying buttresses with tall cusps over the lower aisle.
      const X = x - s * 3.24
      for (let j = 0; j < 2; j++)
        rib(
          [
            [X, 18.76 - 2.46 * i - 0.79 * j, z],
            [X + 1.54 * s, 17.42 - 2.46 * i - 0.87 * j, z + 0.12],
            [X + 4.56 * s, 16.87 - 2.46 * i - 0.78 * j, z + 1.37],
            [X + 6.42 * s, 15.89 - 2.46 * i - 0.76 * j, z + 2],
          ],
          0.21 - j * 0.13,
          milk,
          1,
          12,
        )
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (4.1 + 0.48 * i),
        z = 2.59 + i * 4.69
      tower(x, 1.76, z, 0.55, 14.7 - i * 0.55)
      tower(x, 1.76, z, 0.42, 2.18, -1)
      // Elevated ribs continue over the queen's path.
      rib(
        [
          [x, 8.2, z],
          [x * 0.77, 11.2, z],
          [x * 0.42, 12.6, z],
          [0, 14.52, z],
        ],
        0.136,
        periwinkle,
        1,
        13,
      )
      rib(
        [
          [x, 9.1, z],
          [x * 0.75, 11.6, z],
          [0, 14.52, z + 4.69],
        ],
        0.099,
        milk,
        1,
        13,
      )
    }
    tower(s * 5.32, 17, 0.6, 0.78, 10.42)
    for (let i = 0; i < 4; i++) tower(s * (3.94 + 0.51 * i), 13, 1.43, 0.26, 8.3 + 0.63 * i)
  }
  rib(
    [
      [0, 14.52, 1],
      [0, 14.52, 8],
      [0, 14.52, 21, 0.02],
    ],
    0.12,
    milk,
    1,
    9,
  )
  for (let j = -7; j <= 7; j++) {
    const x = j * 1.39,
      z = Math.abs(j) > 3 ? 0.54 : -2.77
    const y = 1.38 + Math.abs(j) * 0.06
    const d = 1.76 + 0.81 * cos(j * 3.98) + 0.42 * sin(j * 2.23)
    tower(x, y, z, 0.42, d, -1)
    for (const side of [-1, 1])
      rib(
        [
          [x, y, z],
          [x + side * 0.64, y + 0.76, z],
          [x + side * 0.67, y + 3.62, z, 0.13],
        ],
        0.088,
        periwinkle,
      )
  }
  return mark(finish(), 1, 7.48)
}

export function greatsword(small) {
  const { grid, plume, oval, finish } = atelier(small)
  const edge = 0xb5ddff
  function blade(points, col, band = 0, width = 1) {
    plume(
      points.map(([x, y, z, r, h]) => [x, y, z, r * width, (h ?? r) * width]),
      col,
      band,
      points.length * 3,
      6,
      0,
      [1, 0, 0],
    )
  }
  // A long diamond-section blade, recessed fuller and separate outer edges.
  grid(24, 8, edge, 0, (u, a, c, b) => {
    const w = (0.002 + 0.52 * Math.min(1, u * 3.8)) * (1 + 0.061 * sin(PI * 4 * u) + 0.18 * u)
    return [w * c, 8.76 * u, w * b * 0.47, abs(c) > 0.94 ? milk : abs(c) < 0.32 ? blue : periwinkle]
  })
  for (const s of [-1, 1]) {
    blade(
      [
        [0, 0.06, 0, 0.001],
        [s * 0.57, 2.45, 0, 0.064],
        [s * 0.62, 6.36, 0, 0.09],
        [s * 0.78, 7.8, 0, 0.18],
        [s * 0.5, 8.78, 0, 0.039],
      ],
      milk,
      2,
    )
    for (const v of [-1, 1]) {
      blade(
        [
          [0, 0.39, 0, 0.001],
          [s * 0.12, 2.59, v * 0.18, 0.047],
          [s * 0.16, 6.91, v * 0.22, 0.07],
          [s * 0.41, 7.79, v * 0.28, 0.16],
          [0, 8.54, v * 0.41, 0.124],
        ],
        milk,
        2,
      )
      blade(
        [
          [0, 4.96, v * 0.27, 0.01],
          [s * 0.39, 6.41, v * 0.226, 0.072],
          [s * 0.8, 7.33, v * 0.16, 0.092],
          [s * 0.57, 8.75, v * 0.39, 0.03],
        ],
        violet,
        1,
      )
    }
    for (let j = 0; j < 5; j++) {
      const f = j / 4
      blade(
        [
          [s * 0.22, 8.68, 0, 0.34],
          [s * (0.64 + 0.41 * f), 8.71 - 0.42 * f, 0, 0.37 - 0.12 * f],
          [s * (1.31 + f * 0.46), 9.03 - 1.02 * f, 0, 0.21],
          [s * (2.15 + 0.47 * f), 10.12 - 2.36 * f, 0, 0.004],
        ],
        j % 2 ? edge : periwinkle,
        0,
      )
    }
    blade(
      [
        [0, 8.44, 0, 0.29],
        [s * 1.07, 8.32, 0, 0.27],
        [s * 2.18, 8.59, 0, 0.2],
        [s * 3.03, 9.41, 0, 0.005],
      ],
      milk,
      1,
    )
    blade(
      [
        [0, 8.56, 0.17, 0.24],
        [s * 0.91, 9.17, 0.16, 0.14],
        [s * 0.77, 10.52, 0, 0.003],
      ],
      edge,
      2,
    )
    blade(
      [
        [0, 8.72, 0, 0.22],
        [s * 1.02, 8.03, 0, 0.14],
        [s * 0.91, 6.18, 0, 0.01],
      ],
      edge,
      1,
    )
  }
  blade(
    [
      [0, 8.71, 0, 0.31],
      [0, 9.5, 0, 0.16],
      [0, 11.41, 0, 0.135],
      [0, 11.87, 0, 0.35],
      [0, 12.74, 0, 0.01],
    ],
    periwinkle,
    1,
  )
  for (let j = 0; j < 10; j++) oval(0, 9.41 + j * 0.22, 0, 0.19, 0.081, 0.19, milk, 1, 4)
  for (const v of [-1, 1]) {
    oval(0, 8.62, 0.35 * v, 0.53, 0.88, 0.21, blue, 0, 8)
    oval(0, 8.66, 0.58 * v, 0.31, 0.54, 0.15, milk, 2, 6)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      blade(
        [
          [0, 8.66, v * 0.48, 0.1],
          [0.41 * cos(a), 8.66 + 0.63 * sin(a), v * 0.56, 0.089],
          [1.06 * cos(a), 8.66 + 1.35 * sin(a), v * 0.34, 0.006],
        ],
        milk,
        2,
      )
    }
  }
  return finish()
}

// Thin cantilever of cracked ice with a level top for the toe plant.
export function shelf(small) {
  const { grid, plume, finish } = atelier(small)
  grid(12, 24, periwinkle, 4, (u, a, c, b) => {
    const r =
      (0.89 + 0.069 * cos(a * 7) + 0.109 * sin(a * 5) + 0.054 * cos(a * 11)) *
      (u < 0.48 ? u / 0.48 : u < 0.6 ? 1 : (0.97 * (1 - u)) / 0.4)
    return [
      c * r,
      u < 0.48 ? 0 : -0.64 * (u - 0.48) * (0.84 + 0.61 * sin(9 * a)),
      0.76 * b * r,
      u < 0.48 ? milk : u < 0.6 ? periwinkle : blue,
    ]
  })
  for (let i = 0; i < 15; i++) {
    const a = (2 * PI * i) / 15,
      x = 0.77 * cos(a),
      z = 0.57 * sin(a)
    const d = 0.38 + 0.22 * sin(i * 18.2) + 0.44 * cos(a * 3) ** 4
    plume(
      [
        [x, -0.024, z, 0.085],
        [x * 0.94, -d * 0.21, z, 0.14],
        [x * 0.69, -d, z * 0.87, 0.003],
      ],
      i % 2 ? blue : periwinkle,
      4,
      5,
      6,
    )
    plume(
      [
        [x * 0.15, 0.014, z * 0.1, 0.005],
        [x * 0.4 - z * 0.11, 0.014, z * 0.56, 0.012],
        [x, 0.007, z, 0.002],
      ],
      milk,
      2,
      4,
      4,
    )
  }
  for (let j = 0; j < 14; j++) {
    const x = cos(j * 0.238) * 0.93,
      z = -0.69 * sin(j * 0.238)
    const d = 0.34 + 0.27 * cos(j * 1.3)
    plume(
      [
        [x * 0.88, -0.12, z, 0.061],
        [x, 0.036, z, 0.082],
        [x * 1.33, d, z * 1.39, 0.001],
      ],
      periwinkle,
      4,
      4,
      6,
    )
  }
  return mark(finish(), 2)
}

// The two ranks of pierced lancets spring from the warm side of the line.
// Local X points out of the aisle, local Z runs along it.
export function lancet(small) {
  const { grid, plume, finish } = atelier(small)
  for (const side of [-1, 1]) {
    plume(
      [
        [0, -0.16, 0.56 * side, 0.14],
        [0, 1.23, 0.56 * side, 0.105],
        [0.11, 1.83, 0.38 * side, 0.094],
        [0.22, 2.32, 0, 0.014],
      ],
      milk,
      1,
      10,
      6,
    )
    plume(
      [
        [0, 0, 0.54 * side, 0.21],
        [0.04, 1.22, 0.56 * side, 0.15],
        [0.27, 2.79, 0.55 * side, 0.001],
      ],
      periwinkle,
      4,
      7,
      6,
    )
    plume(
      [
        [0, 0.02, 0.32 * side, 0.082],
        [0, 1.19, 0.28 * side, 0.044],
        [0.12, 1.77, 0, 0.011],
      ],
      milk,
      2,
      8,
      4,
    )
  }
  grid(9, 8, blue, 4, (u, a, c, b) => [
    0.12 + 0.13 * b + u * u * 0.21,
    2.31 * u,
    (0.49 - 0.46 * u ** 5) * c,
    u > 0.74 ? periwinkle : blue,
  ])
  plume(
    [
      [0, -0.03, 0, 0.18],
      [0, 0.88, 0, 0.077],
      [0.19, 1.98, 0, 0.001],
    ],
    violet,
    1,
    7,
    5,
  )
  return finish()
}
