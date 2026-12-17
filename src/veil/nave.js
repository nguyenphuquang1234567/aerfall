import * as T from 'three'
import { rng } from '../mesh'
const { PI, sin, cos } = Math,
  tau = 2 * PI

// One radial chapel, repeated around the court. Sections have their own
// centre of mass, so the masonry separates along joints when it falls.
export function workshop() {
  const positions = [],
    stamps = [],
    centre = [],
    indices = []
  const rand = rng(827)
  function tile(points, rows, cols, kind, pivot, seed = rand()) {
    const start = positions.length / 3
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const q = start + i * (cols + 1) + j
        positions.push(...points[j + (cols + 1) * i])
        centre.push(...pivot)
        stamps.push(kind, seed, j / cols, i / rows)
        if (i && j) indices.push(q - cols - 2, q - 1, q, q - cols - 2, q, q - cols - 1)
      }
  }
  // Tapered, stepped stonework and cast-metal profiles. All profiles
  // revolve around the local vertical axis. Include the mouth's interior.
  function cast(x, z, profile, n, kind, flute = 0) {
    if (kind === 5 || kind === 6) {
      // Cast with radial seams. The angular sections become rigid
      // chunks of bronze at impact, preserving their original curvature.
      for (let part = 0; part < 12; part++) {
        const points = [],
          k = Math.ceil(n / 12)
        for (const [y, r] of profile)
          for (let j = 0; j <= k; j++) {
            const a = (tau * (part + j / k)) / 12
            points.push([r * cos(a), y, r * sin(a)])
          }
        const a = (tau * (part + 0.5)) / 12
        tile(
          points,
          profile.length - 1,
          k,
          kind,
          [2 * cos(a), 2, 2 * sin(a)],
          0.5 + 0.5 * sin(12.3 + 33.68 * part),
        )
      }
      return
    }
    const points = []
    for (const [y, r] of profile)
      for (let j = 0; j <= n; j++) {
        const a = (tau * j) / n,
          w = r * (1 + flute * (j % 2))
        points.push([x + w * cos(a), y, z + w * sin(a)])
      }
    tile(points, profile.length - 1, n, kind, [x, (profile[0][0] + profile.at(-1)[0]) * 0.5, z])
  }
  function rib(points, r, kind, sides = 6) {
    const coords = [],
      curve = points.map((p) => new T.Vector3(...p))
    let normal = new T.Vector3(0, 0, 1)
    for (let i = 0; i < curve.length; i++) {
      const p = curve[i],
        tangent = curve[Math.min(i + 1, curve.length - 1)]
          .clone()
          .sub(curve[Math.max(0, i - 1)])
          .normalize()
      if (Math.abs(tangent.dot(normal)) > 0.998) normal.set(1, 0, 0)
      const binormal = new T.Vector3().crossVectors(tangent, normal).normalize()
      normal.crossVectors(binormal, tangent)
      for (let j = 0; j <= sides; j++) {
        const a = (tau * j) / sides
        coords.push(
          p
            .clone()
            .addScaledVector(normal, r * cos(a))
            .addScaledVector(binormal, r * sin(a))
            .toArray(),
        )
      }
    }
    tile(coords, points.length - 1, sides, kind, points[points.length >> 1])
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [attr, arr, n] of [
      ['position', positions, 3],
      ['stamp', stamps, 4],
      ['pivot', centre, 3],
    ])
      g.setAttribute(attr, new T.Float32BufferAttribute(arr, n))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return { tile, cast, rib, finish }
}
const path = (n, fn) => Array.from({ length: n + 1 }, (_, j) => fn(j / n))
const stone = 0,
  gold = 1,
  vein = 2,
  pane = 3
