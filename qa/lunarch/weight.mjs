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
  // Sample both rims throughout E, including the catch and recovery. At
  // damage ticks measure the forged steel against the 2 m dummy axis.
  const orbit = await page.evaluate(() => {
    const { frame, hero, input, state } = qa
    input.release()
    state.reset()
    const { g } = qa
    g.x = 0
    g.z = 1.5
    g.yaw = Math.PI
    for (let i = 0; i < 48; i++) frame(1 / 120, false)
    const blades = hero.moon.halves
    const previous = blades.map((b) => b.edge.clone())
    const p = previous[0].clone()
    const speeds = [],
      distances = []
    g.press('e')
    const cast = g.action
    for (let i = 0; i < 300 && g.action; i++) {
      const before = g.time
      frame(1 / 120, false)
      const dt = g.time - before
      if (!dt) continue
      for (const [j, b] of blades.entries()) {
        speeds.push(b.edge.distanceTo(previous[j]) / dt)
        previous[j].copy(b.edge)
      }
      if (cast.t >= g.moves.e.hit[distances.length]) {
        let gap = Infinity
        for (const { mesh } of blades) {
          const points = mesh.geometry.attributes.position
          for (let i = 0; i < points.count; i++) {
            p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrix)
            gap = Math.min(gap, Math.hypot(p.x, p.z, Math.max(0, p.y - 2, -p.y)))
          }
        }
        distances.push(gap)
      }
    }
    speeds.sort((a, b) => a - b)
    return { peak: speeds.at(-1), p95: speeds[Math.floor(0.95 * speeds.length)], distances }
  })
  console.log('Orbit Breaker (m/s, m)', orbit)
  assert.ok(orbit.peak < 55 && orbit.p95 < 32, 'E rim speed')
  assert.equal(orbit.distances.length, 5)
  assert.ok(
    orbit.distances.every((d, i) => d < (i === 4 ? 0.3 : 0.05)),
    'E contact',
  )
} finally {
  await browser.close()
}
