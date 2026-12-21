import { prepareCurves, sampleCurve } from '../curves.js'
import { smooth } from '../combat.js'

// Upper arm and forearm directions in the spine frame. The last three
// channels key the shaft azimuth, elevation and forearm pronation.
const carry = [-0.33, -0.94, -0.26, -0.12, -0.96, 0.28, -24, -17, 12]
const relaxed = [-0.24, -0.96, -0.05, -0.11, -0.87, 0.48]
const lead = [-0.6, -0.7, 0.23, -0.39, -0.2, 0.84, -45, 21, 44]
const sweep = [-0.13, -0.25, 1, 0.14, -0.12, 1, -7, -7, 9]
const drive = [-0.24, -0.53, 0.92, 0.19, -0.37, 0.95, -1, -24, 6]
const across = [0.65, -0.18, 0.87, 0.94, -0.22, 0.4, 73, 0, -11]
const scoop = [0.43, -0.66, 0.53, 0.91, -0.34, 0.29, 52, -23, 17]
const wing = [-1, 0.01, -0.24, -0.89, 0.26, 0.34, -96, 7, 35]
const load = [-0.68, -0.27, -0.87, -0.75, 0.24, -0.65, -133, 24, 51]
const high = [-0.69, 0.41, -0.41, -0.39, 0.96, 0.14, -102, 64, 27]
const sky = [-0.31, 0.87, 0.22, 0.01, 0.97, 0.24, -18, 73, 6]
const reach = [-0.13, 0.2, 0.95, 0.06, 0.37, 0.97, -8, 26, 12]
const point = [-0.09, 0.06, 1, 0.01, -0.04, 0.99, -2, 4, 9]
const tuck = [-0.63, -0.76, -0.16, 0.84, 0.12, 0.65, 19, 39, 24]
const fist = [-0.72, -0.5, -0.01, 0.67, 0.75, 0.59, 17, 76, 18]
const drag = [-0.57, -0.73, -0.56, -0.39, -0.58, -0.75, -129, -21, 69]
const brace = [-0.52, -0.6, 0.52, 0.74, 0.46, 0.62, 16, 41, 25]
const open = [-0.78, -0.6, 0.14, -0.76, -0.26, 0.53, -71, 21, 42]

