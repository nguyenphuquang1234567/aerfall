import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=expeditions')
  await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
  await page.keyboard.press('m')
  const data = await page.evaluate(() => {
    qa.freeze()
    qa.input.release()
    const { g } = qa,
      f = g.field
    f.enemies = []
    f.events = []
    f.hazards = []
    f.nextEvent = f.nextBoss = Infinity
    const trees = f.solids.filter((o) => o.kind === 'tree')
    const found = new Set()
    // Check actual uploaded instances after moving the camera through every grove.
    for (const trunk of trees) {
      const q = { x: trunk.x, z: trunk.z + 4.2 }
      f.travel(g, q)
      qa.frame(0)
      qa.scene.traverseVisible((m) => {
        if (!m.name.startsWith('Habitat.tree')) return
        for (let i = 0; i < m.count; i++) {
          const a = m.instanceMatrix.array,
            x = a[i * 16 + 12],
            z = a[i * 16 + 14]
          const o = trees.find((v) => Math.abs(v.x - x) < 0.00002 && Math.abs(v.z - z) < 0.00002)
          if (!o) throw Error('Missing trunk at ' + [x, z])
          found.add(o)
        }
      })
      if (found.size === trees.length) break
    }
    const clear = trees.filter(
      (o) =>
        o.h > 7 &&
        f.solids.every(
          (p) =>
            p === o ||
            p.kind === 'branch' ||
            Math.hypot(o.x - p.x, Math.max(o.z - p.z, 0, p.z - o.z - 6)) > p.r + 1,
        ),
    )
    window.oak = clear.sort((a, b) => Math.hypot(a.x, a.z - 115) - Math.hypot(b.x, b.z - 115))[0]
    return { trees: trees.length, verified: found.size, oak }
  })
  console.log(data)
  assert.equal(data.trees, data.verified)
  assert.ok(data.trees > 50)
  fs.mkdirSync('work/record/artpass/after', { recursive: true })
  for (const dash of [false, true]) {
    await page.evaluate((dash) => {
      const { g } = qa,
        f = g.field
      f.travel(g, { x: oak.x, z: oak.z + (dash ? 2.65 : 5.36) })
      qa.frame(0)
    }, dash)
    await page.keyboard.down('w')
    if (dash) await page.keyboard.press('Space')
    const result = await page.evaluate((dash) => {
      const { g } = qa,
        f = g.field
      let clearance = Infinity,
        minZ = Infinity,
        action
      const hz = dash ? 20 : 60
      for (let i = 0; i < hz * 1.1; i++) {
        qa.frame(1 / hz, false)
        if (g.action) action = g.action.id
        clearance = Math.min(clearance, Math.hypot(f.x - oak.x, f.z - oak.z) - oak.r - 0.36)
        minZ = Math.min(minZ, f.z - oak.z)
      }
      qa.frame(0)
      return { action, clearance, minZ, x: f.x, z: f.z }
    }, dash)
    await page.keyboard.up('w')
    console.log({ dash, ...result })
    if (dash) assert.equal(result.action, 'dash')
    assert.ok(result.clearance >= -0.0001 && result.clearance < 0.18)
    assert.ok(result.minZ > 0)
    if (dash) {
      await page.evaluate(() => {
        qa.cam.orbit(310, 4)
        qa.frame(0)
      })
      await page.screenshot({ path: 'work/record/artpass/after/trunk.jpg', quality: 96 })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
