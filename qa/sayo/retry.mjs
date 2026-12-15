import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 500))
  })
  await page.goto('http://127.0.0.1:5177/?mode=sayo')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('Enter')
  await page.waitForSelector('#skip-rift')
  await page.keyboard.press('Space')
  await page.waitForSelector('[data-play=duel]')
  await page.keyboard.press('Tab')
  await page.keyboard.press('p')
  await page.check('#motion')
  await page.click('#resume')
  await page.waitForFunction(() => qa.sfx.ctx.state === 'running' && !qa.state.paused, null, {
    timeout: 2500,
  })
  const summary = await page.evaluate(() => {
    const { g, frame, pipe, sfx, cam } = qa
    qa.freeze()
    const f = g.field
    const r = {
      audio: sfx.ctx.state,
      clips: Object.keys(sfx.buffers).length,
      roof: Object.keys(sfx.buffers).filter((k) => k.startsWith('s_')).length,
      reduced: cam.reduced,
      locked: !!f.locked,
    }
    pipe.bloom.value = 0
    for (const k of ['sever', 'dive', 'wire', 'rake', 'murder', 'silence']) {
      f.life = 18640
      f.conduct(g, k)
      const t = f.cast.beats[0]
      for (let j = 0; j <= Math.ceil(t * 60); j++) frame(1 / 60, false)
      frame(0)
      r[k] = { ...pipe.stats }
    }
    f.wound(g, 18640, false)
    for (let i = 0; i < 146; i++) frame(1 / 60, false)
    frame(0)
    return r
  })
  assert.equal(summary.audio, 'running')
  assert.equal(summary.roof, 21)
  assert.equal(summary.reduced, true)
  assert.equal(summary.locked, true)
  await page.waitForSelector('[data-play=lost] #retry')
  await page.click('#retry')
  await page.evaluate(() => qa.frame(0.01))
  await page.waitForSelector('[data-play=duel]')
  const win = await page.evaluate(() => {
    const { g, frame } = qa
    const f = g.field
    const clean = f.life === 18640 && g.hp === 110000 && f.phase === 1 && f.down === 0
    f.phase = 3
    g.damage(110000)
    for (let j = 0; j < 148; j++) frame(1 / 60, false)
    frame(0)
    return clean
  })
  assert.ok(win)
  await page.waitForSelector('[data-play=won] #retry')
  await page.keyboard.press('Enter')
  await page.evaluate(() => qa.frame(0.01))
  await page.waitForSelector('[data-play=duel]')
  console.log({ summary, errors })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
