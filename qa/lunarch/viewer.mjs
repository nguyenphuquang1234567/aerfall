import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const out = resolve('work/record/lunarch/viewer')
mkdirSync(out, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 180))
  })
  await page.goto(pathToFileURL(resolve('work/lunarch-viewer/Lunarch-Anim-Viewer.html')).href)
  await page.waitForFunction(() => window.__LUNARCH_VIEWER__, null, { timeout: 8000 })
  const moves = await page.evaluate(() => window.__LUNARCH_VIEWER__.getMoves())
  assert.equal(moves.length, 24)
  for (const id of moves) {
    const result = await page.evaluate(async (id) => {
      const viewer = window.__LUNARCH_VIEWER__
      viewer.selectMove(id)
      const scrub = document.getElementById('scrub')
      async function draw(t) {
        scrub.value = t
        scrub.dispatchEvent(new Event('input'))
        await new Promise((r) => requestAnimationFrame(r))
        return document.getElementById('c').toDataURL()
      }
      const time =
        { a: 0.2, d: 0.32, e: 1.54, f: 0.43, dive: 0.539, moonfall: 0.45, shot: 0.14 }[id] ||
        Number(scrub.max) * 0.56
      const first = await draw(time)
      await draw(Number(scrub.max))
      const same = first === (await draw(time))
      return [document.getElementById('time-read').textContent, same, first.length]
    }, id)
    console.log(id, result)
    assert.ok(result[2] > 5000)
    assert.equal(result[1], true)
    if (['e', 'a', 'moonfall', 'dive', 'f'].includes(id))
      await page.screenshot({ path: out + '/' + id + '.png' })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
