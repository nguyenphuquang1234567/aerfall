// External footage is an optional local review source only. It is never
// imported by Vite, used for textures or sampled for game audio.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const [
  reference,
  take = 'reborn/final',
  previous = existsSync('work/record/zephyr/reborn/previous/take.mp4') ? 'reborn/previous/take.mp4' : '-',
] = process.argv.slice(2)
const base = 'work/record/zephyr/'
const root = base + take
const ff = (args) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', ...args])
const report = JSON.parse(readFileSync(root + '/report.json'))
assert.deepEqual(
  report.events.map((x) => x[1]),
  [0, 33, 62, 103, 163, 225, 352, 442, 762],
)
assert.equal(report.frame, 822)
const out = root + '/review'
mkdirSync(out, { recursive: true })
const game = root + '/combo.mp4'
// Match beats, not clock speed. Frame ranges on the right stay untouched.
// Left-hand times are exclusive at the end of each excerpt.
const windows = [
  [0, 0, 0.21],
  [33, 0.21, 1.245],
  [103, 1.245, 2.34],
  [163, 1.27, 2.495],
  [225, 44.99, 46.46],
  [293, 2.36, 2.77],
  [309, 41.645, 42.29],
  [332, 42.29, 42.86],
  [352, 46.4, 47.513],
  [414, 47.513, 48.13],
  [442, 17.93, 18.6],
  [485, 18.6, 19.96],
  [512, 22.91, 24.28],
  [570, 24.28, 24.79],
  [606, 24.79, 25.38],
  [636, 25.38, 26.41],
  [650, 26.41, 27.18],
  [656, 27.18, 28.02],
  [691, 28.02, 28.77],
  [739, 28.77, 30.13],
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
    '-c:a',
    'copy',
    ...encode,
    '-movflags',
    '+faststart',
    out + '/' + name + '.mp4',
  ])
}
if (reference) {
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
