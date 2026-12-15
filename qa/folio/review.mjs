import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
const dir = 'work/record/nemi' + (process.env.NO_BLOOM ? '/no-bloom' : '')
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      console.log(msg.text().slice(0, 800))
      if (msg.type() === 'error') errors.push(msg.text())
    }
  })
  p.on('pageerror', (e) => {
    console.log(e.stack?.slice(0, 480))
    errors.push(e.message)
  })
  await p.goto('http://127.0.0.1:5177/?mode=nemi&style=cindermaw')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'), {}, { timeout: 14000 })
  await p.evaluate((nobloom) => {
    qa.freeze()
    if (nobloom) qa.pipe.bloom.value = 0
  }, !!process.env.NO_BLOOM)
  const samples = process.argv.slice(2)
  if (!samples.length)
    samples.push(
      'ready',
      'intro:1.92',
      'intro:3.8',
      'intro:5.66',
      'hare:.83',
      'hare:1.13',
      'quill:1.22',
      'fold:1.57',
      'keep:1.53',
      'whale:2.75',
      'whale:3.14',
      'final:4.39',
      'final:6.11',
      'ward:5.98',
      'won:2.41',
    )
  const pics = []
  for (const [i, item] of samples.entries()) {
    const [id, t] = item.split(':')
    const stats = await p.evaluate(
      ([id, t]) => {
        const { frame, state } = window.qa
        state.reset()
        const g = qa.g,
          f = g.field
        frame(0.016, false)
        if (id === 'intro') f.enter(g)
        else if (id !== 'ready') {
          f.begin(g)
          if (id === 'won') f.end(g, true)
          else {
            if (['final', 'whale', 'ward', 'keep'].includes(id)) {
              f.move(g, 0, 0)
              g.z = id === 'keep' ? 4 : 6
              f.resolve(g)
            }
            f.conduct(g, id === 'ward' ? 'final' : id)
          }
        }
        for (let step = 0; step < Math.round((t ?? 0.12) * 60); step++) {
          if (id === 'ward' && step === 123) {
            const spot = f.cast.spots[0]
            g.x = spot.x
            g.z = spot.z
            f.resolve(g)
          }
          frame(1 / 60, false)
        }
        frame(0)
        return { ...qa.pipe.stats, clock: f.cast?.t }
      },
      [id, t],
    )
    console.log(item, stats)
    await p.waitForTimeout(325)
    const jpg = await p.screenshot({
      path: dir + '/' + item.replace(':', '-') + '.jpg',
      type: 'jpeg',
      quality: 94,
    })
    const input = await sharp(jpg).resize(416, 234).toBuffer()
    pics.push({ input, left: (i % 3) * 416, top: Math.floor(i / 3) * 234 })
  }
  await sharp({
    create: { width: 1248, height: Math.ceil(pics.length / 3) * 234, background: '#193657', channels: 3 },
  })
    .composite(pics)
    .jpeg({ quality: 91 })
    .toFile(dir + '/grid.jpg')
  if (errors.length) process.exitCode = 1
} finally {
  await b.close()
}
