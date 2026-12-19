// 'heir' is the existing normal slot used by the director and replay tools.
// All destination, foot plant and blade coordinates are in the arena frame.
import { clamp, smooth, turn } from '../combat.js'
import { rim } from '../rift/duel.js'

const { sin, cos, abs, min, max, atan2, hypot, PI } = Math
export const bite = 1.14
export const finish = 5.58
export const duration = 7.84
export const cuts = [
  [2.68, 'drawcut', 0.51, 890, 'sm_hit', 0.09],
  [3.22, 'backhand', 0.385, 950, 'sm_hit', 0.1],
  [3.68, 'cleave', 0.352, 1130, 'sm_chop', 0.13],
  [4.075, 'stinger', 0.32, 1010, 'sm_point', 0.11],
  [4.41, 'upswing', 0.291, 1120, 'sm_hit', 0.14],
  [4.71, 'pivot', 0.272, 1230, 'sm_chop', 0.16],
  [finish, 'breaking', 0.422, 3180, 'sm_break', 0.89],
]
export const advice = {
  drawcut: 'Change direction or parry',
  backhand: 'Reverse cut · sidestep',
  cleave: 'Step out of the diagonal',
  stinger: 'Thrust · step sideways',
  upswing: 'Low cut · parry or evade',
  pivot: 'Pivot · change direction',
  breaking: 'Wait for the last cut',
}
const wind = ['sm_draw', 'sm_back', 'sm_down', 'sm_thrust', 'sm_rise', 'sm_spin', 'sm_tear']
const drive = [0.413, 0.284, 0.246, 0.22, 0.196, 0.179, 0.306]
const side = [0.52, -0.91, 0.98, -0.51, -0.82, 1.03, -1.13]
// A committed read of current velocity. A late change of direction beats it.
// Leave at least one full wind-up between committing a target and touching it.
const hardLeads = [0.452, 0.33, 0.301, 0.27, 0.248, 0.229, 0.357]
const pursuit = [0.77, 0.8, 0.72, 0.84, 0.75, 0.79, 0.84]
export const hardCuts = cuts.map((row, i) => [row[0], row[1], hardLeads[i], ...row.slice(3)])
const range = [1.86, 1.78, 1.8, 1.96, 1.74, 1.85, 2.02]
const flare = [0.64, 0.6, 0.39, 0.055, 0.36, 0.72, 0.68]
export const music = [
  [0.06, 'sm_taste', 0.86],
  [0.252, 'sm_paper', 0.39],
  [bite, 'sm_bite', 0.66],
  [1.52, 'sm_gulp', 0.36],
  [1.68, 'sm_heart', 0.51, 0.9],
  [1.86, 'sm_grip', 0.49],
  [2.022, 'sm_heart', 0.64, 1.1],
  [2.12, 'sm_exhale', 0.59],
  [2.154, 'sm_latch', 0.49, 0.93],
  [5.382, 'sm_latch', 0.41, 1.53],
  [2.275, 'sm_heart', 0.66, 1.27],
  ...cuts.flatMap(([t], i) => [
    [
      t - drive[i],
      i === 0 || i === 6 ? 'sm_launch' : 'sm_step',
      i === 6 ? 0.67 : 0.43 + 0.038 * i,
      i === 6 ? 1.16 : 0.96 + i * 0.057,
      side[i] * 0.41,
    ],
    [
      t - (i === 6 ? 0.092 : 0.104 - i * 0.006),
      wind[i],
      i === 6 ? 0.91 : 0.54 + i * 0.066,
      i === 6 ? 1 : 0.93 + i * 0.056,
      i % 2 ? 0.33 : -0.33,
    ],
  ]),
  [4.81, 'sm_skid', 0.43, 1.36],
  [4.96, 'sm_heart', 0.65, 0.89],
  [5.105, 'sm_grip', 0.51, 1.41],
  [finish + 0.056, 'sm_drag', 0.71, 1, 0.41],
  [6.014, 'sm_gasp', 0.72],
  [6.48, 'sm_strain', 0.4],
  [6.71, 'sm_again', 0.79],
  [7.51, 'sm_step', 0.28, 0.85],
].sort((a, b) => a[0] - b[0])
export const sweetClips = [...new Set([...music.map((c) => c[1]), ...cuts.map((c) => c[4])])]

