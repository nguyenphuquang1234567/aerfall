// Check the static web build with ordinary inputs. No dev hooks or state mutation.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const dir = 'work/record/sayo'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      isMobile: touch,
      hasTouch: touch,
    })
    const errors = [],
      media = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 320))
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push([r.url(), r.status()])
      if (r.url().match(/\.(wav|glb)$/)) media.push(r.url().split('/').pop())
    })
    const hit = (sel) => (touch ? page.tap(sel) : page.click(sel))
    await page.goto((process.env.AERFALL_URL || 'http://127.0.0.1:5188/') + '?mode=sayo')
    await page.waitForSelector('#load', { state: 'detached' })
    assert.equal(await page.evaluate(() => typeof window.qa), 'undefined')
    assert.equal(await page.locator('#playbill h1').textContent(), 'Sayo')
    assert.equal(media.filter((s) => s.startsWith('s_')).length, 30)
    assert.ok(
      media.includes('sayo.glb') && !media.includes('mirelle.glb') && !media.includes('ilyra.glb'),
    )
    await hit('[data-weapon=viridia]')
    assert.equal(await page.locator('[data-weapon=viridia]').getAttribute('aria-pressed'), 'true')
    await hit('#enter-rift')
    await page.waitForSelector('[data-play=intro]')
    await hit('#skip-rift')
    await page.waitForSelector('[data-play=duel]')
    await hit('#audio')
    assert.equal(await page.locator('#audio').getAttribute('aria-label'), 'Unmute')
    await hit('#audio')
    assert.equal(await page.locator('#audio').getAttribute('aria-label'), 'Mute')
    await page.waitForSelector('#instruction.active')
    await page.waitForTimeout(367)
    const img = await page.screenshot({
      path: dir + '/production-' + (touch ? 'touch' : 'desktop') + '.png',
    })
    const stats = await sharp(img).stats()
    const spread = stats.channels.slice(0, 3).map((c) => Math.round(c.stdev))
    assert.ok(spread.every((v) => v > 12))
    await hit('.skill.q')
    await page.waitForFunction(
      () => document.querySelector('.boss-life i').style.transform !== 'scaleX(1)',
      null,
      { timeout: 6500 },
    )
    console.log({ touch, spread, media: media.length, errors })
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
