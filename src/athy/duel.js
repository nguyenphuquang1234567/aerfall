import { lastPage } from './lastPage.js'
import { inComb, inPlume, pinNote, lockPlume, lastNote } from './keepsake.js'
import { BossRift, Theatre, rim } from '../rift/duel.js'
import { smooth, turn } from '../combat.js'
const { sin, cos, atan2, hypot, exp, abs, min, max, PI } = Math
// Each strike supplies the simulation marker, damage, transient and camera impulse.
// Secondary voices use the same crossing clock even when a player cast stops time.
function phrase(name, length, cd, strikes, notes, prologue = 0) {
  return {
    name,
    length,
    cd,
    strikes,
    notes,
    prologue,
    ultimate: !!prologue,
    beats: strikes.map((h) => h[0]),
    forces: strikes.map((h) => h[3]),
  }
}
export const moves = {
  foil: phrase(
    "A Queen's Gambit",
    4.61,
    7,
    [
      [1.18, 2160, 'fleche', 0.42],
      [2.55, 2510, 'fleche', 0.54],
      [3.68, 3390, 'riposte', 0.8],
    ],
    [
      [0, 'draw', 0.65],
      [0.39, 'heel', 0.52],
      [0.76, 'lace', 0.52, 1.16, -0.6],
      [0.824, 'launch', 0.84, 1.09, -0.43],
      [1.18, 'heel', 0.76, 0.83],
      [1.57, 'heel', 0.5, 1.08],
      [2.11, 'lace', 0.56, 1.19, 0.6],
      [2.226, 'launch', 0.82, 1.22, 0.47],
      [2.55, 'heel', 0.71, 0.78],
      [3.06, 'draw', 0.46, 1.5],
      [3.52, 'fleche', 0.73, 0.73],
      [3.69, 'coda', 0.37, 1.32],
      [4.15, 'heel', 0.61],
    ],
  ),
  rose: phrase(
    'Garden of Spite',
    4.96,
    9,
    [
      [1.12, 2140, 'thorn', 0.32],
      [1.99, 2250, 'thorn', 0.37],
      [2.77, 2590, 'thorn', 0.43],
      [3.93, 3920, 'briar', 0.87],
    ],
    [
      [0, 'bud', 0.75],
      [0.29, 'thorn', 0.42, 1.07],
      [0.92, 'bud', 0.63, 1.11],
      [1.78, 'bud', 0.64, 1.31],
      [2.56, 'bud', 0.65, 1.57],
      [2.91, 'tear', 0.31, 1.45],
      [3.56, 'lace', 0.64],
      [3.94, 'shatter', 0.51, 0.86],
      [4.2, 'harp', 0.35, 1.28],
    ],
  ),
  well: phrase(
    "The Emperor's Blood",
    5.03,
    10,
    [
      [1.76, 2950, 'crush', 0.64],
      [3.01, 3480, 'nova', 0.86],
      [4.06, 3770, 'crush', 0.91],
    ],
    [
      [0, 'void', 0.64],
      [0.5, 'heart', 0.68],
      [1.26, 'heart', 0.85, 1.26],
      [1.77, 'anvil', 0.49, 0.61],
      [2.09, 'prism', 0.54, 1.27],
      [2.92, 'shatter', 0.52, 0.87],
      [3.27, 'void', 0.42, 1.75],
      [4.065, 'briar', 0.53, 0.74],
      [4.34, 'lace', 0.43, 0.87],
    ],
  ),
  moth: phrase(
    'Silkwing Rebellion',
    4.45,
    8,
    [
      [1.37, 2450, 'quill', 0.47],
      [2.43, 2970, 'quill', 0.6],
      [3.49, 3450, 'shatter', 0.82],
    ],
    [
      [0, 'cry', 0.49, 1.19],
      [0.19, 'wing', 0.65, 1.15],
      [1.34, 'fleche', 0.69, 0.82, -0.6],
      [1.65, 'wing', 0.64, 1.32],
      [2.44, 'riposte', 0.5, 1.46, 0.64],
      [2.7, 'wing', 0.74, 1.08],
      [3.52, 'nova', 0.48, 1.31],
      [3.85, 'harp', 0.3, 1.68],
    ],
  ),
  waltz: phrase(
    'Wind-Up Waltz',
    6.09,
    12,
    [
      [1.46, 2180, 'comb', 0.42],
      [2.68, 2450, 'comb', 0.49],
      [3.9, 2640, 'comb', 0.62],
      [5.12, 3120, 'comb', 0.87],
    ],
    [
      [0, 'wind', 0.83, 1.24],
      [0.38, 'ratchet', 0.66],
      [1.43, 'plume', 0.38, 0.92, -0.47],
      [2.28, 'wind', 0.68, 1.61, 0.46],
      [2.66, 'plume', 0.44, 0.84, 0.47],
      [2.93, 'ratchet', 0.75, 1.1],
      [3.87, 'plume', 0.52, 0.74, -0.36],
      [4.71, 'reverse', 0.58, 3.2],
      [5.12, 'plume', 0.68, 0.67],
      [5.14, 'chime', 0.48, 1.33],
    ],
  ),
  swan: phrase(
    'The Name He Forgot',
    17.32,
    54,
    [
      [5.22, 2010, 'plume', 0.43],
      [6.5, 2220, 'plume', 0.51],
      [7.78, 2430, 'plume', 0.62],
      [10.46, 2840, 'wake', 0.66],
      [12.25, 3170, 'wake', 0.76],
      [lastNote, 6420, 'breakwater', 1.37],
    ],
    [
      [0, 'lullaby', 0.63],
      [0.05, 'wind', 0.67, 0.98],
      [1.21, 'unfurl', 0.82, 0.81],
      [1.76, 'wake', 0.71, 0.78],
      [2.43, 'chime', 0.38, 1.21],
      [4.69, 'unfurl', 0.51, 1.57, -0.46],
      [5.96, 'unfurl', 0.58, 1.39, 0.46],
      [7.23, 'unfurl', 0.62, 1.21],
      [7.39, 'reverse', 0.72, 1.26],
      [8.49, 'ratchet', 0.7, 0.68],
      [8.74, 'unfurl', 0.88, 0.67],
      [9.32, 'reverse', 0.52, 1.22, 0.43],
      [11.1, 'reverse', 0.56, 1.22, -0.43],
      [12.53, 'unfurl', 0.69, 0.69],
      [12.65, 'reverse', 0.88, 0.99],
      [lastNote, 'unfurl', 0.62, 0.62],
      [14.41, 'remember', 0.7],
      [15.97, 'wind', 0.32, 0.92],
    ],
    3.72,
  ),
  palace: phrase(
    'The Inverted Palace',
    18.19,
    48,
    [
      [5.56, 2650, 'masonry', 0.57],
      [7.13, 2830, 'masonry', 0.62],
      [8.57, 3070, 'masonry', 0.69],
      [10.94, 3390, 'prism', 0.68],
      [13.13, 3890, 'prism', 0.78],
      [15.28, 7790, 'coda', 1.24],
    ],
    [
      [0, 'palace', 0.62],
      [0.08, 'invert', 0.77],
      [1.15, 'harp', 0.48, 0.88],
      [2.21, 'toll', 0.67, 1.29],
      [4.76, 'iron', 0.55, 1.27, -0.51],
      [5.29, 'launch', 0.59, 0.79],
      [6.33, 'iron', 0.52, 1.44, 0.51],
      [6.88, 'launch', 0.61, 0.89],
      [7.77, 'iron', 0.57, 1.53],
      [8.32, 'launch', 0.63, 0.94],
      [8.82, 'choir', 0.52, 1.31],
      [10.68, 'quill', 0.71, 0.9, -0.4],
      [10.95, 'crush', 0.64, 0.96],
      [11.47, 'choir', 0.58, 1.49],
      [12.91, 'quill', 0.76, 1.14, 0.4],
      [13.14, 'crush', 0.68, 0.83],
      [13.37, 'invert', 0.88, 1.11],
      [13.61, 'choir', 0.79, 0.87],
      [15.28, 'prism', 0.92, 0.73],
      [15.29, 'masonry', 0.93, 0.72],
      [15.36, 'nova', 0.64, 0.86],
      [16.02, 'harp', 0.52, 0.86],
    ],
    3.59,
  ),
  verdict: phrase(
    'The Execution That Never Was',
    20.64,
    56,
    [
      [6.95, 3320, 'anvil', 0.72],
      [9.95, 3610, 'anvil', 0.77],
      [12.95, 3930, 'anvil', 0.84],
      [14.91, 4190, 'briar', 0.87],
      [17.05, 10200, 'end', 1.34],
    ],
    [
      [0, 'decree', 0.55],
      [0.09, 'toll', 0.68, 0.89],
      [1.37, 'iron', 0.71],
      [2.01, 'tear', 0.67, 0.92],
      [2.92, 'toll', 0.64, 0.73],
      [4.16, 'draw', 0.61, 0.72],
      [5.84, 'iron', 0.66, 1.36],
      [6.73, 'fleche', 0.76, 0.58],
      [6.95, 'fracture', 0.65, 0.77],
      [8.83, 'iron', 0.66, 1.42],
      [9.73, 'fleche', 0.72, 0.67],
      [9.95, 'fracture', 0.66, 0.81],
      [11.86, 'iron', 0.68, 1.58],
      [12.73, 'fleche', 0.76, 0.71],
      [12.95, 'fracture', 0.73, 0.84],
      [13.31, 'tear', 0.74, 1.42],
      [14.91, 'fracture', 0.74, 0.71],
      [14.92, 'toll', 0.57, 1.29],
      [15.39, 'heart', 0.77, 0.95],
      [16.03, 'heart', 0.98, 1.17],
      [16.44, 'draw', 0.75, 1.2],
      [17.05, 'shatter', 0.95, 0.62],
      [17.12, 'coda', 0.79, 0.72],
      [17.92, 'dawn', 0.58],
    ],
    3.63,
  ),
}
export const clips =
  'court enter depart draw fleche riposte lace heel thorn bud briar void crush nova cry wing quill palace harp invert masonry prism choir fracture launch shatter coda decree iron anvil toll tear heart end dawn wind comb ratchet lullaby unfurl wake plume reverse chime breakwater remember spray impact'
    .split(' ')
    .map((n) => 'at_' + n)