export function chapel(small) {
  const { tile, rib, cast, finish } = workshop(),
    z = 15.48
  const steps = small ? 8 : 14
  // Pointed archivolts, gold reveals and two slender trefoil lancets.
  function arch(x, y, r, h, depth, w, kind) {
    for (const s of [-1, 1]) {
      rib(
        path(steps, (t) => [x + s * r * (1 - t * t), y + h * (1.47 * t - 0.47 * t * t), depth]),
        w,
        kind,
      )
    }
  }
  const x = -z * Math.tan(PI / 12)
  // Recessed stepped sill bridges the gap between the hanging court and the walls.
  for (let j = 0; j < 4; j++) {
    const y = 0.035 + j * 0.12,
      r = 13.69 + j * 0.37,
      w = r * Math.tan(PI / 12)
    const points = []
    for (const [d, h] of [
      [0, y - 0.81],
      [0, y],
      [0.4, y],
    ]) {
      points.push([-w, h, r + d], [w, h, r + d])
    }
    tile(points, 2, 1, stone, [0, y, r])
    rib(
      [
        [-w, y, r],
        [w, y, r],
      ],
      0.028,
      gold,
    )
  }
  for (let j = 0; j < 7; j++) {
    const y = 2.2 * j - 0.16
    cast(
      x,
      z,
      [
        [y, 0.67],
        [y + 0.13, 0.76],
        [y + 0.26, 0.59],
        [y + 2.06, 0.59],
        [y + 2.21, 0.68],
      ],
      small ? 12 : 20,
      stone,
      0.16,
    )
    cast(
      x,
      z,
      [
        [y + 0.11, 0.77],
        [y + 0.17, 0.8],
        [y + 0.24, 0.67],
      ],
      12,
      gold,
    )
  }
  cast(
    x,
    z,
    [
      [15.1, 0.61],
      [15.56, 0.96],
      [15.91, 1],
      [16.05, 0.8],
      [16.33, 0.81],
      [20.88, 0.035],
    ],
    16,
    stone,
    0.17,
  )
  cast(
    x,
    z,
    [
      [15.48, 0.96],
      [15.62, 1.04],
      [15.91, 1.01],
      [16.02, 0.87],
    ],
    16,
    gold,
  )
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * 0.52,
      zz = z - 1.04 + Math.abs(i) * 0.3
    cast(
      xx,
      zz,
      [
        [0.02, 0.31],
        [0.8, 0.22],
        [10, 0.2],
        [10.31, 0.45],
        [10.8, 0.24],
        [14.3 - 1.4 * Math.abs(i), 0.01],
      ],
      8,
      stone,
    )
    cast(
      xx,
      zz,
      [
        [0.3, 0.11],
        [8.24, 0.09],
        [8.41, 0.15],
        [9.67, 0.002],
      ],
      6,
      vein,
    )
    cast(
      xx,
      zz,
      [
        [10.12, 0.42],
        [10.35, 0.49],
        [10.55, 0.36],
      ],
      8,
      gold,
    )
  }
  // Buttresses spring from the capitals and converge above the bell.
  for (const sign of [-1, 1]) {
    const span = path(steps, (u) => [
      x * (1 - u) + sign * 1.56 * sin(u * PI),
      11.4 + 8.9 * (2 * u - u * u),
      z * (1 - u) + 0.9 * u,
    ])
    rib(span, 0.24, 13)
    rib(
      span.map(([x, y, z]) => [x, y - 0.22, z]),
      0.061,
      13,
    )
  }
  arch(0, 9.47, 3.54, 6.48, z, 0.42, stone)
  arch(0, 9.47, 3.34, 6.27, z - 0.38, 0.104, gold)
  arch(0, 9.47, 3.19, 6.08, z - 0.29, 0.053, vein)
  for (const side of [-1, 1]) {
    const mid = side * 1.52
    arch(mid, 5.93, 1.44, 2.95, z - 0.27, 0.18, stone)
    arch(mid, 5.93, 1.37, 2.74, z - 0.45, 0.048, gold)
    for (const u of [-1, 1]) arch(mid + u * 0.63, 5.31, 0.62, 1.42, z - 0.3, 0.083, stone)
    for (const i of [0, 1]) {
      const dx = mid + 1.52 * i * side
      cast(
        dx,
        z - 0.28,
        [
          [0, 0.31],
          [1.36, 0.16],
          [5.82 + i * 3.9, 0.16],
          [6.32 + i * 3.45, 0.07],
        ],
        8,
        stone,
      )
      rib(
        [
          [dx, 1.21, z - 0.45],
          [dx, 5.84 + i * 3.65, z - 0.45],
        ],
        0.043,
        gold,
      )
    }
  }
  cast(
    0,
    z - 0.34,
    [
      [0, 0.37],
      [1.35, 0.23],
      [7.41, 0.14],
      [9.19, 0.03],
    ],
    8,
    stone,
  )
  rib(
    [
      [0, 1.2, z - 0.54],
      [0, 8.73, z - 0.54],
    ],
    0.064,
    gold,
  )
  // Rose tracery is modelled on both the visible façade and the bell cage.
  const loop = (n, fn, w, kind) =>
    rib(
      path(n, (t) => fn(t * tau)),
      w,
      kind,
      5,
    )
  for (const r of [2.58, 2.36, 0.63]) {
    loop(
      small ? 32 : 52,
      (a) => [r * cos(a), 10.91 + r * sin(a), z - 0.31],
      r === 2.58 ? 0.169 : 0.084,
      r === 2.58 ? stone : gold,
    )
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    loop(
      small ? 10 : 17,
      (t) => {
        const r = 1.44 + 0.93 * cos(t),
          w = 0.47 * sin(t)
        return [r * cos(a) - w * sin(a), 10.91 + r * sin(a) + w * cos(a), z - 0.37]
      },
      0.075,
      stone,
    )
  }
  rib(
    [
      [0, 10.18, z - 0.5],
      [-0.32, 10.9, z - 0.5],
      [0, 11.61, z - 0.5],
      [0.32, 10.9, z - 0.5],
      [0, 10.18, z - 0.5],
    ],
    0.093,
    vein,
  )
  // A second load-bearing storey, behind the glass. Radial voussoirs
  // leave a real aperture around the rose. The reverse face is inlaid
  // too, since that is the side the player sees when the gable lands.
  const archBlock = 10,
    gilt = 11,
    enamel = 12
  const rosette = (a, r, h) => [r * cos(a), 10.91 + r * sin(a), z + h]
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16,
      b = ((j + 1) * tau) / 16,
      center = rosette((a + b) / 2, 2.96, 0.64)
    const nodes = []
    for (const [r, h] of [
      [2.51, 0.18],
      [2.58, 0.07],
      [3.27, 0.07],
      [3.41, 0.18],
      [3.41, 1.22],
      [3.29, 1.37],
      [2.65, 1.37],
      [2.51, 1.21],
      [2.51, 0.18],
    ])
      nodes.push(...path(3, (t) => rosette(a + 0.004 + t * (b - a - 0.008), r, h)))
    tile(nodes, 8, 3, archBlock, center)
    for (const angle of [a + 0.004, b - 0.004]) {
      tile(
        [
          rosette(angle, 2.51, 0.18),
          rosette(angle, 3.41, 0.18),
          rosette(angle, 2.51, 1.22),
          rosette(angle, 3.41, 1.22),
        ],
        1,
        1,
        archBlock,
        center,
      )
    }
    const mid = (a + b) / 2
    rib([rosette(a, 2.77, 1.38), rosette(mid, 3.2, 1.39), rosette(b, 2.77, 1.38)], 0.054, gilt, 4)
    rib([rosette(mid, 2.77, 1.4), rosette(mid, 2.99, 1.4)], 0.086, enamel, 4)
  }
  for (const r of [2.61, 3.29]) loop(48, (a) => rosette(a, r, 1.38), 0.07, gilt)
  for (const sign of [-1, 1]) {
    const base = [sign * 3.27, 8.15, z + 0.69]
    const rim = path(steps, (t) => [sign * 3.27 * (1 - t * t), 10.83 + t * (6.65 - 1.62 * t), z + 0.68])
    const cornice = [base, ...rim]
    rib(cornice, 0.61, archBlock, 8)
    for (const h of [-0.51, 0.58])
      rib(
        cornice.map(([x, y, z]) => [x, y, z + h]),
        0.103,
        gilt,
      )
    rib(
      [
        [0, 15.75, z + 0.69],
        [sign * 1.36, 14.49, z + 0.69],
        [0, 13.75, z + 0.69],
      ],
      0.38,
      archBlock,
      6,
    )
    rib(
      [
        [0, 15.75, z + 1.05],
        [sign * 1.36, 14.49, z + 1.05],
        [0, 13.75, z + 1.05],
      ],
      0.074,
      enamel,
    )
  }
  // Individually hinged, leaded fragments. Continuous glass up to the shatter.
  const n = small ? 6 : 9,
    m = small ? 10 : 16
  function at(i, j) {
    const u = (i + 0.199 * sin(j * 16 + i) * sin((PI * i) / n)) / n,
      v = (j + 0.23 * sin(i * 13 - j) * sin((PI * j) / m)) / m,
      xx = (u - 0.5) * 6.43
    return [xx, 0.82 + v * (14.57 - 2.4 * Math.abs(xx / 3.22) - 2.93 * (xx / 3.22) ** 4), z + 0.035]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = at(i, j),
        b = at(i + 1, j),
        c = at(i, j + 1),
        d = at(i + 1, j + 1)
      tile([a, b, a, d], 1, 1, pane, at(i + 0.66, j + 0.33))
      tile([a, d, c, d], 1, 1, pane, at(i + 0.33, j + 0.66))
    }
  return finish()
}

