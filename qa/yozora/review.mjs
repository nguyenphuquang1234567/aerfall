import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root = 'work/record/yozora'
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
  await page.goto('http://127.0.0.1:5177/?mode=training&style=yozora')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  if (process.env.RAW)
    await page.evaluate(() => {
      qa.pipe.bloom.value = 0
    })
  const picks = process.argv.slice(2)
  const thumbs = []
  for (const [id, ts] of Object.entries({
    idle: [0],
    a: [0.22],
    b: [0.26],
    c: [0.43],
    q: [0.15, 0.36, 0.52, 0.69, 0.87],
    e: [0.31, 0.59, 0.82, 1.08, 1.223, 1.24, 1.28, 1.33, 1.4, 1.55, 1.71],
    f: [0.23, 0.36, 0.47, 0.55, 0.69, 0.81, 0.91, 0.99, 1.15, 1.26, 1.41, 1.6],
    r: [
      0.47, 0.86, 1.265, 1.62, 1.93, 2.04, 2.17, 2.23, 2.29, 2.37, 2.42, 2.53, 2.6, 2.71, 2.8, 2.83, 2.86,
      2.95, 3.03, 3.15, 3.24, 3.31, 3.37, 3.42, 3.46, 3.63, 3.86, 4.27,
    ],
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
            if (id !== 'idle') {
              g.x = 0
              g.z = id === 'e' || id === 'r' ? 1.74 : 5.06
              g.yaw = Math.PI
            }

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
