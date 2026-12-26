import { prepareCurves, sampleCurve } from '../curves.js'
import { clamp, smooth } from '../combat.js'
import { breaks, orbit, hunt, lunarMoves, exchange, wheel } from './moves.js'
const { sin, cos, PI, max } = Math
// Local elbow and wrist vectors, followed by azimuth, elevation and forearm roll.
const carry = [-0.62, -0.88, -0.24, -0.64, -0.69, 0.48, -83, -31, 12]
const guard = [-0.6, -0.53, 0.35, -0.57, -0.21, 0.93, -56, 36, 18]
const reach = [-0.12, -0.17, 1, 0.26, 0.21, 1, 12, 15, 103]
const high = [-0.66, 0.65, 0.17, -0.36, 0.95, 0.19, -64, 72, 142]
const cock = [-0.87, 0.21, -0.45, -0.91, 0.48, 0.34, -116, 23, 149]
const open = [-0.98, -0.14, -0.32, -0.92, 0.08, 0.1, -99, 5, 128]
const stream = [-0.8, -0.33, -0.81, -0.55, -0.26, -0.83, -141, -9, 71]
const scoop = [-0.86, -0.7, -0.17, -0.83, -0.54, 0.23, -99, -30, 88]
const lift = [-0.33, 0.32, 1, 0.48, 0.74, 0.74, 56, 41, 84]
const low = [-0.21, -0.61, 0.78, 0.31, -0.54, 0.91, 22, -28, 117]
const fold = [-0.43, -0.44, 0.8, 0.76, 0.7, 0.33, 46, 52, 92]
const cut = [-0.27, -0.24, 1, 0.55, -0.12, 1, 38, -4, 113]
const cross = [-0.12, -0.23, 1, 0.9, -0.27, 0.61, 78, -16, 63]
const push = [-0.71, -0.43, 0.37, -0.52, -0.15, 1, -23, 0, 67]
const flight = [-0.89, -0.36, -0.51, -0.91, -0.34, -0.19, -110, -33, 59]
// Keep the legacy grips. On Liora, turn both forearms out on the ground
// catch so the two crescents stay visible from behind the shoulder.
const highCatch = [...cock]
const lowCatch = [...scoop]
// Shoulder sweep, elevation, swivel, elbow hinge, forearm roll, wrist bias.
// Keep the legacy direction channels for the other skeleton. Liora interpolates
// these angles instead of solving two unrelated directions and a palm target.
const joints = new Map([
  [carry, [-10, -55, 9, 29, 27, 12]],
  [guard, [12, -35, 23, 47, 20, 13]],
  [reach, [57, -10, 19, 25, 8, 13]],
  [high, [4, 54, 16, 22, -20, 12]],
  [cock, [-27, 11, 37, 51, -5, 13]],
  [highCatch, [-27, 11, 37, 51, 30, 13]],
  [lowCatch, [-14, -39, 6, 26, 44, 12]],
  [open, [-14, -6, 11, 17, 0, 10]],
  [stream, [-39, -22, 5, 17, 13, 9]],
  [scoop, [-14, -39, 6, 26, 18, 12]],
  [lift, [46, 17, 34, 39, -9, 12]],
  [low, [53, -31, 1, 28, 4, 14]],
  [fold, [20, -30, 39, 58, 8, 10]],
  [cut, [57, -13, 13, 42, 0, 14]],
  [cross, [64, -9, 9, 54, 6, 12]],
  [push, [18, -28, 24, 31, 16, 13]],
  [flight, [-29, -25, 10, 16, 18, 11]],
])
export const moonChannels = 39
function key(t, h, p, y, b, z, w, x, r, l, spin = 0, k = 0, right = r, left = l) {
  return [
    t,
    [
      h,
      p,
      y,
      b,
      z,
      w,
      ...r.slice(0, 6),
      ...l.slice(0, 6),
      spin,
      k,
      x,
      r[6],
      r[7],
      l[6],
      l[7],
      r[8],
      l[8],
      ...joints.get(right),
      ...joints.get(left),
    ],
  ]
}
const rest = (t, spin = 0) => key(t, -0.072, 6, -18, -3, 0.19, 0.21, 0.03, carry, guard, spin)
const spread = (t, spin = 0) => key(t, -0.11, 15, 16, 9, -0.14, 0.21, -0.05, open, stream, spin, 0.74)
const brace = (t, spin = 0) => key(t, -0.259, 34, -35, 8, 0.29, 0.278, 0.083, scoop, fold, spin)
const surf = (t) => key(t, -0.16, 15, -39, -7, 0.233, 0.165, 0.04, open, push)
const tracks = {
  // Load on the opposite leg, lead with the belt and shoulder, let the
  // elbow unfold through contact. The last key before a cancel is the catch.
  a: [
    rest(0),
    key(0.075, -0.32, 22, -66, 14, 0.31, 0.281, 0.112, cock, fold),
    key(0.109, -0.306, 24, -52, 8, 0.1, 0.282, 0.087, cock, guard),
    key(0.185, -0.178, 29, 33, -20, -0.359, 0.298, -0.103, reach, stream),
    key(0.244, -0.261, 34, 61, -14, -0.364, 0.298, -0.121, cross, stream),
    key(0.305, -0.24, 25, 56, -8, -0.355, 0.292, -0.11, cross, open),
    rest(0.47),
  ],
  b: [
    key(0, -0.24, 25, 56, -8, -0.355, 0.292, -0.11, cross, open),
    key(0.094, -0.376, 37, 62, 18, -0.26, 0.315, -0.119, fold, scoop),
    key(0.135, -0.322, 32, 42, 20, -0.06, 0.297, -0.08, guard, scoop),
    key(0.218, -0.168, 9, -38, 13, 0.36, 0.272, 0.102, stream, reach),
    key(0.279, -0.114, -12, -58, 7, 0.364, 0.272, 0.12, stream, lift),
    key(0.34, -0.18, 4, -53, -3, 0.36, 0.272, 0.093, open, lift),
    rest(0.51),
  ],
  c: [
    key(0, -0.18, 4, -53, -3, 0.36, 0.272, 0.093, open, lift),
    key(0.119, -0.336, 35, -68, 14, 0.34, 0.283, 0.11, scoop, fold),
    key(0.209, -0.129, 18, 26, -13, -0.345, 0.299, -0.08, reach, open),
    key(0.306, -0.285, 39, 61, -23, -0.36, 0.299, -0.125, cross, stream),
    key(0.407, -0.227, 24, 42, -13, -0.321, 0.29, -0.092, lift, stream),
    key(exchange.high.catch, -0.142, 9, 4, -7, -0.08, 0.253, 0.002, highCatch, open),
    key(exchange.low.catch, -0.204, 20, -22, 8, 0.19, 0.24, 0.064, highCatch, lowCatch),
    key(exchange.ready, -0.192, 18, -18, 6, 0.18, 0.24, 0.059, highCatch, lowCatch),
    rest(lunarMoves.c.length),
  ],
  d: [
    key(0, -0.192, 18, -18, 6, 0.18, 0.24, 0.059, highCatch, lowCatch),
    key(0.159, -0.332, 38, 57, -22, -0.317, 0.303, -0.087, guard, cock, -26),
    key(0.286, 0.076, 23, 27, 15, 0.11, 0.155, 0.04, open, open, -152, 0.94),
    key(wheel.hit - 0.024, -0.061, 25, -9, 24, 0.312, 0.29, 0.08, stream, low, -304, 0.18, stream, reach),
    key(0.465, -0.351, 46, -47, 19, 0.375, 0.307, 0.123, stream, low, -366, 0, stream, cut),
    key(0.562, -0.331, 41, -41, 12, 0.356, 0.3, 0.104, scoop, fold, -360, 0, open, guard),
    key(wheel.catch, -0.239, 31, -35, 10, 0.31, 0.29, 0.09, open, guard, -360),
    rest(lunarMoves.d.length, -360),
  ],
  rise: [
    key(0, -0.29, 35, -39, 10, 0.32, 0.3, 0.09, open, guard),
    key(0.155, -0.381, 46, -61, 8, 0.36, 0.318, 0.118, scoop, fold),
    key(0.241, -0.412, 48, -53, -5, 0.36, 0.316, 0.105, scoop, stream),
    key(0.336, -0.024, -10, 24, -24, -0.129, 0.18, -0.053, lift, open, 29, 0.7),
    key(0.43, 0.086, -25, 44, -23, -0.123, 0.17, -0.092, high, stream, 61, 1.11),
    key(0.527, 0.026, -16, 36, -18, -0.09, 0.17, -0.068, high, stream, 54, 1.03),
    spread(0.77),
  ],
  talon: [
    spread(0),
    key(0.093, 0.037, -24, 54, 29, -0.22, 0.18, -0.09, stream, high, 0, 1.04),
    key(0.206, -0.194, 45, -31, 23, 0.21, 0.18, 0.085, open, low, 0, 0.72),
    key(0.263, -0.232, 47, -55, 8, 0.225, 0.22, 0.094, stream, cross, 0, 0.56),
    key(0.32, -0.155, 27, -41, 6, 0.22, 0.22, 0.073, stream, cross, 0, 0.66),
    spread(0.49),
  ],
  helix: [
    spread(0),
    key(0.128, -0.196, 36, -47, -26, -0.1, 0.17, -0.053, cock, fold, 86, 1.15, cock, scoop),
    key(0.237, -0.052, 4, 16, -29, 0.15, 0.185, 0.054, reach, open, 319, 0.59),
    key(0.296, 0.024, -22, 53, -12, 0.23, 0.2, 0.08, lift, stream, 372, 0.82),
    key(0.372, -0.092, -10, 42, 7, 0.2, 0.2, 0.041, lift, stream, 360, 1.14),
    spread(0.56, 360),
  ],
  relay: [
    key(0, -0.092, -10, 42, 7, 0.2, 0.2, 0.041, lift, stream, 0, 1.14),
    key(0.118, -0.206, 21, 64, 22, 0.17, 0.21, 0.092, open, cock, 0, 1.11),
    key(0.206, 0.054, 24, -29, -6, -0.16, 0.18, -0.074, stream, reach, 0, 0.6),
    key(0.306, -0.15, 43, -53, 19, -0.19, 0.2, -0.107, open, cross, 0, 0.38),
    key(0.407, -0.1, 15, -37, 13, -0.146, 0.193, -0.083, stream, lift, 0, 0.64),
    key(exchange.high.catch, -0.042, -7, 2, 4, 0.05, 0.18, 0.018, open, cock, 0, 0.91),
    key(exchange.low.catch, -0.135, 4, 16, -16, 0.2, 0.19, 0.06, scoop, cock, 0, 1),
    key(exchange.ready, -0.126, 9, 13, -11, 0.17, 0.19, 0.043, scoop, cock, 0, 0.94),
    spread(lunarMoves.relay.length),
  ],
  shear: [
    spread(0),
    key(0.161, 0.047, -31, -46, -17, 0.19, 0.2, 0.06, high, high, 0, 1.13),
    key(0.258, 0.03, -13, -36, -12, 0.16, 0.17, 0.07, high, open, 0, 0.55),
    key(0.359, -0.241, 56, 27, 18, -0.25, 0.21, -0.08, low, open, 0, 0.89),
    key(0.417, -0.282, 61, 47, 3, -0.29, 0.24, -0.103, cross, stream, 0, 1.2),
    key(0.501, -0.192, 36, 36, -14, -0.22, 0.24, -0.074, cross, stream, 0, 1.2),
    spread(0.71),
  ],
  q: [
    rest(0),
    key(0.11, -0.227, 22, -56, 8, 0.29, 0.26, 0.094, cock, fold),
    key(0.232, -0.13, 31, 24, -19, -0.31, 0.27, -0.086, reach, open),
    key(0.314, -0.147, 27, 47, -16, -0.31, 0.28, -0.095, cross, stream),
    rest(0.53),
  ],
  pursuit: [
    rest(0),
    brace(0.079),
    key(0.234, -0.053, 58, 4, 16, 0.21, 0.153, 0.02, reach, stream, 0, 1),
    key(0.415, -0.034, 28, -37, 11, -0.09, 0.188, 0.07, guard, stream, 6, 0.68),
    key(0.48, -0.12, 9, -25, -23, -0.16, 0.19, 0.04, open, open, 146, 0.85),
    key(0.558, -0.171, 24, 22, -22, -0.23, 0.23, -0.081, cut, stream, 332, 0.25),
    key(0.68, -0.22, 29, 46, -9, -0.29, 0.28, -0.083, cross, open, 365),
    rest(0.862, 360),
  ],
  // Follow the blade with the casting shoulder. The other arm stays
  // clear of its return, then the left palm drives the assembled wheel.
  e: [
    rest(0),
    key(orbit.release[1], -0.265, 25, 44, -10, -0.21, 0.26, -0.081, guard, cock),
    key(breaks[0], -0.13, 23, -31, 12, 0.28, 0.25, 0.084, stream, reach, 0, 0.3),
    key(0.404, -0.095, 12, -47, 7, 0.3, 0.23, 0.087, stream, lift, 0, 0.17),
    key(breaks[1], -0.153, 17, -23, 3, 0.25, 0.24, 0.052, open, reach),
    key(orbit.release[0], -0.26, 26, -49, 14, 0.29, 0.27, 0.103, cock, open),
    key(breaks[2], -0.13, 15, 29, -11, -0.28, 0.25, -0.071, reach, stream, 0, 0.46),
    key(0.984, -0.061, 4, 44, -15, -0.29, 0.24, -0.089, lift, stream, 0, 0.49),
    key(breaks[3], -0.149, 19, 21, -8, -0.24, 0.26, -0.06, low, guard, 0, 0.19),
    key(orbit.lock, -0.251, 15, 38, -13, -0.28, 0.28, -0.104, stream, lift),
    key(orbit.drive, -0.269, 17, 38, -13, -0.28, 0.28, -0.105, stream, lift),
    key(breaks[4], -0.218, 34, -34, 16, 0.34, 0.29, 0.104, stream, reach),
    key(1.627, -0.284, 39, -45, 11, 0.34, 0.3, 0.103, open, reach),
    rest(1.89),
  ],
  f: [
    rest(0),
    brace(0.125),
    key(0.291, -0.092, -7, -13, -14, 0.14, 0.15, -0.017, open, lift, 0, 1.18),
    key(0.43, -0.23, 26, -35, -16, 0.23, 0.17, 0.068, stream, push),
    surf(0.61),
  ],
  shot: [
    surf(0),
    key(0.058, -0.226, 21, -52, 12, 0.233, 0.165, 0.067, cock, reach),
    key(0.136, -0.112, 27, 16, -12, 0.233, 0.165, -0.036, reach, open),
    key(0.246, -0.145, 18, 24, -16, 0.233, 0.165, -0.059, cut, stream),
    surf(0.449),
  ],
  dive: [
    surf(0),
    key(0.147, -0.086, -23, -23, -12, 0.14, 0.18, 0.057, high, guard, 0, 0.94),
    key(0.412, -0.087, 61, 9, 11, 0.12, 0.16, 0.024, low, stream, 0, 0.83, lift, stream),
    key(0.56, -0.332, 53, 39, -14, -0.33, 0.31, -0.086, low, open, 0, 0, lift, open),
    key(0.66, -0.287, 34, 51, -19, -0.36, 0.297, -0.096, cross, open),
    rest(0.96),
  ],
  dash: [
    rest(0),
    brace(0.068),
    key(0.21, -0.063, 53, 4, 23, -0.1, 0.15, 0.07, stream, flight, 0, 0.84),
    key(0.368, -0.201, 34, 35, 12, -0.24, 0.25, -0.05, stream, guard),
    rest(0.49),
  ],
  r: [
    rest(0),
    key(0.278, -0.279, 32, -54, 11, 0.33, 0.32, 0.093, scoop, fold),
    key(0.547, -0.033, -19, 32, -17, -0.2, 0.19, -0.043, high, open),
    key(0.743, -0.13, -11, 46, -18, -0.27, 0.24, -0.074, lift, stream),
    brace(0.867),
    key(1.072, -0.047, -11, 4, 13, 0.15, 0.17, 0.021, high, stream, 0, 1.03),
    key(1.63, 0.022, -21, 23, -12, -0.12, 0.166, -0.036, high, open, 272, 0.61),
    spread(1.98, 360),
  ],
}
for (let i = 0; i < hunt.length; i++) {
  const s = i % 2 ? -1 : 1
  const b = hunt[i],
    spin = 360 * (i + 1)
  tracks.r.push(
    key(
      b - 0.244,
      -0.06,
      -17,
      -41 * s,
      24 * s,
      0.16,
      0.18,
      0.05 * s,
      s > 0 ? high : stream,
      s > 0 ? stream : high,
      spin + 52,
      0.89,
    ),
    key(
      b,
      -0.098,
      51,
      27 * s,
      -23 * s,
      -0.15,
      0.185,
      -0.083 * s,
      s > 0 ? low : open,
      s > 0 ? open : low,
      spin + 329,
      1.1,
    ),
    spread(b + 0.126, spin + 360),
  )
}
tracks.r.push(
  key(5.259, -0.13, -26, -12, -8, 0.17, 0.18, 0.05, high, high, 2160, 1.16),
  key(5.97, 0.018, -8, 21, 14, -0.15, 0.16, -0.04, open, open, 2380, 0.58),
  key(6.59, -0.234, 27, -34, 9, 0.21, 0.16, 0.05, stream, push, 2520),
  key(7.42, -0.053, 2, -22, -7, 0.21, 0.16, 0.03, carry, guard, 2520),
  key(7.98, -0.216, 31, -46, -12, 0.28, 0.21, 0.068, cock, reach, 2520),
  key(8.61, -0.132, 17, 15, -7, -0.23, 0.19, -0.06, reach, stream, 2520),
  key(9.68, -0.234, 46, 31, -19, -0.26, 0.21, -0.051, low, open, 2520),
  key(10.1, -0.06, 59, 26, -8, -0.17, 0.18, -0.04, low, stream, 2670, 0.98),
  key(10.38, -0.12, 33, -32, 27, 0.14, 0.15, 0.073, guard, stream, 2850, 1.08),
  key(11.18, -0.036, 17, -38, 19, 0.17, 0.19, 0.036, open, high, 2880, 0.78),
  key(11.396, -0.34, 49, 27, -21, -0.29, 0.31, -0.09, low, open, 2880),
  key(11.59, -0.242, 37, 32, -9, -0.28, 0.27, -0.085, low, stream, 2880),
  key(12.01, -0.106, -8, -7, -6, 0.19, 0.21, 0.017, lift, guard, 2880),
  key(12.27, -0.09, -12, -26, 6, 0.22, 0.23, 0.054, high, carry, 2880),
  key(12.42, -0.166, 9, -38, 12, 0.24, 0.24, 0.066, cock, guard, 2880),
  rest(13, 2880),
)
prepareCurves(tracks)
export function moonPose(g, p, run) {
  const l = g.moon,
    a = g.action,
    t = a?.t || 0,
    id = a?.id
  const board = l.flight && id !== 'f' && id !== 'shot'
  if (board) sampleCurve(tracks.f, 0.61, p)
  else if (a) sampleCurve(tracks[id], t, p)
  else {
    sampleCurve(tracks.a, 0, p)
    const k = g.time - l.land,
      w = k < 0.33 ? sin(PI * clamp(k / 0.33)) : 0
    p[0] += 0.012 * sin(2.7 * g.time) - 0.179 * w
    p[1] += 2 * cos(2.7 * g.time) + 20 * w
    p[20] += 0.013 * cos(g.time * 1.61)
    if (g.loft > 0.08) {
      p[19] = 0.64
      p[3] = -12
      p[1] += 14
    }
    if (run > 0)
      for (let i = 0; i < 6; i++) {
        p[i + 6] += (stream[i] - p[i + 6]) * run
        p[i + 12] += (flight[i] - p[i + 12]) * run
        if (p.length >= moonChannels) {
          p[i + 27] += (joints.get(stream)[i] - p[i + 27]) * run
          p[i + 33] += (joints.get(flight)[i] - p[i + 33]) * run
        }
      }
  }
  if (id === 'shot' && a.hand < 0) {
    for (let i = 6; i < 12; i++) {
      const x = p[i]
      p[i] = p[i + 6]
      p[i + 6] = x
      if (p.length >= moonChannels) {
        const angle = p[i + 21]
        p[i + 21] = p[i + 27]
        p[i + 27] = angle
      }
    }
    p[2] *= -1
  }
  if (l.flight) {
    p[1] += l.thrust * 17 + l.vy * 0.73
    p[3] -= l.bank * 22 + 3 * sin(g.time * 3)
    p[20] += l.bank * 0.048
    p[0] += 0.026 * sin(4 * g.time)
    if (id === 'dash') {
      p[1] += 16 * sin((PI * t) / 0.49)
      p[0] -= 0.13 * sin((PI * t) / 0.49)
    }
  } else if (a?.air && id !== 'r' && id !== 'dive')
    p[19] = max(p[19], id === 'e' ? 0.56 * (1 - smooth(1.16, orbit.lock, t)) : 0.56)
  if (id === 'q') p[1] -= a.pitch * 35 * sin((PI * t) / lunarMoves.q.length)
  if (l.disc?.back) {
    const catchWeight = smooth(0, 0.37, g.time - l.disc.back)
    p[7] += 0.77 * catchWeight
    if (p.length >= moonChannels) {
      p[27] += 39 * catchWeight
      p[28] += 43 * catchWeight
    }
  }
}
export function boardRoll(g) {
  const a = g.action
  return (
    (a?.id === 'dash' && a.ride ? 2 * PI * smooth(0.01, 0.451, a.t) * a.side : 0) - g.moon.bank * 0.24
  )
}
