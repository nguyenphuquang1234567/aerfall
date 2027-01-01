// Bake per-face transmission tints from the supplied 930 × 962 Ice Queen
// close-up. Run with the PNG path as the sole argument. No image is needed
// at runtime. Each row follows cut edges on a different crystal. Stop at
// the first occlusion and extrapolate the buried end into deep blue.
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { data, info } = await sharp(process.argv[2])
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
assert.deepEqual([info.width, info.height, info.channels], [930, 962, 3])
const panels = [
  [
    128,
    [
      [0.0, 135, 313, 165, 297, 229, 330, 256, 331, 297, 373],
      [0.37, 244, 583, 281, 608, 326, 603, 359, 569, 422, 548],
      [0.55, 187, 446, 219, 468, 279, 506, 324, 432, 373, 408],
      [0.76, 104, 255, 131, 276, 177, 289, 242, 262, 289, 204],
      [0.85, 105, 153, 135, 191, 163, 200, 214, 169, 249, 155],
      [0.94, 108, 66, 127, 87, 164, 120, 173, 91, 182, 78],
      [1.0, 110, 6, 111, 7, 112, 8, 113, 8, 114, 8],
    ],
  ],
  [
    64,
    [
      [0.0, 437, 897, 450, 891, 472, 871, 528, 871, 575, 885],
      [0.2, 415, 851, 438, 861, 480, 828, 517, 824, 555, 830],
      [0.49, 358, 744, 390, 758, 432, 792, 474, 751, 509, 734],
      [0.69, 359, 692, 386, 720, 404, 692, 439, 664, 493, 700],
      [1.0, 365, 602, 366, 602, 367, 602, 368, 602, 369, 602],
    ],
  ],
  [
    64,
    [
      [0.0, 468, 376, 480, 374, 513, 391, 533, 415, 556, 396],
      [0.51, 453, 533, 470, 500, 495, 488, 532, 512, 567, 566],
      [0.75, 460, 396, 475, 403, 512, 369, 538, 422, 564, 397],
      [0.91, 501, 312, 514, 321, 518, 312, 528, 304, 531, 301],
      [1.0, 519, 272, 520, 271, 521, 270, 522, 271, 523, 272],
    ],
  ],
]
const map = Buffer.alloc(256 * 256 * 3)
const lerp = (a, b, t) => a + (b - a) * t
let start = 0
for (const [w, rows] of panels) {
  const pad = 3
  for (let j = 0; j < 256; j++) {
    const t = j / 255
    const k = rows.findIndex((row, i) => i && row[0] >= t)
    const a = rows[k - 1],
      b = rows[k]
    const v = (t - a[0]) / (b[0] - a[0])
    for (let i = 0; i < w; i++) {
      const u = Math.max(0, Math.min(1, (i - pad) / (w - 1 - 2 * pad))) * 4
      const piece = Math.min(3, Math.floor(u))
      const pick = (axis) => {
        const key = 2 * piece + 1 + axis
        return Math.round(
          lerp(lerp(a[key], a[key + 2], u - piece), lerp(b[key], b[key + 2], u - piece), v),
        )
      }
      const px = (pick(0) + 930 * pick(1)) * 3
      const level = Math.min(1, t / Math.max(0.16, rows[1][0]))
      for (let c = 0; c < 3; c++) {
        map[3 * (j * 256 + i + start) + c] = Math.round(
          lerp([35, 72, 134][c], data[px + c], level * level),
        )
      }
    }
  }
  start += w
}
writeFileSync(new URL('../../src/ice/rime.bin', import.meta.url), map)
