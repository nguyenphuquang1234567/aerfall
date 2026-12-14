import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('work/record/field/', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
    })
    await page.context().setOffline(true)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 600))
    })
    await page.goto(pathToFileURL('Aerfall.html').href)
    const ready = async () => page.waitForSelector('#load', { state: 'detached', timeout: 20000 })
    const tap = (selector) => (touch ? page.tap(selector) : page.click(selector))
    const label = touch ? 'touch' : 'desktop'
    const capture = (name) =>
      page.screenshot({ path: 'work/record/field/' + label + name + '.jpg', quality: 91 })
    await ready()
    assert.equal(await page.evaluate(() => Object.keys(window.AERFALL_ASSETS).length), 0)
    await capture('Start')
    await tap('#atlasBtn')
    await capture('Atlas')
    await tap('[data-zone="4"]')
    await page.waitForFunction(() => document.querySelector('.where b').textContent === 'Choir of Storms')
    if (touch) {
      const box = await page.locator('.stick').boundingBox()
      const cdp = await page.context().newCDPSession(page),
        point = { x: box.x + box.width * 0.5, y: box.y + box.height * 0.09 }
      for (const type of ['touchStart', 'touchMove', 'touchEnd']) {
        await cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [point],
        })
        await page.waitForTimeout(type === 'touchMove' ? 1960 : 125)
      }
    } else {
      await page.keyboard.down('w')
      await page.waitForSelector('#awake:visible', { timeout: 4900 })
      await page.keyboard.up('w')
      await page.keyboard.down('Alt')
      await page.waitForFunction(() => !document.pointerLockElement)
    }
    await tap('#awake')
    await page.waitForSelector('#crown:visible')
    await page.waitForTimeout(1350)
    await tap('.skill.e')
    await page.waitForTimeout(1150)
    await capture('Battle')
    const ratio = await page.$eval('#crown i', (el) => Number(el.style.transform.slice(7, -1)))
    console.log(label, 'boss ratio', ratio)
    assert.ok(ratio > 0 && ratio < 1)
    await page.waitForTimeout(930)
    await tap('#pause')
    if (!touch) await page.keyboard.up('Alt')
    await tap('.panel .mode-switch')
    await page.waitForURL(/mode=training/)
    await ready()
    assert.equal(await page.locator('.place aside small').textContent(), 'Training Grounds')
    await tap('.place .mode-switch')
    await page.waitForURL(/mode=expeditions/)
    await ready()
    await page.waitForSelector('#atlasBtn')
    await page.close()
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.equal(errors.length, 0)
}
