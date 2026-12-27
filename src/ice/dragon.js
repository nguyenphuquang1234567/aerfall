// Modelling space faces +Z. The head and jaw are rigid. The plated throat,
// trunk and tail share a continuous chain. Limbs and wing spars have their
// own pivots, so the feet can stay put when the neck strikes.
import { atelier } from './enamel'
import { rng, TAU } from '../mesh'
import { smooth as s, lerp } from '../combat'
const { sin, cos, PI, abs, max, min } = Math
import { links, length, joints } from './dragonRig.js'
export { links, length, joints }
const ice = 0xc6e3ff,
  light = 0xe2f1ff,
  pearl = 0xabcff7,
  sky = 0x709edd,
  cobalt = 0x477ac2,
  ink = 0x233d75,
  deep = 0x081939,
  blue = 0x1aadfa,
  white = 0xfffeff
// 5 is blue armour, 6 is the cut crest, 7 is the throat's inner light,
// 8 is an eye and 9 is the deep interior between the teeth.
export function dragonBody(small) {
  const { grid: G, plume: P, oval: O, finish } = atelier(small)
  const rand = rng(233648)
  const { skull, jaw, chain } = joints
  // Interpolate a section table [length, half width, bottom, top].
  function profile(table, u) {
    let i = 0
    while (i < table.length - 2 && u > table[i + 1][0]) i++
    const a = table[i],
      b = table[i + 1],
      k = (u - a[0]) / (b[0] - a[0])
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]
  }
  const sections = [
    [0, 0.41, 0.424, 0],
    [0.071, 0.462, 0.45, 0],
    [0.176, 0.702, 0.795, 0],
    [0.239, 1.023, 1.158, 0],
    [0.29, 1.092, 1.219, 0],
    [0.353, 0.858, 0.964, 0],
    [0.41, 0.809, 0.83, 0],
    [0.48, 0.635, 0.65, 0],
    [0.61, 0.48, 0.461, 0],
    [0.751, 0.346, 0.353, 0],
    [0.908, 0.201, 0.184, 0],
    [1, 0.003, 0.003, 0],
  ]
  const crown = [
    [-0.9, 0.014, 0.15, 0.18],
    [-0.59, 0.47, -0.25, 0.49],
    [-0.18, 0.66, -0.33, 0.68],
    [0.29, 0.637, -0.23, 0.594],
    [0.68, 0.51, -0.158, 0.395],
    [1.12, 0.411, -0.12, 0.264],
    [1.45, 0.327, -0.125, 0.267],
    [1.64, 0.204, -0.16, 0.195],
    [1.75, 0.01, -0.206, -0.152],
  ]
  const chin = [
    [0.02, 0.08, -0.29, -0.167],
    [0.29, 0.47, -0.44, -0.137],
    [0.74, 0.433, -0.424, -0.176],
    [1.32, 0.316, -0.372, -0.17],
    [1.59, 0.209, -0.323, -0.147],
    [1.72, 0.014, -0.39, -0.309],
  ]
  function face(table, id, col) {
    G(
      33,
      16,
      col,
      5,
      (u, a, c, b) => {
        const z = lerp(table[0][0], table.at(-1)[0], u)
        const [w, low, high] = profile(table, z)
        const y = lerp(low, high, 0.5 + 0.5 * Math.sign(b) * abs(b) ** 0.76)
        return [w * c, y, z, b < -0.64 ? sky : col]
      },
      id,
    )
  }
  face(crown, skull, ice)
  face(chin, jaw, pearl)
  O(0, -0.14, 0.93, 0.396, 0.046, 0.76, deep, 9, 12)
  O(0, -0.174, 0.89, 0.356, 0.061, 0.761, 0x20386b, 9, 12, jaw)
  O(0, -0.164, 0.68, 0.236, 0.087, 0.53, 0x207cca, 7, 10, jaw)
  O(0, -0.092, 0.31, 0.234, 0.096, 0.21, deep, 9, 10)
  // A ridge made of overlapping kite-shaped plates, never a round snout.
  for (let i = 0; i < 9; i++) {
    const z = 1.69 - 0.221 * i
    const w = 0.19 + 0.21 * s(0.0, 0.86, i / 8)
    P(
      [
        [0, profile(crown, z)[2] - 0.04, z, 0.008],
        [0, profile(crown, z - 0.143)[2] + 0.042, z - 0.143, w, 0.071],
        [0, profile(crown, z - 0.29)[2] + 0.052 + i * 0.013, z - 0.29, 0.001],
      ],
      i % 2 ? pearl : ice,
      6,
      6,
      6,
    )
  }
  P(
    [
      [0, 0.39, 0.81, 0.016],
      [0, 0.66, 0.17, 0.267, 0.157],
      [0, 0.89, -0.31, 0.182],
      [0, 1.33, -0.82, 0.001],
    ],
    ice,
    6,
    13,
    7,
  )
  for (const side of [-1, 1]) {
    const line = (pts, col, band = 5, n = 10, m = 7, id = skull, axis = [0, 1, 0]) =>
      P(
        pts.map(([x, ...q]) => [side * x, ...q]),
        col,
        band,
        n,
        m,
        id,
        axis,
      )
    // Paired plates overlap the side of the throat and turn into a
    // collar of curved barbs over the shoulders.
    for (let k = 0; k < 16; k++) {
      const f = 0.038 + k * 0.0163
      const [w, h] = profile(sections, f)
      const z = -f * length
      line(
        [
          [w * 0.38, -h * 0.81, z + 0.29, 0.023],
          [w * 0.68, -h * 0.79, z + 0.087, 0.168, 0.115],
          [w * 0.881, -h * 0.56, z - 0.095, 0.196, 0.141],
          [w * 1.157, -h * 0.54, z - 0.58, 0.003],
        ],
        k % 3 ? pearl : sky,
        6,
        9,
        6,
        chain,
      )
      line(
        [
          [w * 0.49, 0.12, z + 0.26, 0.05],
          [w * 0.864, 0.29, z + 0.043, 0.23],
          [w * 1.21, 0.43, z - 0.261, 0.113],
          [w * 1.335, 0.64, z - 0.646, 0.001],
        ],
        k % 2 ? sky : ice,
        6,
        9,
        6,
        chain,
      )
    }
    // The Solstice dragon carries two streaming barbels, a swept
    // fork on the crown, and a translucent mane behind the gills.
    for (let i = 0; i < 2; i++) {
      const d = i ? 0.53 : 1
      line(
        [
          [0.32, 0.047, 1.39, 0.036 * d],
          [0.53, 0.089, 1.57, 0.029 * d],
          [0.88, 0.11 - 0.27 * i, 1.48, 0.025 * d],
          [1.14 - 0.21 * i, -0.235 - 0.27 * i, 1.21, 0.019 * d],
          [1.3, -0.73 - 0.09 * i, 0.56, 0.016 * d],
          [1.44 + 0.11 * i, -0.82, -0.23, 0.013 * d],
          [1.66, -0.59 + 0.22 * i, -0.94 - 0.22 * i, 0.011 * d],
          [1.48, -0.36 + 0.35 * i, -1.75 - 0.39 * i, 0.001],
        ],
        light,
        10,
        44,
        5,
      )
    }
    line(
      [
        [0.5, 0.68, -0.26, 0.12],
        [0.73, 1.13, -0.59, 0.104],
        [1.14, 1.41, -0.63, 0.063],
        [1.48, 1.72, -0.97, 0.001],
      ],
      ice,
      11,
      13,
      6,
    )
    for (let j = 0; j < 7; j++) {
      const q = j / 6,
        split = 0.66 + 0.17 * cos(9.14 * j) + 0.11 * sin(6.1 * j)
      line(
        [
          [0.4, 0.39 - 0.68 * q, 0.12, 0.007],
          [0.68, 0.61 - 0.89 * q, -0.59, 0.132, 0.048],
          [0.95 + 0.23 * q, 1.01 - 1.41 * q, -1.37, 0.198, 0.047],
          [1.07 + 0.24 * sin(4 * q), 1.12 - 1.82 * q, -1.78 + 0.54 * q, 0.092, 0.026],
          [
            1.08 + 0.32 * q + 0.19 * sin(11 * j),
            1.28 - 1.72 * q + 0.13 * sin(14 * q),
            -1.52 - 1.78 * split + 0.7 * q,
            0.002,
          ],
        ],
        j % 2 ? pearl : sky,
        10,
        22,
        6,
      )
    }
    // Amethyst-black orbit, cyan iris and a needle of white in the lid.
    const slit = (width, col, b, offset) => {
      const x = 0.545 + offset
      line(
        [
          [x - 0.12, 0.054, 1.031, 0.006],
          [x - 0.018, 0.126, 0.781, width, 0.6 * width],
          [x + 0.059, 0.19, 0.548, 0.955 * width, 0.57 * width],
          [x + 0.087, 0.284, 0.291, 0.002],
        ],
        col,
        b,
        14,
        8,
      )
    }
    slit(0.164, deep, 9, 0)
    slit(0.097, 0x0fe2ff, 8, 0.043)
    slit(0.042, white, 8, 0.076)
    line(
      [
        [0.366, 0.182, 1.07, 0.01],
        [0.49, 0.283, 0.793, 0.106, 0.147],
        [0.552, 0.394, 0.41, 0.159, 0.217],
        [0.856, 0.648, -0.492, 0.025],
        [0.913, 0.725, -0.62, 0.002],
      ],
      ice,
      6,
    )
    line(
      [
        [0.426, 0.01, 1.12, 0.001],
        [0.53, -0.02, 0.73, 0.073],
        [0.678, 0.038, 0.395, 0.131],
        [1.03, 0.11, -0.54, 0.001],
      ],
      sky,
      5,
    )
    line(
      [
        [0.21, 0.09, 1.633, 0.008],
        [0.278, 0.121, 1.554, 0.039],
        [0.34, 0.193, 1.314, 0.002],
      ],
      deep,
      9,
      9,
    )
    line(
      [
        [0.205, 0.184, 1.658, 0.004],
        [0.282, 0.221, 1.452, 0.061],
        [0.357, 0.292, 1.151, 0.001],
      ],
      light,
      6,
    )
    // A separate swept horn, two staggered ranks of cheek vanes, a beard.
    line(
      [
        [0.295, 0.27, 0.21, 0.14],
        [0.45, 0.593, -0.12, 0.222],
        [0.69, 0.973, -0.57, 0.166],
        [0.926, 1.52, -0.96, 0.091],
        [0.983, 1.94, -1.18, 0.001],
      ],
      light,
      6,
      20,
      8,
    )
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        x = 0.31 + 0.32 * sin(PI * t),
        y = 0.56 - 0.99 * t
      const sweep = 0.69 + 0.86 * sin(PI * t) + 0.31 * sin(17 * t)
      line(
        [
          [x * 0.76, y, 0.23, 0.014],
          [x, y + 0.09, 0.01, 0.176, 0.195],
          [x + 0.23, y + 0.235 - 0.44 * t, -0.57, 0.136, 0.159],
          [x + 0.435 + 0.18 * sin(i * 4), y + 0.647 - 1.42 * t, -sweep, 0.001],
        ],
        i % 3 === 1 ? pearl : i > 6 ? sky : ice,
        6,
        10,
        6,
      )
      if (i < 6)
        line(
          [
            [x - 0.15, y, -0.24, 0.045],
            [x + 0.063, y + 0.13, -0.64, 0.168],
            [x + 0.41, y + 0.48 - t * 0.69, -1.61 + 0.2 * sin(i * 3.82), 0.002],
          ],
          i % 2 ? pearl : sky,
          6,
          8,
          6,
        )
    }
    for (let j = 0; j < 15; j++) {
      const z = 1.601 - j * 0.085,
        x = profile(crown, z)[0] * 0.852
      const H = j === 3 || j === 10 ? 0.19 : 0.041 + 0.052 * rand()
      const w = 0.03 + 0.062 * H
      line(
        [
          [x, -0.085, z, w],
          [x, -0.145, z, w * 0.93],
          [x - 0.034, -0.153 - H, z - 0.036, 0.0005],
        ],
        white,
        6,
        5,
        5,
      )
      line(
        [
          [x * 0.89, -0.255, z, w],
          [x * 0.89, -0.181, z, w * 0.9],
          [x * 0.84, -0.19 + 0.61 * H, z - 0.051, 0.001],
        ],
        ice,
        6,
        5,
        5,
        jaw,
      )
    }
    for (let j = 0; j < 5; j++) {
      const z = 1.51 - j * 0.244
      const x = profile(chin, z)[0] * 0.74
      line(
        [
          [x, -0.22, z, 0.034],
          [x, -0.339, z - 0.015, 0.087],
          [x + 0.029, -0.492, z - 0.116, 0.001],
        ],
        pearl,
        6,
        6,
        5,
        jaw,
      )
    }
  }
  // Paired blade fins follow the same interpolated frames as the scales.
  for (const sign of [-1, 1]) {
    for (let k = 0; k < 34; k++) {
      const f = 0.065 + 0.0258 * k
      const [w, h] = profile(sections, f)
      const d = 0.81 + 0.25 * sin(k * 2.21) - 0.39 * f
      const z = -length * f
      P(
        [
          [sign * w * 0.69, 0.42 * h, z, 0.021],
          [sign * w, 0.72 * h, z - 0.06, 0.118 * d, 0.151 * d],
          [sign * (w + 0.23 * d), 0.9 * h + 0.21 * d, z - 0.43, 0.137 * d, 0.089 * d],
          [sign * (w + 0.46 * d), h + 0.46 * d, z - 1.11 * d, 0.002],
        ],
        k % 3 ? sky : pearl,
        11,
        9,
        5,
        chain,
      )
    }
  }
  // Section coordinates are measured down the spine. Keep unscaled height
  // in Z for the vertex shader to interpolate neighbouring skeletal frames.
  G(
    171,
    28,
    cobalt,
    5,
    (u, a, c, b) => {
      const [w, h] = profile(sections, u)
      return [w * c, h * b, -u * length, b < -0.55 ? 0x2677b7 : ink]
    },
    chain,
  )
  // Individual overlapping scales. The free edge of each scute sits on
  // top of its neighbour. Leave the ventral strip open for the bright keel.
  let f = 0
  const rows = small ? 13 : 19
  while (f < 0.979) {
    const [r, h] = profile(sections, f),
      df = (0.11 + 0.201 * r) / length
    for (let j = 0; j < rows; j++) {
      const a = ((j + 0.45) * TAU) / rows
      if (sin(a) < -0.79) continue
      const u0 = f + (j % 2) * 0.48 * df,
        glint = rand()
      G(
        6,
        6,
        glint < 0.3 ? sky : pearl,
        5,
        (u, t, c, b) => {
          const at = min(0.999, u0 + u * df * 1.65)
          const [w, h] = profile(sections, at)
          const width = (0.6 + 0.4 * sin(PI * u)) * (1 - u ** 4)
          const angle = a + (3.93 / rows) * c * width
          const raised = 0.988 + 0.134 * u + 0.068 * b * width
          return [
            raised * w * cos(angle),
            raised * h * sin(angle),
            -length * at,
            u < 0.17 ? cobalt : undefined,
          ]
        },
        chain,
      )
    }
    // Interlocking ventral plates are brighter just under the jaw.
    G(
      6,
      18,
      sky,
      5,
      (u, a, c, b, v) => {
        const b1 = v * 2 - 1
        const at = min(0.999, f + df * (0.56 * abs(b1) + u * 1.32))
        const [w, h] = profile(sections, at)
        const q = b1 * 0.995
        return [
          w * sin(q) * (1.03 + 0.054 * u),
          -h * cos(q) * (1.025 + 0.107 * u),
          -length * at,
          u > 0.89 ? light : f < 0.31 ? blue : sky,
          f < 0.304 && abs(b1) < 0.59 ? 7 : 5,
        ]
      },
      chain,
      false,
    )
    const spike = (0.36 + 0.88 * r) * (1 - 0.52 * s(0.09, 0.24, f)) * (1 + 0.12 * rand())
    P(
      [
        [0, 0.81 * h, -length * f, 0.151 * r],
        [0, h + 0.16 * spike, -length * f - 0.013, 0.19 * r, 0.26 * r],
        [0, h + 0.77 * spike, -length * f - 0.37 * spike, 0.089 * r, 0.106 * r],
        [0, h + 0.93 * spike, -length * f - 0.74 * spike, 0.001],
      ],
      ice,
      6,
      7,
      6,
      chain,
    )
    f += df
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const u = 0.917 + j * 0.012
      P(
        [
          [0, 0, -length * u, 0.01],
          [side * 0.19, 0.124, -length * u - 0.21, 0.097],
          [side * (0.29 - 0.022 * j), 0.32, -length * u - 0.61, 0.002],
        ],
        pearl,
        6,
        7,
        6,
        chain,
      )
    }
    // Forelegs fold against the chest before release. Hind feet are
    // independent of the rocking hips, with the hocks reaching back.
    const i = side > 0 ? 1 : 0
    for (const hind of [true, false]) {
      const joint = hind ? joints.haunch + i : joints.arm + i
      const hand = hind ? joints.foot + i : joints.hand + i
      const limb = (points, col, band = 5, n = 14, m = 10, id = joint) =>
        P(
          points.map(([x, ...q]) => [side * x, ...q]),
          col,
          band,
          n,
          m,
          id,
        )
      if (hind) {
        limb(
          [
            [-0.16, 0.36, 0, 0.18],
            [0.16, 0.042, 0.08, 0.605],
            [0.42, -0.41, 0.38, 0.54],
            [0.5, -0.77, 0.61, 0.39],
            [0.61, -1.15, -0.02, 0.28],
            [0.6, -1.42, -0.27, 0.216],
            [0.59, -1.71, 0.237, 0.227],
          ],
          sky,
          5,
          29,
          13,
        )
      } else {
        limb(
          [
            [-0.25, 0.19, 0, 0.39],
            [0, 0, 0, 0.557],
            [0.41, -0.35, -0.28, 0.33],
            [0.73, -0.85, -0.11, 0.244],
            [0.76, -1.01, 0.35, 0.316],
            [0.74, -1.23, 0.99, 0.188],
          ],
          sky,
          5,
          22,
          11,
        )
      }
      for (let j = 0; j < 6; j++) {
        const h = j / 6
        limb(
          [
            [0.02, -0.42 * h, 0.5 - 0.41 * h, 0.011],
            [0.34 + h * 0.26, 0.17 - 0.73 * h, 0.161 - 0.225 * h, 0.246, 0.198],
            [0.54 + 0.39 * h, 0.43 - 0.89 * h, -0.61, 0.005],
          ],
          j % 2 ? sky : pearl,
          6,
          8,
          7,
        )
        if (!hind)
          limb(
            [
              [0.526, -1.036, 0.91 - 0.151 * j, 0.031],
              [0.968, -1.04 + 0.031 * j, 0.76 - 0.142 * j, 0.127],
              [1.09, -0.72, 0.33 - 0.152 * j, 0.001],
            ],
            pearl,
            5,
            7,
            6,
          )
      }
      O(0, 0, 0, 0.35, 0.214, 0.363, sky, 5, 10, hand)
      for (let k = 0; k < 4; k++) {
        const x = k * 0.159 - 0.237,
          z = 0.388 - 0.46 * abs(x)
        limb(
          [
            [x, -0.008, -0.1, 0.077],
            [x * 1.27, 0.021, z * 0.69, 0.144],
            [x * 1.52, -0.014, z + 0.06, 0.118],
          ],
          sky,
          5,
          9,
          7,
          hand,
        )
        limb(
          [
            [x * 1.5, 0.047, z, 0.102],
            [x * 1.6, 0.019, z + 0.162, 0.093],
            [x * 1.92, -0.173, z + 0.347, 0.002],
          ],
          light,
          6,
          7,
          6,
          hand,
        )
      }
    }
    const wing = joints.wing + i
    const sail = (pts, col, b = 5, n = 15, m = 8) =>
      P(
        pts.map(([x, ...p]) => [side * x, ...p]),
        col,
        b,
        n,
        m,
        wing,
        [0, 0, 1],
      )
    sail(
      [
        [-0.28, -0.168, 0, 0.41],
        [0.54, 0.219, 0.026, 0.316],
        [1.31, 0.491, -0.08, 0.237],
        [1.995, 1.445, -0.331, 0.164],
        [2.35, 1.66, -0.317, 0.27],
        [2.89, 1.72, -0.4, 0.031],
      ],
      ice,
    )
    // Long primary flight feathers are solid double-bevel blades. Their
    // barbs alternate in depth, with two smaller rows covering the joints.
    function feather(x, y, z, X, Y, Z, width, col) {
      const dx = X - x,
        dy = Y - y,
        D = Math.hypot(dx, dy) || 1
      G(
        14,
        8,
        col,
        6,
        (u, a, c, b) => {
          const bend = 0.174 * sin(PI * u)
          const w =
            width *
            (0.44 + 0.58 * sin(PI * u ** 0.64)) *
            (1 - u ** 3.52) *
            (1 - 0.11 * max(0, sin(27 * u)) ** 4)
          const across = c * w
          return [
            side * (x + dx * u - (across * dy) / D),
            y + dy * u + (across * dx) / D - bend,
            z + (Z - z) * u + 0.137 * sin(u * PI) + b * w * 0.421,
            u > 0.816 ? light : abs(c) < 0.05 ? ice : abs(c) > 0.86 ? cobalt : undefined,
          ]
        },
        wing,
      )
    }
    for (let row = 0; row < 3; row++) {
      const n = 14 - row * 2
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1)
        const spread = 0.021 + 1.49 * u + 0.051 * sin(j * 3.4) - 0.065 * row
        const d = (5.17 - 0.76 * u - 1.22 * u * u + 0.51 * sin(j * 2.86 + 0.84 * row)) * (1 - row * 0.284)
        const x = 2.26 - 0.68 * u,
          y = 1.59 - 0.55 * u,
          z = -0.35 + 0.181 * row - 0.27 * u
        feather(
          x,
          y,
          z,
          x + d * cos(spread - 0.417),
          y - d * sin(spread - 0.417),
          z - 0.75 + 0.17 * cos(7 * u),
          (0.318 + 0.083 * rand()) * (1 - 0.17 * row),
          row === 1 ? sky : j % 3 ? pearl : ice,
        )
      }
    }
    for (let j = 0; j < 13; j++) {
      const u = j / 12
      feather(
        0.24 + 1.956 * u,
        0.13 + 1.45 * u * u,
        0.06 - 0.321 * u,
        0.86 + 2.71 * u,
        -1.01 - 1.21 * u + 0.37 * rand(),
        -0.89,
        0.324,
        j % 2 ? sky : pearl,
      )
    }
    for (let k = 0; k < 8; k++) {
      const x = 1.71 + 0.11 * k,
        y = 1.21 + 0.4 * sin((PI * k) / 8)
      sail(
        [
          [x - 0.36, y - 0.31, -0.143, 0.038],
          [x, y, -0.117, 0.16],
          [x + 0.36, 0.44 + y, -0.25, 0.009],
        ],
        k % 2 ? ice : pearl,
        6,
        8,
        6,
      )
    }
  }
  return finish()
}
