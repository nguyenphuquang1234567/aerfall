import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) {
      errors.push(m.text())
      console.log(m.text().slice(0, 690))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await page.goto('http://127.0.0.1:5177/?style=viridia')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 11000,
  })
  const times = {
    idle: [0],
    a: [0.233, 0.366],
    b: [0.268],
    c: [0.448, 0.65],
    q: [0.328, 0.449, 0.509, 0.616, 0.721],
    e: [0.395, 0.706, 0.996, 1.314, 1.562, 1.816, 2.7],
    f: [0.39, 0.547, 0.806, 1.052, 1.325, 1.559, 1.731],
    r: [
      0.215, 0.519, 0.811, 1.032, 1.18, 1.491, 1.77, 2.11, 2.34, 2.611, 2.858, 3.027, 3.153, 3.314, 3.469,
      3.558, 3.723, 3.944, 4.198, 4.48, 4.812, 5.17,
    ],
  }
  const picks = process.argv.slice(2)
  const tiles = []
  for (const [id, track] of Object.entries(times))
    for (const t of track) {
      const key = id + '-' + t
      if (picks.length && !picks.includes(id) && !picks.includes(key)) continue
      const stats = await page.evaluate(
        ([id, t, full]) => {
          qa.sample('', 0)
          const g = qa.g
          for (let i = 0; i < 20; i++) qa.frame(1 / 60, false)
          if (id === 'r' && full) {
            g.press('q')
            while (g.action) qa.frame(1 / 60, false)
            g.press('e')
            while (g.action) qa.frame(1 / 60, false)
            g.press('f')
            while (g.action) qa.frame(1 / 60, false)
          }
          if (id !== 'idle') g.press(id)
          const start = g.time
          while (g.time < start + t) qa.frame(Math.min(1 / 60, start + t - g.time), false)
          qa.frame(0)
          return [g.total, g.venom.stacks, qa.pipe.stats.fx, qa.pipe.stats.tris]
        },
        [id, t, Boolean(process.env.STACKS)],
      )
      console.log(key, ...stats)
      await page.waitForTimeout(id === 'r' ? 234 : 133)
      const data = await page.screenshot({ path: 'qa/vi-' + key + '.jpg', quality: 94 })
      tiles.push({
        input: await sharp(data).resize(400, 225).toBuffer(),
        left: (tiles.length % 3) * 400,
        top: Math.floor(tiles.length / 3) * 225,
      })
    }
  await sharp({
    create: {
      width: 1200,
      height: Math.ceil(tiles.length / 3) * 225,
      channels: 3,
      background: '#140e18',
    },
  })
    .composite(tiles)
    .jpeg({ quality: 93 })
    .toFile('qa/viridia-overview.jpg')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
