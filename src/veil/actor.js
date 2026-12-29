import * as T from 'three'
import { pillarEnd, releaseTime, tempestEnd } from './tempest.js'
import { dirgeEnd, strikes, transits, orbitEnd } from './duel.js'
import { clamp, smooth, turn } from '../combat.js'
import { footwork, landing, posePlayer, arcHeight } from '../rift/motion.js'
import { lookingGlass } from './glass.js'
import { drape, fitDrape } from './drape.js'
import { fitHands } from './hands.js'
const { sin, cos, abs, sqrt, exp, max } = Math
const V = T.Vector3,
  Q = T.Quaternion
// Sleeve-bearing arms need lateral clearance all the way round the hat.
// Chest-space upper arm and forearm, palm twist, closing of fingers.
const palm = [0.86, -0.75, 0.39, 0.49, 0.19, 0.92, -1.51, 0.14],
  low = [0.69, -1, 0.16, 0.44, -0.85, 0.41, -0.38, 0.21],
  conjure = [1, -0.69, 0.52, 0.23, 0.46, 1, -1.3, 0.32],
  feather = [1, -0.29, 0.29, 0.86, 0.46, 0.42, -1.58, 0.08],
  reach = [0.68, -0.01, 0.82, -0.15, 0.1, 1, -0.24, 0.03],
  loose = [0.94, -0.48, -0.34, 0.89, -0.51, -0.18, -0.5, 0.25],
  raise = [1, 0.09, 0.39, 0.78, 0.92, 0.48, -0.72, 0.09],
  clutch = [0.94, -0.48, 0.82, -0.16, 0.32, 1, -0.77, 0.57],
  drop = [0.81, -0.45, 0.85, 0.23, -0.58, 0.91, -0.31, 0.15],
  flare = [1, 0.15, 0.29, 1, 0.07, 0.46, -0.33, 0.065],
  trail = [1, -0.25, -0.49, 0.83, -0.33, -0.55, -0.75, 0.31]
const pose = (dip, twist, lean, bank, l, r, shift = 0) => [dip, twist, lean, bank, ...l, ...r, shift]
const rest = pose(0.033, -0.17, 0.036, 0.06, palm, low, 0.014),
  ready = pose(0.028, -0.07, 0.01, 0.015, palm, loose),
  inhale = pose(0.095, -0.11, 0.145, -0.05, conjure, clutch, -0.024),
  flareUp = pose(0.018, 0.05, -0.13, 0.01, raise, raise),
  unfurl = pose(0.031, -0.06, -0.09, 0.035, flare, flare),
  fall = pose(0.124, 0.066, 0.28, 0.04, low, low),
  snapL = pose(0.081, -0.45, 0.171, -0.127, reach, trail, -0.042),
  snapR = pose(0.074, 0.44, 0.135, 0.115, trail, reach, 0.034),
  arcL = pose(0.022, 0.35, -0.07, 0.132, raise, low, 0.03),
  arcR = pose(0.022, -0.346, -0.064, -0.121, low, raise, -0.03),
  bow = pose(0.152, 0.04, 0.317, 0.042, drop, drop, 0.012),
  left = pose(0.055, -0.37, 0.03, -0.103, flare, conjure, -0.038),
  right = pose(0.061, 0.37, 0.04, 0.112, conjure, flare, 0.04)