const cue = (g, k, v = 0.65, rate = 1, pan = 0) => g.emit('cue', ['at_' + k, v, rate, pan])
const ordinary = ['foil', 'rose', 'well', 'moth']
const hardOrdinary = [...ordinary, 'waltz']
export const lockLead = 0.84,
  sealRadius = 2.28,
  cutRadius = 3.09,
  clashStart = 16.5,
  clashEnd = 17.05
export const sideAt = (a, i) => a.side * (i % 2 ? -1 : 1)
// Intersection of the forward ray with the arena. Radially clamping the
// endpoint would bend a diagonal charge away from its own warning stripe.
export const foilWidth = 1.61,
  launchTime = 0.35
export function thrustRange(x, z, s, c, dist) {
  const projection = x * s + z * c
  const edge = Math.sqrt(max(0, projection * projection + 13.43 ** 2 - x * x - z * z)) - projection
  return max(0, min(dist + 3.1, edge))
}
export const towerLock = 0.8,
  towerRadius = 2.68,
  shadowStart = 0.84,
  shadowEnd = 8.8
export function coverWidth(i) {
  return 1.81 - (i - 3) * 0.18
}
// Reserve space for the player behind each buttress. Stacked baits
// fan apart so one falling spire can never bury an earlier one.
export function buttress(a, i, x, z, out) {
  out.x = x
  out.z = z
  const yaw = a.yaw + a.side * (i === 0 ? 0.96 : i === 1 ? -0.96 : 0.12)
  for (let j = 0; j < 5; j++) {
    bound(out, 6.6)
    for (let k = 0; k < i; k++) {
      const p = a.spots[k],
        dx = out.x - p.x,
        dz = out.z - p.z,
        r = hypot(dx, dz)
      if (r >= 2.32) continue
      out.x = p.x + 2.32 * (r < 0.1 ? sin(yaw) : dx / r)
      out.z = p.z + 2.32 * (r < 0.1 ? cos(yaw) : dz / r)
    }
  }
  bound(out, 7)
  out.s = sin(yaw)
  out.c = cos(yaw)
  return out
}
export function measure(a, i) {
  return [4.75, 3.18, 5.03][i]
}
export function opening(a, i) {
  return a.yaw + sideAt(a, i) * [0.78, 0.85, 0.69][i]
}
export function near(a, x, z) {
  let out = -1
  for (let h = 0; h < 3; h++) {
    const p = a.seals[h]
    if (!p.cut && hypot(x - p.x, z - p.z) <= sealRadius) out = h
  }
  return out
}
export function local(a, u, v) {
  return { x: a.x + u * a.c + v * a.s, z: a.z - u * a.s + v * a.c }
}
function bound(p, r = rim - 0.12) {
  const k = min(1, r / max(0.001, hypot(p.x, p.z)))
  p.x *= k
  p.z *= k
  return p
}
export function danger(a, i, x, z) {
  const p = a.spots[i],
    rx = x - a.x,
    rz = z - a.z,
    d = hypot(rx, rz),
    along = p ? (x - p.x) * p.s + (z - p.z) * p.c : 0
  switch (a.id) {
    case 'waltz':
      return inComb(a, i, x, z)
    case 'swan':
      return inPlume(a, i, x, z)
    case 'foil':
      if (!p) return false
      if (i === 2) return hypot(x - p.x, z - p.z) < 5.12
      return abs((x - p.x) * p.c - (z - p.z) * p.s) < foilWidth && along >= -1.26 && along <= p.range
    case 'rose':
      if (i === 3) return a.spots.some((p) => hypot(x - p.x, z - p.z) < 4.29)
      return !!p && hypot(x - p.x, z - p.z) < 2.32
    case 'well':
      return i === 1 ? d > measure(a, i) : d < measure(a, i)
    case 'moth':
      return cos(atan2(rx, rz) - opening(a, i)) < cos(0.55)
    case 'palace': {
      const tower = a.spots[i % 3]
      if (!tower) return false
      const dx = x - tower.x,
        dz = z - tower.z
      if (i < 3) return hypot(dx, dz) < towerRadius
      const depth = dx * tower.s + dz * tower.c
      return depth < shadowStart || depth > shadowEnd || abs(dx * tower.c - dz * tower.s) > coverWidth(i)
    }
    case 'verdict':
      if (i < 3) return !!p && hypot(x - p.x, z - p.z) < cutRadius
      if (i === 3) return d < 5.62
      return a.broken < 2 || !a.deflected
  }
}
function aim(f, g, a) {
  const i = a.fired
  const rem = a.beats[i] - a.t
  if (i >= a.beats.length) return
  if (a.id === 'foil') {
    if (!a.spots[i] && rem <= (i === 2 ? 0.64 : 0.83)) {
      const yaw = atan2(g.x, g.z),
        s = sin(yaw),
        c = cos(yaw)
      const range = thrustRange(f.ox, f.oz, s, c, g.distance)
      const end = { x: f.ox + s * range, z: f.oz + c * range }
      a.spots.push({ x: f.ox, z: f.oz, s, c, yaw, end, range })
    }
    const p = a.spots[i]
    if (p && i < 2) {
      const k = smooth(-launchTime, 0, -rem)
      f.move(g, p.x + (p.end.x - p.x) * k, p.z + (p.end.z - p.z) * k)
    }
    // Land before turning. Lead the return with the head, then step
    // through the line. Never flip by pi in one simulation tick.
    const age = i ? a.t - a.beats[i - 1] : 1
    const target = p?.yaw ?? atan2(g.x, g.z)
    if (age > 0.12) f.face(target, f.dt, 8.7)
  } else if (a.id === 'swan' && i < 3 && !a.spots[i] && rem <= lockPlume) {
    pinNote(a, i, f.x, f.z)
    cue(g, 'wind', 0.5, 2.28, (i - 1) * 0.42)
  } else if (a.id === 'palace' && i < 3 && !a.spots[i] && rem <= towerLock) {
    a.spots.push(buttress(a, i, f.x, f.z, {}))
    cue(g, 'bud', 0.48, 1.27 + i * 0.12)
  } else if (a.id === 'rose' && i < 3 && !a.spots[i] && rem <= 0.66) {
    const lead = i === 1 ? 0.25 : 0.075
    a.spots.push(bound({ x: f.x + g.vx * lead, z: f.z + g.vz * lead }))
  } else if (a.id === 'well' && i !== 1 && rem > 0.092) {
    const strength = i === 0 ? 1.96 : 1.43
    const k = ((strength * f.dt) / max(0.1, g.distance)) * smooth(0.3, 1.2, g.distance)
    g.x *= 1 - k
    g.z *= 1 - k
    f.resolve(g)
  } else if (a.id === 'verdict' && i < 3 && !a.spots[i] && rem <= lockLead) {
    const h = near(a, f.x, f.z)
    a.spots.push({ x: f.x, z: f.z, h })
    cue(g, h < 0 ? 'draw' : 'bud', 0.87, h < 0 ? 0.69 : 1.5)
  }
}
class Court extends Theatre {
  athy = true
  sounds = { enter: 'at_enter', win: 'at_depart', lost: 'at_toll', perfect: 'at_riposte' }
  introScore = [
    [0.71, 'at_heel', 0.59],
    [1.83, 'at_draw', 0.45],
    [3.12, 'at_lace', 0.69],
    [4.14, 'at_heel', 0.6],
    [5.05, 'at_harp', 0.61],
    [7.12, 'at_iron', 0.52],
  ]
  idle = 0.76
  readyAt = { foil: 0, rose: 0, well: 0, moth: 0, waltz: 0, swan: 0, palace: 0, verdict: 0 }
  lastUse = { foil: -2, rose: -1, well: 0, moth: 0, waltz: -7 }
  begin(g) {
    if (g.hard && this.startWithSwan) {
      this.phase = 2
      g.hp = g.gateHP
      this.hpGate = true
    }
    super.begin(g)
  }
  face(target, dt, rate) {
    const delta = turn(this.yaw, target, 1) - this.yaw
    if (abs(delta) < 0.00012) {
      this.yaw += delta
      return
    }
    const maxStep = dt * rate
    this.yaw += max(-maxStep, min(maxStep, delta * (1 - exp(-dt * 12))))
  }
  // Keep the player's footing during the two crossing thrusts. The ordinary
  // contact radius would otherwise shove them along with the moving boss.
  resolve(g) {
    const a = this.cast
    if (a?.id === 'foil' && a.fired < 2 && a.beats[a.fired] - a.t < launchTime + 0.07) {
      this.x = g.x + this.ox
      this.z = g.z + this.oz
      bound(this, rim)
      g.x = this.x - this.ox
      g.z = this.z - this.oz
    } else super.resolve(g)
  }
  end(g, win) {
    const a = this.cast
    // Finish showing a lethal climax. lastStroke cannot schedule extra hits.
    if (!win && a?.ultimate && a.fired === a.beats.length) this.lastStroke = { ...a, release: a.t }
    super.end(g, win)
  }
  get cueing() {
    return !!this.cast?.ultimate && this.cast.t < this.cast.prologue
  }
  get shelter() {
    const a = this.cast
    if (!a || a.fired >= a.beats.length) return false
    if (a.id === 'verdict' && a.fired < 3 && !a.spots[a.fired]) return near(a, this.x, this.z) >= 0
    if (
      ((a.id === 'palace' || a.id === 'swan') && a.fired < 3 && !a.spots[a.fired]) ||
      ((a.id === 'foil' || (a.id === 'rose' && a.fired < 3)) && !a.spots[a.fired])
    )
      return false
    return !danger(a, a.fired, this.x, this.z)
  }
  get hint() {
    const a = this.cast
    if (!a) return this.hpGate ? 'The sky is breaking' : ''
    const i = a.fired
    if (i === a.beats.length) return a.id === 'verdict' && a.deflected ? 'Fate overturned' : 'Strike now'
    switch (a.id) {
      case 'waltz':
        return ['Between the teeth', 'Change lanes', 'Quarter turn · Find the gap', 'One last step'][i]
      case 'swan':
        if (i < 3)
          return (
            (a.spots[i] ? 'Locked · Leave the feather' : 'Place a feather') + '  ·  ' + (i + 1) + '/3'
          )
        return (this.shelter ? 'Hold the blue feather' : 'Rewind · Enter blue') + '  ·  ' + (6 - i)
      case 'foil':
        return ['Sidestep her thrust', 'Watch her return', 'Escape the sweep'][i]
      case 'rose':
        return i < 3 ? 'Keep moving · ' + (i + 1) + ' / 3' : 'Clear all three blooms'
      case 'well':
        return ['Fight the pull · Run out', 'Inside her reach', 'Get out again'][i]
      case 'moth':
        return 'Turn into the open fan'
      case 'palace':
        return i < 3
          ? a.spots[i]
            ? 'Locked · Clear the fall'
            : 'Place a tower · Stay close'
          : i === 5
            ? 'Last cover · Hold the blue shadow'
            : 'Hide behind the lit tower'
      case 'verdict': {
        if (i < 3)
          return (
            (a.spots[i]
              ? 'Locked · Get out'
              : a.broken >= 2
                ? 'Lure the last sword'
                : near(a, this.x, this.z) >= 0
                  ? 'Hold until the click'
                  : 'Stand on a gold clasp') +
            '  ·  ' +
            min(a.broken, 2) +
            '/2'
          )
        if (i === 3) return 'Out of the fracture'
        if (a.broken < 2) return 'The chains held'
        if (a.deflected) return 'Fate overturned'
        if (a.attempted) return 'Too early'
        return a.t >= clashStart ? 'Attack NOW' : 'Wait for the flash'
      }
    }
  }
  select(g) {
    if (this.hpGate) return this.phase === 1 ? 'palace' : g.hard && !this.encore ? 'swan' : 'verdict'
    if (this.index >= 6 && this.phase > 1) {
      const id =
        g.hard && this.encore && this.previousUlt === 'palace'
          ? 'swan'
          : this.phase === 3 && this.previousUlt !== 'verdict'
            ? 'verdict'
            : 'palace'
      if (this.clock >= this.readyAt[id]) return id
    }
    let best = -Infinity,
      choice = null
    for (const id of g.hard ? hardOrdinary : ordinary) {
      if (this.clock < this.readyAt[id] || this.previous === id) continue
      let v = (this.serial - this.lastUse[id]) * 0.96
      if (id === 'waltz' && !g.action) v += 1.56
      if (id === 'foil' && g.distance < 4.2) v += 3.81
      if (id === 'rose' && (hypot(g.vx, g.vz) > 3 || g.distance > 7.2)) v += 3.94
      if (id === 'well' && g.action && g.action.id !== 'dash') v += 4.82
      if (id === 'moth' && (g.action?.id === 'dash' || (g.distance >= 4.2 && g.distance < 7.2))) v += 3.49
      if (v > best) {
        best = v
        choice = id
      }
    }
    return choice
  }
  approach(g, id) {
    const sign = this.serial % 2 ? 1 : -1,
      yaw = atan2(g.x, g.z) + 0.76 * sign
    const dest = moves[id].ultimate
      ? { x: 0, z: 0 }
      : bound({ x: this.x - sin(yaw) * 4.04, z: this.z - cos(yaw) * 4.04 }, rim - 5.25)
    const dx = dest.x - this.ox,
      dz = dest.z - this.oz
    if (hypot(dx, dz) < 0.04) {
      this.move(g, dest.x, dest.z)
      this.conduct(g, id)
      return
    }
    this.flightPlan = {
      id,
      t: 0,
      start: this.yaw,
      x: this.ox,
      z: this.oz,
      dx,
      dz,
      sign,
      span: min(1.32, 0.66 + 0.052 * hypot(dx, dz)),
    }
    cue(g, 'lace', 0.58)
  }
  conduct(g, id) {
    const yaw = atan2(g.x, g.z)
    const a = (this.cast = {
      ...moves[id],
      id,
      serial: ++this.serial,
      t: 0,
      x: this.ox,
      z: this.oz,
      yaw,
      c: cos(yaw),
      s: sin(yaw),
      side: this.serial % 2 === 0 ? 1 : -1,
      fired: 0,
      spots: [],
      saved: 0,
      broken: 0,
    })
    this.readyAt[id] = this.clock + a.cd
    if (a.ultimate) {
      if (id === 'swan') this.encore = true
      this.phase = max(this.phase, id === 'verdict' ? 3 : 2)
      this.index = 0
      this.previousUlt = id
      this.hpGate = false
      this.poise = 10300
      g.emit('hush', true)
    } else {
      this.previous = id
      this.index++
      this.lastUse[id] = this.serial
    }
    if (id === 'verdict') a.seals = [local(a, -4.15, 3.42), local(a, 4.15, 3.42), local(a, 0, -4.68)]
    cue(g, ...a.notes[0].slice(1))
  }
  step(g, dt) {
    this.dt = dt
    this.clock += dt
    this.hpGate = this.phase < 3 && g.hp <= g.gateHP
    const p = this.flightPlan
    if (p) {
      const prev = p.t / p.span,
        u = (p.t += dt) / p.span,
        k = smooth(0.21, 0.81, u)
      const bend = sin(PI * k) * p.sign * 0.19
      this.move(g, p.x + p.dx * k - p.dz * bend, p.z + p.dz * k + p.dx * bend)
      this.faceInFlight(g, smooth(0.08, 0.91, u))
      if (prev < 0.8 && u >= 0.8) cue(g, 'heel', 0.71, 0.93)
      if (u >= 1) {
        this.flightPlan = null
        if (this.hpGate && !moves[p.id].ultimate) this.approach(g, this.select(g))
        else this.conduct(g, p.id)
      }
      return
    }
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
      cue(g, 'shatter', 0.71, 0.79)
      g.emit('broken')
      return
    }
    if (!this.cast) {
      this.face(atan2(g.x, g.z), dt, 5.9)
      this.idle -= dt
      if (this.idle > 0 && !this.hpGate) return
      const id = this.select(g)
      if (!id) return
      if (moves[id].ultimate || g.distance > 10 || hypot(this.ox, this.oz) > 8.58 || this.index % 3 === 2)
        this.approach(g, id)
      else this.conduct(g, id)
      return
    }
    const a = this.cast,
      before = a.t
    a.t += dt
    if (a.id !== 'foil') this.face(a.yaw, dt, 6.5)
    aim(this, g, a)
    for (const note of a.notes)
      if (before < note[0] && a.t >= note[0]) cue(g, note[1], note[2], note[3], note[4])
    const i = a.fired
    if (a.t >= a.beats[i]) {
      const [, damage, sound] = a.strikes[i]
      if (a.id === 'swan') {
        // Play the same three notes backwards, regardless of hitstop.
        const j = i < 3 ? i : 5 - i
        cue(g, 'chime', i < 3 ? 0.48 : 0.68, [0.8, 1, 1.2][j], (j - 1) * 0.44)
      }
      if (a.id === 'verdict' && i < 3) {
        const m = a.spots[i]
        if (m.h >= 0 && !a.seals[m.h].cut) {
          a.seals[m.h].cut = a.t
          a.broken++
          cue(g, 'shatter', 0.78, 1.2)
          cue(g, 'harp', 0.55, 1.4)
        }
      }
      a.fired++
      cue(g, sound, 0.76, 1 + 0.043 * i)
      g.emit('accent', { a, i })
      if (danger(a, i, this.x, this.z)) {
        const life = this.life
        this.wound(g, damage, !a.ultimate || i < 3)
        if (this.life < life) g.stop = max(g.stop, a.ultimate ? 0.071 : 0.045)
        if (!this.life) return
      } else a.saved++
    }
    if (a.t >= a.length) {
      if (a.ultimate) {
        g.emit('hush', false)
        const opens = !g.hard || a.id === 'verdict'
        if (opens && (a.deflected || a.saved === a.beats.length) && !this.hpGate) {
          this.open = 2.75
          g.emit('broken')
        }
      }
      this.cast = null
      this.idle = a.ultimate ? 0.33 : [0.38, 0.21, 0.09][this.phase - 1]
    }
  }
}
export class Athanasia extends BossRift {
  constructor(emit, kit) {
    super(emit, kit, new Court())
  }
  setHard(hard) {
    if (this.field && this.field.state !== 'ready') return
    this.hard = !!hard
    this.hp = this.maxLife = hard ? 201000 : 134000
  }
  tick(dt, x, z, auto) {
    const { state, result } = this.field
    if (state === 'won' && result < lastPage.at(-1)[0]) {
      for (const [at, key, gain, rate, pan] of lastPage)
        if (result < at && result + dt >= at) cue(this, key, gain, rate, pan)
    }
    const a = this.field.cast
    if (a?.id === 'swan' && a.t >= lastNote && (x || z || auto || this.action)) a.leavePortrait ??= a.t
    if (a?.id === 'verdict' && a.t >= 15.25 && a.t < clashEnd) {
      this.next = null
      auto = false
    }
    return super.tick(dt, x, z, auto)
  }
  press(key) {
    const a = this.field.cast
    // A fresh input by any weapon is a clash. Held attacks cannot auto-parry.
    if (a?.id === 'verdict' && a.t >= 15.34 && a.t < clashEnd) {
      if (key === 'attack' && a.broken >= 2 && !a.attempted) {
        a.attempted = a.t
        if (a.t >= clashStart) {
          a.deflected = a.t
          super.press('attack')
          cue(this, 'riposte', 0.84, 0.71)
          this.emit('clash', { a, i: 0 })
        } else cue(this, 'heel', 0.76, 0.69)
      }
      return
    }
    super.press(key)
  }
  damage(power, action) {
    const a = this.field.cast
    if (a?.ultimate && a.t < a.length - 0.18) power = min(power, max(0, this.hp - 1))
    return super.damage(power, action)
  }
}
