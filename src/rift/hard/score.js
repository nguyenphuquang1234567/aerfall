// Each pair supplements its boss's regular attack deck. Beat indices are
// shared by combat, the material displaying the next threat and the score.
export const pendulumHalfWidth = 1.72
export const knotRadius = 2.06,
  knotWidth = 3.7
export const hardMoves = {
  cadence: {
    name: 'Counterpoint',
    beats: [1.24, 2.34],
    length: 3.28,
    damage: [1840, 2090],
    calls: ['Between the open fans', 'Step out of the centre'],
  },
  requiem: {
    name: 'Requiem of Tides',
    ultimate: true,
    beats: [2.55, 4.51, 6.46],
    length: 8,
    damage: [2580, 2580, 5340],
    calls: [
      'Catch a chord on the jade stave',
      'Second chord · follow the jade',
      'No chord · dash on the downbeat',
    ],
  },
  pendulum: {
    name: 'Pendulum Waltz',
    beats: [1.36, 2.62],
    length: 3.58,
    damage: [2150, 2260],
    calls: ['Sidestep the pendulum', 'New swing · leave the stripe'],
  },
  hourglass: {
    name: 'The Hour in Bloom',
    ultimate: true,
    beats: [2.54, 4.27, 6.08],
    length: 7.65,
    damage: [2820, 2920, 3970],
    calls: ['Find the outer jade ring', 'Reverse · move inward', 'Bloom · move outward'],
  },
  knot: {
    name: 'Scarlet Knot',
    beats: [1.34, 2.55],
    length: 3.46,
    damage: [1920, 2350],
    calls: ['Escape the triangle', 'Back inside or beyond the threads'],
  },
  moonfall: {
    name: 'Burial of the Moon',
    ultimate: true,
    beats: [2.24, 3.67, 5.02, 6.66],
    length: 8.24,
    damage: [2380, 2380, 2460, 3990],
    calls: [
      'Cross to the jade half',
      'Reverse · cross the divide',
      'Turn · find the uncut half',
      'Leave both fault lines',
    ],
  },
  starpost: {
    name: 'Star Post',
    beats: [1.32, 2.57],
    length: 3.54,
    damage: [1820, 2120],
    calls: ['Slip between the star points', 'Turn to the next gap'],
  },
  mosaic: {
    name: 'A Sky in Pieces',
    ultimate: true,
    beats: [2.61, 4.14, 5.63, 7.28],
    length: 8.72,
    damage: [2110, 2250, 2360, 3920],
    calls: ['Stand on mint tiles', 'Swap tiles', 'Swap again', 'Stand in the jade cross'],
  },
}
const pairs = [
  ['cadence', 'requiem'],
  ['pendulum', 'hourglass'],
  ['knot', 'moonfall'],
  ['starpost', 'mosaic'],
]
export function repertoire(f) {
  return pairs[f.folio ? 3 : f.sayo ? 2 : f.clockrose ? 1 : 0]
}
const { sin, cos, abs, hypot, atan2, max, min, PI, floor } = Math
export const bloomRadii = [9, 4, 8.5]
export const cutAngles = [0, PI, PI / 2, PI / 4]
export function stave(v, i) {
  return (i ? -1 : 1) * (2.25 + 2.15 * sin(0.34 * v))
}
export function tileParity(u, v, i) {
  return (floor(u / 4) + floor(v / 4) + i) & 1
}
// Negative inside the warning. Stage coordinates are independent of the
// camera and boss-relative world rebasing. See ground.js for the same SDF.
export function threat(a, i, x, z) {
  const p = a.marks[i],
    dx = x - p.x,
    dz = z - p.z
  const u = dx * cos(p.yaw) - dz * sin(p.yaw),
    v = dx * sin(p.yaw) + dz * cos(p.yaw)
  const r = hypot(u, v)
  switch (a.id) {
    case 'cadence':
      return i
        ? max(abs(u) - 0.42 * v - 0.72, -v)
        : max(0.42 * v + 0.72 - abs(u), abs(u) - 2.5 * v - 1.6, -v)
    case 'requiem':
      return i === 2 ? (a.chord ? 1 : -1) : 2.32 - abs(u - stave(v, i))
    case 'pendulum':
      return abs(u) - pendulumHalfWidth
    case 'hourglass':
      return 2.08 - abs(r - bloomRadii[i])
    case 'knot': {
      const d = max(-v, 0.5 * v + 0.8660254 * abs(u)) - knotRadius
      return i ? max(-d, d - knotWidth) : d
    }
    case 'moonfall':
      return i === 3 ? min(abs(u), abs(v)) - 2.43 : u - 0.52
    case 'starpost':
      return min(r - 1.75, r * (0.24 - cos(5 * atan2(u, v))) * 0.22)
    case 'mosaic':
      return i === 3 ? 2.28 - min(abs(u), abs(v)) : tileParity(u, v, i) ? -1 : 1
  }
}
const play = (g, key, ...args) => g.emit('cue', ['h_' + key, ...args])
export function conductExtra(f, g, id) {
  const def = hardMoves[id]
  if (!g.hard || !repertoire(f).includes(id)) throw Error('Move outside Hard repertoire: ' + id)
  const yaw = atan2(g.x, g.z),
    target = ['pendulum', 'knot', 'starpost'].includes(id)
  const x = target ? f.x : f.ox,
    z = target ? f.z : f.oz
  f.cast = {
    ...def,
    id,
    extra: true,
    yaw,
    x,
    z,
    t: 0,
    serial: ++f.serial,
    fired: 0,
    chord: false,
    spots: [],
    cue: def.calls[0],
    marks: def.beats.map((at, i) => ({
      at,
      x,
      z,
      yaw:
        yaw +
        (id === 'moonfall'
          ? cutAngles[i]
          : id === 'starpost'
            ? (i * PI) / 5
            : id === 'pendulum'
              ? (i * PI) / 2
              : 0),
    })),
  }
  f.chain = null
  if (def.ultimate) {
    if (!f.encore) f.ultCycle = 0
    f.encore = true
    f.index = 0
    f.hpGate = false
    f.poise = 10300
    g.emit('hush', true)
  } else f.nextExtra = f.serial + 4
  play(g, id + '_rise', def.ultimate ? 0.78 : 0.68, 1)
}
// Wait for the previous tell/recovery and any linked combo. Keep each
// boss's own travel animation for the return to centre.
export function selectExtra(f, g) {
  if (!g.hard) return false
  const [normal, ultimate] = repertoire(f)
  if (f.hpGate && f.phase === 2 && !f.encore) {
    f.chain = null
    if (hypot(f.ox, f.oz) < 0.01) f.conduct(g, ultimate)
    else if (f.folio) f.glide(g, ultimate)
    else if (f.sayo || f.clockrose) f.leap(g, ultimate)
    else f.approach(g, ultimate)
    return true
  }
  if (f.hpGate || f.chain || f.serial + 1 < f.nextExtra) return false
  f.conduct(g, normal)
  return true
}
export function playExtra(f, g, dt) {
  const a = f.cast
  const prev = a.t
  a.t += dt
  while (a.fired < a.beats.length && a.t >= a.beats[a.fired]) {
    const i = a.fired++
    const unsafe = threat(a, i, f.x, f.z) <= 0
    const chord = a.id === 'requiem' && i < 2 && !unsafe
    if (chord) {
      a.chord = true
      g.emit('cue', ['rainkey', 0.67, 1.2 + 0.29 * i])
    }
    g.emit('accent', { a, i })
    play(g, a.id + '_hit', a.ultimate ? 0.84 : 0.71, [1, 1.18, 0.87, 0.73][i], i % 2 ? 0.26 : -0.26)
    if (unsafe) f.wound(g, a.damage[i])
    if (!f.life) return
    if (a.id === 'pendulum' && i === 0) {
      a.marks[1].x = f.x
      a.marks[1].z = f.z
    }
    a.cue = a.chord && a.fired === 2 ? 'Chord caught · finale shielded' : a.calls[a.fired] || ''
  }
  // A second, shortened pickup leads into the last attack.
  const pickup = a.beats.at(-1) - (a.ultimate ? 1.24 : 0.76)
  if (prev < pickup && a.t >= pickup) play(g, a.id + '_rise', 0.46, 1.46, 0.21)
  if (a.t >= a.length) {
    if (a.ultimate) g.emit('hush', false)
    f.cast = null
    f.idle = f.hpGate ? 0.08 : a.ultimate ? 0.78 : 0.37
  }
}
