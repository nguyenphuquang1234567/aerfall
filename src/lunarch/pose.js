import { prepareCurves, sampleCurve } from '../curves.js'
import { clamp, smooth } from '../combat.js'
import { breaks, hunt, lunarMoves } from './moves.js'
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
// Shoulder sweep, elevation, swivel, elbow hinge, forearm roll, wrist bias.
// Keep the legacy direction channels for the other skeleton. Liora interpolates
// these angles instead of solving two unrelated directions and a palm target.
const joints = new Map([
  [carry, [-10, -55, 9, 29, 27, 12]],
  [guard, [12, -35, 23, 47, 20, 13]],
  [reach, [57, -10, 19, 25, 8, 13]],
  [high, [4, 54, 16, 22, -20, 12]],
  [cock, [-27, 11, 37, 51, -5, 13]],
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
  a: [
    rest(0),
    key(0.077, -0.21, 18, -49, 7, 0.3, 0.27, 0.082, cock, fold),
    key(0.184, -0.12, 22, 24, -15, -0.25, 0.26, -0.071, cut, stream),
    key(0.257, -0.14, 15, 49, -9, -0.31, 0.26, -0.084, cross, open),
    rest(0.47),
  ],
  b: [
    key(0, -0.126, 14, 49, -9, -0.32, 0.25, -0.081, cross, open),
    key(0.093, -0.232, 26, 43, 15, -0.23, 0.28, -0.074, fold, scoop),
    key(0.212, -0.122, 13, -27, 9, 0.25, 0.22, 0.051, stream, cut),
    key(0.313, -0.052, -7, -41, 6, 0.29, 0.23, 0.078, open, lift),
    rest(0.51),
  ],
  c: [
    rest(0),
    brace(0.105),
    key(0.194, -0.105, 19, 32, -11, -0.27, 0.26, -0.054, reach, open),
    key(0.311, -0.062, 12, 53, -14, -0.28, 0.26, -0.09, cross, stream),
    key(0.467, -0.158, 17, -13, 10, 0.19, 0.22, 0.064, open, guard),
    rest(0.64),
  ],
  d: [
    rest(0),
    key(0.103, -0.2, 26, 41, -16, -0.26, 0.27, -0.05, guard, cock, -52),
    key(0.203, 0.064, 29, 15, 18, 0.16, 0.155, 0.04, open, open, -188, 0.94),
    key(0.314, -0.103, 25, -21, 21, 0.28, 0.25, 0.07, stream, low, -339, 0.12, stream, reach),
    key(0.423, -0.259, 34, -35, 8, 0.29, 0.278, 0.083, scoop, fold, -360, 0, open, guard),
    rest(0.63, -360),
  ],
  rise: [
    rest(0),
    brace(0.151),
    key(0.254, -0.184, 24, -33, -4, 0.32, 0.27, 0.085, scoop, stream),
    key(0.327, -0.036, -6, 18, -18, -0.12, 0.18, -0.04, lift, open, 28, 0.66),
    key(0.523, 0.056, -17, 37, -21, -0.09, 0.17, -0.068, high, stream, 51, 1.11),
    spread(0.77),
  ],
  talon: [
    spread(0),
    key(0.084, -0.08, -13, 43, 25, -0.22, 0.18, -0.06, stream, high, 0, 0.87),
    key(0.193, -0.117, 35, -22, 16, 0.21, 0.18, 0.054, open, low, 0, 1.03),
    key(0.302, -0.09, 27, -44, 9, 0.22, 0.22, 0.073, guard, cross, 0, 0.66, stream, cross),
    spread(0.49),
  ],
  helix: [
    spread(0),
    key(0.104, -0.14, 31, -41, -21, -0.1, 0.17, -0.031, cock, fold, 87, 1, cock, scoop),
    key(0.246, -0.05, -8, 34, -26, 0.15, 0.185, 0.054, cut, open, 327, 0.59),
    key(0.359, -0.073, -14, 46, 7, 0.2, 0.2, 0.041, lift, guard, 365, 1.14, lift, stream),
    spread(0.56, 360),
  ],
  relay: [
    spread(0),
    key(0.102, -0.14, 14, 51, 18, 0.17, 0.21, 0.052, open, cock, 0, 0.85),
    key(0.188, -0.01, 29, -23, -6, -0.16, 0.18, -0.052, stream, reach, 0, 0.6),
    key(0.288, -0.042, 29, -39, 15, -0.19, 0.2, -0.083, open, cross, 0, 0.38),
    key(0.454, -0.135, 4, 9, -16, 0.2, 0.19, 0.06, guard, open, 0, 1),
    spread(0.61),
  ],
  shear: [
    spread(0),
    key(0.164, -0.11, -17, -27, -7, 0.19, 0.2, 0.036, high, high, 0, 1.13),
    key(0.277, -0.041, 8, -11, -9, 0.16, 0.17, 0.06, open, open, 0, 0.55),
    key(0.351, -0.187, 45, 16, 12, -0.19, 0.21, -0.05, low, cut, 0, 0.89, low, open),
    key(0.478, -0.18, 36, 32, -14, -0.18, 0.24, -0.065, cross, fold, 0, 1.2, cross, stream),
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
  e: [rest(0), brace(0.112)],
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
// Five different leading poses. The unweighted leg folds before each direction change.
for (let i = 0; i < 5; i++) {
  const t = breaks[i],
    s = i % 2 ? -1 : 1,
    last = i === 4,
    y = i < 2 ? 0 : i < 4 ? 360 : 720
  if (i)
    tracks.e.push(
      key(
        t - (last ? 0.221 : 0.127),
        -0.073,
        19,
        -44 * s,
        14 * s,
        0.24 * s,
        0.213,
        0.065 * s,
        s > 0 ? cock : fold,
        s > 0 ? fold : cock,
        y - (i === 2 || last ? 198 : 0),
        i === 2 || last ? 0.96 : 0.32,
      ),
    )
  const strike = [cut, lift, low, reach, cut][i]
  tracks.e.push(
    key(
      t,
      -0.134,
      15 + 5 * i,
      24 * s,
      -15 * s,
      -0.27 * s,
      0.25,
      -0.071 * s,
      s > 0 ? strike : stream,
      s > 0 ? stream : strike,
      y - 14,
      0.17,
    ),
    key(
      t + 0.078,
      last ? -0.264 : -0.18,
      24,
      42 * s,
      -8 * s,
      -0.27 * s,
      0.27,
      -0.077 * s,
      s > 0 ? cross : open,
      s > 0 ? open : cross,
      y,
    ),
  )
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
tracks.e.push(rest(1.89, 720))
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
  } else if (a?.air && id !== 'r' && id !== 'dive') p[19] = max(p[19], 0.56)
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
