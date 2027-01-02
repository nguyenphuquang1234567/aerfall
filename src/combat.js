import { thunder } from './skyweaver/thunder.js'
import { zephyr, begin as beginGlass, flight as glassFlight, contactRange, callDown, guard as glassGuard } from './zephyr/moves.js'
import { castLine, haul, slipLine, tideKit, tideLink, tideCatch, tideReach } from './undertow/moves.js'
import { forgeCut, breakRush } from './lunarch/rush.js'
import { beginSpear, moveSpear, spearGuard, spearLink, spearMoves } from './skymeasure/moves.js'
import { moonState, lunarTick, lunarLink, lunarPress } from './lunarch/state.js'
import { lunarMoves } from './lunarch/moves.js'
import {
  beginHammer,
  clearSky,
  hammerContact,
  hammerLink,
  hammerPower,
  fulmenMoves,
  moveHammer,
  ring,
  stealThunder,
} from './fulmen/moves.js'
import {
  bowMoves,
  catchTide,
  beginBow,
  moveBow,
  contactBow,
  maintainLine,
  passHits,
  bowPower,
} from './vela/moves.js'
import { beginTwin, closesFold, contactTwin, moveTwin, twinMoves } from './kasane/moves.js'
import { staffMoves, alignStaff, staffPower } from './aporia/moves.js'
import { lanternMoves, recallSeconds } from './yozora.js'
import { cinderMoves, maxEmbers } from './cindermaw.js'
import { Venom, viridiaMoves, venomLife, venomBonus } from './viridia.js'
import { vesperMoves } from './vesper.js'
import { tideMoves } from './tideglass.js'
import { swordMoves } from './nightbloom.js'
import { Gait, runSpeed, bowStride, twinStride, corsairStride } from './gait.js'
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const lerp = (a, b, t) => a + (b - a) * t
export const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
export const moves = {
  a: {
    length: 0.48,
    hit: [0.19],
    power: 284,
    reach: 3.1,
    move: [0.08, 0.21, 1.6],
    cancel: 0.31,
    cues: [[0.08, 'cut', 0.66, 1.16]],
  },
  b: {
    length: 0.54,
    hit: [0.23],
    power: 372,
    reach: 3.3,
    move: [0.09, 0.24, 1.35],
    cancel: 0.35,
    cues: [[0.09, 'cut', 0.69, 0.9]],
  },
  c: {
    length: 0.79,
    hit: [0.39],
    power: 648,
    reach: 3.7,
    move: [0.18, 0.4, 1.6],
    cancel: 0.59,
    cues: [
      [0.025, 'arc', 0.32, 1.12],
      [0.25, 'air', 0.7, 1],
      [0.32, 'cut', 0.66, 0.76],
    ],
  },
  dash: {
    length: 0.46,
    hit: [],
    cool: 0.65,
    move: [0.025, 0.385, 3.25],
    cancel: 0.26,
    cues: [[0, 'air', 0.7, 1.12]],
  },
  q: {
    name: 'Slipstream',
    length: 0.95,
    hit: [0.31, 0.55],
    power: 871,
    reach: 4,
    move: [0.145, 0.32, 8.5],
    cancel: 0.76,
    cool: 3,
    cues: [
      [0, 'arc', 0.45, 1.28],
      [0.105, 'air', 0.7, 0.82],
      [0.22, 'cut', 0.8, 1.06],
      [0.43, 'cut', 0.78, 0.77],
    ],
  },
  e: {
    name: 'Frostbloom',
    length: 1.33,
    hit: [0.53, 0.78],
    power: 1230,
    reach: 13,
    cool: 5,
    cancel: 1.07,
    cues: [
      [0, 'chime', 0.32, 1.3],
      [0.27, 'arc', 0.36, 1.48],
      [0.45, 'burst', 0.88, 1.18],
      [0.74, 'burst', 0.48, 0.88],
    ],
  },
  f: {
    name: 'Sunshower',
    length: 1.86,
    hit: [0.615, 0.74, 0.865, 0.99, 1.115, 1.24, 1.48],
    power: 448,
    reach: 14,
    cool: 6,
    cancel: 1.68,
    cues: [
      [0, 'plume', 0.35, 1.45],
      [0.1, 'peal', 0.38, 1.7],
      [0.24, 'arc', 0.42, 1],
      [1.39, 'burst', 0.68, 0.8],
    ],
  },
  g: thunder,
  r: {
    name: 'Heavenfall',
    length: 3.85,
    hit: [2.31, 2.74],
    power: 4830,
    reach: 18,
    move: [0.69, 1.53, 11],
    cool: 12,
    cancel: 3.85,
    cues: [
      [0, 'peal', 0.5, 0.91],
      [0.02, 'charge', 0.64, 0.96],
      [0.68, 'plume', 0.33, 0.72],
      [1.02, 'chime', 0.35, 1.25],
      [1.85, 'arc', 0.55, 0.73],
      [2.21, 'burst', 0.86, 0.78],
      [2.31, 'fall', 1, 0.87],
      [2.64, 'burst', 0.55, 1.2],
      [2.78, 'peal', 0.49, 1.36],
    ],
  },
}
staffMoves.dash =
  lanternMoves.dash =
  cinderMoves.dash =
  viridiaMoves.dash =
  vesperMoves.dash =
  swordMoves.dash =
  tideMoves.dash =
    moves.dash