// Time, hip compression, spine pitch, yaw, bank, foot lead, transfer,
// weapon arm, counterweight, whole turns, knee tuck.
function k(t, h, p, y, b, z, x, r, l, spin = 0, knee = 0) {
  return [
    t,
    [
      h,
      p,
      y,
      b,
      z,
      0.189 + Math.abs(x) * 0.67,
      ...r.slice(0, 6),
      ...l.slice(0, 6),
      spin,
      knee,
      x,
      ...r.slice(6),
      Number(l === relaxed || (r === open && l === lead)),
    ],
  ]
}
const rest = (t, spin = 0) => k(t, -0.048, 4, -13, 2, 0.135, 0.016, carry, relaxed, spin)
const wait = (t) => k(t, -0.071, 8, -18, 6, 0.18, 0.032, open, lead)
const tracks = {
  idle: [rest(0), rest(1)],
  wait: [wait(0), wait(1)],
  a: [
    rest(0),
    k(0.068, -0.192, 21, -49, -12, 0.25, 0.09, load, tuck),
    k(0.142, -0.115, 26, -11, -16, 0.05, 0, lead, wing),
    k(0.174, -0.108, 19, 21, -9, -0.22, -0.05, sweep, drag),
    k(0.241, -0.157, 21, 48, 8, -0.31, -0.095, across, load),
    k(0.32, -0.146, 17, 45, 11, -0.28, -0.09, scoop, wing),
    rest(0.43),
  ],
  b: [
    k(0, -0.14, 17, 45, 10, -0.29, -0.09, scoop, wing),
    k(0.087, -0.224, 28, 42, 15, -0.25, -0.063, scoop, high),
    k(0.186, -0.079, 4, 2, 7, 0.18, 0.042, point, open),
    k(0.277, 0.017, -13, -36, 12, 0.29, 0.086, high, tuck, 0, 0.37),
    rest(0.465),
  ],
  c: [
    k(0, -0.075, -3, -29, 13, 0.26, 0.083, high, tuck),
    k(0.092, -0.156, 22, -54, 19, 0.28, 0.08, load, reach, 32, 0.66),
    k(0.205, -0.029, 12, -32, -17, 0.08, -0.04, wing, wing, 196, 0.94),
    k(0.281, -0.012, 11, -22, -20, -0.19, -0.063, lead, drag, 329, 0.89),
    k(0.319, -0.067, 26, 14, -9, -0.31, -0.086, sweep, drag, 360, 0.79),
    k(0.436, -0.258, 38, 52, 8, -0.33, -0.098, scoop, high, 385),
    rest(0.729, 360),
  ],
  q: [
    rest(0),
    k(0.075, -0.21, 16, -54, 16, 0.31, 0.086, high, reach),
    k(0.154, -0.071, 21, 22, -13, -0.19, -0.054, point, wing),
    k(0.257, -0.149, 35, 47, -19, -0.32, -0.09, across, drag),
    k(0.411, -0.116, 21, 21, -13, -0.22, -0.031, reach, open),
    wait(0.657),
  ],
  recall: [
    wait(0),
    k(0.112, -0.171, 17, -43, 12, 0.22, 0.087, tuck, wing),
    k(0.273, -0.08, 4, 19, -12, -0.24, -0.058, reach, drag),
    k(0.392, -0.072, 6, 14, -10, -0.27, -0.055, point, drag),
    k(0.455, -0.211, 17, -22, 13, 0.18, 0.063, lead, wing),
    k(0.534, -0.157, 21, -44, 19, 0.31, 0.102, load, brace),
    rest(0.697),
  ],
  e: [
    rest(0),
    k(0.066, -0.233, 34, -36, 14, 0.27, 0.081, drag, point),
    k(0.118, -0.16, 19, 3, -16, -0.16, -0.052, reach, wing),
    k(0.278, -0.049, 35, 35, -27, -0.24, -0.036, sky, drag, 0, 0.94),
    k(0.464, -0.048, -9, 17, -18, -0.17, -0.031, reach, drag, 0, 1),
    k(0.541, -0.062, -18, -29, 12, 0.14, 0.036, high, wing, 0, 0.93),
    k(0.689, -0.021, -10, -41, 18, 0.26, 0.04, sky, lead, 0, 0.94),
    k(0.821, -0.155, 28, 19, -18, -0.29, -0.093, drive, load, 0, 0.51),
    k(0.886, -0.285, 42, 47, -7, -0.33, -0.081, scoop, wing),
    rest(1.122),
  ],
  f: [
    rest(0),
    k(0.071, -0.194, 23, -33, -12, 0.26, 0.071, load, brace),
    k(0.122, -0.099, 14, 16, -18, -0.26, -0.071, point, wing, 0, 0.35),
    k(0.249, -0.016, 21, 38, -16, -0.18, -0.079, across, high, 0, 0.88),
    k(0.41, -0.05, -6, -28, 21, 0.24, 0.066, wing, reach, 0, 1),
    k(0.543, -0.024, 13, -44, 15, 0.24, 0.049, load, point, 0, 0.94),
    k(0.716, -0.011, -14, 9, -9, -0.16, -0.05, sky, wing, 0, 0.9),
    k(0.827, -0.087, 28, 41, -26, -0.24, -0.09, drive, load, 0, 0.69),
    k(0.954, -0.178, 17, 7, -9, -0.26, -0.04, reach, drag),
    k(1.047, -0.101, 5, 16, -11, -0.2, -0.05, point, drag),
    k(1.134, -0.186, 17, -26, 19, 0.21, 0.082, load, brace),
    rest(1.314),
  ],
  dash: [
    rest(0),
    k(0.068, -0.23, 39, -38, 11, 0.29, 0.074, drag, tuck),
    k(0.233, -0.078, 47, -17, 14, 0.15, 0.046, drag, reach, 0, 0.94),
    k(0.356, -0.21, 26, 25, -15, -0.32, -0.075, carry, load),
    rest(0.46),
  ],
  r: [
    rest(0),
    k(0.183, -0.164, 23, -46, 14, 0.25, 0.091, load, point),
    k(0.36, -0.088, -3, 9, -9, -0.21, -0.05, fist, tuck),
    k(0.486, -0.224, 26, -28, 22, 0.29, 0.075, lead, brace),
    k(0.625, -0.024, -17, 6, -19, -0.12, -0.023, sky, wing, 0, 0.74),
    k(0.946, -0.006, -27, 26, -27, -0.22, -0.046, sky, drag, 0, 0.97),
    k(1.374, -0.045, -14, 11, -8, 0.18, 0.048, high, wing, 0, 0.93),
    k(1.76, -0.038, -6, -17, 12, 0.23, 0.035, wing, wing, 0, 0.81),
    k(2.33, -0.107, 23, -44, 15, 0.16, 0.065, tuck, brace, 0, 1),
    k(2.487, -0.122, 28, -53, 17, 0.24, 0.061, fist, tuck, 0, 1),
    k(2.575, -0.035, -22, 9, -16, -0.21, -0.042, reach, wing, 0, 0.89),
    k(2.902, -0.032, -8, 19, -12, -0.21, -0.028, wing, wing, 0, 0.84),
    k(3.394, -0.072, 21, -21, 19, 0.18, 0.045, high, tuck, 0, 1),
    k(3.726, -0.025, 42, 5, -23, -0.23, -0.046, reach, drag, 0, 0.99),
    k(3.985, -0.143, 26, 23, -14, -0.29, -0.069, drive, load, 0, 0.74),
    k(4.082, -0.272, 44, 41, -13, -0.31, -0.096, scoop, wing),
    k(4.446, -0.125, 12, 4, -8, -0.22, -0.05, reach, drag),
    k(4.61, -0.082, 9, 17, -8, -0.23, -0.046, point, drag),
    // Catch in front, yield at the elbow, then brake across the hip.
    k(4.72, -0.195, 20, -7, -3, -0.02, -0.004, lead, brace),
    k(4.886, -0.134, 12, -32, 7, 0.21, 0.059, open, brace),
    rest(5.46),
  ],
}
for (const [id, beat, end, cmd, other] of [
  ['a', 0.174, 0.43, point, wing],
  ['b', 0.186, 0.465, wing, reach],
  ['c', 0.319, 0.729, drive, load],
]) {
  const s = id === 'b' ? -1 : 1
  tracks['send' + id] = [
    wait(0),
    k(beat * 0.48, -0.13, 14, -31 * s, 14 * s, 0.22 * s, 0.065 * s, id === 'c' ? sky : tuck, lead),
    k(beat, -0.088, 21, 28 * s, -15 * s, -0.23 * s, -0.068 * s, cmd, other),
    k(
      beat + 0.091,
      -0.127,
      23,
      38 * s,
      -12 * s,
      -0.29 * s,
      -0.08 * s,
      s < 0 ? open : across,
      s < 0 ? across : drag,
    ),
    wait(end),
  ]
}
prepareCurves(tracks)
export function hammerPose(g, p, run, phase) {
  const a = g.action
  const id = a ? (a.remote ? 'send' + a.id : a.recall ? 'recall' : a.id) : g.post ? 'wait' : 'idle'
  sampleCurve(tracks[id], a?.t || 0, p)
  const lift = smooth(0.03, 0.63, g.loft)
  p[19] = Math.max(p[19], lift)
  if (a?.id === 'e' && a.t > 0.56) {
    p[22] += a.bank * 13 * lift
    p[21] -= a.turn * 11 * lift
  }
  if (a) {
    p[3] += a.bank * lift * 18
    return
  }
  const breath = Math.sin(g.time * 2.64)
  p[0] += 0.005 * breath
  p[1] += 0.85 * breath
  p[8] += 0.026 * breath
  p[14] -= 0.036 * breath
  if (g.post) return
  // Left boot lands at phase .32. Lead with the opposite elbow,
  // then let the forearm follow it through the next contact.
  const cycle = phase * 2 * Math.PI
  const swing = Math.cos(cycle - 1.96)
  const follow = Math.cos(cycle - 2.48)
  p[6] += (-0.32 - p[6]) * run
  p[7] += (-0.89 - p[7]) * run
  p[8] += (-0.48 + 0.31 * swing - p[8]) * run
  p[9] += (-0.14 - p[9]) * run
  p[10] += (-0.49 + 0.12 * follow - p[10]) * run
  p[11] += (0.85 + 0.1 * follow - p[11]) * run
  p[21] += (-17 + 3 * follow - p[21]) * run
  p[22] += (44 + 6 * follow - p[22]) * run
  p[23] -= 6 * run
}
