import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1440, height: 810 },
      hasTouch: touch,
      isMobile: touch,
    })
    const label = touch ? 'touch' : 'offline'
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 720))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
    await page.context().setOffline(true)
    const capture = (name) =>
      page.screenshot({ path: (process.env.CAPTURES || 'qa/') + label + name + '.jpg', quality: 93 })
    await page.goto(pathToFileURL('Aerfall.html').href + '?mode=training')
    await page.waitForSelector('#load', { state: 'detached', timeout: 9500 })
    assert.equal(await page.evaluate(() => Object.keys(window.AERFALL_ASSETS).length), 0)
    await capture('')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Adderkiss')
    if (touch) {
      const cdp = await page.context().newCDPSession(page)
      const stick = await page.locator('.stick').boundingBox()
      const x = stick.x + stick.width / 2,
        y = stick.y + stick.height * 0.16
      for (const type of ['touchStart', 'touchMove', 'touchEnd']) {
        await cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
        })
        await page.waitForTimeout(115)
      }
      await page.tap('.skill.q')
    } else await page.keyboard.press('q')
    await page.waitForSelector('.venom[data-count="2"]', { timeout: 3500 })
    const health = () =>
      page.locator('.hp').evaluate((el) => {
        const ratio = Number(el.getAttribute('aria-valuenow')) / Number(el.getAttribute('aria-valuemax'))
        const fill = parseFloat(el.querySelector('b').style.transform.slice(7))
        if (Math.abs(fill - ratio) > 0.00001 || !Number.isFinite(fill)) throw Error('health bar mismatch')
        return 100 * ratio
      })
    const afterViridia = await health()
    assert.equal(await page.getAttribute('.venom', 'data-count'), '2')
    assert.ok(afterViridia < 100)
    await page.waitForFunction(
      (prev) => {
        const hp = document.querySelector('.hp')
        return (100 * hp.ariaValueNow) / hp.ariaValueMax < prev - 0.001
      },
      afterViridia,
      { timeout: 3500 },
    )
    assert.ok((await health()) < afterViridia)
    const afterPulse = await health()
    console.log(label, 'dummy health after Adderkiss and Venom', afterPulse)
    assert.ok(afterPulse < 100)
    await page.waitForTimeout(150)
    await page.locator('.skill.r').click()
    await page.waitForSelector('#hud.cinematic')
    await page.waitForTimeout(2620)
    await capture('-r')
    await page.waitForSelector('#hud.cinematic', { state: 'detached' })
    assert.ok((await health()) < afterPulse, 'Reign of the Basilisk should deal additional damage')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.menu:visible')
    await page.click('#reset')
    await page.waitForTimeout(380)
    assert.equal(await health(), 100)
    const swap = () => (touch ? page.tap('#swap') : page.keyboard.press('v'))
    await swap()
    await page.waitForSelector('#hud.aporia')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Parallax')
    const fire = () => (touch ? page.tap('.skill.q') : page.keyboard.press('q'))
    await fire()
    await page.waitForFunction(() => !!document.querySelector('.alignment.ready:not([hidden])'))
    await fire()
    await page.waitForFunction(() => !!document.querySelector('.alignment.aligned:not([hidden])'))
    await page.waitForFunction(
      () => Number(document.querySelector('.hp').getAttribute('aria-valuenow')) < 38000,
    )
    await swap()
    await page.waitForSelector('#hud.cinder')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Lionstep')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForSelector('.embers[data-count="2"]')
    const afterLion = await health()
    assert.ok(afterLion < 100)
    await swap()
    await page.waitForSelector('#hud.vesper')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Triplet')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForTimeout(880)
    const afterLyre = await health()
    assert.ok(afterLyre < afterLion)
    await swap()
    await page.waitForSelector('#hud.tide')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Twin Tides')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForTimeout(805)
    const afterWater = await health()
    assert.ok(afterWater < afterLyre)
    await swap()
    await page.waitForSelector('#hud.blade')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Rift Waltz')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForTimeout(780)
    const afterSword = await health()
    assert.ok(afterSword < afterWater)
    await swap()
    await page.waitForSelector('#hud:not(.blade):not(.tide):not(.vesper)')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Slipstream')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForTimeout(735)
    assert.ok((await health()) < afterSword, 'Slipstream should deal additional damage')
    await swap()
    await page.waitForSelector('#hud.kasane', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Reedrunner')
    await swap()
    await page.waitForSelector('#hud.fulmen', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Cast & Call')
    await swap()
    await page.waitForSelector('#hud.vela', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Sounding')
    await swap()
    await page.waitForSelector('#hud.viridia', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Adderkiss')
    await page.close()
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.equal(errors.length, 0)
}
