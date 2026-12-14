// Measure the first combo on fresh page loads without screenshot overhead.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const viridia = process.argv.includes('--viridia')
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  for (let trial = 1; trial <= 4; trial++) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
    await p.goto('http://127.0.0.1:5177/?style=' + (viridia ? 'viridia' : 'vesper'))
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await p.waitForTimeout(470)
    await p.evaluate(() => {
      window.samples = []
      let previous = 0
      const tick = (time) => {
        const a = qa.g.action
        if (previous && a)
          samples.push([a.id, Math.round(a.t * 1000), Number((time - previous).toFixed(2))])
        previous = time
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await p.keyboard.down('w')
    await p.waitForTimeout(300)
    await p.keyboard.up('w')
    await p.mouse.move(640, 360)
    await p.mouse.down()
    await p.waitForTimeout(1330)
    await p.mouse.up()
    await p.waitForFunction(() => !qa.g.action)
    const { samples, hits } = await p.evaluate(() => ({ samples: window.samples, hits: qa.g.hits }))
    assert.equal(hits, viridia ? 5 : 3)
    const timings = samples.map((s) => s[2]).sort((a, b) => a - b)
    console.log({
      trial,
      hits,
      frames: timings.length,
      p95: timings[Math.floor(timings.length * 0.95)],
      max: timings.at(-1),
      long: samples.filter((s) => s[2] > 25),
    })
    await p.close()
  }
} finally {
  await b.close()
}
