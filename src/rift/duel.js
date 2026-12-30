import { lastBow, bowCues, downbows, inScore, writeBow, bowHint, pickup, entries } from './lastBow.js'
import { clearSky } from '../fulmen/moves.js'
import { hardMoves, conductExtra, selectExtra, playExtra } from './hard/score.js'
import { Combat, smooth, turn } from '../combat.js'
export const vitality = 18640,
  maxLife = 110000,
  rim = 13.5,
  introTime = 8.4
const { cos, sin, abs, hypot, atan2, PI, min, max } = Math
export const score = {
  reprise: {
    name: 'Silk Reprise',
    cue: 'Step behind her fan',
    beats: [0.91, 1.58],
    length: 2.49,
    power: 1680,
  },
  strings: {
    name: 'Crossed Strings',
    cue: 'Slip between the strings',
    beats: [1.21, 2.12],
    length: 3.12,
    power: 2180,
  },
  keys: {
    name: 'Falling Keys',
    cue: 'Keep moving',
    beats: [1.17, 1.81, 2.45],
    length: 3.37,
    power: 1690,
  },
  surge: { name: 'Riptide', cue: 'Dash through the crest', beats: [1.22], length: 3.78, power: 2510 },
  cathedral: {
    name: 'Cathedral of Echoes',
    cue: 'Change aisles on each toll',
    beats: [2.6, 3.97, 5.32],
    length: 6.97,
    power: 3560,
    ultimate: true,
  },
  lastBow,
}
const sets = [
  ['strings', 'reprise', 'keys', 'surge', 'reprise'],
  ['keys', 'reprise', 'strings', 'surge', 'strings', 'reprise'],
  ['surge', 'keys', 'strings', 'reprise', 'keys', 'reprise'],
]
const sounds = {
  reprise: [
    [0, 'unfold', 0.55],
    [0.69, 'reprise', 0.71, 1, -0.44],
    [1.34, 'reprise', 0.78, 0.86, 0.44],
  ],
  strings: [
    [0, 'string', 0.55],
    [0.78, 'rushline', 0.58, 1, -0.6],
    [1.39, 'string', 0.61, 1.34],
    [1.78, 'rushline', 0.7, 1.15, 0.6],
  ],
  keys: [
    [0, 'unfold', 0.45],
    [0.22, 'rainkey', 0.55, 1],
    [0.86, 'rainkey', 0.58, 1.19],
    [1.5, 'rainkey', 0.62, 1.5],
  ],
  surge: [
    [0, 'undertone', 0.67],
    [0.65, 'unfold', 0.44, 0.74],
    [1.14, 'undertowBell', 0.63],
  ],
  cathedral: [
    [0, 'organ', 0.6],
    [0.12, 'unfold', 0.53],
    [1.19, 'string', 0.46, 0.72],
    [2.24, 'rushline', 0.57],
    [3.66, 'rushline', 0.6, 1.26],
    [4.86, 'rushline', 0.68, 0.86],
  ],
  lastBow: bowCues,
}
const hits = {
  reprise: 'battuta',
  strings: 'shiver',
  keys: 'column',
  surge: 'battuta',
  cathedral: 'cathedral',
}
export function waveRadius(a) {
  return 1 + (a.t - a.beats[0]) * 11
}
export function targetOf(a, i) {
  if (a.id === 'keys') return a.spots[i]
  return a
}
export function danger(a, i, x, z) {
  const p = targetOf(a, i)
  if (!p) return false
  const dx = x - p.x,
    dz = z - p.z,
    c = cos(a.yaw),
    s = sin(a.yaw),
    u = c * dx - s * dz,
    v = s * dx + c * dz
  switch (a.id) {
    case 'reprise':
      return hypot(u, v) < 4.85 && abs(atan2(u, v) - (i ? -0.44 : 0.44)) < 1.41
    case 'strings':
      return abs(i ? v : u) < 1.16 || abs(abs(i ? v : u) - 4.6) < 1.16
    case 'keys':
      return hypot(dx, dz) < 2.27
    case 'surge':
      return abs(hypot(dx, dz) - waveRadius(a)) < 0.78
    case 'cathedral':
      return abs(u - 5 * Math.round((u - (i === 1 ? 2.5 : 0)) / 5) - (i === 1 ? 2.5 : 0)) < 1.49
    case 'lastBow':
      return inScore(a, i, x, z)
  }
}
const cue = (g, ...data) => g.emit('cue', data)
const boundary = (p, r) => {
  const k = min(1, r / (hypot(p.x, p.z) || 1))
  p.x *= k
  p.z *= k
}
export class BossRift extends Combat {
  constructor(emit, kit, field = new Theatre()) {
    super(emit, kit)
    this.setHard(false)
    this.x = 0
    this.z = 9
    this.yaw = PI
    this.field = field
  }
  setHard(hard) {
    if (this.field?.state && this.field.state !== 'ready') return
    this.hard = !!hard
    this.maxLife = hard ? 165000 : maxLife
    this.hp = this.maxLife
  }
  get gateHP() {
    const f = this.field
    return Math.round(
      this.maxLife * (f.phase === 1 ? 0.68 : f.phase === 2 ? (this.hard && !f.encore ? 0.51 : 0.34) : 0),
    )
  }
  press(key) {
    const f = this.field
    if (f.state !== 'duel' || f.cueing) return
    if (
      key === 'dash' &&
      !this.hammer &&
      !this.lunar &&
      !this.corsair &&
      !this.glass &&
      !this.spear &&
      this.action &&
      this.action.id !== 'r' &&
      this.action.id !== 'dash' &&
      !this.cd.dash &&
      this.action.t > 0.16
    ) {
      this.emit('end', this.action)
      this.action = this.next = null
    }
    if (f.curtainCall && key !== 'r') f.cast.skipBow = true
    // Respect the encounter's phase lock on new casts. An already earned
    // finisher still goes through normal hit testing while the boss attacks.
    if (key === 'r' && !this.moon.rush && (f.cast?.ultimate || f.flightPlan || f.hpGate)) {
      if (this.next?.key === 'r') this.next = null
      return
    }
    super.press(key)
  }
  damage(power, a) {
    const f = this.field
    if (f.state !== 'duel') return 0
    const cap = this.gateHP
    const bonus = f.open > 0 ? 1.48 : 1
    const dealt = min(max(0, this.hp - cap), Math.round(power * bonus))
    if (!dealt) return 0
    this.hp -= dealt
    this.hits++
    this.total += dealt
    this.lastHit = this.time
    f.hitAt = f.clock
    if (
      f.open <= 0 &&
      !f.cast?.ultimate &&
      !f.flightPlan &&
      a?.id !== 'r'
    ) {
      f.poise = max(0, f.poise - dealt * (f.recovering ? 1.85 : 1))
    }
    if (this.hp === 0) this.venom.clear()
    return dealt
  }
  tick(dt, dx = 0, dz = 0, auto = false) {
    const f = this.field
    if (!dt) return 0
    if (f.state !== 'duel') {
      this.time += dt
      f.clock += dt
      if (f.state === 'intro') {
        for (const c of f.introScore) if (f.intro < c[0] && f.intro + dt >= c[0]) cue(this, ...c.slice(1))
        f.intro += dt
        if (f.intro >= introTime) f.begin(this)
      } else if (f.result) {
        f.result += dt
        if (f.lastStroke) {
          f.lastStroke.t = f.lastStroke.release + f.result
          if (f.result > 1.1) f.lastStroke = null
        }
        if (!f.life) f.down = min(1.91, f.result)
      }
      return dt
    }
    // Hold the player's action through the boss cutaway. Resume before
    // the next warning so no movement or attack plays out off camera.
    if (f.cueing) {
      f.fightTime += dt
      f.step(this, dt)
      return dt
    }
    // The closing portrait is optional and never holds the recovery window.
    const closing =
      (f.veil && f.cast?.id === 'vesperal' && f.cast.t + dt >= f.cast.beats.at(-1)) ||
      (f.veil && f.cast?.id === 'orrery' && f.cast.t >= 15.96) ||
      (f.cast?.id === 'lastBow' && f.cast.t >= 7.76) || (f.cast?.id === 'alibi' && f.cast.t >= 11.93)
    if (closing && (dx || dz || auto || this.action)) f.cast.skipBow = true
    const sim = super.tick(dt, dx, dz, auto)
    if (!sim) return 0
    f.fightTime += sim
    if (this.action?.id === 'r') {
      // Let the player see the remaining tell on the way out of the reverse shot.
      f.reentry =
        f.cast?.beats.some((b) => b > f.cast.t && b - f.cast.t < 0.4) ||
        f.cast?.id === 'surge' ||
        f.cast?.id === 'flock'
          ? 0.34
          : 0
    } else if (this.hp <= 0) f.end(this, true)
    else if (f.reentry > 0) f.reentry = max(0, f.reentry - sim)
    else f.step(this, sim)
    return sim
  }
}
export class Theatre {
  introScore = [
    [1.57, 'cathedral', 0.44, 1.33],
    [3.23, 'unfold', 0.83],
    [4.82, 'organ', 0.49],
    [5.44, 'reprise', 0.49, 0.92],
  ]
  sounds = { enter: 'curtain', win: 'finale', lost: 'battuta', perfect: 'rainkey' }
  rift = true
  boss = { aggro: false }
  elevation = 0
  lift = 0
  oy = 0
  ox = 0
  oz = -3
  clock = 0
  intro = 0
  life = vitality
  state = 'ready'
  down = 0
  result = 0
  locked = null
  phase = 1
  index = 0
  idle = 1.25
  poise = 10300
  open = 0
  lastWound = -10
  hurtDir = 0
  hitAt = -10
  dodge = -10
  yaw = 0
  reentry = 0
  cast = null
  flightPlan = null
  nextExtra = 1
  encore = false
  ultCycle = 0
  serial = 0
  x = 0
  z = 6
  fightTime = 0
  get cueing() {
    return this.cast?.id === 'lastBow' && this.cast.t < pickup
  }
  get curtainCall() {
    const a = this.cast
    return a?.id === 'lastBow' && !a.skipBow && a.t >= 7.86 && a.t < 9.19
  }
  get recovering() {
    return this.cast && this.cast.t > this.cast.beats.at(-1) + 0.24
  }
  get shelter() {
    const a = this.cast
    if (a?.id !== 'lastBow' || !a.spots.length) return false
    if (a.t >= a.beats[1] && a.t < entries[2]) return false
    const i = a.t < a.beats[0] ? 0 : a.t < a.beats[1] ? 1 : 2
    return a.spots.length >= Math.min(2, i + 1) && !inScore(a, i, this.x, this.z)
  }
  get hint() {
    if (this.cast?.id === 'lastBow') return bowHint(this.cast, this.shelter)
  }
  repeatUlt(g, ult1, ult2, encoreUlt) {
    if (this.phase < 2 || this.index <= 0 || this.index % 8 !== 0) return null
    const pool = []
    if (this.phase >= 3) pool.push(ult2)
    if (g.hard && this.encore && encoreUlt) pool.push(encoreUlt)
    pool.push(ult1)
    return pool[this.ultCycle++ % pool.length]
  }
  lock() {
    this.locked = this.locked ? null : this.boss
  }
  aim() {}
  canHit() {
    return this.state === 'duel' && !this.flightPlan && (this.phase === 3 || this.hpGate !== true)
  }
  enter(g) {
    if (this.state !== 'ready') return
    this.state = 'intro'
    cue(g, this.sounds.enter, 0.64)
  }
  begin(g) {
    // The practice link enters the ordinary phase gate, including the
    // conductor's trip to centre stage and the normal, playable recovery.
    if (this.startWithBow) {
      this.phase = 2
      this.encore = g.hard
      g.hp = g.gateHP
      this.hpGate = true
      this.idle = 0
    }
    this.intro = introTime
    this.state = 'duel'
    this.boss.aggro = true
    this.locked = null
    this.resolve(g)
    g.emit('begin')
  }
  end(g, win) {
    // The fatal stroke still has to land visually. Never keep a damaging
    // cast or schedule later notes once the duel has ended.
    if (!win && this.cast?.id === 'lastBow') this.lastStroke = { ...this.cast, release: this.cast.t }
    this.result = 0.001
    this.state = win ? 'won' : 'lost'
    this.open = 0
    this.locked = this.cast = this.flightPlan = g.next = g.action = null
    this.boss.aggro = false
    g.stowMoon()
    clearSky(g)
    g.pin = null
    g.vx = g.vz = 0
    g.gait.advance(0, 0.36, false, g.emit)
    if (!win) this.down = 0.001
    g.venom.clear()
    cue(g, win ? this.sounds.win : this.sounds.lost, 0.75, win ? 1 : 0.61)
    g.emit('finish', win)
  }
  resolve(g) {
    const d = g.distance
    if (d < 1.26 && !this.airborne && !g.action?.vault && g.action?.id !== 'dash') {
      const a = d < 0.001 ? this.yaw : atan2(g.x, g.z)
      g.x = sin(a) * 1.26
      g.z = cos(a) * 1.26
    }
    this.x = g.x + this.ox
    this.z = g.z + this.oz
    boundary(this, rim)
    g.x = this.x - this.ox
    g.z = this.z - this.oz
  }
  // Rebase the stage under a travelling dancer. Liora keeps her world position.
  move(g, x, z) {
    const dx = this.ox - x,
      dz = this.oz - z
    this.ox = x
    this.oz = z
    g.x += dx
    g.z += dz
    if (g.action) {
      g.action.x += dx
      g.action.z += dz
    }
    this.rebase?.(dx, dz)
  }
  faceInFlight(g, u) {
    const p = this.flightPlan
    // Keep the target angle continuous as Liora passes behind the boss.
    // Choosing the shortest arc independently each frame can flip a jump.
    p.heading = turn(p.heading ?? p.start, atan2(g.x, g.z), 1)
    this.yaw = p.start + (p.heading - p.start) * u
  }
  approach(g, id) {
    let dst = { x: 0, z: 0 }
    const yaw = atan2(g.x, g.z)
    if (!(score[id] ?? hardMoves[id]).ultimate) {
      const retreat = id === 'reprise' ? 2.85 : id === 'surge' ? 5.7 : 7.5
      const dir = yaw + (id === 'reprise' ? 0 : (this.serial % 2 ? 1 : -1) * 0.85)
      dst = { x: this.x - sin(dir) * retreat, z: this.z - cos(dir) * retreat }
      boundary(dst, rim - 1.65)
    }
    if (!(score[id] ?? hardMoves[id]).ultimate && hypot(dst.x - this.ox, dst.z - this.oz) < 1.7)
      return this.conduct(g, id)
    this.flightPlan = {
      t: 0,
      id,
      x: this.ox,
      z: this.oz,
      dx: dst.x - this.ox,
      dz: dst.z - this.oz,
      start: this.yaw,
    }
    cue(g, 'reprise', 0.44, 1.3)
  }
  conduct(g, id) {
    if (Object.hasOwn(hardMoves, id)) return conductExtra(this, g, id)
    const yaw = atan2(g.x, g.z)
    const a = (this.cast = {
      ...score[id],
      id,
      t: 0,
      yaw,
      x: this.ox,
      z: this.oz,
      spots: [],
      fired: 0,
      serial: ++this.serial,
    })
    if (id === 'strings') {
      a.x = this.x
      a.z = this.z
    }
    if (id === 'lastBow') g.emit('hush', true)
    if (a.ultimate) {
      const next = id === 'cathedral' ? 2 : 3
      if (next > this.phase) {
        this.phase = next
        this.ultCycle = 0
      }
      this.index = 0
      this.hpGate = false
      this.poise = 10300
    }
    if (id === 'keys') a.spots.push({ x: this.x, z: this.z })
    cue(g, ...sounds[id][0].slice(1))
  }
  wound(g, n, canEvade = true) {
    if (canEvade && g.catchWound(g.hard ? Math.round(n * 1.3) : n)) return
    if (canEvade && g.evading) {
      this.dodge = this.clock
      this.life = min(vitality, this.life + 560)
      if (!this.cast?.ultimate) this.poise = max(0, this.poise - 2750)
      cue(g, this.sounds.perfect, 0.69, 1.42)
      return
    }
    if (g.hard) n = Math.round(n * 1.3)
    g.loseBlades()
    this.hurtDir = atan2(g.x, g.z)
    this.life = max(0, this.life - n)
    this.lastWound = this.clock
    this.visualWound = g.time
    g.emit('wound', n)
    if (!this.life) this.end(g, false)
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    if (this.flightPlan) {
      const p = this.flightPlan
      p.t += dt
      const u = smooth(0.16, 0.78, p.t)
      this.move(g, p.x + p.dx * u, p.z + p.dz * u)
      this.faceInFlight(g, u)
      if (p.t >= 0.98) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    if (!this.cast || this.cast.t < 0.29)
      this.yaw = turn(this.yaw, this.cast?.yaw ?? atan2(g.x, g.z), 1 - Math.exp(-dt * 9))
    if (this.hpGate && this.open > 0) this.open = 0
    if (this.open > 0) {
      this.open = max(0, this.open - dt)
      if (!this.open) this.poise = 10300
      return
    }
    if (!this.hpGate && !this.cast?.ultimate && this.poise <= 0) {
      this.cast = null
      this.open = 2.75
      this.idle = 0.17
      cue(g, 'shiver', 0.77, 0.82)
      g.emit('broken')
      return
    }
    if (this.cast?.extra) return playExtra(this, g, dt)
    if (!this.cast) {
      this.idle -= dt
      if (this.idle > 0 || selectExtra(this, g)) return
      const set = sets[this.phase - 1]
      const repeat = this.hpGate ? null : this.repeatUlt(g, 'cathedral', 'lastBow', 'requiem')
      let id = this.hpGate
        ? this.phase === 1
          ? 'cathedral'
          : 'lastBow'
        : repeat || set[this.index % set.length]
      const ult = (score[id] ?? hardMoves[id]).ultimate
      // Punish hiding at the rim, or interrupt repeated melee pressure.
      if (!ult && this.phase >= 2) {
        if (g.distance > 11 && id === 'surge') id = 'reprise'
        else if (g.distance < 2.8 && id === 'strings' && this.previous !== 'surge') id = 'surge'
      }
      this.previous = id
      this.index++
      if (
        (ult && hypot(this.ox, this.oz) > 0.1) ||
        (id === 'reprise' && g.distance > 3.51) ||
        (id === 'surge' && g.distance < 3.66) ||
        (!ult && this.index % 4 === 3)
      )
        this.approach(g, id)
      else this.conduct(g, id)
      return
    }
    const a = this.cast,
      before = a.t
    a.t += dt
    if (a.id === 'lastBow') writeBow(a, this.x, this.z)
    if (a.id === 'keys' && a.spots.length < 3 && a.t >= a.beats[a.spots.length] - 0.98)
      a.spots.push({ x: this.x, z: this.z })
    for (const c of sounds[a.id]) if (before < c[0] && a.t >= c[0]) cue(g, ...c.slice(1))
    const wave = a.id === 'surge'
    for (let i = 0; i < a.beats.length; i++) {
      const mark = a.beats[i]
      if (before < mark && a.t >= mark) {
        g.emit('accent', { a, i })
        if (a.id === 'lastBow') {
          cue(g, ...downbows[i])
          if (inScore(a, i, this.x, this.z)) this.wound(g, a.damage[i], i < 2)
          if (!this.life) return
        } else {
          cue(
            g,
            hits[a.id],
            a.ultimate ? 0.82 : 0.61,
            a.id === 'cathedral' ? [1, 1.19, 0.83][i] : 1 + 0.1 * i,
          )
          if (a.ultimate) cue(g, 'fracture', 0.73, 0.93 + i * 0.06)
          if (!wave && danger(a, i, this.x, this.z)) this.wound(g, a.power)
        }
      }
    }
    if (wave && !a.fired && a.t >= a.beats[0] && danger(a, 0, this.x, this.z)) {
      a.fired = 1
      this.wound(g, a.power)
    }
    if (this.life && a.t >= a.length) {
      this.cast = null
      if (a.id === 'lastBow') g.emit('hush', false)
      const chain = this.phase > 1 && ((a.id === 'keys' && g.distance <= 5.2) || a.id === 'surge')
      this.idle = a.ultimate
        ? 0.84
        : this.hpGate
          ? 0.08
          : chain
            ? 0.065
            : this.phase === 1
              ? 0.69
              : this.phase === 2
                ? 0.39
                : 0.23
    }
  }
}