export const kits = [
  'skyweaver',
  'nightbloom',
  'tideglass',
  'vesper',
  'cindermaw',
  'aporia',
  'viridia',
  'vela',
  'undertow',
  'zephyr',
  'fulmen',
  'skymeasure',
  'lunarch',
  'kasane',
]
const moveSets = [
  moves,
  swordMoves,
  tideMoves,
  vesperMoves,
  cinderMoves,
  staffMoves,
  viridiaMoves,
  bowMoves,
  tideKit,
  zephyr,
  fulmenMoves,
  spearMoves,
  lunarMoves,
  twinMoves,
]
export const maxHP = 40000
export class Combat {
  constructor(emit, kit = 'skyweaver') {
    this.kit = kit
    this.emit = emit
    this.x = -1.64
    this.z = 4.1
    this.vx = this.vz = 0
    this.yaw = Math.atan2(-this.x, -this.z)
    this.hp = maxHP
    this.time = this.stop = this.chain = this.hits = this.total = this.lastHit = this.restore = 0
    clearSky(this)
    this.pin = null
    this.gait = new Gait()
    this.venom = new Venom()
    this.embers = 0
    this.foresight = false
    this.action = null
    this.next = null
    this.kits = kits.map(() => ({ q: 0, e: 0, f: 0, r: 0, dash: 0 }))
    this.kits[kits.indexOf('skyweaver')].g = 0
    this.pendingSwap = false
    this.lockWeapon = false
    this.moon = moonState()
  }
  get glass() {
    return this.kit === 'zephyr'
  }
  get corsair() {
    return this.kit === 'undertow'
  }
  get spear() {
    return this.kit === 'skymeasure'
  }
  get lunar() {
    return this.kit === 'lunarch'
  }
  stowMoon() {
    if (!this.lunar) return
    this.moon = moonState(this.moon.energy)
    this.loft = this.vx = this.vz = 0
    this.chainUntil = 0
  }
  get hammer() {
    return this.kit === 'fulmen'
  }
  get bow() {
    return this.kit === 'vela'
  }
  get twin() {
    return this.kit === 'kasane'
  }
  get staff() {
    return this.kit === 'aporia'
  }
  get timeWard() {
    const a = this.action
    return !!a?.aligned && a.id === 'e' && !a.captured && a.t < staffMoves.e.hit[1]
  }
  get evading() {
    const a = this.action
    if (a?.corsair && a.slipStart != null && a.t * 60 - a.slipStart < 14) return true
    return (a?.id === 'dash' && a.t < .37) || (a?.id === 'bloodstep' && a.t >= .03 && a.t < .235)
  }
  loseBlades() {
    if (this.lunar) breakRush(this)
  }
  catchWound(power) {
    if (this.glass) return glassGuard(this, power)
    if (this.corsair) return tideCatch(this, power)
    if (this.spear) return spearGuard(this, power)
    // The closing latch can turn away a single evadable strike.
    const a = this.action
    if (this.lunar && power > 0 && a?.id === 'pursuit' && a.t >= 0.348 && a.t < 0.472 && !a.parried) {
      a.parried = true
      forgeCut(this, a, true)
      this.moon.engaged = this.time
      this.moon.momentum = Math.min(100, this.moon.momentum + 14)
      this.emit('cue', ['ln_silver', 0.87, 1.48])
      return true
    }
    if (this.hammer && power > 0 && stealThunder(this)) return true
    if (!this.timeWard || power <= 0) return false
    this.action.captured = Math.min(2200, power)
    this.action.caughtAt = this.action.t
    this.emit('cue', ['ap_ratchet', 0.76, 1.91])
    this.emit('cue', ['ap_key', 0.57, 0.72])
    return true
  }
  get yozora() {
    return this.kit === 'yozora'
  }
  get cinder() {
    return this.kit === 'cindermaw'
  }
  get viridia() {
    return this.kit === 'viridia'
  }
  damage(power) {
    if (!this.immortal) this.hp = Math.max(0, this.hp - power)
    this.hits++
    this.total += power
    this.lastHit = this.time
    if (this.hp === 0) {
      this.restore = this.time + 1.6
      this.venom.clear()
    }
  }
  get sword() {
    return this.kit === 'nightbloom'
  }
  get vesper() {
    return this.kit === 'vesper'
  }
  get tide() {
    return this.kit === 'tideglass'
  }
  get nextKit() {
    return kits[(kits.indexOf(this.kit) + kits.length - 1) % kits.length]
  }
  get cd() {
    return this.kits[kits.indexOf(this.kit)]
  }
  get moves() {
    return moveSets[kits.indexOf(this.kit)]
  }
  switchKit() {
    if (this.lockWeapon) return
    if (this.action) {
      this.pendingSwap = !this.pendingSwap
      this.next = null
      return
    }
    this.stowMoon()
    clearSky(this)
    this.pin = null
    this.fold = null
    this.kit = this.nextKit
    this.chain = 0
    this.pendingSwap = false
    this.emit('swap', this.kit)
  }
  selectKit(kit) {
    if (!kits.includes(kit) || this.kit === kit) return false
    if (this.lockWeapon && this.field && this.field.state !== 'ready') return false
    if (this.action) return false
    this.stowMoon()
    clearSky(this)
    this.pin = null
    this.fold = null
    this.kit = kit
    this.chain = 0
    this.pendingSwap = false
    this.next = null
    this.emit('swap', this.kit)
    return true
  }
  get distance() {
    return Math.hypot(this.x, this.z)
  }
  // A hold plays the whole string. Deliberate inputs can trade remaining
  // skill hits for a different move. Basic-to-basic keeps its natural tempo.
  canLink(key) {
    if (this.corsair) return tideLink(this.action, key)
    if (this.spear) return spearLink(this.action, key)
    if (this.lunar) return lunarLink(this, key)
    const a = this.action
    if (!a || a.t >= (a.hammer ? a.move : this.moves[a.id]).cancel) return true
    if (a.id === 'g' && key === 'dash' && a.t >= thunder.hit[0]) return true
    if (a.glass && a.id === 'f' && a.t >= 81 / 60)
      return key === 'dash' || (key === 'q' && !!a.parried)
    if (a.hammer) return hammerLink(a, key)
    if (a.bow && key && a.id !== 'r') {
      if (a.id === 'e' && key === 'f' && a.t >= 0.14) return true
      if (a.id === 'f') return false
      return !!a.confirmed && key !== 'attack'
    }
    if (!a.twin || !key || a.id === 'r' || !a.confirmed) return false
    return key !== 'attack' || 'qef'.includes(a.id)
  }
  press(key) {
    if (key === 'swap') return this.switchKit()
    if (this.pendingSwap || (key === 'g' && this.kit !== 'skyweaver')) return
    if (this.lunar) return lunarPress(this, key)
    if (this.hammer && key === 'attack' && ring(this)) return
    if (this.bow && key === 'attack' && this.action?.id === 'r' && this.action.t < 3.2)
      return catchTide(this)
    if (this.staff && key === this.action?.id && this.moves[key]?.align) {
      alignStaff(this.action, this.moves[key])
      return
    }
    if (this.glass && key === 'e' && callDown(this)) return
    if (this.cd[key] > 0) return
    if (this.corsair && key === 'dash' && slipLine(this)) return
    if (!this.canLink(key)) {
      const a = this.action
      if (a.id !== 'r' || ((a.twin || a.bow || a.hammer || a.spear || a.glass || a.corsair) && a.t >= this.moves.r.length - 0.35))
        this.next = { key, expires: this.time + 0.36 }
      return
    }
    this.next = null
    let id = key === 'attack' ? ['a', 'b', 'c'][this.time < this.chainUntil ? this.chain : 0] : key
    let move = this.moves[id]
    if (!move) return
    this.field?.aim(this, id, this.hammer && this.post && key === 'attack' ? this.moves.q : move)
    if (move.cool) this.cd[id] = move.cool
    if (id === 'dash') for (const kit of this.kits) kit.dash = move.cool
    // A linked exit must inherit the back-facing hips of Cloud Vault.
    const prior = this.action
    if (prior?.spear && prior.id === 'q') this.yaw = prior.dir + Math.PI
    let dir = id === 'dash' ? (this.moveDir ?? this.yaw) : Math.atan2(-this.x, -this.z)
    if (key === 'attack') {
      this.chain = ('abc'.indexOf(id) + 1) % 3
      this.chainUntil = this.time + move.length + 0.42
    } else if ((this.glass || this.corsair || this.spear || this.twin || this.bow || this.hammer) && id !== 'r' && this.chainUntil > this.time) {
      this.chainUntil = this.time + (move.clock ? move.clock.elapsed(move.length) : move.length) + 0.42
    } else this.chain = 0
    if (this.viridia && id === 'r' && this.venom.stacks) this.venom.until = this.time + venomLife
    // A buffered exit from the bell skips the normal end-of-animation event.
    // Restore the ambient mix before the next attack begins.
    if (prior?.hammer && prior.id === 'r') this.emit('end', prior)
    this.action = {
      id,
      glass: this.glass,
      corsair: this.corsair,
      spear: this.spear,
      hammer: this.hammer,
      bow: this.bow,
      twin: this.twin,
      staff: this.staff,
      viridia: this.viridia,
      cinder: this.cinder,
      yozora: this.yozora,
      embers: this.cinder ? this.embers : 0,
      sword: this.sword,
      tide: this.tide,
      vesper: this.vesper,
      t: 0,
      dir,
      from: this.yaw,
      x: this.x,
      z: this.z,
      travel:
        this.viridia && id === 'r'
          ? this.distance - 3.74
          : move.retreat
            ? Math.min(0, this.distance - move.retreat)
            : id === 'dash'
              ? move.move[2]
              : Math.min(
                  move.move?.[2] || 0,
                  Math.max(0, this.distance - (id === 'r' ? 2.68 : this.cinder ? 1.3 : 1.46)),
                ),
    }
    if (this.glass) beginGlass(this, this.action, prior)
    if (this.corsair) castLine(this, this.action)
    if (this.spear) beginSpear(this, this.action)
    if (this.hammer) beginHammer(this, this.action, prior)
    if (this.bow) beginBow(this, this.action, prior)
    if (this.twin) beginTwin(this, this.action)
    // The star returning from a successful ultimate stores one release.
    // Consume it only after the chosen spell clears cooldown and input gates.
    if (this.foresight && this.staff && move.align) {
      this.foresight = false
      this.action.foreseen = this.action.aligned = true
      this.action.t = move.release
      this.emit('cue', ['ap_key', 0.56, 1.31])
    }
    this.emit('start', this.action)
  }
  tick(dt, dx, dz, auto) {
    let lost = Math.min(this.stop, dt)
    this.stop -= lost
    dt -= lost
    if (!dt) return 0
    this.time += dt
    for (const kit of this.kits) for (const k in kit) kit[k] = Math.max(0, kit[k] - dt)
    if (this.restore && this.time >= this.restore) {
      this.hp = maxHP
      this.restore = 0
      this.emit('reset')
    }
    if (this.time - this.lastHit > 3) this.hits = 0
    const moving = Math.hypot(dx, dz) > 0.01
    this.moveDir = moving ? Math.atan2(dx, dz) : null
    if (this.next && this.time > this.next.expires) this.next = null
    if (this.bow) maintainLine(this)
    if (
      this.hammer &&
      !this.action &&
      this.post &&
      this.field?.enemies &&
      Math.hypot(this.post.x - this.field.x, this.post.z - this.field.z) > 21
    )
      this.press('q')
    if (this.fold && this.time > this.fold.until) this.fold = null
    if (this.canLink(this.next?.key)) {
      if (this.next) this.press(this.next.key)
      else if (auto) this.press('attack')
    }
    if (this.lunar) {
      lunarTick(this, dt, dx, dz)
      if (this.venom.stacks) this.venom.advance(this.time, this)
      return dt
    }
    const a = this.action
    const resolveFirst = this.field?.enemies && (a?.glass || a?.corsair || a?.spear || a?.twin || a?.bow || a?.hammer) && a.id !== 'dash'
    const startX = this.x,
      startZ = this.z
    if (a) {
      const m = a.hammer ? a.move : this.moves[a.id],
        before = a.t
      // Pose, travel, cues and contacts all use the same authored time.
      // Convert across speed changes without accelerating cooldowns or hitstop.
      if (m.clock) a.t = m.clock.sample(m.clock.elapsed(before) + dt)
      else a.t += dt + (a.glass && a.called ? Math.min(1.5*dt, Math.max(0, 80/60-before-dt)) : 0)
      if (m.align && before < m.align[0] && a.t >= m.align[0]) this.emit('cue', ['ap_key', 0.46, 1.12])
      this.vx = this.vz = 0
      if (a.hammer) moveHammer(this, a, m, before, dt)
      if (a.glass && a.id !== 'dash') glassFlight(this, a)
      else if (a.corsair && a.id !== 'dash') haul(this, a)
      else if (a.spear && a.id !== 'dash') moveSpear(this, a)
      else if (a.bow && a.id !== 'dash') moveBow(this, a, m, before, dt)
      else if (a.twin && a.id !== 'dash') moveTwin(this, a, m, before, dt)
      else if (!a.hammer || a.id === 'dash')
        this.yaw = turn(a.from, a.dir, smooth(0, a.id === 'dash' ? 0.055 : 0.125, a.t))
      if (m.move) {
        const [start, end] = m.move
        const dist = a.travel * (smooth(start, end, a.t) - smooth(start, end, before))
        this.x += Math.sin(a.dir) * dist
        this.z += Math.cos(a.dir) * dist
      }
      if (resolveFirst) this.field.resolve(this)
      for (const [mark, ...cue] of m.cues)
        if ((before < mark || before === 0) && a.t >= mark) this.emit('cue', cue)
      m.hit.forEach((mark, i) => {
        if (before >= mark || a.t < mark) return
        const late = m.clock ? m.clock.elapsed(a.t) - m.clock.elapsed(mark) : a.t - mark
        const at = this.time - late
        this.venom.advance(at, this)
        // After resolving an Expedition step, canHit measures to the enemy's
        // surface. Vael's collision radius alone exceeds the basic cut range.
        if (
          this.restore ||
          (a.hammer && a.blocked) ||
          (a.bow && !passHits(this, a)) ||
          (a.glass && this.distance > contactRange(a, i) + (resolveFirst ? (this.field.target?.boss ? 1.5 : .52) : 0)) ||
          (a.corsair && this.distance > tideReach(a, i) + (resolveFirst ? (this.field.target?.boss ? 1.5 : .52) : 0)) ||
          (!resolveFirst && this.distance > m.reach) ||
          (this.field && !this.field.canHit(this, m))
        ) {
          this.emit('miss', a)
          return
        }
        const big =
            a.id === 'r' &&
            (!(
              a.glass ||
              a.corsair ||
              a.spear ||
              a.hammer ||
              a.bow ||
              a.twin ||
              a.staff ||
              a.sword ||
              a.tide ||
              a.vesper ||
              a.viridia ||
              a.yozora ||
              a.cinder
            ) ||
              i === m.hit.length - 1),
          rapid =
            a.glass || a.corsair || a.spear || a.bow || a.twin || a.hammer
              ? i < m.hit.length - 1
              : a.staff || a.vesper || a.viridia || a.yozora || a.cinder
                ? i < (m.rapidUntil ?? 0)
                : a.tide
                  ? a.id === 'f' && i < 7
                  : a.sword
                    ? (a.id === 'e' && i < 6) || (a.id === 'f' && i < 3)
                    : a.id === 'f' && i < 6
        const spent = a.viridia ? this.venom.apply(a, i, at) : 0
        const closed = a.twin && closesFold(this, a)
        const power =
          (closed ? 640 : 0) +
          spent * venomBonus +
          (i === 1 ? (a.captured ?? 0) : 0) +
          Math.round(
            m.power *
              (a.glass && a.parried && i === m.hit.length - 1 ? 2 : 1) *
              (a.spear && a.parried && a.id === 'f' ? 1.5 : 1) *
              (a.hammer ? hammerPower(a, i) : 1) *
              (a.bow ? bowPower(this, a) : 1) *
              (a.aligned
                ? staffPower(
                    a,
                    i,
                    this.field?.target?.hp ?? this.hp,
                    this.field?.target?.max ?? this.maxLife ?? maxHP,
                  )
                : 1) *
              (a.cinder && a.id === 'f' ? 1 + 0.27 * a.embers : 1) *
              (m.mult?.[i] ?? (i === 6 ? 2.25 : big && i === 0 ? 1.6 : 1)) *
              (1 + 0.015 * Math.min(12, this.hits)),
          )
        if (spent) a.spent = spent
        const dealt = this.damage(power, a, i) ?? power
        if ((a.glass || a.corsair) && dealt > 0) {
          a.confirmed |= 1 << i
          if (m.clock) a.contactAt = a.t
        }
        if (a.hammer && dealt > 0) hammerContact(this, a, i)
        if (a.bow && dealt > 0) contactBow(this, a, i)
        if (a.twin && dealt > 0) contactTwin(this, a, i, closed)
        if (a.staff && dealt > 0) a.confirmed = (a.confirmed || 0) | (1 << i)
        if (a.yozora && dealt > 0) {
          a.confirmed = (a.confirmed || 0) | (1 << i)
          if (a.id === 'f' && i === 1) {
            this.cd.q = Math.max(0, this.cd.q - recallSeconds)
            this.cd.e = Math.max(0, this.cd.e - recallSeconds)
          }
        }
        if (a.cinder && dealt > 0) {
          a.confirmed = (a.confirmed || 0) | (1 << i)
          if (a.id === 'f') this.embers = 0
          else if (a.id !== 'r' && this.embers < maxEmbers) {
            this.embers++
            if (this.embers === maxEmbers) a.ignition = i
          }
        }
        // The falling Cetus and the surf cross contact on the same clock.
        this.stop = a.hammer
          ? big
            ? 0.078
            : rapid
              ? 0.014
              : a.id === 'c' || a.id === 'e'
                ? 0.055
                : 0.027
          : a.bow
            ? big
              ? 0
              : a.id === 'f'
                ? 0.056
                : rapid
                  ? 0.016
                  : 0.028
            : a.twin
              ? big
                ? 0.091
                : closed
                  ? 0.051
                  : rapid
                    ? 0.009
                    : a.id === 'f'
                      ? 0.059
                      : 0.021
              : rapid
                ? 0.013
                : big
                  ? 0.092
                  : a.id === 'a' || a.id === 'b'
                    ? 0.043
                    : 0.063
        if (a.id === 'g') this.stop = dealt > 0 ? (i === 3 ? 0.032 : 0.008) : 0
        if (a.glass) this.stop = dealt > 0 ? (m.stop?.[i] ?? (rapid ? .009 : .038)) : 0
        if (a.corsair) this.stop = m.kinds[i] === 'anchor' ? .065 : big ? .051 : rapid ? .008 : .032
        if (a.spear) this.stop = big ? 0.078 : rapid ? 0.018 : a.id === 'f' ? 0.061 : 0.031
        this.emit('hit', { a, i, power: dealt, rapid, big, spent })
      })
      if (a.t >= m.length) {
        if (a.spear && a.id === 'q') this.yaw = a.dir + Math.PI
        if (a.staff && a.id === 'r' && a.confirmed & (1 << (m.hit.length - 1))) this.foresight = true
        this.action = null
        this.emit('end', a)
        if (this.pendingSwap) this.switchKit()
      }
    } else {
      const d = 1 - Math.exp(-dt * (moving ? 14 : 20))
      this.vx = lerp(this.vx, dx * (this.field?.speed ?? runSpeed), d)
      this.vz = lerp(this.vz, dz * (this.field?.speed ?? runSpeed), d)
      if (moving) this.yaw = turn(this.yaw, this.moveDir, 1 - Math.exp(-dt * 18))
      this.x += this.vx * dt
      this.z += this.vz * dt
    }
    if (this.venom.stacks) this.venom.advance(this.time, this)
    if (this.field) {
      if (!resolveFirst) this.field.resolve(this)
    } else {
      let r = this.distance,
        s = clamp(r, a?.vault ? 0 : 1.29, 10.9) / Math.max(0.00001, r)
      this.x *= s
      this.z *= s
    }
    const travel = a ? 0 : Math.hypot(this.x - startX, this.z - startZ)
    const stride = this.bow ? bowStride : this.twin ? twinStride : this.corsair || this.glass ? corsairStride : undefined
    this.gait.advance(travel, dt, moving, this.emit, stride)
    return dt
  }
}
