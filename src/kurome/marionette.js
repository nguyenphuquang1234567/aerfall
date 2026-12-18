// Geometry for the opening movements only. The execution at the ruby has
// its own rig, choreography, lights and geometry and never uses these.
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier } from './porcelain'
import { halfFace, poppet, sleeve, link } from './masque'
import { moves } from './duel'

const { sin, cos, PI, max, min, abs, hypot, sqrt } = Math
const jet = 0x170c1e,
  maroon = 0x64062a,
  brass = 0xae5e28
const blood = new T.Color(1.38, 0.018, 0.049),
  pearl = new T.Color(1.56, 1.19, 0.87),
  gilt = new T.Color(1.45, 0.61, 0.22)
const sides = [-1, 1]
// A climbing stem, barbed calyx, and an open damask rose. Alternating
// revolutions curl the lobes inward so it reads from above or grazing.
function briar() {
  const b = atelier()
  const path = [
    [0, 0, 0],
    [0.14, 0.43, 0.28],
    [-0.03, 0.89, 0.36],
    [0.03, 1.49, 0.17],
  ]
  b.stem(path, 0.102, jet, 0.56, 16)
  b.stem(
    path.map(([x, y, z]) => [x + 0.078, y, z]),
    0.027,
    gilt,
    0.2,
    16,
  )
  for (const sign of sides) {
    b.stem(
      [
        [0.08, 0.31, 0.24],
        [0.49 * sign, 0.51, 0.15],
        [0.66 * sign, 1.16, -0.15],
      ],
      0.128,
      maroon,
      0.02,
      11,
    )
    b.stem(
      [
        [0.08, 0.35, 0.19],
        [0.56 * sign, 0.5, 0.12],
        [0.66 * sign, 1.16, -0.15],
      ],
      0.042,
      gilt,
      0.03,
      11,
    )
    b.stem(
      [
        [0, 0.91, 0.34],
        [0.22 * sign, 1.13, 0.39],
        [0.39 * sign, 1.54, 0.31],
      ],
      0.117,
      jet,
      0.026,
      11,
    )
  }
  for (let layer = 0; layer < 3; layer++) {
    const n = 6 - layer,
      r = 0.62 - layer * 0.181
    for (let j = 0; j < n; j++) {
      const start = (TAU * j) / n + layer * 1.3
      const lobe = (u, v) => {
        const a = start + (v - 0.5) * (1.71 + 0.36 * layer) * (0.54 + u * 0.67) + 0.57 * u
        const dist = r * (0.41 + 0.58 * u - 0.13 * sin(v * PI * 2) * u)
        return [
          dist * sin(a),
          1.13 + 0.71 * u + 0.28 * u * sin(PI * v) + 0.14 * layer - 0.12 * dist,
          0.16 + dist * cos(a),
        ]
      }
      b.shape(surface(5, 8, lobe), layer === 2 ? blood : j % 2 ? 0x9a0a35 : 0x490527)
      b.stem(
        [0, 0.22, 0.5, 0.77, 1].map((v) => lobe(1, v)),
        0.021,
        layer === 0 ? blood : gilt,
        0.38,
        9,
        4,
      )
    }
  }
  return b.finish()
}
// Fragments of a shattered porcelain face. A raised gold repair and a
// painted eye survive on the outside of each curved piece.
function china() {
  const b = atelier()
  const profile = (u, v) => {
    const y = 2 * u - 0.32 + (u > 0.65 ? 0.24 * cos(v * 9) : 0)
    const w = (0.82 - 0.51 * u + 0.057 * sin(u * 13)) * (1 - abs(u - 0.46))
    const x = (2 * v - 1) * w + 0.47 * u * u
    return [x, y, 0.32 - 0.64 * x * x - 0.24 * u]
  }
  b.shape(surface(13, 10, profile), 0xffe0b5)
  for (const v of [0, 1])
    b.stem(
      [0, 0.24, 0.52, 0.76, 1].map((u) => profile(u, v)),
      0.046,
      gilt,
      0.36,
      12,
      5,
    )
  b.stem(
    [
      [0.04, -0.24, 0.39],
      [-0.21, 0.24, 0.238],
      [0.13, 0.57, 0.247],
      [0.08, 0.97, 0.23],
      [0.31, 1.39, 0.071],
    ],
    0.027,
    maroon,
    0.47,
    9,
  )
  b.stem(
    [
      [-0.36, 0.69, 0.097],
      [0.02, 0.52, 0.265],
      [0.43, 0.79, 0.074],
    ],
    0.068,
    jet,
    0.08,
    12,
  )
  b.gem(0.02, 0.52, 0.276, 0.086, 0.181, blood)
  return b.finish()
}
// Articulated brass bobbin with split ivory jaw. At full extension the
// black needle is below its setting and the pull cord starts at y=4.04.
function hook() {
  const b = atelier()
  b.post(0, 2.83, 0, 0.131, 1.9, brass, 0.51, 12)
  b.post(0, 3.34, 0, 0.206, 0.61, jet, 0.75, 14)
  for (const side of sides) {
    b.stem(
      [
        [0, 3.51, 0],
        [0.263 * side, 3.81, 0],
        [0, 4.08, 0],
      ],
      0.056,
      gilt,
      0.9,
      12,
    )
    const curve = [
      [0, 3.12, 0],
      [side * 0.484, 2.47, 0],
      [side * 0.63, 1.86, 0],
      [side * 0.37, 1.04, 0.14],
      [side * 0.17, 0.79, 0.266],
    ]
    b.stem(curve, 0.164, jet, 0.025, 18, 8)
    b.stem(
      curve.map(([x, y, z]) => [x + 0.122 * side, y, z]),
      0.049,
      gilt,
      0.08,
      16,
      6,
    )
    b.stem(
      [
        [side * 0.62, 2.15, 0],
        [side * 0.99, 2.63, 0],
        [side * 0.94, 3.26, 0.27],
      ],
      0.134,
      maroon,
      0.013,
      14,
    )
    b.stem(
      [
        [side * 0.68, 2.16, 0.09],
        [side * 1.03, 2.63, 0.07],
        [side * 0.94, 3.26, 0.27],
      ],
      0.043,
      blood,
      0.02,
      14,
    )
    b.egg(side * 0.583, 2.194, 0.046, 0.237, 0.258, 0.219, brass)
    b.gem(side * 0.574, 2.206, side * 0.192, 0.145, 0.192, pearl)
  }
  for (const y of [3.08, 3.51]) b.post(0, y, 0, 0.229, 0.077, gilt, 1.08, 12)
  b.gem(0, 2.44, 0, 0.387, 0.633, jet)
  b.gem(0, 2.44, 0.135, 0.246, 0.461, blood)
  b.gem(0, 2.44, 0.314, 0.083, 0.211, pearl)
  b.shape(
    surface(14, 8, (u, v) => {
      const a = TAU * v,
        w = 0.013 + u * (0.187 + 0.211 * u * u)
      return [cos(a) * w, u * 2.03, 0.64 * sin(a) * w]
    }),
    blood,
  )
  b.stem(
    [
      [0, 0, 0.024],
      [-0.063, 1, 0.089],
      [0, 2.07, 0.239],
    ],
    0.079,
    pearl,
    1,
    17,
  )
  return b.finish()
}
export const tipY = 4.04
export function bobbinPose(m, j, t, pose, facing) {
  const d = t - m.time
  const u = smooth(-0.27, -0.009, d)
  const down = u * u
  const lift = smooth(0.018, 0.268 + 0.013 * (j % 3), d)
  const size = smooth(m.start + 0.039 * j, m.start + 0.39 + 0.048 * j, t) * (1 - smooth(0.256, 0.706, d))
  const q = m.nodes[j]
  pose.position.set(
    q.x,
    0.049 +
      (1 - down) * (1.72 + 0.59 * cos(t * 4 + j) + 0.69 * smooth(-0.75, -0.33, d)) +
      lift * 3.91 +
      smooth(0.29, 0.699, d) * 2.34,
    q.z,
  )
  pose.rotation.set(
    0,
    facing + (j - 2) * 0.27 + 0.29 * (1 - down) + 0.76 * lift,
    (j - 2) * 0.139 * (1 - down) + 0.18 * lift,
    'YXZ',
  )
  pose.scale.setScalar(size)
  return size
}

