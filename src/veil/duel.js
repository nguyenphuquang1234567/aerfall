import { plant, wind } from './spindle.js'
import { BossRift, Theatre } from '../rift/duel.js'
import { smooth, turn } from '../combat.js'

const { sin, cos, abs, hypot, min, max, atan2, PI } = Math
const spell = (name, cue, beats, length, power, hit, wind, ultimate = false) => ({
  name,
  cue,
  beats,
  length,
  power,
  hit,
  wind,
  ultimate,
})
export const spells = {
  hex: spell('Splinter Hex', 'Leave each diamond', [1.14, 2.03], 2.96, 1770, 'shard', [
    [0, 'mirror'],
    [0.86, 'veil'],
    [1.06, 'mirror', 1.3],
  ]),
  flockfall: spell('Velvet Brood', 'Sidestep the three flights', [1.39], 2.47, 2580, 'shriek', [
    [0, 'flutter'],
    [0.86, 'wings', 1.4],
  ]),
  seam: spell('Sever the Seam', 'Circle the spindle', [2.86], 3.98, 3360, 'rend', [
    [0, 'spool'],
    [2.18, 'draw', 1.44],
  ]),
  maw: spell('Grinning Dark', 'Leave the jaws, then step in', [1.26, 2.48], 3.64, 2470, 'bite', [
    [0, 'bone'],
    [1.38, 'bone', 1.23],
  ]),
  vesperal: spell(
    'Night Unfurled',
    'Change sides with her wings',
    [2.46, 3.96, 5.47],
    7.16,
    3220,
    'crash',
    [
      [0, 'cave'],
      [0.79, 'shriek', 0.63],
      [1.94, 'wings'],
      [3.46, 'wings', 1.1],
      [4.82, 'wings', 0.84],
    ],
    true,
  ),
  witness: spell(
    'Eye of the Eclipse',
    'Hide in a mirror’s shadow',
    [5.24],
    7.64,
    8430,
    'doom',
    [
      [0, 'toll'],
      [0.66, 'gaze'],
      [2.4, 'mirror', 0.77],
      [3.65, 'draw'],
      [5.5, 'dust'],
    ],
    true,
  ),
}
const spacing = 0.17,
  segments = 9
