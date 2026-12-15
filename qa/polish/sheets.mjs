// Same lens, simulation tick and viewport. Each rig uses its own head pivot.
// Full-resolution source frames come from compare.mjs.
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
const folder = 'work/record/polish/'
const font = await readFile(
  'node_modules/@fontsource/nunito-sans/files/nunito-sans-latin-800-normal.woff',
)
function label(text, width, height, size, colour) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
 <style>@font-face{font-family:Nunito;src:url('data:font/woff;base64,${font.toString('base64')}')}</style>
 <text x="${width / 2}" y="${(height + size * 0.71) / 2}" font-family="Nunito,Arial,sans-serif" font-weight="bold" font-size="${size}" text-anchor="middle" fill="${colour}">${text}</text></svg>`)
}
async function sheet(name, rows, crop, sets = ['before', 'after'], labels) {
  const w = 696,
    h = Math.round((w * crop.height) / crop.width),
    gap = 5,
    header = 67
  const width = w * 2 + gap,
    height = header + rows.length * h + (rows.length - 1) * gap
  const tiles = []
  for (let i = 0; i < 2; i++) {
    const left = i * (w + gap)
    const heading = labels
      ? labels[i]
      : sets[i] === 'before'
        ? 'BEFORE'
        : sets[i] === 'dim'
          ? 'BLOOM OFF'
          : sets[0] === 'before'
            ? 'AFTER'
            : 'BLOOM ON'
    tiles.push({ left, top: 0, input: label(heading, w, header, 23, i ? '#ffe0ac' : '#ccc6d7') })
    for (const [row, key] of rows.entries()) {
      const input = await sharp(folder + sets[i] + '/' + key + '.png')
        .extract(crop)
        .resize(w, h)
        .png()
        .toBuffer()
      tiles.push({ input, left, top: header + (h + gap) * row })
    }
  }
  await sharp({ create: { width, height, channels: 3, background: '#151328' } })
    .composite(tiles)
    .jpeg({ quality: 96, chromaSubsampling: '4:4:4' })
    .toFile('qa/polish/' + name + '.jpg')
}
const portrait = { left: 179, top: 70, width: 842, height: 660 },
  full = { left: 0, top: 0, width: 1200, height: 750 }
const faces = ['sayo-front', 'sayo-side', 'clockrose-front', 'clockrose-quarter']
if (process.argv[2] === 't3') {
  await sheet(
    '../t3/faces',
    faces,
    portrait,
    ['../t3/baseline', process.argv[3] || 't3'],
    ['T2.5   /   2K', 'T3 PREVIEW   /   4K'],
  )
  process.exit(0)
}
await sheet('faces', faces, portrait)
await sheet(
  'vfx',
  [
    'sayo-murder_1.4',
    'sayo-silence_2.65',
    'sayo-dive_2.17',
    'clockrose-dial_6.48',
    'clockrose-cocoon_4.87',
  ],
  full,
)
await sheet(
  'bloom',
  ['sayo-intro_5.66', 'sayo-rake_0.98', 'sayo-murder_2.68', 'sayo-silence_6.95', 'clockrose-cocoon_6.81'],
  full,
  ['after', 'dim'],
)
