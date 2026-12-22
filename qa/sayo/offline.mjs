import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const dir = 'work/record/sayo/'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const touch of [false, true]) {
    const page = await b.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1366, height: 768 },
      hasTouch: touch,
      isMobile: touch,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 440))
    })
    await page.context().setOffline(true)
    const ready = () => page.waitForSelector('#load', { state: 'detached', timeout: 20000 })
    const tap = (s) => (touch ? page.tap(s) : page.click(s))
    const shot = (k) => page.screenshot({ path: dir + (touch ? 'small' : 'big') + k + '.png' })
    await page.goto(pathToFileURL('Aerfall.html').href + (touch ? '?mode=training' : ''))
    await ready()
    await shot('Entrance')
    await tap('.rift-entry')
    await page.waitForURL(/mode=rift/)
    await ready()
    await tap('#other-rift')
    await page.waitForURL(/mode=sayo/)
    await ready()
    assert.equal(await page.locator('#playbill h1').textContent(), 'Sayo')
    assert.equal(await page.evaluate(() => Object.keys(window.AERFALL_ASSETS).length), 0)
    await shot('Bill')
    const kits = await page
      .locator('#playbill [data-weapon]')
      .evaluateAll((buttons) => buttons.map((b) => b.dataset.weapon))
    assert.equal(new Set(kits).size, 10)
    for (const id of [...kits, 'viridia']) {
      const selector = '[data-weapon=' + id + ']'
      await tap(selector)
      await page.waitForSelector(selector + '[aria-pressed=true]')
    }
    await tap('#enter-rift')
    await page.waitForSelector('[data-play=intro]')
    await tap('#skip-rift')
    await page.waitForSelector('[data-play=duel]')
    await tap('.skill.q')
    await page.waitForFunction(
      () => document.querySelector('.boss-life i').style.transform !== 'scaleX(1)',
      null,
      { timeout: 5000 },
    )
    await shot('Duel')
    await tap('#pause')
    await page.waitForSelector('.menu:visible')
    await shot('Pause')
    await tap('#reset')
    await page.waitForSelector('#enter-rift:visible')
    await tap('#return')
    await page.waitForURL(/mode=expeditions/)
    await ready()
    await page.waitForSelector('#atlasBtn')
    console.log({ touch, kits: [...kits], errors })
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await b.close()
}
