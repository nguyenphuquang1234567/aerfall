import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const out = process.env.ICE_OUT || 'qa/ice/'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const results = []
try {
  for (const touch of [false, true]) {
    const p = await b.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      isMobile: touch,
      hasTouch: touch,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 260))
    })
    p.on('requestfailed', (r) => errors.push(r.url().slice(0, 140)))
    await p.context().setOffline(true)
    const root = process.env.STAGED ? 'work/record/ice-package/' : ''
    const target = pathToFileURL(root + (touch ? 'Aerfall-Ice-Queen.html' : 'Aerfall.html')).href
    await p.goto(target + (touch ? '' : '?mode=rift'))
    await p.waitForSelector('#ice-rift', { timeout: 16000 })
    if (!touch) {
      await p.click('#ice-rift')
      await p.waitForURL(/mode=icequeen/)
    }
    await p.waitForSelector('#load', { state: 'detached', timeout: 18000 })
    assert.equal(await p.locator('#playbill h1').textContent(), 'Ice Queen')
    assert.equal(await p.evaluate(() => typeof window.qa), 'undefined')
    assert.equal(await p.locator('#hard').isVisible(), true)
    await p.click('[data-weapon=nightbloom]')
    await p.click('#enter-rift')
    await p.click('#skip-rift')
    await p.waitForSelector('#instruction.active')
    await p.waitForTimeout(655)
    if (!touch) await p.keyboard.down('KeyD')
    const check = await p.evaluate(() => ({
      mode: location.search,
      spell: document.querySelector('#instruction b').textContent,
      gl: document.querySelector('#game').getContext('webgl2').getError(),
    }))
    await p.screenshot({ path: out + 'pack-' + (touch ? 'touch' : 'desktop') + '.jpg' })
    assert.equal(check.spell, 'Ivory Quiver')
    assert.equal(check.gl, 0)
    await p.waitForTimeout(385)
    if (!touch) await p.keyboard.up('KeyD')
    check.casts = []
    for (const [name, delay] of [
      ['Glacial Clap', 950],
      ['Bullet Rain', 1570],
    ]) {
      await p.waitForFunction(
        (spell) => document.querySelector('#instruction.active b')?.textContent === spell,
        name,
        { timeout: 14000 },
      )
      await p.waitForTimeout(delay)
      const gl = await p.evaluate(() => document.querySelector('#game').getContext('webgl2').getError())
      assert.equal(gl, 0)
      check.casts.push(name)
    }
    await p.click('#pause')
    await p.keyboard.press('Escape')
    assert.deepEqual(errors, [])
    results.push({ ...check, touch, errors })
    console.log(results.at(-1))
    await p.close()
  }
} finally {
  writeFileSync(out + 'offline.json', JSON.stringify(results, null, 2))
  await b.close()
}
