import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { kits } from '../src/combat.js'

const touch = !!process.env.TOUCH
const out = 'work/record/skyweaver/' + (process.argv[2] || (touch ? 'touch' : 'desktop'))
fs.mkdirSync(out, { recursive: true })
const errors = []
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1152, height: 648 },
    hasTouch: touch,
    isMobile: touch,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID/.test(m.text())) errors.push(m.text().slice(0, 240))
  })
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=viridia')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate((off) => {
    if (off) qa.pipe.bloom.value = 0
    // Identify the actual rendered batches by shader, instance count and drawing order.
    window.skyMeshes = [
      [1, 33, 3],
      [2, 7, 4],
      [2, 82, 5],
      [2, 13, 4],
    ].map(([mode, count, order]) => {
      const matches = qa.effects.children.filter(
        (o) => o.material?.defines?.MODE === mode && o.count === count && o.renderOrder === order,
      )
      if (matches.length !== 1) throw Error('Ambiguous Skyweaver batch ' + count)
      return matches[0]
    })
  }, !!process.env.NOBLOOM)
  // Live input on a fresh non-Skyweaver character, before the first swap.
  if (touch) await page.tap('.skill.r')
  else await page.keyboard.press('r')
  for (const at of [0.4, 1.42, 2.41, 4.61]) {
    await page.waitForFunction((t) => qa.g.action?.t >= t, at, { timeout: 5000 })
    await page.screenshot({ path: out + '/viridia-' + at + '.jpg', quality: 90 })
  }
  await page.waitForFunction(() => !qa.g.action)
  const results = await page.evaluate((kits) => {
    qa.freeze()
    const rows = []
    for (const kit of kits) {
      const row = { kit }
      for (const [key, t, slot] of [
        ['attack', 0.18],
        ['q', 0.29],
        ['e', 0.69, 0],
        ['f', 0.58, 1],
        ['r', 1.42, 2],
        ['dash', 0.19, 3],
      ]) {
        qa.state.reset()
        qa.g.selectKit(kit)
        qa.g.press(key)
        const a = qa.g.action
        if (!a || a.id !== (key === 'attack' ? 'a' : key)) throw Error(kit + ' failed to start ' + key)
        for (let i = 0; i < 120 && a.t < t && qa.g.action === a; i++) qa.frame(1 / 60, false)
        if (a.t < t) throw Error(kit + ' ended early ' + key)
        row[key] = slot == null ? !!a.swing0 : skyMeshes[slot].visible
      }
      rows.push(row)
    }
    qa.state.reset()
    qa.g.selectKit('skyweaver')
    qa.g.press('f')
    for (let i = 0; i < 35; i++) qa.frame(1 / 60, false)
    qa.g.press('swap')
    for (let i = 0; i < 140 && qa.g.kit === 'skyweaver'; i++) qa.frame(1 / 60, false)
    return { rows, swapped: qa.g.kit, lingering: skyMeshes.some((o) => o.visible) }
  }, kits)
  console.table(results.rows)
  console.log('queued swap', results.swapped, 'lingering', results.lingering, 'errors', errors)
  fs.writeFileSync(out + '/check.json', JSON.stringify({ ...results, errors }, null, 2))
  assert.deepEqual(errors, [])
  assert.notEqual(results.swapped, 'skyweaver')
  assert.equal(results.lingering, false)
  for (const { kit, dash, ...moves } of results.rows) {
    for (const [key, active] of Object.entries(moves))
      assert.equal(active, kit === 'skyweaver', kit + ' ' + key)
    assert.equal(dash, !['vela', 'kasane'].includes(kit), kit + ' dash')
  }
} finally {
  await browser.close()
}
