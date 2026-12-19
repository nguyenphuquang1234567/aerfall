import * as home from './home.js'
import * as sweet from './sweet.js'
import { campaign, marchMusic, kingdomSounds, decrees, advance, decree, condemned } from './kingdom.js'
import {
  slashes,
  sounds as flightCues,
  phantomClips,
  cueSide,
  lockCut,
  inCut,
  phantomStep,
} from './phantom.js'
import { blows, riseAt, muster, lock, inReach, cross } from './retainers.js'
import { vows, cues, verses, inscribe, bound, listen, dancerPose } from './bond.js'
import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, clamp, turn } from '../combat.js'
const { cos, sin, hypot, atan2, min, max, PI } = Math
// Contact time, command, advance notice, damage, transient, camera impulse.
// Animation, audio, collision and the ground inlay all read this one score.
function score(name, length, orders, music, ultimate = false) {
  return {
    name,
    length,
    orders,
    music,
    ultimate,
    beats: orders.map((o) => o[0]),
    forces: orders.map((o) => o[5]),
  }
}
export const moves = {
  retainers: score('Three Before Me', 5.48, blows, [
    [0.09, 'draw', 0.44],
    [0.46, 'plant', 0.85],
    [0.48, 'tomb', 0.4],
    ...riseAt.map((t, i) => [t, 'unfold', 0.53, 1.21 - 0.18 * i, [-0.48, 0.48, 0.11][i]]),
    [1.51, 'rush', 0.57, 1.22, -0.46],
    [1.97, 'dust', 0.34, 1.26],
    [2.24, 'heave', 0.66, 1, 0.42],
    [2.7, 'dust', 0.38, 0.87],
    [2.84, 'vaultaxe', 0.51],
    [3.48, 'dust', 0.36],
    [3.56, 'reel', 0.61],
    [4.005, 'draw', 0.59, 1.34],
    [4.16, 'rush', 0.75, 0.81, 0.58],
    [4.62, 'dust', 0.51, 0.77],
  ]),
  sisters: score('Eternal Sisterhood', 36.8, vows, cues, true),
  heir: score('Sweet Madness', sweet.duration, sweet.cuts, sweet.music),
  tailor: score('Stay With Me', home.length, home.orders, home.music),
  trace: score(
    'A Body Remembers',
    4.76,
    [
      [2.52, 'past', 2.43, 3470, 'needle', 0.58],
      [3.92, 'future', 1.32, 3750, 'glass', 0.64],
    ],
    [
      [0, 'key'],
      [0.47, 'tick', 0.48],
      [1.04, 'tick', 0.46, 1.15],
      [1.61, 'tick', 0.51, 1.32],
      [1.86, 'breath', 0.4],
      [2.61, 'pluck', 0.42],
      [3.45, 'velvet', 0.41],
      [3.92, 'iaido', 0.75],
    ],
  ),
  phantom: score('Phantom Requiem', 3.5, slashes, flightCues),
  ball: score(
    'Waltz of the Unburied',
    21.8,
    [
      [5.47, 'partner', 3.37, 3880, 'shoe', 0.52],
      [7.72, 'partner', 2.17, 3190, 'chime', 0.54],
      [9.77, 'partner', 1.99, 3540, 'shoe', 0.62],
      [11.79, 'partner', 1.96, 3350, 'chime', 0.57],
      [13.94, 'partner', 2.05, 3740, 'shoe', 0.72],
      [16.09, 'partner', 2.05, 4110, 'glass', 0.79],
      [19.32, 'chandelier', 3.11, 8350, 'fall', 1.21],
    ],
    [
      [0, 'dancers', 0.77],
      [0.34, 'key', 0.54],
      [1.7, 'hush', 0.39],
      [3.12, 'velvet', 0.39],
      [4.05, 'waltz', 0.66],
      [5.47, 'iaido', 0.48],
      [7.72, 'needle', 0.53],
      [9.77, 'iaido', 0.49],
      [11.79, 'needle', 0.55],
      [13.94, 'silk', 0.67],
      [15.1, 'pull', 0.63],
      [16.2, 'loom', 0.56],
      [17.23, 'velvet', 0.7, 1.52],
      [18.83, 'silver', 0.94],
      [19.32, 'palm', 0.51, 0.78],
      [19.49, 'silver', 0.42, 1.53],
      [20.02, 'bye', 0.62],
    ],
    true,
  ),
  kingdom: score('Kingdom of the Dead', 16.62, campaign, marchMusic, true),
}
export const sounds =
  'hush silver iaido velvet scissor snip key tick glass breath needle silk dancers waltz shoe chime fall pull loom palm pluck cutoff bye plant tomb unfold pike scythe axe reel verdict dust draw rush heave vaultaxe heirloom carmine ivory harrow coronet spindle'
    .split(' ')
    .concat(phantomClips, kingdomSounds, sweet.sweetClips, home.clips)
    .map((k) => 'kn_' + k)