// The wrist stays forward of the brim. Lead with the elbow on the lift,
// rotate the palm last and let each hand release on a separate arc.
const high = [1, 0.19, 0.26, 0.74, 1, 0.55, -1.02, 0.086]
const crown = [1, 0.29, 0.22, 0.62, 1, 0.67, -0.83, 0.1]
const open = [1, 0.045, 0.13, 0.92, 0.32, 0.4, -1.42, 0.045]
const pointDown = [0.8, -0.34, 0.67, 0.18, -0.91, 0.64, -0.55, 0.13]
const drift = [0.78, -0.87, -0.18, 0.62, -0.81, 0.095, -0.71, 0.26]
// Both palms turn through the front toward the sky. The glove axes
// share a bind frame, while the pose track stores right-hand roll mirrored.
function offering(dip, twist, lean, bank, left, right, roll, shift = 0) {
  const p = pose(dip, twist, lean, bank, left, right, shift)
  p[10] = -roll
  p[18] = roll
  return p
}
const scoop = [0.84, -0.89, 0.18, 0.71, -0.31, 0.57, 0, 0.19]
const afloat = [1, -0.62, 0.14, 0.9, -0.08, 0.38, 0, 0.1]
// The two seals face the player. Draw the elbows in before driving
// the wrists forward, then let the right sleeve follow across her face.
const fan = [1, -0.29, 0.17, 0.97, 0.32, 0.44, 0, 0.02]
const fanHigh = [1, -0.21, 0.14, 0.89, 0.31, 0.42, 0, 0.01]
const drawIn = [1, -0.26, 0.38, 0.45, 0.32, 1, 0, 0.31]
const push = [0.24, -0.53, 1, -0.47, 0.092, 1, 0, 0.018]
const brace = [0.52, -1.06, 1, -0.51, 0.29, 1, 0, 0.104]
const follow = [0.32, -0.46, 1, -0.55, 0.02, 1, 0, 0.05]
const volleys = []
for (let i = 0; i < 6; i++) {
  const t = strikes[i],
    s = i % 2 ? 1 : -1
  volleys.push(
    [
      t - 0.64,
      pose(
        0.039,
        -0.23 * s,
        -0.086,
        -0.093 * s,
        s > 0 ? feather : conjure,
        s > 0 ? conjure : feather,
        -s * 0.023,
      ),
    ],
    [
      t - 0.285,
      pose(
        0.062,
        0.255 * s,
        0.135,
        0.087 * s,
        s > 0 ? trail : pointDown,
        s > 0 ? pointDown : trail,
        0.035 * s,
      ),
    ],
    [
      t - 0.09,
      pose(0.078, 0.32 * s, 0.165, 0.112 * s, s > 0 ? loose : low, s > 0 ? low : loose, 0.052 * s),
    ],
  )
}
function levitate(t) {
  let y =
    3.32 +
    2.54 * smooth(0.63, 3.42, t) +
    0.56 * smooth(3.8, 5.87, t) +
    0.33 * smooth(6.16, 6.76, t) -
    0.84 * smooth(6.79, 7.38, t) +
    0.125 * sin(2.43 * t) +
    0.92 * smooth(13.85, 14.92, t) -
    1.34 * smooth(15.9, 16.67, t)
  for (const hit of strikes) y -= 0.2 * exp(-((t - hit + 0.13) ** 2) / 0.048)
  return y
}
// A different line of action for each sweep. Off-hand opens first,
// elbow follows the torso, wrist lags into each escapement click.
const pullThread = [0.73, -0.57, 0.76, -0.63, 0.75, 0.82, 1.74, 0.25]
const pinch = [0.58, -0.58, 0.87, -0.77, 0.86, 1, 2.23, 0.41]
const tipHat = [0.71, -0.22, 0.74, -0.52, 0.93, 0.18, 0.54, 0.12]
const flightKeys = []
for (let j = 0; j < 5; j++) {
  const t = transits[j],
    side = j % 2 ? -1 : 1
  flightKeys.push(
    [
      t - 0.63,
      pose(
        0.031,
        0.24 * side,
        -0.094,
        0.085 * side,
        side > 0 ? high : feather,
        side > 0 ? feather : high,
        0.037 * side,
      ),
    ],
    [
      t - 0.23,
      pose(
        0.054,
        -0.12 * side,
        0.042,
        -0.055 * side,
        side > 0 ? clutch : flare,
        side > 0 ? flare : clutch,
      ),
    ],
    [
      t + 0.025,
      pose(
        0.085,
        -0.31 * side,
        0.162,
        -0.113 * side,
        side > 0 ? pointDown : loose,
        side > 0 ? loose : pointDown,
        -0.045 * side,
      ),
    ],
    [
      t + 0.197,
      pose(
        0.076,
        -0.27 * side,
        0.13,
        -0.101 * side,
        side > 0 ? low : loose,
        side > 0 ? loose : low,
        -0.038 * side,
      ),
    ],
  )
}
function orbitHeight(t) {
  let y =
    3.83 +
    1.35 * smooth(2.78, 4.03, t) +
    0.55 * smooth(4.2, 5.6, t) -
    1.71 * smooth(6.12, 6.92, t) +
    0.64 * smooth(7.24, 8.03, t) -
    1.44 * smooth(8.04, 8.91, t) +
    0.13 * sin(2.75 * t) +
    1.12 * smooth(14.46, 15.31, t) -
    0.89 * smooth(15.37, 15.84, t)
  for (const b of transits) y -= 0.26 * exp(-((t - b - 0.026) ** 2) / 0.04)
  return y
}
// Vesper Tempest. Lead the first arc with the elbow, rolling the wrist
// above the brim. Keep the far sleeve clear when the index takes the spark.
const veilFace = [0.61, -0.46, 1, -0.75, 0.32, 0.83, 0.85, 0.29]
const turnPalm = [0.7, 0.1, 1, 0.32, 0.6, 1, 2.29, 0.15]
const thunderArm = [0.92, 0.94, 0.46, 0.46, 0.73, 0.83, 3.14, 0.43]
const thunderPull = [1, 0.64, 0.28, 0.61, 0.73, 0.87, 3.09, 0.64]
const castDown = [...pointDown.slice(0, 6), 1.06, 0.13]
const snowArm = [1, 0.07, 0.4, 0.71, 0.86, 0.68, -1.32, 0.09]
const wishArm = [1, 0.17, 0.38, 0.61, 1, 0.51, -0.94, 0.57]
const cross = [0.54, -0.56, 1, -1, 0.07, 0.64, -0.82, 0.18]
// Eight seals. Her right hand leads under the chin. The left crosses
// in front, with a deeper elbow so the two wrists can pass in profile.
const beckonNear = [0.54, -0.68, 0.65, -0.12, 0.22, 1, 0, 0.09]
const beckonFar = [0.44, -0.58, 0.65, -0.51, 0.36, 0.84, 0, 0.13]
const foldNear = [0.36, -0.57, 1, -0.9, 0.46, 0.68, 0, 0.29]
const foldFar = [0.12, -0.33, 1, -1, 0.39, 0.25, 0, 0.31]
const guardNear = [0.27, -0.24, 1, -0.9, 0.5, 0.68, 0, 0.39]
const guardFar = [0.12, -0.017, 1, -1, 0.39, 0.25, 0, 0.39]
const castOut = [0.64, -0.52, 1, 0.03, -0.1, 1, 0, 0.09]
const spreadArms = [1, -0.6, 0.24, 1, -0.28, 0.27, 0, 0.01]
// Base, middle, tip flexion, then spread at the base. Keep the thumb
// opposed and let the little finger close further than the index.
const cradle = [
  [0.16, 0.16, 0.09, 0.09],
  [0.13, 0.29, 0.13, -0.14],
  [0.19, 0.38, 0.16, -0.03],
  [0.26, 0.46, 0.21, 0.064],
  [0.33, 0.53, 0.24, 0.18],
]
const seal = [
  [0.18, 0.15, 0.085, 0.405],
  [0.4, 0.46, 0.15, 0.267],
  [0.53, 0.54, 0.21, 0.146],
  [0.57, 0.56, 0.22, -0.058],
  [0.66, 0.59, 0.24, -0.185],
]
const leadIndex = [0.045, 0.13, 0.07, -0.008]
const star = [
  [0.15, 0.16, 0.09, 0.12],
  [0.02, 0.05, 0.025, -0.072],
  [0.32, 0.45, 0.16, -0.012],
  [0.5, 0.57, 0.19, 0.019],
  [0.61, 0.62, 0.23, 0.104],
]
const sweep = [0.87, 0.01, 0.54, 0.95, -0.13, 0.29, -1.35, 0.04]
const breathe = [1, -0.53, 0.21, 0.92, -0.23, 0.52, -1.41, 0.075]
const gustAt = (t) => smooth(6.03, 6.66, t) * (1 - smooth(7.14, 8.37, t))
function stormHeight(t) {
  return (
    0.74 +
    1.08 * smooth(1.15, 2.29, t) +
    0.46 * smooth(3.31, 4.64, t) -
    1.98 * smooth(4.78, 6.1, t) +
    2.47 * smooth(6.25, 7.75, t) -
    0.75 * smooth(9.39, 9.96, t) +
    0.56 * smooth(10.45, 11.67, t) -
    0.58 * smooth(12.32, 12.93, t) -
    1.56 * smooth(12.99, 13.78, t) +
    0.44 * smooth(13.86, 14.69, t) -
    0.23 * smooth(14.92, 15.34, t) +
    0.082 * sin(3.67 * t)
  )
}
const tracks = {
  // Vesperport. Hand and wrist keys share the same sleeve-safe chest space as the duel.
  shear: [
    [0, rest],
    [0.21, right],
    [0.285, pose(0.083, 0.49, 0.14, 0.09, clutch, raise)],
    [0.39, snapL],
    [0.52, left],
    [0.88, rest],
  ],
  gather: [
    [0, rest],
    [0.22, unfurl],
    [0.37, pose(0.016, -0.06, -0.07, 0.01, reach, reach)],
    [0.59, inhale],
    [0.84, pose(0.035, -0.24, -0.09, -0.07, palm, clutch)],
    [1.18, rest],
  ],
  volley: [
    [0, rest],
    [0.19, inhale],
    [0.26, arcR],
    [0.37, snapR],
    [0.56, right],
    [0.95, rest],
  ],
  stitch: [
    [0, rest],
    [0.38, bow],
    [0.57, pose(0.09, 0.15, 0.17, 0.09, drop, clutch)],
    [0.82, arcL],
    [1.36, flareUp],
    [1.91, unfurl],
    [2.38, rest],
  ],
  roost: [
    [0, rest],
    [0.21, inhale],
    [0.37, pose(0.082, 0.31, 0.206, 0.063, trail, trail)],
    [0.66, unfurl],
    [0.91, fall],
    [1.28, rest],
  ],
  vault: [
    [0, rest],
    [0.41, bow],
    [0.88, inhale],
    [1.27, flareUp],
    [1.91, arcR],
    [2.46, unfurl],
    [3.1, pose(0.018, -0.08, -0.16, 0.031, raise, raise)],
    [3.39, flareUp],
    [3.55, bow],
    [3.87, fall],
    [4.41, left],
    [5.32, rest],
  ],
  moon: [
    [0, rest],
    [0.41, fall],
    [0.89, arcL],
    [1.31, right],
    [1.74, unfurl],
    [2.4, flareUp],
    [2.83, inhale],
    [3.36, pose(0.02, 0.03, -0.1, 0.02, reach, reach)],
    [3.98, unfurl],
    [4.21, arcR],
    [4.4, snapR],
    [4.74, bow],
    [5.43, ready],
    [6, rest],
  ],

  dirge: [
    [0, rest],
    [0.408, offering(0.136, -0.22, 0.19, -0.043, scoop, scoop, 2.33, -0.038)],
    [0.81, offering(0.024, -0.15, -0.046, -0.045, afloat, scoop, 2.73, -0.025)],
    [1.37, offering(0.032, -0.085, -0.046, -0.028, afloat, afloat, 2.91)],
    [1.97, offering(0.04, 0.085, 0.036, 0.037, feather, feather, 2.92)],
    [2.54, offering(0.025, 0.068, -0.068, 0.023, open, feather, 2.81)],
    [2.97, offering(0.03, 0.032, -0.07, 0.014, open, open, 2.77)],
    [3.65, offering(0.024, -0.045, -0.092, -0.03, raise, high, 2.59)],
    [4.39, offering(0.012, -0.047, -0.081, -0.015, high, high, 2.54)],
    [5.13, offering(0.023, 0.042, -0.026, 0.023, high, raise, 2.47)],
    [5.74, offering(0.069, 0.026, 0.049, 0.009, raise, raise, 2.53)],
    [6.22, offering(0.066, -0.026, 0.046, -0.024, raise, high, 2.59)],
    [6.62, offering(0.025, -0.066, -0.053, -0.042, crown, crown, 2.41)],
    [6.78, offering(0.008, 0.025, -0.105, -0.02, crown, crown, 2.05)],
    [6.98, offering(0.063, 0.084, 0.11, 0.032, open, flare, 1.14)],
    [7.2, offering(0.114, 0.13, 0.224, 0.054, pointDown, pointDown, 0.42)],
    [7.46, pose(0.063, 0.135, 0.058, 0.035, drift, low)],
    ...volleys,
    [14.02, pose(0.081, 0.087, 0.138, 0.038, clutch, clutch)],
    [14.58, pose(0.019, -0.065, -0.092, -0.054, high, raise)],
    [14.82, pose(0.009, -0.018, -0.14, -0.013, high, high)],
    [15.16, pose(0.078, 0.116, 0.136, 0.091, reach, reach)],
    [15.48, pose(0.086, 0.28, 0.1, 0.1, clutch, feather)],
    [15.97, pose(0.017, -0.23, -0.107, -0.072, crown, high)],
    [16.1, pose(0.015, -0.19, -0.093, -0.038, crown, high)],
    [16.36, pose(0.136, 0.081, 0.327, 0.065, pointDown, pointDown)],
    [16.61, pose(0.127, 0.154, 0.293, 0.09, low, drift)],
    [17.04, pose(0.044, 0.097, -0.017, 0.044, feather, loose)],
    [17.58, pose(0.125, -0.083, 0.164, -0.04, low, drift)],
    [dirgeEnd, rest],
  ],
  intro: [
    [0, fall],
    [1.24, pose(0.045, 0.33, 0.09, 0.09, low, clutch)],
    [1.85, left],
    [2.76, pose(0.04, -0.18, -0.03, -0.04, palm, conjure)],
    [3.42, ready],
    [4.29, inhale],
    [4.83, flareUp],
    [5.62, unfurl],
    [6.58, arcL],
    [6.99, snapL],
    [7.19, bow],
    [7.68, ready],
    [8.4, rest],
  ],
  jump: [
    [0, rest],
    [0.19, inhale],
    [0.4, pose(0.054, -0.243, -0.01, -0.144, feather, trail)],
    [0.7, pose(0.042, 0.29, 0.048, 0.143, trail, feather)],
    [0.95, fall],
    [1.12, rest],
  ],
  hex: [
    [0, rest],
    [0.36, inhale],
    [0.78, arcL],
    [1.02, snapL],
    [1.22, pose(0.102, -0.5, 0.219, -0.128, drop, loose, -0.034)],
    [1.62, arcR],
    [1.84, snapR],
    [2.05, pose(0.111, 0.495, 0.24, 0.166, loose, drop, 0.046)],
    [2.42, inhale],
    [2.66, flareUp],
    [2.94, unfurl],
    [3.48, rest],
  ],
  flockfall: [
    [0, rest],
    [0.42, pose(0.087, -0.344, 0.125, -0.07, conjure, low, -0.04)],
    [0.93, pose(0.042, 0.09, -0.08, 0.03, clutch, clutch)],
    [1.19, inhale],
    [1.39, unfurl],
    [1.62, pose(0.028, 0.22, -0.115, 0.076, feather, feather)],
    [2.01, left],
    [2.47, rest],
  ],
  seam: [
    [0, rest],
    [0.58, right],
    [0.97, pose(0.103, 0.54, 0.082, 0.11, clutch, feather, 0.043)],
    [1.16, snapL],
    [1.43, left],
    [1.86, pose(0.085, -0.51, 0.082, -0.095, feather, clutch, -0.043)],
    [2.07, snapR],
    [2.3, right],
    [2.65, inhale],
    [3.06, rest],
  ],
  maw: [
    [0, rest],
    [0.55, bow],
    [0.99, pose(0.132, -0.14, 0.14, 0.025, palm, palm)],
    [1.26, flareUp],
    [1.44, unfurl],
    [1.94, pose(0.018, 0.24, -0.148, -0.034, feather, raise)],
    [2.25, flareUp],
    [2.48, bow],
    [2.62, fall],
    [3.03, inhale],
    [3.64, rest],
  ],
  vesperal: [
    [0, rest],
    [0.45, pose(0.034, -0.34, 0.028, 0.043, loose, reach, -0.018)],
    [0.7, pose(0.089, -0.52, 0.081, -0.1, trail, veilFace, -0.045)],
    [0.92, pose(0.049, -0.39, -0.008, -0.099, loose, turnPalm)],
    [1.16, pose(0.019, -0.32, -0.068, -0.113, loose, thunderArm, -0.03)],
    [1.53, pose(0.015, -0.17, -0.103, -0.071, breathe, thunderArm)],
    [1.96, pose(0.026, -0.12, -0.07, -0.045, loose, thunderArm)],
    [2.29, pose(0.038, -0.41, -0.073, -0.124, trail, thunderPull)],
    [2.67, pose(0.089, -0.56, 0.167, -0.128, trail, castDown, -0.04)],
    [3.03, pose(0.044, -0.27, 0.052, -0.04, low, loose)],
    [3.29, pose(0.068, 0.14, 0.014, 0.037, conjure, loose)],
    [3.63, pose(0.023, 0.33, -0.089, 0.116, snowArm, trail, 0.04)],
    [4.42, pose(0.033, 0.19, -0.128, 0.073, snowArm, loose)],
    [4.78, pose(0.03, 0.27, -0.095, 0.124, high, breathe)],
    [5.1, pose(0.085, -0.24, 0.158, -0.106, pointDown, trail, -0.024)],
    [5.42, pose(0.053, -0.46, 0.063, -0.08, drop, low)],
    [5.97, pose(0.035, -0.33, 0.043, 0.021, loose, cross)],
    [6.27, pose(0.087, -0.52, 0.107, -0.068, trail, cross, -0.048)],
    [6.56, pose(0.026, -0.09, -0.086, -0.12, trail, sweep)],
    [6.89, pose(0.024, 0.33, -0.04, 0.106, conjure, flare)],
    [7.19, pose(0.074, 0.18, 0.093, 0.11, conjure, clutch)],
    [7.52, pose(0.029, -0.37, -0.09, -0.075, flare, sweep)],
    [8.18, pose(0.017, -0.43, -0.08, -0.09, loose, feather)],
    [8.9, pose(0.036, -0.17, -0.056, -0.046, low, palm)],
    [9.42, pose(0.099, 0.27, 0.135, 0.09, conjure, drop)],
    [9.76, pose(0.038, 0.25, -0.064, 0.064, wishArm, low)],
    [10.26, pose(0.02, 0.38, -0.106, 0.09, wishArm, loose)],
    [10.62, pose(0.042, 0.34, -0.064, 0.085, wishArm, trail)],
    [10.84, pose(0.017, 0.3, -0.14, 0.105, wishArm, trail)],
    [11.76, pose(0.019, 0.29, -0.081, 0.124, wishArm, loose)],
    [12.32, pose(0.043, 0.34, -0.038, 0.075, high, low)],
    [12.69, pose(0.096, -0.26, 0.207, -0.127, pointDown, trail, -0.032)],
    [12.95, pose(0.077, -0.35, 0.139, -0.099, drop, low)],
    [13.75, offering(0.02, -0.01, -0.049, 0.021, breathe, breathe, 1.72)],
    [13.99, offering(0.035, 0.055, 0.044, -0.031, beckonNear, beckonFar, 1.34)],
    [14.24, offering(0.041, 0.013, 0.051, -0.014, foldNear, foldFar, 1.34)],
    [14.55, offering(0.064, 0, 0.029, -0.008, guardNear, guardFar, 1.31)],
    [releaseTime - 0.075, offering(0.06, 0, 0.02, 0, guardNear, guardFar, 1.31)],
    [releaseTime + 0.034, offering(0.048, 0, -0.033, 0, castOut, castOut, 1.58)],
    [releaseTime + 0.16, offering(0.019, -0.01, -0.085, 0, spreadArms, spreadArms, 1.71)],
    [15.59, offering(0.023, 0.02, -0.052, 0.008, spreadArms, spreadArms, 1.78)],
    [16.15, offering(0.017, -0.087, -0.017, 0.029, breathe, breathe, 1.71)],
    [16.94, offering(0.026, -0.07, -0.073, 0.013, breathe, breathe, 1.63)],
    [pillarEnd - 0.29, pose(0.017, 0.02, -0.011, 0.033, breathe, loose)],
    [pillarEnd + 0.29, pose(0.098, -0.12, 0.107, 0.049, low, loose)],
    [pillarEnd + 0.57, ready],
    [tempestEnd, rest],
  ],
  trace: [
    [0, rest],
    [0.22, pose(0.121, -0.31, 0.213, -0.072, clutch, low, -0.038)],
    [0.44, offering(0.042, -0.17, -0.035, 0.065, afloat, scoop, 0.81)],
    [0.77, offering(0.024, 0.024, -0.095, 0.116, fan, afloat, 1.42, 0.041)],
    [1.04, offering(0.018, -0.116, -0.155, -0.031, fanHigh, fan, 1.55, 0.014)],
    [1.24, offering(0.025, -0.196, -0.21, -0.075, fanHigh, drawIn, 1.67, -0.012)],
    [1.335, offering(0.042, -0.243, -0.131, -0.096, drawIn, drawIn, 1.47, -0.02)],
    [1.515, offering(0.061, 0.113, 0.268, 0.092, push, follow, 0.41, 0.034)],
    [1.64, offering(0.03, 0.186, 0.126, 0.107, brace, push, 0.54, 0.037)],
    [1.79, offering(0.052, 0.138, 0.226, 0.051, follow, brace, 0.47, 0.03)],
    [1.93, offering(0.027, 0.044, 0.129, -0.01, push, follow, 0.39, 0.019)],
    [2.1, offering(0.061, -0.063, 0.28, -0.069, follow, push, 0.42, 0.004)],
    [2.29, offering(0.03, -0.145, 0.104, -0.114, brace, drawIn, 0.82, -0.042)],
    [2.62, pose(0.017, -0.343, -0.09, -0.105, feather, loose, -0.04)],
    [2.97, pose(0.042, -0.08, -0.062, 0.072, flare, drift, 0.025)],
    [3.37, pose(0.061, 0.31, 0.148, 0.12, loose, drop, 0.039)],
    [3.61, pose(0.086, 0.422, 0.193, 0.085, low, [0.32, -0.37, 1, -0.92, 0.33, 1, -0.31, 0.14], 0.028)],
    [3.84, pose(0.054, 0.157, -0.064, -0.062, low, [0.83, 0.04, 0.63, -0.1, 0.65, 1, -1.13, 0.17])],
    [4.03, pose(0.022, -0.152, -0.042, -0.085, palm, feather, -0.027)],
    [4.24, rest],
  ],
  // Midnight Orrery. A small snap, a compressed jump and two opposed
  // sweeps before the clock opens. Catch the eclipse between thumb and index.
  orrery: [
    [0, rest],
    [0.43, pose(0.073, -0.23, 0.098, -0.05, drift, pullThread, -0.03)],
    [0.76, pose(0.053, -0.17, 0.077, -0.038, low, pinch, -0.02)],
    [0.88, pose(0.05, -0.13, 0.07, -0.02, low, pinch, -0.017)],
    [1.065, pose(0.074, 0.085, 0.119, 0.055, loose, clutch, 0.022)],
    [1.51, pose(0.061, 0.25, 0.108, 0.08, loose, drop, 0.026)],
    [1.94, pose(0.054, 0.19, 0.067, 0.073, palm, low, 0.017)],
    [2.226, pose(0.175, 0.35, 0.357, 0.101, trail, low, 0.038)],
    [2.48, pose(0.023, 0.08, -0.065, 0.025, feather, conjure)],
    [2.72, pose(0.037, -0.39, 0.087, -0.145, reach, trail, -0.043)],
    [2.9, pose(0.052, -0.32, 0.203, -0.13, drop, loose, -0.03)],
    [3.173, pose(0.056, 0.408, 0.19, 0.165, trail, reach, 0.04)],
    [3.375, pose(0.09, 0.32, 0.28, 0.11, clutch, clutch, 0.04)],
    [3.64, pose(0.026, -0.049, -0.088, -0.044, flare, raise)],
    [3.96, pose(0.029, -0.14, -0.044, -0.065, open, flare, -0.031)],
    [4.47, pose(0.044, 0.079, 0.054, 0.064, feather, open, 0.021)],
    [4.82, pose(0.073, 0.19, 0.127, 0.071, conjure, palm, 0.026)],
    [5.19, pose(0.042, 0.11, -0.062, 0.03, raise, high)],
    [5.67, pose(0.023, -0.055, -0.093, -0.038, high, raise)],
    [6.07, pose(0.056, -0.26, 0.091, -0.089, clutch, feather, -0.026)],
    [6.35, pose(0.106, -0.34, 0.356, -0.15, loose, trail, -0.048)],
    [6.6, pose(0.076, -0.176, 0.29, -0.12, trail, loose, -0.04)],
    [6.94, pose(0.044, 0.193, 0.034, 0.075, loose, pullThread, 0.019)],
    [7.36, pose(0.038, 0.253, -0.024, 0.054, low, pinch, 0.026)],
    [7.87, pose(0.033, 0.211, -0.034, 0.032, low, pinch, 0.023)],
    [7.97, pose(0.036, 0.21, -0.02, 0.03, low, pinch, 0.023)],
    [8.15, pose(0.127, 0.063, 0.246, 0.051, drop, drop)],
    [8.53, pose(0.083, -0.134, 0.164, -0.056, drift, low, -0.028)],
    [9.01, pose(0.026, -0.056, -0.04, -0.022, feather, flare)],
    ...flightKeys,
    [14.93, pose(0.034, -0.17, 0.028, -0.061, clutch, feather)],
    [15.244, pose(0.014, 0.028, -0.139, -0.031, crown, high)],
    [15.38, pose(0.019, 0.041, -0.118, -0.017, raise, raise)],
    [15.61, pose(0.133, -0.09, 0.297, -0.063, pointDown, drop)],
    [15.83, pose(0.102, -0.14, 0.231, -0.074, low, drift)],
    [16.26, pose(0.034, 0.16, 0.02, 0.064, flare, open, 0.024)],
    [16.68, pose(0.043, 0.136, -0.032, 0.046, feather, feather, 0.022)],
    [16.88, pose(0.143, 0.075, 0.252, 0.067, low, loose, 0.016)],
    [17.16, pose(0.051, -0.08, 0.06, -0.022, low, pullThread, -0.014)],
    [17.51, pose(0.031, -0.113, -0.031, -0.036, drift, tipHat, -0.017)],
    [17.7, pose(0.03, -0.062, -0.045, -0.017, drift, tipHat, -0.014)],
    [orbitEnd, rest],
  ],
  witness: [
    [0, rest],
    [0.43, fall],
    [1.14, pose(0.051, -0.18, 0.06, 0.12, clutch, clutch)],
    [1.95, arcL],
    [2.81, pose(0.039, -0.07, -0.087, -0.064, raise, feather)],
    [3.85, flareUp],
    [4.56, pose(0.019, 0.16, -0.11, 0.05, raise, raise)],
    [5, inhale],
    [5.24, pose(0.033, 0.08, -0.125, 0.01, reach, reach)],
    [5.63, unfurl],
    [6.31, fall],
    [6.88, pose(0.08, 0.21, 0.16, 0.054, loose, low)],
    [7.64, rest],
  ],
  broken: [
    [0, rest],
    [0.19, pose(0.069, -0.26, -0.14, -0.14, loose, feather)],
    [0.51, fall],
    [1.28, pose(0.144, 0.263, 0.279, 0.117, low, drop)],
    [2.13, fall],
    [2.75, rest],
  ],
  defeat: [
    [0, rest],
    [0.21, pose(0.038, 0.17, -0.149, 0.093, feather, loose)],
    [0.55, inhale],
    [0.96, fall],
    [1.33, pose(0.052, -0.19, 0.162, -0.13, loose, loose)],
    [2.05, fall],
  ],
}
// A critically damped secondary channel, integrated analytically across a dropped frame.
function follower(k) {
  let x = 0,
    v = 0
  return (target, dt, reset) => {
    if (reset) {
      v = 0
      return (x = target)
    }
    const d = x - target,
      b = v + k * d,
      c = exp(-k * dt)
    v = (v - k * b * dt) * c
    return (x = target + (d + b * dt) * c)
  }
}
// The imported foot pivots halfway up the boot. Hang a sole from the
// shin at the actual instep, leaving the source and toe chain intact.
function fitBoot(side, joints, inverse, position, joint, weight) {
  const foot = side.get('Foot'),
    shin = side.get('Leg'),
    heel = new T.Bone()
  heel.name = foot.name + 'Sole'
  heel.home = foot.home.clone().setY(0.096)
  heel.position.subVectors(heel.home, shin.home).applyQuaternion(shin.bind.clone().invert())
  heel.quaternion.copy(foot.quaternion)
  shin.add(heel)
  side.heel = heel
  shin.axis = heel.home.clone().sub(shin.home)
  shin.len = shin.axis.length()
  shin.axis.normalize()
  const sole = joints.length,
    calf = joints.indexOf(shin),
    original = joints.indexOf(foot)
  joints.push(heel)
  heel.updateWorldMatrix(true, false)
  inverse.push(heel.matrixWorld.clone().invert())
  // The heel and outsole stay rigid. End the blend below the boot shaft.
  for (let i = 0; i < position.count; i++) {
    // The fitted rig writes each boot as [Foot, Leg] in that order.
    if (joint.getX(i) !== original) continue
    const flex = smooth(0.059, 0.143, position.getY(i))
    joint.setXYZW(i, sole, calf, 0, 0)
    weight.setXYZW(i, 1 - flex, flex, 0, 0)
  }
}
// The repaired skin and loose sleeve share the forearm joint. Trace just
// the inner surface from the palms, welding coincident vertices at UV seams.
// Two intermediate rotations distribute supination without turning the cuff.
function fitRig(skin, sides) {
  const { position: p, skinIndex: joint, skinWeight: weight } = skin.geometry.attributes
  const triangles = skin.geometry.index.array
  const components = new Int32Array(p.count).fill(-1)
  const seen = new Map()
  function root(i) {
    while (components[i] !== i) {
      components[i] = components[components[i]]
      i = components[i]
    }
    return i
  }
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i)) < 0.22 || p.getY(i) < 1.31) continue
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join(',')
    if (!seen.has(key)) seen.set(key, i)
    components[i] = seen.get(key)
  }
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i],
      b = triangles[i + 1],
      c = triangles[i + 2]
    if (components[a] < 0 || components[b] < 0 || components[c] < 0) continue
    const r = root(a)
    components[root(b)] = r
    components[root(c)] = r
  }
  const joints = skin.skeleton.bones.slice(),
    inverse = skin.skeleton.boneInverses.slice()
  for (const side of sides) {
    const fore = side.get('ForeArm'),
      hand = side.get('Hand')
    const elbow = joints.indexOf(fore),
      wrist = joints.indexOf(hand)
    const ids = [elbow]
    side.rolls = [1, 2].map((index) => {
      const ring = new T.Bone()
      ring.name = fore.name + 'Roll' + index
      ring.bind = fore.bind
      fore.add(ring)
      ids.push(joints.length)
      joints.push(ring)
      inverse.push(inverse[elbow])
      return ring
    })
    const inside = new Set()
    for (let i = 0; i < p.count; i++) {
      if (components[i] < 0) continue
      for (let k = 0; k < 4; k++)
        if (joint.getComponent(i, k) === wrist && weight.getComponent(i, k) > 0) inside.add(root(i))
    }
    for (let i = 0; i < p.count; i++) {
      if (components[i] < 0 || !inside.has(root(i))) continue
      let src = -1,
        free = -1
      for (let k = 0; k < 4; k++) {
        if (weight.getComponent(i, k) === 0) free = k
        else if (joint.getComponent(i, k) === elbow) src = k
      }
      if (src < 0 || free < 0) continue
      const t = 2 * smooth(0.315, 0.556, Math.abs(p.getX(i)))
      const j = Math.min(1, Math.floor(t)),
        w = weight.getComponent(i, src)
      joint.setComponent(i, src, ids[j])
      joint.setComponent(i, free, ids[j + 1])
      weight.setComponent(i, src, w * (1 - (t - j)))
      weight.setComponent(i, free, w * (t - j))
    }
  }
  fitDrape(skin, sides, joints, inverse)
  for (const side of sides) fitBoot(side, joints, inverse, p, joint, weight)
  skin.bind(new T.Skeleton(joints, inverse), skin.bindMatrix)
}
export function sorceress(scene, model) {
  const root = new T.Group(),
    glass = lookingGlass(root)
  root.name = 'Veyra'
  root.add(model)
  scene.add(root)
  root.updateMatrixWorld(true)
  const bones = {},
    castLight = { value: new T.Color(0) },
    backlight = { value: 0 },
    flareEyes = { value: 0 },
    moonlight = { value: 0 },
    flash = { value: 0 },
    fade = { value: 0 },
    focus = new V()
  model.traverse((b) => {
    if (b.isBone) {
      bones[b.name] = b
      b.home = b.getWorldPosition(new V())
      b.bind = b.getWorldQuaternion(new Q())
    }
    if (!b.isMesh) return
    b.frustumCulled = false
    const map = b.material.map
    map.anisotropy = 8
    b.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
    b.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { flash, fade, castLight, flareEyes, moonlight, backlight })
      s.vertexShader =
        'attribute vec3 _lining; varying vec3 lining; varying vec3 point; varying vec3 vn;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n lining=_lining; point=position; vn=normalize(normalMatrix*objectNormal+vec3(.00001));',
        )
      s.fragmentShader =
        'uniform vec3 castLight; uniform float flash,fade,flareEyes,moonlight,backlight; varying vec3 lining; varying vec3 point; varying vec3 vn;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    float d=point.y+sin(point.x*41.+point.z*26.)*.053+sin(point.y*62.+point.x*49.)*.027-fade;
    if(d<0.)discard;
    vec3 N=normalize(vn+vec3(.00001));
    float face=smoothstep(1.46,1.53,point.y)*(1.-smoothstep(.11,.165,abs(point.x)));
    float rim=pow(max(.0001,1.-clamp(abs(N.z),.0,1.)),3.);
    vec3 tint=mix(vec3(.71,.71,.96),vec3(1.22,1.12,1.15),smoothstep(-.26,.34,dot(N,vec3(-.59,.67,.41))));
    if(!gl_FrontFacing && lining.r>0.) outgoingLight=lining;
    outgoingLight=outgoingLight*mix(tint,vec3(.926,.874,.889),face)*mix(1.,.88,smoothstep(.56,.89,outgoingLight.r))+(1.-face)*rim*(vec3(.224,.106,.291)+castLight*2.1);
    if(moonlight<.0){
      vec3 lit=outgoingLight*mix(vec3(.48,.43,.61),vec3(.81,.75,.96),face);
      lit+=vec3(.284,.115,.097)*rim*smoothstep(.17,.83,-N.x);
      outgoingLight=mix(outgoingLight,lit,-moonlight);
    }
    if(moonlight>.0){
      float key=smoothstep(-.6,.49,dot(N,vec3(.49,.73,.47)));
      outgoingLight*=1.+moonlight*(.31+.44*key+.33*face);
      outgoingLight+=vec3(.29,.18,.52)*moonlight*(.019+rim*key);
    }
    if(backlight>0.){
      vec3 silhouette=outgoingLight*vec3(.079,.036,.13)+vec3(.014,.006,.045);
      silhouette+=vec3(.41,.15,.72)*rim;
      outgoingLight=mix(outgoingLight,silhouette,backlight);
    }
    outgoingLight+=vec3(1.76,.67,.31)*flash+vec3(2.1,.42,1.6)*(1.-smoothstep(.0,.042,d));
    if(flareEyes>.001){
      // The eye paint belongs to the bind mesh. The iris mask rides
      // its skinning even when the brim is pitched down in the close-up.
      vec3 socket=vec3(abs(point.x+.001)-.0471,point.y-1.625,point.z-.088);
      float glow=length(socket*vec3(1.,1.14,1.));
      float pupil=(1.-smoothstep(.009,.015,glow))*smoothstep(.018,.14,outgoingLight.b-outgoingLight.g);
      outgoingLight*=1.-.41*flareEyes;
      outgoingLight+=flareEyes*(pupil*vec3(1.67,.42,2.47)+vec3(.48,.077,.9)*exp(-54.*glow));
      outgoingLight+=vec3(.16,.041,.29)*rim*flareEyes;
    }
    // The opaque pass uses alpha for contact shading, never transparency.
    float contact = smoothstep(.25, 1., diffuseColor.a);
    #include <opaque_fragment>
    gl_FragColor.a = contact;`,
        )
    }
  })
  const play = posePlayer(tracks, rest, ready, [4, 7, 12, 15], 0.165),
    land = landing()
  const sides = [1, -1].map((s) => {
    const prefix = s === 1 ? 'Left' : 'Right',
      get = (n) => bones[prefix + n]
    for (const [u, v] of [
      ['UpLeg', 'Leg'],
      ['Arm', 'ForeArm'],
      ['ForeArm', 'Hand'],
    ]) {
      const b = get(u)
      b.axis = get(v).home.clone().sub(b.home)
      b.len = b.axis.length()
      b.axis.normalize()
    }
    return {
      s,
      get,
      palmRoll: 0,
      cuff: follower(12),
      mantle: follower(17),
      train: follower(9),
      hair: follower(10),
    }
  })
  const skin = model.getObjectByProperty('isSkinnedMesh', true)
  fitRig(skin, sides)
  const setTempestTips = fitHands(skin, sides)
  const pivot = footwork(sides, { threshold: 0.285, duration: 0.234, height: 0.059, shift: 0.023 })
  const up = new V(0, 1, 0),
    hip = new V(),
    foot = new V(),
    toward = new V(),
    knee = new V(),
    pole = new V(),
    upper = new V(),
    lower = new V(),
    axisX = new V(),
    axisY = new V(),
    axisZ = new V(),
    anchor = new V(),
    mat = new T.Matrix4(),
    e = new T.Euler()
  const q = new Q(),
    rotation = new Q(),
    body = new Q(),
    frame = new Q(),
    twist = new Q(),
    inv = new Q()
  function set(b, r) {
    b.quaternion.copy(b.parent.getWorldQuaternion(inv).invert().multiply(r).multiply(b.bind))
    b.updateWorldMatrix(false, false)
  }
  function orient(b, x, y, z) {
    set(b, q.setFromEuler(e.set(x, y, z, 'YXZ')))
  }
  function aim(b, v) {
    set(b, q.setFromUnitVectors(b.axis, v.normalize()))
  }
  let field,
    last = 0,
    lastYaw = 0
  const lunarPose = new Float32Array(21)
  function wield(f) {
    const p = lunarPose,
      m = f.lunar,
      rad = Math.PI / 180
    p[0] = -m[0] * 0.86
    p[1] = m[2] * rad
    p[2] = m[1] * rad
    p[3] = m[3] * rad
    p[20] = m[20]
    for (let i = 0; i < 6; i++) {
      const sign = i % 3 === 0 ? -1 : 1
      p[4 + i] = sign * m[12 + i]
      p[12 + i] = sign * m[6 + i]
    }
    p[10] = 0.3 + rad * (m[26] - 70)
    p[11] = f.gripL
    p[18] = 0.3 + rad * (m[25] - 70)
    p[19] = f.gripR
    return p
  }
  let volleyTime = 0,
    volleyWeight = 0
  let windTime = 0,
    pressure = 0
  function animate(f, hidden) {
    const a = f.cast,
      won = f.state === 'won',
      intro = f.state === 'intro',
      flight = f.flightPlan
    const id = won ? 'defeat' : intro ? 'intro' : flight ? 'jump' : f.open ? 'broken' : a?.id
    const t = won ? f.result : intro ? f.intro : flight ? flight.t : f.open ? 2.75 - f.open : (a?.t ?? 0)
    const time = f.clock,
      reset = f !== field || time < last,
      dt = reset ? 0 : time - last
    field = f
    last = time
    const p = f.lunar ? wield(f) : play(f, id, t),
      pitch = p[2],
      yaw = p[1]
    const storm = id === 'vesperal'
    setTempestTips(storm)
    const stormRoll = storm ? smooth(0, 0.51, t) * (1 - smooth(pillarEnd, tempestEnd, t)) : 0
    const spin = storm ? smooth(6.16, 7.32, t) : 0
    const pointing = storm ? smooth(9.39, 9.84, t) * (1 - smooth(11.81, 12.46, t)) : 0
    const twirl = storm ? gustAt(t) : 0
    const catchBolt = storm ? smooth(0.89, 1.18, t) * (1 - smooth(2.29, 2.63, t)) : 0
    const crossed = storm
      ? smooth(13.98, 14.24, t) * (1 - smooth(releaseTime - 0.1, releaseTime + 0.09, t))
      : 0
    const fanOut = storm ? smooth(releaseTime, releaseTime + 0.16, t) * (1 - smooth(15.64, 16.63, t)) : 0
    const volley = id === 'trace'
    // Carry the last airborne pose into a guard break. Without the same
    // release on the wrist extension, the palm snaps 49 degrees in a frame.
    if (volley) {
      volleyTime = t
      volleyWeight = 1
    } else volleyWeight = reset ? 0 : max(0, volleyWeight - dt * 2.45)
    const release = smooth(0, 1, volleyWeight)
    const thrust = release * smooth(1.3, 1.53, volleyTime) * (1 - smooth(2.09, 2.52, volleyTime))
    const ritual = id === 'dirge'
    const orbit = id === 'orrery'
    const jump = orbit ? smooth(2.27, 2.94, t) * (1 - smooth(16.07, 16.8, t)) : 0
    const lift = storm
      ? smooth(0.59, 1.32, t) * (1 - smooth(pillarEnd - 0.18, pillarEnd + 0.28, t))
      : volley
        ? smooth(0.28, 0.96, t) * (1 - smooth(3.03, 3.66, t))
        : orbit
          ? jump
          : ritual
            ? smooth(0.38, 2.18, t) * (1 - smooth(16.46, 17.6, t))
            : flight
              ? arcHeight(t, 0.18, 0.91)
              : intro
                ? arcHeight(t, 4.51, 7.11)
                : won
                  ? smooth(0.77, 1.66, t)
                  : a?.ultimate
                    ? smooth(0.42, 1.6, t) * (1 - smooth(a.length - 1.98, a.length - 0.87, t))
                    : 0
    const { height, air: castAir } = land(
      id,
      dt,
      reset,
      lift *
        (storm
          ? stormHeight(t)
          : volley
            ? 1.54 + 0.18 * sin(3.66 * t - 2.1) + 0.16 * thrust
            : flight
              ? 0.89
              : intro
                ? 0.54
                : won
                  ? 0.47
                  : id === 'dirge'
                    ? levitate(t)
                    : orbit
                      ? orbitHeight(t)
                      : 1.92 + 0.075 * sin(4 * t)),
      lift,
    )
    const gait = f.travel
    const air = gait ? gait.air : castAir
    const stride = gait ? gait.stride * (1 - air) : 0
    const phase = gait?.phase || 0,
      wind = gait?.wind || 0
    if (gait) {
      p[0] += stride * (0.044 + 0.029 * cos(phase * 2)) + gait.land * 0.119
      p[2] += stride * 0.16 + air * gait.speed * 0.19 + gait.land * 0.15
      p[1] += 0.11 * stride * cos(phase)
      p[3] += 0.052 * stride * sin(phase) + gait.bank
      if (!a && !f.lunar)
        for (const s of [1, -1]) {
          const i = s > 0 ? 4 : 12
          p[i + 2] -= s * 0.74 * stride * cos(phase) + air * 0.59
          p[i + 5] -= s * 0.38 * stride * cos(phase) + air * 0.61
          p[i + 4] += stride * 0.38 + air * 0.44
        }
    }
    const stance = pivot(f.yaw, air, dt, reset),
      bank = p[3] + stance.lean
    const speed = dt ? clamp((turn(lastYaw, stance.yaw, 1) - lastYaw) / dt, -4, 4) : 0
    lastYaw = stance.yaw
    const hit = time - f.hitAt,
      recoil = sin(23 * hit) * exp(-9 * hit)
    backlight.value = storm
      ? smooth(15.52, 16.06, t) * (1 - smooth(pillarEnd - 0.14, pillarEnd + 0.21, t))
      : 0
    flareEyes.value = storm
      ? 0.033 * pointing + 0.11 * exp(-(((t - 1.57) / 0.47) ** 2))
      : ritual
        ? smooth(5.38, 5.64, t) * (1 - smooth(16.34, 17.36, t)) * (0.83 + 0.17 * sin(17 * t))
        : 0
    moonlight.value = storm
      ? -0.64 * smooth(0, 0.55, t) * (1 - smooth(tempestEnd - 0.5, tempestEnd - 0.01, t))
      : volley
        ? 0.12 * smooth(0.28, 0.88, t) * (1 - smooth(2.13, 2.63, t))
        : orbit
          ? smooth(3.44, 4.29, t) * (1 - smooth(6.1, 6.83, t)) +
            smooth(8.02, 8.15, t) * (1 - smooth(15.9, 16.36, t))
          : 0
    flash.value = 0.31 * exp(-20 * hit)
    fade.value = won ? -0.15 + 2.4 * smooth(0.79, 1.87, t) : -0.15
    let beat = 0
    if (a) for (const b of a.beats) beat = max(beat, exp(-abs(t - b) * 10))
    root.visible = !hidden
    root.position.set(0, 0, 0)
    root.rotation.set(0, 0, 0, 'YXZ')
    root.updateMatrixWorld(true)
    const pelvis = bones.Hips
    pelvis.position.copy(pelvis.home)
    pelvis.position.x += p[20] + stance.x - 0.11 * bank + 0.006 * sin(1.87 * time)
    pelvis.position.y -= p[0] + stance.y + 0.004 * sin(2.69 * time)
    pelvis.position.z -= 0.41 * p[0]
    pelvis.parent.worldToLocal(pelvis.position)
    orient(pelvis, pitch * 0.09, 0.23 * yaw, 0.18 * bank)
    orient(bones.Spine02, 0.31 * pitch, 0.47 * yaw, 0.44 * bank)
    orient(bones.Spine01, 0.68 * pitch, 0.74 * yaw, 0.72 * bank)
    body.setFromEuler(e.set(pitch + 0.014 * sin(2.69 * time) - 0.122 * recoil, yaw, bank, 'YXZ'))
    set(bones.Spine, body)
    // Roll the near shoulder forward before the hands meet. Keep it
    // forward until the fingertips have cleared one another on the way out.
    const reachAcross = storm
      ? smooth(13.89, 14.07, t) * (1 - smooth(releaseTime, releaseTime + 0.21, t))
      : 0
    set(bones.LeftShoulder, q.copy(body).multiply(rotation.setFromAxisAngle(up, -0.76 * reachAcross)))
    orient(bones.neck, 0.44 * pitch, 0.54 * yaw, 0.6 * bank)
    // Wait for the casting arm to clear the brim during an interrupted spell.
    // The lift into the first recoil comes before the chin drops.
    const nod = storm
      ? 0.127 * smooth(0.37, 0.79, t) -
        0.143 * smooth(0.78, 1.25, t) -
        0.078 * smooth(3.3, 3.74, t) +
        0.134 * smooth(4.73, 5.2, t) +
        0.093 * twirl -
        0.232 * pointing +
        0.133 * exp(-(((t - 14.48) / 0.37) ** 2))
      : volley
        ? 0.115 * smooth(0.49, 1.03, t) - 0.097 * thrust - 0.115 * smooth(2.75, 3.98, t)
        : orbit
          ? 0.182 * smooth(0.12, 0.66, t) * (1 - smooth(1.64, 2.51, t)) -
            0.093 * smooth(3.76, 4.91, t) +
            0.205 * smooth(5.4, 6.47, t) -
            0.103 * smooth(6.68, 7.34, t) +
            0.162 * smooth(7.96, 8.3, t) * (1 - smooth(16.91, 17.67, t))
          : ritual
            ? 0.22 * smooth(0.24, 0.86, t) * (1 - smooth(1.29, 2.31, t)) -
              0.105 * smooth(2.7, 4.4, t) +
              0.22 * smooth(4.86, 5.6, t) -
              0.115 * smooth(5.61, 6.16, t) +
              0.15 * smooth(6.83, 7.21, t) * (1 - smooth(16.24, 17.61, t))
            : intro
              ? 0.17 * (1 - smooth(1.96, 3.55, t))
              : won
                ? 0.18 * smooth(0.16, 0.59, t)
                : 0
    const brim = storm
      ? -0.14 * smooth(0.67, 1.02, t) * (1 - smooth(2.04, 2.48, t)) +
        0.098 * smooth(3.33, 3.64, t) * (1 - smooth(4.45, 5.12, t)) +
        0.092 * pointing
      : 0
    orient(
      bones.Head,
      0.26 * pitch + 0.017 * sin(1.8 * time) - 0.115 * recoil + nod,
      yaw * 0.14 + 0.31 * pointing + 0.17 * twirl + 0.051 * sin(time * 1.44) - 0.135 * thrust,
      brim + bank * 0.34 + 0.026 * cos(time * 2.22) - (volley ? 0.115 * air * (1 - thrust) : 0),
    )
    const tension = orbit
      ? smooth(6.73, 7.21, t) * (1 - smooth(8.02, 8.23, t)) +
        smooth(0.29, 0.7, t) * (1 - smooth(0.887, 1.014, t))
      : 0
    const clampDown = orbit
      ? smooth(7.46, 8.03, t) * (1 - smooth(8.05, 8.23, t)) +
        smooth(0.71, 0.91, t) * (1 - smooth(0.93, 1.05, t))
      : 0
    const lunge = orbit ? exp(-((t - 2.99) ** 2) / 0.293) + exp(-((t - 6.46) ** 2) / 0.142) : 0
    const gust = storm
      ? air *
        (0.16 +
          0.14 * sin(t * 3.17) +
          0.52 * beat +
          0.68 * twirl +
          0.36 * exp(-(((t - 2.29) / 0.63) ** 2)))
      : volley
        ? air * (0.19 + 0.59 * thrust + 0.23 * sin(7.13 * t) + 0.26 * beat)
        : orbit
          ? air *
            (0.049 +
              0.17 * sin(t * 3.24) +
              0.22 * beat +
              0.68 * lunge +
              0.41 * exp(-((t - 16.51) ** 2) / 0.19))
          : ritual
            ? air * (0.048 + 0.137 * sin(t * 2.54) + 0.62 * exp(-((t - 7.1) ** 2) / 0.23) + 0.36 * beat)
            : 0
    const moving = storm || ritual || orbit || volley || pressure > 0
    if (storm) {
      windTime = t
      pressure = smooth(0.49, 1.26, t) * (1 - smooth(pillarEnd - 0.07, tempestEnd - 0.07, t))
    } else if (volley) {
      windTime = t
      pressure = smooth(0.25, 0.84, t) * (1 - smooth(3.24, 4.11, t))
    } else if (orbit) {
      windTime = t
      pressure = smooth(1.37, 2.5, t) * (1 - smooth(16.82, 17.49, t))
    } else if (ritual) {
      windTime = t
      pressure = smooth(0.23, 1.4, t) * (1 - smooth(16.49, 17.83, t))
    } else if (moving) {
      windTime += dt
      pressure = reset ? 0 : max(0, pressure - dt * 3.4)
    }
    const skirt = clamp((p[0] + stance.y) * 2.98 + 0.26 * air + 0.1 * abs(speed), 0.093, 0.555)
    // Open the front pleats before each knee passes the waistline.
    const gather = storm ? 0.81 * twirl : orbit ? smooth(2.33, 2.65, t) * (1 - smooth(3.36, 3.72, t)) : 0
    orient(bones.Pleats, -skirt - 0.14 - 0.18 * gather, 0.19 * yaw, 0.085 * bank)
    for (const side of sides) {
      const { s, get, fingers } = side
      const heading = turn(stance.yaw, side.yaw, 1) - stance.yaw
      const leg = get('UpLeg'),
        shin = get('Leg'),
        boot = get('Foot')
      const hover = storm ? 0 : air
      leg.getWorldPosition(hip)
      foot
        .set(
          (ritual ? 0.112 - 0.044 * air : 0.112) * s,
          side.heel.home.y +
            side.lift +
            hover * (ritual ? (s > 0 ? 0.023 : 0.139 + 0.036 * sin(t * 2.37)) : s > 0 ? 0.087 : 0.18),
          0.048 * s +
            0.014 -
            hover *
              (ritual
                ? s > 0
                  ? 0.121 + 0.04 * sin(1.7 * t)
                  : 0.297 + 0.041 * cos(t * 2.2)
                : s > 0
                  ? 0.081
                  : 0.23),
        )
        .applyAxisAngle(up, heading)
      let kneeOut = 0.145
      if (storm && air) {
        // Hang the legs from the moving hips. Pass the weight to the right
        // leg after the meteor and draw the other heel up behind the knee.
        const tuck =
          s > 0
            ? 0.63 * twirl + smooth(13.83, 14.46, t) * (1 - 0.74 * smooth(releaseTime, 15.85, t))
            : (0.72 + 0.11 * sin(2.16 * t) - 0.5 * twirl) * (1 - smooth(12.8, 13.82, t))
        const drift = 0.009 * sin(2.16 * t + s * 0.5)
        kneeOut -= air * (0.1 + 0.095 * tuck * (1 - twirl))
        toward.set(
          hip.x + s * (0.027 - 0.017 * tuck + 0.01 * twirl),
          hip.y - leg.len - shin.len + 0.009 + 0.178 * tuck + 0.005 * twirl,
          hip.z - 0.078 - 0.175 * tuck + drift,
        )
        foot.lerp(toward, air)
      }
      if (release) {
        const tuck =
          air * release * (s > 0 ? 0.072 + 0.106 * thrust : -0.112 + 0.025 * sin(volleyTime * 5.7))
        foot.x += air * release * (-s * 0.046 - 0.078 * thrust)
        foot.y += tuck
        foot.z += air * release * (s > 0 ? -0.226 : 0.143 - 0.08 * thrust)
      }
      if (orbit) {
        // Send the trailing ankle back as the other knee gathers. Release
        // each leg independently before the weight settles onto both soles.
        const liftKnee =
          s > 0
            ? exp(-((t - 2.79) ** 2) / 0.129) + exp(-((t - 6.53) ** 2) / 0.11)
            : exp(-((t - 3.32) ** 2) / 0.148) + exp(-((t - 16.35) ** 2) / 0.168)
        foot.x += air * s * (-0.032 + 0.021 * sin(t * 2.6 + s))
        foot.y += air * (0.027 * sin(t * 2.74 + s) + 0.083 * liftKnee - 0.038 * s)
        foot.z += air * (0.106 * liftKnee - 0.102 * lunge + 0.038 * cos(t * 2.1 + s))
      }
      if (gait) {
        // While planted, travel exactly backwards in root space. The swing
        // takes up the rest of the cycle, with toe clearance and a soft apex.
        const cycle = (phase / Math.PI + (s > 0 ? 0 : 1)) % 2
        const stepLength = 0.75 + 0.58 * gait.speed
        const stanceEnd = 0.79 / stepLength
        const swing = clamp((cycle - stanceEnd) / (2 - stanceEnd))
        const reach = cycle < stanceEnd ? 0.395 - cycle * stepLength : -0.395 * cos(Math.PI * swing)
        foot.z += stride * (reach - 0.045)
        foot.y += stride * (0.125 + 0.156 * gait.speed) * sin(swing * Math.PI) ** 2
        foot.z -= air * gait.speed * 0.16
      }
      toward.subVectors(foot, hip)
      const len = clamp(toward.length(), 0.035, leg.len + shin.len - 0.000001)
      const mid = (leg.len ** 2 - shin.len ** 2 + len ** 2) / (2 * len)
      toward.normalize()
      pole
        .set(kneeOut * s, 0, 1)
        .applyAxisAngle(up, heading)
        .projectOnPlane(toward)
        .normalize()
      knee
        .copy(hip)
        .addScaledVector(toward, mid)
        .addScaledVector(pole, sqrt(max(0, leg.len ** 2 - mid ** 2)))
      aim(leg, toward.subVectors(knee, hip))
      aim(shin, toward.subVectors(foot, knee))
      orient(
        boot,
        (storm
          ? 0.58 + 0.09 * twirl
          : volley
            ? 0.61 + 0.16 * thrust
            : orbit
              ? 0.58 + 0.17 * lunge
              : ritual
                ? 0.68
                : 0.48) * air,
        heading + s * (0.12 - (storm ? 0.15 * air : 0)),
        0,
      )
      side.heel.quaternion.copy(boot.quaternion)
      const i = s > 0 ? 4 : 12,
        arm = get('Arm'),
        fore = get('ForeArm'),
        hand = get('Hand')
      // Quiet the idle sway while the cuffs pass through the same screen space.
      const swayWeight = 1 - reachAcross
      upper.set(s * p[i], p[i + 1] + 0.014 * swayWeight * sin(2.7 * time + s), p[i + 2]).normalize()
      lower.set(s * p[i + 3], p[i + 4] + 0.023 * swayWeight * cos(2.56 * time + s), p[i + 5]).normalize()
      set(arm, q.copy(body).multiply(rotation.setFromUnitVectors(arm.axis, upper)))
      // Transport the sleeve in a gravity-aligned frame, independent of palm twist.
      axisX.copy(lower).multiplyScalar(s)
      axisZ.crossVectors(axisX, up).normalize()
      axisY.crossVectors(axisZ, axisX)
      frame.copy(body).multiply(rotation.setFromRotationMatrix(mat.makeBasis(axisX, axisY, axisZ)))
      set(fore, frame)
      const lag = side.cuff(lower.y * 0.24 + 0.22 * yaw, dt, reset)
      const roll = clamp(lag - lower.y * 0.24 - 0.22 * yaw, -0.24, 0.24) + 0.14 * crossed
      // Let the pointed cuff hang from the elbow even at a vertical wrist.
      axisY.copy(up).applyQuaternion(frame)
      rotation.setFromUnitVectors(axisY, axisZ.set(-0.23 * s, 1, -0.04).normalize())
      twist.identity().slerp(rotation, 0.85 - 0.27 * smooth(-0.215, 0.215, lower.y))
      set(
        get('Cuff'),
        q
          .copy(twist)
          .multiply(frame)
          .multiply(
            rotation.setFromAxisAngle(axisX.set(1, 0, 0), s * roll + 0.035 * sin(3.81 * time + s)),
          ),
      )
      const curl = p[i + 7]
      // An interruption can fold a full palm turn into the short body blend.
      // Keep turning at the joint's own speed as the sleeve drops away.
      const targetRoll = s * p[i + 6]
      const angle = (side.palmRoll =
        reset || (!storm && !ritual && !orbit && !release && !won)
          ? targetRoll
          : side.palmRoll + clamp(targetRoll - side.palmRoll, -8.2 * dt, 8.2 * dt))
      // Follow 44% and 88% of the palm rotation on the inner forearm.
      // This leaves little twist at the wrist seam without turning the cuff.
      const winding = angle * T.MathUtils.lerp(smooth(1.58, 2.23, -angle) / 3, 0.44, stormRoll)
      for (let j = 0; j < 2; j++)
        set(
          side.rolls[j],
          q.copy(frame).multiply(twist.setFromAxisAngle(fore.axis, s * winding * (j + 1))),
        )
      // Extend the wrist gently as the elbow rises, keeping the cupped
      // palm underneath the flame until the downward sweep.
      const cradleWeight = s < 0 ? catchBolt : 0
      const extension = 0.395 * smooth(0.1, 0.81, lower.y) * smooth(1.72, 2.42, -angle)
      const bend =
        s *
        (0.86 * thrust +
          T.MathUtils.lerp(extension, 0.19, cradleWeight) -
          (s > 0 ? 0.18 : 0.105) * crossed +
          0.04 * fanOut)
      const tilt = -s * 0.04 * crossed
      set(hand, q.copy(frame).multiply(twist.setFromEuler(e.set(angle, tilt, bend, 'XYZ'))))
      const pointWeight = s > 0 ? pointing : 0
      const gesture = cradleWeight + crossed + pointWeight
      const shape = cradleWeight ? cradle : pointWeight ? star : seal
      const pull = 0.4 * (cradleWeight * (curl - thunderArm[7]) + crossed * (curl - guardNear[7]))
      for (const { b, j, i: k, local, inverse, pivot, start } of fingers) {
        let closing =
          j === 0
            ? 0.072 + curl * 0.22
            : (0.062 + j * 0.034 + curl * (0.65 + j * 0.09)) * (k === 3 ? 0.56 : 1)
        let spread = k === 1 ? s * (j === 0 ? 0.11 : (j - 2.3) * 0.04) : 0
        if (gesture) {
          const digit = s < 0 && j === 1 && crossed ? leadIndex : shape[j]
          closing += gesture * (digit[k - 1] - closing) + (j ? pull : 0)
          if (k === 1) spread += gesture * (s * digit[3] - spread)
          if (!j && k === 2) spread += s * 0.22 * crossed
        }
        if (j && fanOut) {
          closing *= 1 - 0.65 * fanOut
          if (k === 1) spread += s * (j - 2.3) * 0.12 * fanOut
        }
        if (release && j && k === 1)
          spread +=
            s *
            (j - 2.3) *
            0.092 *
            release *
            smooth(0.44, 0.85, volleyTime) *
            (1 - smooth(2.17, 2.6, volleyTime))
        if (s < 0 && tension > 0) {
          // Leave the index extended. The last three digits curl in sequence.
          if (j === 0) {
            spread -= (0.21 * tension + 0.19 * clampDown) * (k === 1 ? 1 : 0.3)
            closing += 0.092 * tension + 0.1 * clampDown
          } else if (j === 1) {
            closing = closing * (1 - tension) + (0.14 + 0.15 * k) * tension + 0.43 * clampDown
            spread += 0.12 * tension
          } else closing += (j - 1) * (0.057 * tension + 0.05 * clampDown)
        }
        const oppose = !j && k === 1 ? 0.15 * crossed + 0.09 * cradleWeight : 0
        rotation.setFromEuler(e.set(oppose, spread, -s * closing, 'YZX'))
        if (pivot) {
          b.position.copy(start)
          if (crossed) {
            // Rotate around the actual knuckle. Convert the pivot offset
            // minus its rotated copy back into the palm's local frame.
            axisX
              .copy(pivot)
              .applyQuaternion(rotation)
              .sub(pivot)
              .applyQuaternion(inv.copy(b.parent.bind).invert())
            b.position.addScaledVector(axisX, -crossed)
          }
        }
        b.quaternion.copy(local).multiply(q.copy(inverse).multiply(rotation).multiply(b.bind))
      }
      if (s > 0) hand.getWorldPosition(anchor)
      const drag = side.train(-0.038 * speed - 0.21 * yaw + 0.042 * sin(3 * time + s), dt, reset)
      orient(
        get('Train'),
        0.085 + 0.27 * gust + 0.29 * wind + 0.24 * stride + 0.145 * air + 0.04 * cos(3.13 * time + s),
        0.31 * yaw + drag + 0.115 * gust + 0.44 * thrust,
        s * (0.042 + 0.068 * air) + drag * 0.22,
      )
      const sway = side.hair(-0.08 * speed - 0.32 * yaw + 0.035 * sin(3.2 * time + s), dt, reset)
      orient(
        get('Lock'),
        0.18 + 0.31 * gust + 0.14 * wind + 0.2 * air + 0.23 * pitch,
        0.76 * yaw + sway + 0.16 * gust * sin(t * 2.5 + s),
        bank + sway * 0.42 + 0.046 * s - 0.33 * thrust,
      )
      const cape = side.mantle(upper.y, dt, reset)
      set(
        get('Mantle'),
        q
          .copy(body)
          .multiply(
            rotation.setFromEuler(
              e.set(0, -s * upper.z * 0.23, s * (0.32 * cape + 0.025 * sin(time * 3 + s))),
            ),
          ),
      )
      if (moving) drape(side, windTime, pressure)
    }
    anchor.x = max(0.5, anchor.x + 0.073)
    anchor.z = max(0.285, anchor.z + 0.113)
    anchor.y += 0.271 + 0.042 * sin(time * 3.17) + 0.04 * beat
    glass.update(
      anchor,
      time,
      dt,
      reset,
      beat,
      storm
        ? 1 - smooth(0, 0.4, t) + smooth(tempestEnd - 0.46, tempestEnd, t)
        : volley
          ? 1 - smooth(0, 0.29, t) + smooth(3.88, 4.24, t)
          : orbit
            ? 1 - smooth(0.03, 0.5, t) + smooth(17.6, orbitEnd, t)
            : ritual
              ? 1 - smooth(0.19, 0.79, t) + smooth(17.52, 18.39, t)
              : won
                ? 1 - smooth(0.16, 0.7, t)
                : f.open
                  ? 0.55 + 0.45 * smooth(1.7, 2.75, t)
                  : 1,
    )
    root.rotation.set(0, f.lunar ? f.yaw : stance.yaw, f.roll || 0, 'YXZ')
    if (storm)
      root.rotation.y += 2 * Math.PI * spin - 0.37 * smooth(1.98, 2.69, t) * (1 - smooth(2.74, 3.31, t))
    if (gait) root.position.copy(gait.at)
    root.position.y = gait ? gait.at.y + air * 0.048 * sin(time * 3.7) : height
    if (release) {
      const drift = air * release * (0.128 * sin(volleyTime * 3.62) + 0.134 * thrust)
      const surge =
        air *
        release *
        (0.4 * thrust - 0.21 * smooth(0.66, 1.29, volleyTime) + 0.068 * sin(8.97 * volleyTime))
      root.position.x = drift * cos(f.yaw) + surge * sin(f.yaw)
      root.position.z = surge * cos(f.yaw) - drift * sin(f.yaw)
    }
    if (storm) {
      const drift =
        air *
        (0.12 * sin(2.87 * t) +
          0.41 * sin(spin * 2 * Math.PI) +
          1.35 * smooth(6.7, 7.93, t) * (1 - smooth(8.68, 9.86, t)))
      const forward = air * (0.109 * cos(3.63 * t) + 0.27 * twirl)
      root.position.x = drift * cos(f.yaw) + forward * sin(f.yaw)
      root.position.z = forward * cos(f.yaw) - drift * sin(f.yaw)
    }
    if (orbit) {
      const across =
        jump *
        (0.82 * exp(-((t - 2.71) ** 2) / 0.081) -
          0.84 * exp(-((t - 3.25) ** 2) / 0.073) -
          0.61 * exp(-((t - 6.38) ** 2) / 0.121))
      const forward =
        jump * (1.54 * exp(-((t - 6.77) ** 2) / 0.161) - 0.39 * exp(-((t - 3.25) ** 2) / 0.127))
      root.position.x = across * cos(f.yaw) + forward * sin(f.yaw)
      root.position.z = forward * cos(f.yaw) - across * sin(f.yaw)
    }
    if (f.roll) {
      const offset = 0.95 * sin(f.roll)
      root.position.x += offset * cos(f.yaw)
      root.position.z -= offset * sin(f.yaw)
      root.position.y += 0.95 * (1 - cos(f.roll))
    }
    root.updateMatrixWorld(true)
    bones.Head.getWorldPosition(focus)
    focus.y += 0.037
  }
  return { root, focus, animate, glass, bones, castLight }
}
