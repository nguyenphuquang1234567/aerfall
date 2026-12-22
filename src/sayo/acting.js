// Arm data in chest space. Upper direction, forearm direction, wrist,
// closure and roll. A second character is driven by the same keys up to
// the second fold. Only the *print* rises out of that crouch.
const offer = [0.41, -0.89, 0.43, -0.31, 0.6, 0.84, -0.14, 0.09, -0.53]
const crease = [0.5, -0.89, 0.4, -0.94, 0.31, 0.54, 0.06, 0.64, -1.24]
const open = [0.6, -0.63, 0.64, 0.23, 0.13, 1, -0.14, 0.11, -0.6]
const lift = [0.58, 0.19, 0.78, -0.26, 0.83, 0.64, -0.08, 0.06, -0.84]
const stay = [0.24, -1, -0.04, 0.41, -0.78, 0.62, 0.08, 0.62, -1.03]
const brush = [0.83, -0.41, -0.34, 0.88, -0.66, 0.13, 0.12, 0.31, -1.2]
const flick = [0.78, 0.63, 0.11, 0.57, 0.47, 0.64, -0.14, 0.13, -1.4]
const tuck = [0.47, -0.89, -0.19, -0.71, 0.08, 0.87, 0.04, 0.82, -1.47]
const extend = [0.99, 0.22, -0.14, 0.93, -0.16, 0.42, 0.12, 0.22, -1.39]
const press = [0.54, -0.49, 0.74, -0.36, -0.63, 0.74, 0.14, 0.64, -1.62]
const skim = [0.76, -0.56, 0.29, 0.35, -0.95, 0.41, 0.03, 0.29, -1.32]
const draw = [0.97, 0.22, -0.53, 0.48, 0.86, 0.32, -0.08, 0.89, -1.43]
const above = [0.62, 0.76, -0.27, -0.52, 0.96, 0.22, 0.07, 0.88, -1.71]
const cross = [0.32, -0.25, 0.88, -0.87, 0.48, 0.59, 0.09, 0.96, -0.91]
const cleave = [0.44, -0.6, 0.66, -0.74, -0.57, 0.72, 0.04, 0.92, -0.74]

export function acting(pose, rest) {
  const overture = [
    [0, rest],
    [0.29, pose(0.154, -0.26, 0.29, -0.05, crease, offer)],
    [0.61, pose(0.094, -0.18, 0.14, -0.01, crease, offer)],
    [0.97, pose(0.052, -0.19, 0.067, 0.027, stay, offer)],
    [1.14, pose(0.123, -0.49, 0.24, -0.086, tuck, offer)],
    [1.39, pose(0.064, 0.21, -0.12, 0.097, brush, lift)],
    [1.62, pose(0.072, 0.4, -0.11, 0.116, brush, flick)],
    [2.26, pose(0.132, 0.22, 0.12, 0.043, open, extend)],
    [2.95, pose(0.098, -0.21, 0.07, -0.05, offer, brush)],
    [3.66, pose(0.205, -0.71, 0.29, -0.117, tuck, brush)],
    [4.06, pose(0.119, -0.85, 0.18, -0.138, tuck, extend)],
    [4.33, pose(0.054, -0.54, -0.122, -0.097, brush, flick)],
    [4.46, pose(0.107, -0.11, 0.046, -0.012, brush, lift)],
    [4.61, pose(0.325, 0.52, 0.62, 0.137, extend, press)],
    [4.77, pose(0.376, 0.78, 0.69, 0.186, brush, skim)],
    [5.19, pose(0.214, 0.71, 0.38, 0.14, brush, tuck)],
    [5.68, pose(0.092, 0.35, 0.15, 0.044, open, crease)],
    [6.22, pose(0.166, 0.74, 0.31, 0.128, brush, tuck)],
    [6.59, pose(0.065, 0.92, -0.08, 0.14, flick, tuck)],
    [6.79, pose(0.068, 0.61, -0.105, 0.116, flick, brush)],
    [6.91, pose(0.148, 0.13, 0.147, 0.002, lift, extend)],
    [7.05, pose(0.361, -0.59, 0.65, -0.161, press, extend)],
    [7.23, pose(0.411, -0.75, 0.78, -0.196, skim, brush)],
    [7.44, pose(0.342, -0.47, 0.68, -0.112, skim, tuck)],
  ]
  const tracks = {
    alibi: [
      ...overture,
      [7.84, pose(0.212, -0.24, 0.43, -0.028, stay, tuck)],
      [8.32, pose(0.089, -0.04, 0.22, 0.04, stay, offer)],
      [8.96, pose(0.069, 0.18, 0.08, 0.031, brush, offer)],
      [9.53, pose(0.106, 0.38, 0.17, 0.074, brush, crease)],
      [10.27, pose(0.073, 0.45, 0.097, 0.028, tuck, offer)],
      [10.52, pose(0.092, 0.32, 0.079, -0.017, tuck, offer)],
      [10.65, pose(0.097, 0.27, 0.11, -0.027, tuck, crease)],
      [11.12, pose(0.103, 0.23, 0.12, -0.04, tuck, crease)],
      [11.42, pose(0.217, -0.17, 0.39, -0.12, stay, press)],
      [11.85, pose(0.167, -0.35, 0.3, -0.082, stay, open)],
      [12.32, pose(0.093, -0.41, 0.09, -0.048, tuck, offer)],
      [12.69, pose(0.103, -0.58, 0.143, -0.068, tuck, brush)],
      [13, rest],
    ],
    accomplice: [
      ...overture,
      [7.69, pose(0.43, -0.8, 0.86, -0.17, press, brush)],
      [8.14, pose(0.115, -0.52, 0.29, -0.065, open, extend)],
      [8.52, pose(0.055, -0.22, -0.11, 0.014, extend, draw)],
      [9.03, pose(0.091, -0.46, 0.08, -0.081, extend, above)],
      [9.58, pose(0.163, -0.87, 0.29, -0.139, cross, draw)],
      [10.16, pose(0.24, -1.02, 0.46, -0.24, tuck, extend)],
      [10.62, pose(0.179, -1.08, 0.31, -0.196, open, draw)],
      [10.88, pose(0.128, -0.94, 0.09, -0.149, extend, above)],
      [11.01, pose(0.128, -0.94, 0.09, -0.149, extend, above)],
      [11.14, pose(0.236, 0.32, 0.39, 0.083, brush, cross)],
      [11.27, pose(0.407, 1.05, 0.84, 0.217, brush, cleave)],
      [11.57, pose(0.376, 1.13, 0.75, 0.224, extend, skim)],
      [12.39, pose(0.215, 0.64, 0.48, 0.17, stay, brush)],
      [13, rest],
    ],
  }
  // Either half of the roof can fold first. Swap both arm chains,
  // pronation and counter-lean, keeping the bird on the right hand.
  for (const key of ['alibi', 'accomplice']) {
    tracks[key + 'Reverse'] = tracks[key].map(([t, p]) => {
      if (t < 2.26 || t > 7.44) return [t, p]
      return [t, [p[0], -p[1], p[2], -p[3], ...p.slice(12, 20), ...p.slice(4, 12), p[21], p[20]]]
    })
  }
  return tracks
}