const cue = (g, k, vol = 0.57, rate = 1, pan = 0) => g.emit('cue', ['kn_' + k, vol, rate, pan])
const pt = (x, z) => ({ x, z })
function limit(q, r = 10) {
  const s = min(1, r / max(0.001, hypot(q.x, q.z)))
  q.x *= s
  q.z *= s
  return q
}
function near(p, x, z) {
  return hypot(x - p.x, z - p.z)
}
export const directions = {
  pierce: 'Sidestep or attack on contact',
  reap: 'Step inside the sweep',
  inter: 'Leave the landing site',
  execute: 'Sidestep or attack on contact',
  ...verses,
  ...sweet.advice,
  ...home.advice,
  past: 'Lead the nails away, then leave',
  future: 'Return to your footprints',
  flank: 'Sidestep or parry on contact',
  reverse: 'Backhand · move across',
  oblique: 'Downstroke · sidestep',
  ascend: 'Low draw · keep moving',
  sentence: 'Wait for the final draw',
  partner: 'Follow the ivory dancer',
  chandelier: 'Take her last hand',
  ...decrees,
}
// Positive inside danger. Coordinates and tolerances are mirrored in inlay.js.
// Points of the remembered walk are fixed as they are played, never predicted.
export function danger(p, x, z) {
  if (!p || p.canceled) return false
  const d = near(p, x, z)
  if (p.home) return home.inside(p, x, z)
  if (p.kingdom) return condemned(p, x, z)
  if (p.sweet) return sweet.inReach(p, x, z)
  if (p.phantom) return inCut(p, x, z)
  switch (p.kind) {
    case 'pierce':
    case 'reap':
    case 'inter':
    case 'execute':
      return inReach(p, x, z)
    case 'write':
    case 'read':
    case 'scissors':
    case 'pin':
    case 'prison':
    case 'filament':
    case 'fold':
    case 'locket':
      return bound(p, x, z)
    case 'past':
    case 'future':
      return p.nodes.some((q) => near(q, x, z) <= p.r) === (p.kind === 'past')
    case 'chandelier':
    case 'partner':
      return d > p.r
  }
}
const hints = [
  'Take the first hand',
  'Turn with her',
  'Change partners',
  'Turn back',
  'Change partners',
  'One last turn',
]
const turns = [0, 0.87, 1.96, 1.11, 0.04, -0.85, -2.3]
// Exchange the ivory costume between two physical dancers as they cross.
export function handoff(t) {
  return smooth(7.86, 9.34, t) - smooth(11.93, 13.51, t)
}
export function dancer(a, t) {
  let turn = 0
  for (let j = 1; j < a.beats.length; j++) {
    const start = a.beats[j - 1] + 0.14
    turn += (turns[j] - turns[j - 1]) * smooth(start, a.beats[j] - 0.43, t)
  }
  return a.yaw + a.sign * turn
}
function order(f, g, a, i) {
  const [time, kind, lead, damage, hit] = a.orders[i],
    T = pt(f.x, f.z)
  const yaw = atan2(g.x, g.z)
  const p = {
    time,
    kind,
    lead,
    damage,
    hit,
    start: a.t,
    index: i,
    x: T.x,
    z: T.z,
    yaw,
    r: 0,
    nodes: [],
    hint: directions[kind],
  }
  if (a.id === 'kingdom') {
    decree(p, a)
    a.marks.push(p)
    return
  }
  if (a.id === 'heir') {
    sweet.lockStep(p, a, f, g)
    a.marks.push(p)
    return
  }
  const H = a.marks[0]
  if (a.id === 'phantom') {
    p.phantom = true
    lockCut(p, a)
    a.marks.push(p)
    return
  }
  switch (kind) {
    case 'pierce':
    case 'reap':
    case 'inter':
    case 'execute':
      lock(p, a)
      break
    case 'write':
    case 'read':
    case 'scissors':
    case 'pin':
    case 'prison':
    case 'filament':
    case 'fold':
    case 'locket':
      inscribe(p, a)
      break
    case 'maw':
    case 'embrace':
      home.lock(p, a)
      break
    case 'past':
      p.nodes.push(T)
      p.r = 2.47
      break
    case 'future':
      p.nodes = H.nodes
      p.r = 2.94
      break
    case 'partner':
    case 'chandelier': {
      p.yaw = dancer(a, time)
      p.x = sin(p.yaw) * 6.1
      p.z = cos(p.yaw) * 6.1
      p.r = kind === 'chandelier' ? 3.23 : i === 0 ? 3.86 : 3.17
      if (kind === 'partner') p.hint = hints[i]
      break
    }
  }
  a.marks.push(p)
}
const normals = ['heir', 'tailor', 'trace', 'phantom', 'retainers']
class Opera extends Theatre {
  kurome = true
  leap = null // Retained for replay readers. This slot now travels via locked steps.
  sounds = { enter: 'kn_hush', win: 'kn_bye', lost: 'kn_cutoff', perfect: 'kn_chime' }
  introScore = [
    [0.31, 'kn_silver', 0.54],
    [2.2, 'kn_breath', 0.47],
    [3.28, 'kn_pull', 0.57],
    [5.23, 'kn_key', 0.68],
    [6.82, 'kn_iaido', 0.65],
  ]
  parry = -10
  history = []
  counters = [0, 0, 0, 0, 0]
  get current() {
    return this.cast?.marks[this.cast.fired]
  }
  get recovering() {
    return !!this.cast?.severed || super.recovering
  }
  get shelter() {
    const p = this.current
    return !!p && !p.canceled && !danger(p, this.x, this.z)
  }
  get hint() {
    const p = this.current
    if (this.cast?.id === 'tailor') return home.hint(this.cast, this)
    if (this.cast?.id === 'heir' && this.cast.t < 1.9) return 'Break her guard'
    if (p?.kind === 'sentence' && this.cast.t >= 2.47) return 'Step aside or parry'
    return p?.hint || this.cast?.hint || ''
  }
  resolve(g) {
    // Keep marked crossing routes open. The performer cannot body-block
    // a timed passage or push a stationary player into a locked strike.
    if (
      (this.cast?.id === 'tailor' && this.cast.t >= 2.77 && this.cast.t < 3.8) ||
      (this.cast?.id === 'retainers' && this.cast.t >= 4.14 && this.cast.t < 4.6) ||
      (this.cast?.id === 'heir' && this.cast.t >= 1.89 && this.cast.t < 6.08) ||
      (this.cast?.id === 'phantom' && this.cast.t >= 0.415 && this.cast.t < 3.1) ||
      this.cast?.id === 'sisters' ||
      this.cast?.id === 'kingdom'
    ) {
      this.x = g.x + this.ox
      this.z = g.z + this.oz
      limit(this, rim)
      g.x = this.x - this.ox
      g.z = this.z - this.oz
    } else super.resolve(g)
  }
  select(g) {
    // Choose an unrepeated phrase in response to spacing and player habits.
    const scores = [
      g.distance < 5.5 ? 3 : 1,
      g.distance > 7 ? 2 : 1,
      hypot(g.vx, g.vz) > 2.6 ? 3 : 0.4,
      g.distance > 5 ? 2.9 : 1.5,
      this.index === 0 ? 5 : 2.35,
    ]
    let best = -Infinity,
      n = 0
    for (let j = 0; j < (g.hard ? 5 : 4); j++) {
      const w = scores[j] - this.counters[j] * 2.6 + ((j + this.index + this.phase) % 4) * 0.32
      if (w > best && !this.history.includes(normals[j])) {
        n = j
        best = w
      }
    }
    // The optional shortcut sets only the opener. Register it normally
    // so neither mode can immediately repeat it after the recovery.
    if (this.startWithHome && !this.history.length) n = normals.indexOf('tailor')
    this.history.unshift(normals[n])
    this.history.length = min(2, this.history.length)
    this.counters[n]++
    this.index++
    return normals[n]
  }
  conduct(g, id) {
    const spec = moves[id],
      sign = ++this.serial % 2 ? 1 : -1
    const a = (this.cast = {
      ...spec,
      id,
      serial: this.serial,
      sign,
      t: 0,
      fired: 0,
      marks: [],
      sound: 0,
      yaw: atan2(this.x, this.z),
      view: this.view ?? 0,
      hint: directions[spec.orders[0][1]],
    })
    if (a.ultimate) {
      if (g.hard && id === 'kingdom') this.encore = true
      const next = id === 'ball' || (g.hard && id === 'kingdom') ? 2 : 3
      if (next > this.phase) {
        this.phase = next
        this.ultCycle = 0
      }
      this.index = 0
      this.hpGate = false
      this.poise = 10300
    }
    if (id === 'heir' && g.hard) a.orders = sweet.hardCuts
    if (id === 'phantom') {
      a.bearing = atan2(g.x, g.z)
      a.back = g.yaw + PI
      a.origin = pt(this.ox, this.oz)
    }
    if (id === 'tailor') home.call(a, this)
    if (id === 'retainers') muster(a, this)
    if (id === 'sisters') {
      a.choice = this.x * cos(a.view) - this.z * sin(a.view) < 0 ? -1 : 1
      a.ku = dancerPose(a, false, {})
      a.sis = dancerPose(a, true, {})
      a.freed = 0
      a.hint = 'Watch the sisters'
    }
    if (id === 'ball') {
      a.yaw += sign * 0.864
      a.hint = 'Find the ivory dancer'
    }
    if (id === 'kingdom') a.hint = 'Watch Yatsufusa'
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    if (this.flightPlan) {
      const p = this.flightPlan
      p.t += dt
      const k = smooth(0.13, 0.75, p.t)
      this.move(g, p.x * (1 - k), p.z * (1 - k))
      this.faceInFlight(g, k)
      if (p.t >= 0.84) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    if (this.hpGate) this.open = 0
    if (this.open) {
      this.open = max(0, this.open - dt)
      if (!this.open) this.poise = 10300
      return
    }
    if (!this.hpGate && !this.cast?.ultimate && this.poise <= 0) {
      this.open = 2.75
      this.cast = null
      this.idle = 0.21
      cue(g, 'glass')
      g.emit('broken')
      return
    }
    if (!this.cast && (this.idle -= dt) <= 0) {
      const u = this.hpGate
        ? this.phase === 1
          ? 'ball'
          : g.hard && this.encore
            ? 'sisters'
            : 'kingdom'
        : g.hard
          ? this.repeatUlt(g, 'ball', 'sisters', 'kingdom')
          : this.repeatUlt(g, 'ball', 'kingdom')
      if (u && hypot(this.ox, this.oz) > 0.3) {
        this.flightPlan = { id: u, x: this.ox, z: this.oz, t: 0, start: this.yaw }
        cue(g, 'velvet')
        return
      }
      this.conduct(g, u || this.select(g))
    }
    const a = this.cast
    if (!a) {
      this.yaw = turn(this.yaw, atan2(g.x, g.z), 1 - Math.exp(-dt * 6))
      return
    }
    a.t += dt
    const phantom = a.id === 'phantom',
      madness = a.id === 'heir'
    if (a.id === 'kingdom') advance(this, g, a)
    // Announce the next entry in advance. The bright mark is always the
    // only armed edge, even if two targets have already been committed.
    const returning = a.id === 'tailor'
    if (phantom || madness || returning) {
      while (a.marks.length < a.orders.length) {
        const j = a.marks.length,
          row = a.orders[j]
        if (a.t < row[0] - row[2]) break
        order(this, g, a, j)
      }
      if (returning) home.advance(this, g, a, dt)
      else if (madness) sweet.advance(this, g, a, dt)
      else phantomStep(this, g, a, dt)
    }
    while (a.sound < a.music.length && a.music[a.sound][0] <= a.t) {
      const [, name, v, rate, pan] = a.music[a.sound++]
      if (returning && (a.severed ? name === 'sw_dive' || name === 'sw_welcome' : name === 'sw_stay'))
        continue
      const side = phantom
        ? cueSide(a.marks[pan], this.view ?? a.view)
        : a.id === 'kingdom'
          ? (pan ?? 0) * a.sign * cos((this.view ?? a.view) - a.view)
          : returning
            ? (pan ?? 0) * (a.marks[1]?.side ?? a.sign) * cos(this.yaw - (this.view ?? a.view))
            : a.id === 'retainers' || madness
              ? (pan ?? 0) * a.sign
              : 0
      cue(g, name, v, rate, side)
    }
    const i = a.fired,
      o = a.orders[i]
    if (!phantom && !madness && !returning && o && !this.current && a.t >= o[0] - o[2])
      order(this, g, a, i)
    const p = this.current
    if (p?.kind === 'past') {
      const n = p.nodes.length
      if (n < 8 && a.t >= 0.21 * n + 0.09) p.nodes.push(pt(this.x, this.z))
    }
    if (a.id === 'sisters') {
      if (listen(this, p, a.t)) cue(g, 'tick', 0.77, p.aligned ? 1.27 : 0.79)
      const body = dancerPose(a, false, a.ku)
      dancerPose(a, true, a.sis)
      this.move(g, body.x, body.z)
    }
    if (a.id === 'retainers') cross(this, g, a)
    const face =
      a.id === 'sisters'
        ? a.ku.yaw +
          PI * (1 - smooth(2.4, 3.62, a.t) + smooth(25.35, 27.02, a.t) - smooth(35.86, 36.8, a.t))
        : a.id === 'retainers'
          ? a.t < 3.94
            ? a.yaw
            : a.t < 4.91
              ? (a.marks[3]?.yaw ?? a.yaw)
              : atan2(g.x, g.z)
          : a.id === 'kingdom'
            ? a.view
            : a.id === 'ball'
              ? dancer(a, a.t)
              : atan2(g.x, g.z)
    if (!phantom && !madness && !returning) this.yaw = turn(this.yaw, face, 1 - Math.exp(-dt * 8))
    if (madness) {
      const strike = p && a.t >= p.time
      const blade = strike ? p : a.marks[i - 1]
      if (strike) a.fired++
      sweet.contact(this, g, a, blade, strike)
      if (strike) g.emit('accent', { a, i })
      if (!this.life) return
      if (a.fired === a.beats.length) a.hint = 'Strike now'
      else if (blade?.parried) a.hint = 'Parried'
      else if (strike) a.hint = directions[a.orders[a.fired][1]]
    } else if (p && a.t >= p.time) {
      a.fired++
      if (!p.canceled) {
        const safe = !danger(p, this.x, this.z)
        if (!returning) g.emit('accent', { a, i })
        if (p.kingdom)
          cue(
            g,
            p.hit,
            i === 5 ? 1 : 0.8,
            i === 4 ? 0.89 : 1,
            i === 3 || i === 4 ? p.side * 0.48 * cos((this.view ?? a.view) - a.view) : 0,
          )
        else if (phantom) cue(g, p.hit, i === 4 ? 0.97 : 0.78, 1, -cueSide(p, this.view ?? a.view) * 0.44)
        else cue(g, p.hit, 0.82, 1.02 - i * 0.017, clamp((p.x - this.x) * 0.03, -0.33, 0.33))
        if (p.kind === 'fold') a.kept = this.x * sin(p.yaw) + this.z * cos(p.yaw) >= 0 ? 1 : -1
        if (p.knot && safe && p.aligned) {
          a.freed = (a.freed || 0) + 1
          p.cut = true
          cue(g, 'snip', 0.53, 1.08)
        }
        const mandatory = ['fold', 'locket', 'partner', 'chandelier', 'future'].includes(p.kind)
        if (p.kind === 'partner') {
          // Each missed step pulls another string taut. A clean beat cuts all of them.
          const knots = a.knots || 0
          if (!safe) this.wound(g, Math.round(p.damage * (1 + 0.22 * knots)), false)
          a.knots = safe ? 0 : min(3, knots + 1)
          if (safe) a.dances = (a.dances || 0) + 1
        } else if (!safe) {
          const before = this.life
          // A freshly timed basic attack meets the blade with any weapon.
          const hand = g.action
          if (
            (phantom || p.kind === 'pierce' || p.kind === 'execute') &&
            hand &&
            ['a', 'b', 'c'].includes(hand.id) &&
            hand.t <= 0.13
          ) {
            p.parried = true
            this.poise = max(0, this.poise - (phantom && i < 4 ? 1480 : 3200))
            cue(g, 'chime', 0.86, 1.18)
            this.parry = this.clock
          } else this.wound(g, p.damage, !mandatory)
          // Only a solid contact arrests the simulation. A clean sidestep
          // or invulnerable dodge must never take away movement time.
          if (returning && this.life < before) {
            p.landed = true
            p.hitX = this.x
            p.hitZ = this.z
            g.stop = max(g.stop, i ? 0.055 : 0.032)
            cue(g, 'sw_hit', i ? 0.83 : 0.69, i ? 0.89 : 1.14)
          }
          if (phantom && this.life && (this.life < before || p.parried)) {
            p.landed = true
            g.stop = max(g.stop, i === 4 ? 0.054 : 0.009)
          }
          if (a.id === 'retainers' && this.life && (this.life < before || p.parried)) {
            // The weapon stays on its locked path. Pin the contact flecks
            // to where the hero was struck, even on a glancing hit.
            p.landed = true
            p.hitX = this.x
            p.hitZ = this.z
            if (i < 3) g.stop = max(g.stop, i === 0 ? 0.019 : i === 1 ? 0.027 : 0.044)
          }
        }
        if (returning) g.emit('accent', { a, i })
        if (!this.life) return
      }
      a.hint =
        (phantom || a.id === 'kingdom' || (a.id === 'retainers' && !p?.parried)) &&
        a.fired === a.beats.length
          ? 'Strike now'
          : p?.parried
            ? 'Parried'
            : a.orders[i + 1]
              ? directions[a.orders[i + 1][1]]
              : ''
    }
    if (a.t >= a.length) {
      if (a.id === 'sisters' && a.freed === 3) {
        this.open = 2.75
        g.emit('broken')
      }
      if (a.id === 'ball' && a.dances === 6 && (this.phase === 3 || g.hp > g.gateHP)) {
        this.open = 2.75
        cue(g, 'chime', 0.68)
        g.emit('broken')
      }
      this.cast = null
      this.idle = a.ultimate ? 0.83 : this.hpGate ? 0.01 : [0.35, 0.17, 0.08][this.phase - 1]
    }
  }
}
export class Kurome extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new Opera())
  }
  setHard(hard) {
    if (this.field && this.field.state !== 'ready') return
    this.hard = !!hard
    this.hp = this.maxLife = this.hard ? 238500 : 159000
  }
  damage(power, a) {
    // A player may keep attacking through the show, but the final bow
    // cannot interrupt a finisher once it has been announced.
    const cast = this.field.cast
    if (cast?.ultimate && cast.t < cast.length - 0.24) power = min(power, max(0, this.hp - 1))
    return super.damage(power, a)
  }
}
