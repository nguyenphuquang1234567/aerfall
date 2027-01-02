// The action clock drives damage, wrist accents, light and one sound per stroke.
// A dodge after the first contact gives up any strikes still to come.
export const strikes = [0.68, 0.88, 1.08, 1.32]
export const thunder = {
  name: 'Thunderweave',
  length: 1.94,
  hit: strikes,
  power: 1000,
  mult: [0.9, 0.75, 0.75, 1.2],
  reach: 15,
  area: 3.8,
  cool: 7,
  cancel: 1.49,
  cues: [
    [0, 'sw_draw', 0.28],
    [strikes[0], 'sw_bolt', 1.42],
    [strikes[1], 'sw_echo', 1.4, 1, -0.1],
    [strikes[2], 'sw_rip', 1.44, 1, 0.1],
    [strikes[3], 'sw_split', 1.55],
  ],
}
