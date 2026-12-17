import { ending, storyMark, signedPage } from './ending.js'
import { hardMoves, conductExtra, selectExtra, playExtra } from '../rift/hard/score.js'
import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, turn } from '../combat.js'
const { cos, sin, PI, hypot, atan2, abs, max, min } = Math
// Markers in simulation seconds. Each windup selects its target once. The
// illustration, the floor print and collision all read this same imprint.
export const spells = {
  hare: {
    name: 'Margin Hares',
    cue: 'Keep moving past the paw prints',
    beats: [1.08, 1.91, 2.74],
    lead: 0.78,
    length: 3.58,
    power: 1470,
    sound: 'stamp',
    cues: [
      [0, 'open'],
      [0.26, 'hop'],
      [1.09, 'hop', 0.48, 1.12],
      [1.92, 'hop', 0.5, 1.22],
    ],
  },
  quill: {
    name: 'Inkstrike',
    cue: 'Sidestep the stroke, then cross back',
    beats: [1.21, 2.22],
    lead: 0.93,
    length: 3.06,
    power: 2180,
    sound: 'splash',
    cues: [
      [0, 'turn'],
      [0.26, 'quill'],
      [1.28, 'quill', 0.57, 1.24],
    ],
  },
  fold: {
    name: 'Dog-Eared',
    cue: 'Stay in the blank crease, then leave it',
    beats: [1.53, 2.68],
    lead: 1.18,
    length: 3.62,
    power: 2470,
    sound: 'slam',
    cues: [
      [0, 'open'],
      [0.92, 'unfold'],
      [1.91, 'turn'],
      [2.13, 'unfold', 0.5, 1.3],
    ],
  },
  keep: {
    name: 'Pop-Up Keep',
    cue: 'Step inside the wall, then back out',
    beats: [1.31, 2.39],
    lead: 1.05,
    length: 3.37,
    power: 1980,
    sound: 'tower',
    cues: [
      [0, 'turn'],
      [0.31, 'crank'],
      [1.46, 'crank', 0.68, 1.31],
    ],
  },
  whale: {
    name: 'The Sea Above',
    cue: 'Leave the whale’s path',
    beats: [3.04, 5.21],
    lead: 1.86,
    length: 6.93,
    power: 4280,
    ultimate: true,
    sound: 'surf',
    cues: [
      [0, 'song', 0.85],
      [0.69, 'open'],
      [2.08, 'surge', 0.69, 1, -0.52],
      [3.2, 'song', 0.48, 1.36],
      [4.23, 'surge', 0.73, 0.97, 0.52],
    ],
  },
  final: ending,
}
const plans = [
  ['hare', 'keep', 'quill', 'fold'],
  ['quill', 'fold', 'keep', 'hare', 'quill'],
  ['fold', 'hare', 'quill', 'keep', 'hare', 'fold'],
]
export const shapes = { disc: 0, stroke: 1, outside: 2, ring: 3, sea: 4 }
export function danger(m, x, z) {
  const dx = x - m.x,
    dz = z - m.z
  const u = abs(dx * cos(m.yaw) - dz * sin(m.yaw)),
    r = hypot(dx, dz)
  switch (m.shape) {
    case shapes.disc:
      return r <= m.w
    case shapes.stroke:
    case shapes.sea:
      return u <= m.w
    case shapes.outside:
      return u >= m.w
    case shapes.ring:
      return r >= m.inner && r <= m.w
    default:
      return signedPage(m, dx * cos(m.yaw) - dz * sin(m.yaw), dx * sin(m.yaw) + dz * cos(m.yaw)) <= 0
  }
}
function target(a, i, f) {
  let x = f.x,
    z = f.z,
    yaw = a.yaw,
    shape = shapes.disc,
    w = 2.02,
    inner = 0
  if (a.id === 'quill') {
    shape = shapes.stroke
    yaw = atan2(f.x - a.x, f.z - a.z) + (i ? 0.37 : 0)
    w = 1.31
  } else if (a.id === 'keep') {
    x = a.x
    z = a.z
    if (i === 0) {
      shape = shapes.ring
      inner = 3.46
      w = 7.12
    } else w = 3.46
  } else if (a.id === 'fold') {
    x = a.x
    z = a.z
    shape = i ? shapes.stroke : shapes.outside
    w = 2.18
  } else if (a.id === 'whale') {
    shape = shapes.sea
    yaw += i ? -0.93 : 0.77
    w = 3.32
  } else if (a.id === 'final') {
    return storyMark(a, i, f)
  }
  return { x, z, yaw, shape, w, inner, at: a.beats[i], start: a.beats[i] - a.lead }
}
function cue(g, id, volume = 0.59, rate = 1, pan = 0) {
  g.emit('cue', ['n_' + id, volume, rate, pan])
}
export class Folio extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new Library())
  }
}
class Library extends Theatre {
  folio = true
  sounds = { enter: 'n_open', perfect: 'n_ward', win: 'n_shimmer', lost: 'n_slam' }
  introScore = [
    [1.47, 'n_turn', 0.47],
    [2.19, 'n_hop', 0.58],
    [3.25, 'n_bell', 0.54],
    [4.34, 'n_glide', 0.55],
    [5.07, 'n_shimmer', 0.71],
    [6.48, 'n_stamp', 0.57],
    [7.58, 'n_turn', 0.56],
  ]
  // Only the last impact can outlive combat. Never advance a pending
  // attack or run another cue while the result screen is opening.
  end(g, win) {
    const a = this.cast
    this.epilogue = null
    if (!win && a?.id === 'final' && a.fired) {
      const at = a.beats[a.fired - 1]
      this.epilogue = {
        ...a,
        landingAt: at,
        length: Math.min(a.length, at + (a.fired === 6 ? 2.88 : 0.92)),
      }
    } else if (!win && a?.id === 'hare' && a.fired) {
      const mark = a.marks[a.fired - 1]
      this.epilogue = {
        ...a,
        beats: [mark.at],
        marks: [mark],
        fired: 1,
        length: mark.at + 0.69,
        landing: a.fired - 1,
      }
    }
    super.end(g, win)
  }
  get hint() {
    const a = this.cast
    if (!a) return ''
    if (a.id === 'final') return a.t < a.beats[0] - a.lead ? a.cue : (a.calls[a.fired] ?? '')
    if (a.id === 'fold') return a.fired ? 'Leave the crease' : 'Stand in the blank crease'
    if (a.id === 'keep') return a.fired ? 'Leave the centre' : 'Avoid the outer wall'
    return a.cue
  }
  conduct(g, id) {
    if (Object.hasOwn(hardMoves, id)) return conductExtra(this, g, id)
    const a = (this.cast = {
      ...spells[id],
      id,
      t: 0,
      x: this.ox,
      z: this.oz,
      yaw: atan2(g.x, g.z),
      closeUpSide: id === 'final' && g.distance < 4.3,
      serial: ++this.serial,
      marks: [],
      fired: 0,
    })
    if (a.ultimate) {
      const next = id === 'whale' ? 2 : 3
      if (next > this.phase) {
        this.phase = next
        this.ultCycle = 0
      }
      this.poise = 10300
      this.hpGate = false
      this.index = 0
      g.emit('hush', true)
    }
    cue(g, ...a.cues[0].slice(1))
  }
  glide(g, id) {
    const dir = atan2(g.x, g.z) + (this.serial % 2 ? 1 : -1) * 0.94
    let x = 0,
      z = 0
    if (!(spells[id] ?? hardMoves[id]).ultimate) {
      const range = id === 'keep' ? 4.42 : 7.83
      x = this.x - range * sin(dir)
      z = this.z - range * cos(dir)
      const k = min(1, (rim - 2.4) / max(0.001, hypot(x, z)))
      x *= k
      z *= k
    }
    if (hypot(x - this.ox, z - this.oz) < 0.52) return this.conduct(g, id)
    this.flightPlan = {
      id,
      start: this.yaw,
      t: 0,
      x: this.ox,
      z: this.oz,
      dx: x - this.ox,
      dz: z - this.oz,
    }
    cue(g, 'glide', 0.65, 0.91)
  }
  step(g, dt) {
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    const p = this.flightPlan
    if (p) {
      p.t += dt
      const u = smooth(0.168, 0.86, p.t)
      this.move(g, p.x + p.dx * u, p.z + p.dz * u)
      this.faceInFlight(g, u)
      if (p.t >= 1.08) {
        this.flightPlan = null
        this.conduct(g, p.id)
      }
      return
    }
    if (!this.cast) this.yaw = turn(this.yaw, atan2(g.x, g.z), 1 - Math.exp(-dt * 8))
    if (this.hpGate) this.open = 0
    if (this.open > 0) {
      this.open = max(0, this.open - dt)
      if (!this.open) this.poise = 10300
      return
    }
    if (!this.hpGate && !this.cast?.ultimate && this.poise <= 0) {
      this.open = 2.75
      this.cast = null
      this.chain = null
      this.idle = 0.22
      cue(g, 'unfold', 0.81, 0.68)
      g.emit('broken')
      return
    }
    if (this.cast?.extra) return playExtra(this, g, dt)
    if (!this.cast) {
      this.idle -= dt
      if (this.idle > 0 || selectExtra(this, g)) return
      const plan = plans[this.phase - 1]
      const combo = !!this.chain && !this.hpGate
      const repeat = this.hpGate || combo ? null : this.repeatUlt(g, 'whale', 'final', 'mosaic')
      let id = this.hpGate
        ? this.phase === 1
          ? 'whale'
          : 'final'
        : combo
          ? this.chain
          : repeat || plan[this.index++ % plan.length]
      this.chain = null
      const ult = (spells[id] ?? hardMoves[id]).ultimate
      if (!combo && !this.hpGate && !ult && g.distance < 2.8 && this.previous !== 'keep' && id === 'hare')
        id = 'keep'
      this.previous = id
      if (ult || (id === 'keep' && g.distance > 6.4) || (!combo && this.serial % 3 === 2))
        this.glide(g, id)
      else this.conduct(g, id)
      return
    }
    const a = this.cast,
      before = a.t
    a.t += dt
    for (const [when, key, vol, rate, pan] of a.cues)
      if (before < when && a.t >= when) cue(g, key, vol, rate, pan)
    for (let i = 0; i < a.beats.length; i++) {
      if (!a.marks[i] && a.t >= a.beats[i] - a.lead) a.marks[i] = target(a, i, this)
    }
    const focus = a.marks[a.fired]
    if (focus && (a.id === 'hare' || a.id === 'quill' || a.id === 'whale')) {
      const heading = atan2(focus.x - a.x, focus.z - a.z)
      this.yaw = turn(this.yaw, heading, 1 - Math.exp(-dt * 6.7))
    } else if (a.t < 0.34) this.yaw = turn(this.yaw, a.yaw, 1 - Math.exp(-dt * 8))
    while (a.fired < a.beats.length && a.t >= a.beats[a.fired]) {
      const i = a.fired++,
        m = a.marks[i]
      if (a.hits) cue(g, ...a.hits[i])
      else cue(g, a.sound, a.ultimate ? 0.93 : 0.79, 1 + i * 0.091, i % 2 ? 0.18 : -0.18)
      if (a.id === 'whale') cue(g, 'slam', 0.78, 0.7)
      if (a.id === 'quill') cue(g, 'turn', 0.48, 1.42)
      g.emit('accent', { a, i })
      if (danger(m, this.x, this.z)) {
        if (a.id !== 'final') this.wound(g, a.power)
        // A clean dash avoids this page without a heal or poise counter.
        else if (g.action?.id !== 'dash' || g.action.t >= 0.37) this.wound(g, a.powers[i], false)
      }
      if (!this.life) return
    }
    if (a.t >= a.length) {
      if (a.ultimate) g.emit('hush', false)
      this.cast = null
      if (!this.hpGate && this.phase > 1 && a.id === 'quill')
        this.chain = g.distance < 5 ? 'keep' : 'hare'
      if (!this.hpGate && this.phase === 3 && a.id === 'fold') this.chain = 'quill'
      this.idle = this.hpGate
        ? 0.1
        : a.ultimate
          ? 0.84
          : this.chain
            ? 0.076
            : [0.65, 0.32, 0.18][this.phase - 1]
    }
  }
}
