// Keep the two continuous fights intact. Only cut between camera beats here.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const edits = [
  ['sayo', 'intro', 3.56, 3.68],
  ['sayo', 'sever', 0.67, 2.03],
  ['sayo', 'rake', 0.59, 1.72],
  ['sayo', 'wire', 1.15, 2.26],
  ['sayo', 'dive', 0.77, 2.33],
  ['sayo', 'murder', 0.26, 3.32],
  ['sayo', 'murder', 6.53, 2.66],
  ['sayo', 'silence', 0.32, 7.84],
  ['clockrose', 'intro', 3.52, 3.23],
  ['clockrose', 'dial', 0.53, 6.78],
  ['clockrose', 'cocoon', 0.05, 6.37],
]
const args = ['-v', 'error', '-y', '-filter_complex_threads', '2']
const filters = []
const cuts = []
for (const [i, [mode, beat, lead, seconds]] of edits.entries()) {
  const dir = 'work/record/' + mode
  const timing = JSON.parse(readFileSync(dir + '/metrics.json', 'utf8'))[beat].first
  const offset = Number(readFileSync(dir + '/video/offset.txt', 'utf8'))
  const start = timing - offset + lead
  const endFade = seconds - 0.044
  args.push(
    '-ss',
    start.toFixed(4),
    '-t',
    String(seconds),
    '-threads',
    '2',
    '-i',
    mode === 'sayo' ? 'Aerfall-Sayo.mp4' : 'Aerfall-Mirelle.mp4',
  )
  filters.push(
    `[${i}:v]setpts=PTS-STARTPTS[v${i}]`,
    `[${i}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${endFade.toFixed(4)}:d=0.04[a${i}]`,
  )
  cuts.push(`[v${i}][a${i}]`)
}
filters.push(cuts.join('') + 'concat=n=' + edits.length + ':v=1:a=1[v][a]')
execFileSync('ffmpeg', [
  ...args,
  '-filter_complex',
  filters.join(';'),
  '-map',
  '[v]',
  '-map',
  '[a]',
  '-r',
  '60',
  '-c:v',
  'libx264',
  '-threads',
  '4',
  '-preset',
  'veryfast',
  '-crf',
  '18',
  '-maxrate',
  '11M',
  '-bufsize',
  '16M',
  '-pix_fmt',
  'yuv420p',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-movflags',
  '+faststart',
  'qa/polish/Showcase.mp4',
])
