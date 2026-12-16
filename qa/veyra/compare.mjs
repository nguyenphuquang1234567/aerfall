import sharp from 'sharp'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { spells } from '../../src/veil/duel.js'
const dir = 'work/record/veyra/'
const shots = [
  ['hex', 1.24],
  ['flockfall', 1.43],
  ['seam', 1.19],
  ['maw', 1.34],
  ['vesperal', 5.52],
  ['witness', 5.31],
]
const run = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args])
const font = '/System/Library/Fonts/Supplemental/Georgia.ttf'
const text = (name, x, y, size, color = 'fff5e2') =>
  'drawtext=fontfile=' +
  font +
  ':text=' +
  name +
  ':fontsize=' +
  size +
  ':fontcolor=0x' +
  color +
  ':x=' +
  x +
  ':y=' +
  y
if (process.argv.includes('still')) {
  const layers = [],
    title = (words, x, y, sz, color = '#fef1dd') =>
      '<text x="' +
      x +
      '" y="' +
      y +
      '" fill="' +
      color +
      '" font-family="Georgia" font-size="' +
      sz +
      '">' +
      words +
      '</text>'
  let svg = '<svg width="1496" height="2930">' + title('Veyra    /    The Mirror Court', 24, 49, 35)
  svg += title('BEFORE', 24, 94, 21, '#f1c493') + title('REVISED', 758, 94, 21, '#f1c493')
  for (let j = 0; j < shots.length; j++) {
    const [id, t] = shots[j]
    const top = 114 + j * 467
    for (const [i, label] of ['before', 'revised'].entries()) {
      const image = await sharp(dir + label + '-' + id + '-' + t + '-0.jpg')
        .resize(718)
        .jpeg({ quality: 95 })
        .toBuffer()
      layers.push({ input: image, left: 24 + 734 * i, top })
    }
    svg +=
      title(spells[id].name, 24, top + 450, 24) +
      title(t.toFixed(2) + ' s', 1375, top + 450, 23, '#d2b8e1')
  }
  layers.push({ input: Buffer.from(svg + '</svg>'), left: 0, top: 0 })
  await sharp({ create: { width: 1496, height: 2930, channels: 3, background: '#160e26' } })
    .composite(layers)
    .jpeg({ quality: 94 })
    .toFile('qa/veyra/Before-After.jpg')
} else {
  const read = (name) => JSON.parse(fs.readFileSync(dir + name + 'metrics.json'))
  const a = read('prior/'),
    b = read(''),
    rows = []
  for (const [id] of shots) {
    const s = spells[id]
    const graph = [
      '[0:v]scale=904:508,setsar=1,setpts=PTS-STARTPTS[a]',
      '[1:v]scale=904:508,setsar=1,setpts=PTS-STARTPTS[b]',
      '[a][b]hstack=shortest=1,pad=1808:596:0:88:color=0x170e26,' +
        text('Before', 32, 28, 28, 'cabacc') +
        ',' +
        text(s.name, '(w-text_w)/2', 23, 37) +
        ',' +
        text('Revised', 'w-text_w-32', 28, 28, 'f7c986') +
        '[v]',
    ].join(';')
    run([
      '-ss',
      String(a[id].first),
      '-i',
      dir + 'prior/duel.mp4',
      '-ss',
      String(b[id].first),
      '-i',
      'Aerfall-Veyra.mp4',
      '-filter_complex',
      graph,
      '-map',
      '[v]',
      '-map',
      '1:a',
      '-t',
      String(s.length),
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '18',
      '-threads',
      '4',
      '-pix_fmt',
      'yuv420p',
      '-r',
      '60',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      dir + id + '-compare.mp4',
    ])
    rows.push("file '" + id + "-compare.mp4'")
  }
  fs.writeFileSync(dir + 'comparisons.txt', rows.join('\n') + '\n')
  run([
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + 'comparisons.txt',
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    'Veyra-VFX.mp4',
  ])
}
