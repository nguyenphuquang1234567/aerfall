import {
  slashes,
  sounds as flightCues,
  phantomClips,
  cueSide,
  lockCut,
  inCut,
  phantomStep,
} from './phantom.js'
import { blows, riseAt, muster, lock, inReach, cross } from './retainers.js'
import { vows, cues, verses, inscribe, bound, listen, dancerPose } from './bond.js'
import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, clamp, turn, lerp } from '../combat.js'
const { cos, sin, hypot, abs, atan2, min, max, PI } = Math
// Contact time, command, advance notice, damage, transient, camera impulse.
// Animation, audio, collision and the ground inlay all read this one score.
function score(name, length, orders, music, ultimate = false) {
  return {
    name,
    length,
    orders,
    music,
    ultimate,
    beats: orders.map((o) => o[0]),
    forces: orders.map((o) => o[5]),
  }
}
export const moves = {
  retainers: score('Three Before Me', 5.48, blows, [
    [0.09, 'draw', 0.44],
    [0.46, 'plant', 0.85],
    [0.48, 'tomb', 0.4],
    ...riseAt.map((t, i) => [t, 'unfold', 0.53, 1.21 - 0.18 * i, [-0.48, 0.48, 0.11][i]]),
    [1.51, 'rush', 0.57, 1.22, -0.46],
    [1.97, 'dust', 0.34, 1.26],
    [2.24, 'heave', 0.66, 1, 0.42],
    [2.7, 'dust', 0.38, 0.87],
    [2.84, 'vaultaxe', 0.51],
    [3.48, 'dust', 0.36],
    [3.56, 'reel', 0.61],
    [4.005, 'draw', 0.59, 1.34],
    [4.16, 'rush', 0.75, 0.81, 0.58],
    [4.62, 'dust', 0.51, 0.77],
  ]),
  sisters: score('Eternal Sisterhood', 36.8, vows, cues, true),
  heir: score(
    'A Sword by Inheritance',
    4.32,
    [
      [1.36, 'legacy', 1.32, 3020, 'iaido', 0.46],
      [2.41, 'legacy', 0.98, 2720, 'silver', 0.42],
      [3.56, 'legacy', 1.09, 3510, 'cutoff', 0.67],
    ],
    [
      [0, 'silver'],
      [0.78, 'velvet', 0.34, 1.35],
      [1.51, 'hush', 0.47],
      [2.43, 'silk', 0.51, 1.26],
      [3.17, 'silver'],
      [3.56, 'iaido', 0.65],
    ],
  ),
  tailor: score(
    'The Tailor’s Due',
    3.94,
    [
      [1.56, 'close', 1.43, 3420, 'snip', 0.63],
      [2.98, 'open', 1.34, 3740, 'scissor', 0.71],
    ],
    [
      [0, 'scissor', 0.7, 1.23],
      [1.3, 'silver'],
      [1.85, 'key', 0.52],
      [2.67, 'velvet', 0.41, 1.61],
      [2.98, 'snip', 0.74],
    ],
  ),
  trace: score(
    'A Body Remembers',
    4.76,
    [
      [2.52, 'past', 2.43, 3470, 'needle', 0.58],
      [3.92, 'future', 1.32, 3750, 'glass', 0.64],
    ],
    [
      [0, 'key'],
      [0.47, 'tick', 0.48],
      [1.04, 'tick', 0.46, 1.15],
      [1.61, 'tick', 0.51, 1.32],
      [1.86, 'breath', 0.4],
      [2.61, 'pluck', 0.42],
      [3.45, 'velvet', 0.41],
      [3.92, 'iaido', 0.75],
    ],
  ),
  phantom: score('Phantom Requiem', 3.5, slashes, flightCues),
  ball: score(
    'Waltz of the Unburied',
    21.8,
    [
      [5.47, 'partner', 3.37, 3880, 'shoe', 0.52],
      [7.72, 'partner', 2.17, 3190, 'chime', 0.54],
      [9.77, 'partner', 1.99, 3540, 'shoe', 0.62],
      [11.79, 'partner', 1.96, 3350, 'chime', 0.57],
      [13.94, 'partner', 2.05, 3740, 'shoe', 0.72],
      [16.09, 'partner', 2.05, 4110, 'glass', 0.79],
      [19.32, 'chandelier', 3.11, 8350, 'fall', 1.21],
    ],
    [
      [0, 'dancers', 0.77],
      [0.34, 'key', 0.54],
      [1.7, 'hush', 0.39],
      [3.12, 'velvet', 0.39],
      [4.05, 'waltz', 0.66],
      [5.47, 'iaido', 0.48],
      [7.72, 'needle', 0.53],
      [9.77, 'iaido', 0.49],
      [11.79, 'needle', 0.55],
      [13.94, 'silk', 0.67],
      [15.1, 'pull', 0.63],
      [16.2, 'loom', 0.56],
      [17.23, 'velvet', 0.7, 1.52],
      [18.83, 'silver', 0.94],
      [19.32, 'palm', 0.51, 0.78],
      [19.49, 'silver', 0.42, 1.53],
      [20.02, 'bye', 0.62],
    ],
    true,
  ),
  ninth: score(
    'The Ninth String',
    24.4,
    [
      [4.84, 'hand', 2.29, 4140, 'palm', 0.74],
      [6.73, 'suture', 1.81, 3300, 'pluck', 0.61],
      [9.12, 'hand', 2.31, 4470, 'palm', 0.87],
      [11.2, 'suture', 1.94, 3610, 'pluck', 0.65],
      [13.03, 'thrall', 1.74, 3350, 'iaido', 0.65],
      [14.71, 'thrall', 1.61, 3610, 'cutoff', 0.71],
      [16.85, 'thrall', 2.02, 4130, 'iaido', 0.79],
      [21.34, 'sever', 4.37, 9760, 'grave', 1.26],
    ],
    [
      [0, 'hush'],
      [0.54, 'pull', 0.76],
      [1.7, 'loom', 0.58],
      [3.61, 'velvet', 0.56, 1.45],
      [5, 'glass', 0.33],
      [7.17, 'loom', 0.6],
      [8.31, 'velvet', 0.5, 1.62],
      [9.12, 'glass', 0.56],
      [10.04, 'choir', 0.73],
      [11.49, 'pull', 0.61],
      [12.56, 'silver'],
      [14.03, 'silver', 0.66, 1.21],
      [16.22, 'silver', 0.74, 0.82],
      [17.23, 'breath', 0.55],
      [18.27, 'loom', 0.58],
      [19.11, 'velvet', 0.68, 1.56],
      [20.67, 'key', 0.45, 1.44],
      [21.27, 'iaido', 0.55, 0.75],
      [21.34, 'pluck', 0.97, 0.78],
      [21.44, 'silk', 0.54, 0.62],
      [22.99, 'breath', 0.77, 0.92],
    ],
    true,
  ),
}
export const sounds =
  'hush silver iaido velvet scissor snip key tick glass breath needle silk dancers waltz shoe chime fall pull choir loom palm pluck cutoff grave bye plant tomb unfold pike scythe axe reel verdict dust draw rush heave vaultaxe heirloom carmine ivory harrow coronet spindle'
    .split(' ')
    .concat(phantomClips)
    .map((k) => 'kn_' + k)