// Plan from the last committed foot plant, even if it has not happened yet.
// Never turn the edge after this lock, nor extend its reach to catch a runner.
export function lockStep(p, a, f, g) {
  const i = p.index,
    prior = a.marks[i - 1]
  const x = prior?.x ?? f.ox,
    z = prior?.z ?? f.oz
  const horizon = (p.time - a.t) * (pursuit[i] + (g.hard ? 0.112 : 0))
  const targetX = p.x + g.vx * horizon,
    targetZ = p.z + g.vz * horizon
  const rail = min(1, rim / max(0.001, hypot(targetX, targetZ)))
  const dx = targetX * rail - x,
    dz = targetZ * rail - z,
    dist = hypot(dx, dz)
  const heading = prior?.yaw ?? f.yaw
  const desired = dist > 0.05 ? atan2(dx, dz) : heading
  const cap = i === 0 ? PI : i === 6 ? 1.86 : i === 5 ? 1.45 : 1.18
  const face = heading + clamp(turn(heading, desired, 1) - heading, -cap, cap)
  const bend = side[i] * a.sign
  const aim = face + bend
  const spacing = i === 3 ? 1.43 : i === 6 ? 1.34 : 1.24
  const u = dist * sin(face) - sin(aim) * spacing,
    v = dist * cos(face) - cos(aim) * spacing
  const scale = min(1, (drive[i] * (g.hard ? 13.2 : 11.8)) / max(0.001, hypot(u, v)))
  const X = x + u * scale,
    Z = z + v * scale,
    fit = min(1, rim / max(0.001, hypot(X, Z)))
  p.sweet = true
  p.fromX = x
  p.fromZ = z
  p.x = X * fit
  p.z = Z * fit
  // The angular limit applies to the blade as well as the footwork.
  p.yaw =
    face +
    clamp(
      turn(face, atan2(x + dist * sin(face) - p.x, z + dist * cos(face) - p.z), 1) - face,
      -abs(bend),
      abs(bend),
    )
  p.s = sin(p.yaw)
  p.c = cos(p.yaw)
  p.r = range[i]
  p.flare = flare[i]
  p.reach = spacing
  p.launch = p.time - drive[i]
  p.until = p.time + (i === 6 ? 0.067 : 0.043)
  p.heading = heading
  p.sweep = min(0.32, hypot(u, v) * scale * 0.106) * (i % 2 ? -1 : 1) * a.sign
  if (i === 5) {
    // Recoil from the pivot before the seventh lock. The hop is entirely
    // determined by the sixth plant. It cannot follow a last-second dodge.
    const retreatX = p.x - 0.92 * p.s - 0.48 * p.c * a.sign
    const retreatZ = p.z - 0.92 * p.c + 0.48 * p.s * a.sign
    const retreatFit = min(1, rim / max(0.001, hypot(retreatX, retreatZ)))
    p.springX = retreatX * retreatFit
    p.springZ = retreatZ * retreatFit
  }
  if (i === 6) {
    p.fromX = prior.springX
    p.fromZ = prior.springZ
    // Brake across the grain at the rail. Leave room for the outside
    // leg and the trailing point without ever shifting the locked strike.
    const across = 1.68 * a.sign
    const x = p.x + p.s * 0.76 + p.c * across,
      z = p.z + p.c * 0.76 - p.s * across,
      k = min(1, (rim - 1.38) / max(0.001, hypot(x, z)))
    const dx = x * k - p.x,
      dz = z * k - p.z
    const brake = min(1, 1.85 / max(0.001, hypot(dx, dz)))
    p.slideX = dx * brake
    p.slideZ = dz * brake
  }
}
// This clipped footprint is also evaluated on the floor in sweetFX.
export function inReach(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z,
    u = abs(dx * p.c - dz * p.s),
    v = dx * p.s + dz * p.c
  return v >= 0.08 && u <= 0.34 + p.flare * v && v + 0.43 * u <= p.r
}
export const recoilStep = (t) => smooth(4.82, 5.108, t)
// Fast runout into a braking knee. Foot IK samples the same deceleration.
export const skid = (d) => 1 - (1 - clamp(d / 0.365)) ** 2
export function advance(f, g, a, dt) {
  const t = a.t
  const p = a.marks[min(6, a.fired)] ?? a.marks[a.fired - 1]
  if (!p) {
    if (!a.fired) f.yaw = turn(f.yaw, atan2(g.x, g.z), 1 - Math.exp(-dt * 7))
    return
  }
  const i = p.index,
    d = t - p.time
  // Display the contact key on the tick that crossed it, even at 30 Hz.
  if (d >= 0 && i === a.fired) p.lag = min(0.05, d)
  const local = d - (p.lag || 0) * (1 - smooth(0, 0.084, d - (p.lag || 0)))
  a.poseTime = p.time + local
  const k = smooth(p.launch, p.time, a.poseTime)
  // Hook around the planted foot. The drift has zero value and velocity
  // at both ends, so every contact still passes through the actual lock.
  const hook = p.sweep * sin(PI * k)
  if (i === 5 && a.poseTime >= 4.82) {
    const u = recoilStep(a.poseTime)
    f.move(g, p.x + (p.springX - p.x) * u, p.z + (p.springZ - p.z) * u)
    f.yaw = p.yaw
    return
  }
  const slide = i === 6 ? skid(local) : 0
  const x = p.fromX + (p.x - p.fromX) * k + p.c * hook + (p.slideX || 0) * slide,
    z = p.fromZ + (p.z - p.fromZ) * k - p.s * hook + (p.slideZ || 0) * slide
  const fit = min(1, rim / max(0.001, hypot(x, z)))
  f.move(g, x * fit, z * fit)
  const start = i ? max(a.beats[i - 1] + 0.046, p.launch - 0.09) : p.start
  f.yaw = turn(p.heading, p.yaw, smooth(start, p.time - 0.035, a.poseTime))
  if (i === 5) f.yaw += 2 * PI * smooth(4.439, 4.71, a.poseTime)
  if (i === 6 && local > 0.91) {
    p.look = turn(p.look ?? p.yaw, atan2(g.x, g.z), 1)
    f.yaw = p.yaw + (p.look - p.yaw) * smooth(0.91, 2.23, local)
  }
}
// A miss is live for a few more frames. A dodge, parry or wound consumes
// this edge exactly once. None of the three captures the player's controls.
export function contact(f, g, a, p, crossing) {
  if (!p || p.resolved || p.canceled || (!crossing && a.t > p.until) || !inReach(p, f.x, f.z)) return
  p.resolved = true
  const i = p.index,
    last = i === 6,
    hand = g.action,
    before = f.life
  if (hand && (hand.id === 'a' || hand.id === 'b' || hand.id === 'c') && hand.t <= 0.13) {
    p.parried = true
    f.poise = max(0, f.poise - (last ? 3200 : 1270))
    f.parry = f.clock
    g.emit('cue', ['kn_chime', 0.78, 1.12])
  } else f.wound(g, p.damage)
  if (!p.parried && f.life >= before) return
  p.landed = true
  p.contactAt = a.t
  p.hitX = f.x
  p.hitZ = f.z
  g.emit('cue', [
    'kn_' + p.hit,
    last ? 0.98 : 0.62 + 0.043 * i,
    last ? 1 : 0.93 + i * 0.054,
    clamp((p.x - f.x) * 0.14, -0.27, 0.27),
  ])
  if (f.life) g.stop = max(g.stop, last ? 0.065 : 0.007)
  if (!crossing) g.emit('clash', { a, i })
}
