// Check the static bundle without dev hooks. Then verify audio and a
// deterministic incoming strike on the dev server at the same viewport.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import fs from 'node:fs'
const out = 'work/record/skymeasure/controls'
fs.mkdirSync(out, { recursive: true })
const server = await preview({ preview: { port: 5397, host: '127.0.0.1', strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = [],
  results = []
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1440, height: 810 },
      isMobile: touch,
      hasTouch: touch,
    })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 320))
    })
    page.on('requestfailed', (r) => errors.push(r.url()))
    await page.goto('http://127.0.0.1:5397/?style=skymeasure')
    await page.waitForSelector('#load', { state: 'detached' })
    assert.equal(await page.evaluate(() => !!window.qa), false)
    const buttons = await page.evaluate(() =>
      ['q', 'e', 'f', 'r'].map((k) => {
        const el = document.querySelector('.skill.' + k),
          r = el.getBoundingClientRect()
        return [k, r.width, r.height, Math.min(r.x, r.y, innerWidth - r.right, innerHeight - r.bottom)]
      }),
    )
    for (const [, w, h, pad] of buttons) assert.ok(w >= 36 && h >= 36 && pad >= 0)
    await page.screenshot({ path: out + (touch ? '/touch.jpg' : '/desktop.jpg'), quality: 92 })
    if (touch) await page.tap('.skill.f')
    else await page.keyboard.press('f')
    await page.waitForSelector('.f .return-cut:not([hidden])')
    if (touch) {
      const guard = await page.locator('.f .return-cut').boundingBox()
      const dash = await page.locator('.mobile .dash').boundingBox()
      assert.ok(guard.x >= 0 && guard.x + guard.width < dash.x, 'Dodge covers the parry window')
    }
    await page.screenshot({
      path: out + (touch ? '/touch-guard.jpg' : '/desktop-guard.jpg'),
      quality: 92,
    })
    await page.waitForSelector('.skill.used', { state: 'detached' })
    if (touch) await page.tap('.skill.r')
    else await page.keyboard.press('r')
    await page.waitForSelector('#hud.cinematic')
    await page.keyboard.press('p')
    await page.waitForSelector('#hud.cinematic.paused')
    if (touch) await page.tap('#reset')
    else await page.click('#reset')
    await page.waitForSelector('#hud.skymeasure:not(.cinematic):not(.paused)')
    results.push({ touch, buttons })
    await page.close()
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(6000)
  await page.goto('http://127.0.0.1:5297/?style=skymeasure&qa')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const key = (k) => page.keyboard.press(k)
  await key('Tab')
  await page.waitForFunction(() => qa.sfx.ctx.state === 'running' && qa.sfx.ambience?.loop)
  await key('m')
  await page.waitForFunction(() => qa.sfx.muted && qa.sfx.mix.gain.value < 0.01)
  await key('m')
  await page.waitForFunction(() => !qa.sfx.muted && qa.sfx.mix.gain.value > 0.71)
  await page.keyboard.down('a')
  await key('Space')
  await page.waitForFunction(() => qa.g.action?.id === 'dash')
  await page.keyboard.up('a')
  await page.waitForFunction(() => !qa.g.action)
  await key('q')
  await page.waitForFunction(() => qa.g.action?.t > 1.1)
  await key('f')
  await page.waitForSelector('.f .return-cut:not([hidden])')
  const caught = await page.evaluate(() => [qa.g.cd.q > 0, qa.g.catchWound(250), qa.g.cd.q])
  assert.deepEqual(caught, [true, true, 0])
  await page.waitForSelector('.f .return-cut.open')
  await page.screenshot({ path: out + '/parry.jpg', quality: 94 })
  await page.waitForFunction(() => !qa.g.action)
  await key('r')
  await page.waitForFunction(() => qa.g.action?.t > 2.16)
  await key('p')
  await page.waitForFunction(() => qa.sfx.ctx.state === 'suspended')
  const at = await page.evaluate(() => qa.g.action.t)
  await page.waitForTimeout(240)
  assert.equal(await page.evaluate(() => qa.g.action.t), at)
  await page.click('#reset')
  await page.waitForFunction(
    () =>
      !qa.g.action &&
      qa.sfx.active.size === 0 &&
      !qa.g.cd.r &&
      !qa.pipe.stats.fx &&
      qa.sfx.ctx.state === 'running',
  )
  await key('v')
  await page.waitForFunction(() => qa.g.kit === 'fulmen' && !qa.hero.spear.root.visible)
  assert.deepEqual(errors, [])
  console.log('Static HUD, sound, dash, simulated parry, pause, reset, swap passed', results)
  fs.writeFileSync(
    out + '/report.json',
    JSON.stringify({ results, errors, caught, pausedAt: at }, null, 2),
  )
} finally {
  await browser.close()
  await server.close()
}
