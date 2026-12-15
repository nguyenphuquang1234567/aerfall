// Let the real animation loop run on a coarse-pointer viewport with no bloom.
// Sample both sides of the hint transition without advancing the clock by hand.
import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=sayo')
  await page.waitForSelector('#load', { state: 'detached' })
  await page.tap('#enter-rift')
  await page.tap('#skip-rift')
  await page.waitForSelector('[data-play=duel]')
  await page.evaluate(() => {
    const g = qa.g,
      f = g.field
    f.oz = 0
    f.resolve(g)
    qa.pipe.bloom.value = 0
    f.conduct(g, 'murder')
  })
  const images = []
  for (const stamp of [1.4, 2.68, 6.65, 7.52, 8.16, 8.92]) {
    await page.waitForFunction((t) => qa.g.field.cast?.id === 'murder' && qa.g.field.cast.t >= t, stamp, {
      timeout: 5000,
    })
    const row = await page.evaluate(() => ({
      t: qa.g.field.cast.t,
      hint: document.querySelector('#instruction span').textContent,
      bloom: qa.pipe.bloom.value,
      touch: matchMedia('(pointer:coarse)').matches,
    }))
    console.log(row)
    assert.equal(row.bloom, 0)
    assert.ok(row.touch)
    if (stamp === 6.65) assert.match(row.hint, /passage/)
    if (stamp === 7.52) assert.match(row.hint, /Collapse/)
    const input = await page.screenshot()
    images.push({ input, left: (images.length % 2) * 846, top: Math.floor(images.length / 2) * 392 })
  }
  await sharp({ create: { width: 1690, height: 1174, channels: 3, background: '#10213b' } })
    .composite(images)
    .jpeg({ quality: 90 })
    .toFile('qa/sayo/passage.jpg')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
