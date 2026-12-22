// Exercise both release entry points with only the visible instructions.
// The pointer run uses Chrome's emulated touch digitizer on the actual stick.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir = 'work/record/sayo/alibi'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const touch of [false, true]) {
    const p = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      isMobile: touch,
      hasTouch: touch,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 420))
    })
    // Read on each presented frame. Locator retry backoff can skip the short
    // interval between reaching the far safe side and the second strike.
    const cue = (text) =>
      p.waitForFunction(
        (label) => document.querySelector('#instruction.active')?.textContent.includes(label),
        text,
        { timeout: 7000, polling: 'raf' },
      )
    const cdp = await p.context().newCDPSession(p)
    async function cross(direction, target) {
      await p.waitForTimeout(320)
      const k = direction > 0 ? 'd' : 'a'
      if (touch) {
        const b = await p.locator('.stick').boundingBox()
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: b.x + b.width * (0.5 + 0.38 * direction), y: b.y + b.height * 0.5 }],
        })
      } else await p.keyboard.down(k)
      await cue(target)
      await p.waitForTimeout(148)
      if (touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      else await p.keyboard.up(k)
    }
    if (!touch) await p.context().setOffline(true)
    const play = touch
      ? (process.env.AERFALL_URL || 'http://127.0.0.1:5188/') +
        '?mode=sayo&opening=ink&style=fulmen&difficulty=hard'
      : pathToFileURL('Aerfall-Sayo.html').href
    try {
      await p.goto(play)
      await p.waitForSelector('#enter-rift')
      await p.waitForSelector('#load', { state: 'detached' })
      assert.equal(await p.evaluate(() => typeof window.qa), 'undefined')
      assert.match(await p.locator('#risk').textContent(), /An Alibi in Ink/)
      assert.equal(await p.locator('#hard').getAttribute('aria-pressed'), String(touch))
      if (touch)
        assert.equal(await p.locator('[data-weapon=fulmen]').getAttribute('aria-pressed'), 'true')
      if (touch) await p.tap('#enter-rift')
      else await p.keyboard.press('Enter')
      await cue('Cross to the silver side')
      await cross(1, 'Clear of the fold')
      await cue('Switch to the other side')
      await cross(-1, 'Clear of the fold')
      await cue('Hide in the black bird')
      await cross(1, 'Hidden in ink')
      await cue('Guard broken')
      const life = await p.locator('.points').textContent()
      assert.equal(life, '18,640 / 18,640')
      assert.deepEqual(errors, [])
      console.log({
        touch,
        offline: !touch,
        life,
        guard: await p.locator('#instruction.active').textContent(),
        errors,
      })
    } catch (e) {
      console.log(
        errors,
        await p
          .locator('#instruction')
          .textContent({ timeout: 1200 })
          .catch(() => ''),
        await p
          .locator('.points')
          .textContent({ timeout: 1200 })
          .catch(() => ''),
      )
      await p.screenshot({ path: dir + '/build-failure.png' })
      throw e
    } finally {
      await p.close()
    }
  }
} finally {
  await browser.close()
}
