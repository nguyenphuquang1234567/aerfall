import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, turn } from '../combat.js'

const { sin, cos, atan2, abs, hypot, max, min } = Math
export const iceClips =
  'field needles strike snap maw bloom petal calve grip dust porcelain pinion skate scythe pirouette mirror chime ratchet vault pillar abyss midnight glide flurry cutglass pendulum ruin'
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
  ballet: {
    name: 'Mirrorblade Ballet',
    ultimate: true,
    cue: 'Dodge the skate cuts',
    tells: [2.06, 3.51, 5.24, 6.48, 8.25, 9.37],
    beats: [3.48, 5.21, 6.45, 8.22, 9.34, 10.78],
    length: 12,
    power: [1630, 1590, 1980, 1810, 1880, 2860],
    forces: [0.43, 0.5, 0.68, 0.52, 0.64, 0.98],
    cast: 'porcelain',
    hit: ['scythe', 'cutglass', 'mirror', 'scythe', 'cutglass', 'mirror'],
    sounds: [
      [0.61, 'pinion', 0.77],
      [1.42, 'porcelain', 0.52, 1.42],
      [2.18, 'glide', 0.52, 0.9, -0.65],
      [2.73, 'flurry', 0.44, 0.86, -0.26],
      [3.75, 'glide', 0.56, 1.03, 0.65],
      [4.53, 'skate', 0.4, 1.24, 0.45],
      [5.18, 'pirouette', 0.34, 1.02],
      [6.08, 'skate', 0.57, 1.29],
      [6.71, 'glide', 0.49, 1.1, 0.53],
      [7.27, 'flurry', 0.41, 1.17, 0.28],
      [8.4, 'glide', 0.56, 1.36, -0.53],
      [8.84, 'skate', 0.36, 1.41, -0.2],
      [9.43, 'pinion', 0.63, 1.42],
      [9.52, 'pirouette', 0.35, 1.22],
      [10.18, 'flurry', 0.5, 0.78],
      [10.81, 'calve', 0.49, 1.32],
      [11.13, 'porcelain', 0.58, 0.89],
    ],
  },
  midnight: {
    name: 'The Thirteenth Hour',
    ultimate: true,
    cue: 'Cross to the blue tile',
    tells: [2.32, 4.08, 5.58, 7, 8.34, 9.6],
    beats: [4.05, 5.55, 6.97, 8.31, 9.57, 10.86],
    length: 12,
    power: [2020, 1840, 1870, 1930, 2020, 3270],
    forces: [0.58, 0.51, 0.56, 0.65, 0.74, 1.02],
    cast: 'chime',
    hit: ['pillar', 'pillar', 'cutglass', 'pillar', 'pillar', 'midnight'],
    sounds: [
      [0.76, 'ratchet', 0.62, 0.87],
      [1.07, 'vault', 0.67, 1.06],
      [2.32, 'ratchet', 0.54, 1.2, -0.36],
      [3.84, 'chime', 0.46, 1.4],
      [4.25, 'ratchet', 0.55, 1.27, 0.32],
      [5.77, 'ratchet', 0.47, 1.55, -0.26],
      [6.35, 'pendulum', 0.61, 1.08],
      [6.99, 'snap', 0.64, 0.82],
      [7.15, 'ratchet', 0.55, 1.42, 0.34],
      [8.33, 'chime', 0.43, 1.12],
      [8.45, 'abyss', 0.58, 1.09],
      [9.66, 'ratchet', 0.64, 0.73],
      [10.86, 'ruin', 0.86, 1.12],
      [11.07, 'chime', 0.39, 0.78],
      [11.07, 'dust', 0.61, 1.06],
    ],
  },
}
const decks = [
  ['needles', 'maw', 'bloom', 'calve'],
  ['bloom', 'calve', 'needles', 'maw'],
  ['calve', 'maw', 'needles', 'bloom'],
]
// Coordinates in the warning shader and hit test share a frame. Skate cuts bend in local metres.
// Each tell takes a snapshot. No homing after the floor changes colour.
export function inside(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z
  const along = dx * p.s + dz * p.c
  const u = (dx * p.c - dz * p.s - (p.bend || 0) * along * along) / p.w,
    v = along / p.h
  if ((p.range || p.bend) && hypot(x, z) > rim + 1e-6) return false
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
    // A pair of skaters cross, then return over the same grooves in reverse
    // order. The final cut catches a player who camped between the two.
    function stroke(angle, bend, hand, width) {
      area(x, z, width, 10.4, true, angle)
      Object.assign(a.spots.at(-1), { bend, hand })
    }
    const bias = a.serial % 2 ? 1 : -1
    if (i === 0) stroke(a.yaw + 1.14 * bias, 0.055 * bias, 0, 1.83)
    if (i === 1) {
      // An arc tangent to a running player's path counters constant circling.
      const turnIn = sin(atan2(-x, -z) - dir) >= 0 ? 1 : -1
      const hook = turnIn * min(0.12, 0.68 / max(4, hypot(x, z)))
      stroke(speed > 1 ? dir : a.yaw - 1.13 * bias, speed > 1 ? hook : -0.06 * bias, 1, 1.88)
    }
    if (i === 2 || i === 5) {
      const aim = (speed > 0.2 ? dir : yaw) + 0.38 * bias
      stroke(aim, 0.063, 0, i === 2 ? 1.78 : 2.14)
      stroke(aim + 1.52, -0.062, 1, i === 2 ? 1.78 : 2.14)
      if (i === 5) stroke(aim - 0.74, 0.036, 2, 1.97)
    }
    if (i === 3 || i === 4) {
      const p = a.spots[6 - i]
      a.spots.push({ ...p, i, start: a.tells[i], time: a.beats[i], reverse: true })
      stroke((speed > 0.2 ? dir : yaw) + 0.34 * bias, -p.bend, 1 - p.hand, 1.57)
    }
  }
  if (id === 'midnight') {
    if (i === 2) {
      // Two clock hands pin the current position. The gap between them
      // opens outwards. Both hands share the same damage event.
      for (let j = 0; j < 2; j++) {
        area(x, z, 1.8, 8.73, true, a.yaw + (j ? -0.69 : 0.69))
        a.spots.at(-1).hand = j
      }
      return
    }
    if (i === 5) {
      // The last refuge is the thirteenth bell's anvil.
      const last = a.spots.at(-1)
      area(last.x, last.z, 3.68, 3.68, true, last.yaw)
      return
    }
    // Take one step from the previous square. Pick an inward turn at the
    // rim, always keeping the destination and its four corners on the lake.
    const prev = i === 3 ? a.spots[1] : a.spots.at(-1)
    const X = prev?.x ?? a.anchorX,
      Z = prev?.z ?? a.anchorZ
    const direction =
      a.yaw + Math.PI * 0.25 + (a.serial % 2 ? 1 : -1) * [1, 2, 1, 0, 3][i] * Math.PI * 0.5
    let best = -Infinity,
      tx,
      tz
    for (let k = 0; k < 4; k++) {
      const angle = direction + k * Math.PI * 0.5
      const x0 = X + sin(angle) * 4.8,
        z0 = Z + cos(angle) * 4.8
      const r = hypot(x0, z0)
      const val =
        (k === 0 ? 8 : k === 2 ? 0 : 3) -
        max(0, r - 9.45) * 16 -
        max(0, 3.3 - hypot(x0 - a.x, z0 - a.z)) * 4 -
        (i === 3
          ? 11 * max(0, hypot(x - x0, z - z0) - 5.1) + 3 * max(0, 3.7 - hypot(x - x0, z - z0))
          : 0) -
        (i === 4 && hypot(x0 - a.spots[1].x, z0 - a.spots[1].z) < 2 ? 12 : 0)
      if (val > best) {
        best = val
        tx = x0
        tz = z0
      }
    }
    const k = min(1, 10.35 / (hypot(tx, tz) || 1))
    const w = 2.17 - 0.105 * i
    area(tx * k, tz * k, w, w, true, a.yaw + Math.PI * 0.25)
    Object.assign(a.spots.at(-1), { safe: true, fromX: X, fromZ: Z })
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
    return (
      a?.id === 'midnight' &&
      a.fired !== 2 &&
      a.fired < 5 &&
      a.marked > a.fired &&
      !threatened(a, a.fired, this.x, this.z)
    )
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
      return [
        'Leave the curved cut',
        'Watch the opposite blade',
        'Slip between both skaters',
        'They retrace the ice',
        'Watch the return cut',
        'Escape the triple cut',
      ][a.fired]
    if (a.id === 'midnight')
      return a.fired === 2
        ? 'Slip between the clock hands'
        : a.fired === 5
          ? 'Get off the last tile!'
          : this.shelter
            ? 'Hold until the bell'
            : 'Cross to the blue tile'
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
    if (id === 'midnight') {
      const k = min(1, 12.94 / (hypot(this.x, this.z) || 1))
      a.anchorX = this.x * k
      a.anchorZ = this.z * k
    }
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