// Matrix written by company for every sword in each descending row. The
// chain links and falling blade stay together during the staggered windup.
// The chisel point of executionBlade(false) at u=1 in dirk.js.
const pointOffset = 0.166 + 0.73 * (0.154 - 0.041)
export function swordPose(m, j, t, pose, strike) {
  const d = t - m.time,
    q = m.nodes[j],
    c = cos(m.yaw),
    s = sin(m.yaw)
  // A lane's axis can miss the deck while its inside edge is still live.
  // Keep its blade inside the visible strip right up to the rim.
  const axis = q.x * c - q.z * s
  if (abs(axis) >= 14.16 + m.r) return false
  const offset = max(-14.16, min(14.16, axis))
  const extent = Math.sqrt(max(0, 14.16 ** 2 - offset ** 2))
  const along = min(3.7, 0.42 * extent) * sin(j * 1.58 + 0.43) * (m.index === 5 ? -1 : 1)
  const x = offset * c + along * s,
    z = -offset * s + along * c
  const delay = abs(j - 2) * 0.051
  const show = smooth(m.start + delay, m.start + 0.43 + delay, t)
  const impact = smooth(-0.271 + delay * 0.47, 0.017, d)
  const back = smooth(0.09, 0.39, d)
  const w = show * (1 - back) * (1.717 + 0.18 * (m.index - 4))
  if (w < 0.001) return false
  const tilt = 0.17 * (j - 2) * (1 - smooth(-0.28, -0.033, d))
  // The inlaid sword tip is off its local axis. Centre it between the
  // two locking links, press them to the deck, then rebound.
  const y = 0.12 + w * 3.29 + (1 - impact ** 4) * (2.173 + 0.43 * cos(t * 4 + j)) + back * 3.56
  const turn = m.yaw + 0.32 * sin(j) + 0.57 * (1 - impact)
  const tip = pointOffset * w
  if (strike) strike.set(x, 0, z)

  pose.position.set(x, y, z)
  pose.rotation.set(0, turn, PI + tilt, 'YXZ')
  pose.position.x += tip * cos(turn) * cos(tilt)
  pose.position.z -= tip * sin(turn) * cos(tilt)
  pose.scale.setScalar(w)
  pose.updateMatrix()
  return true
}

