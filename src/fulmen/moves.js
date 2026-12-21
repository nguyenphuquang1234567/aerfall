// A single hammer. Its parked head is in world coordinates, independent of
// the combat origin (which can move every frame in an Expedition or duel).
const { sin, cos, atan2, PI, min, max } = Math
function ease(l, h, x) {
  const u = max(0, min(1, (x - l) / (h - l)))
  return u * u * (3 - 2 * u)
}
const angle = (a) => atan2(sin(a), cos(a))
export const fulmenCues =
  'sweep iron cast snap catch glint pull launch whip wings bell stone organ void shards bolt fall'
    .split(' ')
    .map((k) => 'fu_' + k)
export const fulmenEntries = [
  [
    'q',
    'Cast & Call',
    'Throw through a foe. Attack to redirect it with movement, Q again to recall. Tap attack at the glint to bank a chime.',
  ],
  [
    'e',
    'Skyhook',
    'Fly to the hammer. Absorb one hit at altitude for a chime. Attack at the apex or finish with a dive.',
  ],
  [
    'f',
    'Cross Peal',
    'Ricochet through three thunderheads. Spend chimes for damage. Tap attack on the catch to shorten Skyhook.',
  ],
  [
    'r',
    'When Heaven Rings',
    'Strike the sky bell. Tap attack on the swing to wake the thunderbird at full power and refresh flight.',
  ],
]
function strike(hit, length, cancel, power, pitch, travel) {
  return {
    hit: [hit],
    length,
    cancel,
    power,
    reach: 2.94,
    area: 1.87,
    chase: travel,
    cues: [
      [hit - 0.132, 'fu_sweep', 0.73, pitch],
      [hit - 0.034, 'fu_snap', 0.24, 0.91 * pitch],
    ],
  }
}
export const fulmenMoves = {
  a: strike(0.174, 0.43, 0.288, 435, 1.17, 3.16),
  b: strike(0.186, 0.465, 0.306, 501, 1.02, 1.84),
  c: {
    ...strike(0.319, 0.729, 0.528, 866, 0.84, 2.17),
    area: 2.85,
    cues: [
      [0.028, 'fu_wings', 0.24, 1.78],
      [0.165, 'fu_sweep', 0.76, 0.79],
      [0.278, 'fu_whip', 0.49, 0.91],
    ],
  },
  dash: {
    length: 0.46,
    cancel: 0.262,
    move: [0.026, 0.381, 3.25],
    cool: 0.65,
    hit: [],
    cues: [[0, 'fu_sweep', 0.56, 1.24]],
  },
  q: {
    name: 'Cast & Call',
    length: 0.657,
    cancel: 0.449,
    cool: 2.75,
    release: 0.154,
    hit: [0.318],
    power: 918,
    reach: 16,
    area: 1.82,
    cues: [
      [0, 'fu_glint', 0.26, 1.39],
      [0.068, 'fu_sweep', 0.63, 1.16],
      [0.147, 'fu_cast', 0.78, 1, -0.34],
      [0.31, 'fu_snap', 0.68, 0.91, 0.28],
    ],
  },
  e: {
    name: 'Skyhook',
    length: 1.122,
    cancel: 0.913,
    cool: 4.48,
    release: 0.115,
    catch: 0.469,
    hit: [0.326, 0.821],
    power: 1145,
    mult: [0.74, 1.29],
    reach: 6.4,
    chase: 9,
    area: 3.43,
    cues: [
      [0.021, 'fu_whip', 0.7, 0.86],
      [0.114, 'fu_launch', 0.84, 1.11],
      [0.284, 'fu_wings', 0.5, 1.32],
      [0.469, 'fu_catch', 0.75, 0.86],
      [0.656, 'fu_sweep', 0.81, 0.75],
      [0.817, 'fu_bolt', 0.47, 1.58],
    ],
  },
  f: {
    name: 'Cross Peal',
    length: 1.314,
    cancel: 1.114,
    cool: 5.72,
    release: 0.122,
    catch: 1.047,
    window: 0.817,
    hit: [0.249, 0.543, 0.827],
    power: 775,
    mult: [0.86, 1, 1.53],
    reach: 15,
    area: 3.23,
    cues: [
      [0.046, 'fu_sweep', 0.54, 1.21],
      [0.107, 'fu_cast', 0.65, 1.46, -0.51],
      [0.315, 'fu_whip', 0.56, 1.48, 0.56],
      [0.457, 'fu_snap', 0.52, 1.18, 0.3],
      [0.624, 'fu_whip', 0.64, 0.98, -0.56],
      [0.759, 'fu_pull', 0.58, 1.24],
      [0.825, 'fu_bolt', 0.46, 1.41],
      [1.047, 'fu_catch', 0.77, 0.82],
    ],
  },
  r: {
    name: 'When Heaven Rings',
    length: 5.46,
    cancel: 5.196,
    cool: 14,
    release: 0.625,
    catch: 4.61,
    window: 1.79,
    close: 2.49,
    hit: [1.374, 2.575, 3.985],
    power: 1820,
    mult: [0.76, 1.13, 3.36],
    reach: 19,
    area: 10.5,
    cues: [
      [0, 'fu_stone', 0.51, 0.82],
      [0.018, 'fu_pull', 0.53, 0.91],
      [0.36, 'fu_catch', 0.68, 0.8],
      [0.48, 'fu_organ', 0.45, 1.06],
      [0.554, 'fu_launch', 0.7, 0.81],
      [0.965, 'fu_wings', 0.47, 0.81],
      [1.374, 'fu_bell', 0.88, 0.94],
      [1.42, 'fu_bolt', 0.43, 0.9],
      [2.11, 'fu_pull', 0.45, 0.98],
      [2.575, 'fu_shards', 0.79, 0.96],
      [2.578, 'fu_bell', 0.78, 1.42],
      [2.68, 'fu_wings', 0.73, 1.13],
      [2.892, 'fu_void', 0.62, 1.2],
      // Leave air before impact. The iron coincides with contact, then
      // thunder rolls across the stage before the brass answers.
      [3.985, 'fu_fall', 1.04, 0.94, -0.1],
      [4.013, 'fu_bolt', 0.72, 0.68, 0.32],
      [4.079, 'fu_bell', 0.44, 0.76],
      [4.164, 'fu_shards', 0.42, 0.8, -0.29],
      [4.297, 'fu_pull', 0.57, 1.22, -0.57],
      [4.61, 'fu_catch', 0.81, 0.95],
      [4.641, 'fu_glint', 0.51, 0.82],
    ],
  },
}
const recall = {
  ...fulmenMoves.q,
  length: 0.697,
  cancel: 0.493,
  release: 0,
  hit: [0.233],
  power: 1105,
  catch: 0.411,
  window: 0.153,
  cues: [
    [0, 'fu_pull', 0.79, 0.86, 0.4],
    [0.193, 'fu_whip', 0.66, 1.05, -0.29],
    [0.411, 'fu_catch', 0.83, 0.96],
  ],
}
const dashCatch = {
  ...fulmenMoves.dash,
  release: 0,
  catch: 0.228,
  cues: [
    [0, 'fu_pull', 0.65, 1.53],
    [0.014, 'fu_sweep', 0.46, 1.49],
    [0.228, 'fu_catch', 0.6, 1.11],
  ],
}
const remote = {}
for (const id of 'abc') {
  const base = fulmenMoves[id]
  remote[id] = {
    ...base,
    reach: 15,
    chase: 0,
    release: 0,
    power: Math.round(0.91 * base.power),
    cues: [
      [0.018, 'fu_cast', 0.54, id === 'c' ? 0.93 : 1.55, id === 'b' ? 0.48 : -0.48],
      [base.hit[0] - 0.027, 'fu_snap', 0.48, 1.21],
    ],
  }
}
export function clearSky(g) {
  g.post = null
  g.loft = g.chimes = 0
  g.rangAt = -10
}
export function stealThunder(g) {
  const a = g.action
  if (a?.id !== 'e' || !a.vault || g.loft < 1.75 || a.stolen) return false
  a.stolen = true
  g.chimes = min(3, g.chimes + 1)
  g.rangAt = g.time
  g.emit('cue', ['fu_bell', 0.62, 1.24 + 0.19 * g.chimes])
  g.emit('cue', ['fu_bolt', 0.49, 1.8])
  return true
}
export function canCatch(a) {
  return a?.hammer && !a.caught && a.t >= a.move.window && a.t <= (a.move.close ?? a.move.catch)
}
// Only a fresh button edge qualifies. Holding attack remains a normal combo.
export function ring(g) {
  const a = g.action
  if (!canCatch(a)) return false
  a.caught = true
  g.emit('cue', ['fu_glint', 0.63, 1.47])
  if (a.id !== 'r') g.next = { key: 'attack', expires: g.time + 0.48 }
  return true
}
export function hammerLink(a, key) {
  if (a.id === 'r' || a.id === 'dash') return false
  if (key === 'dash' && a.t >= 0.16) return true
  if (a.id === 'e' && a.t >= a.move.catch) return true
  if (!key || !a.confirmed || a.move.catch) return false
  return key !== 'attack' && (a.remote || a.id === 'q' ? a.t >= a.move.hit[0] + 0.074 : true)
}
export function beginHammer(g, a, prior) {
  const id = a.id
  a.bearing = atan2(g.x, g.z)
  a.range = g.distance
  a.startHeight = g.loft
  a.post = g.post
  a.remote = !!a.post && 'abc'.includes(id)
  a.recall = !!a.post && id === 'q'
  a.move = a.recall ? recall : a.remote ? remote[id] : fulmenMoves[id]
  a.confirmed = 0
  a.side = g.moveDir == null ? 1 : sin(g.moveDir - a.bearing) >= 0 ? 1 : -1
  a.bank = 0
  a.run = 0
  a.turn = 0
  a.load = 0
  if (id === 'dash') {
    // Let a dodge interrupt mid-flight. An established post stays in place.
    if (
      prior?.hammer &&
      prior.move.release != null &&
      prior.t < (prior.move.catch ?? prior.move.cancel) &&
      (prior.post || prior.t >= prior.move.release) &&
      (!g.post || prior.remote)
    ) {
      a.post = g.post = null
      a.move = dashCatch
    }
    return
  }
  if (id === 'r' || id === 'f') {
    a.load = g.chimes
    g.chimes = 0
  }
  if (id === 'q' && !a.recall) g.cd.q = 0
  if (id === 'e' || id === 'r' || id === 'f' || a.recall) g.post = null
  if (id === 'e') {
    // Intercept a parked hammer on its own side of the target.
    a.vault = true
    const d = a.post
      ? atan2(a.post.x - (g.field?.ox || 0), a.post.z - (g.field?.oz || 0))
      : a.bearing + PI
    a.exit = angle(d - a.bearing)
    if (Math.abs(a.exit) < 0.89) a.exit = a.side * 1.23
    if (Math.abs(a.exit) > 2.85) a.exit = a.side * 2.85
  }
  if (a.remote || (id === 'q' && !a.recall)) {
    const prev = a.post ? atan2(a.post.x - (g.field?.ox || 0), a.post.z - (g.field?.oz || 0)) : a.bearing
    a.postAngle = prev + PI + (a.remote ? (id === 'b' ? -0.93 : 0.64) : 0.16)
    a.destination = { x: 0, y: 0, z: 0 }
  }
}
function place(g, a) {
  const f = g.field
  const ox = f?.ox || 0,
    oz = f?.oz || 0
  const r = a.id === 'c' ? 3.39 : 2.74
  let x = ox + sin(a.postAngle) * r,
    z = oz + cos(a.postAngle) * r
  if (f?.enemies) {
    const probe = a.destination
    probe.x = a.post?.x ?? f.x
    probe.z = a.post?.z ?? f.z
    a.blocked = f.moveSolid(probe, ox, oz, 0.112, false)
    if (!a.blocked) f.moveSolid(probe, x, z, 0.112, false)
    x = probe.x
    z = probe.z
  }
  a.destination.x = x
  a.destination.y =
    (f?.oy || 0) + (f?.target?.airY || 0) + (a.id === 'b' ? 2.67 : a.id === 'c' ? 1.28 : 1.84)
  a.destination.z = z
  if (a.t >= a.move.hit[0]) g.post = a.destination
}
export function moveHammer(g, a, m, before, dt) {
  const { id, t, bearing: s } = a
  const airborne = a.startHeight > 0
  const steering = g.moveDir == null ? 0 : sin(g.moveDir - s)
  a.bank += (steering - a.bank) * (1 - Math.exp(-dt * 12))
  const end = id === 'dash' ? 0.39 : id === 'f' ? 0.74 : id === 'q' ? 0.41 : m.hit[0] || 0.3
  g.loft = a.startHeight * (1 - ease(0.015, end, t))
  if (id === 'dash') return
  if (a.destination) {
    if (g.moveDir != null && before < m.hit[0])
      a.postAngle += angle(g.moveDir - a.postAngle) * (1 - Math.exp(-16 * dt))
    if (before < m.hit[0] && (g.field?.enemies || t >= m.hit[0])) place(g, a)
  }
  if (id === 'e' || id === 'r') {
    let r, theta
    if (id === 'e') {
      const cross = ease(0.103, 0.524, t),
        dive = ease(0.525, 0.836, t)
      a.turn += steering * dt * 2.95 * (1 - ease(0.72, 0.83, t))
      const near = min(a.range, 2.94)
      r = a.range + (near - a.range) * ease(0.081, 0.316, t) + (2.77 - near) * cross - 1.18 * dive
      theta = s + a.exit * cross + a.turn + a.side * 0.59 * dive
      g.loft += 2.58 * ease(0.101, 0.466, t) * (1 - ease(0.502, 0.838, t))
      a.vault = t > 0.123 && t < 0.78
    } else {
      const lift = ease(0.53, 1.39, t),
        drop = ease(3.49, 4.034, t)
      r = a.range + (3.6 - a.range) * lift + 1.09 * ease(1.41, 2.53, t) - 2.06 * drop
      theta = s - 0.41 * lift + 0.96 * ease(1.57, 3.54, t) + 0.22 * drop
      g.loft += 3.24 * lift + 1.61 * ease(1.51, 2.84, t) - 4.85 * drop
    }
    // Apply deltas, never overwrite the collision solver's correction.
    const x = r * sin(theta),
      z = r * cos(theta)
    g.x += x - (a.px ?? a.x)
    g.z += z - (a.pz ?? a.z)
    a.px = x
    a.pz = z
  } else if (a.remote || id === 'q' || id === 'f') {
    if (g.moveDir != null) {
      const d = dt * (id === 'f' ? 3.65 : 4.17)
      g.x += sin(g.moveDir) * d
      g.z += cos(g.moveDir) * d
    }
    const kick = id === 'f' ? 1.21 : a.recall ? -0.44 : id === 'q' ? 0.45 : 0.078
    const d = kick * (ease(0.105, 0.367, t) - ease(0.105, 0.367, before))
    g.x += sin(s) * d
    g.z += cos(s) * d
    if (id === 'f') {
      const strafe = a.side * 1.68 * (ease(0.055, 0.551, t) - ease(0.055, 0.551, before))
      g.x += cos(s) * strafe
      g.z -= sin(s) * strafe
      g.loft += 1.36 * ease(0.059, 0.397, t) * (1 - ease(0.49, 0.967, t))
    }
  } else {
    const run = min(m.chase + (airborne ? 1.4 : 0), max(0, a.range - 1.41)) * ease(0.021, m.hit[0], t)
    g.x -= sin(s) * (run - a.run)
    g.z -= cos(s) * (run - a.run)
    a.run = run
    if (id === 'c') g.loft += 0.69 * ease(0.027, 0.216, t) * (1 - ease(0.234, 0.439, t))
  }
  if (g.loft < 1e-6) g.loft = 0
  a.dir = atan2(-g.x, -g.z)
  g.yaw = a.from + angle(a.dir - a.from) * ease(0, 0.126, t)
  if (a.caught && !a.rung && t >= (m.close ?? m.catch)) {
    a.rung = true
    g.rangAt = g.time
    if (id !== 'r') {
      g.chimes = min(3, g.chimes + 1)
      g.cd.e = max(0, g.cd.e - 2.15)
    }
    g.emit('cue', ['fu_bell', 0.45, 1.24 + 0.19 * g.chimes])
  }
}
export function hammerPower(a, i) {
  const aerial = a.startHeight > 0.52 && a.id !== 'r'
  return (1 + a.load * 0.13) * (aerial ? 1.23 : 1) * (a.id === 'r' && a.caught && i === 2 ? 1.25 : 1)
}
export function hammerContact(g, a, i) {
  a.confirmed |= 1 << i
  if (a.remote) g.cd.f = max(0, g.cd.f - 0.34)
  if (a.caught && a.id === 'r' && i === 2) g.cd.e = g.cd.q = 0
}
