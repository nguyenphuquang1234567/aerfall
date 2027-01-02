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
    // Training keeps the dummy immortal. A hit must add to the combo
    // while the health bar and its accessible value both stay full.
    const damage = async () => {
      assert.equal(await health(), 100)
      return page.locator('.combo small').evaluate((el) => Number(el.textContent.replace(/\D/g, '')))
    }
    const afterViridia = await damage()
    assert.equal(await page.getAttribute('.venom', 'data-count'), '2')
    assert.ok(afterViridia > 0)
    await page.waitForSelector('.numbers .tick', { timeout: 3500 })
    const afterPulse = await damage()
    console.log(label, 'damage from Adderkiss and Venom', afterPulse)
    assert.ok(afterPulse > afterViridia)
    await page.waitForTimeout(150)
    await page.locator('.skill.r').click()
    await page.waitForSelector('#hud.cinematic')
    await page.waitForTimeout(2620)
    await capture('-r')
    await page.waitForSelector('#hud.cinematic', { state: 'detached' })
    assert.ok((await damage()) > afterPulse, 'Reign of the Basilisk should deal additional damage')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.menu:visible')
    await page.click('#reset')
    await page.waitForTimeout(380)
    assert.equal(await health(), 100)
    const swap = async (kit) => {
      if (!touch) return page.keyboard.press('v')
      // The touch button opens a picker. A menu selection needs an idle player.
      await page.waitForSelector('.skill.used', { state: 'detached', timeout: 4500 })
      await page.tap('#swap')
      await page.tap('#armory [data-kit="' + kit + '"]')
      await page.waitForSelector('#armory', { state: 'hidden', timeout: 2000 })
    }
    await swap('aporia')
    await page.waitForSelector('#hud.aporia')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Parallax')
    const fire = () => (touch ? page.tap('.skill.q') : page.keyboard.press('q'))
    await fire()
    await page.waitForFunction(() => !!document.querySelector('.alignment.ready:not([hidden])'))
    await fire()
    await page.waitForFunction(() => !!document.querySelector('.alignment.aligned:not([hidden])'))
    // Parallax is a single hit. The floating damage is visible before the
    // combo panel opens on the second hit.
    await page.waitForSelector('.numbers span', { timeout: 4500 })
    const afterAporia = await damage()
    assert.ok(afterAporia > 2000)
    await swap('cindermaw')
    await page.waitForSelector('#hud.cinder')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Lionstep')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForSelector('.embers[data-count="2"]')
    const afterLion = await damage()
    assert.ok(afterLion > afterAporia)
    await swap('vesper')
    await page.waitForSelector('#hud.vesper')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Triplet')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForTimeout(880)
    const afterLyre = await damage()
    assert.ok(afterLyre > afterLion)
    await swap('tideglass')
    await page.waitForSelector('#hud.tide')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Twin Tides')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForTimeout(805)
    const afterWater = await damage()
    assert.ok(afterWater > afterLyre)
    await swap('nightbloom')
    await page.waitForSelector('#hud.blade')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Rift Waltz')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForTimeout(780)
    const afterSword = await damage()
    assert.ok(afterSword > afterWater)
    await swap('skyweaver')
    await page.waitForSelector('#hud.skyweaver')
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Slipstream')
    if (touch) await page.tap('.skill.q')
    else await page.keyboard.press('q')
    await page.waitForSelector('.skill.q.cool')
    await page.waitForSelector('.skill.q.used', { state: 'detached' })
    const afterSlipstream = await damage()
    assert.ok(afterSlipstream > afterSword, 'Slipstream should deal additional damage')
    await page.waitForSelector('.skill.g:visible')
    assert.equal(await page.getAttribute('.skill.g', 'aria-label'), 'Thunderweave')
    const hits = () => page.locator('.combo b').evaluate((el) => Number(el.textContent))
    const beforeStorm = await hits()
    if (touch) await page.tap('.skill.g')
    else await page.keyboard.press('g')
    await page.waitForSelector('.skill.g.used.cool', { timeout: 3000 })
    await page.waitForSelector('.skill.g.used', { state: 'detached' })
    assert.equal((await hits()) - beforeStorm, 4)
    assert.ok((await damage()) > afterSlipstream, 'Thunderweave should deal additional damage')
    await swap('kasane')
    await page.waitForSelector('#hud.kasane', { timeout: 3000 })
    assert.equal(await page.locator('.skill.g').isVisible(), false)
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Reedrunner')
    await swap('lunarch')
    await page.waitForSelector('#hud.lunarch', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Crescent Pursuit')
    await swap('skymeasure')
    await page.waitForSelector('#hud.skymeasure', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Cloud Vault')
    await swap('fulmen')
    await page.waitForSelector('#hud.fulmen', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Cast & Call')
    await swap('zephyr')
    await page.waitForSelector('#hud.zephyr', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Twin Reflections')
    await swap('undertow')
    await page.waitForSelector('#hud.undertow', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Boarding Hook')
    await swap('vela')
    await page.waitForSelector('#hud.vela', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Sounding')
    await swap('viridia')
    await page.waitForSelector('#hud.viridia', { timeout: 3000 })
    assert.equal(await page.getAttribute('.skill.q', 'aria-label'), 'Adderkiss')
    await page.close()
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.equal(errors.length, 0)
}
