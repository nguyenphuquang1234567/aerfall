import { prepareCurves, sampleCurve } from './curves.js'
import { smooth, lerp, clamp } from './combat.js'
import { height } from './expedition/atlas.js'
import { Vector3, Quaternion, Euler } from 'three'

// Pelvis Y/Z/X (metres), pelvic pitch, spinal bend, twist and neck pitch
// in degrees. Arm and forearm vectors are in character space. The shoulder
// lands first, then the head and trailing wrist. Hold the final pose.
const frames = [
  [
    0,
    [
      1.047, 0, 0, 0, 5, 0, 1, -0.42, -0.88, -0.12, -0.21, -0.85, 0.39, 0.42, -0.88, -0.16, 0.21, -0.91,
      0.28,
    ],
  ],
  [
    0.135,
    [
      1.008, -0.067, 0.021, -6, -12, -17, -12, -0.64, -0.53, 0.04, -0.34, -0.53, 0.73, 0.64, -0.61, 0.09,
      0.07, -0.23, 0.81,
    ],
  ],
  [
    0.29,
    [
      0.918, -0.176, 0.056, -14, 6, -23, 17, -0.58, -0.77, -0.24, -0.23, -0.26, 0.62, 0.77, -0.51, 0.22,
      0.27, 0.32, 0.75,
    ],
  ],
  [
    0.484,
    [
      0.691, -0.359, 0.081, -26, 28, -19, 21, -0.47, -0.8, -0.46, -0.2, -0.83, -0.42, 0.79, -0.28, 0.47,
      0.31, 0.15, 0.83,
    ],
  ],
  [
    0.661,
    [
      0.174, -0.512, 0.078, -42, 27, -13, 17, -0.41, -0.84, -0.29, -0.29, -0.67, -0.61, 0.71, -0.27, 0.58,
      0.21, 0.27, 0.86,
    ],
  ],
  [
    0.726,
    [
      0.224, -0.54, 0.086, -47, 23, -16, 19, -0.58, -0.8, -0.37, -0.31, -0.57, -0.75, 0.86, -0.21, 0.47,
      0.28, 0.35, 0.77,
    ],
  ],
  [
    0.845,
    [
      0.157, -0.58, 0.079, -67, 16, -11, 25, -0.77, -0.55, -0.27, -0.52, -0.35, -0.67, 0.82, -0.34, 0.42,
      0.48, 0.11, 0.77,
    ],
  ],
  [
    1.016,
    [
      0.146, -0.621, 0.069, -89, -3, -5, 9, -0.92, -0.16, -0.28, -0.77, -0.12, -0.38, 0.84, -0.21, 0.52,
      0.39, 0.13, 0.89,
    ],
  ],
  [
    1.095,
    [
      0.164, -0.624, 0.063, -87, 3, -3, -3, -0.92, -0.17, -0.29, -0.66, -0.09, -0.55, 0.82, -0.15, 0.58,
      0.45, -0.02, 0.78,
    ],
  ],
  [
    1.205,
    [
      0.145, -0.627, 0.057, -89, -1, -4, 4, -0.89, -0.16, -0.35, -0.68, -0.034, -0.55, 0.76, -0.22, 0.63,
      0.39, -0.15, 0.86,
    ],
  ],
  [
    1.386,
    [
      0.144, -0.63, 0.053, -89, -1, -4, 2, -0.89, -0.14, -0.38, -0.68, -0.038, -0.56, 0.71, -0.18, 0.68,
      0.38, -0.095, 0.91,
    ],
  ],
]
prepareCurves({ frames })
const key = new Float32Array(19),
  rad = Math.PI / 180
const hip = new Vector3(),
  axis = new Vector3(),
  pole = new Vector3(),
  thigh = new Vector3(),
  rot = new Quaternion(),
  angles = new Euler()

