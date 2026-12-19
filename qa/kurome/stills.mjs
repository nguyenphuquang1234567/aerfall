// Extract live motion samples from the Chrome capture before discarding intermediates.
import fs from 'node:fs'
import sharp from 'sharp'
const kingdom = !!process.env.KINGDOM
const box = !!process.env.MUSICBOX
const masque = !!process.env.MASQUE
const needles = masque || !!process.env.NEEDLES
const short = kingdom || needles || box || !!process.env.THREADCUT
const touch = short && !!process.env.TOUCH
const revision =
  (kingdom
    ? 'kingdom'
    : masque
      ? 'masque'
      : needles
        ? process.env.BASELINE
          ? 'before-needles'
          : 'needles'
        : box
          ? process.env.BASELINE
            ? 'before-box'
            : 'musicbox'
          : 'carmine') + (touch ? '-mobile' : '')
const root = short ? 'work/record/kurome/' + revision + '-take/' : 'work/record/kurome/take/'
const metrics = JSON.parse(
  fs.readFileSync(short ? 'qa/kurome/' + revision + '-metrics.json' : 'qa/kurome/metrics.json', 'utf8'),
)
const times = []
let total = Number(fs.readFileSync(root + 'offset.txt', 'utf8'))
for (const [, s] of fs.readFileSync(root + 'list.txt', 'utf8').matchAll(/duration ([\d.]+)/g)) {
  times.push(total)
  total += Number(s)
}
const layout = kingdom
  ? {}
  : masque
    ? {
        ninth: [
          3.71, 4.51, 4.8, 4.94, 5.04, 5.4, 6.58, 6.76, 6.922, 7.031, 7.25, 8.9, 9.238, 11.506, 12.21,
          12.84, 13.04, 13.137, 14.655, 14.82, 16.81, 16.958, 17.24, 21.49,
        ],
      }
    : needles
      ? {
          tailor: [1.21, 1.62, 2.91, 3.16],
          trace: [1.43, 2.61, 3.71, 4.09],
          ninth: [
            3.71, 4.91, 5.18, 6.18, 6.81, 9.19, 11.31, 12.65, 13.13, 14.79, 16.37, 16.96, 17.36, 21.36,
            21.49, 21.78,
          ],
        }
      : box
        ? {
            phantom: [0.77, 2.17, 2.85],
            ball: [3.82, 5.62, 8.57, 12.04, 16.15, 18.36, 19.27, 19.59, 20.15],
            ninth: [13.19, 18.98, 20.7, 21.3, 21.55, 21.81],
          }
        : short
          ? {
              tailor: [1.25, 1.73, 3.13],
              trace: [1.88, 2.67, 4.12],
              ninth: [18.78, 21.05, 21.36, 21.49, 21.65, 22.02],
            }
          : {
              heir: [1.14, 5.64, 6.48],
              tailor: [1.2, 1.63, 3.07],
              trace: [1.54, 2.54, 3.99],
              phantom: [1.18, 2.01, 2.84],
              ball: [2.62, 7.78, 14, 18.27, 19.57, 19.97],
              ninth: [3.2, 4.96, 13.09, 19.4, 21.36, 21.79],
            }
// Preserve support for the archived captures as well.
if (metrics.kingdom) {
  delete layout.ninth
  layout.kingdom = [1.54, 3.8, 4.84, 6.48, 8.62, 9.94, 11.56, 12.89, 13.99, 14.42, 14.74, 15.45]
}
const frames = []
const pitch = touch ? 270 : 328
for (const [cast, samples] of Object.entries(layout)) {
  for (const dt of samples) {
    const n = times.findIndex((t) => t >= metrics[cast].first + dt)
    const input = await sharp(root + n + '.jpg')
      .resize(576)
      .toBuffer()
    const j = frames.length
    frames.push({ input, top: Math.floor(j / 3) * pitch, left: (j % 3) * 580 })
  }
}
await sharp({
  create: {
    width: 1736,
    height: Math.ceil(frames.length / 3) * pitch - 4,
    channels: 3,
    background: '#17101e',
  },
})
  .composite(frames)
  .jpeg({ quality: 94 })
  .toFile(short ? 'qa/kurome/' + revision + '.jpg' : 'qa/kurome/attacks.jpg')
