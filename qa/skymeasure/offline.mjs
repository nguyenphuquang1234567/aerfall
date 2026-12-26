// Play the distributable shortcuts without a Vite server or a window.qa hook.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import { spearMoves } from '../../src/skymeasure/moves.js'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const out = 'work/record/skymeasure/offline'
mkdirSync(out, { recursive: true })
try {
  for (const suffix of ['', '-NoFX']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.context().setOffline(true)
    await page.goto(pathToFileURL('Aerfall-Thien-Xich' + suffix + '.html').href)
    await page.waitForSelector('#load', { state: 'detached', timeout: 16000 })
    await page.waitForSelector('#hud.skymeasure')
    assert.equal(new URL(page.url()).searchParams.has('noFX'), Boolean(suffix))
    assert.equal(await page.locator('#swap b').textContent(), 'Thiên Xích')
    let damage = 0,
      hits = 0
    for (const key of ['q', 'e', 'f', 'r']) {
      const m = spearMoves[key]
      assert.equal(await page.locator('.skill.' + key).getAttribute('aria-label'), m.name)
      await page.keyboard.press(key)
      await page.waitForSelector('.skill.' + key + '.used', { state: 'attached', timeout: 2400 })
      if (key === 'f') await page.waitForSelector('.f .return-cut:not([hidden])', { timeout: 1400 })
      if (key === 'r') {
        await page.waitForSelector('#hud.cinematic', { state: 'attached' })
        await page.waitForTimeout(2350)
        await page.screenshot({ path: out + '/lookout' + suffix + '.jpg', quality: 93 })
      }
      await page.waitForSelector('.skill.used', { state: 'detached', timeout: 7000 })
      // Training grants 1.5% for each preceding hit. The long perch
      // outlasts the 3 s combo clock before the final plunge.
      for (const [i, at] of m.hit.entries()) {
        if (i && at - m.hit[i - 1] > 3) hits = 0
        damage += Math.round(m.power * (m.mult?.[i] ?? 1) * (1 + 0.015 * hits))
        hits++
      }
    }
    await page.keyboard.press('Escape')
    await page.waitForSelector('.menu:visible')
    const overall = async () =>
      Number((await page.locator('.stats strong').textContent()).replace(/\D/g, ''))
    assert.equal(await overall(), damage)
    await page.click('#reset')
    await page.waitForSelector('.skill.cool', { state: 'detached' })
    await page.keyboard.press('Escape')
    await page.waitForSelector('.menu:visible')
    assert.equal(await overall(), 0)
    assert.deepEqual(errors, [])
    console.log('Offline', suffix || 'FX', damage, 'DMG, clean reset', errors)
    await page.close()
  }
} finally {
  await browser.close()
}
