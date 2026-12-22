// The two paper strikes are the folds of the bird in the opening shot.
// All coordinates are in the cast's original basis. Turning the camera never
// changes a fold or the outline of the final hiding place.
export const alibi = {
  name: 'An Alibi in Ink',
  ultimate: true,
  cue: 'Cross to the silver side',
  tells: [2.32, 4.75, 8.52],
  beats: [4.58, 7.02, 11.12],
  forces: [0.38, 0.56, 1.41],
  damage: [2450, 2850, 6100],
  length: 13,
  prep: [
    [0, 'paper', 0.69],
    [1.22, 'flight', 0.71, 1, -0.55],
    [3.94, 'brush', 0.57, 1, -0.51],
    [6.38, 'brush', 0.61, 1, 0.51],
    [7.45, 'peel', 0.61, 1, 0.33],
    [9.17, 'draw', 0.76],
    [10.56, 'lock', 0.65],
    [12.28, 'drop', 0.58],
  ],
  hit: ['panel', 'stamp', 'rend'],
}
export const [first, second, execution] = alibi.beats
export const [unfold, reverse, refuge] = alibi.tells
export const reveal = 7.36
export const cutaway = (t) => t < unfold || (t >= reveal && t < refuge)
export const crease = { width: 1.85, slope: 0.19, apex: 3 }
export const fold = (v) => crease.width + crease.slope * Math.abs(v - crease.apex)
export const feather = [
  [0, -2.4],
  [1.34, 0.6],
  [5, -0.52],
  [10.8, -3.7],
  [8.9, 1.36],
  [6.25, 3.18],
  [6.95, 3.56],
  [2.16, 4.56],
  [1.84, 6.28],
  [2.8, 9.61],
  [0, 7.84],
]
// Parity test against the same half-pattern used to cut the print in GLSL.
export function inBird(u, v) {
  const x = Math.abs(u)
  let inside = false
  for (let i = 1; i < feather.length; i++) {
    const [a, b] = feather[i - 1],
      [c, d] = feather[i]
    if (v > b !== v > d && x < a + ((c - a) * (v - b)) / (d - b)) inside = !inside
  }
  return inside
}
export function inkBeat(t) {
  return t < unfold
    ? -1
    : t < first
      ? 0
      : t < reverse
        ? -1
        : t < second
          ? 1
          : t < refuge
            ? -1
            : t < execution
              ? 2
              : -1
}
