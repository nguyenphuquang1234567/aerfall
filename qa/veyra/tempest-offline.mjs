// Use only the shipping interface. No game state hooks, intervention or time jumps.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'work/record/tempest-v5/production/'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 700))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 110)))
    const click = (selector) => (touch ? page.tap(selector) : page.click(selector))
    await page.context().setOffline(true)
    await page.goto(pathToFileURL('Aerfall-Veyra-Vesper-Tempest.html').href)
    await page.waitForURL(/mode=veyra&opening=tempest/)
    await page.waitForSelector('#load', { state: 'detached' })
    assert.equal(await page.evaluate(() => typeof window.qa), 'undefined')
    if (touch) await click('#hard')
    assert.match(await page.textContent('#risk'), /Vesper Tempest/)
    const prefix = out + (touch ? 'touch' : 'desktop')
    await page.screenshot({ path: prefix + '-ready.jpg' })
    await click('#enter-rift')
    await page.waitForFunction(
      () => document.querySelector('#instruction b').textContent === 'Vesper Tempest',
    )
    const hp = touch ? [16924, 14896, 12114, 9137, 4652] : [17320, 15760, 13620, 11330, 7880]
    for (const val of hp) {
      await page.waitForFunction(
        (val) => parseInt(document.querySelector('.points').textContent.replaceAll(',', '')) === val,
        val,
        { timeout: 9000 },
      )
      await page.screenshot({ path: prefix + '-' + val + '.jpg', quality: 95 })
      console.log(touch ? 'Touch Hard' : 'Normal', val)
    }
    await page.waitForSelector('#instruction.active', { state: 'detached', timeout: 8000 })
    assert.equal(parseInt((await page.textContent('.points')).replaceAll(',', '')), hp.at(-1))
    await page.waitForTimeout(1230)
    await click('#pause')
    await page.waitForSelector('.menu:visible')
    await click('#reset')
    await page.waitForSelector('#enter-rift:visible')
    assert.match(await page.textContent('#risk'), /Vesper Tempest/)
    assert.deepEqual(errors, [])
    console.log({ touch, errors })
    await page.close()
  }
} finally {
  await browser.close()
}
