import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 580))
  })
  await page.goto('http://127.0.0.1:5177/?mode=expeditions')
  await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
  const dir = 'work/record/field/'
  fs.mkdirSync(dir, { recursive: true })
  const run = (f) => page.evaluate(f)
  await run(() => {
    const { g } = qa,
      f = g.field
    qa.sfx.unlock()
    f.travel(g, { x: 48, z: -90 })
    f.event('Sky breach', { x: 55, z: -94 })
    f.awaken()
    window.vael = f.boss
    window.framesLog = []
    let prev = 0
    const cb = (t) => {
      if (prev)
        framesLog.push([
          t - prev,
          qa.pipe.stats.calls,
          qa.pipe.stats.tris,
          f.hazards.length,
          g.action?.id || 'idle',
          f.clock,
          g.time,
          qa.pipe.stats.fx,
        ])
      prev = t
      requestAnimationFrame(cb)
    }
    requestAnimationFrame(cb)
  })
  await page.waitForTimeout(800)
  await page.keyboard.press('Tab')
  await page.keyboard.press('q')
  await page.waitForTimeout(1630)
  await page.keyboard.press('e')
  await page.waitForTimeout(2250)
  await run(() => {
    const { g } = qa
    g.field.injure(g, g.field.boss, g.field.boss.hp - 64000)
  })
  await page.waitForTimeout(700)
  if (!process.argv.includes('--timing')) await page.screenshot({ path: dir + 'brood.jpg' })
  await page.keyboard.press('f')
  await page.waitForTimeout(2390)
  await run(() => {
    const { g } = qa
    g.field.injure(g, g.field.boss, g.field.boss.hp - 30000)
  })
  await page.waitForTimeout(980)
  await page.keyboard.press('r')
  await page.waitForTimeout(3260)
  if (!process.argv.includes('--timing')) await page.screenshot({ path: dir + 'storm.jpg' })
  await page.waitForTimeout(3970)
  const result = await run(() => {
    const f = qa.g.field,
      a = framesLog.map((v) => v[0]).sort((a, b) => a - b)
    return {
      frames: a.length,
      slow: framesLog.filter((v) => v[0] > 33.4).slice(0, 6),
      fps: Math.round((a.length * 10000) / a.reduce((a, b) => a + b, 0)) / 10,
      p95: a[Math.floor(a.length * 0.95)],
      p99: a[Math.floor(a.length * 0.99)],
      max: a.at(-1),
      over33: a.filter((v) => v > 33.4).length,
      peakCalls: Math.max(...framesLog.map((e) => e[1])),
      peakFx: Math.max(...framesLog.map((e) => e[7])),
      peakTris: Math.max(...framesLog.map((e) => e[2])),
      peakTells: Math.max(...framesLog.map((e) => e[3])),
      bossPhase: vael.phase,
      bossHP: vael.hp,
      player: f.life,
      damage: qa.g.total,
    }
  })
  console.log(JSON.stringify(result))
  assert.equal(result.bossPhase, 3)
  assert.ok(result.peakTells >= 5)
} finally {
  await browser.close()
  console.log({ errors })
  assert.equal(errors.length, 0)
}