// All of the following geometry belongs to the depth-softened effects
// pass. The pool is shared by the threats and their short recoveries.
export function wake(cast, put, rush, mobile, shards) {
  const roses = cast(briar(), 10, 'BlackBriar')
  const porcelain = cast(china(), 7, 'ShatteredMask')
  const masks = sides.map((s) => cast(halfFace(s), 1, 'Porcelain' + s))
  const children = cast(poppet(), 5, 'Poppets')
  const arms = cast(sleeve(), 10, 'Sleeves')
  const chain = cast(link(mobile), mobile ? 90 : 110, 'Fetters')
  const claws = cast(hook(), 5, 'NeedleJaw')
  const scratch = new T.Object3D()
  const open = moves.tailor.beats[1]
  function pruning(m, t) {
    const dt = t - open
    if (dt < -0.78 || dt > 0.76) return
    const s = sin(m.yaw),
      c = cos(m.yaw)
    for (const hand of sides)
      for (let j = 0; j < 5; j++) {
        const z = 1.02 + j * 2.83
        const x = (2.61 + 0.69 * z) * hand
        const X = m.x + c * x + s * z,
          Z = m.z - s * x + c * z
        if (hypot(X, Z) > 13.94) continue
        const latch = smooth(-0.724 + j * 0.071, -0.091, dt)
        const breakOff = smooth(0.05, 0.72, dt)
        const thrust = smooth(-0.039, 0.11, dt)
        const k = latch * (1 - breakOff)
        const w = 0.91 + 0.27 * cos(j * 5.13)
        put(
          roses,
          X,
          0.09,
          Z,
          m.yaw - 0.56 * hand,
          -hand * (0.34 + 0.44 * thrust),
          0.09,
          w * k,
          (0.26 + 0.87 * thrust + 0.14 * sin(j)) * k,
          0.9 * k,
          0.55 * rush(dt),
        )
      }
  }
  // An upturned sleeping face fills the print. The centre seam parts on
  // contact and the two cheek shells roll up on either side of the palm.
  function stamp(m, t, still, yaw) {
    const d = t - m.time
    if (d < -0.77 || d > 0.61) return
    const rise = smooth(-0.77, -0.3, d)
    const drop = smooth(-0.22, -0.041, d)
    const breakOpen = 1 - (1 - smooth(-0.034, 0.21, d)) ** 2
    const settle = smooth(0.185, 0.581, d)
    const c = cos(yaw),
      s = sin(yaw)
    const w = (0.76 + 0.24 * rise - 0.19 * drop) * (1 - 0.33 * settle)
    const pitch = -PI * 0.5 + 0.25 * (1 - drop) + (still ? 0.58 : 1.03) * breakOpen - 0.26 * settle
    const y =
      0.094 +
      0.29 * rise -
      0.81 * drop * (1 - breakOpen) +
      cos(pitch) * 3.39 * w +
      breakOpen * (still ? 0.33 : 1.11) -
      settle * 0.79
    const depth = -0.76 * breakOpen
    for (let i = 0; i < 2; i++) {
      const sign = sides[i]
      const side = sign * (0.016 + breakOpen * (2.69 + 0.37 * settle))
      const tilt = -sign * (0.26 * breakOpen + 0.23 * settle)
      put(
        masks[i],
        m.x + c * side + s * depth,
        y,
        m.z - s * side + c * depth,
        yaw + tilt,
        -sign * (0.155 * breakOpen + 0.35 * settle),
        pitch,
        3.39 * w,
        3.51 * w,
        rise * (1 - settle),
        rush(d) * 0.49,
        4,
      )
    }
    // Separate ceramic chips follow the broken centre. They do not fan
    // into the next set of five aim marks.
    const n = mobile ? 4 : 7
    for (let j = 0; j < n; j++) {
      const a = d - 0.006 * (j % 3)
      if (a <= 0 || a > 0.44) continue
      const sign = j % 2 ? 1 : -1
      const life = 1 - smooth(0.16, 0.42, a)
      const along = (j / (n - 1) - 0.5) * 4.11 - 0.57 * a
      const offset = sign * (1.68 + a * (8.6 + sin(7 * j) * 3))
      const height = 0.22 + a * ((still ? 7 : 13) + 2.51 * cos(4.73 * j) - 21 * a)
      if (height < 0.07) continue
      put(
        porcelain,
        m.x + offset * c + along * s,
        height,
        m.z - offset * s + along * c,
        yaw + 6 * a + j * 0.43,
        1.38 * j + 5 * a,
        -0.46 + 3 * a,
        0.47 * life,
        0.43 * life,
        life,
        rush(d) * 0.5,
        4,
      )
    }
  }

  // Pull each little figure by the socket at the top of its bonnet.
  // The dress swings first, the elbow hangs back as the thread catches.
  const sleevePos = new T.Vector3(),
    centre = new T.Vector3()
  function stitch(m, t, still, facing) {
    const d = t - m.time
    if (d > 0.74) return
    for (let j = 0; j < m.nodes.length; j++) {
      const q = m.nodes[j]
      if (hypot(q.x, q.z) > 16.7) continue
      const k = bobbinPose(m, j, t, scratch, facing)
      if (k < 0.01) continue
      const p = scratch.position,
        rot = scratch.rotation
      put(claws, p.x, p.y, p.z, rot.y, rot.z, 0, k, k, k, rush(d) * 0.9, 4)
      if (d < 0) continue
      const tug = smooth(0, 0.167, d)
      const fade = smooth(0.304, 0.693, d)
      const size = (1.04 + 0.09 * cos(4.31 * j)) * (1 - 0.57 * fade)
      const swing = sin(d * 12.3 + j * 0.84) * (still ? 0.073 : 0.29) * tug
      const yaw = facing + (j - 2) * 0.15 + swing
      const lean = -0.39 + 0.31 * fade
      const alpha = tug * (1 - fade)
      put(children, p.x, p.y, p.z, yaw, swing, lean, size, size, alpha, 0.3 * rush(d - 0.108), 4)
      scratch.rotation.set(lean, yaw, swing, 'YXZ')
      scratch.scale.setScalar(size)
      scratch.updateMatrix()
      for (const sign of sides) {
        sleevePos.set(sign * 0.43, -1.51, 0).applyMatrix4(scratch.matrix)
        const spread = 0.27 + 0.99 * smooth(0.077, 0.245, d) - 0.83 * smooth(0.253, 0.482, d)
        put(
          arms,
          sleevePos.x,
          sleevePos.y,
          sleevePos.z,
          yaw,
          swing + sign * spread,
          lean - 0.21 * sign,
          size,
          size,
          alpha,
          0.26 * rush(d - 0.19),
          4,
        )
      }
    }
  }

  // Two runs of chain share a central pair of links. Measure both
  // lengths to the stage rim from the blade, including clipped lanes.
  function barrage(m, t, still) {
    const d = t - m.time
    if (d < -0.81 || d > 0.31) return
    const c = cos(m.yaw),
      s = sin(m.yaw)
    const latch = smooth(-0.69, -0.12, d)
    const recoil = 1 - (1 - smooth(-0.004, 0.28, d)) ** 2
    const quiet = still ? 0.51 : 1
    for (let j = 0; j < m.nodes.length; j++) {
      if (!swordPose(m, j, t, scratch, centre)) continue
      // Keep the chain pinned to the original strike, independent of
      // the angle or cant of the blade during anticipation and recovery.
      const p = centre
      const axis = p.x * c - p.z * s
      const extent = sqrt(max(0, 14.16 ** 2 - axis * axis))
      for (const sign of sides) {
        const span = extent - sign * (p.x * s + p.z * c)
        const step = mobile ? 1.53 : 1.272
        const toss = sin(PI * smooth(0, 0.239, d)) * quiet
        // Advance along the bent chain by link length to retain contact.
        let end = 3.92 * recoil
        for (let i = 0; i < 15; i++) {
          const u = (i + 0.5) * step
          if (u > span + 0.05) break
          const snap = 1 - smooth(0.1, 6.9, u)
          const w = smooth(-0.525, -0.123, d + u * 0.016)
          const leave = smooth(0.078, 0.248, d + 0.003 * u)
          const alpha = w * (1 - leave)
          const pitch = sign * (snap * 0.89 * toss + 0.56 * smooth(span - 2.1, span + 0.43, end))
          const run = step * cos(pitch)
          const along = end + 0.5 * run
          end += run
          if (alpha < 0.025 || along > span + 0.46) continue
          const lift = 2.69 * toss * (1 - smooth(-3.3, 5.9, u))
          const press = 0.42 * smooth(-0.062, 0.004, d) * (1 - smooth(0.003, 0.069, d))
          const y = 0.243 + 0.394 * latch + lift - press - 0.81 * smooth(span - 1.61, span + 0.31, along)
          const pitchBase = (i + (sign > 0 ? 1 : 0)) % 2 === 0 ? 0.54 : -1.03
          const roll = pitchBase + (0.38 + snap * 0.84) * sign * recoil - 0.41 * (1 - latch)
          const scale = step / 1.46
          const pop = rush(d - 0.005 * u)
          put(
            chain,
            p.x + s * sign * along,
            y,
            p.z + c * sign * along,
            m.yaw,
            roll,
            pitch,
            scale,
            scale,
            alpha,
            pop * (0.19 + 0.72 * snap),
            5,
          )
        }
      }
      if (d <= 0) continue
      for (let i = 0; i < (mobile ? 2 : 4); i++) {
        const dir = i % 2 === 0 ? 1 : -1
        const rel = d * dir * (8.3 + i * 0.9),
          side = sin(i * 3.71 + 1) * d * 2.72
        const k = 1 - smooth(0.066, 0.292, d)
        const y = 0.21 + d * ((i < 2 ? 15 : 11) - 25 * d) * quiet
        put(
          shards,
          p.x + s * rel + c * side,
          y,
          p.z + c * rel - s * side,
          m.yaw + i,
          dir * (0.17 + 4 * d),
          -2 + d * dir * 6,
          1.13 * k,
          1.71 * k,
          k,
          0.97 * rush(d),
          5,
        )
      }
    }
  }
  return function score(a, still) {
    const t = a.t
    if (a.id === 'tailor') {
      pruning(a.marks[0], t)
      return
    }
    if (a.id !== 'ninth' || t >= 17.22) return
    for (let i = max(0, a.fired - 1); i < a.marks.length; i++) {
      const m = a.marks[i]
      if (m.kind === 'hand') stamp(m, t, still, a.view)
      if (m.kind === 'suture') stitch(m, t, still, a.view)
      if (m.kind === 'thrall') barrage(m, t, still)
    }
  }
}
