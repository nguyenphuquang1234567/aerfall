// All times from zero HP, in seconds. These are also 60 Hz pose keys.
export const sever = 39 / 60
export const headDrop = 86 / 60
export const bounce = 100 / 60
export const firstKnee = 94 / 60
export const lastKnee = 101 / 60
export const chestDrop = 160 / 60
export const curtain = 4.83
export const lastSounds = [
  [0.17, 'inward', 0.41, 0.79],
  [sever - 0.14, 'sickle', 0.87, 1, -0.19],
  [sever, 'snap', 0.57, 0.68],
  [sever + 0.015, 'spatter', 0.94, 0.91, -0.1],
  [sever + 0.08, 'train', 0.36, 0.77, 0.34],
  [headDrop, 'stumble', 0.68, 1.29, 0.37],
  [headDrop + 0.024, 'porcelain', 0.31, 1.14, 0.39],
  [firstKnee, 'stumble', 0.69, 0.95, -0.2],
  [bounce, 'stumble', 0.29, 1.56, 0.47],
  [lastKnee, 'stumble', 0.79, 0.76, -0.16],
  [lastKnee + 0.009, 'bevel', 0.31, 0.61, -0.23],
  [2.35, 'train', 0.41, 0.77, -0.29],
  [chestDrop, 'stumble', 1, 0.64, -0.32],
  [chestDrop + 0.02, 'grip', 0.37, 0.85, -0.27],
  [chestDrop + 0.077, 'spatter', 0.25, 1.38, -0.31],
  [3.18, 'dust', 0.29, 0.68, 0.38],
]
