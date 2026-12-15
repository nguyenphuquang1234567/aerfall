import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root = 'work/record/cinder'
fs.mkdirSync(root, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1088, height: 612 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.log(e.message.slice(0, 400))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.log(e.text().slice(-500))
    }
  })
  await page.goto('http://127.0.0.1:5177/?mode=training&style=cindermaw')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  if (process.env.RAW)
    await page.evaluate(() => {
      qa.pipe.bloom.value = 0
    })
  const picks = process.argv.slice(2)
  const thumbs = []
  for (const [id, ts] of Object.entries({
    idle: [0],
    a: [0.174],
    b: [0.207],
    c: [0.352],
    q: [0.243, 0.333, 0.61],
    e: [0.38, 0.63, 1.145],
    f: [0.51, 0.78, 0.95, 1.14, 1.4],
    r: [0.27, 0.49, 0.81, 1.46, 1.67, 1.89, 2.184, 2.43, 2.8, 3.145, 3.38, 3.59, 3.91],
  })) {
    for (const t of ts) {
      const key = id + '-' + t
      if (picks.length && !picks.includes(id) && !picks.includes(key)) continue
      console.log(
        key,
        await page.evaluate(
          ([id, t]) => {
            qa.sample('', 0)
            const { g } = qa
            if (id !== 'q' && id !== 'idle') {
              g.x = 0
              g.z = 1.4
              g.yaw = Math.PI
            }
            if (id === 'f') g.embers = 3
            for (let i = 0; i < 23; i++) qa.frame(1 / 60, false)
            if (id !== 'idle') g.press(id)
            while (g.action && g.action.t < t - 1e-7) qa.frame(Math.min(1 / 60, t - g.action.t), false)
            qa.frame(0)
            return [g.total, qa.pipe.stats.fx, qa.pipe.stats.tris]
          },
          [id, t],
        ),
      )
      await page.waitForTimeout(80)
      const out = await page.screenshot({ path: root + '/' + key + '.jpg', quality: 94 })
      thumbs.push({
        input: await sharp(out).resize(416, 234).toBuffer(),
        top: 234 * Math.floor(thumbs.length / 3),
        left: 416 * (thumbs.length % 3),
      })
    }
  }
  await sharp({
    create: { width: 1248, height: 234 * Math.ceil(thumbs.length / 3), channels: 3, background: 'black' },
  })
    .composite(thumbs)
    .jpeg({ quality: 91 })
    .toFile(root + '/sheet.jpg')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
