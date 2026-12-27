// The source is the in-engine screencast and the game's live limiter output.
// Select uninterrupted casts by their wall-clock entries, including hit stops.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
const dir = (process.env.ICE_TAKE || 'work/record/ice') + '/'
const offset = Number(fs.readFileSync(dir + 'offset.txt', 'utf8'))
const r = JSON.parse(fs.readFileSync(dir + 'report.json', 'utf8'))
const keys = ['needles', 'maw', 'bloom', 'calve', 'ballet', 'wyrm']
const takes = keys.map((name) => {
  const i = r.log.findIndex((row) => row[1] === name)
  if (i === -1 || !r.log[i + 1]) throw Error('Missing ' + name)
  const start = r.log[i][0] - offset
  const interval = r.log[i + 1][0] - r.log[i][0]
  // The first special can freeze the last 0.1s of the queen's recovery.
  const length = name === 'calve' && interval > 4 ? 3.33 : interval
  return { name, start, length }
})
const metrics = Object.fromEntries(
  Object.entries(r.metrics).map(([name, m]) => {
    const dt = m.dt.filter((t) => t > 0)
    return [
      name,
      {
        fps: +((1000 * dt.length) / dt.reduce((x, y) => x + y, 0)).toFixed(2),
        p95: dt.sort((x, y) => x - y)[Math.floor(0.95 * dt.length)],
        calls: m.calls,
        fx: m.fx,
        tris: m.tris,
      },
    ]
  }),
)
const { gpu, gl, life, damage, state, errors, cues, log } = r
fs.writeFileSync(
  'qa/ice/match.json',
  JSON.stringify({ gpu, gl, life, damage, state, errors, metrics, takes, cues, log }, null, 2),
)
const frames = fs
  .readFileSync(dir + 'list.txt', 'utf8')
  .split('\n')
  .filter((l) => l.startsWith('duration'))
  .map((l) => Number(l.split(' ')[1]))
const times = []
let wall = 0
for (const dt of frames) {
  times.push(wall)
  wall += dt
}
for (const { name, start, length } of takes) {
  const shots = []
  const n =
    name === 'wyrm' ? 50 : name === 'ballet' ? 45 : name === 'bloom' ? 25 : name === 'maw' ? 20 : 15
  for (let j = 0; j < n; j++) {
    const frame = times.findIndex((t) => t >= start + ((j + 0.25) * length) / n)
    shots.push({
      input: await sharp(dir + frame + '.jpg')
        .resize(308, 174)
        .jpeg()
        .toBuffer(),
      left: (j % 5) * 308,
      top: Math.floor(j / 5) * 174,
    })
  }
  await sharp({ create: { width: 1540, height: (n / 5) * 174, channels: 3, background: '#010827' } })
    .composite(shots)
    .jpeg({ quality: 90 })
    .toFile('qa/ice/' + name + '-motion.jpg')
}
console.log({ gpu, life, state, metrics, takes })
if (process.env.ONLY_SHEETS) process.exit()
const src = process.env.ICE_FILM || 'Aerfall-Ice-Queen.mp4'
const parts = []
for (const { name, start, length } of takes) {
  const clip = dir + name + '.mp4'
  // The first player special can start immediately as the crossing ends.
  const duration = name === 'calve' ? Math.min(length, 3.47) + 0.14 : length + 0.34
  const opts = [
    '-ss',
    String(start - 0.14),
    '-i',
    src,
    '-t',
    String(duration),
    '-af',
    'afade=t=in:d=0.035,afade=t=out:st=' + (duration - 0.09) + ':d=0.075',
  ]
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    ...opts,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-threads',
    '5',
    '-crf',
    '17',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    clip,
  ])
  parts.push("file '" + name + ".mp4'")
}
function assemble(list, destination, sources) {
  fs.writeFileSync(dir + list, sources.join('\n'))
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + list,
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    'Aerfall-Ice-Queen-' + destination + '.mp4',
  ])
}
assemble('tempest.txt', 'Tempest', [parts[2], parts[1], parts[5]])
assemble('clap.txt', 'Glacial-Clap', [parts[1]])
assemble('rain.txt', 'Bullet-Rain', [parts[2]])
assemble('dragon.txt', 'Dragon', [parts[keys.indexOf('wyrm')]])
assemble('takes.txt', 'Six', parts)
assemble('duo.txt', 'Ultimates', parts.slice(-2))
assemble('ice.txt', 'Divide-and-Dragon', [parts[keys.indexOf('calve')], parts[keys.indexOf('wyrm')]])
assemble(
  'reprise.txt',
  'Reprise',
  ['calve', 'ballet', 'wyrm', 'maw'].map((name) => parts[keys.indexOf(name)]),
)
assemble('cathedral.txt', 'Cathedral', [parts[keys.indexOf('ballet')]])
