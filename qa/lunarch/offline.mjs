import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir = 'work/record/lunarch/' + (process.env.TAKE || 'offline') + '/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const games = process.env.AERFALL_ONLY ? ['Aerfall'] : ['Aerfall', 'Vesperport']
  for (const game of games) {
    const city = game === 'Vesperport'
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /GL_INVALID|.wav.*Error/.test(m.text()))
        errors.push(m.text().slice(0, 160))
    })
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 120)))
    await page.context().setOffline(true)
    await page.goto(pathToFileURL(game + '-Xich-Nguyet.html').href, { waitUntil: 'commit' })
    await page.waitForURL('**/' + game + '.html?style=lunarch')
    await page.waitForSelector('#load', { state: 'detached', timeout: 28000 })
    const selector = city ? '#moonPort[aria-pressed="true"]' : '#hud.lunarch'
    await page.waitForSelector(selector)
    assert.equal(await page.locator('[aria-label="Crescent Pursuit"]').count(), 1)
    if (city) {
      await page.keyboard.press('b')
      await page.waitForSelector('#moonPort[aria-pressed="false"]')
      await page.keyboard.press('b')
      await page.waitForSelector(selector)
    }
    await page.keyboard.press('f')
    await page.waitForTimeout(760)
    const meter = page.locator(city ? '#moonMeter' : '.lunar-meter')
    assert.match(await meter.textContent(), /\d\.\d/)
    await page.screenshot({ path: dir + game + '-ride.jpg', quality: 91 })
    await page.keyboard.press('q')
    await page.waitForTimeout(439)
    await page.keyboard.press('q')
    await page.waitForTimeout(970)
    await page.keyboard.press('r')
    await page.keyboard.down('j')
    await page.waitForTimeout(730)
    assert.match(await meter.textContent(), /\d+\/12/)
    if (!city)
      await page.waitForFunction(
        () => document.querySelector('.lunar-meter').textContent.includes('12/12'),
        null,
        { timeout: 9000 },
      )
    await page.keyboard.up('j')
    await page.screenshot({ path: dir + game + '-rush.jpg', quality: 91 })
    if (!city) {
      await page.keyboard.press('r')
      await page.waitForTimeout(470)
      await page.screenshot({ path: dir + game + '-moonfall.jpg', quality: 91 })
    }
    await page.waitForFunction(
      (city) => !document.querySelector(city ? '#moonMeter' : '.lunar-meter').textContent.includes('/12'),
      city,
      { timeout: 12000 },
    )
    await page.waitForTimeout(1680)
    assert.match(await meter.textContent(), /R\s*0%/)
    await page.screenshot({ path: dir + game + '-returned.jpg', quality: 91 })
    if (!city) {
      await page.keyboard.press('e')
      await page.waitForTimeout(332)
      const orbit = page.locator('[aria-label="Orbit Breaker"]')
      assert.match(await orbit.textContent(), /[56]/)
      await page.screenshot({ path: dir + game + '-orbit.jpg', quality: 91 })
    }
    console.log(game, await meter.textContent(), await page.title())
    await page.close()
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.deepEqual(errors, [])
}
