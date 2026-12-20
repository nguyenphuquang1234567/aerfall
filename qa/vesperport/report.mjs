import { readFileSync, copyFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const dir = 'work/record/port/'
const out = 'qa/vesperport/'
const load = (name) => JSON.parse(readFileSync(dir + name + '.json', 'utf8'))
const runs = {
  live: 'Chrome · 1280 × 720',
  touch: 'Touch emulation · 844 × 390',
  raw: 'Bloom off · 1280 × 720',
  movie: 'Offline recording · 1280 × 720',
}
const evidence = {
  avatars: load('citizens/check'),
  aim: load('citizens/aim'),
  visitor: load('citizens/witness'),
  crowd: load('citizens/reel'),
  hunt: load('hunt'),
  dawn: load('dawn'),
  endurance: load('endurance'),
  configurations: runs,
}
const rows = []
for (const [name, title] of Object.entries(runs)) {
  const result = (evidence[name] = load(name + '/results'))
  const stages = Object.values(result.metrics)
  const max = (key) => Math.max(...stages.map((m) => m[key]))
  const min = (key) => Math.min(...stages.map((m) => m[key]))
  const fps = min('fps').toFixed(1) + '–' + max('fps').toFixed(1)
  rows.push(
    '| ' +
      [
        title,
        fps,
        max('p95').toFixed(1),
        result.metrics.idle.calls + ' → ' + max('calls'),
        max('fx'),
        result.broken,
        result.chain,
        result.fallen,
        result.fractures,
        result.rebuilt,
        result.residents.deaths,
        result.residents.revived,
        result.residents.lines.length,
      ].join(' | ') +
      ' |',
  )
}
writeFileSync(out + 'results.json', JSON.stringify(evidence, null, 2) + '\n')
for (const [from, to] of Object.entries({
  'citizens/cast': 'Cast',
  'citizens/reaction': 'Reaction',
  'citizens/escape': 'Escape',
  'citizens/reticle': 'Aim',
  'citizens/blood': 'Impact',
  'citizens/hit': 'AfterCut',
  'citizens/witness': 'Neighbour',
  festival: 'Market',
  portraits: 'Portraits',
  cry0: 'Warning',
  cry1: 'Alarm',
  cry2: 'Panic',
  hunter: 'Hunter',
  records: 'Records',
  'live/shear-hit': 'Silk',
  'live/held': 'Still',
  'live/rush': 'Rain',
  'live/gather-wind': 'Theft',
  'live/moon-hit': 'Witness',
  'raw/moon-hit': 'NoBloom',
  'touch/vault-hit': 'Touch',
  'live/rubble': 'Rubble',
  carriage: 'Ride',
  dawn: 'Dawn',
})) {
  copyFileSync(dir + from + '.jpg', out + to + '.jpg')
}
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  '-ss',
  '0.39',
  '-i',
  'Vesperport.mp4',
  '-vf',
  'fps=0.55,scale=384:216,tile=4x6',
  '-frames:v',
  '1',
  '-q:v',
  '2',
  out + 'Motion.jpg',
])
const notes = readFileSync(out + 'notes.md', 'utf8')
  .split('\n## Recorded runs')[0]
  .trimEnd()
writeFileSync(
  out + 'notes.md',
  notes +
    `

## Recorded runs

[Continuous sequence](Motion.jpg) · [Pulling the facade free](Theft.jpg) · [Witness](Witness.jpg) · [Bloom off](NoBloom.jpg) · [Touch](Touch.jpg) · [Rubble](Rubble.jpg) · [Roof ride](Ride.jpg) · [Dawn](Dawn.jpg)

| Mode | FPS | p95 ms | Draw calls | FX draws | Loose | Chain | Support | Splits | Repairs | Deaths | Revivals | Dialogue requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
` +
    rows.join('\n') +
    `

All four runs used the Apple M4 Pro via ANGLE Metal. FPS shows the range of means across stages. The p95 column shows the worst stage's 95th percentile interval between animation callbacks. Draw calls go from idle to the largest total observed in a frame. FX draws include the separate transparent scene only. The [per-stage data](results.json) includes draw calls, submitted triangles, audio triggers, decode failures and browser errors.

Loose counts cumulative detachments, including pieces that were repaired and fell again. Chain and support count detachments caused by collisions and lost support respectively. Splits count bays broken into four smaller bodies. Deaths can include a second fall after revival. Dialogue requests precede distance and overlap checks. The counts object in the data records actual audio starts. Different inputs and timing produce different outcomes. The bloom comparison uses two independent runs. On a separate offline flight, the test aimed at the five bell housings with the mouse, stole and threw each one with key 2, and waited for the HUD to show “Dawn restored”.
`,
)
