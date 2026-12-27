// Pose score for the first ultimate, in seconds and degrees. Interpolate
// components in the dancer's body frame before solving the joint rotations.
import * as T from 'three'
import { elevation, queenScale } from '../../../src/ice/ascent.js'

const { PI, cos, sin, min, max } = Math
const deg = PI / 180
const ease = (a, b, t) => {
  const k = min(1, max(0, (t - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
const hold = (a, b, c, d, t) => ease(a, b, t) - ease(c, d, t)
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const quat = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x * deg, y * deg, z * deg, 'YXZ'))
const world = (b) => b.getWorldQuaternion(new T.Quaternion())

// Nonuniform Hermite splines. Limit tangents at the extrema so a tucked
// knee and articulated fingers cannot overshoot their authored ranges.
export function phrase(rows) {
  const tangent = rows.map((b, i) =>
    b.map((value, j) => {
      const a = rows[i - 1],
        c = rows[i + 1]
      if (!a || !c) return 0
      const l = (value - a[j]) / (b[0] - a[0]),
        r = (c[j] - value) / (c[0] - b[0])
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
    }),
  )
  return (t) => {
    let i = 0
    while (i < rows.length - 2 && t > rows[i + 1][0]) i++
    const a = rows[i],
      b = rows[i + 1],
      d = b[0] - a[0],
      x = min(1, max(0, (t - a[0]) / d))
    return a
      .slice(1)
      .map(
        (f, j) =>
          f +
          (b[j + 1] - f) * x * x * (3 - 2 * x) +
          d * x * (1 - x) * ((1 - x) * tangent[i][j + 1] - x * tangent[i + 1][j + 1]),
      )
  }
}

// Weight transfer, preload, shoulder rotation and the head spotting each
// change of facing. Chest and head values are relative to the pelvis.
const line = phrase([
  // time   yaw     roll    pitch, twist, tilt   gaze yaw, pitch, tilt
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0.19, -7, -1, 4, -10, 4, 2, 6, -3],
  [0.42, -27, -5, 24, -15, 8, 12, 28, -8],
  [0.57, -18, -2, 14, 16, 4, 43, 4, -6],
  [0.76, 72, 4, -4, 28, -5, 18, -12, 1],
  [0.99, 230, 8, -11, 12, -9, 45, -10, -6],
  [1.19, 332, 1, -11, 7, -12, 26, -12, 6],
  [1.38, 373, -5, -2, -5, 6, -16, 7, 6],
  [1.67, 389, -3, 27, -29, 9, -40, 31, -3],
  [1.85, 377, 3, 6, -15, 7, -31, -9, -6],
  [2.24, 331, 9, -15, -9, -6, 13, -20, 2],
  [2.74, 318, 4, -8, 21, -12, 39, -12, 8],
  [3.32, 346, -4, -4, 19, -6, 24, 5, 3],
  [3.89, 378, -7, 3, -4, 7, -19, 12, -5],
  [4.21, 401, -4, 13, -21, 13, -44, 12, -7],
  [4.54, 335, -14, 8, -30, 6, -44, -6, 8],
  [4.86, 136, -23, -5, -11, -11, -45, -13, -6],
  [5.15, -19, -7, 17, 10, -7, -24, 9, -1],
  [5.31, -43, 4, 24, -10, 3, -28, 20, 5],
  [5.64, -64, 22, 13, -4, 7, 16, -5, -13],
  [6.13, -40, 29, -5, 17, 3, 25, -9, -17],
  [6.58, 1, 15, 4, 22, -7, 38, 9, -6],
  [6.89, 38, -6, 25, 26, -11, 32, 8, 10],
  [7.32, 69, -30, 12, -19, -7, -28, -6, 15],
  [7.66, 32, -26, -4, -21, 1, -38, 1, 1],
  [7.99, -11, 3, 21, 23, 12, 34, 19, -9],
  [8.26, 66, 18, 8, 29, 10, 47, 5, -5],
  [8.54, 226, 29, -11, 17, -7, 33, -17, 7],
  [8.84, 344, 9, 6, -7, -10, 20, 6, 4],
  [9.02, 379, -7, 24, 16, 2, 37, 16, 10],
  [9.41, 414, -28, 3, 17, -6, -3, -5, 16],
  [9.79, 388, -12, -7, -19, -5, -32, 10, 3],
  [10.02, 349, 4, 18, -24, 7, -7, 17, -4],
  [10.39, 323, 11, 0, 7, 1, 31, 1, -1],
  [10.96, 337, 3, -11, 27, 9, 37, -19, 1],
  [11.44, 378, -6, -14, 12, 5, -5, -22, -2],
  [11.63, 388, -3, -4, -8, -1, -23, 0, -8],
  [11.96, 369, 8, 29, -26, -13, -12, 31, -9],
  [12.32, 331, 2, 12, 4, -5, 12, 10, 2],
  [12.77, 308, -9, -9, 12, 7, 35, 0, 9],
  [13.11, 356, 5, 16, 32, 8, 33, 21, -7],
  [13.52, 396, 9, 3, 2, -4, -14, 13, -11],
  [13.78, 379, 2, -8, -27, -10, -48, 2, -1],
  [14.16, 211, -14, -14, -19, 4, -42, -12, 7],
  [14.46, 50, -9, 3, 2, 7, -27, 4, 2],
  [14.75, -23, 3, 29, 18, 9, 21, 37, -4],
  [14.96, -37, 6, 21, 22, 2, 18, 34, -7],
  [15.36, -24, 3, 1, 22, -7, 8, 14, -5],
  [15.79, -9, -4, -4, 13, -2, -5, 8, 5],
  [16.17, 7, -2, 3, -2, 6, -8, 8, 3],
  [16.55, 0, 0, 0, 0, 0, 0, 0, 0],
])

// Each arm has its own phrasing. The first pair is the upper arm's
// azimuth and elevation. The next pair bends the elbow. Delay the hand
// and pronation independently from the shoulder. Angles are degrees.
const left = phrase([
  [0, 15, -51, 32, 12, 0, -20, 0],
  [0.34, -12, -66, 31, 3, -18, -12, 0.5],
  [0.61, 33, -34, 47, 24, -32, 16, 0.83],
  [0.89, 48, 10, 48, 21, -23, 31, 0.74],
  [1.22, 21, 38, 26, 26, 11, 18, 0.12],
  [1.65, -35, -32, 19, 9, -29, -19, 0.25],
  [1.97, 28, -20, 29, 10, -23, 8, 0.46],
  [2.45, 43, 37, 30, 31, -12, 34, 0.39],
  [2.89, 12, 64, 6, 6, 18, 43, 0.09],
  [3.58, -29, 14, 12, 27, 6, 14, 0.04],
  [4.15, 3, -43, 42, 16, -23, -13, 0.63],
  [4.66, 58, -21, 50, 47, -17, 14, 0.8],
  [5.08, 13, 37, 8, 22, 14, 28, 0.14],
  [5.52, -49, -30, 14, 1, -16, -21, 0.3],
  [6.09, -36, -19, 26, 13, -22, -24, 0.05],
  [6.53, -14, 16, 36, 25, -3, 9, 0.21],
  [6.9, 47, -25, 49, 35, -16, 24, 0.5],
  [7.33, 53, 22, 22, 13, 5, 26, 0.04],
  [7.65, 26, 44, 17, 10, 14, 51, 0.12],
  [8.08, -5, -19, 39, 8, -23, -7, 0.45],
  [8.47, 42, -36, 50, 54, -5, 32, 0.87],
  [8.79, 35, 16, 32, 29, 5, 12, 0.17],
  [9.13, 3, 28, 12, 15, 1, -17, 0.05],
  [9.47, 51, 7, 32, 24, 9, 19, 0.1],
  [10.03, 7, -55, 27, 4, -26, -17, 0.66],
  [10.6, -34, -19, 11, 6, -16, -31, 0.11],
  [11.34, -12, 25, 18, 22, 14, 9, 0.16],
  [11.96, -38, 1, 9, 17, 7, -15, 0.28],
  [12.55, 46, -29, 48, 38, -21, 18, 0.67],
  [13.05, 67, -10, 13, 21, -8, 36, 0.1],
  [13.54, 27, 56, 10, 16, 3, 27, 0.21],
  [13.96, 48, 13, 33, 19, -12, 3, 0.48],
  [14.33, 36, -17, 52, 45, -11, 26, 0.7],
  [14.79, -35, -43, 17, 6, -19, -8, 0.16],
  [15.46, -13, -48, 30, 14, -15, 3, 0.14],
  [16.12, 4, -34, 40, 4, -8, 10, 0.2],
  [16.55, 17, -53, 37, 11, 0, -16, 0],
])
const right = phrase([
  [0, 15, -50, 28, 11, 0, -22, 0],
  [0.45, 64, -41, 45, 53, -13, 20, 0.57],
  [0.77, 42, -19, 52, 41, -23, 16, 0.92],
  [1.14, -9, -29, 20, 10, -14, -14, 0.27],
  [1.46, -32, -4, 16, 16, -18, -8, 0.04],
  [1.74, 34, -44, 34, 23, -29, 9, 0.57],
  [2.26, -26, -27, 20, 5, -21, -11, 0.29],
  [2.77, 16, -51, 38, 22, -22, 15, 0.45],
  [3.48, 22, -3, 23, 27, 8, 44, 0.13],
  [3.94, -14, 38, 17, 21, 18, 29, 0.06],
  [4.44, -28, 5, 14, 8, -12, 1, 0.16],
  [4.83, 40, -34, 50, 20, -19, -4, 0.78],
  [5.29, 51, -41, 40, 39, -23, 22, 0.49],
  [5.83, 54, 23, 26, 18, 12, 34, 0.09],
  [6.34, 28, 36, 14, 19, -3, 12, 0.06],
  [6.84, 1, -47, 35, 12, -20, -19, 0.44],
  [7.34, -46, -25, 15, -6, -13, -16, 0.13],
  [7.8, -9, 14, 13, 25, 6, 12, 0.2],
  [8.28, 21, 4, 42, 34, -17, 11, 0.33],
  [8.61, 47, -32, 54, 24, -19, 6, 0.81],
  [8.97, -7, -44, 21, 5, -16, -18, 0.31],
  [9.51, -35, 14, 17, 18, 8, -8, 0.07],
  [10.01, 49, -38, 59, 52, -27, 25, 0.92],
  [10.4, 61, -20, 56, 52, -21, 51, 0.63],
  [10.96, 38, 33, 28, 24, 1, 31, 0.18],
  [11.5, 9, 72, 12, 6, 12, 8, 0.29],
  [11.97, 65, -16, 19, -16, -29, -16, 0.9],
  [12.25, 63, -28, 13, 4, -17, 6, 0.67],
  [12.72, 26, -15, 35, 19, 4, 46, 0.24],
  [13.12, -24, -43, 19, 16, -20, 8, 0.37],
  [13.6, -19, -25, 23, 1, -26, -7, 0.24],
  [14.21, 29, 16, 53, 19, -21, 8, 0.59],
  [14.76, 21, -42, 23, 8, -13, -15, 0.56],
  [15.08, 34, -48, 37, 26, -12, -6, 0.37],
  [15.5, 49, -39, 43, 52, -2, -3, 0.07],
  [15.74, 56, -38, 32, 53, 5, -5, 0.09],
  [16.19, 42, -43, 38, 31, -16, -18, 0.57],
  [16.55, 16, -47, 27, 10, 0, -24, 0],
])

const legs = phrase([
  // air tuck, knee compression, hip bias and toe point
  [0, 0, 0, 0, 0],
  [0.26, 0.024, 0.36, 0.54, 0.23],
  [0.445, 0.21, 1.21, 0.91, 0.24],
  [0.61, 0.49, 0.22, 0.83, 0.64],
  [0.94, 0.95, 0, 0.25, 1],
  [1.28, 0.87, 0, -0.31, 1],
  [1.53, 0.45, 0.28, 0.19, 0.61],
  [1.67, 0.29, 1.08, 0.76, 0.2],
  [1.87, 0.64, 0.12, 0.43, 0.58],
  [2.35, 0.93, 0, -0.26, 1],
  [2.96, 0.52, 0, 0.22, 0.89],
  [3.52, 0.22, 0, 0.4, 0.94],
  [4.18, 0.46, 0.27, 0.87, 0.8],
  [4.67, 0.92, 0, 0.1, 1],
  [5.09, 0.45, 0.11, -0.33, 0.74],
  [5.28, 0.14, 0.76, 0.48, 0.46],
  [5.57, 0.44, 0.11, 0.35, 0.84],
  [6.23, 0.94, 0, -0.39, 1],
  [6.59, 0.52, 0.06, -0.78, 0.85],
  [6.88, 0.25, 0.87, -0.97, 0.36],
  [7.41, 0.86, 0, 0.41, 1],
  [7.81, 0.39, 0.12, -0.23, 0.81],
  [8, 0.17, 0.68, -0.84, 0.47],
  [8.49, 0.83, 0, -0.09, 0.96],
  [8.81, 0.43, 0.13, -0.54, 0.7],
  [9, 0.15, 0.7, -0.77, 0.44],
  [9.35, 0.67, 0.02, 0.16, 0.9],
  [9.63, 0.71, 0, 0.87, 0.98],
  [9.99, 0.26, 0.89, 0.98, 0.39],
  [10.5, 0.67, 0, 0.26, 0.94],
  [11.13, 0.92, 0, -0.34, 1],
  [11.6, 0.72, 0.02, -0.11, 0.96],
  [11.98, 0.19, 0.44, 0.52, 0.71],
  [12.68, 0.49, 0, 0.1, 0.94],
  [13.13, 0.31, 0.21, -0.28, 0.78],
  [13.64, 0.61, 0, 0.67, 0.96],
  [14.24, 0.96, 0, 0.15, 1],
  [14.59, 0.77, 0.09, 0.46, 0.81],
  [14.79, 0.51, 1.23, 0.94, 0.06],
  [15.05, 0.21, 0.83, 0.75, 0.09],
  [15.41, 0.1, 0.14, 0.42, 0.29],
  [15.75, 0, 0.07, 0.06, 0.23],
  [16.55, 0, 0, 0, 0],
])

// Direct the long axes in the local thorax frame. Transporting both
// upper and lower arm with the same scapula keeps the elbow connected
// when the chest rotates. Wrist, fingers and cuff catch up separately.
function axis(side, yaw, lift, roll) {
  return new T.Quaternion()
    .setFromEuler(new T.Euler(0, -side * yaw * deg, side * (lift - 90) * deg, 'YZX'))
    .multiply(new T.Quaternion().setFromAxisAngle(v(0, 1, 0), side * (180 + roll) * deg))
}
function orient(b, q) {
  b.quaternion.copy(world(b.parent).invert().multiply(q)).normalize()
}
function aim(b, dir) {
  const d = dir.clone().normalize().applyQuaternion(world(b).invert())
  b.quaternion.multiply(new T.Quaternion().setFromUnitVectors(v(0, 1, 0), d)).normalize()
}
function turn(b, q) {
  orient(b, q.multiply(world(b)))
}
const digitNames = ['Index', 'Middle', 'Ring', 'Pinky']
function arms(b, t, sign, torso, score) {
  const { left, right, point, sword } = score
  const side = sign === 1 ? 'Left' : 'Right',
    channel = sign === 1 ? left : right
  const [yaw, lift] = channel(t)
  const [az, el, bend, arc] = channel(t - 0.065)
  const [wy, wl, wb, wa, wrist, roll, curl] = channel(t - 0.115)
  const hand = sign < 0 && sword ? hold(14.91, 15.5, 15.84, 16.46, t) : 0
  const shoulder = b[side + 'Shoulder']
  turn(shoulder, quat(-3, -sign * (yaw - 16) * 0.21, sign * (lift + 45) * 0.113))
  const upper = axis(sign, yaw, lift, -11 + 0.22 * roll)
  const lower = axis(sign, az + bend, el + arc, roll)
  const brush = axis(sign, wy + wb + 6 - 11 * hand, wl + wa + wrist, roll - 12)
  const returnBlade = sign < 0 && sword ? hold(14.12, 14.78, 16.2, 16.53, t) : 0
  if (returnBlade) {
    // Orient the elbow hinge towards the hand. Swing along the forearm,
    // then supinate with the thumb leading up and out. Only a few degrees
    // of that turn belong to the wrist itself.
    const y = v(0, 1, 0),
      fore = y.clone().applyQuaternion(lower)
    const local = fore.clone().applyQuaternion(upper.clone().invert())
    const swivel = Math.atan2(-local.x, -local.z)
    const elbow = upper.clone().multiply(new T.Quaternion().setFromAxisAngle(y, swivel))
    const spread = hold(14.58, 15.58, 15.79, 16.39, t)
    const palm = elbow
      .clone()
      .premultiply(new T.Quaternion().setFromUnitVectors(y.clone().applyQuaternion(elbow), fore))
      .multiply(new T.Quaternion().setFromAxisAngle(y, deg * (13 + 85 * spread)))
    const fingers = palm
      .clone()
      .premultiply(new T.Quaternion().setFromUnitVectors(fore, y.clone().applyQuaternion(brush)))
      .multiply(new T.Quaternion().setFromAxisAngle(y, deg * 10 * hand))
    const cuff = lower.clone()
    upper.slerp(elbow, returnBlade)
    lower.slerp(palm, returnBlade)
    brush.slerp(fingers, returnBlade)
    // Preserve the sleeve's hanging orientation as the arm turns inside it.
    b.RightDrape1.quaternion.premultiply(lower.clone().invert().multiply(cuff))
  }
  orient(b[side + 'Arm'], torso.clone().multiply(upper))
  orient(b[side + 'ForeArm'], torso.clone().multiply(lower))
  orient(b[side + 'Hand'], torso.clone().multiply(brush))
  for (const [i, finger] of digitNames.entries())
    for (let k = 1; k <= 3; k++) {
      const bone = b[side + 'Hand' + finger + k]
      const close = channel(t - 0.108 - i * 0.024 - k * 0.016)[6]
      const tip = point && sign < 0 && i === 0 ? point(t) : 0
      const amount =
        (k === 1 ? 0.65 : k === 2 ? 1 : 0.81) * (close * (1 - tip) * (27 + 5 * i) - 5 - 7 * hand)
      bone.rotateZ(sign * deg * amount)
      if (k === 1) bone.rotateX(sign * (i - 1.5) * 0.061 * (1 - curl))
    }
  b[side + 'HandThumb1'].rotateY(sign * deg * (17 * curl - 9 * hand))
}
function feet(b, t, { legs, swapAt, skate, turnout }) {
  const spread = turnout?.(t)
  const action = skate?.(t)
  const [tuck, load, bias] = legs(t)
  const swap = swapAt ? swapAt(t) : hold(5.125, 5.505, 8.81, 9.15, t)
  const [late] = legs(t - 0.076)
  const [, , , ankle] = legs(t - 0.056)
  const stance = hold(0.05, 0.48, 14.98, 15.64, t)
  for (const sign of [1, -1]) {
    const side = sign === 1 ? 'Left' : 'Right',
      free = sign === 1 ? swap : 1 - swap
    const knee = tuck * free
    let flex = 0.138 + 0.318 * load + 0.247 * knee - 0.089 * free * (1 - tuck)
    let fold =
      0.164 +
      0.306 * load +
      0.188 * free +
      (0.831 - 0.246 * load) * late * free +
      0.068 * tuck * (1 - free)
    let pitch = 0.74 - 0.52 * ankle - 0.63 * late * free + 0.045 * load
    if (action) {
      const k = sign === 1 ? 1 : 4
      flex += (action[k] * deg - flex) * action[0]
      const kneeAngle = action[k + 1] * deg
      fold += (kneeAngle - action[k] * deg - fold) * action[0]
      pitch += (action[k + 2] * deg - fold - pitch) * action[0]
    }
    // Open a working leg from the hip. Carry its knee and instep
    // through the same swing so the foot never twists independently.
    const arc = (spread?.[sign === 1 ? 0 : 1] || 0) * deg * sign
    const lift = (dir) => (arc ? dir.applyAxisAngle(v(0, 0, 1), arc) : dir)
    aim(
      b[side + 'UpLeg'],
      lift(v(-sign * (0.013 + (0.044 + 0.007 * knee - 0.005 * load) * stance), -cos(flex), sin(flex))),
    )
    aim(
      b[side + 'Leg'],
      lift(
        v(sign * (-0.029 + 0.052 * sin(PI * swap) ** 2 + 0.005 * knee) * stance, -cos(fold), -sin(fold)),
      ),
    )
    aim(b[side + 'Foot'], lift(v(sign * 0.032, -cos(pitch), sin(pitch))))
  }
  const x = bias * 0.079,
    y = 0.056 - 0.119 * load - 0.027 * load * load
  return v(x, y, -load * 0.073)
}

const rime = { line, legs, left, right, elevation, sword: true }
export function pose(b, t, score = rime) {
  const { line, elevation } = score
  const [heading, bank, lean, twist, tilt, aimYaw, aimPitch, aimRoll] = line(t)
  const shift = feet(b, t, score)
  const body = quat(0, 0, bank).multiply(quat(0, heading, 0))
  if (score.recline) body.multiply(quat(-score.recline(t)[0], 0, 0))
  // Pivot the roll about the pelvic girdle. Project the weight over
  // the planted ankle before uncoiling into the next turn.
  const pivot = v(0, 1.34, 0)
  const offset = pivot.clone().sub(pivot.applyQuaternion(body)).add(shift.applyQuaternion(body))
  const [, , low, coil, side] = line(t - 0.071)
  turn(b.Spine, quat(0.4 * low, 0.32 * coil, 0.42 * side))
  turn(b.Spine1, quat(0.26 * lean, 0.29 * twist, 0.27 * tilt))
  turn(b.Spine2, quat(0.34 * lean, 0.39 * twist, 0.31 * tilt))
  const chest = quat(lean * 0.86, twist * 0.92, tilt * 0.82)
  const face = quat(aimPitch, aimYaw, aimRoll)
  const neck = face.clone().multiply(quat(lean, twist, tilt).invert())
  turn(b.Neck, new T.Quaternion().slerp(neck, 0.37))
  turn(b.Head, new T.Quaternion().slerp(neck, 0.63))
  // These locks are skinned under Spine2, not Head. Follow the parting
  // with the head while the lower parts of the locks trail the turn.
  const skull = b.Head.getWorldPosition(v())
  for (const name of [
    'LeftLock1',
    'RightLock1',
    ...Array.from({ length: 7 }, (_, i) => 'Hair' + i + '1'),
  ]) {
    const part = b[name],
      delta = new T.Quaternion().slerp(neck, name.endsWith('Lock1') ? 0.7 : 0.48)
    const p = part.getWorldPosition(v()).sub(skull).applyQuaternion(delta).add(skull)
    part.position.copy(part.parent.worldToLocal(p))
    turn(part, delta)
  }
  arms(b, t, 1, chest, score)
  arms(b, t, -1, chest, score)
  b.Hips.position.add(offset.divideScalar(queenScale).applyQuaternion(body.clone().invert()))
  b.Root.quaternion.copy(body)
  b.Root.position.set(0, elevation(t) / queenScale, 0)
}
