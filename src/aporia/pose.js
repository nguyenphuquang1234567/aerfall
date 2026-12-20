import { prepareCurves, sampleCurve } from '../curves.js'

// Elbow and wrist directions in the torso frame. The last channels aim the
// palm, so the staff stays inside the closed glove during every gesture.
const carry = [-0.55, -0.83, 0.04, -0.39, -0.12, 0.95],
  rest = [-0.4, -0.93, -0.06, -0.18, -0.9, 0.33],
  open = [-0.93, 0.15, -0.33, -0.86, 0.38, 0.3],
  high = [-0.73, 0.64, 0.08, -0.22, 0.87, 0.49],
  draw = [-0.76, 0.05, -0.54, -0.52, 0.64, 0.54],
  point = [-0.56, -0.24, 0.85, 0.27, 0.2, 1],
  palm = [-0.46, -0.39, 0.81, 0.5, 0.51, 0.88],
  signal = [-0.51, -0.73, 0.6, 0.48, 0.87, 0.23],
  brace = [-0.91, -0.31, -0.33, -0.36, -0.81, 0.55],
  plant = [-0.57, -0.79, -0.14, -0.1, -0.36, 0.93]
function key(t, y, p, yaw, bank, R, L, az, alt, roll, step = 0.2, width = 0.21, fold = 0, shift = 0) {
  return [t, [y, p, yaw, bank, step, width, ...R, ...L, 0, fold, shift, az, alt, roll]]
}
const idle = (t) =>
  key(t, -0.026, 2, -14, 1, [-0.55, -0.83, 0.04, -0.39, -0.7, 0.68], rest, -29, 81, 71, 0.14, 0.18)
const aim = (t) => key(t, -0.095, 11, -31, 7, draw, signal, -61, 58, 63, 0.29, 0.266, 0, 0.067)
const fire = (t) => key(t, -0.138, 21, 19, -9, point, open, -4, 17, 67, 0.34, 0.25, 0, -0.074)
const lift = (t) => key(t, 0.12, -12, -15, 8, high, palm, -32, 71, 67, 0.19, 0.19, 0.22)
const vault = (t) => key(t, -0.115, 11, -6, -7, plant, high, -12, 86, 87, 0.31, 0.286)
const wide = (t) => key(t, 0.27, -17, 8, -2, open, open, -62, 41, 110, 0.12, 0.17, 0.56)
const align = (t) => key(t, -0.084, 11, -24, 2, carry, point, -24, 84, 77, 0.21, 0.21)
const tracks = {
  a: [idle(0), aim(0.113), fire(0.267), idle(0.54)],
  b: [
    idle(0),
    key(0.152, -0.061, -6, 24, -10, carry, open, 5, 70, 84),
    key(0.315, -0.126, 13, -31, 6, carry, point, -65, 43, 85),
    idle(0.59),
  ],
  c: [
    idle(0),
    lift(0.24),
    fire(0.44),
    key(0.596, -0.18, 16, 22, -9, point, brace, 3, 31, 81),
    idle(0.86),
  ],
  dash: [
    idle(0),
    key(0.15, -0.154, 39, -21, 14, brace, point, -115, 24, 110, 0.31, 0.27, 0.49),
    idle(0.46),
  ],
  q: [
    idle(0),
    aim(0.32),
    aim(0.94),
    fire(1.084),
    key(1.19, -0.091, 8, 9, -6, palm, open, -14, 33, 77),
    idle(1.55),
  ],
  e: [idle(0), align(0.32), align(1.12), vault(1.25), lift(1.527), vault(1.7), idle(2.18)],
  f: [
    idle(0),
    key(0.32, -0.085, -9, -22, 13, open, palm, -62, 47, 111),
    key(1.27, -0.085, -9, -22, 13, open, palm, -62, 47, 111),
    wide(1.436),
    lift(1.734),
    fire(1.911),
    idle(2.37),
  ],
  r: [
    idle(0),
    key(0.31, -0.083, 8, -11, 1, carry, signal, -18, 79, 83),
    key(0.916, -0.048, -3, 4, -3, carry, palm, -8, 81, 81),
    lift(1.365),
    wide(2.042),
    key(2.848, 0.543, -16, -24, 6, high, open, -22, 72, 81, 0.09, 0.16, 0.88),
    key(3.193, 0.612, -11, 2, -6, high, high, -13, 73, 83, 0.1, 0.143, 0.92),
    key(3.83, 0.37, 12, -29, 7, draw, signal, -48, 52, 89, 0.22, 0.18, 0.64),
    key(4.086, -0.23, 26, 4, -12, plant, point, -12, 84, 89, 0.36, 0.31, 0, -0.11),
    vault(4.45),
    key(5.014, -0.043, 2, 11, -2, carry, signal, -19, 79, 88),
    idle(5.68),
  ],
}
prepareCurves(tracks)
export function staffPose(a, t, out) {
  if (a) sampleCurve(tracks[a.id], a.t, out)
  else {
    out.set(tracks.a[0][1])
    out[0] += 0.012 * Math.sin(t * 2.34)
    out[1] += 1.4 * Math.cos(t * 2.34)
    out[22] += 1.9 * Math.sin(t * 1.57)
    out[12] += 0.079 * Math.sin(t * 2.32)
  }
}
