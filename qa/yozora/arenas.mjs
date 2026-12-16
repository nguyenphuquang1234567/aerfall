import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = 'work/record/yozora/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  for (const mode of ['expeditions', 'rift', 'clockrose', 'sayo', 'nemi']) {
    const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 500))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.context().setOffline(true)
    await page.goto(pathToFileURL('Aerfall.html').href + '?mode=' + mode + '&style=yozora')
    await page.waitForSelector('#load', { state: 'detached', timeout: 20000 })
    assert.equal(await page.locator('#swap b').textContent(), 'Yozora')
    if (mode !== 'expeditions') {
      await page.click('#enter-rift')
      await page.click('#skip-rift')
      await page.waitForSelector('[data-play=duel]')
    }
    await page.keyboard.press('e')
    if (mode !== 'expeditions') {
      await page.waitForFunction(
        () => document.querySelector('.boss-life i').style.transform !== 'scaleX(1)',
        null,
        { timeout: 4500 },
      )
      const hp = await page.locator('.boss-life i').evaluate((el) => el.style.transform)
      assert.ok(hp && hp !== 'scaleX(1)')
      console.log(mode, hp)
    }
    await page.waitForTimeout(1790)
    if (await page.locator('.skill.r.sealed').count()) console.log(mode, 'waiting for the boss to land')
    await page.waitForSelector('.skill.r:not(.sealed)', { timeout: 5000 })
    await page.keyboard.press('r')
    await page.waitForSelector('#hud.cinematic', { timeout: 4000 })
    await page.waitForTimeout(2420)
    await page.screenshot({ path: dir + mode + '.jpg', quality: 91 })
    await page.waitForSelector('#hud.cinematic', { state: 'detached' })
    await page.keyboard.press('v')
    await page.waitForSelector('#hud.cinder', { timeout: 5000 })
    console.log(mode, 'swapped after Night of Nine Tails')
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  console.log({ errors })
  await browser.close()
}
