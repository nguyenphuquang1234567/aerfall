import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const out = 'work/record/undertow/picker'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage()
  const base = process.env.BASE || 'http://127.0.0.1:5358/'
  for (const mode of ['rift', 'icequeen']) {
    await p.goto(base + '?style=vela&mode=' + mode)
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await p.click('[data-weapon="undertow"]')
    assert.equal(await p.evaluate(() => qa.g.kit), 'undertow')
    for (const [width, height] of [
      [1440, 810],
      [844, 390],
      [390, 844],
      [1280, 720],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(160)
      const report = await p.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('#playbill .weapons button'))
        const bottom = document.querySelector('#enter-rift').getBoundingClientRect().bottom
        const labels = buttons.map((b) => b.querySelector('span').getBoundingClientRect())
        const overflow = labels
          .map((r, i) => [
            buttons[i].textContent,
            +(r.width - buttons[i].getBoundingClientRect().width).toFixed(1),
          ])
          .filter((x) => x[1] > 1)
        return { bottom, overflow }
      })
      console.log(mode, width, report.bottom, report.overflow)
      assert.ok(report.bottom < height)
      assert.deepEqual(report.overflow, [])
      await p.screenshot({ path: out + '/' + mode + width + '.jpg', quality: 92 })
    }
  }
} finally {
  await browser.close()
}
