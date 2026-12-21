// Angles are measured around the opponent. The end of one stroke is a
// possible take-off foot for the next, even if its recovery was cancelled.
const { sin, cos, atan2, min, max, abs, PI } = Math
const rad = PI / 180
const delta = (a, b) => atan2(sin(b - a), cos(b - a))
const ease = (l, h, x) => {
  const t = max(0, min(1, (x - l) / (h - l)))
  return t * t * (3 - 2 * t)
}
export const twinMoves = {
  a: {
    length: 0.38,
    cancel: 0.216,
    hit: [0.135],
    hands: [1],
    power: 269,
    reach: 2.23,
    area: 1.16,
    chase: 2.53,
    sweep: 25,
    lead: 1,
    cues: [[0.027, 'ks_ivory', 0.54, 1.18, 0.31]],
  },
  b: {
    length: 0.42,
    cancel: 0.235,
    hit: [0.148],
    hands: [-1],
    power: 288,
    reach: 2.24,
    area: 1.27,
    chase: 1.66,
    sweep: 30,
    lead: -1,
    cues: [[0.063, 'ks_red', 0.64, 1.08, -0.36]],
  },
  c: {
    length: 0.602,
    cancel: 0.401,
    hit: [0.133, 0.316],
    hands: [1, -1],
    power: 282,
    mult: [0.79, 1.43],
    reach: 2.36,
    area: 1.78,
    chase: 1.86,
    sweep: 48,
    lead: 1,
    cues: [
      [0.018, 'ks_ivory', 0.5, 1, 0.4],
      [0.211, 'ks_red', 0.66, 0.85, -0.42],
    ],
  },
  dash: {
    length: 0.46,
    hit: [],
    cool: 0.65,
    move: [0.025, 0.385, 3.25],
    cancel: 0.26,
    cues: [
      [0, 'ks_wings', 0.34, 1.67],
      [0.046, 'ks_reed', 0.41, 1.4],
    ],
  },
  q: {
    name: 'Reedrunner',
    length: 0.89,
    cancel: 0.692,
    cool: 3.55,
    hit: [0.288, 0.438, 0.607],
    hands: [1, -1, 1],
    mult: [0.82, 0.88, 1.3],
    power: 574,
    reach: 2.42,
    area: 1.87,
    chase: 8.83,
    sweep: 77,
    lead: 1,
    cues: [
      [0, 'ks_pluck', 0.45, 1.31],
      [0.063, 'ks_reed', 0.78, 0.82, 0.36],
      [0.19, 'ks_ivory', 0.67, 1.26, 0.38],
      [0.358, 'ks_red', 0.67, 1.28, -0.4],
      [0.455, 'ks_ivory', 0.73, 0.79, 0.36],
    ],
  },
  e: {
    name: 'Counterfold',
    length: 1.036,
    cancel: 0.836,
    cool: 4.9,
    hit: [0.156, 0.323, 0.536, 0.747],
    hands: [-1, 1, -1, 1],
    mult: [0.82, 0.94, 0.96, 1.42],
    power: 575,
    reach: 2.45,
    area: 2.02,
    chase: 3.22,
    sweep: 139,
    lead: 1,
    cues: [
      [0.005, 'ks_fold', 0.97, 1.04, -0.35],
      [0.074, 'ks_red', 0.31, 1.25, -0.31],
      [0.222, 'ks_ivory', 0.39, 1.27, 0.35],
      [0.37, 'ks_hinge', 0.5, 1.5],
      [0.425, 'ks_red', 0.37, 0.9, -0.38],
      [0.562, 'ks_fold', 0.91, 1.26, 0.29],
      [0.619, 'ks_ivory', 0.41, 0.96, 0.37],
    ],
  },
  f: {
    name: 'Scissor Gate',
    length: 1.164,
    cancel: 0.947,
    cool: 6.6,
    hit: [0.231, 0.462, 0.836],
    hands: [-1, 1, 0],
    mult: [0.76, 0.91, 2.36],
    power: 751,
    reach: 2.57,
    area: 2.5,
    chase: 4.62,
    sweep: 88,
    lead: -1,
    cues: [
      [0, 'ks_shear', 0.41, 0.73],
      [0.141, 'ks_red', 0.65, 0.97, -0.32],
      [0.314, 'ks_ivory', 0.69, 0.82, 0.37],
      [0.393, 'ks_tear', 0.6, 1.6],
      [0.77, 'ks_shear', 0.88, 0.87],
      [0.843, 'ks_pluck', 0.66, 0.79],
    ],
  },
  r: {
    name: 'Six Views of Dawn',
    length: 4.24,
    cancel: 4.24,
    cool: 15,
    hit: [1.015, 1.33, 1.595, 1.838, 2.047, 2.233, 3.126],
    hands: [1, -1, 1, -1, 1, -1, 0],
    mult: [0.93, 1, 1.07, 1.14, 1.21, 1.27, 5.36],
    power: 938,
    reach: 2.86,
    area: 4.75,
    chase: 12.25,
    sweep: 0,
    lead: 1,
    cues: [
      [0.012, 'ks_breath', 0.62, 1.09],
      [0.122, 'ks_gold', 0.48, 0.72],
      [0.412, 'ks_fold', 0.77, 0.64],
      [0.51, 'ks_wings', 0.48, 0.86, -0.4],
      [0.744, 'ks_reed', 0.87, 0.68, 0.41],
      ...[1.015, 1.33, 1.595, 1.838, 2.047, 2.233].flatMap((mark, i) => [
        [mark - 0.1, i % 2 ? 'ks_red' : 'ks_ivory', 0.71, 0.92 + i * 0.063, i % 2 ? -0.48 : 0.48],
        [mark, 'ks_pluck', 0.55, [0.74, 0.88, 0.99, 1.11, 1.32, 1.48][i]],
      ]),
      [2.267, 'ks_drum', 0.68, 0.79],
      [2.418, 'ks_tear', 0.48, 1.36],
      [2.938, 'ks_hinge', 0.56, 0.72],
      [3.063, 'ks_shear', 0.91, 0.89],
      [3.126, 'ks_part', 0.91, 0.92],
      [3.183, 'ks_drum', 0.83, 0.74],
      [3.293, 'ks_wings', 0.44, 1.08, 0.25],
      [3.437, 'ks_gold', 0.52, 1.23],
    ],
  },
}
export const twinEntries = [
  ['q', twinMoves.q.name, 'Chase with three cuts. Hold A or D to curve around your mark.'],
  ['e', twinMoves.e.name, 'Cut around a flank. Hit 60° from the first cut to open a fold.'],
  [
    'f',
    twinMoves.f.name,
    'Release steering to return. Strike the marked side for +640 damage and −1.4s on Q.',
  ],
  ['r', twinMoves.r.name, 'Carve six views into gold leaf. Close both blades to split the sun.'],
]
export const twinCues = 'ivory red bite reed pluck fold hinge shear tear breath wings drum part gold'
  .split(' ')
  .map((k) => 'ks_' + k)
