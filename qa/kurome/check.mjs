import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
const root = 'work/record/kurome/'
fs.mkdirSync(root, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await b.newPage({ viewport: { width: 1104, height: 648 }, hasTouch: !!process.env.TOUCH })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e)
  console.log(String(e).slice(0, 330))
})
page.on('console', (e) => {
  if (e.type() === 'error') {
    errors.push(e.text())
    console.log(e.text().slice(0, 680))
  }
})
try {
  await page.goto('http://127.0.0.1:5177/?mode=kurome')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 17000,
  })
  await page.evaluate((reduced) => {
    qa.freeze()
    if (reduced) {
      qa.cam.reduce(true)
      qa.pipe.reduce(true)
      qa.pipe.bloom.value = 0
    }
  }, !!process.env.REDUCED)
  const shots = []
  async function shot(id, t) {
    const stats = await page.evaluate(
      ([id, t]) => {
        const { g, frame } = qa,
          f = g.field
        if (id === 'intro') {
          f.enter(g)
          while (f.intro < t) frame(1 / 60, false)
        } else if (id !== 'ready') {
          if (f.state !== 'duel') f.begin(g)
          f.life = 18640
          if (f.cast?.id !== id) {
            f.move(g, 0, 0)
            f.x = g.x = 0
            f.z = g.z = 6
            f.conduct(g, id)
          }
          while (f.cast && f.cast.t < t) {
            f.life = 18640
            frame(1 / 60, false)
          }
        }
        frame(0)
        return { ...qa.pipe.stats }
      },
      [id, t],
    )
    const name = id + t
    const pic = await page.screenshot({ path: root + name + '.jpg', quality: 90 })
    shots.push(await sharp(pic).resize(370).toBuffer())
    console.log(name, stats.fx, stats.calls, stats.tris)
  }
  for (const [id, times] of Object.entries({
    ready: [0],
    intro: [1.1, 2.35, 4.2, 6.86],
    heir: [1.14, 2.39, 3.69, 5.64, 6.48],
    tailor: [1.08, 1.56, 1.76, 2.42, 3.02],
    trace: [1.42, 2.53, 2.68, 3.16, 3.99, 4.13],
    phantom: [0.78, 1.61, 2.26, 2.84],
    ball: [1.55, 3.64, 5.49, 9.8, 16.11, 18.26, 18.75, 19.33, 19.55, 19.96, 20.5],
    kingdom: [
      1.23, 1.56, 2.48, 3.52, 3.8, 4.83, 5.98, 6.49, 7.71, 8.59, 9.98, 11.46, 12.85, 13.96, 14.38, 14.52,
      14.72, 15.32,
    ],
  }))
    for (const t of times) await shot(id, t)
  await sharp({
    create: { width: 1110, height: 218 * Math.ceil(shots.length / 3), channels: 3, background: 'black' },
  })
    .composite(shots.map((input, i) => ({ input, top: 218 * Math.floor(i / 3), left: (i % 3) * 370 })))
    .jpeg()
    .toFile(root + 'sheet.jpg')
  if (errors.length) throw Error('browser errors')
} finally {
  await b.close()
}
