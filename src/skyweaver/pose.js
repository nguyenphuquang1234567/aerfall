import { prepareCurves, sampleCurve } from '../curves.js'
import { smooth } from '../combat.js'
import { strikes, thunder } from './thunder.js'

// Pose in Liora's facing frame. The off hand leads, then the hips unwind
// before the casting elbow. The wrist is still travelling on contact.
const motion = [
  // time, [sink, pitch, twist, bank, weight, R upper az/el, R fore az/el, L upper, L fore, palm roll R/L]
  [0, [-0.025, 3, -16, 1, 0, 119, -67, 25, -72, 107, -62, 27, -57, 0, 0]],
  [0.13, [-0.122, 15, -4, -4, -0.043, 45, -41, -35, 8, 54, -31, -28, 28, -18, 19]],
  [0.23, [-0.175, 17, -24, -6, -0.063, 66, -28, -41, 34, 27, -12, -19, 36, -31, 24]],
  [0.345, [-0.102, 4, -42, -8, -0.041, 87, 14, 16, 67, 4, 3, -6, 14, -12, 12]],
  [0.475, [-0.061, -11, -38, -11, -0.018, 64, 61, 17, 83, 35, -15, 14, -6, 23, -8]],
  [0.55, [-0.064, -10, -35, -10, -0.016, 59, 64, 12, 85, 48, -19, 25, -11, 29, -12]],
  [0.607, [-0.091, -1, -17, -6, 0.008, 42, 57, 6, 82, 70, -19, 47, -13, 21, -10]],
  [strikes[0], [-0.188, 24, 29, 7, 0.066, 4, -2, -7, 14, 113, -23, 105, -19, -8, 6]],
  [0.735, [-0.207, 31, 37, 10, 0.079, -8, -27, -25, -19, 104, -13, 91, 4, -24, 14]],
  [0.803, [-0.178, 22, 28, 9, 0.066, 1, -26, -33, 4, 65, -5, 27, 26, -29, 9]],
  // Cut back with the left palm, pull the third stroke up through both
  // elbows, then throw both hands down and absorb the fourth in the knees.
  [strikes[1], [-0.14, 12, -4, 0, 0.022, 42, -19, -10, 42, 9, 1, -8, 10, -11, -19]],
  [0.942, [-0.163, 15, -24, -7, -0.013, 71, -18, 14, 38, -5, -18, -18, -7, 5, -24]],
  [1.003, [-0.144, 9, -29, -7, -0.03, 86, -3, 33, 45, 12, -16, -20, 11, 12, -17]],
  [strikes[2], [-0.086, -4, -22, -3, -0.039, 83, 24, 63, 68, 44, 6, 13, 49, 23, -4]],
  [1.197, [-0.062, -13, -7, 3, -0.009, 57, 57, 15, 81, 63, 41, 29, 64, 30, 22]],
  [1.251, [-0.105, -2, 5, 7, 0.016, 41, 44, 12, 69, 49, 28, 24, 51, 11, 16]],
  [strikes[3], [-0.225, 31, 20, 10, 0.069, 17, -13, -3, 7, 26, -24, 9, -4, -14, -9]],
  [1.406, [-0.255, 39, 27, 8, 0.084, 24, -43, -7, -34, 41, -49, 9, -41, -26, -21]],
  [1.56, [-0.169, 19, 12, 4, 0.048, 69, -38, 31, -24, 76, -39, 51, -31, -11, -9]],
  [1.742, [-0.065, 4, -10, -1, -0.012, 108, -51, 66, -39, 98, -49, 56, -33, 7, 7]],
  [thunder.length, [-0.025, 3, -16, 1, 0, 119, -67, 25, -72, 107, -62, 27, -57, 0, 0]],
]
prepareCurves({ motion })
const angles = new Float32Array(15)
const rad = Math.PI / 180

export function weavePose(t, p) {
  sampleCurve(motion, t, angles)
  p[0] = angles[0]
  p[1] = angles[1]
  p[2] = angles[2]
  p[3] = angles[3]
  p[4] = 0.13
  p[5] = 0.19
  // Interpolating direction angles avoids a collapsed elbow halfway through
  // an overhead arc. The actor mirrors the lateral axis for the left arm.
  for (let i = 0; i < 4; i++) {
    const az = rad * angles[5 + 2 * i],
      el = rad * angles[6 + 2 * i]
    p[6 + 3 * i] = -Math.sin(az) * Math.cos(el)
    p[7 + 3 * i] = Math.sin(el)
    p[8 + 3 * i] = Math.cos(az) * Math.cos(el)
  }
  p[18] = p[19] = 0
  p[20] = angles[4]
  p[21] = angles[13] * rad
  p[22] = angles[14] * rad
}

// Keep the rear heel locked. The lead foot takes one real step and lifts
// clear of the floor again before closing, instead of tweening both ankles.
export function weaveStep(t, foot) {
  const step = smooth(0.065, 0.247, t) - smooth(1.546, 1.84, t)
  const lift = 4 * step * (1 - step)
  foot.localX = 0.19 + 0.094 * step
  foot.localZ = 0.09 + 0.157 * step
  foot.height = 0.076 * lift - 0.003
  foot.pitch = 0.19 * lift
}

export function weaveGrip(t, right) {
  const fist = smooth(0.025, 0.16, t) - smooth(0.225, 0.43, t)
  const pull = right
    ? smooth(0.51, 0.657, t) - smooth(0.672, 0.782, t)
    : smooth(0.66, 0.789, t) - smooth(0.82, 0.904, t)
  const clasp = smooth(0.94, 1.052, t) - smooth(1.07, 1.18, t)
  const release = smooth(1.22, 1.316, t) - smooth(1.37, 1.58, t)
  return (
    0.16 +
    0.6 * fist +
    0.79 * pull +
    0.57 * clasp +
    0.68 * release -
    0.146 * (smooth(0.24, 0.45, t) - smooth(1.47, 1.86, t))
  )
}
