import { clamp, lerp, smooth } from '../combat.js'
const { sin, cos, hypot, atan2 } = Math
export const regions = [
  {
    name: 'Larkspur Downs',
    x: 4,
    z: 103,
    base: 7,
    soil: 0x87b956,
    leaf: 0x87bd43,
    rock: 0x899074,
    sky: 0xffefd8,
    sound: 'meadow',
    packs: ['briarhog', 'puffcap'],
  },
  {
    name: 'Petalwater Vale',
    x: -109,
    z: 6,
    base: 2,
    soil: 0x57ae8b,
    leaf: 0xff92ae,
    rock: 0x767398,
    sky: 0xffc9e5,
    sound: 'rapids',
    packs: ['puffcap', 'iceclaw'],
  },
  {
    name: 'Rimeglass Pass',
    x: -68,
    z: -101,
    base: 27,
    soil: 0xd6edf5,
    leaf: 0x6fcacf,
    rock: 0x597594,
    sky: 0xc3edff,
    sound: 'pine',
    packs: ['iceclaw', 'briarhog'],
  },
  {
    name: 'Saffron Rift',
    x: 112,
    z: 17,
    base: 10,
    soil: 0xe49954,
    leaf: 0xd95527,
    rock: 0xa85339,
    sky: 0xffc688,
    sound: 'basalt',
    packs: ['cinderfin', 'briarhog'],
  },
  {
    name: 'Choir of Storms',
    x: 62,
    z: -95,
    base: 20,
    soil: 0x8899bc,
    leaf: 0x9584e2,
    rock: 0x575374,
    sky: 0xc5bdff,
    sound: 'bells',
    packs: ['cinderfin', 'puffcap'],
  },
]
export const radius = (x, z) => {
  const a = atan2(z, x)
  return 191 + 8 * sin(a * 5) + 6 * cos(a * 9)
}
export const dist = (x, z, o) => hypot(x - o.x, z - o.z)
export function regionAt(x, z) {
  let best = Infinity,
    id = 0
  for (let i = 0; i < regions.length; i++) {
    let d = dist(x, z, regions[i])
    if (d < best) {
      best = d
      id = i
    }
  }
  return id
}
export const altar = { x: 48, z: -101 }
export const shrines = [
  [0, 112],
  [-106, 18],
  [-75, -94],
  [104, 28],
  [48, -76],
].map(([x, z], i) => ({ x, z, i }))
// Loops deliberately share junctions. A gently bowed track joins each pair of waypoints.
const routes = [
  [
    [0, 152],
    [0, 112],
    [-4, 77],
    [-38, 63],
    [-89, 55],
    [-106, 18],
    [-128, -18],
    [-117, -58],
    [-75, -94],
    [-40, -128],
    [2, -108],
    [48, -101],
    [99, -107],
    [134, -57],
    [104, -14],
    [104, 28],
    [86, 79],
    [44, 110],
    [0, 112],
  ],
  [
    [-4, 77],
    [10, 43],
    [-7, 6],
    [-51, -6],
    [-106, 18],
  ],
  [
    [-75, -94],
    [-49, -51],
    [-7, 6],
    [27, -33],
    [48, -76],
    [48, -101],
  ],
  [
    [-7, 6],
    [52, 10],
    [104, 28],
    [151, 31],
  ],
  [
    [27, -33],
    [74, -42],
    [104, -14],
  ],
  [
    [-38, 63],
    [-51, -6],
    [-49, -51],
  ],
  [
    [10, 43],
    [86, 79],
  ],
]
export const paths = []
for (const line of routes) {
  let p
  for (let j = 1; j < line.length; j++) {
    const [x, z] = line[j - 1],
      [a, b] = line[j],
      l = hypot(a - x, b - z)
    for (let i = 0; i <= 10; i++) {
      const u = i / 10,
        k = sin(Math.PI * u) * 0.11 * (j % 2 ? 1 : -1)
      const next = [lerp(x, a, u) + (b - z) * k, lerp(z, b, u) - (a - x) * k]
      if (i) paths.push([...p, ...next])
      p = next
    }
  }
}
export const camps = [
  [
    [-4, 93],
    [17, 61],
    [-41, 74],
    [-73, 107],
    [41, 104],
    [74, 78],
    [2, 135],
    [26, 30],
  ],
  [
    [-105, 0],
    [-91, 54],
    [-139, 38],
    [-135, -31],
    [-70, 0],
    [-51, 38],
    [-156, 4],
  ],
  [
    [-94, -97],
    [-110, -63],
    [-48, -54],
    [-37, -131],
    [-7, -83],
    [-86, -137],
    [-74, -32],
  ],
  [
    [117, 15],
    [75, 1],
    [137, -41],
    [124, 78],
    [152, 45],
    [90, -39],
    [56, 55],
  ],
  [
    [17, -49],
    [82, -95],
    [41, -146],
    [106, -107],
    [54, -50],
    [2, -114],
    [-10, -13],
  ],
]
export const landmarks = [
  ['windmill', -17, 82, 15, 0.48, 3.4],
  ['windmill', 49, 94, 11, -0.85, 2.5],
  ['windmill', -64, 118, 10, 1.2, 2.3],
  ['spire', -126, 13, 25, 1.1, 4],
  ['spire', -110, -42, 17, 0.62, 3],
  ['spire', -88, -119, 30, 1, 5],
  ['spire', 48, -132, 39, 0, 6],
  ['spire', 25, -121, 18, 0.52, 3],
  ['spire', 71, -121, 18, -0.52, 3],
  ['arcade', -2, 66, 12, -0.25, 0],
  ['arcade', -54, -57, 10, -0.6, 0],
  ['arcade', 105, -6, 16, 0, 0],
  ['arcade', 48, -65, 15, 0, 0],
  ['arcade', -31, 7, 10, 1.1, 0],
  ['arcade', 145, 16, 11, -1.2, 0],
  ['gate', -105, 29, 8, 0, 0],
  ['gate', -107, 38, 7.4, -0.14, 0],
  ['gate', -109, 46, 7, -0.3, 0],
  ['gate', -74, -84, 10, 0, 0],
  ['gate', 48, -80, 11, 0, 0],
  ['gate', 0, 118, 8, 0, 0],
]
// A baked one metre lattice is shared by navigation, material blending, the atlas and combat decals.
const N = 433,
  H = 216,
  grid = new Float32Array(N * N),
  trail = new Float32Array(N * N).fill(12)
