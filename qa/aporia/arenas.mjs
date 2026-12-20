import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'

const base = process.env.BUILD
const dir = 'work/record/aporia/' + (base ? 'production' : 'arenas')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const modes = process.argv.slice(2)
  for (const mode of modes.length
    ? modes
    : ['training', 'expeditions', 'rift', 'clockrose', 'sayo', 'nemi', 'veyra', 'kurome']) {
    const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 500))
    })
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
    if (!base) await page.context().setOffline(true)
    const url = (base || pathToFileURL('Aerfall.html').href) + '?style=aporia&mode=' + mode
    await page.goto(!base && mode === 'training' ? pathToFileURL('Aerfall-Aporia.html').href : url)
    await page.waitForSelector('#hud.aporia', { state: 'attached', timeout: 20000 })
    await page.waitForSelector('#load', { state: 'detached', timeout: 20000 })
    assert.equal(await page.evaluate(() => typeof window.qa), 'undefined')
    assert.equal(await page.locator('#swap b').textContent(), 'Aporia')
    assert.deepEqual(errors, [])
    const boss = !['training', 'expeditions'].includes(mode)
    if (boss) {
      await page.click('#enter-rift')
      await page.click('#skip-rift')
      await page.waitForSelector('[data-play=duel]')
    }
    const hp = () =>
      page.evaluate(() => parseFloat(document.querySelector('.boss-life i').style.transform.slice(7)))
    const key = (k) => page.keyboard.press(k)
    const shot = (phase) =>
      page.screenshot({ path: dir + '/' + mode + '-' + phase + '.jpg', quality: 92 })
    await key('q')
    await page.waitForFunction(() => !!document.querySelector('.alignment.ready:not([hidden])'), null, {
      timeout: 4000,
    })
    await key('q')
    await page.waitForFunction(() => !!document.querySelector('.alignment.aligned:not([hidden])'), null, {
      timeout: 3000,
    })
    await page.waitForFunction(() => document.querySelector('.alignment').hidden)
    if (boss) assert.ok((await hp()) < 1, mode + ' missed Q')
    if (mode === 'training')
      assert.equal(await page.locator('.hp').getAttribute('aria-valuenow'), '37264')
    const before = boss ? await hp() : null
    await page.waitForSelector('.skill.r:not(.sealed)', { timeout: 8000 })
    await key('r')
    await page.waitForSelector('#hud.cinematic', { timeout: 4000 })
    await page.waitForTimeout(560)
    await shot('face')
    await page.waitForTimeout(2460)
    await shot('sky')
    await page.waitForSelector('#hud.cinematic', { state: 'detached' })
    const after = boss ? await hp() : null
    if (boss) assert.ok(after < before, mode + ' missed R')
    if (boss || mode === 'training') {
      await page.waitForSelector('.foresight:visible', { timeout: 2600 })
      await key('e')
      await page.waitForSelector('.alignment.aligned:not([hidden])', { timeout: 1500 })
      assert.equal(await page.locator('.foresight').isVisible(), false)
    }
    await key('v')
    await page.waitForSelector('#hud.cinder', { timeout: 5000 })
    console.log(mode, before, after, 'OK')
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  console.log({ errors })
  await browser.close()
}
