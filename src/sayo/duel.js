import { alibi, cutaway, fold, inBird, inkBeat } from './alibi.js'
import { hardMoves, conductExtra, selectExtra, playExtra } from '../rift/hard/score.js'
import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, turn } from '../combat.js'
const { sin, cos, abs, atan2, exp, PI, hypot, min, max } = Math
export const arts = {
  sever: {
    name: 'Red Afterimage',
    cue: 'Step off the red seam',
    beats: [1.14, 2.02],
    length: 2.88,
    power: 1870,
    prep: [
      [0, 'twill', 0.56],
      [0.71, 'feint', 0.41],
      [1.31, 'line', 0.39, 1.61],
    ],
    hit: ['cut', 'snap'],
  },
  rake: {
    name: 'Half-Light',
    cue: 'Circle behind her',
    beats: [0.93, 1.84],
    length: 2.62,
    power: 1820,
    prep: [
      [0, 'breath', 0.5],
      [0.62, 'twill', 0.56, 1.46],
      [1.21, 'wing', 0.57],
    ],
    hit: ['cut', 'roof'],
  },
  wire: {
    name: 'Silken Prison',
    cue: 'Leave the threads · hold the gap',
    beats: [1.39, 3.02],
    length: 3.68,
    power: 1670,
    prep: [
      [0, 'line', 0.63],
      [0.62, 'twill', 0.39],
      [1.84, 'line', 0.47, 1.2],
    ],
    hit: ['snap', 'shard'],
  },
  dive: {
    name: 'Broken Eave',
    cue: 'Escape the landing',
    beats: [1.56],
    length: 3.91,
    power: 2280,
    prep: [
      [0, 'vault', 0.73],
      [0.48, 'wing', 0.52, 1.24],
      [1.28, 'twill', 0.41, 1.51],
      [1.8, 'shard', 0.57, 0.74],
    ],
    hit: ['roof'],
  },
  murder: {
    name: 'Ten Thousand Wings',
    cue: 'Follow the silver passage',
    beats: [1.87, 3.89, 5.91, 8.16],
    length: 9.38,
    power: 2510,
    ultimate: true,
    prep: [
      [0, 'call', 0.67],
      [0.34, 'storm', 0.68],
      [1.22, 'flock', 0.57],
      [3.12, 'flock', 0.6, 1.15],
      [5.17, 'flock', 0.62, 1.18],
      [6.9, 'vault', 0.64],
      [7.61, 'moon', 0.53],
    ],
    hit: ['wing', 'wing', 'wing', 'gong'],
  },
  alibi,
}
const plans = [
  ['sever', 'rake', 'wire', 'dive'],
  ['wire', 'sever', 'dive', 'rake', 'sever'],
  ['dive', 'wire', 'rake', 'sever', 'wire', 'dive', 'murder'],
]
export const offsets = [-3.25, 3.25, -2.4, 0]
export const gap = (a, i) => a.side * offsets[i]
export const lane = (a, x, z) => (x - a.x) * cos(a.yaw) - (z - a.z) * sin(a.yaw)
export const along = (a, x, z) => (x - a.x) * sin(a.yaw) + (z - a.z) * cos(a.yaw)
export const front = (age) => -15.6 + age * 21
export const wave = (age) => 3.2 + (age - 0.39) * 9.2
// Avoid pointing at the last safe zone while the preceding flock
// still occupies part of the platform.
export const featherPass = (a) => a.beats.findIndex((b, i) => a.t < b + (i < 3 ? 1.41 : 0))
export function danger(a, i, x, z) {
  const u = lane(a, x, z),
    v = along(a, x, z),
    r = hypot(u, v)
  switch (a.id) {
    case 'sever':
      return v > -0.85 && v < a.reach + 1.13 && (i === 0 ? abs(u) < 1.14 : abs(abs(u) - 2.96) < 1.24)
    case 'rake':
      return r < (i ? 5.13 : 4.3) && (i ? -v : v) > -0.27 * r
    case 'wire':
      return i === 0 ? abs(u) < 0.68 || abs(abs(u) - 4.2) < 0.68 : abs(u) < 2.95
    case 'dive': {
      const d = hypot(x - a.endX, z - a.endZ),
        age = a.t - a.beats[0]
      return i === 0 ? d < 3.2 : age >= 0.39 && abs(d - wave(age)) < 0.64
    }
    case 'murder':
      return i === 3
        ? abs(u) > 2.89
        : abs(v - front(a.t - a.beats[i])) < 1.04 && abs(u - gap(a, i)) > 2.18
    case 'alibi':
      return i === 2 ? !inBird(u, v) : (i ? -1 : 1) * a.side * u < fold(v)
  }
  return false
}
const cue = (g, key, ...args) => g.emit('cue', ['s_' + key, ...args])
function bound(x, z) {
  const b = min(1, (rim - 1.1) / max(0.001, hypot(x, z)))
  return [x * b, z * b]
}
export class Eaves extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new Night())
  }
}
class Night extends Theatre {
  sayo = true
  sounds = { enter: 's_vow', win: 's_dawn', lost: 's_heart', perfect: 's_feint' }
  introScore = [
    [0.83, 's_call', 0.52],
    [1.97, 's_wing', 0.42],
    [2.62, 's_twill', 0.52],
    [3.78, 's_breath', 0.61],
    [4.97, 's_feint', 0.57],
    [5.59, 's_cut', 0.65],
    [6.67, 's_step', 0.74],
    [7.01, 's_gong', 0.3, 1.37],
  ]
  index = 0
  // Pass above Liora during travel. Applying grounded collision mid-dash
  // would drag her along the whole seam, past its far hit boundary.
  resolve(g) {
    const a = this.cast,
      p = this.flightPlan
    if (
      (p && p.t >= 0.17 && p.t < 0.59) ||
      (a?.id === 'sever' && a.t >= 0.84 && a.t < 1.14) ||
      (a?.id === 'dive' && a.t >= 0.55 && a.t < 1.56)
    ) {
      const x = g.x + this.ox,
        z = g.z + this.oz,
        b = min(1, rim / max(0.001, hypot(x, z)))
      this.x = x * b
      this.z = z * b
      g.x = this.x - this.ox
      g.z = this.z - this.oz
      return
    }
    super.resolve(g)
  }
  get recovering() {
    const a = this.cast
    return !!a && a.t > a.beats.at(-1) + (a.id === 'dive' ? 1.12 : 0.12)
  }
  begin(g) {
    if (this.startWithAlibi) {
      this.phase = 2
      this.encore = g.hard
      g.hp = g.gateHP
      this.hpGate = true
      this.idle = 0
    }
    super.begin(g)
  }
  end(g, win) {
    if (!win && this.cast?.id === 'alibi') this.lastStroke = { ...this.cast, release: this.cast.t }
    super.end(g, win)
  }
  get cueing() {
    return this.cast?.id === 'alibi' && cutaway(this.cast.t)
  }
  get curtainCall() {
    const a = this.cast
    return a?.id === 'alibi' && a.t >= 12.08 && a.t < 12.94 && !a.skipBow
  }
  get shelter() {
    const a = this.cast
    if (a?.id !== 'alibi') return false
    const i = inkBeat(a.t)
    return i >= 0 && !danger(a, i, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (!a) return
    const t = a.t,
      i = a.beats.findIndex((b) => b > t)
    if (a.id === 'rake' && i === 1) return 'Reverse sweep · return to the front'
    if (a.id === 'sever' && i === 1) return 'Twin traces · return to the seam'
    if (a.id === 'wire' && i === 1)
      return t < 2.35 ? 'Stay between threads' : 'Threads released · move out'
    if (a.id === 'dive' && t > 1.56) return 'Dash through the wave'
    if (a.id === 'murder' && featherPass(a) === 3) return 'Collapse · return to the silver strip'
    if (a.id === 'alibi') {
      const beat = inkBeat(t)
      if (beat < 0) return 'Watch her shadow'
      if (this.shelter) return beat === 2 ? 'Hidden in ink' : 'Clear of the fold'
      return beat === 2 ? 'Hide in the black bird' : beat ? 'Switch to the other side' : a.cue
    }
    return a.cue
  }
  conduct(g, id) {
    if (Object.hasOwn(hardMoves, id)) return conductExtra(this, g, id)
    const yaw = atan2(g.x, g.z),
      d = g.distance,
      side = this.serial % 2 ? -1 : 1
    const a = (this.cast = {
      ...arts[id],
      id,
      x: this.ox,
      z: this.oz,
      t: 0,
      yaw,
      side,
      serial: ++this.serial,
      contacts: 0,
    })
    if (id === 'alibi') {
      a.wounds = 0
      g.emit('hush', true)
    }
    if (id === 'sever') {
      const reach = min(14.6, d + 2.38)
      let [x, z] = bound(this.ox + sin(yaw) * reach, this.oz + cos(yaw) * reach)
      a.reach = max(0, along(a, x, z))
      a.endX = x
      a.endZ = z
    }
    if (id === 'dive') [a.endX, a.endZ] = bound(this.x, this.z)
    if (id === 'wire') {
      a.x = this.x
      a.z = this.z
    }
    if (a.ultimate) {
      const next = id === 'alibi' ? 3 : 2
      if (next > this.phase) {
        this.phase = next
        this.ultCycle = 0
      }
      this.hpGate = false
      this.poise = 10300
      this.index = 0
    }
    cue(g, ...a.prep[0].slice(1))
  }
  leap(g, id) {
    const yaw = atan2(g.x, g.z) + (this.serial % 2 ? 1 : -1) * (id === 'rake' ? 0.7 : 1.05)
    const d = id === 'rake' ? 2.81 : 6.8
    let [x, z] = bound(this.x - sin(yaw) * d, this.z - cos(yaw) * d)
    if ((arts[id] ?? hardMoves[id]).ultimate) x = z = 0
    if (hypot(x - this.ox, z - this.oz) < 0.51) {
      if (id === 'alibi') this.move(g, 0, 0)
      return this.conduct(g, id)
    }
    this.flightPlan = {
      x: this.ox,
      z: this.oz,
      dx: x - this.ox,
      dz: z - this.oz,
      start: this.yaw,
      t: 0,
      id,
    }
    cue(g, 'feint', 0.58)
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    const p = this.flightPlan
    if (p) {
      p.t += dt
      const u = smooth(0.17, 0.59, p.t)
      this.move(g, p.x + p.dx * u, p.z + p.dz * u)
      this.faceInFlight(g, u)
      if (p.t >= 0.8) {
        this.flightPlan = null
        cue(g, 'step', 0.55)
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
    // A stagger can interrupt preparation or recovery. Keep the committed
    // air path intact so the rig never snaps to the floor.
    const c = this.cast
    const airborne =
      c &&
      ((c.id === 'dive' && c.t >= 0.55 && c.t < 1.56) ||
        (c.id === 'sever' && c.t >= 0.84 && c.t < 1.14) ||
        (c.id === 'rake' && c.t >= 1.37 && c.t < 1.84))
    if (!this.hpGate && !c?.ultimate && !airborne && this.poise <= 0) {
      this.open = 2.75
      this.cast = null
      this.chain = null
      this.idle = 0.28
      cue(g, 'shard', 0.76, 0.72)
      g.emit('broken')
      return
    }
    if (this.cast?.extra) return playExtra(this, g, dt)
    if (!this.cast) {
      this.yaw = turn(this.yaw, atan2(g.x, g.z), 1 - Math.exp(-dt * 11))
      this.idle -= dt
      if (this.idle > 0 || selectExtra(this, g)) return
      const plan = plans[this.phase - 1]
      const chained = this.chain
      const repeat = this.hpGate || chained ? null : this.repeatUlt(g, 'murder', 'alibi', 'moonfall')
      let id = this.hpGate
        ? this.phase === 1
          ? 'murder'
          : 'alibi'
        : chained || repeat || plan[this.index++ % plan.length]
      this.chain = null
      const ult = (arts[id] ?? hardMoves[id]).ultimate
      if (!this.hpGate && !chained && this.phase > 1 && !ult) {
        if (g.distance > 11 && this.previous !== 'sever') id = 'sever'
        else if (g.distance < 3.2 && id === 'wire' && this.previous !== 'rake') id = 'rake'
      }
      this.previous = id
      if (
        ult ||
        (id === 'rake' && g.distance > 3.95) ||
        (id === 'wire' && g.distance < 4.1) ||
        (id === 'sever' && g.distance < 3.11)
      )
        this.leap(g, id)
      else this.conduct(g, id)
      return
    }
    const a = this.cast,
      before = a.t
    a.t += dt
    const t = a.t
    if (a.id === 'sever' || a.id === 'dive') {
      const contact = a.beats[0]
      const u = smooth(a.id === 'sever' ? 0.84 : 0.55, contact, t)
      this.move(g, a.x + (a.endX - a.x) * u, a.z + (a.endZ - a.z) * u)
    }
    if (a.id === 'rake') this.yaw = a.yaw + PI * smooth(1.39, 1.82, t)
    else if (a.id === 'sever' && t >= 0.84) {
      // Commit the turn in the air, not on a planted ankle after the cut.
      if (a.exitAngle == null) {
        const target = atan2(this.x - a.endX, this.z - a.endZ)
        // For a half-turn, unwind against the torso's positive slash.
        const delta = turn(a.yaw, target, 1) - a.yaw
        a.exitAngle = a.yaw + (delta > PI * 0.92 ? delta - 2 * PI : delta)
      }
      this.yaw = a.yaw + (a.exitAngle - a.yaw) * smooth(0.866, a.beats[0] - 0.022, t)
    } else if (a.id === 'dive')
      this.yaw = turn(
        this.yaw,
        atan2(g.x, g.z),
        smooth(a.beats[0] + 0.15, a.beats[0] + 0.43, t) * (1 - exp(-dt * 9)),
      )
    else this.yaw = turn(this.yaw, a.yaw, 1 - Math.exp(-dt * 12))
    for (const [at, name, ...args] of a.prep)
      if (before < at && t >= at) {
        if (a.id === 'alibi' && name === 'brush') args[2] *= a.side
        cue(g, name, ...args)
      }
    for (let i = 0; i < a.beats.length; i++) {
      const b = a.beats[i],
        crossed = before < b && t >= b
      if (crossed) {
        g.emit('accent', { a, i })
        if (a.id === 'alibi') {
          cue(g, a.hit[i], i === 2 ? 1 : 0.68, 1, i === 2 ? 0 : a.side * (i ? 0.31 : -0.31))
        } else cue(g, a.hit[i], 0.73, 1 + 0.05 * i, i % 2 ? 0.19 : -0.19)
        if (a.id === 'murder' && i === 3) cue(g, 'roof', 0.64, 0.76)
        if (a.id === 'sever' || a.id === 'dive') cue(g, 'step', 0.45, 1.16)
      }
      let active = crossed
      if (a.id === 'murder' && i < 3) active = t >= b && t <= b + 1.5
      if (a.id === 'wire' && !i) active = t >= b && t < 2.35
      if (active && !(a.contacts & (1 << i)) && danger(a, i, this.x, this.z)) {
        a.contacts |= 1 << i
        const hp = this.life
        this.wound(g, a.damage?.[i] ?? a.power)
        if (a.id === 'alibi' && this.life < hp) a.wounds++
        if (!this.life) return
      }
    }
    if (a.id === 'dive' && !(a.contacts & 2) && danger(a, 1, this.x, this.z)) {
      a.contacts |= 2
      this.wound(g, 1440)
      if (!this.life) return
    }
    if (t >= a.length) {
      this.cast = null
      if (a.id === 'alibi') g.emit('hush', false)
      if (a.id === 'alibi' && !a.wounds) {
        this.open = 2.75
        this.poise = 0
        cue(g, 'shard', 0.72)
        g.emit('broken')
      }
      if (!this.hpGate && this.phase > 1 && a.id === 'sever' && g.distance < 4.2) this.chain = 'rake'
      this.idle = this.hpGate
        ? 0.09
        : this.chain
          ? 0.1
          : a.ultimate
            ? 0.84
            : [0.64, 0.37, 0.21][this.phase - 1]
    }
  }
}