const cue = (g, k, vol = 0.57, rate = 1, pan = 0) => g.emit('cue', ['kn_' + k, vol, rate, pan])
const pt = (x, z) => ({ x, z })
function limit(q, r = 10) {
  const s = min(1, r / max(0.001, hypot(q.x, q.z)))
  q.x *= s
  q.z *= s
  return q
}
function near(p, x, z) {
  return hypot(x - p.x, z - p.z)
}
export const directions = {
  pierce: 'Sidestep or attack on contact',
  reap: 'Step inside the sweep',
  inter: 'Leave the landing site',
  execute: 'Sidestep or attack on contact',
  ...verses,
  legacy: 'Slip inside the sword’s reach',
  close: 'Leave the open blades',
  open: 'Return between the blades',
  past: 'Lead the nails away, then leave',
  future: 'Return to your footprints',
  flank: 'Sidestep or parry on contact',
  reverse: 'Backhand · move across',
  oblique: 'Downstroke · sidestep',
  ascend: 'Low draw · keep moving',
  sentence: 'Wait for the final draw',
  partner: 'Follow the ivory dancer',
  chandelier: 'Take her last hand',
  hand: 'Bait the palm, leave its print',
  suture: 'Leave the hooked fingers',
  thrall: 'Move between the falling swords',
  sever: 'Shelter in either handprint',
}
// Positive inside danger. Coordinates and tolerances are mirrored in inlay.js.
// Points of the remembered walk are fixed as they are played, never predicted.
export function danger(p, x, z) {
  if (!p || p.canceled) return false
  const d = near(p, x, z)
  if (p.phantom) return inCut(p, x, z)
  switch (p.kind) {
    case 'pierce':
    case 'reap':
    case 'inter':
    case 'execute':
      return inReach(p, x, z)
    case 'write':
    case 'read':
    case 'scissors':
    case 'pin':
    case 'prison':
    case 'filament':
    case 'fold':
    case 'locket':
      return bound(p, x, z)
    case 'legacy':
      return d >= p.inner && d <= p.r
    case 'close':
    case 'open': {
      const u = (x - p.x) * cos(p.yaw) - (z - p.z) * sin(p.yaw)
      const v = (x - p.x) * sin(p.yaw) + (z - p.z) * cos(p.yaw)
      const caught = abs(u) <= 0.69 * v + 1.14 && v >= -1.1
      return p.kind === 'close' ? caught : !caught
    }
    case 'past':
    case 'future':
      return p.nodes.some((q) => near(q, x, z) <= p.r) === (p.kind === 'past')
    case 'chandelier':
    case 'partner':
      return d > p.r
    case 'hand':
      return d < p.r
    case 'suture':
      return p.nodes.some((q) => near(q, x, z) < p.r)
    case 'thrall':
      return p.nodes.some((q) => Math.abs((x - q.x) * cos(p.yaw) - (z - q.z) * sin(p.yaw)) < p.r)
    case 'sever':
      return !p.nodes.some((q) => near(q, x, z) <= p.r)
  }
}
const hints = [
  'Take the first hand',
  'Turn with her',
  'Change partners',
  'Turn back',
  'Change partners',
  'One last turn',
]
const turns = [0, 0.87, 1.96, 1.11, 0.04, -0.85, -2.3]
// Exchange the ivory costume between two physical dancers as they cross.
export function handoff(t) {
  return smooth(7.86, 9.34, t) - smooth(11.93, 13.51, t)
}
export function dancer(a, t) {
  let turn = 0
  for (let j = 1; j < a.beats.length; j++) {
    const start = a.beats[j - 1] + 0.14
    turn += (turns[j] - turns[j - 1]) * smooth(start, a.beats[j] - 0.43, t)
  }
  return a.yaw + a.sign * turn
}
function order(f, g, a, i) {
  const [time, kind, lead, damage, hit] = a.orders[i],
    T = pt(f.x, f.z)
  const yaw = atan2(g.x, g.z),
    sign = a.sign
  const p = {
    time,
    kind,
    lead,
    damage,
    hit,
    start: a.t,
    index: i,
    x: T.x,
    z: T.z,
    yaw,
    r: 0,
    nodes: [],
    hint: directions[kind],
  }
  const H = a.marks[0]
  if (a.id === 'phantom') {
    p.phantom = true
    lockCut(p, a)
    a.marks.push(p)
    return
  }
  switch (kind) {
    case 'pierce':
    case 'reap':
    case 'inter':
    case 'execute':
      lock(p, a)
      break
    case 'write':
    case 'read':
    case 'scissors':
    case 'pin':
    case 'prison':
    case 'filament':
    case 'fold':
    case 'locket':
      inscribe(p, a)
      break
    case 'legacy': {
      const origin = i
        ? limit(
            pt(
              T.x + sin(yaw + sign * (i === 1 ? 1.87 : -1.4)) * 3.45,
              T.z + cos(yaw + sign * (i === 1 ? 1.87 : -1.4)) * 3.45,
            ),
            12,
          )
        : pt(f.ox, f.oz)
      p.x = origin.x
      p.z = origin.z
      p.r = i === 0 ? max(6.53, g.distance + 1.92) : i === 1 ? 6.1 : 7.38
      p.inner = i === 1 ? 1.81 : 2.27
      if (i === 2) f.leap = { x: f.ox, z: f.oz, X: p.x, Z: p.z, start: a.t, span: 0.63 }
      break
    }
    case 'close': {
      // Hinge five metres behind the target. The wide side can never
      // face the rim with no usable escape on either side.
      const ang = atan2(T.x, T.z) + sign * 0.28
      p.x -= 5.42 * sin(ang)
      p.z -= 5.42 * cos(ang)
      p.yaw = ang
      break
    }
    case 'open':
      p.x = H.x
      p.z = H.z
      p.yaw = H.yaw
      break
    case 'past':
      p.nodes.push(T)
      p.r = 2.47
      break
    case 'future':
      p.nodes = H.nodes
      p.r = 2.94
      break
    case 'partner':
    case 'chandelier': {
      p.yaw = dancer(a, time)
      p.x = sin(p.yaw) * 6.1
      p.z = cos(p.yaw) * 6.1
      p.r = kind === 'chandelier' ? 3.23 : i === 0 ? 3.86 : 3.17
      if (kind === 'partner') p.hint = hints[i]
      break
    }
    case 'hand': {
      const lock = limit(T, 9.9)
      p.x = lock.x
      p.z = lock.z
      p.r = 4.68
      p.yaw = a.yaw
      break
    }
    case 'suture': {
      const anchor = a.marks[i - 1]
      p.x = anchor.x
      p.z = anchor.z
      p.r = 2.47
      const reach = atan2(f.x - p.x, f.z - p.z)
      for (let k = -2; k <= 2; k++)
        p.nodes.push(pt(p.x + sin(reach + k * 0.84) * 5.07, p.z + cos(reach + k * 0.84) * 5.07))
      break
    }
    case 'thrall': {
      p.yaw = a.yaw + (sign * (i - 5) * PI) / 3
      p.r = i === 6 ? 1.85 : 1.56
      for (let k = -2; k <= 2; k++)
        p.nodes.push(pt(f.x + cos(p.yaw) * k * 6.1, f.z - sin(p.yaw) * k * 6.1))
      break
    }
    case 'sever':
      p.yaw = a.view
      p.x = p.z = 0
      p.nodes = [H, a.marks[2]]
      p.r = 3.49
      break
  }
  a.marks.push(p)
}
const normals = ['heir', 'tailor', 'trace', 'phantom', 'retainers']
class Opera extends Theatre {
  kurome = true
  sounds = { enter: 'kn_hush', win: 'kn_bye', lost: 'kn_cutoff', perfect: 'kn_chime' }
  introScore = [
    [0.31, 'kn_silver', 0.54],
    [2.2, 'kn_breath', 0.47],
    [3.28, 'kn_pull', 0.57],
    [5.23, 'kn_key', 0.68],
    [6.82, 'kn_iaido', 0.65],
  ]
  parry = -10
  history = []
  counters = [0, 0, 0, 0, 0]
  get current() {
    return this.cast?.marks[this.cast.fired]
  }
  get shelter() {
    const p = this.current
    return !!p && !p.canceled && !danger(p, this.x, this.z)
  }
  get hint() {
    const p = this.current
    if (p?.kind === 'sentence' && this.cast.t >= 2.47) return 'Step aside or parry'
    return p?.hint || this.cast?.hint || ''
  }
  resolve(g) {
    // Her knees are above head height during the last sword lift. Keep
    // the straight return route underneath her open even from the far rim.
    if (
      (this.cast?.id === 'retainers' && this.cast.t >= 4.14 && this.cast.t < 4.6) ||
      (this.cast?.id === 'phantom' && this.cast.t >= 0.415 && this.cast.t < 3.1) ||
      this.cast?.id === 'sisters' ||
      (this.cast?.id === 'ninth' && this.cast.t >= 16.86 && this.cast.t < 21.64)
    ) {
      this.x = g.x + this.ox
      this.z = g.z + this.oz
      limit(this, rim)
      g.x = this.x - this.ox
      g.z = this.z - this.oz
    } else super.resolve(g)
  }
  select(g) {
    // Choose an unrepeated phrase in response to spacing and player habits.
    const scores = [
      g.distance < 5 ? 3 : 1,
      g.distance > 7 ? 2 : 1,
      hypot(g.vx, g.vz) > 2.6 ? 3 : 0.4,
      g.distance > 5 ? 2.9 : 1.5,
      this.index === 0 ? 5 : 2.35,
    ]
    let best = -Infinity,
      n = 0
    for (let j = 0; j < (g.hard ? 5 : 4); j++) {
      const w = scores[j] - this.counters[j] * 2.6 + ((j + this.index + this.phase) % 4) * 0.32
      if (w > best && !this.history.includes(normals[j])) {
        n = j
        best = w
      }
    }
    this.history.unshift(normals[n])
    this.history.length = min(2, this.history.length)
    this.counters[n]++
    this.index++
    return normals[n]
  }
  conduct(g, id) {
    const spec = moves[id],
      sign = ++this.serial % 2 ? 1 : -1
    const a = (this.cast = {
      ...spec,
      id,
      serial: this.serial,
      sign,
      t: 0,
      fired: 0,
      marks: [],
      sound: 0,
      yaw: atan2(this.x, this.z),
      view: this.view ?? 0,
      hint: directions[spec.orders[0][1]],
    })
    if (a.ultimate) {
      if (g.hard && id === 'ninth') this.encore = true
      const next = id === 'ball' || (g.hard && id === 'ninth') ? 2 : 3
      if (next > this.phase) {
        this.phase = next
        this.ultCycle = 0
      }
      this.index = 0
      this.hpGate = false
      this.poise = 10300
    }
    if (id === 'phantom') {
      a.bearing = atan2(g.x, g.z)
      a.back = g.yaw + PI
      a.origin = pt(this.ox, this.oz)
    }
    if (id === 'retainers') muster(a, this)
    if (id === 'sisters') {
      a.choice = this.x * cos(a.view) - this.z * sin(a.view) < 0 ? -1 : 1
      a.ku = dancerPose(a, false, {})
      a.sis = dancerPose(a, true, {})
      a.freed = 0
      a.hint = 'Watch the sisters'
    }
    if (id === 'ball') {
      a.yaw += sign * 0.864
      a.hint = 'Find the ivory dancer'
    }
    if (id === 'ninth') a.hint = 'Remember where her hands fall'
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    if (this.flightPlan) {
      const p = this.flightPlan
      p.t += dt
      const k = smooth(0.13, 0.75, p.t)
      this.move(g, p.x * (1 - k), p.z * (1 - k))
      this.faceInFlight(g, k)
      if (p.t >= 0.84) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    if (this.hpGate) this.open = 0
    if (this.open) {
      this.open = max(0, this.open - dt)
      if (!this.open) this.poise = 10300
      return
    }
    if (!this.hpGate && !this.cast?.ultimate && this.poise <= 0) {
      this.open = 2.75
      this.cast = this.leap = null
      this.idle = 0.21
      cue(g, 'glass')
      g.emit('broken')
      return
    }
    if (!this.cast && (this.idle -= dt) <= 0) {
      const u = this.hpGate
        ? this.phase === 1
          ? 'ball'
          : g.hard && this.encore
            ? 'sisters'
            : 'ninth'
        : g.hard
          ? this.repeatUlt(g, 'ball', 'sisters', 'ninth')
          : this.repeatUlt(g, 'ball', 'ninth')
      if (u && hypot(this.ox, this.oz) > 0.3) {
        this.flightPlan = { id: u, x: this.ox, z: this.oz, t: 0, start: this.yaw }
        cue(g, 'velvet')
        return
      }
      this.conduct(g, u || this.select(g))
    }
    const a = this.cast
    if (!a) {
      this.yaw = turn(this.yaw, atan2(g.x, g.z), 1 - Math.exp(-dt * 6))
      return
    }
    a.t += dt
    const phantom = a.id === 'phantom'
    // Announce the next entry in advance. The bright mark is always the
    // only armed edge, even if two targets have already been committed.
    if (phantom) {
      while (a.marks.length < a.orders.length) {
        const j = a.marks.length,
          row = a.orders[j]
        if (a.t < row[0] - row[2]) break
        order(this, g, a, j)
      }
      phantomStep(this, g, a, dt)
    }
    while (a.sound < a.music.length && a.music[a.sound][0] <= a.t) {
      const [, name, v, rate, pan] = a.music[a.sound++]
      const side = phantom
        ? cueSide(a.marks[pan], this.view ?? a.view)
        : a.id === 'retainers'
          ? (pan ?? 0) * a.sign
          : 0
      cue(g, name, v, rate, side)
    }
    const i = a.fired,
      o = a.orders[i]
    if (!phantom && o && !this.current && a.t >= o[0] - o[2]) order(this, g, a, i)
    const p = this.current
    if (p?.kind === 'past') {
      const n = p.nodes.length
      if (n < 8 && a.t >= 0.21 * n + 0.09) p.nodes.push(pt(this.x, this.z))
    }
    const j = this.leap
    if (j) {
      const k = smooth(0, j.span, a.t - j.start)
      this.move(g, lerp(j.x, j.X, k), lerp(j.z, j.Z, k))
      if (k === 1) this.leap = null
    }
    if (a.id === 'sisters') {
      if (listen(this, p, a.t)) cue(g, 'tick', 0.77, p.aligned ? 1.27 : 0.79)
      const body = dancerPose(a, false, a.ku)
      dancerPose(a, true, a.sis)
      this.move(g, body.x, body.z)
    }
    if (a.id === 'retainers') cross(this, g, a)
    const face =
      a.id === 'sisters'
        ? a.ku.yaw +
          PI * (1 - smooth(2.4, 3.62, a.t) + smooth(25.35, 27.02, a.t) - smooth(35.86, 36.8, a.t))
        : a.id === 'retainers'
          ? a.t < 3.94
            ? a.yaw
            : a.t < 4.91
              ? (a.marks[3]?.yaw ?? a.yaw)
              : atan2(g.x, g.z)
          : a.id === 'ninth'
            ? a.view
            : a.id === 'ball'
              ? dancer(a, a.t)
              : atan2(g.x, g.z)
    if (!phantom) this.yaw = turn(this.yaw, face, 1 - Math.exp(-dt * 8))
    if (p && a.t >= p.time) {
      a.fired++
      if (!p.canceled) {
        const safe = !danger(p, this.x, this.z)
        g.emit('accent', { a, i })
        if (phantom) cue(g, p.hit, i === 4 ? 0.97 : 0.78, 1, -cueSide(p, this.view ?? a.view) * 0.44)
        else cue(g, p.hit, 0.82, 1.02 - i * 0.017, clamp((p.x - this.x) * 0.03, -0.33, 0.33))
        if (p.kind === 'fold') a.kept = this.x * sin(p.yaw) + this.z * cos(p.yaw) >= 0 ? 1 : -1
        if (p.knot && safe && p.aligned) {
          a.freed = (a.freed || 0) + 1
          p.cut = true
          cue(g, 'snip', 0.53, 1.08)
        }
        const mandatory = ['fold', 'locket', 'partner', 'chandelier', 'future', 'sever'].includes(p.kind)
        if (p.kind === 'partner') {
          // Each missed step pulls another string taut. A clean beat cuts all of them.
          const knots = a.knots || 0
          if (!safe) this.wound(g, Math.round(p.damage * (1 + 0.22 * knots)), false)
          a.knots = safe ? 0 : min(3, knots + 1)
          if (safe) a.dances = (a.dances || 0) + 1
        } else if (!safe) {
          const before = this.life
          // A freshly timed basic attack meets the blade with any weapon.
          const hand = g.action
          if (
            (phantom || p.kind === 'pierce' || p.kind === 'execute') &&
            hand &&
            ['a', 'b', 'c'].includes(hand.id) &&
            hand.t <= 0.13
          ) {
            p.parried = true
            this.poise = max(0, this.poise - (phantom && i < 4 ? 1480 : 3200))
            cue(g, 'chime', 0.86, 1.18)
            this.parry = this.clock
          } else this.wound(g, p.damage, !mandatory)
          // Only a solid contact arrests the simulation. A clean sidestep
          // or invulnerable dodge must never take away movement time.
          if (phantom && this.life && (this.life < before || p.parried)) {
            p.landed = true
            g.stop = max(g.stop, i === 4 ? 0.054 : 0.009)
          }
          if (a.id === 'retainers' && i < 3 && this.life && (this.life < before || p.parried))
            g.stop = max(g.stop, i === 0 ? 0.019 : i === 1 ? 0.027 : 0.044)
        }
        if (!this.life) return
      }
      a.hint =
        (phantom || (a.id === 'retainers' && !p?.parried)) && a.fired === a.beats.length
          ? 'Strike now'
          : p?.parried
            ? 'Parried'
            : a.orders[i + 1]
              ? directions[a.orders[i + 1][1]]
              : ''
    }
    if (a.t >= a.length) {
      if (a.id === 'sisters' && a.freed === 3) {
        this.open = 2.75
        g.emit('broken')
      }
      if (a.id === 'ball' && a.dances === 6 && (this.phase === 3 || g.hp > g.gateHP)) {
        this.open = 2.75
        cue(g, 'chime', 0.68)
        g.emit('broken')
      }
      this.cast = this.leap = null
      this.idle = a.ultimate ? 0.83 : this.hpGate ? 0.01 : [0.35, 0.17, 0.08][this.phase - 1]
    }
  }
  end(g, win) {
    this.leap = null
    super.end(g, win)
  }
}
export class Kurome extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new Opera())
  }
  setHard(hard) {
    if (this.field && this.field.state !== 'ready') return
    this.hard = !!hard
    this.hp = this.maxLife = this.hard ? 238500 : 159000
  }
  damage(power, a) {
    // A player may keep attacking through the show, but the final bow
    // cannot interrupt a finisher once it has been announced.
    const cast = this.field.cast
    if (cast?.ultimate && cast.t < cast.length - 0.24) power = min(power, max(0, this.hp - 1))
    return super.damage(power, a)
  }
}