export function greatBell(small) {
  const { rib, cast, finish } = workshop(),
    n = small ? 48 : 88
  // A flared lip, hollow ribbed waist and heavy sound bow.
  cast(
    0,
    0,
    [
      [0.23, 2.82],
      [0.12, 3.05],
      [0.07, 3.34],
      [0.14, 3.41],
      [0.26, 3.4],
      [0.51, 3.09],
      [0.72, 2.79],
      [0.9, 2.62],
      [1.27, 2.44],
      [1.76, 2.27],
      [2.65, 2.05],
      [3.8, 1.92],
      [4.13, 1.88],
      [4.46, 1.63],
      [4.7, 1.19],
      [4.88, 0.27],
      [4.83, 0],
    ],
    n,
    5,
  )
  cast(
    0,
    0,
    [
      [0.23, 2.82],
      [0.64, 2.39],
      [1.15, 2.07],
      [2.92, 1.68],
      [3.96, 1.53],
      [4.29, 0.01],
    ],
    n,
    5,
  )
  for (const [y, r, w] of [
    [0.16, 3.42, 0.084],
    [0.54, 3.07, 0.06],
    [1.22, 2.49, 0.07],
    [1.42, 2.43, 0.026],
    [3.66, 1.975, 0.06],
    [4.1, 1.9, 0.099],
    [4.69, 1.25, 0.05],
  ]) {
    cast(
      0,
      0,
      [
        [y - w, r - 0.03],
        [y, r + 0.052],
        [y + w, r - 0.065],
      ],
      n,
      6,
    )
  }
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    const at = (t, y, r) => [r * sin(a + t), y, r * cos(a + t)]
    const spike = path(16, (t) =>
      at(
        0.196 * sin(t * tau),
        2.55 + 1.11 * cos(t * tau),
        2.16 - 0.239 * cos(t * tau) + 0.098 * cos(t * tau) ** 2,
      ),
    )
    rib(spike, 0.054, 6)
    rib(
      [
        at(0, 1.68, 2.4),
        at(0.092, 2.68, 2.14),
        at(0, 3.37, 2.06),
        at(-0.092, 2.68, 2.14),
        at(0, 1.68, 2.4),
      ],
      0.043,
      7,
    )
    rib(
      [
        at(0, 1.01, 2.65),
        at(0.125, 0.74, 2.86),
        at(0, 0.59, 3.09),
        at(-0.125, 0.74, 2.86),
        at(0, 1.01, 2.65),
      ],
      0.043,
      6,
    )
    if (j % 2 === 0) {
      rib([at(0, 4.37, 1.5), at(0, 5.08, 1.55), at(0, 5.62, 1.28), at(0, 5.86, 0.27)], 0.182, 6)
      // Alternating links pivot at the crown and snap before the drop.
      for (let k = 0; k < 18; k++) {
        const y = 5.64 + k * 0.48,
          r = 1.31 + k * 0.23
        rib(
          path(10, (t) =>
            at(
              ((k % 2 ? 0.053 : 0.163) * sin(t * tau)) / r,
              y + 0.32 * cos(t * tau),
              r + 0.152 * cos(t * tau) + (k % 2 ? 0.135 : 0) * sin(t * tau),
            ),
          ),
          0.042,
          9,
          4,
        )
      }
    }
  }
  cast(
    0,
    0,
    [
      [3.71, 0.13],
      [0.86, 0.16],
      [0.45, 0.55],
      [0.16, 0.63],
      [-0.26, 0.37],
      [-0.93, 0.024],
    ],
    16,
    8,
    0.11,
  )
  return finish()
}