for (const [x, z, a, b] of paths) {
  const dx = a - x,
    dz = b - z
  for (let i = Math.floor(Math.min(x, a)) - 8; i < Math.max(x, a) + 9; i++)
    for (let j = Math.floor(Math.min(z, b)) - 8; j < Math.max(z, b) + 9; j++) {
      const t = clamp(((i - x) * dx + (j - z) * dz) / (dx * dx + dz * dz)),
        index = (j + H) * N + i + H
      trail[index] = Math.min(trail[index], hypot(i - x - dx * t, j - z - dz * t))
    }
}
export const weights = new Float32Array(N * N * 5)
export const lakes = [
  [-110, -12, 23, 14],
  [-74, 27, 21, 15],
  [-144, 15, 14, 12],
  [-12, 47, 13, 9],
  [-79, -79, 16, 9],
]
for (let z = -H; z <= H; z++)
  for (let x = -H; x <= H; x++) {
    const id = (z + H) * N + x + H,
      r = hypot(x, z),
      rim = radius(x, z)
    let sum = 0,
      y = 0
    for (let i = 0; i < 5; i++) {
      const zone = regions[i],
        d = dist(x + 6 * sin(z * 0.07), z + 6 * sin(x * 0.06), zone)
      const w = 1 / (1 + (d / 63) ** 7)
      sum += w
      y += w * zone.base
      weights[5 * id + i] = w
    }
    y /= sum
    for (let i = 0; i < 5; i++) weights[id * 5 + i] /= sum
    const road = smooth(2, 9, trail[id])
    y +=
      2.3 * sin(0.047 * x + 0.023 * z) +
      1.5 * cos(z * 0.09) +
      sin(x * 0.094 + cos(z * 0.12)) +
      (0.27 + 0.73 * road) * (0.63 * sin(0.21 * x) * sin(0.26 * z) + 0.23 * cos(0.38 * z + 0.34 * x))
    // Volcanic mesas, a central saddle and a raised altar.
    for (const [a, b, w, h] of [
      [-20, -32, 24, 12],
      [43, 74, 24, 9],
      [128, 44, 21, 14],
      [71, 24, 18, 10],
      [116, -59, 21, 13],
      [-145, -79, 26, 16],
      [-16, -107, 23, 14],
      [-90, 86, 21, 9],
      [-53, -24, 18, 10],
      [6, 1, 27, 6],
    ])
      y += h * (1 - smooth(0.24, 1, hypot(x - a, z - b) / w))
    y = lerp(y, 21, 1 - smooth(22, 40, dist(x, z, altar)))
    for (let i = 0; i < lakes.length; i++) {
      const [a, b, w, h] = lakes[i],
        d = hypot((x - a) / w, (z - b) / h) + 0.054 * sin(x * 0.42 + z * 0.12)
      y = lerp(
        y,
        [1, 1, 1, 6, 23][i] - 0.3 + 0.57 * smooth(0.62, 1, d) + 0.6 * (1 - road),
        1 - smooth(0.92, 1.62, d),
      )
    }
    grid[id] = y - 7 * smooth(rim - 1, rim + 10, r)
  }
