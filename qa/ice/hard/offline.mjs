import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'work/record/ice-hard/pack'
fs.mkdirSync(dir, { recursive: true })
const results = []
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const mobile of [false, true])
    for (const practice of [false, true]) {
      const page = await browser.newPage({
        viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
        isMobile: mobile,
        hasTouch: mobile,
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (e) => {
        if (e.type() === 'error' || e.text().includes('GL_INVALID')) errors.push(e.text().slice(0, 390))
      })
      page.on('requestfailed', (r) => errors.push(r.url().slice(0, 160)))
      await page.context().setOffline(true)
      const target = practice ? 'Winter-Solstice' : 'Hard'
      await page.goto(pathToFileURL('Aerfall-Ice-Queen-' + target + '.html').href)
      await page.waitForURL(/mode=icequeen/)
      await page.waitForSelector('#enter-rift', { timeout: 35000 })
      assert.equal(await page.evaluate(() => typeof window.qa), 'undefined')
      const check = async (id) => assert.equal(await page.getAttribute('#' + id, 'aria-pressed'), 'true')
      await check('hard')
      if (!practice) {
        for (const key of ['normal', 'hard']) {
          await page.click('#' + key)
          await page.waitForSelector('#' + key + '[aria-pressed="true"]')
          await check(key)
        }
      }
      const name = target + (mobile ? '-touch' : '-desktop')
      const shot = (kind) =>
        page.screenshot({ path: dir + '/' + name + '-' + kind + '.jpg', type: 'jpeg', quality: 95 })
      await shot('ready')
      await page.click('[data-weapon=nightbloom]')
      await check('hard')
      await page.click('#enter-rift')
      if (!practice) await page.click('#skip-rift')
      const spell = practice ? 'Winter Solstice' : 'Palace of Mirrors'
      await page.waitForFunction(
        (s) => document.querySelector('#instruction.active b')?.textContent === s,
        spell,
        { timeout: 23000 },
      )
      await page.waitForTimeout(410)
      await shot('lock')
      await page.click('#pause')
      await page.keyboard.press('Escape')
      const metrics = await page.evaluate(() => ({
        title: document.querySelector('#movement small').textContent,
        hp: document.querySelector('.boss-life i').style.transform,
        gl: document.querySelector('#game').getContext('webgl2').getError(),
      }))
      assert.equal(metrics.gl, 0)
      assert.equal(metrics.hp, practice ? 'scaleX(0.18)' : 'scaleX(1)')
      assert.match(metrics.title, /HARD/)
      assert.deepEqual(errors, [])
      results.push({ mobile, spell, ...metrics, errors })
      console.log(results.at(-1))
      await page.close()
    }
} finally {
  await browser.close()
  fs.writeFileSync(dir + '/results.json', JSON.stringify(results, null, 2))
}
