import { BossRift, Theatre, rim } from '../rift/duel.js'
import { traverse, advance, release, plunge, collapse, recovery } from './ascent.js'
import { smooth } from '../combat.js'
import { hardIce, polarClips, polarMark } from './polar.js'
import { lastSounds } from './ending.js'
import { liftOff, touchdown, passes, lockRun, sweep, shatterAt } from './gale.js'
import { Facing } from './facing.js'

const { sin, cos, atan2, abs, hypot, max, min } = Math
export const iceClips =
  'sickle stumble spatter field needles strike snap maw bloom petal calve grip dust porcelain pinion mirror icevault toll casement judgment ascend sunder flurry cutglass ruin dragon crown riven fingers inward clasp splinter snowseal salvo hail impale squall'
    .split(' ')
    .concat(polarClips)
    .map((k) => 'iq_' + k)
const cue = (g, k, volume, rate = 1, pan = 0) => g.emit('cue', ['iq_' + k, volume, rate, pan])
export const iceMoves = {
  needles: {
    name: 'Ivory Quiver',
    cue: 'Sidestep each harpoon',
    tells: [0, 1.02, 1.72],
    beats: [1.02, 1.72, 2.53],
    length: 3.31,
    power: [1210, 1210, 1470],
    forces: [0.22, 0.25, 0.39],
    hit: 'strike',
    cast: 'needles',
  },
  // Slot IDs are also used by saved replays and the phase decks.
  maw: {
    name: 'Glacial Clap',
    cue: 'Run out of the crush zone',
    tells: [0, 1.87, 3.21],
    beats: [1.64, 2.98, 4.42],
    length: 5.53,
    power: [2090, 2310, 2870],
    forces: [0.58, 0.66, 0.82],
    cast: 'fingers',
    rates: [1, 1.06, 0.83],
    hit: ['clasp', 'clasp', 'clasp'],
    sounds: [
      [1.32, 'inward', 0.71],
      [1.73, 'splinter', 0.5, 1.18, -0.27],
      [1.89, 'fingers', 0.47, 1.38, 0.27],
      [2.7, 'inward', 0.76, 1.13],
      [3.07, 'splinter', 0.54, 1.04, 0.27],
      [3.23, 'fingers', 0.49, 1.44, -0.27],
      [4.07, 'inward', 0.77, 0.89],
      [4.53, 'splinter', 0.68, 0.86],
    ],
  },
  bloom: {
    name: 'Bullet Rain',
    cue: 'Cut across the falling ice',
    tells: [0, 1.89, 2.81, 3.63, 4.45, 5.23, 6.01],
    beats: [1.84, 2.76, 3.58, 4.4, 5.18, 5.96, 7.04],
    length: 8.14,
    power: [1150, 1190, 1230, 1270, 1320, 1430, 2120],
    forces: [0.32, 0.28, 0.31, 0.36, 0.34, 0.41, 0.63],
    cast: 'snowseal',
    rates: [1.09, 0.93, 1.1, 1.21, 1.08, 1.19, 0.82],
    hit: ['impale', 'hail', 'hail', 'impale', 'hail', 'hail', 'impale'],
    sounds: [
      [0.92, 'squall', 0.37, 1.06, 0.24],
      [1.36, 'salvo', 0.54, 0.94, 0.43],
      [2.32, 'salvo', 0.47, 1.06, -0.36],
      [3.16, 'salvo', 0.46, 1.13, 0.32],
      [3.85, 'squall', 0.42, 0.98, -0.19],
      [3.94, 'salvo', 0.5, 1.02, -0.48],
      [4.79, 'salvo', 0.48, 1.21, 0.47],
      [5.58, 'salvo', 0.51, 1.25, -0.4],
      [6.12, 'snowseal', 0.35, 1.49],
      [6.49, 'salvo', 0.63, 0.83],
      [7.06, 'hail', 0.54, 0.81],
      [7.14, 'splinter', 0.41, 1.28],
    ],
  },
  calve: {
    name: 'Continental Divide',
    cue: 'Cross the fault before it rises',
    tells: [0, 1.21],
    beats: [1.21, 2.41],
    length: 3.47,
    power: [2070, 2230],
    forces: [0.49, 0.71],
    hit: 'calve',
    cast: 'grip',
    sounds: [
      [0.84, 'riven', 0.32, 1.36],
      [1.09, 'crown', 0.79],
    ],
  },
  // Keep the first ultimate's internal replay slot.
  ballet: {
    name: 'Cathedral of Rime',
    ultimate: true,
    cue: 'Find the silver aisle',
    tells: [release, 6.91, 8.03, 9.03, 10.47, 11.98, 13.08],
    beats: [6.84, 7.97, 8.97, 9.95, plunge, 13.01, collapse],
    length: recovery,
    finalHold: 0.34,
    power: [1670, 1780, 1840, 2120, 3640, 2390, 3160],
    forces: [0.41, 0.47, 0.54, 0.61, 1, 0.79, 0.95],
    cast: 'porcelain',
    hit: ['casement', 'casement', 'casement', 'casement', 'judgment', 'sunder', 'sunder'],
    rates: [0.9, 1.08, 1.16, 0.78, 0.95, 1.21, 0.83],
    sounds: [
      [0.39, 'ascend', 0.53, 1.29],
      [1.58, 'impale', 0.41, 1.34],
      [1.72, 'ascend', 0.7, 0.88],
      [2.22, 'sunder', 0.61, 1.29],
      [2.65, 'icevault', 0.76],
      [3.56, 'toll', 0.52, 0.8],
      [4.28, 'ascend', 0.57, 1.2, 0.31],
      [5.23, 'cutglass', 0.4, 1.15, 0.45],
      [5.55, 'toll', 0.41, 1.08, -0.24],
      [6.01, 'salvo', 0.4, 0.87, -0.48],
      [6.91, 'toll', 0.37, 1.18, 0.41],
      [7.21, 'ascend', 0.43, 1.44, 0.53],
      [8.03, 'toll', 0.37, 1.25, -0.41],
      [8.27, 'salvo', 0.43, 1.05, -0.53],
      [9.03, 'toll', 0.39, 1.44, 0.47],
      [9.21, 'ascend', 0.48, 1.51, 0.55],
      [10.09, 'icevault', 0.47, 1.63],
      [10.47, 'toll', 0.67, 0.74],
      [11.45, 'inward', 0.81, 0.87],
      [12.21, 'splinter', 0.62, 0.8],
      [13.46, 'inward', 0.68, 0.61],
      [14.24, 'splinter', 0.76, 0.78],
      [14.66, 'impale', 0.46, 0.79],
      [15.39, 'toll', 0.29, 1.65],
    ],
  },
  wyrm: {
    name: 'Crown of the Ice Dragon',
    ultimate: true,
    cue: 'Sidestep the frost breath',
    tells: [7.92, 9.84, 11.18, 12.77, 14.49, 15.96, 17.25, 18.56],
    beats: [9.57, 10.95, 12.35, 14.13, 15.68, 16.99, 18.34, 20.06],
    length: 22.4,
    finalHold: 0.96,
    power: [1640, 1720, 1930, 2130, 2210, 1960, 2140, 4050],
    forces: [0.53, 0.58, 0.71, 0.71, 0.63, 0.57, 0.69, 1],
    cast: 'dragon',
    hit: ['riven', 'cutglass', 'calve', 'riven', 'mirror', 'snap', 'cutglass', 'ruin'],
    sounds: [
      [12.61, 'pinion', 0.53, 0.76, 0.46],
      [13.42, 'flurry', 0.64, 0.92, -0.48],
      [14.85, 'flurry', 0.7, 0.81, 0.49],
      [15.75, 'pinion', 0.47, 1.07, -0.28],
      [16.6, 'grip', 0.54, 1.4],
      [17.79, 'flurry', 0.48, 1.22],
      [18.71, 'maw', 0.51, 0.86],
      [19.46, 'flurry', 0.81, 0.71],
      [20.08, 'calve', 0.65, 0.83],
      [20.72, 'dust', 0.43, 1.04],
    ],
  },
}
const hardDecks = [
  ['palace', 'needles', 'maw', 'calve', 'bloom'],
  ['calve', 'palace', 'maw', 'bloom', 'needles'],
  ['bloom', 'maw', 'palace', 'calve', 'needles'],
]
const book = { ...iceMoves, ...hardIce }
const frostWidths = [2.98, 3.03, 3.24, 2.83, 2.98, 2.83, 2.92, 3.81]
const frostLengths = [4.51, 5.26, 5.43, 9.88, 9.63, 5.37, 5.72, 6.26]
const decks = [
  ['needles', 'maw', 'bloom', 'calve'],
  ['bloom', 'calve', 'needles', 'maw'],
  ['calve', 'maw', 'needles', 'bloom'],
]
export function inside(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z
  const along = dx * p.s + dz * p.c
  if (p.launch !== undefined) {
    const behind = Math.max(0, (p.swept || 0) - p.h - along, along - p.h)
    return (dx * p.c - dz * p.s) ** 2 + behind ** 2 <= p.w ** 2
  }
  const u = (dx * p.c - dz * p.s - (p.bend || 0) * along * along) / p.w,
    v = along / p.h
  if (p.refuge) return abs(u) + abs(v) > 1
  if ((p.range || p.breath) && hypot(x, z) > rim + 1e-6) return false
  return p.box ? max(abs(u), abs(v)) <= 1 : u * u + v * v <= 1
}
export function threatened(a, i, x, z) {
  return a.spots.some((p) => p.i === i && inside(p, x, z))
}
// Only the last visible step and the player's movement at lock time inform the fork.
// Twin lanes are one beat. Overlap can never multiply damage.
function mark(g, a, i) {
  const f = g.field
  const { x, z } = f,
    id = a.id
  const yaw = atan2(x - a.x, z - a.z)
  const vx = hypot(g.vx, g.vz) > 1 ? g.vx : x - (a.lastX ?? x)
  const vz = hypot(g.vx, g.vz) > 1 ? g.vz : z - (a.lastZ ?? z)
  a.lastX = x
  a.lastZ = z
  const speed = hypot(vx, vz)
  const dir = speed > 0.21 ? atan2(vx, vz) : yaw + (a.serial % 2 ? 1 : -1) * Math.PI * 0.5
  function area(x, z, w, h, box = false, angle = yaw) {
    a.spots.push({
      i,
      x,
      z,
      w,
      h,
      box,
      yaw: angle,
      c: cos(angle),
      s: sin(angle),
      time: a.beats[i],
      start: a.tells[i],
    })
  }
  if (id === 'palace' && i < passes) return lockRun(f, a, i, area)
  if (a.hardOnly) return polarMark(a, i, x, z, yaw, dir, speed > 1, area)
  if (id === 'needles') {
    // Stop at the locked target, including the predicted fork. Leave room
    // for the splinter pattern at the tip, clipped to the lake in both passes.
    function lane(X, Z, w, fork) {
      const k = min(1, rim / (hypot(X, Z) || 1))
      const dx = X * k - a.x,
        dz = Z * k - a.z
      const angle = hypot(dx, dz) < 0.01 ? yaw : atan2(dx, dz)
      const c = cos(angle),
        s = sin(angle)
      const projection = a.x * s + a.z * c
      const end = Math.sqrt(Math.max(0, rim ** 2 - (a.x * c - a.z * s) ** 2)) - projection
      const reach = min(end, max(1.3, hypot(dx, dz) + 0.48))
      area(a.x + s * reach * 0.5, a.z + c * reach * 0.5, w, reach * 0.5, true, angle)
      Object.assign(a.spots.at(-1), { range: reach, fork })
    }
    lane(x, z, 1.07 + i * 0.091, false)
    const lead = i === 1 ? 3.63 : 4.22
    if (i) lane(x + sin(dir) * lead, z + cos(dir) * lead, 1.2, true)
  }
  if (id === 'maw') {
    // First frame the player, then clap along their escape. The whole
    // swept strip is crushed once, including both outer palm positions.
    const across = dir + Math.PI / 2
    const relative = across - yaw + (i === 1 ? 0.23 : -0.16)
    // Fold the undirected axis into the forward half-plane. A straight
    // front-to-back clap would make one hand hide the other.
    const axis = atan2(sin(relative) * Math.sign(cos(relative)), abs(cos(relative)))
    const angle = yaw + (!i ? 0 : speed > 0.21 ? max(-0.62, min(0.62, axis)) : i === 1 ? 0.64 : -0.58)
    const lead = i && speed > 0.21 ? 1.44 : 0
    const X = x + lead * sin(dir),
      Z = z + lead * cos(dir)
    const k = min(1, rim / max(0.01, hypot(X, Z)))
    area(X * k, Z * k, 4.67 + 0.35 * i, 2.6 + 0.21 * i, true, angle)
  }
  if (id === 'bloom') {
    // Rake the current path. A second curtain intercepts a side-step
    // on alternating volleys. The last two curtains cross at the lock.
    const angle = speed > 0.21 ? dir : yaw + [0.59, -0.62, 1.36, -1.12, 0.28, -0.36, 0.8][i]
    const bias = (a.serial % 2 ? 1 : -1) * (i % 4 === 1 ? 1 : -1)
    const lead = i && speed > 0.21 ? 1.24 : 0
    const X = x + lead * sin(angle),
      Z = z + lead * cos(angle)
    const k = min(1, rim / max(0.01, hypot(X, Z)))
    area(X * k, Z * k, i === 6 ? 1.97 : 1.53 + 0.047 * i, i === 6 ? 7.34 : 5.75, true, angle)
    if (i === 1 || i === 3 || i === 5)
      area(
        X + 4.55 * bias * cos(angle),
        Z - 4.55 * bias * sin(angle),
        1.52,
        5.13,
        true,
        angle - 0.072 * bias,
      )
    if (i === 6) area(X * k, Z * k, 1.89, 7.34, true, angle + Math.PI * 0.5)
  }
  if (id === 'calve') {
    const bearing = i && speed > 0.21 ? dir : yaw + 0.78
    area(x, z, 1.88, 10.4, true, bearing)
    if (i) area(x, z, 1.88, 10.4, true, bearing + Math.PI * 0.5)
  }
  if (id === 'ballet') {
    if (i === 4 || i === 5) {
      // The sword pins one point in the lake. A half-sector shift makes the
      // six clear wedges from the first fracture unsafe on the next pulse.
      const sword = a.spots.find((p) => p.sword)
      const angle = sword ? sword.yaw + Math.PI / 6 : dir + 0.19
      const lead = speed > 1 ? 1.38 : 0
      const X = x + lead * sin(dir),
        Z = z + lead * cos(dir)
      const k = min(1, 12.34 / max(0.001, hypot(X, Z)))
      for (let j = 0; j < 3; j++) {
        area(
          sword?.x ?? X * k,
          sword?.z ?? Z * k,
          i === 4 ? 1.64 : 1.41,
          27,
          true,
          angle + (j * Math.PI) / 3,
        )
        Object.assign(a.spots.at(-1), { sword: true, axis: j })
      }
    } else {
      // Close the entire lake except one traversable aisle. Choose a point
      // in reach of the player, turning the safe route inwards near the rim.
      const bias = a.serial % 2 ? 1 : -1
      let angle = a.yaw + bias * [0.04, 1.15, -0.28, -1.23, 0, 0, 0.64][i]
      const radius = hypot(x, z)
      const sign = (i % 2 ? -1 : 1) * bias
      if (radius > 10.1 && abs(x * cos(angle) - z * sin(angle)) < radius * 0.49)
        angle = atan2(-z, x) + sign * 0.73
      const pos = x * cos(angle) - z * sin(angle)
      const toward = radius > 9.75 || abs(pos) > 6.75 ? -Math.sign(pos) : sign
      const half = [1.54, 1.39, 1.28, 1.17, 0, 0, 1.32][i]
      const center = pos + toward * [3.86, 3.61, 3.39, 3.22, 0, 0, 3.48][i]
      for (const side of [-1, 1]) {
        const width = (rim - side * center - half) * 0.5
        const q = center + side * (half + width)
        area(q * cos(angle), -q * sin(angle), width, rim, true, angle)
        Object.assign(a.spots.at(-1), { side, center, half })
      }
    }
  }
  if (id === 'wyrm') {
    // Three breaths build a trail. The airborne passes cut across the
    // escape route, followed by a quick pair and a three-site collapse.
    const sweep = i === 3 || i === 4
    const final = i === a.beats.length - 1
    const moving = i > 0 && speed > 1
    const orbit = moving && abs(cos(dir - yaw)) < 0.44
    const range = hypot(x - a.x, z - a.z)
    // Lead tangential runs along the arc, not along a chord that leaves
    // the lake. Once the ellipse is visible the player can cut back.
    const turn = orbit ? Math.sign(sin(dir - yaw)) * min(1.12, (final ? 4.65 : 3.82) / max(1, range)) : 0
    const lead = moving ? (sweep ? 0.78 : 1.68) : 0
    const X = orbit ? a.x + range * sin(yaw + turn) : x + lead * sin(dir),
      Z = orbit ? a.z + range * cos(yaw + turn) : z + lead * cos(dir)
    const k = min(1, 12.85 / max(0.01, hypot(X, Z)))
    const width = frostWidths[i]
    const depth = frostLengths[i]
    const angle = moving ? dir + turn : sweep ? yaw + (i === 3 ? 1.21 : -1.21) : yaw
    area(X * k, Z * k, width, depth, false, angle)
    Object.assign(a.spots.at(-1), { breath: true, sweep: sweep ? (i === 3 ? 1 : -1) : 0 })
    // Keep only the last two sites charged. Each pass leaves a way out
    // on the short side and all three tests share the same damage event.
    const echoes = i === 3 ? 0 : i === 4 || i === 5 ? 1 : 2
    for (let j = max(0, i - echoes); j < i; j++) {
      const prev = a.spots.find((p) => p.i === j && p.breath)
      area(
        prev.x,
        prev.z,
        final ? 2.84 : i === 1 ? 1.82 : 2.14,
        final ? 4.12 : prev.sweep ? 4.21 : 2.97,
        false,
        prev.yaw,
      )
      a.spots.at(-1).echo = true
    }
  }
}
export class IceQueen extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new IceCourt())
  }
  tick(dt, dx, dz, auto) {
    const f = this.field
    if (dt > 0 && f.state === 'duel' && this.hp <= 0 && f.cueing) f.end(this, true)
    if (f.state === 'won' && f.result < lastSounds.at(-1)[0])
      for (const [at, key, level, rate, pan] of lastSounds)
        if (f.result < at && f.result + dt >= at) cue(this, key, level, rate, pan)
    return super.tick(dt, dx, dz, auto)
  }
  press(key) {
    super.press(key)
    // R pauses the encounter clock during the landing. Dismiss
    // the closing portrait before that pause can hide the player cutaway.
    if (this.action && this.field.curtainCall) this.field.cast.skipBow = true
  }
  get gateHP() {
    if (!this.hard) return super.gateHP
    const f = this.field
    const fraction = f.phase === 1 ? 0.68 : f.phase === 2 ? 0.42 : !f.encore ? 0.18 : 0
    // A large queued hit cannot skip the last nova.
    if (!fraction && f.cast?.id === 'solstice' && f.cast.t < f.cast.beats.at(-1) + f.cast.finalHold)
      return 1
    return Math.round(this.maxLife * fraction)
  }
}
export class IceCourt extends Theatre {
  ice = true
  facing = new Facing()
  sounds = { enter: 'iq_dust', win: 'iq_riven', lost: 'iq_snap', perfect: 'iq_dust' }
  introScore = [
    [0.47, 'iq_bloom', 0.58],
    [2.92, 'iq_needles', 0.56, 0.77],
    [4.37, 'iq_porcelain', 0.48, 1.17],
    [6.88, 'iq_dust', 0.48],
  ]
  begin(g) {
    if (g.hard && this.startWithSolstice) {
      this.phase = 3
      g.hp = g.gateHP
      this.hpGate = true
      this.idle = 0
    }
    super.begin(g)
  }
  // A suspended queen must not push someone back into a locked breath.
  get airborne() {
    if (this.cast?.id === 'palace') return this.cast.t >= liftOff && this.cast.t < touchdown
    if (this.cast?.hardOnly) return this.cast.t >= 1.81 && this.cast.t < this.cast.length - 0.95
    if (this.cast?.id === 'ballet') return this.cast.t >= 0.56 && this.cast.t < 14.61
    return this.cast?.id === 'wyrm' && this.cast.t >= 7.8 && this.cast.t < 21.61
  }
  get curtainCall() {
    const a = this.cast
    return !!a?.hardOnly && !a.skipBow && a.t >= a.beats.at(-1) + a.finalHold
  }
  get cueing() {
    return !!(this.cast?.ultimate || this.cast?.hardOnly) && this.cast.t < this.cast.tells[0]
  }
  // The final breath and the last aisle remain active after the first
  // contact. Time the exit prompt, floor boundary and collision together.
  get freezing() {
    const a = this.cast
    return !!a?.finalHold && a.fired === a.beats.length && a.t < a.beats.at(-1) + a.finalHold
  }
  get shelter() {
    const a = this.cast
    if (this.freezing) return !threatened(a, a.fired - 1, this.x, this.z)
    return !!(a?.ultimate || a?.hardOnly) && a.marked > a.fired && !threatened(a, a.fired, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (!a) return
    if (this.freezing && a.id === 'ballet')
      return this.shelter ? 'Hold the aisle' : 'Get inside the aisle'
    if (this.freezing) return this.shelter ? 'Hold until the ice breaks' : 'Clear the erupting ice'
    if (a.fired === a.beats.length) return 'Counterattack'
    if (a.hardOnly) {
      const i = a.fired
      if (a.id === 'palace') {
        if (i === passes) return this.shelter ? 'Hold the gap' : 'Between the six blades'
        if (a.marked === i) return 'Watch her next turn'
        return this.shelter ? 'Stay clear of the eye' : 'Sidestep the tornado'
      }
      if (i < 4) return i ? 'Cross between the curves' : 'Clear the skate track'
      if (i < 6) return i === 4 ? 'Dodge · Remember ice I' : 'Dodge · Remember ice II'
      if (i < 8)
        return this.shelter ? 'Hold the diamond' : i === 6 ? 'Return to ice I' : 'Cross to ice II'
      return i === 8 ? 'Run out of ice II' : this.shelter ? 'Hold the gap' : 'Between the six blades'
    }
    if (a.id === 'needles' && a.fired) return 'Cut back between volleys'
    if (a.id === 'maw' && a.fired)
      return a.fired === 1 ? 'The palms turn with you' : 'Clear the final crush'
    if (a.id === 'calve' && a.fired) return 'Escape the crossing'
    if (a.id === 'bloom' && a.fired)
      return a.fired === 6 ? 'Escape the crossfire' : 'Switch sides between volleys'
    if (a.id === 'ballet') {
      if (a.fired === 4 && a.marked === 4) return 'Bait the greatsword'
      if (this.shelter)
        return a.fired === 4 || a.fired === 5 ? 'Stay between cracks' : 'Hold the silver aisle'
      return [
        'Find the silver aisle',
        'Change aisle',
        'Cross to the gap',
        'Last narrow gap',
        'Clear the six cracks',
        'Move one wedge over',
        'Reach the final aisle',
      ][a.fired]
    }
    if (a.id === 'wyrm')
      return this.shelter
        ? 'Hold on clear ice'
        : a.fired
          ? a.fired === 3 || a.fired === 4
            ? 'Cross the sweeping breath'
            : a.fired === 7
              ? 'Escape all three ice fields'
              : 'Leave the frozen ground'
          : 'Sidestep the frost breath'
  }
  reprise() {
    if (this.phase < 2 || !this.index || this.index % 8 !== 0) return
    if (this.phase === 2) return 'ballet'
    if (this.encore) return ['solstice', 'wyrm', 'ballet'][this.ultCycle++ % 3]
    return this.ultCycle++ % 2 ? 'ballet' : 'wyrm'
  }
  conduct(g, id) {
    if (hardIce[id] && !g.hard) return
    const yaw = atan2(g.x, g.z)
    const a = (this.cast = {
      ...book[id],
      id,
      t: 0,
      x: this.ox,
      z: this.oz,
      yaw,
      s: sin(yaw),
      c: cos(yaw),
      serial: ++this.serial,
      spots: [],
      fired: 0,
      marked: 0,
    })
    if (a.ultimate) {
      const phase = id === 'ballet' ? 2 : 3
      if (id === 'solstice' && !this.encore) {
        this.encore = true
        this.ultCycle = 0
      }
      if (phase > this.phase) {
        this.phase = phase
        this.ultCycle = 0
      }
      this.index = 0
      this.hpGate = false
      this.poise = 10300
    } else if (!a.tells[0]) {
      mark(g, a, 0)
      a.marked++
    }
    cue(g, a.cast, a.ultimate ? 0.76 : 0.58)
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = (this.phase < 3 || (g.hard && !this.encore)) && g.hp <= g.gateHP
    const p = this.flightPlan
    if (p) {
      p.t += dt
      const u = smooth(0, 1, p.t)
      this.move(g, p.x + p.dx * u, p.z + p.dz * u)
      this.yaw = this.facing.advance(this.yaw, atan2(g.x, g.z), dt, p.t > 0.19)
      if (p.t >= 1) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    const a = this.cast
    if (this.hpGate) this.open = 0
    if (this.open > 0) {
      this.facing.advance(this.yaw, this.yaw, dt, false, true)
      this.open = max(0, this.open - dt)
      if (!this.open) this.poise = 10300
      return
    }
    if (!this.hpGate && !a?.ultimate && this.poise <= 0) {
      this.cast = null
      this.open = 2.75
      this.idle = 0.24
      cue(g, 'snap', 0.7, 0.67)
      g.emit('broken')
      return
    }
    this.yaw = this.facing.advance(
      this.yaw,
      a?.id === 'palace' && a.run && a.t < shatterAt
        ? a.run.yaw
        : a?.hardOnly || a?.id === 'ballet' || (a?.id === 'wyrm' && a.t < 7.8)
          ? a.yaw
          : a?.spots.at(-1) && a.id === 'needles'
            ? a.spots.at(-1).yaw
            : atan2(g.x, g.z),
      dt,
      this.airborne ||
        (a?.id === 'bloom' && a.t > 1 && a.t < 7.15) ||
        (a?.id === 'maw' && a.t > 0.69 && a.t < 4.78),
    )
    if (!a) {
      this.idle -= dt
      if (this.idle > 0 && !this.hpGate) return
      const deck = (g.hard ? hardDecks : decks)[this.phase - 1]
      const id = this.hpGate
        ? this.phase === 1
          ? 'ballet'
          : this.phase === 2
            ? 'wyrm'
            : 'solstice'
        : this.reprise() || deck[this.index % deck.length]
      this.index++
      const ult = book[id].ultimate || id === 'palace'
      if (ult || this.index % 3 === 0) {
        let x = 0,
          z = 0
        if (!ult) {
          x = this.x - 5 * sin(this.yaw + 0.89)
          z = this.z - 5 * cos(this.yaw + 0.89)
          const k = min(1, 8 / (hypot(x, z) || 1))
          x *= k
          z *= k
        }
        if (hypot(x - this.ox, z - this.oz) > (book[id].hardOnly ? 0.03 : 1.8)) {
          this.flightPlan = { t: 0, id, x: this.ox, z: this.oz, dx: x - this.ox, dz: z - this.oz }
          cue(g, 'petal', 0.42, 0.71)
          return
        }
      }
      this.conduct(g, id)
      return
    }
    const before = a.t
    a.t += dt
    if (a.hardOnly) {
      if (this.curtainCall && (g.action || hypot(g.vx, g.vz) > 0.23 || this.locked)) a.skipBow = true
      if (a.id === 'palace') {
        sweep(this, g, a, before)
        if (!this.life) return
      } else {
        const u = a.side(a.t),
          v = a.front(a.t)
        this.move(g, a.x + a.c * u + a.s * v, a.z - a.s * u + a.c * v)
      }
    }
    if (a.id === 'ballet' && a.t >= 1.7 && before < 11.58) {
      const u = traverse(a.t),
        v = advance(a.t)
      this.move(g, a.x + a.c * u + a.s * v, a.z - a.s * u + a.c * v)
    }
    if (a.id === 'wyrm' && a.t >= 7.8) {
      // Her feet, lock-on point and hurtbox travel together. The dragon
      // flies in the original cast frame, independently of her command arc.
      const glide = (lo, hi) => smooth(lo, hi, a.t)
      const side =
        3.6 * glide(7.8, 10.1) -
        6.65 * glide(10.36, 13.35) +
        5.94 * glide(13.69, 16.46) -
        5.61 * glide(16.6, 19.31) +
        2.72 * glide(20.06, 22.06)
      const front =
        1.64 * (glide(7.81, 9.1) - glide(19.95, 22.1)) +
        1.25 * (glide(11.75, 12.54) - glide(12.7, 13.54)) +
        1.33 * (glide(17.31, 18.52) - glide(18.55, 19.8))
      this.move(g, a.x + side * a.c + front * a.s, a.z - side * a.s + front * a.c)
    }
    if (a.sounds)
      for (const c of a.sounds) if (before < c[0] && a.t >= c[0]) cue(g, c[1], c[2], c[3], c[4])
    for (let i = 0; i < a.beats.length; i++) {
      if (i === a.marked && a.t >= a.tells[i]) {
        mark(g, a, i)
        a.marked++
        if (!Array.isArray(a.hit)) cue(g, a.cast, 0.39, 1 + 0.11 * i, (i - 1) * 0.23)
      }
      if (before < a.beats[i] && a.t >= a.beats[i]) {
        a.fired++
        const sound = Array.isArray(a.hit) ? a.hit[i] : a.hit
        cue(
          g,
          sound,
          a.id === 'wyrm' ? 0.35 : a.ultimate || a.id === 'maw' ? 0.73 : 0.58,
          a.rates?.[i] ??
            (a.ultimate ? (i === a.beats.length - 1 ? 0.93 : 0.91 + i * 0.072) : 1 + 0.08 * (i - 1)),
        )
        g.emit('accent', { a, i })
        if (a.run?.i !== i && threatened(a, i, this.x, this.z)) {
          a.resolved = i
          this.wound(g, a.power[i], !a.spots.some((p) => p.i === i && p.refuge))
        }
        if (!this.life) return
      }
    }
    // A dash or parry consumes this contact too. Crossing from one
    // erupting field to another can never hit twice on the same beat.
    const last = a.beats.length - 1
    if (this.freezing && a.resolved !== last && threatened(a, last, this.x, this.z)) {
      a.resolved = last
      this.wound(g, a.power[last])
      if (!this.life) return
    }
    if (a.t >= a.length) {
      this.cast = null
      this.idle = a.ultimate ? 0.82 : 0.43 - this.phase * 0.124
    }
  }
}
