import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const failures = []
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) failures.push(m.text().slice(0, 1300))
  })
  page.on('pageerror', (e) => failures.push(e.message))
  await page.goto('http://127.0.0.1:5177/?mode=training')
  await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'), null, {
    timeout: 15000,
  })
  await page.evaluate(() => {
    let prev = 0
    window.metrics = []
    function cb(t) {
      const { g, pipe } = qa
      if (prev)
        metrics.push([
          g.action?.id || 'idle',
          Math.round(g.action?.t * 1000) || 0,
          t - prev,
          g.total,
          pipe.stats.calls,
          pipe.stats.tris,
          pipe.stats.fx,
        ])
      prev = t
      requestAnimationFrame(cb)
    }
    requestAnimationFrame(cb)
  })
  const snap = async (n) => page.screenshot({ path: 'qa/' + n + '.jpg', quality: 94 })
  const wait = (ms) => page.waitForTimeout(ms)
  const key = (k) => page.keyboard.press(k)
  await wait(700)
  await page.keyboard.down('w')
  await wait(350)
  await snap('run')
  await page.keyboard.up('w')
  await page.mouse.move(788, 438)
  await page.mouse.down()
  await wait(1450)
  await snap('combo')
  await page.mouse.up()
  await wait(950)
  await key('Space')
  await wait(560)
  await key('Escape')
  await wait(250)
  await snap('pause')
  const paused = await page.evaluate(() => qa.g.time)
  await wait(200)
  assert.equal(await page.evaluate(() => qa.g.time), paused)
  await page.click('#reset')
  for (const [k, ms] of [
    ['q', 380],
    ['e', 830],
    ['f', 935],
    ['r', 1410],
  ]) {
    await key(k)
    await wait(ms)
    await snap('live-' + k)
    await page.waitForFunction(() => !qa.g.action)
    await wait(240)
    console.log(
      k,
      await page.evaluate(() => [qa.g.hits, qa.g.hp, qa.g.total, qa.sfx.ctx.state, qa.g.distance]),
    )
  }
  const stats = await page.evaluate(() => metrics)
  for (let s of new Set(stats.map((a) => a[0]))) {
    const a = stats.filter((e) => e[0] === s),
      d = a.map((e) => e[2]).sort((a, b) => a - b)
    console.log(
      s,
      a.length,
      'fps',
      ((d.length * 1000) / d.reduce((a, b) => a + b)).toFixed(1),
      'p95/ms',
      d[Math.floor(d.length * 0.95)].toFixed(1),
      'max',
      Math.max(...d),
      'calls',
      Math.max(...a.map((i) => i[4])),
      'tris',
      Math.max(...a.map((i) => i[5])),
      'fx',
      Math.max(...a.map((i) => i[6])),
    )
  }
  fs.writeFileSync('qa/metrics.json', JSON.stringify(stats))
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(352, 493, { steps: 9 })
  await page.mouse.up({ button: 'right' })
  await wait(290)
  await snap('side')
  await key('m')
  assert(await page.evaluate(() => qa.sfx.muted))
  await key('Escape')
  await page.click('#reset')
  await page.setViewportSize({ width: 390, height: 844 })
  await wait(350)
  await snap('mobile')
  await page.locator('.skill.e').click()
  await wait(770)
  await snap('mobile-e')
  await page.setViewportSize({ width: 844, height: 390 })
  await wait(1200)
  await snap('small')
} finally {
  await b.close()
  console.log('errors', failures)
  assert.equal(failures.length, 0)
}
