import { prepareCurves, sampleCurve } from '../curves.js'

// Elbow and forearm directions, sword bearing, elevation and palm roll. Authored in
// the striking arm's frame, so the left hand can lead without a rig swap.
const rest = [-0.51, -0.94, -0.28, -0.46, -0.94, 0.3, -43, -30, 60]
const float = [-0.62, -0.87, 0.23, -0.37, -0.42, 0.9, -31, 18, 90]
const wing = [-0.97, -0.13, -0.44, -0.92, 0.12, 0.3, -117, 9, 146]
const chase = [-1, -0.29, -0.7, -0.83, -0.25, -0.6, -133, -17, 43]
const high = [-0.71, 0.45, -0.23, 0.16, 0.93, 0.47, -93, 66, 152]
const wind = [-0.66, 0.1, -0.57, -0.96, 0.43, 0.21, -129, 33, 151]
const draw = [-0.94, -0.37, -0.06, -0.87, -0.34, 0.58, -114, -24, 121]
const point = [-0.27, -0.2, 1, 0.11, 0.13, 1, 1, 1, 124]
const chop = [-0.29, 0.21, 1, 0.17, 0.13, 0.94, 5, 17, 126]
const slash = [-0.34, -0.51, 1, 0.22, -0.32, 0.94, 6, -14, 109]
const over = [-0.17, -0.18, 1, 0.68, -0.08, 0.88, 88, -11, 53]
const upper = [-0.16, 0.4, 1, 0.46, 0.66, 0.77, 64, 48, 78]
const low = [-0.16, -0.46, 1, 0.63, -0.19, 0.87, 73, -28, 49]
const parry = [-0.51, -0.43, 0.98, 0.37, 0.62, 0.9, 29, 49, 116]
const tuck = [-0.58, 0.08, 1, 0.42, 0.16, 0.86, 16, 23, 115]
const lock = [-0.57, -0.25, 0.95, 0.65, 0.47, 0.87, 38, 37, 111]
const press = [-0.53, -0.56, 1.1, 0.51, 0.31, 0.95, 23, 6, 117]
const run = [-1, -0.49, -0.36, -0.73, -0.53, -0.14, -121, -22, 54]

