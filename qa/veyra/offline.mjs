import { kits } from '../../src/combat.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const dir = 'work/record/veyra/'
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
    if (process.argv.includes('--witchfire')) {
      await page.goto(pathToFileURL('Aerfall-Veyra-Witchfire-Volley.html').href)
      await page.waitForURL(/mode=veyra&difficulty=hard&opening=witchfire/)
      await ready()
      assert.equal(await page.locator('#hard').getAttribute('aria-pressed'), 'true')
      assert.match(await page.locator('#playbill .signature').textContent(), /Witchfire Volley/)
      await tap('#enter-rift')
      await page.waitForFunction(
        () => document.querySelector('#instruction b').textContent === 'Witchfire Volley',
      )
      await page.waitForSelector('[data-play=duel].pickup')
      await page.waitForSelector('[data-play=duel].pickup', { state: 'detached' })
      await page.waitForSelector('#instruction.active')
      assert.match(await page.locator('#instruction span').textContent(), /1\/4/)
      await shot('Witchfire')
      await page.waitForFunction(() =>
        document.querySelector('#instruction span').textContent.includes('4/4'),
      )
      await page.waitForSelector('#instruction.active', { state: 'detached' })
      assert.match(await page.locator('.points').textContent(), /13,440/)
      await tap('#pause')
      await page.waitForSelector('.menu:visible')
      await tap('#reset')
      await page.waitForSelector('#enter-rift:visible')
      assert.deepEqual(errors, [])
      console.log({ touch, practice: 'Witchfire Volley', errors })
      await page.close()
      continue
    }
    if (process.argv.includes('--orrery')) {
      await page.goto(pathToFileURL('Aerfall-Veyra-Midnight-Orrery.html').href)
      await page.waitForURL(/mode=veyra&difficulty=hard&opening=orrery/)
      await ready()
      assert.equal(await page.locator('#hard').getAttribute('aria-pressed'), 'true')
      assert.match(await page.locator('#risk').textContent(), /Midnight Orrery/)
      await tap('#enter-rift')
      await page.waitForFunction(
        () => document.querySelector('#instruction b').textContent === 'Midnight Orrery',
      )
      await page.waitForSelector('[data-play=duel].pickup')
      await page.waitForSelector('[data-play=duel].pickup', { state: 'detached' })
      await page.waitForSelector('#instruction.active')
      assert.match(await page.locator('#instruction span').textContent(), /1\/5/)
      await shot('Orrery')
      await tap('#pause')
      await page.waitForSelector('.menu:visible')
      await tap('#reset')
      await page.waitForSelector('#enter-rift:visible')
      assert.match(await page.locator('#risk').textContent(), /Midnight Orrery/)
      assert.deepEqual(errors, [])
      console.log({ touch, practice: 'Midnight Orrery', errors })
      await page.close()
      continue
    }
    await page.goto(pathToFileURL('Aerfall.html').href + (touch ? '?mode=training' : ''))
    await ready()
    await shot('Entrance')
    await tap('.rift-entry')
    await page.waitForURL(/mode=rift/)
    await ready()
    await tap('#veil-rift')
    await page.waitForURL(/mode=veyra/)
    await ready()
    assert.equal(await page.locator('#playbill h1').textContent(), 'Veyra')
    assert.equal(await page.evaluate(() => Object.keys(window.AERFALL_ASSETS).length), 0)
    await tap('#hard')
    assert.equal(await page.locator('#hard').getAttribute('aria-pressed'), 'true')
    assert.match(
      await page.locator('#playbill .signature').textContent(),
      /Witchfire Volley.*Midnight Orrery.*Dark Flame/,
    )
    await tap('#normal')
    assert.equal(await page.locator('#normal').getAttribute('aria-pressed'), 'true')
    await tap('#hard')
    await shot('HardBill')
    const weapons = await page
      .locator('[data-weapon]')
      .evaluateAll((list) => list.map((button) => button.dataset.weapon))
    assert.deepEqual(new Set(weapons), new Set(kits))
    await tap('[data-weapon="nightbloom"]')
    await tap('#enter-rift')
    await page.waitForSelector('[data-play=intro]')
    await tap('#skip-rift')
    await page.waitForSelector('[data-play=duel]')
    assert.equal(await page.locator('#swap b').textContent(), 'Nightbloom')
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
    assert.equal(await page.locator('#hard').getAttribute('aria-pressed'), 'true')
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
