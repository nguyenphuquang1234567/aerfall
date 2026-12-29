import {
  aimWind,
  advanceWind,
  iceBeat,
  windBeat,
  meteorBeat,
  sealBeat,
  pillarShot,
  pillarEnd,
  pillarDuration,
  portrait,
  warnings,
  stormHits,
  tempestEnd,
  score,
} from './tempest.js'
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
  vesperal: {
    ...spell(
      'Vesper Tempest',
      'Avoid the strikes · sidestep the vortex',
      stormHits,
      tempestEnd,
      2820,
      'vt_break',
      score,
      true,
    ),
    tells: warnings,
    hits: [
      'vt_thunder',
      'vt_return',
      'vt_shear',
      'vt_crush',
      'vt_freeze',
      'vt_break',
      'vt_quake',
      'vt_burst',
    ],
    // Stretch the existing 1.66 s impact over the full column.
    rates: stormHits.map((_, i) => (i === sealBeat ? 1.66 / pillarDuration : 1)),
    powers: [1320, 1560, 1560, 2140, 2530, 2290, 3450, 3050],
    forces: [0.61, 0.79, 0.69, 0.84, 1.04, 0.25, 1.12, 1.21],
  },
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
// Preserve the Hard replay slot. Each hand releases six flames. Three land
// together, so even a pair of overlapping blasts can only wound once per beat.
export const volleyRelease = [1.47, 1.593, 1.738, 1.924]
export const volleyReturn = 1.97
const volleyHits = [2.56, 2.82, 3.09, 3.39]
// Three conjunctions, then the same two positions in reverse. The sixth
// beat burns both lobes. Keep the warning clock independent of the camera.
export const handoff = 8.48
export const transits = [10.06, 11.23, 12.32, 13.36, 14.36, 15.52]
export const orbitEnd = 18.12
// Keep the replay key for the third Hard gate. The cast clock also drives
// the fingers, the seal, the flight of each lance and the court warnings.
export const strikes = [8.47, 9.65, 10.77, 11.83, 12.83, 13.77, 15.21, 16.33]
export const locks = [7.63, 8.55, 9.73, 10.85, 11.91, 12.91, 13.91, 15.48]
export const dirgeEnd = 18.46
export const hardSpells = {
  trace: {
    ...spell('Witchfire Volley', 'Run between the blasts', volleyHits, 4.24, 1480, 'wf_burst', [
      [0, 'wf_silk'],
      [0.29, 'wf_wisps'],
      [0.74, 'wf_seal'],
      [1.12, 'wf_draw'],
      [volleyRelease[0], 'wf_cast'],
      [volleyRelease[1], 'wf_fly', 1.17],
      [volleyRelease[2], 'wf_fly', 0.92],
      [volleyRelease[3], 'wf_fly', 1.03],
      [2.27, 'wf_pass'],
      [3.28, 'wf_ash'],
    ]),
    tells: volleyHits.map((t) => t - 0.81),
    hits: ['wf_burst', 'wf_crush', 'wf_burst', 'wf_crush'],
    rates: [1.09, 1.16, 0.95, 0.88],
    forces: [0.31, 0.24, 0.26, 0.52],
    powers: [1920, 960, 960, 2080],
  },
  orrery: {
    ...spell(
      'Midnight Orrery',
      'Stand where the two moons overlap',
      transits,
      orbitEnd,
      1460,
      'orb_tick',
      [
        [0, 'orb_silk'],
        [0.91, 'orb_snap'],
        [1.41, 'orb_fault'],
        [2.28, 'orb_rush', 0.79],
        [2.7, 'orb_rip'],
        [3.09, 'orb_rip', 1.17],
        [3.49, 'orb_rip', 0.86],
        [3.84, 'orb_wind'],
        [4.64, 'orb_tide'],
        [5.14, 'orb_rush', 0.7],
        [6.27, 'orb_rush', 1.13],
        [6.98, 'orb_pull'],
        [8.03, 'orb_crush'],
        [8.74, 'orb_wind', 1.2],
        [9.78, 'orb_pawl'],
        [10.94, 'orb_pawl', 1.12],
        [12.04, 'orb_pawl', 1.25],
        [12.36, 'orb_pull', 1.4],
        [13.09, 'orb_pawl', 0.91],
        [14.09, 'orb_pawl', 0.84],
        [14.46, 'orb_pull'],
        [15.61, 'orb_fault', 0.82],
        [16.79, 'orb_land'],
      ],
      true,
    ),
    tells: [handoff, ...transits.slice(0, -1)],
    hits: ['orb_tick', 'orb_tick', 'orb_turn', 'orb_tick', 'orb_tick', 'orb_break'],
    rates: [0.92, 1.05, 1, 1.15, 0.96, 1],
    forces: [0.47, 0.49, 0.71, 0.55, 0.58, 1.16],
    powers: [1460, 1580, 1730, 1820, 1980, 4650],
  },
  dirge: {
    ...spell(
      'Dark Flame',
      'Dodge the lances · enter silver, then escape',
      strikes,
      dirgeEnd,
      1850,
      'meteor',
      [
        [0, 'updraft'],
        [1.78, 'sparks'],
        [2.96, 'firmament'],
        [5.47, 'awaken'],
        [6.91, 'split'],
        [7.13, 'rubble', 1.12],
        [7.52, 'landslide'],
        ...strikes
          .slice(0, 6)
          .map((t, i) => [
            t - 0.31,
            ['streak', 'breakair', 'sear', 'breakair', 'streak', 'sear'][i],
            [1, 1.12, 0.94, 0.84, 1.2, 1.16][i],
          ]),
        [11.18, 'rubble', 0.78],
        [13.96, 'awaken', 0.86],
        [14.87, 'streak', 0.77],
        [15.45, 'sparks', 1.35],
        [15.98, 'breakair', 0.78],
        [16.36, 'rubble'],
        [16.79, 'embers'],
      ],
      true,
    ),
    tells: locks,
    hits: ['meteor', 'quarry', 'meteor', 'quarry', 'meteor', 'quarry', 'split', 'collapse'],
    powers: [1690, 1760, 1910, 1980, 2090, 2170, 3970, 4710],
    rates: [1.07, 1.11, 0.93, 0.96, 1.18, 0.86, 0.84, 1],
    forces: [0.46, 0.53, 0.56, 0.59, 0.62, 0.68, 0.97, 1.16],
  },
}
const library = { ...spells, ...hardSpells }
// Three staggered ranks straddle the first aim point. The closing V is
// re-aimed once, on release. No landing point moves after its flash.
const ranks = [
  [
    [0, 0],
    [-4.64, 0.84],
    [4.76, -0.73],
  ],
  [
    [1.94, 3.42],
    [-2.35, 3.94],
    [6.11, 2.71],
  ],
  [
    [-1.6, -3.16],
    [-5.64, -2.65],
    [2.72, -3.91],
  ],
  [
    [0, 0],
    [-3.92, -1.97],
    [3.94, -2.09],
  ],
]
function volley(f, a, i) {
  const list = a.marks[i]
  const target = i === 0 || i === 3 ? f : a.marks[0][0]
  const yaw = a.yaw,
    c = cos(yaw),
    s = sin(yaw)
  // Against the outer wall, fold the far rank behind the near one.
  // Projecting all three onto the rim would close both sidestep gaps.
  const fold = i === 1 && hypot(target.x + 2.3 * s, target.z + 2.3 * c) > 13.3
  for (const [u, offset] of ranks[i]) {
    const v = fold ? -offset - 3.3 : offset
    const x = target.x + c * u * a.side + s * v
    const z = target.z - s * u * a.side + c * v
    const k = min(1, 13.3 / max(0.01, hypot(x, z)))
    list.push(footprint(4, k * x, k * z, yaw, i === 3 ? 1.84 : 1.57, 0))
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
  // A lens is the intersection of equal discs centred at local (+/-d,0).
  // The farthest centre determines membership. Mirror distMark in filigree.
  if (p.kind === 6) return p.w - hypot(u + p.d, v)
  if (p.kind === 1) return p.w - u - (abs(v) * p.w) / p.d
  if (p.kind === 2) return min(v - p.d, p.w + v * p.cut - u)
  if (p.kind === 3) return min(p.w - u, p.w - abs(v), p.w * 1.41421356 - u - abs(v))
  if (p.kind === 5) return p.w * (0.91 + 0.09 * cos(6 * atan2(u, v))) - hypot(u, v)
  if (p.kind === 4) return p.w - hypot(u, max(0, abs(v) - p.d))
  return min(p.w - u, p.d - abs(v))
}
export function danger(a, i, x, z) {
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
// Catch both the current position and the tangent of an attempted escape.
// All targets are immutable once the player sees them, including at the rim.
function lance(f, a, g, i) {
  const list = a.marks[i]
  if (i >= 6) {
    // Fuse the last two primary impacts into one shelter. The same scar
    // changes polarity on the eighth beat and burns outwards.
    const p = a.marks[4][0],
      q = a.marks[5][0]
    const dx = q.x - p.x,
      dz = q.z - p.z
    list.push(
      footprint(
        4,
        (p.x + q.x) / 2,
        (p.z + q.z) / 2,
        atan2(dx, dz),
        i === 6 ? 1.82 : 3.71,
        hypot(dx, dz) * 0.5,
      ),
    )
    a.invert[i] = i === 6
    return
  }
  const yaw = atan2(f.x - a.x, f.z - a.z)
  const bank = a.side * (i % 2 ? 1 : -1)
  const heading = hypot(g.vx, g.vz) > 1.1 ? atan2(g.vx, g.vz) : yaw + bank * PI * 0.5
  const plant = (x, z, r) => {
    const k = min(1, 13.04 / max(0.01, hypot(x, z)))
    x *= k
    z *= k
    if (list.some((p) => hypot(p.x - x, p.z - z) < 1.82)) return
    list.push(footprint(4, x, z, heading, r, 0))
  }
  plant(f.x, f.z, i < 2 ? 2.87 : 3.08)
  // Force a change of direction instead of rewarding a held strafe.
  const gap = 5.86 - i * 0.25
  plant(f.x + gap * sin(heading), f.z + gap * cos(heading), 2.58)
  const flank = heading + bank * (i % 3 === 2 ? 1.34 : 1.87)
  plant(f.x + 4.28 * sin(flank), f.z + 4.28 * cos(flank), 2.47)
  if (i >= 2) {
    const prev = a.marks[i - 1][0]
    plant(prev.x, prev.z, 2.51)
  }
}
// Freeze the target on the warning, including at the arena rim. Each
// leader's endpoint and each sword tip read these same court coordinates.
function stormAim(f, a, i) {
  const list = a.marks[i]
  const angle = hypot(f.x, f.z) > 0.1 ? atan2(f.x, f.z) : a.yaw
  const c = cos(angle),
    s = sin(angle)
  const reach = hypot(f.x, f.z)
  if (i < iceBeat) {
    // A fork, then a cross at the new lock. Keep all four satellites
    // playable by moving the outer arm to the far side near the wall.
    list.push(footprint(4, f.x, f.z, angle, (i ? 2.12 : 1.94) + (a.hard ? 0.21 : 0), 0))
    function arm(u, depth) {
      list.push(footprint(4, u * c + depth * s, depth * c - u * s, angle, a.hard ? 1.93 : 1.74, 0))
    }
    const row = min(10.08, reach - (i ? 0 : 0.86))
    arm(-5.65, row)
    arm(5.65, row)
    if (i) {
      arm(-0.72, row - 4.95)
      arm(1.28, reach > 6.8 ? row - 9.84 : row + 4.68)
    } else {
      arm(-2.77, row - 4.84)
      arm(2.77, row - 4.84)
    }
    return
  }
  // The back line breaks first. Advancing rows occupy distinct patches
  // and have separate warnings and damage checks. Leave real lateral gaps.
  const middle = reach > 8.53 ? reach - 4.72 : reach
  for (let rank = 0; rank < 3; rank++) {
    const depth = middle + (rank - 1) * 4.72
    const row = a.marks[iceBeat + rank]
    const size = (a.hard ? 1.83 : 1.56) + rank * 0.125
    for (const side of [0, -1, 1]) {
      const u = side * (rank === 2 ? 5.37 : 5.14)
      const k = min(1, 13.45 / max(0.001, hypot(u, depth)))
      row.push(footprint(4, k * (u * c + depth * s), k * (depth * c - u * s), angle, size, 0))
    }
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
  if (id === 'orrery') {
    const step = i < 3 ? i : max(0, 4 - i)
    const theta = yaw + step * 0.665 * a.side
    const radius = step === 2 ? 5.75 : 7
    const X = sin(theta) * radius,
      Z = cos(theta) * radius
    if (i < 5) {
      // The first lens has its long axis across the court. On the rewind
      // the discs pull apart, leaving a narrower intersection.
      parts.push(footprint(6, X, Z, theta + (step ? 0.35 * a.side : PI / 2), 4.14, i < 3 ? 2.36 : 2.69))
      a.invert[i] = true
    } else {
      for (const d of [-2.69, 2.69])
        parts.push(footprint(4, X + d * sin(theta), Z + d * cos(theta), theta, 4.58, 0))
    }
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
  begin(g) {
    if (this.startWithTempest) {
      g.hp = g.gateHP
      this.hpGate = true
      this.idle = 0
    }
    if (g.hard && (this.startWithFlame || this.startWithOrrery)) {
      this.phase = 2
      this.encore = !!this.startWithFlame
      g.hp = g.gateHP
      this.hpGate = true
      this.idle = 0
    }
    if (g.hard && this.startWithVolley) {
      this.nextExtra = 0
      this.idle = 0.52
    }
    super.begin(g)
  }
  get curtainCall() {
    const a = this.cast
    if (a?.id === 'vesperal') return !a.skipBow && a.t >= pillarShot && a.t < tempestEnd - 0.04
    return a?.id === 'orrery' && !a.skipBow && a.t >= 16.01 && a.t < 17.94
  }
  get cueing() {
    if (this.cast?.id === 'vesperal') return portrait(this.cast.t)
    if (this.cast?.id === 'trace') return this.cast.closeup && this.cast.t < volleyReturn
    if (this.cast?.id === 'orrery') return this.cast.t < handoff
    return this.cast?.id === 'dirge' && this.cast.t < locks[0]
  }
  get airborne() {
    if (this.cast?.id === 'vesperal') return this.cast.t > 0.86 && this.cast.t < pillarEnd + 0.25
    if (this.cast?.id === 'trace') return this.cast.t > 0.5 && this.cast.t < 3.64
    if (this.cast?.id === 'orrery') return this.cast.t > 2.3 && this.cast.t < 16.78
    return this.cast?.id === 'dirge' && this.cast.t > 0.65 && this.cast.t < 17.4
  }
  get shelter() {
    const a = this.cast
    if (a?.id === 'vesperal')
      return (
        !this.cueing &&
        a.fired !== windBeat &&
        a.t >= a.tells[a.fired] &&
        !danger(a, a.fired, this.x, this.z)
      )
    if (a?.id === 'orrery') return !this.cueing && a.fired < 5 && !danger(a, a.fired, this.x, this.z)
    if (a?.id === 'dirge') return a.fired === 6 && a.marks[6].length > 0 && !danger(a, 6, this.x, this.z)
    if (a?.id === 'seam') return !!a.reflected
    return a?.id === 'witness' && !danger(a, 0, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (a?.id === 'dirge') {
      if (a.fired === 8) return 'The sky clears'
      if (a.fired === 7) return 'Leave the burning scar!'
      if (a.fired === 6) return this.shelter ? 'Hold until the flash' : 'Run into the silver scar!'
      return 'Break your stride · dodge ' + (a.fired + 1) + '/6'
    }
    if (a?.id === 'seam' && a.fired)
      return a.reflected
        ? 'Reflected · strike now'
        : a.bank
          ? 'Cross silver to reflect or dodge red'
          : 'Turn out of the cut'
    if (a?.id === 'trace')
      return a.t < volleyReturn && a.closeup
        ? 'Watch her hands'
        : 'Dodge the blasts · ' + Math.min(4, a.fired + 1) + '/4'
    if (a?.id === 'orrery') {
      if (a.fired === 6) return 'Time resumes'
      if (a.fired === 5) return 'Get clear of BOTH moons!'
      const move = a.fired < 3 ? 'Find the overlap' : 'Rewind · go back'
      return (this.shelter ? 'Hold in silver' : move) + ' · ' + (a.fired + 1) + '/5'
    }
    if (a?.id === 'witness') return this.shelter ? 'In shadow · hold here' : 'Hide behind a mirror'
    if (a?.id === 'maw' && a.fired) return 'Inside the teeth'
    if (a?.id === 'vesperal') {
      if (a.fired === a.beats.length) return 'The storm breaks'
      if (a.fired < iceBeat) return 'Dodge lightning · ' + (a.fired + 1) + '/2'
      if (a.fired < windBeat) return 'Ice swords · wave ' + (a.fired - iceBeat + 1) + '/3'
      if (a.fired === windBeat) return a.windCaught ? 'Vortex passing' : 'Sidestep the vortex!'
      if (a.fired === meteorBeat)
        return a.t < warnings[meteorBeat]
          ? 'Meteor incoming'
          : this.shelter
            ? 'Stay outside'
            : 'Run out of the blast!'
      return a.t < warnings[sealBeat]
        ? 'Prepare to return'
        : this.shelter
          ? 'Hold inside the crater'
          : 'Back into the silver crater!'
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
    if (id === 'vesperal' || id === 'seam') a.hard = g.hard
    if (id === 'vesperal') {
      a.invert[sealBeat] = true
    } else if (id === 'orrery') lock(this, a, 0)
    else if (id === 'trace') {
      // The portrait plays once per fight. On recasts the player keeps
      // control throughout the windup, even while attacking up close.
      a.closeup = !this.seenVolley
      this.seenVolley = true
      this.nextExtra = this.serial + 3
      a.locked = 0
    } else if (id === 'dirge') a.locked = 0
    else
      for (let j = 0; j < b.beats.length; j++) if (!j || (id !== 'hex' && id !== 'seam')) lock(this, a, j)
    if (b.ultimate) {
      if (id === 'vesperal') g.emit('hush', true)
      if (id === 'orrery') {
        if (!this.encore) this.ultCycle = 0
        this.encore = true
      } else {
        const next = id === 'vesperal' ? 2 : 3
        if (next > this.phase) {
          this.phase = next
          this.ultCycle = 0
        }
      }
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
    if (this.cast?.id === 'trace' && !this.cast.closeup && this.cast.t < 1.22) {
      this.cast.yaw = turn(this.cast.yaw, atan2(g.x, g.z), 1 - Math.exp(-8 * dt))
      this.yaw = turn(this.yaw, this.cast.yaw, 1 - Math.exp(-9 * dt))
    } else if (!this.cast || this.cast.t < 0.36)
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
      let repeat
      if (this.hpGate) id = this.phase === 1 ? 'vesperal' : g.hard && !this.encore ? 'orrery' : last
      else if (g.hard && this.serial >= this.nextExtra) {
        id = 'trace'
        extra = true
      } else if ((repeat = this.repeatUlt(g, 'vesperal', last, 'orrery'))) id = repeat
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
    if (a.id === 'vesperal') {
      if (prev < warnings[0] && a.t >= warnings[0]) stormAim(this, a, 0)
      if (prev < warnings[1] && a.t >= warnings[1]) stormAim(this, a, 1)
      // Form the blades above the hand during the portrait. The player
      // is still held here, then has the full visible warning to move.
      if (prev < 4.04 && a.t >= 4.04) stormAim(this, a, iceBeat)
      if (prev < warnings[windBeat] && a.t >= warnings[windBeat]) {
        aimWind(a, this.ox, this.oz, this.x, this.z)
        a.marks[windBeat].push(footprint(4, a.track.x, a.track.z, a.yaw, a.hard ? 1.94 : 1.64, 0))
      }
      if (a.track && prev < a.beats[windBeat]) {
        const foot = a.marks[windBeat][0]
        if (advanceWind(a, foot, this.x, this.z, prev)) {
          const life = this.life
          this.wound(g, a.powers[windBeat], true)
          if (this.life < life) cue(g, 'vt_grind', 0.79)
          if (!this.life) return
        }
      }
    }
    if (a.id === 'dirge') {
      while (a.locked < locks.length && a.t >= locks[a.locked]) lance(this, a, g, a.locked++)
    }
    if (a.id === 'trace') {
      while (a.locked < volleyRelease.length && a.t >= volleyRelease[a.locked])
        volley(this, a, a.locked++)
    }
    if (a.id === 'hex' && prev < 0.9 && a.t >= 0.9) lock(this, a, 1)
    if (a.id === 'hex' && prev < 1.7 && a.t >= 1.7) lock(this, a, 2)
    if (a.id === 'seam' && a.fired === 1 && a.bank && !a.reflected && prev < a.beats[1])
      crossMirror(this, a, g)
    for (const [mark, name, rate] of a.wind) if (prev < mark && a.t >= mark) cue(g, name, 0.56, rate)
    while (a.fired < a.beats.length && a.t >= a.beats[a.fired]) {
      const i = a.fired++
      if (a.id === 'vesperal' && i === windBeat) {
        // The storm remembers the player's actual position, even on a miss.
        // Never re-aim during the cut. The cooled impact becomes cover.
        a.marks[meteorBeat].push(footprint(4, this.x, this.z, a.yaw, a.hard ? 4.84 : 4.38, 0))
        a.marks[sealBeat].push(footprint(4, this.x, this.z, a.yaw, a.hard ? 3.16 : 3.68, 0))
      }
      if (a.id === 'orrery' && !i) {
        // Liora chooses which way the mechanism runs with her first step.
        // A dead zone at the centre keeps tiny joystick drift out of the choice.
        const flank = this.x * cos(a.yaw) - this.z * sin(a.yaw)
        if (abs(flank) > 0.32) a.side = Math.sign(flank)
        for (let j = 1; j < a.beats.length; j++) lock(this, a, j)
      }
      if (a.id === 'seam' && i === 0) catchShadow(this, a, g)
      if (a.reflected && i === 1) {
        this.poise = max(0, this.poise - 3400)
        this.hitAt = this.clock
        cue(g, 'shard', 0.68, 0.81)
      }
      g.emit('accent', { a, i })
      cue(
        g,
        a.hits?.[i] ?? a.hit,
        a.ultimate ? 0.86 : 0.72,
        a.rates?.[i] ?? [1, 1.13, 0.79][i],
        a.id === 'orrery' ? (i === 5 ? 0 : 0.18 * a.side * (i < 3 ? 1 : -1)) : i % 2 ? 0.21 : -0.21,
      )
      if (a.id === 'witness') cue(g, 'shard', 0.56, 0.67 + i * 0.2)
      if (!(a.id === 'vesperal' && i === windBeat) && danger(a, i, this.x, this.z))
        this.wound(
          g,
          a.powers?.[i] ?? (i && a.finalPower ? a.finalPower : a.power),
          !a.ultimate || (a.id === 'vesperal' && !a.invert[i]),
        )
      if (!this.life) return
    }
    if (a.t >= a.length) {
      if (a.id === 'vesperal') g.emit('hush', false)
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
