// Simulation seconds after the last point of boss HP. The footsteps, impacts,
// camera and result screen all follow this clock, including on a slow frame.
export const cut = 0.62
export const landing = 1.52
export const bounce = 1.79
export const hipDrop = 2.16
export const shoulderDrop = 2.49
export const curtain = 4.45

export const lastPage = [
  [0.27, 'heart', 0.68, 0.88],
  [cut - 0.053, 'fleche', 0.86, 0.83, -0.14],
  [cut, 'riposte', 0.65, 0.72],
  [cut + 0.014, 'spray', 0.85],
  [landing, 'impact', 0.72, 1.16, 0.24],
  [landing + 0.015, 'ratchet', 0.31, 1.41, 0.29],
  [bounce, 'impact', 0.37, 1.31, 0.37],
  [1.86, 'lace', 0.58, 0.76, -0.23],
  [hipDrop, 'impact', 0.55, 0.78, -0.23],
  [2.31, 'heel', 0.21, 1.17, 0.56],
  [shoulderDrop, 'impact', 0.9, 0.69, -0.47],
  [shoulderDrop + 0.07, 'lace', 0.37, 0.86, -0.47],
  [2.8, 'chime', 0.29, 0.71, 0.53],
]
