import { BossRift, Theatre } from '../rift/duel.js'
import { smooth, turn } from '../combat.js'

const { sin, cos, atan2, abs, hypot, max, min } = Math
export const iceClips =
  'field needles strike snap maw bloom petal calve call surge plunge sun grip collapse dust'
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
  },
  whale: {
    name: 'The Sea Remembers',
    ultimate: true,
    cue: 'Leave the breach',
    tells: [1.32, 3.05, 5.58],
    beats: [3.05, 5.58, 7.48],
    length: 9.54,
    power: [2480, 3120, 3450],
    forces: [0.68, 0.82, 0.94],
    cast: 'call',
    hit: 'plunge',
    sounds: [
      [1.72, 'grip', 0.51, 0.88],
      [2.62, 'surge', 0.63],
      [4.06, 'call', 0.52, 1.48],
      [6.52, 'surge', 0.48, 1.19],
      [7.63, 'dust', 0.45],
    ],
  },
  sun: {
    name: 'The Last Sunrise',
    ultimate: true,
    cue: 'Step away from the palms',
    tells: [1.45, 3.35, 5.86],
    beats: [3.35, 5.86, 8.12],
    length: 10.45,
    power: [2140, 2940, 4090],
    forces: [0.54, 0.79, 1.01],
    cast: 'sun',
    hit: 'collapse',
    sounds: [
      [1.58, 'maw', 0.62, 0.86],
      [3.68, 'sun', 0.46, 0.9],
      [4.36, 'grip', 0.69],
      [6.06, 'bloom', 0.41, 0.76],
      [7.03, 'needles', 0.42, 0.67],
      [8.35, 'dust', 0.63, 0.85],
    ],
  },
}
const decks = [
  ['needles', 'maw', 'bloom', 'calve'],
  ['bloom', 'calve', 'needles', 'maw'],
  ['calve', 'maw', 'needles', 'bloom'],
]
// Ellipses and oriented boxes are shared by the floor shader, the casts and the hit test.
// Each tell takes a snapshot. No homing after the floor changes colour.
export function inside(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z
  const u = (dx * p.c - dz * p.s) / p.w,
    v = (dx * p.s + dz * p.c) / p.h
  return p.box ? max(abs(u), abs(v)) <= 1 : u * u + v * v <= 1
}
export function threatened(a, i, x, z) {
  let shelter = false
  for (const p of a.spots) {
    if (p.i !== i) continue
    if (p.safe) shelter = true
    if (inside(p, x, z)) return !p.safe
  }
  return shelter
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
    area(a.x + sin(yaw) * 12, a.z + cos(yaw) * 12, 1.07 + i * 0.091, 12, true)
    a.spots.at(-1).range = hypot(x - a.x, z - a.z)
    if (i) {
      const dx = x - a.x + sin(dir) * (i === 1 ? 3.63 : 4.22),
        dz = z - a.z + cos(dir) * (i === 1 ? 3.63 : 4.22)
      const fork = atan2(dx, dz)
      area(a.x + sin(fork) * 12, a.z + cos(fork) * 12, 1.2, 12, true, fork)
      a.spots.at(-1).fork = true
      a.spots.at(-1).range = hypot(dx, dz)
    }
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
  if (id === 'whale') {
    // The flukes follow the head into the SAME hole. Their fall widens across it.
    if (i === 0) {
      const d = hypot(x, z),
        bearing = atan2(x, z)
      // Aim back towards open water even when the player hugs the rim.
      a.angle = bearing + Math.asin(min(0.82, max(0.09, (d * d + 81 - 10.86 ** 2) / max(1, 18 * d))))
      a.dx = cos(a.angle)
      a.dz = -sin(a.angle)
      a.originX = x
      a.originZ = z
      area(x, z, 2.92, 2.92, false, a.angle)
    } else
      area(
        a.originX + 9 * a.dx,
        a.originZ + 9 * a.dz,
        i === 1 ? 3.15 : 2.42,
        i === 1 ? 3.15 : 6.74,
        i === 2,
        a.angle,
      )
  }
  if (id === 'sun') {
    if (!i) {
      const k = min(1, 8.6 / (hypot(x, z) || 1))
      a.cx = x * k
      a.cz = z * k
      for (const side of [-1, 1])
        area(a.cx + side * 4.24 * a.c, a.cz - side * 4.24 * a.s, 2.94, 3.7, false, a.yaw)
    } else if (i === 1) {
      for (let j = 0; j < 2; j++) {
        const p = a.spots[j]
        area(p.x, p.z, 2.17, 2.61, false, p.yaw)
        a.spots.at(-1).safe = true
      }
    } else area(a.cx, a.cz, 7.45, 7.45, false, a.yaw)
  }
}
// Extra ice breaks get their own delayed, fixed tell within the ultimate.
function fracture(f, g, a, i) {
  const start = a.t,
    x = f.x,
    z = f.z
  const whale = a.id === 'whale'
  const originX = whale ? a.originX + 9 * a.dx : a.cx
  const originZ = whale ? a.originZ + 9 * a.dz : a.cz
  const yaw = atan2(x - originX, z - originZ),
    c = cos(yaw),
    s = sin(yaw)
  const spike = whale && i === 1
  const reach = spike ? 0 : Math.max(7.7, hypot(x - originX, z - originZ) * 0.5 + 2.4)
  a.spots.push({
    i,
    x: spike ? x : originX + reach * s,
    z: spike ? z : originZ + reach * c,
    w: spike ? 2.64 : 2.18,
    h: spike ? 2.64 : reach,
    box: !spike,
    yaw,
    s,
    c,
    start,
    time: a.beats[i],
    crack: true,
  })
  cue(g, 'needles', 0.55, spike ? 0.78 : 1.29)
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
    [4.37, 'iq_call', 0.48, 1.17],
    [6.88, 'iq_dust', 0.48],
  ]
  get cueing() {
    return !!this.cast?.ultimate && this.cast.t < 1.26
  }
  get shelter() {
    const a = this.cast
    return a?.id === 'sun' && a.fired === 1 && !threatened(a, 1, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (!a) return
    if (a.fired === a.beats.length) return 'Counterattack'
    if (a.id === 'needles' && a.fired) return 'Cut back between volleys'
    if (a.id === 'maw' && a.fired) return 'Turn away from the second jaw'
    if (a.id === 'calve' && a.fired) return 'Escape the crossing'
    if (a.id === 'bloom' && a.fired === 2) return 'All flowers burst together'
    if (a.id === 'whale')
      return ['Leave the breach', 'Watch the second vent', 'Sidestep the tail fracture'][a.fired]
    if (a.id === 'sun')
      return [
        'Avoid the palms',
        this.shelter ? 'Stay on the blue ice' : 'Get inside a blue handprint',
        a.t < 7 ? 'Escape the sun' : 'Sidestep the last fracture',
      ][a.fired]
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
      this.phase = max(this.phase, id === 'whale' ? 2 : 3)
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
          ? 'whale'
          : 'sun'
        : this.repeatUlt(g, 'whale', 'sun') || decks[this.phase - 1][this.index % 4]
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
    if (a.id === 'whale' && before < 4.62 && a.t >= 4.62) fracture(this, g, a, 1)
    const extraAt = a.id === 'whale' ? 6.59 : 7.12
    if (a.ultimate && before < extraAt && a.t >= extraAt) fracture(this, g, a, 2)
    if (a.sounds) for (const c of a.sounds) if (before < c[0] && a.t >= c[0]) cue(g, c[1], c[2], c[3])
    for (let i = 0; i < a.beats.length; i++) {
      if (i === a.marked && a.t >= a.tells[i]) {
        mark(g, a, i)
        a.marked++
        if (!a.ultimate) cue(g, a.cast, 0.39, 1 + 0.11 * i, (i - 1) * 0.23)
      }
      if (before < a.beats[i] && a.t >= a.beats[i]) {
        a.fired++
        const sound =
          a.id === 'sun' && i < 2 ? (i ? 'snap' : 'calve') : a.id === 'whale' && !i ? 'calve' : a.hit
        cue(g, sound, a.ultimate ? 0.74 : 0.58, 1 + (a.ultimate ? -0.07 : 0.08) * (i - 1))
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
