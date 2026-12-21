// The pin lives in world space. g.x/z and the effects scene are relative to
// the current opponent, which can move or change while the cable is out.
const { sin, cos, atan2, hypot, min, max, abs, PI } = Math
const ox = (g) => g.field?.ox ?? 0
const oz = (g) => g.field?.oz ?? 0
const turn = (a, b) => atan2(sin(b - a), cos(b - a))
const clamp = (x) => min(1, max(0, x))
function ease(start, end, t) {
  const u = clamp((t - start) / (end - start))
  return u * u * (3 - 2 * u)
}
export const pinLife = 6
export const catchOpen = 2.615,
  catchClose = 3.18
export function catchTide(g) {
  const a = g.action
  if (a.t < 2.14 || a.t > catchClose || a.tried) return
  a.tried = true
  if (a.t >= catchOpen) {
    a.caught = a.t
    g.emit('cue', ['vl_taut', 0.73, 1.82])
    g.emit('cue', ['vl_moor', 0.35, 1.27])
  }
}
export const bowCues =
  'draw loose barb winch moor jibe skim taut snap pass deep hull breach dive keel glass'
    .split(' ')
    .map((id) => 'vl_' + id)
function shot(release, hit, length, cancel, power, pitch) {
  return {
    release,
    hit: [hit],
    length,
    cancel,
    power,
    reach: 15,
    area: 0.74,
    cues: [
      [0, 'vl_draw', 0.36, 1.7 * pitch],
      [release - 0.014, 'vl_loose', 0.65, pitch],
    ],
  }
}
export const bowMoves = {
  a: shot(0.156, 0.248, 0.444, 0.32, 364, 1.22),
  b: shot(0.18, 0.27, 0.479, 0.354, 407, 1.07),
  c: shot(0.286, 0.389, 0.676, 0.494, 685, 0.81),
  dash: {
    length: 0.46,
    hit: [],
    cool: 0.65,
    move: [0.025, 0.385, 3.25],
    cancel: 0.26,
    cues: [
      [0, 'vl_jibe', 0.37, 1.63],
      [0.026, 'vl_skim', 0.38, 1.78],
    ],
  },
  q: {
    name: 'Sounding',
    length: 0.804,
    cancel: 0.556,
    cool: 3.7,
    release: 0.233,
    hit: [0.357],
    power: 1470,
    reach: 16,
    area: 1.24,
    cues: [
      [0, 'vl_draw', 0.52, 1.22],
      [0.206, 'vl_loose', 0.86, 0.77],
      [0.209, 'vl_winch', 0.68, 1.27, 0.27],
      [0.349, 'vl_moor', 0.64, 1.07],
    ],
  },
  e: {
    name: 'Crosswind',
    length: 0.995,
    cancel: 0.766,
    cool: 4.95,
    hit: [0.294, 0.679],
    power: 1160,
    mult: [0.89, 1.24],
    reach: 10,
    area: 3.35,
    cues: [
      [0.014, 'vl_jibe', 0.84, 1.17, -0.42],
      [0.128, 'vl_skim', 0.56, 1.23, 0.42],
      [0.236, 'vl_pass', 0.44, 1.58, 0.24],
      [0.537, 'vl_jibe', 0.62, 1.49, 0.42],
      [0.616, 'vl_snap', 0.57, 0.89, -0.29],
    ],
  },
  f: {
    name: 'Keelhaul',
    length: 0.864,
    cancel: 0.6,
    cool: 6.1,
    hit: [0.348],
    power: 2520,
    reach: 15,
    // Expedition bystanders are swept along the cable instead of splashed at the lock.
    cues: [
      [0, 'vl_winch', 0.42, 1.72],
      [0.136, 'vl_snap', 0.89, 0.88],
      [0.145, 'vl_pass', 0.82, 1.07],
      [0.462, 'vl_skim', 0.48, 1.47],
    ],
  },
  r: {
    name: 'The Sea Above',
    length: 5.18,
    cancel: 5.18,
    cool: 15,
    hit: [1.19, 3.66],
    mult: [0.28, 1.92],
    power: 4650,
    reach: 18,
    area: 8.6,
    cues: [
      [0.013, 'vl_hull', 0.48, 0.92],
      [0.089, 'vl_draw', 0.72, 0.62],
      [0.284, 'vl_deep', 0.76, 0.93],
      [0.803, 'vl_taut', 0.55, 0.68],
      [1.164, 'vl_snap', 0.77, 0.74],
      [1.165, 'vl_breach', 0.69, 1.22, -0.23],
      [1.842, 'vl_glass', 0.42, 1.44, 0.33],
      [2.173, 'vl_dive', 0.8, 1.1],
      [2.704, 'vl_winch', 0.55, 0.95],
      [3.185, 'vl_loose', 0.96, 0.52],
      [3.199, 'vl_pass', 0.91, 0.81],
      [3.642, 'vl_keel', 1, 0.91],
      [3.655, 'vl_breach', 0.76, 1.02, 0.17],
      [3.86, 'vl_glass', 0.62, 0.94],
      [4.027, 'vl_pass', 0.42, 1.43, -0.74],
      [4.138, 'vl_pass', 0.34, 1.72, 0.71],
      [4.386, 'vl_taut', 0.47, 1.13],
    ],
  },
}
export const bowEntries = [
  [
    'q',
    bowMoves.q.name,
    'Shoot a pin past the target. Strafe to line up the cable. Gold empowers basic shots.',
  ],
  [
    'e',
    bowMoves.e.name,
    'Bank under a sail with A or D. Press F at the chime to bend your flight and earn a return.',
  ],
  [
    'f',
    bowMoves.f.name,
    'Ride the cable. Hit to swap ends. With no pin, vault straight through your target.',
  ],
  [
    'r',
    bowMoves.r.name,
    'Steer with A or D. Hit to rearm F. Tap attack on the high bell to bank a hook for your next ride.',
  ],
]
export function atCrest(a) {
  return a?.bow && a.id === 'e' && a.t >= 0.294 && a.t <= 0.538
}
export function pinDistance(g) {
  return hypot(g.pin.x - ox(g) - g.x, g.pin.z - oz(g) - g.z)
}
function plant(g, x, z) {
  g.pin = { x, z, at: g.time, until: g.time + pinLife }
  const f = g.field
  if (!f?.enemies) return false
  // A mooring meets the near face of a trunk or wall, never its far side.
  g.pin.x = f.x
  g.pin.z = f.z
  return f.moveSolid(g.pin, x, z, 0.36, false)
}
// Point to finite segment, including the case of a pin underneath Liora.
export function gap(x, z, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az
  const u = clamp(((x - ax) * dx + (z - az) * dz) / max(0.0001, dx * dx + dz * dz))
  return hypot(x - ax - u * dx, z - az - u * dz)
}
export function strung(g) {
  return (
    !!g.pin &&
    pinDistance(g) >= 5.6 &&
    gap(0, 0, g.x, g.z, g.pin.x - ox(g), g.pin.z - oz(g)) <= (g.field?.target?.boss ? 2.05 : 1.16)
  )
}
export function hasReturn(g) {
  return !!g.pin && g.pin.returnUntil > g.time
}
export function maintainLine(g) {
  if (
    g.pin &&
    (g.pin.until <= g.time ||
      pinDistance(g) > 21 ||
      g.restore ||
      g.field?.down ||
      g.field?.flight ||
      (g.field?.rift && g.field.state !== 'duel'))
  )
    g.pin = null
  const f = g.field,
    pin = g.pin
  if (!pin || !f?.enemies) return
  // The far leg of a stored bend was clear when we rode it. Check the moving
  // leg again as Liora strafes. At expiry the cable goes straight again.
  const stored = hasReturn(g)
  const hook = g.action?.id === 'f' && g.action.bend
  const x = stored ? pin.bendX : hook ? g.action.crossX : pin.x
  const z = stored ? pin.bendZ : hook ? g.action.crossZ : pin.z
  if (pin.checkX === f.x && pin.checkZ === f.z && pin.checkToX === x && pin.checkToZ === z) return
  pin.checkX = f.x
  pin.checkZ = f.z
  pin.checkToX = x
  pin.checkToZ = z
  if (!f.clearPath(x, z)) g.pin = null
}
export function beginBow(g, a, prior) {
  if (a.id === 'dash') return
  const d = g.distance,
    theta = atan2(g.x, g.z)
  a.bearing = theta
  a.startX = g.x + ox(g)
  a.startZ = g.z + oz(g)
  a.aimX = ox(g)
  a.aimZ = oz(g)
  a.range = d
  a.side = abs(g.steer) > 0.17 ? Math.sign(g.steer) : 1
  a.confirmed = 0
  if (a.id === 'e') {
    // Catch the wind on the opposite tack from the mooring. With no pin
    // leave one at the launch foot, then round the enemy to pull it taut.
    if (!g.pin) plant(g, a.startX, a.startZ)
    const angle = atan2(ox(g) - g.pin.x, oz(g) - g.pin.z)
    a.arc = turn(theta, angle)
    a.cross = abs(a.arc) > 1.8
    if (a.cross) a.arc = a.side * PI
  }
  if (a.id === 'f') {
    a.crest = (atCrest(prior) && !!(prior.confirmed & 1)) || !!g.pin?.caught
    if (g.pin) g.pin.caught = false
    if (g.field?.enemies) a.grazed = new Set()
    a.loaded = strung(g)
    if (!g.pin || pinDistance(g) < 0.75) {
      const beyond = min(3.62, 14 - d)
      a.blocked = plant(g, ox(g) - sin(theta) * beyond, oz(g) - cos(theta) * beyond)
    }
    a.endX = g.pin.x
    a.endZ = g.pin.z
    // At the apex, hook the enemy as a pulley. Otherwise the cable is
    // straight, even if the old target moved or another one is now locked.
    const dx = a.endX - a.startX,
      dz = a.endZ - a.startZ
    const u = clamp(((a.aimX - a.startX) * dx + (a.aimZ - a.startZ) * dz) / max(0.001, dx * dx + dz * dz))
    a.returning = hasReturn(g)
    a.crossX = a.returning ? g.pin.bendX : a.crest ? a.aimX : a.startX + dx * u
    a.crossZ = a.returning ? g.pin.bendZ : a.crest ? a.aimZ : a.startZ + dz * u
    g.pin.returnUntil = 0
    a.bend = a.crest || a.returning
    a.dir = atan2(a.crossX - a.startX, a.crossZ - a.startZ)
    a.exit = atan2(a.endX - a.crossX, a.endZ - a.crossZ)
    a.landing = atan2(a.aimX - a.endX, a.aimZ - a.endZ)
    g.pin.until = max(g.pin.until, g.time + 0.65)
  }
  if (a.id === 'r') {
    a.loaded = strung(g)
    a.helm = 0
    g.pin = null
  }
}
export function moveBow(g, a, m, before, dt) {
  const t = a.t,
    id = a.id
  const step = (l, h) => ease(l, h, t) - ease(l, h, before)
  const steer = g.steer ?? 0
  const theta = a.bearing
  if (id === 'f') {
    // Interpolate two half flights at a fixed contact time. Move by deltas
    // so a world obstacle cannot be crossed by the next animation sample.
    const u = step(0.126, 0.348),
      v = step(0.348, 0.562)
    g.x += (a.crossX - a.startX) * u + (a.endX - a.crossX) * v
    g.z += (a.crossZ - a.startZ) * u + (a.endZ - a.crossZ) * v
    a.vault = t > 0.13 && t < 0.548
    if (a.blocked && !a.confirmed && t >= 0.562) g.pin = null
    g.yaw =
      a.from + turn(a.from, a.dir) * ease(0, 0.12, t) + turn(a.dir, a.landing) * ease(0.338, 0.65, t)
    return
  }
  if (id === 'e') {
    if (t < 0.09 && abs(steer) > 0.2) {
      a.side = Math.sign(steer)
      if (a.cross) a.arc = a.side * PI
    }
    const sweep = ease(0.086, 0.772, t)
    const drop = sin(PI * sweep)
    const limit = min(1, 6 / max(1, a.range))
    const angle = theta + limit * (a.arc * sweep + (a.cross ? 0 : a.side * 0.97 * drop))
    const r = a.range + (max(a.range - 3.8, min(5.4, a.range + 3.8)) - a.range) * sweep - 2.36 * drop
    const radius = max(1.6, r)
    const x = sin(angle) * radius,
      z = cos(angle) * radius
    g.x += x - (a.px ?? a.x)
    g.z += z - (a.pz ?? a.z)
    a.px = x
    a.pz = z
  } else if (id === 'r') {
    if (t < catchClose && abs(steer) > 0.13) a.helm = steer
    if (before < catchOpen && t >= catchOpen && !a.tried) g.emit('cue', ['vl_taut', 0.71, 1.19])
    const rise = ease(0.46, 1.19, t),
      pull = ease(1.19, 3.09, t),
      dive = ease(3.213, 3.75, t)
    const excess = max(0, a.range - 18)
    const radius =
      a.range +
      (min(a.range, 3.8) - a.range + excess) * rise +
      (6.15 - min(a.range, 3.8)) * pull -
      2.68 * dive
    const angle = theta + a.helm * 1.14 * ease(3.22, 3.99, t)
    g.x += sin(angle) * radius - (a.px ?? a.x)
    g.z += cos(angle) * radius - (a.pz ?? a.z)
    a.px = sin(angle) * radius
    a.pz = cos(angle) * radius
    if (before < 4.05 && t >= 4.05 && a.confirmed & 2 && g.hp) {
      // Catching the draw preserves the original axis. A banked landing
      // can turn a corner around the next target like a Crosswind hook.
      const axis = a.caught ? theta : angle
      plant(g, ox(g) - sin(axis) * 4.1, oz(g) - cos(axis) * 4.1)
      g.pin.caught = !!a.caught
      g.cd.f = 0
      if (a.loaded) g.cd.e = 0
    }
  } else {
    // Preserve directional input even during draw and follow-through.
    if (g.moveDir != null) {
      const d = dt * (id === 'q' ? 3.15 : 3.93)
      g.x += sin(g.moveDir) * d
      g.z += cos(g.moveDir) * d
    }
    const recoil = id === 'q' ? 1.525 : id === 'c' ? 0.72 : 0.145
    const u = step(m.release - 0.055, m.release + 0.219)
    g.x += sin(theta) * u * recoil
    g.z += cos(theta) * u * recoil
  }
  a.dir = atan2(-g.x, -g.z)
  g.yaw = a.from + turn(a.from, a.dir) * ease(0, 0.121, t)
}
// A cable that misses can still be used for movement, never for remote hits.
export function passHits(g, a) {
  if (a.id === 'r') return a.range <= 18
  if (a.id !== 'f') return true
  const radius = g.field?.target?.boss ? 2.28 : 1.42
  return g.distance <= radius && hypot(a.crossX - ox(g), a.crossZ - oz(g)) <= radius
}
export function bowPower(g, a) {
  if (a.id === 'f') return a.crest ? 1.31 : a.loaded ? 1.19 : 0.89
  if ('abc'.includes(a.id) && strung(g)) return 1.45
  return 1
}
export function contactBow(g, a, i) {
  a.confirmed |= 1 << i
  if (a.id === 'e' && i === 0 && !g.cd.f) g.emit('cue', ['vl_taut', 0.7, 1.28])
  if (g.restore || !g.hp) {
    if (a.id === 'f' && a.crest) g.cd.f = 0
    g.pin = null
    return
  }
  if (a.id === 'q') {
    const angle = atan2(g.x, g.z)
    plant(g, ox(g) - sin(angle) * 3.96, oz(g) - cos(angle) * 3.96)
  } else if (a.id === 'f') {
    plant(g, a.startX, a.startZ)
    if (a.crest) {
      // Rewind the bend once. Do not track the victim on the return.
      g.pin.bendX = a.crossX
      g.pin.bendZ = a.crossZ
      g.pin.returnUntil = g.time + 1.45
      g.cd.f = 0
      g.emit('cue', ['vl_taut', 0.57, 1.68])
    }
  } else if ('abc'.includes(a.id) && strung(g)) {
    a.strike = true
    g.cd.e = max(0, g.cd.e - 0.65)
    if (a.id === 'c') g.pin.until = g.time + pinLife
    g.emit('cue', ['vl_taut', 0.36, 1.09 + 0.09 * g.chain])
  }
}
