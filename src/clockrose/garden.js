import { hardMoves, conductExtra, selectExtra, playExtra } from '../rift/hard/score.js'
import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, turn, clamp } from '../combat.js'
const { cos, sin, hypot, atan2, PI, abs, min, max } = Math
export const lungeRadius = 1.42
export const lungeProgress = (a) => smooth(0.89, a.beats[0], a.t)
export const sealPower = 4600
export const memoryStep = 0.37,
  memoryRadius = 2.24
export const moves = {
  flock: {
    name: 'Papillon Parade',
    cue: 'Slip between the butterflies',
    beats: [1.14, 2.24],
    length: 4.04,
    power: 1550,
    sound: 'flit',
    prep: [
      [0, 'wings', 0.63],
      [0.84, 'imprint', 0.4],
      [1.55, 'wings', 0.5, 1.41],
    ],
  },
  lunge: {
    name: 'Wind-up Kiss',
    cue: 'Sidestep the golden key',
    beats: [1.18],
    length: 2.12,
    power: 2620,
    sound: 'pin',
    prep: [
      [0, 'windup', 0.76],
      [0.78, 'zip', 0.75],
    ],
  },
  briar: {
    name: 'Inside Out',
    cue: 'Leave the rose',
    beats: [1.17, 2.39],
    length: 3.42,
    power: 1910,
    sound: 'briar',
    prep: [
      [0, 'bud', 0.75],
      [1.36, 'bud', 0.72, 1.19],
    ],
  },
  echo: {
    name: 'Keepsake',
    cue: 'Leave your footprints behind',
    beats: [2.36, 2.7, 3.04, 3.38, 3.72],
    length: 4.66,
    power: 1140,
    sound: 'imprint',
    prep: [
      [0, 'watch', 0.6],
      [0.94, 'unspool', 0.8],
    ],
  },
  dial: {
    name: 'The Thirteenth Hour',
    cue: 'Move between the hands',
    beats: [2.21, 3.62, 5.03, 6.58],
    length: 8.12,
    power: 2840,
    ultimate: true,
    sound: 'carillon',
    prep: [
      [0, 'roundel', 0.59],
      [1.14, 'watch', 0.79],
      [2.74, 'watch', 0.81],
      [4.16, 'watch', 0.79],
      [5.28, 'unspool', 0.84],
    ],
  },
  cocoon: {
    name: 'One Last Wish',
    cue: 'Attack Mirelle to break the cocoon',
    beats: [6.75],
    length: 8.83,
    power: 10500,
    ultimate: true,
    sound: 'midnight',
    prep: [
      [0, 'butterfly', 0.5],
      [0.48, 'diadem', 0.61, 0.69],
      [3.4, 'watch', 0.74],
      [4.4, 'watch', 0.76],
      [5.4, 'watch', 0.81],
      [5.42, 'unspool', 0.85],
    ],
  },
}
const dances = [
  ['flock', 'lunge', 'briar', 'echo'],
  ['echo', 'lunge', 'briar', 'flock', 'briar', 'echo'],
  ['lunge', 'briar', 'echo', 'flock', 'lunge', 'echo', 'briar', 'flock', 'dial'],
]
export const handAngle = (a, i) => a.yaw + (i * PI) / 4
export const bearing = (a, i, j) => a.aims[i] + j * 0.48
export const travel = (age) => 0.47 + age * 12
export const footprint = (a, i) => a.spots[4 - i]
export function danger(a, i, x, z) {
  const dx = x - a.x,
    dz = z - a.z,
    r = hypot(dx, dz)
  switch (a.id) {
    case 'lunge': {
      const along = sin(a.yaw) * dx + cos(a.yaw) * dz
      return hypot(dx * cos(a.yaw) - dz * sin(a.yaw), along - clamp(along, 0, a.reach)) < lungeRadius
    }
    case 'briar':
      return i === 0 ? r < 5.3 : r > 4.36 && r < 10.8
    case 'echo': {
      const p = footprint(a, i)
      return !!p && hypot(p.x - x, p.z - z) < memoryRadius
    }
    case 'flock': {
      const age = a.t - a.beats[i]
      if (age < 0 || age > 1.58) return false
      const s = travel(age)
      for (let j = -2; j <= 2; j++) {
        const theta = bearing(a, i, j)
        if (hypot(dx - s * sin(theta), dz - s * cos(theta)) < 0.93) return true
      }
      return false
    }
    case 'dial': {
      if (i === 3) return r > 5.42
      const t = atan2(dx, dz) - handAngle(a, i)
      return r < 2.12 || abs(cos(t * 2)) > 0.64
    }
    case 'cocoon':
      return !a.broken
  }
}
const sound = (g, name, ...args) => g.emit('cue', ['m_' + name, ...args])
export class Clockrose extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new Conservatory())
  }
  damage(power, action) {
    const dealt = super.damage(power, action)
    const a = this.field.cast
    if (a?.id === 'cocoon' && !a.broken && a.t < a.beats[0]) {
      a.seal = max(0, a.seal - dealt)
      if (!a.seal) {
        a.broken = true
        a.beats = [a.t]
        a.length = a.t + 1.48
        sound(this, 'glassfall', 0.84)
        sound(this, 'imprint', 0.61, 1.62)
        this.emit('accent', { a, i: 0 })
      }
    }
    return dealt
  }
}
class Conservatory extends Theatre {
  clockrose = true
  sounds = { enter: 'm_butterfly', win: 'm_curtsy', lost: 'm_watch', perfect: 'm_imprint' }
  introScore = [
    [1.26, 'm_wings', 0.51],
    [2.76, 'm_windup', 0.5],
    [4.23, 'm_imprint', 0.69],
    [4.97, 'm_roundel', 0.49],
    [6.85, 'm_zip', 0.51],
  ]
  get shelter() {
    return !!this.cast?.broken
  }
  get recovering() {
    return this.cast?.id === 'flock' ? this.cast.t > 3.19 : super.recovering
  }
  get hint() {
    const a = this.cast
    if (a?.id === 'briar' && a.t >= a.beats[0]) return 'Back inside the petals'
    if (a?.id === 'dial' && a.t >= a.beats[2]) return 'Run to the centre'
    if (a?.id === 'echo' && a.t > 1.53) return 'Rewind · avoid your trail'
    if (a?.id === 'cocoon') return a.broken ? 'Cocoon shattered' : a.cue
    return a?.cue
  }
  conduct(g, id) {
    if (Object.hasOwn(hardMoves, id)) return conductExtra(this, g, id)
    const yaw = atan2(g.x, g.z)
    const a = (this.cast = {
      ...moves[id],
      id,
      t: 0,
      yaw,
      x: this.ox,
      z: this.oz,
      aims: [yaw, yaw],
      spots: [],
      fired: 0,
      serial: ++this.serial,
    })
    if (id === 'lunge') {
      a.stride = clamp(g.distance - 2.32, 0, 10.75)
      a.reach = a.stride + 4
    }
    if (id === 'echo') a.spots.push({ x: this.x, z: this.z })
    if (a.ultimate) {
      const next = id === 'dial' ? 2 : 3
      if (next > this.phase) {
        this.phase = next
        this.ultCycle = 0
      }
      this.index = 0
      this.hpGate = false
      this.poise = 10300
      if (id === 'cocoon') a.seal = sealPower
    }
    sound(g, ...a.prep[0].slice(1))
  }
  // A lateral ballet leap changes the next attack angle. The landing is locked at takeoff.
  leap(g, id) {
    const u = atan2(g.x, g.z) + (this.serial % 2 === 0 ? 0.91 : -0.91)
    const radius = id === 'briar' ? 3.7 : 7.3
    let x = this.x - sin(u) * radius,
      z = this.z - cos(u) * radius
    const k = min(1, (rim - 1.34) / (hypot(x, z) || 1))
    x *= k
    z *= k
    if ((moves[id] ?? hardMoves[id]).ultimate) x = z = 0
    if (hypot(x - this.ox, z - this.oz) < 0.48) return this.conduct(g, id)
    this.flightPlan = {
      x: this.ox,
      z: this.oz,
      dx: x - this.ox,
      dz: z - this.oz,
      t: 0,
      start: this.yaw,
      id,
    }
    sound(g, 'wings', 0.37, 1.43)
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    const p = this.flightPlan
    if (p) {
      p.t += dt
      const u = smooth(0.19, 0.82, p.t)
      this.move(g, p.x + p.dx * u, p.z + p.dz * u)
      this.faceInFlight(g, u)
      if (p.t >= 1.02) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    if (this.hpGate) this.open = 0
    if (this.open > 0) {
      this.open = max(0, this.open - dt)
      if (!this.open) this.poise = 10300
      return
    }
    if (!this.hpGate && !this.cast?.ultimate && this.poise <= 0) {
      this.afterWish = false
      this.cast = null
      this.open = 2.75
      this.idle = 0.28
      this.chain = null
      sound(g, 'chrysalis', 0.8, 0.81)
      g.emit('broken')
      return
    }
    if (this.cast?.extra) return playExtra(this, g, dt)
    if (!this.cast) {
      this.yaw = turn(this.yaw, atan2(g.x, g.z), 1 - Math.exp(-dt * 8))
      this.idle -= dt
      if (this.idle > 0 || selectExtra(this, g)) return
      const pattern = dances[this.phase - 1]
      const repeat = this.hpGate || this.chain ? null : this.repeatUlt(g, 'dial', 'cocoon', 'hourglass')
      let id = this.hpGate
        ? this.phase === 1
          ? 'dial'
          : 'cocoon'
        : this.chain || repeat || pattern[this.index % pattern.length]
      if (!this.chain) this.index++
      const combo = !!this.chain
      this.chain = null
      const ult = (moves[id] ?? hardMoves[id]).ultimate
      if (!combo && !ult && this.phase > 1) {
        if (g.distance > 12 && this.previous !== 'lunge') id = 'lunge'
        if (g.distance < 3 && id === 'flock' && this.previous !== 'briar') id = 'briar'
      }
      this.previous = id
      if (
        ult ||
        (id === 'briar' && g.distance > 5.1) ||
        (id === 'flock' && g.distance < 4.55) ||
        (id === 'echo' && this.phase > 1 && !combo)
      )
        this.leap(g, id)
      else this.conduct(g, id)
      return
    }
    const a = this.cast,
      before = a.t
    a.t += dt
    if (a.id === 'lunge') {
      const step = lungeProgress(a) * a.stride
      this.move(g, a.x + step * sin(a.yaw), a.z + step * cos(a.yaw))
    }
    if (a.id === 'flock' && a.t < 1.53) a.aims[1] = atan2(g.x, g.z)
    if (a.id === 'echo') {
      while (a.spots.length < 5 && a.t >= a.spots.length * memoryStep) {
        a.spots.push({ x: this.x, z: this.z })
        sound(g, 'imprint', 0.33, 0.62 + a.spots.length * 0.18)
      }
    }
    const face = a.id === 'flock' && a.t > 1.24 ? a.aims[1] : a.yaw
    this.yaw = turn(this.yaw, face, 1 - Math.exp(-dt * 9))
    if (!a.broken)
      for (const [at, name, ...args] of a.prep) if (before < at && a.t >= at) sound(g, name, ...args)
    for (let i = 0; i < a.beats.length; i++) {
      const b = a.beats[i]
      if (!a.broken && before < b && a.t >= b) {
        g.emit('accent', { a, i })
        sound(
          g,
          a.sound,
          a.ultimate ? 0.87 : 0.66,
          a.id === 'echo' ? 1.6 - 0.21 * i : 1 + i * 0.071,
          (i % 2 ? 1 : -1) * 0.22,
        )
        if (a.id === 'dial') sound(g, i === 3 ? 'midnight' : 'pin', 0.64, 0.75 + 0.06 * i)
        if (a.id === 'echo' || a.id === 'cocoon')
          sound(g, a.ultimate ? 'glassfall' : 'chrysalis', 0.53, 1 + i * 0.11)
        if (a.id !== 'flock' && danger(a, i, this.x, this.z)) this.wound(g, a.power, a.id !== 'cocoon')
      }
      if (a.id === 'flock' && !(a.fired & (1 << i)) && danger(a, i, this.x, this.z)) {
        a.fired |= 1 << i
        this.wound(g, a.power)
        sound(g, 'chrysalis', 0.41)
      }
      if (!this.life) return
    }
    if (a.t >= a.length) {
      this.cast = null
      if (a.broken) {
        this.afterWish = true
        this.open = 2.75
        this.poise = 0
      }
      if (
        !this.hpGate &&
        this.phase > 1 &&
        a.id === 'lunge' &&
        g.distance < 5 &&
        dances[this.phase - 1][this.index % dances[this.phase - 1].length] !== 'briar'
      )
        this.chain = 'briar'
      this.idle = this.hpGate
        ? 0.09
        : a.ultimate
          ? 0.91
          : this.chain
            ? 0.08
            : [0.57, 0.32, 0.18][this.phase - 1]
    }
  }
}
