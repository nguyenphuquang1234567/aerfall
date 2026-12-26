import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, turn } from '../combat.js'

const { sin, cos, atan2, abs, hypot, max, min } = Math
export const iceClips =
  'field needles strike snap maw bloom petal calve grip dust porcelain mirror abyss flurry cutglass ruin wyrm breach dive undertow riven root bough unsheathe verdict petalfall requiem'
    .split(' ')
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
  maw: {
    name: 'Winter’s Maw',
    cue: 'Escape the jaws',
    tells: [0, 1.19],
    beats: [1.19, 2.13],
    length: 3.08,
    power: [1920, 2040],
    forces: [0.52, 0.62],
    hit: 'snap',
    cast: 'maw',
  },
  bloom: {
    name: 'Glass Camellia',
    cue: 'Bait each blossom, then move',
    tells: [0, 1.08, 1.96],
    beats: [1.08, 1.96, 3.04],
    length: 4.07,
    power: [1350, 1450, 1650],
    forces: [0.29, 0.31, 0.42],
    hit: 'petal',
    cast: 'bloom',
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
      [1.24, 'riven', 0.54, 1.08],
      [2.39, 'riven', 0.7, 0.88],
    ],
  },
  // Slot keys are stable for saved practice links and the animation viewer.
  ballet: {
    name: 'The Wyrm Below',
    ultimate: true,
    cue: 'Escape the jaws',
    tells: [2.08, 3.56, 5.01, 6.39, 7.84, 9.24],
    beats: [3.53, 4.98, 6.36, 7.81, 9.21, 10.79],
    length: 12,
    power: [1720, 1790, 2010, 2070, 2140, 3110],
    forces: [0.54, 0.59, 0.64, 0.7, 0.77, 1.04],
    cast: 'porcelain',
    hit: ['breach', 'riven', 'breach', 'riven', 'breach', 'ruin'],
    sounds: [
      [0.34, 'undertow', 0.64, 1.19],
      [0.76, 'wyrm', 0.82, 1.12],
      [2.92, 'dive', 0.67, 1.23, -0.43],
      [4.42, 'dive', 0.63, 1.28, 0.43],
      [5.16, 'undertow', 0.59, 1.14],
      [5.78, 'dive', 0.53, 1.07, -0.41],
      [6.36, 'mirror', 0.43, 1.3],
      [7.2, 'dive', 0.6, 1.05, 0.45],
      [8.24, 'wyrm', 0.75, 0.87],
      [8.64, 'dive', 0.58, 1.05, -0.3],
      [10.12, 'dive', 0.82, 0.97],
      [10.79, 'breach', 0.72, 0.81],
      [11.04, 'dust', 0.53, 1.28],
    ],
  },
  midnight: {
    name: 'Winter’s Last Orchard',
    ultimate: true,
    cue: 'Stand between the petals',
    tells: [2.31, 4.09, 5.55, 6.98, 8.28, 9.58],
    beats: [4.06, 5.52, 6.95, 8.25, 9.55, 10.89],
    length: 12,
    power: [1920, 1890, 1960, 1990, 2110, 3390],
    forces: [0.52, 0.54, 0.63, 0.64, 0.76, 1.03],
    cast: 'bough',
    hit: ['verdict', 'verdict', 'verdict', 'verdict', 'verdict', 'requiem'],
    sounds: [
      [0.26, 'unsheathe', 0.46, 0.92],
      [0.68, 'root', 0.76, 1.22],
      [1.38, 'petalfall', 0.61, 1.06],
      [2.31, 'unsheathe', 0.57, 1.16],
      [3.66, 'flurry', 0.43, 1.42, -0.34],
      [4.24, 'bough', 0.49, 1.37],
      [5.21, 'cutglass', 0.55, 0.85, 0.29],
      [5.9, 'unsheathe', 0.48, 1.19, -0.36],
      [6.95, 'mirror', 0.41, 1.18],
      [7.17, 'petalfall', 0.61, 1.19],
      [7.92, 'cutglass', 0.49, 1.12, -0.43],
      [8.43, 'unsheathe', 0.54, 0.93, 0.32],
      [9.62, 'abyss', 0.61, 1.48],
      [10.14, 'unsheathe', 0.61, 0.86],
      [10.88, 'ruin', 0.68, 1.24],
      [11.04, 'petalfall', 0.52, 0.91],
      [11.33, 'porcelain', 0.5, 1.4],
    ],
  },
}
const decks = [
  ['needles', 'maw', 'bloom', 'calve'],
  ['bloom', 'calve', 'needles', 'maw'],
  ['calve', 'maw', 'needles', 'bloom'],
]
// Rotate into one petal. The angle and taper are identical in the lake shader.
export function petalDistance(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z,
    r = hypot(dx, dz)
  const phase = (atan2(dx, dz) - p.yaw - p.twist * r) * p.count
  const theta = abs(atan2(sin(phase), cos(phase))) / p.count
  return (theta - p.half) * r
}
export function inside(p, x, z) {
  if (p.count) return hypot(x, z) <= rim + 1e-6 && petalDistance(p, x, z) <= 0
  const dx = x - p.x,
    dz = z - p.z
  const along = dx * p.s + dz * p.c
  const u = (dx * p.c - dz * p.s) / p.w,
    v = along / p.h
  if ((p.range || p.bite) && hypot(x, z) > rim + 1e-6) return false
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
    area(x, z, 2.84, 2.22, false, yaw + i * 1.32)
    if (i) area(x + sin(dir) * 4.36, z + cos(dir) * 4.36, 2.84, 2.22, false, dir)
  }
  if (id === 'bloom') {
    area(x, z, 2.23 + i * 0.32, 2.23 + i * 0.32)
    if (i === 1) area(x + sin(dir) * 4.46, z + cos(dir) * 4.46, 2.28, 2.28)
    if (i === 2)
      for (let j = 0; j < 2; j++) {
        const old = a.spots[j]
        if (hypot(old.x - x, old.z - z) > 1.1) area(old.x, old.z, old.w, old.h)
      }
  }
  if (id === 'calve') {
    const bearing = i && speed > 0.21 ? dir : yaw + 0.78
    area(x, z, 1.88, 10.4, true, bearing)
    if (i) area(x, z, 1.88, 10.4, true, bearing + Math.PI * 0.5)
  }
  if (id === 'ballet') {
    // The mouth leads a moving target. On later beats the pressure under
    // the previous punctures erupts again, closing off the way back.
    const side = (i + a.serial) % 2 ? 1 : -1
    const lead = speed > 1 ? (i === 5 ? 1.63 : 1.17) : 0
    const X = x + lead * sin(dir),
      Z = z + lead * cos(dir)
    const k = min(1, 12.48 / max(0.01, hypot(X, Z)))
    const angle = speed > 1 ? dir + side * 0.28 : yaw + side * 0.6
    area(
      X * k,
      Z * k,
      i === 5 ? 3.52 : 2.6 + i * 0.093,
      i === 5 ? 5.1 : i === 1 || i === 4 ? 5.55 : 4.1,
      false,
      angle,
    )
    Object.assign(a.spots.at(-1), { bite: true, side })
    if (i === 2 || i === 4) {
      const r = hypot(x - a.x, z - a.z)
      const arc = yaw + (sin(dir - yaw) > 0 ? 1 : -1) * min(1.65, 7.9 / max(1, r))
      const ex = a.x + sin(arc) * r,
        ez = a.z + cos(arc) * r
      const k = min(1, 12.55 / max(1, hypot(ex, ez)))
      area(ex * k, ez * k, 2.37, 3.48, false, arc + Math.PI / 2)
      Object.assign(a.spots.at(-1), { echo: true, flank: true })
    }
    if (i >= 2) {
      for (let j = 1; j <= (i === 5 ? 2 : 1); j++) {
        const old = a.spots.find((m) => m.i === i - j)
        area(old.x, old.z, 2.45, 2.9, false, old.yaw)
        a.spots.at(-1).echo = true
      }
    }
  }
  if (id === 'midnight') {
    // Curved fans start at the queen. A fixed gap angle gives a player
    // close to her less ground to cover, but less room for overshoot.
    const count = [5, 6, 2, 3, 6, 8][i]
    const sign = (a.serial + i) % 2 ? 1 : -1
    const twist = sign * [0.023, 0.052, 0.129, 0.108, 0.042, 0.014][i]
    const r = hypot(x - a.x, z - a.z)
    const half = [0.292, 0.276, 0.486, 0.392, 0.298, 0.238][i]
    const anticipate = speed > 1 ? min(0.15, 1.2 / max(r, 2)) * sin(dir - yaw) : 0
    const angle = yaw - twist * r + (i === 1 || i === 4 ? -anticipate : anticipate)
    area(a.x, a.z, 0, 0, false, angle)
    Object.assign(a.spots.at(-1), {
      count,
      twist,
      half,
      radius: max(i === 5 ? 6.4 : count <= 3 ? 4.3 : 5.2, min(10.3, r)),
    })
  }
}
export class IceQueen extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new IceCourt())
  }
  setHard() {
    super.setHard(false)
  }
}
export class IceCourt extends Theatre {
  ice = true
  sounds = { enter: 'iq_dust', win: 'iq_bloom', lost: 'iq_snap', perfect: 'iq_dust' }
  introScore = [
    [0.47, 'iq_bloom', 0.58],
    [2.92, 'iq_needles', 0.56, 0.77],
    [4.37, 'iq_porcelain', 0.48, 1.17],
    [6.88, 'iq_dust', 0.48],
  ]
  get cueing() {
    return !!this.cast?.ultimate && this.cast.t < this.cast.tells[0]
  }
  get shelter() {
    const a = this.cast
    return a?.id === 'midnight' && a.marked > a.fired && !threatened(a, a.fired, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (!a) return
    if (a.fired === a.beats.length) return 'Counterattack'
    if (a.id === 'needles' && a.fired) return 'Cut back between volleys'
    if (a.id === 'maw' && a.fired) return 'Turn away from the second jaw'
    if (a.id === 'calve' && a.fired) return 'Escape the crossing'
    if (a.id === 'bloom' && a.fired === 2) return 'All flowers burst together'
    if (a.id === 'ballet')
      return a.fired === 5
        ? 'Clear all three fractures'
        : a.fired >= 2
          ? 'Avoid the old breach too'
          : 'Sidestep the bite'
    if (a.id === 'midnight')
      return this.shelter
        ? 'Hold on clear ice'
        : a.fired === 5
          ? 'Escape the last eight blades'
          : a.fired === 2 || a.fired === 3
            ? 'Cross the hooked blades'
            : 'Slip between the pink petals'
  }
  conduct(g, id) {
    const yaw = atan2(g.x, g.z)
    const a = (this.cast = {
      ...iceMoves[id],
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
      this.phase = max(this.phase, id === 'ballet' ? 2 : 3)
      this.index = 0
      this.hpGate = false
      this.poise = 10300
    } else {
      mark(g, a, 0)
      a.marked++
    }
    cue(g, a.cast, a.ultimate ? 0.76 : 0.58)
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    const p = this.flightPlan
    if (p) {
      p.t += dt
      const u = smooth(0, 1, p.t)
      this.move(g, p.x + p.dx * u, p.z + p.dz * u)
      this.yaw = turn(this.yaw, atan2(g.x, g.z), 1 - Math.exp(-dt * 6))
      if (p.t >= 1) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    const a = this.cast
    if (this.hpGate) this.open = 0
    if (this.open > 0) {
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
    this.yaw = turn(
      this.yaw,
      a?.ultimate ? a.yaw : a?.spots.at(-1) && a.id === 'needles' ? a.spots.at(-1).yaw : atan2(g.x, g.z),
      1 - Math.exp(-dt * 6),
    )
    if (!a) {
      this.idle -= dt
      if (this.idle > 0 && !this.hpGate) return
      const id = this.hpGate
        ? this.phase === 1
          ? 'ballet'
          : 'midnight'
        : this.repeatUlt(g, 'ballet', 'midnight') || decks[this.phase - 1][this.index % 4]
      this.index++
      const ult = iceMoves[id].ultimate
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
        if (hypot(x - this.ox, z - this.oz) > 1.8) {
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
    if (a.sounds)
      for (const c of a.sounds) if (before < c[0] && a.t >= c[0]) cue(g, c[1], c[2], c[3], c[4])
    for (let i = 0; i < a.beats.length; i++) {
      if (i === a.marked && a.t >= a.tells[i]) {
        mark(g, a, i)
        a.marked++
        if (!a.ultimate) cue(g, a.cast, 0.39, 1 + 0.11 * i, (i - 1) * 0.23)
      }
      if (before < a.beats[i] && a.t >= a.beats[i]) {
        a.fired++
        const sound = a.ultimate ? a.hit[i] : a.hit
        cue(
          g,
          sound,
          a.ultimate ? 0.73 : 0.58,
          a.ultimate ? (i === 5 ? 0.93 : 0.91 + i * 0.072) : 1 + 0.08 * (i - 1),
        )
        g.emit('accent', { a, i })
        if (threatened(a, i, this.x, this.z)) this.wound(g, a.power[i])
        if (!this.life) return
      }
    }
    if (a.t >= a.length) {
      this.cast = null
      this.idle = a.ultimate ? 0.82 : 0.43 - this.phase * 0.124
    }
  }
}