export const imprintTime = spacing * segments
export const hardSpells = {
  trace: spell('Stolen Steps', 'Lay a trail, then leave it', [2.48], 3.69, 2840, 'thorn', [
    [0, 'mercury'],
    [imprintTime, 'freeze'],
  ]),
  queen: spell(
    'Crown of Lies',
    'Take the white flame',
    [6.32],
    8.08,
    7840,
    'kneel',
    [
      [0, 'throne'],
      [2.91, 'choir'],
    ],
    true,
  ),
}
const library = { ...spells, ...hardSpells }
// Capsule centrelines are sampled in palace space, never in the camera frame.
// Keep one live segment between sample times, then freeze all nine at the lock.
function capture(a, f, prev) {
  const marks = a.marks[0]
  let x = a.snap.x,
    z = a.snap.z
  for (let j = 0; j < segments; j++) {
    const p = marks[j]
    if (prev < (j + 1) * spacing) {
      const k = min(1, ((j + 1) * spacing - prev) / (a.t - prev))
      p.endX = a.lastX + (f.x - a.lastX) * k
      p.endZ = a.lastZ + (f.z - a.lastZ) * k
      p.x = (x + p.endX) * 0.5
      p.z = (z + p.endZ) * 0.5
      p.yaw = atan2(p.endX - x, p.endZ - z)
      p.c = cos(p.yaw)
      p.s = sin(p.yaw)
      p.d = hypot(p.endX - x, p.endZ - z) * 0.5
    }
    x = p.endX
    z = p.endZ
  }
  a.lastX = f.x
  a.lastZ = f.z
}
function relay(a, f, g) {
  if (a.fired || a.returned || a.t < 0.48) return
  const mark = a.marks[0][0]
  if (signed(mark, f.x, f.z) < 0) return
  if (!a.taken) {
    a.taken = a.t
    a.marks[0][0] = a.seal
    cue(g, 'pearl', 0.79)
  } else {
    a.returned = a.t
    cue(g, 'unseal', 0.81)
  }
}
const patterns = [
  ['hex', 'flockfall', 'maw', 'seam'],
  ['seam', 'hex', 'maw', 'flockfall', 'hex'],
  ['flockfall', 'seam', 'maw', 'hex', 'seam', 'flockfall'],
]
const cue = (g, name, vol = 0.6, rate = 1, pan = 0) => g.emit('cue', ['v_' + name, vol, rate, pan])
// Positive inside. All coordinates (including the second lock-on) are in palace space.
// The floor shader consumes the same oriented half extents for every footprint.
export function footprint(kind, x, z, yaw, w, d, cut = 0) {
  return { kind, x, z, yaw, w, d, cut, c: cos(yaw), s: sin(yaw) }
}
export function signed(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z,
    u = abs(dx * p.c - dz * p.s),
    v = dx * p.s + dz * p.c
  if (p.kind === 1) return p.w - u - (abs(v) * p.w) / p.d
  if (p.kind === 2) return min(v - p.d, p.w + v * p.cut - u)
  if (p.kind === 3) return min(p.w - u, p.w - abs(v), p.w * 1.41421356 - u - abs(v))
  if (p.kind === 4) return p.w - hypot(u, max(0, abs(v) - p.d))
  return min(p.w - u, p.d - abs(v))
}
export function danger(a, i, x, z) {
  if (a.spindle) return !a.spindle.reversed
  if (a.id === 'queen') return !a.returned
  const inside = a.marks[i].some((p) => signed(p, x, z) >= 0)
  return a.invert[i] ? !inside : inside
}
function lock(f, a, i) {
  const { x, z, yaw, id } = a,
    parts = a.marks[i]
  function place(u, v, w, d, angle = 0, kind = 0, cut = 0) {
    parts.push(
      footprint(
        kind,
        x + u * cos(yaw) + v * sin(yaw),
        z + v * cos(yaw) - u * sin(yaw),
        yaw + angle,
        w,
        d,
        cut,
      ),
    )
  }
  if (id === 'trace') {
    a.lastX = f.x
    a.lastZ = f.z
    for (let j = 0; j < segments; j++) parts.push(footprint(4, f.x, f.z, 0, 1.86, 0))
  }
  if (id === 'queen') {
    a.glasses = []
    for (let j = 0; j < 3; j++) {
      const theta = yaw + 0.27 + (2 * PI * j) / 3
      a.glasses.push(footprint(1, x + 7.62 * sin(theta), z + 7.62 * cos(theta), theta, 2.68, 2.68))
    }
    a.trueIndex = 1 + (a.serial % 2)
    a.seal = footprint(1, x, z, yaw, 3.36, 3.36)
    parts.push(a.glasses[a.trueIndex])
    a.invert[0] = true
  }
  if (id === 'hex') parts.push(footprint(1, f.x, f.z, yaw + (i * PI) / 2, 2.7, 3.35))
  if (id === 'flockfall') for (const r of [-0.52, 0, 0.52]) place(13 * sin(r), 13 * cos(r), 0.96, 13, r)
  if (id === 'seam') a.spindle = plant(f, yaw)
  if (id === 'maw') {
    place(0, 0, i ? 4.85 : 4.35, 0, 0, 3)
    a.invert[i] = !!i
  }
  if (id === 'vesperal') {
    if (i < 2) place((i ? -1 : 1) * a.side * 7.6, 0, 6.8, 17)
    else place(0, 0, 2.65, 17)
    a.invert[i] = true
  }
  if (id === 'witness') {
    for (let j = 0; j < 3; j++) place(0, 0, 0.19, 4.65, 0.63 + (j * 2 * PI) / 3, 2, 0.285)
    a.invert[i] = true
  }
}
export class Veil extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new Palace())
  }
}
class Palace extends Theatre {
  veil = true
  sounds = { enter: 'v_cave', win: 'v_dust', lost: 'v_toll', perfect: 'v_mirror' }
  introScore = [
    [1.46, 'v_veil', 0.61],
    [2.83, 'v_mirror', 0.49],
    [4.54, 'v_toll', 0.5],
    [5.19, 'v_flutter', 0.61],
    [6.91, 'v_shard', 0.4],
  ]
  get shelter() {
    const a = this.cast
    if (a?.spindle) return !!a.spindle.reversed
    if (a?.id === 'queen') return !!a.returned
    return a?.id === 'witness' && !danger(a, 0, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (a?.spindle)
      return a.spindle.reversed
        ? 'Curse reversed'
        : 'Circle the spindle · ' + Math.floor(a.spindle.progress * 100) + '%'
    if (a?.id === 'trace') return a.t < imprintTime ? 'She records your path' : 'Leave the trail!'
    if (a?.id === 'queen')
      return a.returned
        ? 'Crown undone · strike now'
        : a.taken
          ? 'Carry it back to Veyra'
          : 'Touch the bright mirror'
    if (a?.id === 'witness') return this.shelter ? 'In shadow · hold here' : 'Hide behind a mirror'
    if (a?.id === 'maw' && a.fired) return 'Inside the teeth'
    if (a?.id === 'vesperal') return a.fired >= 2 ? 'Return to the centre' : 'Find the silver aisle'
  }
  resolve(g) {
    super.resolve(g)
    const p = this.cast?.spindle
    // Ultimate cinematics suspend the boss clock. Don't count their root motion.
    if (p && (g.action?.id === 'r' || this.reentry > 0)) {
      p.lastX = this.x
      p.lastZ = this.z
    }
  }
  approach(g, id) {
    if (!g.hard && hardSpells[id]) return
    const ult = library[id].ultimate,
      r = id === 'maw' ? 2.4 : 6.7
    const heading = atan2(g.x, g.z) + (this.serial % 2 ? -0.93 : 0.93)
    let x = ult ? 0 : this.x - sin(heading) * r,
      z = ult ? 0 : this.z - cos(heading) * r
    const k = min(1, 11 / max(0.01, hypot(x, z)))
    x *= k
    z *= k
    if (hypot(x - this.ox, z - this.oz) < 0.15) return this.conduct(g, id)
    this.flightPlan = {
      t: 0,
      id,
      x: this.ox,
      z: this.oz,
      dx: x - this.ox,
      dz: z - this.oz,
      start: this.yaw,
    }
    cue(g, 'veil', 0.56)
  }
  conduct(g, id) {
    if (!g.hard && hardSpells[id]) return
    const b = library[id]
    const a = (this.cast = {
      ...b,
      id,
      t: 0,
      serial: ++this.serial,
      x: this.ox,
      z: this.oz,
      yaw: atan2(g.x, g.z),
      snap: { x: this.x, z: this.z },
      side: this.serial % 2 ? -1 : 1,
      marks: b.beats.map(() => []),
      invert: [],
      fired: 0,
    })
    for (let j = 0; j < b.beats.length; j++) if (!j || id !== 'hex') lock(this, a, j)
    if (id === 'trace') this.nextExtra = this.serial + 3
    if (b.ultimate) {
      if (id === 'queen') this.encore = true
      else this.phase = id === 'vesperal' ? 2 : 3
      this.index = 0
      this.hpGate = false
      this.poise = 10300
    }
    cue(g, b.wind[0][1], b.ultimate ? 0.71 : 0.58)
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    if (this.flightPlan) {
      const p = this.flightPlan
      p.t += dt
      const u = smooth(0.19, 0.9, p.t)
      this.move(g, p.x + p.dx * u, p.z + p.dz * u)
      this.faceInFlight(g, u)
      if (p.t >= 1.12) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    if (!this.cast || this.cast.t < 0.36)
      this.yaw = turn(this.yaw, this.cast?.yaw ?? atan2(g.x, g.z), 1 - Math.exp(-9 * dt))
    if (this.hpGate) this.open = 0
    if (this.open > 0) {
      this.open = max(0, this.open - dt)
      if (!this.open) this.poise = 10300
      return
    }
    // Let the return strike land visibly before handing off to the stagger.
    const snapping =
      this.cast?.spindle?.reversed && this.cast.fired && this.cast.t < this.cast.beats[0] + 0.37
    if (!this.hpGate && !this.cast?.ultimate && this.poise <= 0 && !snapping) {
      this.cast = null
      this.open = 2.75
      this.idle = 0.18
      cue(g, 'shard', 0.8, 0.69)
      g.emit('broken')
      return
    }
    if (!this.cast) {
      this.idle -= dt
      if (this.idle > 0) return
      const row = patterns[this.phase - 1]
      let id = row[this.index % row.length]
      if (this.hpGate) id = this.phase === 1 ? 'vesperal' : g.hard && !this.encore ? 'queen' : 'witness'
      else if (g.hard && this.serial >= this.nextExtra) id = 'trace'
      else if (this.phase === 3 && this.index > 0 && this.index % 8 === 0) id = 'witness'
      else if (this.phase > 1 && g.distance < 3 && this.previous === 'hex') id = 'maw'
      else if (id === this.previous) id = 'seam'
      this.index++
      this.previous = id
      if (
        library[id].ultimate ||
        (id === 'maw' && g.distance > 3.9) ||
        (id === 'flockfall' && g.distance < 4.7) ||
        this.index % 5 === 4
      )
        this.approach(g, id)
      else this.conduct(g, id)
      return
    }
    const a = this.cast,
      prev = a.t
    a.t += dt
    if (a.spindle && wind(a, this, prev)) cue(g, 'unwind', 0.75)
    if (a.id === 'trace' && prev < imprintTime) capture(a, this, prev)
    if (a.id === 'queen' && a.t <= a.beats[0]) relay(a, this, g)
    if (a.id === 'hex' && prev < 1 && a.t >= 1) lock(this, a, 1)
    for (const [mark, name, rate] of a.wind) if (prev < mark && a.t >= mark) cue(g, name, 0.56, rate)
    while (a.fired < a.beats.length && a.t >= a.beats[a.fired]) {
      const i = a.fired++
      g.emit('accent', { a, i })
      cue(g, a.hit, a.ultimate ? 0.86 : 0.72, [1, 1.13, 0.79][i], i % 2 ? 0.21 : -0.21)
      if (a.ultimate && a.id !== 'queen') cue(g, 'shard', 0.56, 0.67 + i * 0.2)
      if (a.spindle?.reversed) {
        cue(g, 'twang', 0.63, 1.26)
        this.hitAt = this.clock
        this.poise = max(0, this.poise - 3600)
      } else if (danger(a, i, this.x, this.z))
        this.wound(g, a.power, !a.spindle && a.id !== 'witness' && a.id !== 'queen')
      if (!this.life) return
    }
    if (a.t >= a.length) {
      if (a.returned && !this.hpGate) {
        this.open = 2.75
        this.poise = 0
        g.emit('broken')
      }
      this.cast = null
      this.idle = a.ultimate
        ? 0.85
        : this.hpGate
          ? 0.04
          : this.phase === 1
            ? 0.52
            : ['hex', 'seam'].includes(a.id)
              ? 0.07
              : 0.31
    }
  }
}
