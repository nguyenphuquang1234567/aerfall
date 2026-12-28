// Render the same route as record.mjs --orrery, including all original
// camera cuts. Mux its real-time Web Audio take against the first cast frame.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { dodge } from './dodge.js'
const dir = 'work/record/veyra/orbit/take/'
const { orrery } = JSON.parse(readFileSync(dir + 'metrics.json', 'utf8'))
const lead = 0.55
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const out = spawn(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'image2pipe',
    '-framerate',
    '60',
    '-i',
    '-',
    '-ss',
    String(orrery.first - lead),
    '-i',
    dir + 'audio.webm',
    '-c:v',
    'libx264',
    '-threads',
    '5',
    '-crf',
    '15',
    '-pix_fmt',
    'yuv420p',
    '-preset',
    'veryfast',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-shortest',
    '-movflags',
    '+faststart',
    'Aerfall-Veyra-Midnight-Orrery-Clean.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const done = once(out, 'exit')
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  p.on('pageerror', (e) => console.error(e))
  await p.goto(
    (process.env.VEYRA_URL || 'http://127.0.0.1:5177/?mode=veyra') + '&style=nightbloom&difficulty=hard',
  )
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate('window.dodge=' + dodge.toString())
  const seconds = await p.evaluate(async (lead) => {
    qa.freeze()
    const { g, input, frame, sfx } = qa,
      f = g.field
    await sfx.ready
    f.begin(g)
    f.oz = 0
    g.x = 0
    g.z = 8
    f.resolve(g)
    f.phase = 2
    g.hp = g.gateHP
    f.idle = 0.76
    input.read = () => {
      if (f.cast?.id !== 'orrery') return [0, 0]
      const [x, z] = window.dodge(f),
        len = Math.hypot(x, z)
      return len > 0.19 ? [x / len, z / len] : [0, 0]
    }
    const preRoll = Math.round((f.idle - lead) * 60)
    for (let i = 1; i <= preRoll; i++) frame(1 / 60, false)
    window.nextFrame = () => {
      frame(1 / 60, true)
      if (f.life !== 18640) throw Error('Unexpected damage')
      if (f.cast && f.cast.id !== 'orrery') throw Error(f.cast.id)
      return document.getElementById('game').toDataURL('image/jpeg', 0.978).split(',')[1]
    }
    return lead + 18.12 + 0.59
  }, lead)
  for (let k = 0; k < Math.round(60 * seconds); k++) {
    const jpg = await p.evaluate(() => nextFrame())
    if (!out.stdin.write(Buffer.from(jpg, 'base64'))) await once(out.stdin, 'drain')
    if (k % 120 === 0) console.log(k)
  }
  console.log(await p.evaluate(() => [qa.g.field.state, qa.g.field.life]))
} finally {
  out.stdin.end()
  await b.close()
}
if ((await done)[0]) throw Error('Encoding failed')
