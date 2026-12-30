// External footage is an optional local review source only. It is never
// imported by Vite, used for textures or sampled for game audio.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const [reference, take = 'reborn/final', previous = '-'] = process.argv.slice(2)
const base = 'work/record/zephyr/'
const root = base + take
const ff = (args) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', ...args])
const report = JSON.parse(readFileSync(root + '/report.json'))
const counter = report.events[1]?.[0] === 'f'
const pair = report.events[1]?.[0] === 'q'
const r = report.events.find(([id]) => id === 'r')?.[1]
const solo = report.events[1]?.[0] === 'r'
if (solo) {
  assert.deepEqual(
    report.events.map((x) => x[1]),
    [0, 33, 353],
  )
  assert.equal(report.frame, 413)
} else if (pair) {
  assert.deepEqual(
    report.events.map((x) => x[1]),
    [0, 14, 84, 229],
  )
  assert.equal(report.frame, 259)
} else if (counter) {
  assert.deepEqual(
    report.events.map((x) => x[1]),
    [0, 14, 298],
  )
  assert.equal(report.frame, 328)
} else {
  assert.deepEqual(
    report.events.map((x) => x[1]),
    [0, 33, 62, 103, 163, 225, 352, r, r + 320],
  )
  assert.equal(report.frame, r + 380)
}
const out = root + '/review'
mkdirSync(out, { recursive: true })
const game = root + '/combo.mp4'
// Match beats, not clock speed. Frame ranges on the right stay untouched.
// Left-hand times are exclusive at the end of each excerpt.
const windows = pair
  ? [
      [0, 1.04, 2.495],
      [84, 44.99, 46.46],
      [152, 2.36, 2.77],
      [168, 41.645, 42.29],
      [191, 42.29, 43.42],
    ]
  : [
      [0, 0, 0.21],
      [33, 0.21, 1.245],
      [103, 1.245, 2.34],
      [163, 1.27, 2.495],
      [225, 44.99, 46.46],
      [293, 2.36, 2.77],
      [309, 41.645, 42.29],
      [332, 42.29, 42.86],
      [352, 30 + 14 / 60, 30 + (r - 338) / 60],
      [r, 17.93, 18.6],
      [r + 43, 18.6, 19.96],
      [r + 70, 22.91, 24.28],
      [r + 128, 24.28, 24.79],
      [r + 164, 24.79, 25.38],
      [r + 194, 25.38, 26.41],
      [r + 208, 26.41, 27.18],
      [r + 214, 27.18, 28.02],
      [r + 249, 28.02, 28.77],
      [r + 297, 28.77, 30.13],
    ]
const encode = [
  '-c:v',
  'libx264',
  '-crf',
  '16',
  '-preset',
  'veryfast',
  '-pix_fmt',
  'yuv420p',
  '-threads',
  '6',
  '-colorspace',
  'bt709',
  '-color_trc',
  'bt709',
  '-color_primaries',
  'bt709',
]
async function compare(name, left, label, sub) {
  const caption = out + '/' + name + '.png'
  const banner = `<svg width="1920" height="60" xmlns="http://www.w3.org/2000/svg">
    <rect width="1920" height="60" fill="#0a101d"/>
    <rect x="28" y="19" width="4" height="22" fill="#d1ba99"/>
    <rect x="987" y="19" width="4" height="22" fill="#54e1f8"/>
    <g font-family="Arial" font-size="22" fill="white" font-weight="bold">
    <text x="48" y="38">${label}</text><text x="1008" y="38">THIÊN KÍNH</text></g>
    <g font-family="Arial" font-size="18" fill="#b4bfd4" text-anchor="end">
    <text x="932" y="37">${sub}</text><text x="1888" y="37">Bản mới   /   Âm thanh trong game</text></g></svg>`
  await sharp(Buffer.from(banner)).png().toFile(caption)
  ff([
    '-i',
    left,
    '-i',
    game,
    '-i',
    caption,
    '-filter_complex',
    '[0:v]scale=960:540,setsar=1[l];[1:v]scale=960:540,setsar=1[r];[l][r]hstack=shortest=1,pad=1920:600:0:60[main];[main][2:v]overlay=0:0:repeatlast=1,drawbox=958:60:4:540:#0a101d:fill[done]',
    '-map',
    '[done]',
    '-map',
    '1:a:0',
    ...(counter ? ['-t', '5'] : []),
    '-c:a',
    'copy',
    ...encode,
    '-movflags',
    '+faststart',
    out + '/' + name + '.mp4',
  ])
}
if (reference && reference !== '-' && (counter || solo)) {
  // Keep both cuts at 1x. Centre R on the white inversion at impact.
  const clip = out + '/reference.mp4'
  ff([
    '-ss',
    solo ? String(23 + 10 / 60) : '30',
    '-i',
    reference,
    '-t',
    solo ? String(report.frame / 60) : '5',
    '-an',
    '-vf',
    'scale=960:540:flags=lanczos',
    ...encode,
    clip,
  ])
  await compare(
    'reference-vs-game',
    clip,
    'newweapon.mp4',
    solo ? '0:23,17 – 0:30,05   /   1×' : '0:30 – 0:35   /   1×',
  )
} else if (reference && reference !== '-') {
  const files = []
  for (let i = 0; i < windows.length; i++) {
    const [first, a, b] = windows[i],
      count = (windows[i + 1]?.[0] ?? report.frame) - first
    const file = out + '/window-' + i + '.mp4'
    ff([
      '-ss',
      String(a),
      '-t',
      String(b - a),
      '-i',
      reference,
      '-an',
      '-vf',
      `scale=960:540:flags=lanczos,settb=1/60000,setpts=(PTS-STARTPTS)*${count / (60 * (b - a))},fps=60,tpad=stop=60:stop_mode=clone,trim=end_frame=${count},setpts=N/(60*TB)`,
      ...encode,
      file,
    ])
    files.push(file)
  }
  ff([
    ...files.flatMap((f) => ['-i', f]),
    '-filter_complex',
    files.map((_, i) => '[' + i + ':v]').join('') + 'concat=n=' + files.length + ':v=1:a=0[out]',
    '-map',
    '[out]',
    ...encode,
    out + '/reference.mp4',
  ])
  await compare(
    'reference-vs-game',
    out + '/reference.mp4',
    'newweapon.mp4',
    'Trích đoạn ghép theo nhịp đòn',
  )
}
if (previous !== '-') await compare('before-after', base + previous, 'THIÊN KÍNH', 'Bản trước')
