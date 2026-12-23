// Keep each cast continuous, including real wall-clock hitstop. Only cut
// between casts. The second track is the actual Web Audio output.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { moves } from '../../src/athy/duel.js'
import assert from 'node:assert/strict'
const root = 'work/record/athy/' + (process.env.VIDEO || 'hard/performance') + '/'
const cuts = []
for (const id of ['waltz', 'swan']) {
  const dir = process.env.TAKES ? root + id + '/' : root
  const { log, cues, metrics } = JSON.parse(fs.readFileSync(dir + 'report.json'))
  const offset = Number(fs.readFileSync(dir + 'offset.txt'))
  const frames = fs.readFileSync(dir + 'list.txt', 'utf8').split(/\n(?=file )/)
  let time = offset
  const pts = frames.map((row) => {
    const t = time
    time += Number(row.split('duration ')[1])
    return t
  })
  const k = log.findIndex((r) => r[1] === id)
  assert.ok(k >= 0 && log[k + 1], id)
  const start = log[k][0],
    end = log[k + 1][0]
  const first = pts.findIndex((t) => t >= start - 0.62),
    last = pts.findIndex((t) => t >= end + (id === 'waltz' ? 0.25 : 0.48))
  const samples = frames.slice(first, last)
  const audio = cues.filter(([a, , , ts]) => a === id && ts >= start - 0.06 && ts <= end)
  const errors = moves[id].strikes.map(([t, , name]) => {
    const err = Math.min(...audio.filter((r) => r[2] === 'at_' + name).map((r) => Math.abs(r[1] - t)))
    assert.ok(err < 0.051, 'missing cue ' + name)
    return +(err * 1000).toFixed(2)
  })
  console.log(
    id,
    't',
    start,
    end,
    'capture',
    samples.length,
    'frames, saved',
    log[k + 1][4],
    'cues',
    audio.length,
    'strike error (ms)',
    errors,
    'peak',
    metrics[id].calls,
    metrics[id].fx,
  )
  fs.writeFileSync(dir + id + '.txt', samples.join('\n'))
  const clip = 'Aerfall-Athanasia-' + (id === 'swan' ? 'Swan' : 'Waltz') + '.mp4'
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + id + '.txt',
    '-ss',
    String(pts[first]),
    '-i',
    dir + 'audio.webm',
    '-vf',
    'fps=60,format=yuv420p',
    '-c:v',
    'libx264',
    '-threads',
    '4',
    '-preset',
    'veryfast',
    '-crf',
    '16',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    '-shortest',
    clip,
  ])
  cuts.push(clip)
}
fs.writeFileSync(
  root + 'highlights.txt',
  cuts.map((p) => "file '" + process.cwd() + '/' + p + "'").join('\n'),
)
execFileSync('ffmpeg', [
  '-y',
  '-loglevel',
  'error',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  root + 'highlights.txt',
  '-c',
  'copy',
  '-movflags',
  '+faststart',
  'Aerfall-Athanasia-Hard.mp4',
])
