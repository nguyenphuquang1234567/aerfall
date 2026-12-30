// Run uninterrupted in one scene. Recharge through combat and wait out the real cooldown.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-precise-memory-info'],
})
const errors = []
const out = 'work/record/lunarch/' + (process.env.TAKE || 'repeat')
fs.mkdirSync(out, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 200))
  })
  const cdp = await page.context().newCDPSession(page)
  await page.goto((process.env.BASE || 'http://127.0.0.1:5286/') + '?style=lunarch&mode=training')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('Tab')
  const samples = []
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('r')
    await page.keyboard.down('j')
    await page.waitForFunction(() => qa.g.moon.rush?.cuts === 12)
    await page.keyboard.up('j')
    await page.keyboard.press('r')
    await page.waitForFunction(() => qa.g.action?.id === 'moonfall' && qa.g.action.t > 0.54)
    assert.ok(await page.evaluate(() => qa.g.action.confirmed))
    const hit = await page.evaluate(() => ({ ...qa.pipe.stats, damage: qa.g.total }))
    await page.waitForFunction(() => !qa.g.action)
    await page.keyboard.down('j')
    await page.waitForFunction(() => qa.g.moon.energy === 100)
    await page.keyboard.up('j')
    await page.waitForFunction(() => !qa.g.cd.r && !qa.g.action && !qa.g.loft)
    await cdp.send('HeapProfiler.collectGarbage')
    const end = await page.evaluate(() => {
      let objects = 0
      qa.scene.traverse(() => objects++)
      return {
        ...qa.pipe.stats,
        objects,
        heap: performance.memory.usedJSHeapSize,
        energy: qa.g.moon.energy,
        time: qa.g.time,
      }
    })
    samples.push({ hit, end })
    console.log(i + 1, hit.damage, end)
    fs.writeFileSync(out + '/repeat.json', JSON.stringify(samples, null, 2))
  }
  for (const { end } of samples.slice(1)) {
    for (const k of ['geo', 'textures', 'objects']) assert.equal(end[k], samples[0].end[k], k)
  }
  assert.deepEqual(errors, [])
} finally {
  console.log({ errors })
  await browser.close()
}
