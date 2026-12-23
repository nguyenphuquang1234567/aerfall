// With npm run offline built, use just the shortcuts and the real HUD.
// Check the exported sound data before opening Chrome with network disabled.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { centipede, coffins, clips } from '../../src/kurome/funeral.js'
import * as moth from '../../src/kurome/moth.js'
const dir = 'work/record/funeral/offline'
mkdirSync(dir, { recursive: true })
const wav = clips
  .concat(moth.clips)
  .map((k) => 'kn_' + k)
  .concat('at_spray')
const missing = new Set(wav)
const chunks = [...readFileSync('Aerfall.html', 'utf8').matchAll(/src="(\.\/Aerfall\.assets-\d+\.js)"/g)]
for (const [, file] of chunks.reverse()) {
  const pack = readFileSync(file, 'utf8')
  for (const key of missing) {
    const url = './sfx/' + key + '.wav'
    const data = readFileSync('public/' + url, 'base64')
    if (pack.includes(JSON.stringify(url) + ':{"type":"audio/wav","base64":"' + data + '"}'))
      missing.delete(key)
  }
  if (!missing.size) break
}
assert.deepEqual([...missing], [])
console.log(wav.length, 'embedded clips match the source files')
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const [name, slug, move, touch] of [
    ['Deaths-Head-Silk', 'deaths-head-silk', moth, false],
    ['Three-Before-Me', 'deaths-head-silk', moth, true],
    ['Ivory-Centipede', 'ivory-centipede', centipede, false],
    ['Room-for-One', 'room-for-one', coffins, true],
  ]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1366, height: 768 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 300))
    })
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 160)))
    await page.context().setOffline(true)
    await page.goto(pathToFileURL('Aerfall-Kurome-' + name + '.html').href)
    await page.waitForURL(
      (url) => url.searchParams.get('mode') === 'kurome' && url.searchParams.get('opening') === slug,
    )
    await page.waitForSelector('#load', { state: 'detached' })
    assert.equal(await page.evaluate(() => typeof window.qa), 'undefined')
    assert.equal(await page.evaluate(() => Object.keys(window.AERFALL_ASSETS).length), 0)
    const press = (selector) => (touch ? page.tap(selector) : page.click(selector))
    if (move !== moth) await press('#hard')
    await page.waitForSelector('#hard[aria-pressed="true"]')
    await press('#enter-rift')
    await press('#skip-rift')
    await page.waitForSelector('[data-play=duel]')
    await page.waitForFunction(
      (s) => document.querySelector('#instruction.active b')?.textContent === s,
      move.name,
      { timeout: 6000 },
    )
    await press('#audio')
    assert.equal(await page.getAttribute('#audio', 'aria-label'), 'Unmute')
    await press('#audio')
    if (move === moth) {
      await page.waitForFunction(() =>
        document.querySelector('#instruction.active span')?.textContent.includes('ivory eye'),
      )
      await page.waitForTimeout(295)
    } else await page.waitForTimeout(745)
    await page.screenshot({
      path: dir + '/' + slug + (touch && move === moth ? '-touch' : '') + '.jpg',
      quality: 93,
    })
    await page.waitForFunction(
      () => document.querySelector('#instruction.active span')?.textContent.startsWith('Strike now'),
      null,
      { timeout: 6600 },
    )
    const hp = await page.locator('.points').first().textContent()
    const hits =
      move === moth ? moth.strikes.filter((_, i) => i % 2 === 0) : move.orders.slice(0, touch ? 3 : 4)
    const lost = hits.reduce((acc, row) => acc + Math.round(row[3] * 1.3), 0)
    assert.equal(hp, (18640 - lost).toLocaleString('en-US') + ' / 18,640')
    if (!touch) await page.keyboard.down('d')
    await page.waitForFunction(
      (s) => document.querySelector('#instruction.active b')?.textContent !== s,
      move.name,
    )
    if (!touch) await page.keyboard.up('d')
    // Moving on desktop engages pointer lock. Pause with the keyboard to release it.
    if (touch) await press('#pause')
    else await page.keyboard.press('p')
    await press('#reset')
    await page.waitForSelector('#enter-rift:visible')
    assert.deepEqual(errors, [])
    console.log(slug, 'Hard', hp, touch ? 'touch' : 'desktop', 'reset ok')
    await page.close()
  }
} finally {
  await browser.close()
}
