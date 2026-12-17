// The swallow writes two strokes, scatters its stars, then closes the book.
// One clock drives the nib, score, animation, floor print and damage.
export const ending = {
  name: 'The Final Page',
  cue: 'Follow the swallow',
  calls: [
    'Leave the curling ink',
    'Dodge the return stroke',
    'Slip between the stars',
    'The stars shift · move again',
    'Stay in the blue river',
    'Get out of the river',
  ],
  beats: [5.2, 7.35, 9.55, 11.65, 14.85, 17.52],
  lead: 1.72,
  length: 20.4,
  ultimate: true,
  powers: [1550, 1710, 1830, 1970, 3240, 5260],
  forces: [0.34, 0.42, 0.49, 0.53, 0.81, 1.12],
  sound: 'feather',
  hits: [
    ['feather', 0.61, 1, -0.18],
    ['feather', 0.61, 1.12, 0.18],
    ['stardrop', 0.61, 1, -0.18],
    ['stardrop', 0.61, 1.12, 0.18],
    ['wingspan', 0.83],
    ['sunrise', 0.96],
  ],
  cues: [
    [0, 'fable', 0.76],
    [0.06, 'inscribe', 0.44],
    [1.39, 'flight', 0.32, 1.4, 0.24],
    [2.19, 'constellation', 0.35, 1.11],
    [3.96, 'flight', 0.38, 0.86, -0.52],
    [6.24, 'flight', 0.39, 1.04, 0.52],
    [7.99, 'constellation', 0.36, 0.91, 0.19],
    [10.19, 'constellation', 0.36, 1.14, -0.21],
    [12.15, 'flight', 0.31, 0.75],
    [13.29, 'drawin', 0.39, 1.15],
    [15.69, 'drawin', 0.51, 1.06],
    [18.86, 'leafturn', 0.29, 1.16],
  ],
}
export const prints = { quill: 5, constellation: 6, wings: 7, river: 8 }
export const pitch = 7
export function storyMark(a, i, f) {
  // Lock the distance along each pass at warning time. The sheet never
  // follows the player after that. Both closing strokes share a spine.
  const pass = i < 2,
    field = i === 2 || i === 3
  const yaw = pass ? Math.atan2(f.x, f.z) : a.yaw
  return {
    x: 0,
    z: 0,
    yaw,
    shape: pass ? prints.quill : field ? prints.constellation : i === 4 ? prints.wings : prints.river,
    w: pass ? 2.36 : field ? 3.49 : i === 4 ? 2.94 : 3.74,
    inner: pass ? Math.hypot(f.x, f.z) : field ? (i - 2) * pitch * 0.5 : 0,
    side: i === 1 ? -1 : 1,
    at: a.beats[i],
    start: a.beats[i] - a.lead,
  }
}
export function spine(m, v) {
  return m.shape === prints.quill
    ? 3.16 * m.side * Math.sin(0.33 * (v - m.inner))
    : 2.18 * Math.sin(0.28 * v)
}
const tile = (x) => Math.abs(x - pitch * Math.round(x / pitch))
export function signedPage(m, u, v) {
  if (m.shape === prints.constellation) {
    const x = tile(u - m.inner),
      z = tile(v - m.inner)
    return Math.max(x, z) + 1.46 * Math.min(x, z) - m.w
  }
  const d = Math.abs(u - spine(m, v)) - m.w
  return m.shape === prints.wings ? -d : d
}
