import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const touch = !!process.env.TOUCH
const width = Number(process.env.W) || (touch ? 844 : 1152),
  height = Number(process.env.H) || (touch ? 390 : 648)
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const out = 'work/record/vela/' + (process.argv[2] || 'frames')
fs.mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: process.env.QUIET ? 'reduce' : 'no-preference',
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) {
      console.log(m.text().slice(0, 650))
      errors.push(m.text().slice(0, 650))
    }
  })
  page.on('pageerror', (e) => {
    console.log(e.message, e.stack?.slice(0, 450))
    errors.push(e.message)
  })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=vela')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 18000,
  })
  await page.evaluate((off) => {
    qa.freeze()
    if (off) qa.pipe.bloom.value = 0
  }, !!process.env.NOBLOOM)
  const frames = JSON.parse(
    process.env.FRAMES ||
      '{"idle":[0],"q":[0.184,0.299,0.38,0.469,0.625],"e":[0.156,0.42,0.54,0.75],"f":[0.116,0.23,0.354,0.47,0.59,0.751],"r":[0.44,0.9,1.36,1.96,2.25,2.75,3.04,3.13,3.35,3.67,3.91,4.2,4.64]}',
  )
  const report = {}
  for (const [id, ts] of Object.entries(frames)) {
    await page.evaluate((id) => {
      qa.state.reset()
      for (let i = 0; i < 24; i++) qa.frame(1 / 60, false)
      if (id !== 'idle') qa.g.press(id)
    }, id)
    for (const t of ts) {
      const label = id + '-' + String(Math.round(t * 1000)).padStart(4, '0')
      report[label] = await page.evaluate(
        ([t, orbit]) => {
          const { g, hero, frame, cam } = qa
          for (let i = 0; i < 650 && g.action && g.action.t < t - 1e-5; i++)
            frame(Math.min(1 / 90, t - g.action.t), false)
          if (orbit) cam.orbit((cam.yaw - Math.atan2(g.x, g.z) - orbit) * 200, 0)
          frame(0)
          const pos = (o) => o.toArray().map((v) => +v.toFixed(3))
          return {
            hits: g.hits,
            left: pos(hero.bow.grip),
            right: pos(hero.bow.pinch),
            stats: qa.pipe.stats,
          }
        },
        [t, Number(process.env.ORBIT)],
      )
      await page.screenshot({ path: out + '/' + label + '.jpg', quality: 93 })
      assert.deepEqual(errors, [])
    }
  }
  fs.writeFileSync(out + '/report.json', JSON.stringify(report, null, 2))
  console.log(Object.keys(report).length, report[Object.keys(report)[0]], 'errors', errors)
} finally {
  await browser.close()
}
