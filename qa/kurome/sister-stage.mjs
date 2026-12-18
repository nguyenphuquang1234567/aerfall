import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
mkdirSync('work/record/kurome/sis', { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 450))
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 8000 })
  await page.keyboard.press('Enter')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  await page.evaluate(async () => {
    qa.freeze()
    const { pilot } = await import('/qa/kurome/pilot.mjs')
    const { g } = qa,
      f = g.field
    f.phase = 2
    f.encore = true
    f.move(g, 4, -5)
    f.flightPlan = { id: 'sisters', x: 4, z: -5, start: f.yaw, t: 0 }
    for (let i = 0; i < 60 && !f.cast; i++) qa.frame(1 / 60, false)
    if (f.cast?.t !== 0) throw Error('Missing first landing frame')
    const play = g.tick.bind(g)
    g.tick = (dt) => play(dt, ...pilot(g, false))
  })
  for (const time of [
    0.54, 1.05, 1.47, 2.26, 4.6, 5.69, 5.8, 7.34, 8.9, 9.56, 11.7, 13.67, 13.83, 15.56, 19.31, 21.29,
    24.38, 26.74, 28.66, 30.45, 31.91, 32.25, 32.78, 33.83, 35.15,
  ]) {
    const out = await page.evaluate((t) => {
      const f = qa.g.field
      for (let i = 0; i < 1200 && f.cast.t < t; i++) qa.frame(1 / 60, false)
      qa.frame(0)
      if (!qa.camera.matrixWorld.elements.every(Number.isFinite)) throw Error('Non-finite camera')
      qa.scene.traverseVisible((o) => {
        if (
          o.isSkinnedMesh &&
          o.skeleton.bones.some((b) => !b.matrixWorld.elements.every(Number.isFinite))
        )
          throw Error('Lost rig ' + o.name)
      })
      return [f.cast.t, qa.pipe.stats.tris]
    }, time)
    console.log(time, out)
    await page.screenshot({ path: 'work/record/kurome/sis/t' + time + '.png' })
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await b.close()
}
