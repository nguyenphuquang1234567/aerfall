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
  hex: spell('Splinter Hex', 'Thread the crystal burst', [1.02, 1.84, 2.66], 3.48, 2180, 'shard', [
    [0, 'mirror'],
    [0.76, 'veil'],
    [0.9, 'mirror', 1.25],
    [1.7, 'mirror', 1.48],
  ]),
  flockfall: spell('Velvet Brood', 'Sidestep the three flights', [1.39], 2.47, 2580, 'shriek', [
    [0, 'flutter'],
    [0.86, 'wings', 1.4],
  ]),
  seam: spell('Sever the Seam', 'Sidestep · she reads your escape', [1.16, 2.07], 3.06, 1990, 'sever', [
    [0, 'thread'],
    [1.17, 'thread', 1.3],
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
// Lock-ons are non-damaging. Only the final judgement hits for damage.
export const hunts = [2.72, 5.48]
export function huntProgress(a) {
  const from = a.hunted ? hunts[a.hunted - 1] : 0
  return min(1, (a.t - from) / ((hunts[a.hunted] ?? a.beats[0]) - from))
}
export const shadowLock = 1.94
// Leave the same 2.44 s to reach shelter after the longer burn.
export const ashTime = 5.04
export const infernoTime = ashTime + 2.44
export const dirgeEnd = infernoTime + 3.1
export const hardSpells = {
  trace: spell('Stolen Steps', 'Lay a trail, then leave it', [2.22, 3.06], 3.92, 2960, 'thorn', [
    [0, 'mercury'],
    [imprintTime, 'freeze'],
    [2.1, 'mercury', 1.32],
    [2.64, 'freeze', 1.24],
  ]),
  queen: spell(
    'Crown of Lies',
    'Lure the hart into two mirrors',
    [6.32],
    8.08,
    7840,
    'kneel',
    [
      [0, 'hart'],
      [hunts[0] - 0.64, 'portent'],
      [hunts[1] - 0.64, 'portent', 1.19],
    ],
    true,
  ),
  dirge: {
    ...spell(
      'Funeral for Two',
      'Leave the burning lilies',
      [3.04, infernoTime],
      dirgeEnd,
      3120,
      'kindle',
      [
        [0, 'vigil'],
        [shadowLock, 'double'],
        [ashTime + 0.23, 'votive'],
        [dirgeEnd - 1.6, 'ashes'],
      ],
      true,
    ),
    finalPower: 6120,
  },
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
// Both the floor and the hart read the same live mirrors in palace space.
// A broken one remains in glasses only, so its glass can finish falling.
function trapAt(live, x, z) {
  for (let i = 0; i < live.length; i++) if (signed(live[i], x, z) >= 0) return i
  return -1
}
function hunt(a, f, g) {
  while (a.hunted < hunts.length && a.t >= hunts[a.hunted]) {
    const n = a.hunted++
    const strike = a.strikes[n]
    strike.x = f.x
    strike.z = f.z
    const live = a.marks[0]
    const index = trapAt(live, f.x, f.z)
    cue(g, 'pounce', index < 0 ? 0.76 : 0.47, n ? 0.89 : 1)
    if (index < 0) continue
    strike.mirror = live[index]
    strike.mirror.spent = hunts[n]
    live[index] = live[live.length - 1]
    live.pop()
    a.seals++
    a.power = hardSpells.queen.power * (1 - 0.5 * a.seals)
    cue(g, 'fetter', 0.78, n ? 1.17 : 1)
    if (a.seals === 2) {
      a.returned = hunts[n]
      cue(g, 'absolve', 0.71)
    }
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
  if (p.kind === 5) return p.w * (0.91 + 0.09 * cos(6 * atan2(u, v))) - hypot(u, v)
  if (p.kind === 4) return p.w - hypot(u, max(0, abs(v) - p.d))
  return min(p.w - u, p.d - abs(v))
}
export function danger(a, i, x, z) {
  if (a.id === 'queen') return !a.returned
  if (a.id === 'seam' && i === 1 && a.reflected) return false
  const inside = a.marks[i].some((p) => signed(p, x, z) >= 0)
  return a.invert[i] ? !inside : inside
}
// The echo follows the actual escape vector. Freeze it on the first impact:
// a straight sprint now feeds the return stroke, even at the arena rim.
function catchShadow(f, a, g) {
  const p = a.marks[0][0]
  const dx = f.x - p.x,
    dz = f.z - p.z
  const across = dx * p.c - dz * p.s
  const yaw = hypot(dx, dz) > 0.15 ? atan2(dx, dz) : p.yaw - PI / 2
  a.marks[1].push(footprint(0, f.x, f.z, yaw, g.hard ? 2.78 : 2.32, 28))
  // A clean sidestep arms the silver seam. Tanking or dodging in place does not.
  a.bank = abs(across) > p.w ? Math.sign(across) : 0
}
function crossMirror(f, a, g) {
  const p = a.marks[0][0]
  const across = (f.x - p.x) * p.c - (f.z - p.z) * p.s
  if (a.bank * across >= 0) return
  a.reflected = a.t
  const yaw = atan2(f.x - a.x, f.z - a.z)
  a.marks[1][0] = footprint(0, a.x, a.z, yaw, 1.4, 28)
  cue(g, 'mirror', 0.67, 1.42)
}
// The two central pyres follow Liora and her shadow. The other three
// cover the flanks at a fixed radius, leaving gaps along both exit routes.
const flanks = [PI / 2, -PI / 3, (-2 * PI) / 3]
function followShadow(a, f) {
  const x = f.x - a.x,
    z = f.z - a.z
  const distance = hypot(x, z)
  const yaw = distance > 0.001 ? atan2(x, z) : a.yaw
  const radius = max(3.88, min(10.1, distance))
  for (let j = 0; j < a.marks[0].length; j++) {
    const p = a.marks[0][j]
    const r = j === 0 ? radius : j === 1 ? -radius : 9.7
    p.yaw = j < 2 ? yaw : yaw + a.side * flanks[j - 2]
    p.s = sin(p.yaw)
    p.c = cos(p.yaw)
    p.x = a.x + r * p.s
    p.z = a.z + r * p.c
  }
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
    if (i === 0) {
      a.lastX = f.x
      a.lastZ = f.z
      for (let j = 0; j < segments; j++) parts.push(footprint(4, f.x, f.z, 0, 2.22, 0))
    } else {
      const aim = atan2(f.x - a.x, f.z - a.z)
      parts.push(footprint(0, f.x, f.z, aim + 0.58, 1.72, 28))
      parts.push(footprint(0, f.x, f.z, aim - 0.58, 1.72, 28))
      parts.push(footprint(4, a.lastX, a.lastZ, 0, 3.6, 0))
    }
  }
  if (id === 'dirge') {
    if (!i) {
      for (let j = 0; j < 2 + flanks.length; j++) place(0, 0, 3.52, 0, 0, 5)
      followShadow(a, f)
    } else {
      // Only the original pair leaves silver ash. Keep their exact lock.
      parts.push(a.marks[0][0], a.marks[0][1])
      a.invert[i] = true
    }
  }
  if (id === 'queen') {
    a.hunted = a.seals = 0
    a.strikes = hunts.map(() => ({ x: 0, z: 0, mirror: null }))
    for (let j = 0; j < 3; j++) {
      const theta = yaw + 0.47 + (2 * PI * j) / 3
      parts.push(footprint(1, x + 6.9 * sin(theta), z + 6.9 * cos(theta), theta, 2.46, 2.85))
    }
    a.glasses = parts.slice()
    a.invert[0] = true
  }
  if (id === 'hex') {
    const rot = yaw + (i === 1 ? PI / 2 : i === 2 ? PI / 4 : 0)
    parts.push(footprint(1, f.x, f.z, rot, i === 2 ? 3.05 : 2.85, i === 2 ? 3.65 : 3.45))
    const angles =
      i === 0
        ? [-1.05, 1.05]
        : i === 1
          ? [PI - 1.05, PI + 1.05]
          : [0.35, 0.35 + (2 * PI) / 3, 0.35 + (4 * PI) / 3]
    const dist = i === 2 ? 6.45 : 6.15
    for (const off of angles) {
      const h = yaw + off * a.side
      const sx = f.x + sin(h) * dist,
        sz = f.z + cos(h) * dist
      if (hypot(sx, sz) <= 13.4) parts.push(footprint(1, sx, sz, h, 2.2, 2.8))
    }
  }
  if (id === 'flockfall') for (const r of [-0.52, 0, 0.52]) place(13 * sin(r), 13 * cos(r), 0.96, 13, r)
  if (id === 'seam')
    parts.push(footprint(0, a.snap.x, a.snap.z, yaw + a.side * 0.85, a.hard ? 2.12 : 1.85, 28))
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
    if (a?.id === 'dirge') return a.t >= ashTime && !danger(a, 1, this.x, this.z)
    if (a?.id === 'seam') return !!a.reflected
    if (a?.id === 'queen')
      return !!a.returned || (a.hunted < hunts.length && trapAt(a.marks[0], this.x, this.z) >= 0)
    return a?.id === 'witness' && !danger(a, 0, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (a?.id === 'dirge') {
      if (a.t < shadowLock) return 'Your shadow follows'
      if (!a.fired) return 'Move out of red!'
      if (a.t < ashTime) return 'Wait for the silver lilies'
      return this.shelter ? 'Stay in the ashes' : 'Get inside a silver lily!'
    }
    if (a?.id === 'seam' && a.fired)
      return a.reflected
        ? 'Reflected · strike now'
        : a.bank
          ? 'Cross silver to reflect or dodge red'
          : 'Turn out of the cut'
    if (a?.id === 'trace')
      return a.t < imprintTime
        ? 'She records your path'
        : a.fired
          ? 'Evade the mirrored surge!'
          : 'Leave the trail!'
    if (a?.id === 'queen') {
      if (a.returned) return 'Hart freed · 2/2'
      if (a.hunted === hunts.length)
        return a.seals ? 'One chain left · half damage' : 'Both chains intact'
      if (this.shelter) return 'Hold until impact · ' + a.seals + '/2'
      return a.seals
        ? 'Switch mirrors · 1/2'
        : a.hunted
          ? 'Get in blue · halve damage'
          : 'Stand in blue · 0/2'
    }
    if (a?.id === 'witness') return this.shelter ? 'In shadow · hold here' : 'Hide behind a mirror'
    if (a?.id === 'maw' && a.fired) return 'Inside the teeth'
    if (a?.id === 'vesperal') return a.fired >= 2 ? 'Return to the centre' : 'Find the silver aisle'
  }
  resolve(g) {
    super.resolve(g)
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
    if (id === 'seam') a.hard = g.hard
    for (let j = 0; j < b.beats.length; j++)
      if (!j || (id !== 'hex' && id !== 'trace' && id !== 'seam')) lock(this, a, j)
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
    if (!this.hpGate && !this.cast?.ultimate && this.poise <= 0) {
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
      let id = row[this.index % row.length],
        extra = false
      const last = g.hard ? 'dirge' : 'witness'
      if (this.hpGate) id = this.phase === 1 ? 'vesperal' : g.hard && !this.encore ? 'queen' : last
      else if (g.hard && this.serial >= this.nextExtra) {
        id = 'trace'
        extra = true
      } else if (this.phase === 3 && this.index > 0 && this.index % 8 === 0) id = last
      else if (this.phase > 1 && g.distance < 3 && this.previous === 'hex') id = 'maw'
      else if (id === this.previous) id = 'seam'
      if (!extra) this.index++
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
    if (a.id === 'dirge' && prev < shadowLock) followShadow(a, this)
    if (a.id === 'trace' && prev < imprintTime) capture(a, this, prev)
    if (a.id === 'trace' && prev < 2.1 && a.t >= 2.1) lock(this, a, 1)
    if (a.id === 'queen' && a.hunted < hunts.length) hunt(a, this, g)
    if (a.id === 'hex' && prev < 0.9 && a.t >= 0.9) lock(this, a, 1)
    if (a.id === 'hex' && prev < 1.7 && a.t >= 1.7) lock(this, a, 2)
    if (a.id === 'seam' && a.fired === 1 && a.bank && !a.reflected && prev < a.beats[1])
      crossMirror(this, a, g)
    for (const [mark, name, rate] of a.wind) if (prev < mark && a.t >= mark) cue(g, name, 0.56, rate)
    while (a.fired < a.beats.length && a.t >= a.beats[a.fired]) {
      const i = a.fired++
      if (a.id === 'seam' && i === 0) catchShadow(this, a, g)
      if (a.reflected && i === 1) {
        this.poise = max(0, this.poise - 3400)
        this.hitAt = this.clock
        cue(g, 'shard', 0.68, 0.81)
      }
      g.emit('accent', { a, i })
      cue(g, a.hit, a.ultimate ? 0.86 : 0.72, [1, 1.13, 0.79][i], i % 2 ? 0.21 : -0.21)
      if (a.id === 'dirge') {
        cue(g, i ? 'inferno' : 'lilies', i ? 0.94 : 0.81)
        a.burnAt = a.beats[i] + 0.5
      } else if (a.ultimate && a.id !== 'queen') cue(g, 'shard', 0.56, 0.67 + i * 0.2)
      if (danger(a, i, this.x, this.z))
        this.wound(
          g,
          i && a.finalPower ? a.finalPower : a.power,
          a.id !== 'witness' && a.id !== 'queen' && a.id !== 'dirge',
        )
      if (!this.life) return
    }
    if (a.id === 'dirge' && a.fired) {
      const i = a.fired - 1,
        burnEnd = i ? dirgeEnd - 0.55 : ashTime,
        burnPower = i ? 620 : 460
      while (a.burnAt <= a.t && a.burnAt < burnEnd) {
        a.burnAt += 0.5
        if (danger(a, i, this.x, this.z)) {
          this.wound(g, burnPower, false)
          if (!this.life) return
        }
      }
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