// Level a gentle foundation pad under solid buildings so sloped hills never clip into walls or float a corner.
for (const [name, lx, lz, lh] of landmarks) {
  if (name !== 'spire' && name !== 'windmill') continue
  const cy = grid[(Math.round(lz) + H) * N + Math.round(lx) + H]
  const inner = lh * (name === 'spire' ? 0.38 : 0.42),
    outer = inner + Math.max(6, lh * 0.28)
  const r = Math.ceil(outer)
  for (let z = Math.max(-H, Math.floor(lz) - r); z <= Math.min(H, Math.ceil(lz) + r); z++)
    for (let x = Math.max(-H, Math.floor(lx) - r); x <= Math.min(H, Math.ceil(lx) + r); x++) {
      const d = hypot(x - lx, z - lz)
      if (d >= outer) continue
      const id = (z + H) * N + x + H
      grid[id] = lerp(grid[id], cy, 1 - smooth(inner, outer, d))
    }
}
function sample(g, x, z) {
  const u = clamp(x + H, 0, N - 1.001),
    v = clamp(z + H, 0, N - 1.001),
    a = u | 0,
    b = v | 0,
    i = b * N + a
  return lerp(lerp(g[i], g[i + 1], u - a), lerp(g[i + N], g[i + N + 1], u - a), v - b)
}
export const height = (x, z) => sample(grid, x, z)
// The rendered grid splits each square along the (0,0) to (1,1) diagonal.
// Use the actual triangles for stationary, wide contacts on uneven ground.
export function terrainY(x, z) {
  const u = clamp(x + H, 0, N - 1.001),
    v = clamp(z + H, 0, N - 1.001),
    a = u | 0,
    b = v | 0,
    i = b * N + a,
    dx = u - a,
    dz = v - b
  return (
    grid[i] * (1 - Math.max(dx, dz)) +
    grid[i + N + 1] * Math.min(dx, dz) +
    (dx > dz ? grid[i + 1] * (dx - dz) : grid[i + N] * (dz - dx))
  )
}
export const roadAt = (x, z) => sample(trail, x, z)
export const blendAt = (x, z) => 5 * ((Math.round(z) + H) * N + Math.round(x) + H)
export const inside = (x, z) => hypot(x, z) < radius(x, z) - 2
export const waterAt = (x, z) =>
  lakes.some(
    ([a, b, w, h], i) => hypot((x - a) / w, (z - b) / h) < 1.2 && height(x, z) < [1, 1, 1, 6, 23][i],
  )
// Two-way updrafts connect roads across the ridges. The player can break away before the end.
export const winds = []
for (const [[x, z], [a, b]] of [
  [
    [-9, 65],
    [-85, 46],
  ],
  [
    [7, 70],
    [78, 74],
  ],
  [
    [-50, -6],
    [-49, -49],
  ],
  [
    [105, 2],
    [74, -51],
  ],
  [
    [-36, -122],
    [36, -78],
  ],
]) {
  winds.push({ x, z, a, b }, { x: a, z: b, a: x, b: z })
}
