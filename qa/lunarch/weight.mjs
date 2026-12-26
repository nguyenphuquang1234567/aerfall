import assert from 'node:assert/strict'
import { chromium } from 'playwright'

// Fixed initial spacing, full Liora rig and nine consecutive strikes.
// Compare the last two live samples around the first contact marker.
// Ignore hit-stop ticks and subtract any launch height from hip travel.
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 620 } })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5286/') + '?style=lunarch&mode=training&qa')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const result = await page.evaluate(() => {
    const { frame, hero, input, state } = qa
    qa.freeze()
    input.release()
    state.reset()
    const { g } = qa,
      { nodes, moon } = hero
    g.x = 0
    g.z = 1.5
    g.yaw = Math.PI
    for (let i = 0; i < 48; i++) frame(1 / 120, false)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }))
    const rows = {},
      edge = moon.halves[0].edge.clone(),
      hip = edge.clone()
    let prior = g.time
    for (let i = 0; i < 478; i++) {
      frame(1 / 120, false)
      if (!g.action || g.time === prior) continue
      const { id, t, swapFrom } = g.action
      const hand = ['b', 'd', 'talon', 'relay'].includes(id) ? 1 : 0
      const blade = moon.halves[hand ^ swapFrom].edge
      const height = nodes.Hips.getWorldPosition(hip).y - g.loft
      const row = (rows[id] ??= { low: height, high: height })
      row.low = Math.min(row.low, height)
      row.high = Math.max(row.high, height)
      if (t >= g.moves[id].hit[0]) row.speed ??= blade.distanceTo(edge) / (g.time - prior)
      edge.copy(blade)
      prior = g.time
    }
    return Object.entries(rows).map(([id, row]) => ({
      id,
      hipTravelMm: Math.round((row.high - row.low) * 1000),
      edgeSpeedMps: Math.round(row.speed * 1000) / 1000,
    }))
  })
  console.table(result)
  assert.equal(result.length, 9)
  for (const cut of result.slice(0, 2)) {
    assert.ok(cut.hipTravelMm > 145, cut.id + ' load')
    assert.ok(cut.edgeSpeedMps > 20, cut.id + ' edge speed at contact')
  }
} finally {
  await browser.close()
}