function settleLeg(nodes, side, first, t, point, setWorld) {
  const upper = nodes[side + 'UpLeg'],
    shin = nodes[side + 'Leg'],
    foot = nodes[side + 'Foot'],
    s = side === 'Left' ? 1 : -1
  upper.getWorldPosition(hip)
  const a = shin.position.y * 0.01,
    b = foot.position.y * 0.01
  // One boot loses purchase ahead of the other. The knees rotate outward as
  // the legs extend, keeping the ankle above the heel on the ground.
  const release = smooth(first ? 0.371 : 0.58, first ? 1.038 : 1.325, t)
  const sweep = smooth(0.185, 0.685, t)
  const y = 0.156 + 0.068 * Math.sin(release * Math.PI) - release * 0.058
  const dx = s * (0.175 + 0.072 * sweep) - hip.x
  const stretch = (a + b) * (first ? 0.998 : 0.969)
  const far = Math.sqrt(Math.max(0.01, stretch * stretch - (hip.y - y) ** 2 - dx * dx))
  const z = lerp((first ? -0.083 : -0.037) + (first ? 0.093 : 0.047) * sweep - hip.z, far, release)
  axis.set(dx, y - hip.y, z)
  const d = clamp(axis.length(), 0.185, a + b - 0.0001),
    p = (a * a - b * b + d * d) / (2 * d)
  axis.normalize()
  pole.set(s * (0.23 + 0.66 * release), 0.1 + sweep, 0.92 - 0.82 * release)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  thigh
    .copy(axis)
    .multiplyScalar(p)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - p * p)))
  point(upper, pole.copy(thigh))
  point(shin, axis.multiplyScalar(d).sub(thigh))
  setWorld(
    foot,
    rot
      .setFromEuler(angles.set(-release * 1.24, s * (0.19 + 0.31 * release), s * 0.19 * release, 'YXZ'))
      .multiply(foot.rest),
  )
}

export function lastStand(nodes, t, point, setWorld, dir, sign) {
  sampleCurve(frames, t, key)
  const [y, z, x, pitch, bend, twist, neck] = key
  const hips = nodes.Hips
  hips.position.set(x * 100 * sign, y * 100, z * 100)
  hips.rotation.set(pitch * rad, twist * 0.006 * sign, 0)
  for (const name of ['Spine02', 'Spine01', 'Spine']) {
    const part = name === 'Spine02' ? 0.49 : name === 'Spine01' ? 0.32 : 0.19
    nodes[name].rotation.set(
      bend * part * rad,
      twist * rad * 0.22 * sign,
      -0.08 * sign * part * Math.sin(Math.PI * smooth(0.2, 1.18, t)),
    )
  }
  nodes.neck.rotation.set(neck * rad, sign * 0.26 * smooth(0.78, 1.18, t), 0)
  nodes.Head.rotation.set(
    0.062 * smooth(0.29, 0.86, t),
    sign * 0.67 * smooth(0.852, 1.31, t),
    -0.06 * sign * smooth(0.3, 1.05, t),
  )
  hips.updateWorldMatrix(true, true)
  for (let i = 0; i < 2; i++) {
    const left = sign > 0 ? i === 1 : i === 0,
      side = left ? 'Left' : 'Right'
    const j = 7 + i * 6
    point(nodes[side + 'Arm'], dir.set(sign * key[j], key[j + 1], key[j + 2]))
    point(nodes[side + 'ForeArm'], dir.set(sign * key[j + 3], key[j + 4], key[j + 5]))
    point(nodes[side + 'Hand'], dir.set(sign * key[j + 3], key[j + 4] * 0.48, key[j + 5]))
    settleLeg(nodes, side, i === 0, t, point, setWorld)
  }
}

export function alignToGround(ctrl, g, down, spin) {
  const w = smooth(0.28, 0.97, down)
  if (!w || g.field?.rift) {
    ctrl.rotation.set(0, spin, 0, 'YXZ')
    return
  }
  const { x, z } = g.field,
    s = Math.sin(g.yaw),
    c = Math.cos(g.yaw)
  const behind = height(x - 1.32 * s, z - 1.32 * c),
    ahead = height(x + 0.33 * s, z + 0.33 * c)
  const across = height(x + 0.59 * c, z - 0.59 * s) - height(x - 0.59 * c, z + 0.59 * s)
  ctrl.rotation.set(w * Math.atan((behind - ahead) / 1.65), spin, w * Math.atan(across / 1.18), 'YXZ')
}