// Height, pitch, axial twist, bank, foot lead, width and weight transfer.
// Channels 18–20 carry continuous spin, knee fold and sideways weight shift.
function key(t, h, p, y, b, z, w, x, right, left, spin = 0, knee = 0) {
  return [
    t,
    [
      h,
      p,
      y,
      b,
      z,
      w,
      ...right.slice(0, 6),
      ...left.slice(0, 6),
      spin,
      knee,
      x,
      right[6],
      right[7],
      left[6],
      left[7],
      right[8],
      left[8],
    ],
  ]
}
const ready = (t, spin = 0) => key(t, -0.065, 7, -19, 2, 0.19, 0.191, 0.019, rest, float, spin)
const tracks = {
  a: [
    ready(0),
    key(0.061, -0.17, 19, -43, -8, 0.29, 0.26, 0.066, wind, tuck),
    key(0.135, -0.123, 24, 28, -13, -0.29, 0.25, -0.062, slash, chase),
    key(0.2, -0.104, 15, 53, -9, -0.28, 0.26, -0.087, over, draw),
    ready(0.38),
  ],
  b: [
    key(0, -0.104, 15, 53, -9, -0.28, 0.26, -0.087, over, draw),
    key(0.059, -0.183, 18, 47, 9, -0.32, 0.255, -0.064, tuck, draw),
    key(0.148, -0.103, 12, -34, 12, 0.26, 0.239, 0.057, chase, point),
    key(0.229, -0.044, 1, -49, 5, 0.28, 0.238, 0.085, draw, upper),
    ready(0.42),
  ],
  c: [
    key(0, -0.044, 1, -49, 5, 0.28, 0.238, 0.085, draw, upper),
    key(0.062, -0.194, 16, -35, 8, 0.31, 0.29, 0.069, draw, parry),
    key(0.133, -0.133, 9, 31, -16, -0.19, 0.26, -0.065, point, wing),
    key(0.207, -0.054, -6, 51, -11, -0.21, 0.235, -0.063, upper, high),
    key(0.316, -0.235, 34, -25, 19, 0.36, 0.32, 0.098, chase, slash),
    key(0.39, -0.199, 27, -48, 13, 0.32, 0.28, 0.094, rest, low),
    ready(0.602),
  ],
  dash: [
    ready(0),
    key(0.059, -0.27, 36, -41, 13, 0.28, 0.27, 0.089, draw, parry),
    key(0.176, 0.017, 48, -16, 9, 0.19, 0.16, 0.043, chase, run, 0, 0.79),
    key(0.281, -0.09, 42, 24, -15, -0.26, 0.19, -0.057, run, chase, 0, 0.38),
    key(0.378, -0.245, 27, 32, -16, -0.32, 0.29, -0.084, tuck, wing),
    ready(0.46),
  ],
  q: [
    ready(0),
    key(0.072, -0.263, 38, -49, -9, 0.32, 0.27, 0.085, chase, parry),
    key(0.191, 0.045, 41, -27, -15, 0.23, 0.165, 0.042, wing, chase, 0, 0.77),
    key(0.288, -0.143, 32, 32, -7, -0.32, 0.252, -0.059, point, draw),
    key(0.352, -0.191, 24, 43, 12, -0.33, 0.27, -0.087, low, wind),
    key(0.438, -0.091, 14, -31, 17, 0.22, 0.225, 0.037, tuck, chop),
    key(0.506, -0.065, 4, -55, 12, 0.25, 0.213, 0.083, high, over),
    key(0.607, -0.225, 38, 29, -16, -0.37, 0.288, -0.087, slash, chase),
    key(0.682, -0.186, 28, 54, -13, -0.32, 0.293, -0.1, low, wing),
    ready(0.89),
  ],
  e: [
    ready(0),
    key(0.063, -0.206, 26, 41, 18, -0.24, 0.31, -0.096, parry, wind),
    key(0.156, -0.245, 35, -17, 22, 0.09, 0.327, 0.064, draw, slash),
    key(0.224, -0.176, 19, -48, 12, 0.26, 0.263, 0.097, wing, low),
    key(0.323, -0.069, 6, 22, -17, -0.21, 0.219, -0.065, chop, chase),
    key(0.423, 0.056, -11, 56, -24, -0.19, 0.173, -0.057, upper, draw, 0, 0.63),
    key(0.536, -0.086, 11, -21, 11, 0.23, 0.21, 0.064, wing, point),
    key(0.643, -0.158, 22, -51, 18, 0.25, 0.275, 0.088, draw, upper),
    key(0.747, -0.106, 11, 32, -19, -0.19, 0.225, -0.049, point, run),
    key(0.827, -0.077, 5, 57, -11, -0.29, 0.251, -0.086, upper, draw),
    ready(1.036),
  ],
  f: [
    ready(0),
    key(0.102, -0.228, 26, 44, 17, -0.287, 0.309, -0.096, lock, draw),
    key(0.231, -0.119, 10, -32, 16, 0.279, 0.244, 0.082, run, point),
    key(0.337, 0.047, -13, -57, 24, 0.15, 0.162, 0.045, high, upper, 0, 0.77),
    key(0.462, -0.149, 33, 38, -19, -0.281, 0.254, -0.083, slash, wing),
    key(0.548, -0.224, 34, 49, -12, -0.31, 0.293, -0.09, low, draw),
    key(0.692, -0.163, 18, -9, -2, -0.16, 0.343, -0.026, wind, wing),
    key(0.756, -0.184, 11, -5, -1, -0.145, 0.346, -0.014, wing, draw),
    key(0.836, -0.073, 21, 4, 4, 0.216, 0.251, 0.034, chop, slash),
    key(0.914, -0.099, 19, 13, 3, 0.238, 0.254, 0.068, upper, low),
    ready(1.164),
  ],
  r: [
    ready(0),
    key(0.18, -0.196, 14, -36, 8, 0.26, 0.262, 0.064, draw, high),
    key(0.435, -0.061, -3, 0, 0, 0.08, 0.15, 0, lock, press),
    key(0.538, -0.195, 22, -13, -7, 0.22, 0.28, 0.03, press, lock),
    key(0.76, 0.124, 24, -36, -18, 0.1, 0.155, 0.02, wing, chase, 0, 0.86),
    key(0.905, 0.026, 21, -49, -9, 0.22, 0.19, 0.042, wind, tuck, 0, 0.43),
    key(1.015, -0.172, 27, 34, -24, -0.32, 0.262, -0.08, point, run),
    key(1.128, -0.232, 32, 51, -16, -0.28, 0.304, -0.104, low, draw),
    key(1.244, -0.146, 20, 48, 11, -0.24, 0.25, -0.03, parry, draw),
    key(1.33, -0.039, 4, -29, 17, 0.226, 0.219, 0.062, draw, chop),
    key(1.444, 0.194, -16, -54, 13, 0.047, 0.178, 0.006, high, upper, 0, 0.86),
    key(1.595, -0.229, 43, 33, -21, -0.331, 0.286, -0.099, slash, wing),
    key(1.699, -0.189, 29, 58, -9, -0.23, 0.33, -0.083, low, high),
    key(1.838, -0.145, 21, -32, 19, 0.277, 0.248, 0.083, wing, slash),
    key(1.941, -0.115, 12, -56, 9, 0.26, 0.218, 0.073, draw, over),
    key(2.047, -0.052, 4, 31, -13, -0.21, 0.259, -0.045, chop, wing),
    key(2.137, 0.047, -9, 46, -8, -0.19, 0.191, -0.032, upper, wind, 0, 0.37),
    key(2.233, -0.235, 38, -31, 24, 0.321, 0.314, 0.097, chase, slash),
    key(2.35, -0.264, 32, -59, 19, 0.33, 0.32, 0.11, wing, low, -11),
    key(2.56, -0.141, 11, -32, 12, 0.23, 0.263, 0.043, high, draw, -42),
    key(2.763, 0.36, -19, -11, -20, -0.065, 0.179, -0.022, wing, wing, -188, 1.09),
    key(2.965, -0.152, 21, -23, 8, -0.24, 0.288, -0.078, wind, draw, -351),
    key(3.045, -0.187, 18, -16, 5, -0.206, 0.315, -0.066, wing, draw, -356),
    key(3.126, -0.11, 24, 5, -3, 0.29, 0.266, 0.056, slash, chop, -360),
    key(3.253, -0.204, 35, 28, -12, 0.34, 0.282, 0.084, low, upper, -360),
    key(3.504, -0.18, 24, 16, -5, 0.29, 0.277, 0.069, low, over, -360),
    key(3.866, -0.045, 0, -7, 3, 0.122, 0.186, 0.025, draw, wing, -360),
    ready(4.24, -360),
  ],
  idle: [ready(0), ready(1)],
}
prepareCurves(tracks)
export function twinPose(a, t, p, amount, phase) {
  sampleCurve(tracks[a?.id ?? 'idle'], a?.t || 0, p)
  if (a) {
    p[3] -= 6 * a.turnSpeed || 0
    return
  }
  const breath = 2.7 * t
  p[0] += 0.007 * Math.sin(breath)
  p[1] += 1.3 * Math.cos(breath)
  // Swing opposite the advancing leg. The forearm follows the elbow,
  // then the blade follows the forearm.
  const stride = Math.PI * 2 * phase
  for (let k = 0; k < 2; k++) {
    const side = k ? -1 : 1
    const swing = side * Math.cos(stride - 0.69)
    const reach = side * Math.cos(stride - 0.94)
    const carry = side * Math.cos(stride - 1.13)
    const i = 6 + 6 * k,
      j = 21 + 2 * k
    const pitch = -0.36 + 0.61 * swing
    const bend = 0.69 + 0.47 * reach
    p[i] += (-0.56 - p[i]) * amount
    p[i + 1] += (-Math.cos(pitch) - p[i + 1]) * amount
    p[i + 2] += (Math.sin(pitch) - p[i + 2]) * amount
    p[i + 3] += (-0.47 - p[i + 3]) * amount
    p[i + 4] += (-Math.cos(bend) - p[i + 4]) * amount
    p[i + 5] += (Math.sin(bend) - p[i + 5]) * amount
    p[j + 1] += 1.6 * Math.sin(breath + k)
    p[j] += (-36 + 10 * carry - p[j]) * amount
    p[j + 1] += (-13 - 5 * side + 17 * carry - p[j + 1]) * amount
    p[25 + k] += (61 + 11 * reach - p[25 + k]) * amount
  }
}