const enemy = (g) => (g.field?.enemies ? g.field.target : (g.field ?? null))
export function activeFold(g) {
  const fold = g.fold
  return fold && fold.until >= g.time && enemy(g) === fold.target && g.hp > 0 ? fold : null
}
export function beginTwin(g, a) {
  if (a.id === 'dash') return
  const m = twinMoves[a.id]
  a.bearing = atan2(g.x, g.z)
  a.aimAt = 0
  a.initialTurn = delta(a.bearing + PI, g.yaw)
  a.approach = min(m.chase, max(0, g.distance - 1.385))
  a.entrySide = a.side = Math.abs(g.steer) > 0.18 ? Math.sign(g.steer) : m.lead
  a.turnSpeed = 0
  a.confirmed = 0
  if (a.id === 'r') g.fold = null
  // The return is a steering assist, never a snap. Live input wins.
  if (a.id === 'f' && activeFold(g)?.open) a.home = g.fold.angle
}

// Spend travel in small increments toward the current target. That lets
// solid obstacles stop a cut, even after the target moves.
export function moveTwin(g, a, m, prev, dt) {
  const t = a.t,
    ult = a.id === 'r',
    f = g.field
  if (f?.enemies && !ult && ((f.locked && f.locked !== f.target) || (f.target && !f.target.hp))) {
    f.aim(g, a.id, m)
    a.dir = atan2(-g.x, -g.z)
    a.home = undefined
    a.aimAt = prev
    a.initialTurn = delta(atan2(g.x, g.z) + PI, g.yaw)
    g.fold = null
  }
  const r = g.distance,
    yaw = r > 0.001 ? atan2(g.x, g.z) : a.bearing
  const start = ult ? 0.51 : 0.012
  const end = m.hit[0] + (a.id === 'q' ? 0.026 : 0.01)
  const step = (l, h) => ease(l, h, t) - ease(l, h, prev)
  if (f?.enemies && !f.target && !ult) {
    // Outside a pack, follow the player's heading rather than orbiting the
    // imaginary camera aim point. A whiff still has finite root travel.
    const aim = g.moveDir ?? a.dir
    a.dir += delta(a.dir, aim) * (1 - Math.exp(-dt * 14))
    g.yaw = a.dir + a.initialTurn * (1 - ease(0, 0.116, t - a.aimAt))
    const dist = min(m.chase, a.id === 'q' ? 5.3 : 1.58) * step(start, m.cancel)
    g.x += sin(a.dir) * dist
    g.z += cos(a.dir) * dist
    return
  }
  const budget = a.approach * (0.96 * step(start, end) + 0.04 * step(end, m.cancel))
  const boss = f?.enemies && f.target?.boss
  const range = boss ? 2.38 : f?.target?.elite ? 1.64 : 1.385
  const steer = g.steer ?? (g.moveDir == null ? 0 : sin(g.moveDir - yaw))
  const drive = g.drive ?? (g.moveDir == null ? 0 : -cos(g.moveDir - yaw))
  const custom = abs(steer) > 0.18
  const returning = a.home !== undefined && !custom
  if (custom) a.side = Math.sign(steer)
  const pace = ult ? 0 : custom ? steer : a.side * ('abc'.includes(a.id) ? 0.24 : 0.88)
  a.turnSpeed += (pace - a.turnSpeed) * (1 - Math.exp(-dt * 23))
  const body = max(range, r - budget)
  const pressure = min(6.4 * dt, r - range)
  const pursuit =
    t > end && t < m.cancel && !ult && r > range && r < m.reach + 1.45 && drive >= -0.23 ? pressure : 0
  const retreat = !ult && drive < -0.23 ? -drive * dt * 3.6 : 0
  const d = r - min(max(0, r - range), budget + pursuit) + retreat
  // Apply tangential velocity, including when radial travel has stopped.
  // Capping the arc length keeps a distant miss from becoming a teleport.
  const sweep = m.sweep * rad * step(0.02, m.cancel)
  let spin = a.turnSpeed * sweep
  if (returning) {
    const diff = delta(yaw, a.home)
    spin = Math.sign(diff) * min(abs(diff), PI * step(0.04, 0.802))
  }
  if (ult) {
    // Six staggered, planted cuts. Finish back at the viewing side.
    spin =
      0.69 * step(0.72, 1.04) +
      0.91 * step(1.055, 1.37) -
      0.66 * step(1.39, 1.61) -
      0.94 * step(1.62, 1.87) -
      0.94 * step(1.88, 2.07) -
      0.65 * step(2.075, 2.28) +
      1.59 * step(2.52, 3.141)
  }
  const cap = ((ult ? 16 : 8.9) * dt) / max(body, 0.5)
  const theta = yaw + max(-cap, min(cap, spin))
  g.x = sin(theta) * d
  g.z = cos(theta) * d
  a.dir = theta + PI
  g.yaw = a.dir + a.initialTurn * (1 - ease(0, ult ? 0.32 : 0.116, t - a.aimAt))
}

export function closesFold(g, a) {
  const fold = activeFold(g)
  return a.id !== 'r' && fold?.open && abs(delta(fold.angle, atan2(g.x, g.z))) <= 24 * rad
}
export function contactTwin(g, a, i, closed) {
  a.confirmed |= 1 << i
  if (a.id === 'r') return
  const angle = atan2(g.x, g.z)
  const fold = activeFold(g)
  if (closed) {
    g.cd.q = max(0, g.cd.q - 1.4)
    a.closed = i
    g.emit('cue', ['ks_hinge', 0.68, 0.84])
  }
  if (!g.hp || g.restore) g.fold = null
  else if (!fold || closed) {
    g.fold = { angle, target: enemy(g), open: false, until: g.time + 2, closedAt: closed ? g.time : -10 }
  } else if (!fold.open && abs(delta(fold.angle, angle)) >= 60 * rad) {
    fold.open = true
    fold.until = g.time + 1.85
    g.emit('cue', ['ks_hinge', 0.49, 1.22])
  }
}
