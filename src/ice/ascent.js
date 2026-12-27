// Flight in the cast frame. Positions are shared by the combat origin,
// the camera, the ledges and the trailing frost. All times are seconds.
export const queenScale = 1.32
export const rimeClip = 'Cathedral of Rime'
export const release = 5.55
export const plunge = 11.9
export const collapse = 14.12
export const recovery = 16.55
export const stepTimes = [1.62, 5.26, 6.84, 7.97, 8.97, 9.95]
// Each landing is a turning point. Hermite tangents carry velocity
// through the crests and ease into the contact frames without hard stops.
export function path(knots) {
  return (t) => {
    if (t <= knots[0][0]) return knots[0][1]
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1],
        b = knots[i]
      if (t > b[0]) continue
      const d = b[0] - a[0],
        x = (t - a[0]) / d
      return (
        a[1] +
        (b[1] - a[1]) * x * x * (3 - 2 * x) +
        d * x * (1 - x) * ((1 - x) * (a[2] || 0) - x * (b[2] || 0))
      )
    }
    return knots.at(-1)[1]
  }
}
export const traverse = path([
  [1.7, 0],
  [2.61, -0.27],
  [3.66, 0.14],
  [4.11, -0.12],
  [5.26, 2.84],
  [6.84, -4.03],
  [7.97, 3.43],
  [8.97, -3.19],
  [9.95, 2.19],
  [11.58, 0],
])
export const advance = path([
  [1.7, 0],
  [2.94, -0.84],
  [3.97, -0.48],
  [5.26, -2.44],
  [6.84, 0.7],
  [7.97, -1.31],
  [8.97, 1.04],
  [9.95, -1.75],
  [11.56, 0],
])
export const elevation = path([
  [0, 0],
  [0.45, 0],
  [0.65, 0.46, 3.91],
  [1.09, 1.36],
  [1.49, 0.79, -3.28],
  [1.62, 0.48],
  [1.76, 0.69, 3.79],
  [2.02, 2.32, 6.48],
  [2.64, 4.63, 1.26],
  [3.12, 4.93],
  [3.91, 4.53, -0.59],
  [4.16, 4.43],
  [4.68, 5.46],
  [5.13, 4.01, -4.1],
  [5.26, 3.69],
  [5.46, 4.12, 3.8],
  [6.01, 5.54],
  [6.68, 4.31, -3.46],
  [6.84, 3.96],
  [7.01, 4.27, 2.94],
  [7.33, 4.87],
  [7.81, 3.59, -4.03],
  [7.97, 3.19],
  [8.13, 3.56, 3.68],
  [8.53, 4.49],
  [8.84, 3.92, -2.88],
  [8.97, 3.71],
  [9.13, 4, 2.86],
  [9.42, 4.55],
  [9.82, 3.55, -3.56],
  [9.95, 3.28],
  [10.21, 3.86, 3.38],
  [10.96, 5.32, 0.61],
  [11.32, 5.48],
  [11.58, 4.95, -5.57],
  [11.83, 2.99, -5.4],
  [11.98, 2.56],
  [12.56, 3.06],
  [13.12, 2.52],
  [13.66, 2.82, 1.12],
  [14.02, 3.16],
  [14.34, 2.44, -5.31],
  [14.58, 0.53, -8.04],
  [14.71, 0],
])
export function arc(t, from, to) {
  if (t <= from || t >= to) return 0
  const k = (t - from) / (to - from)
  return 4 * k * (1 - k)
}
