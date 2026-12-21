import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 480))
})
try {
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=vela')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const report = await page.evaluate(() => {
    qa.freeze()
    const { hero, state, frame } = qa
    const { left, right, grip, pinch, top, bottom, nock, body } = hero.bow
    const hands = [left, right],
      targets = [grip, pinch],
      tips = [top, bottom]
    const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true)
    const v = top.clone(),
      v2 = v.clone(),
      points = []
    const pos = skin.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.055) points.push(i)
    let drift = 0,
      samples = 0,
      overflow = 0,
      invalid = 0
    const results = {},
      contacts = { draws: 0, error: 0, tipErrors: [] }
    // Locate both actual string fittings on the imported mesh at rest and full draw.
    for (const f of [0, 1]) {
      body.morphTargetInfluences[0] = f
      for (const sign of [-1, 1]) {
        v.set(0, sign * (0.8 - 0.044 * f), -0.246 - 0.096 * f)
        let nearest = Infinity
        for (let j = 0; j < body.geometry.attributes.position.count; j++) {
          nearest = Math.min(nearest, body.getVertexPosition(j, v2).distanceTo(v))
        }
        contacts.tipErrors.push(nearest)
      }
    }
    body.morphTargetInfluences[0] = 0
    const hud = qa.effects.getObjectByName('Vela')
    for (const hz of [30, 60, 120]) {
      for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r', 'dash', 'chain', 'run']) {
        state.reset()
        const { g } = qa
        for (let i = 0; i < 12; i++) frame(1 / 60, false)
        const d = (results[id] ??= {
          minY: 3,
          lowest: 3,
          peak: 0,
          speed: 0,
          drift: 0,
          when: 0,
          slip: 0,
          total: 0,
        })
        const last = tips.map((t) => t.clone())
        const feet = [hero.nodes.LeftFoot, hero.nodes.RightFoot]
        const prevFeet = feet.map((b) => b.getWorldPosition(v.clone()))
        if (id === 'chain') g.press('attack')
        else if (id === 'run') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))
        else g.press(id)
        const secs = id === 'chain' ? 3.2 : id === 'run' ? 1.9 : g.moves[id].length + 0.63
        for (let i = 0; i < hz * secs; i++) {
          if (id === 'chain' && i > 0 && i % Math.round(0.29 * hz) === 0) g.press('attack')
          if (id === 'run' && i === Math.round(1.25 * hz))
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))
          frame(1 / hz, false)
          const a = g.action
          for (let j = 0; j < 2; j++) {
            const b = hands[j]
            const palm = b.socket.parent.getWorldPosition(v)
            const dist = Math.abs(palm.distanceTo(targets[j]) - b.socket.position.length() * 0.01)
            d.drift = Math.max(d.drift, dist)
            drift = Math.max(drift, dist)
            d.minY = Math.min(d.minY, tips[j].y)
            const speed = last[j].distanceTo(tips[j]) * hz
            if (speed > d.speed) {
              d.speed = speed
              d.when = [hz, a?.id, a?.t, j]
            }
            last[j].copy(tips[j])
            feet[j].getWorldPosition(v)
            if (v.y < 0.18 && prevFeet[j].y < 0.18) {
              const slip = v.distanceTo(prevFeet[j])
              d.total++
              if (slip * hz > 1.55) d.slip++
            }
            prevFeet[j].copy(v)
          }
          if (hero.bow.hook > 0.99999) {
            contacts.draws++
            contacts.error = Math.max(contacts.error, nock.distanceTo(pinch))
          }
          for (const m of hud.children)
            if (m.visible && m.isMesh) {
              const n = m.geometry.drawRange.count,
                attr = m.geometry.attributes.position
              if (n > attr.count) overflow++
              for (let k = 0; k < n * 3; k++) if (!Number.isFinite(attr.array[k])) invalid++
            }
          if (hz === 60) {
            let low = 10
            for (let k = 0; k < points.length; k += 3) {
              skin.getVertexPosition(points[k], v2).applyMatrix4(skin.matrixWorld)
              low = Math.min(low, v2.y)
            }
            d.lowest = Math.min(d.lowest, low)
            d.peak = Math.max(d.peak, low)
          }
          samples++
        }
      }
    }
    state.reset()
    for (let i = 0; i < 24; i++) frame(1 / 60, false)
    frame(0)
    const idle = qa.pipe.stats.fx
    qa.g.press('swap')
    frame(0.02)
    return {
      samples,
      idle,
      drift,
      results,
      overflow,
      invalid,
      contacts,
      sole: points.length,
      final: qa.pipe.stats.fx,
    }
  })
  fs.mkdirSync('work/record/vela', { recursive: true })
  fs.writeFileSync('work/record/vela/rig.json', JSON.stringify(report, null, 2))
  console.log(report.samples, report.drift, report.overflow, report.invalid, report.sole, report.final)
  for (const [k, d] of Object.entries(report.results))
    console.log(
      k,
      ...[d.minY, d.lowest, d.peak, d.speed, d.slip / d.total].map((x) => x.toFixed(3)),
      d.when,
    )
  console.log(report.contacts)
  assert.deepEqual(errors, [])
  assert.equal(report.overflow + report.invalid, 0)
  assert(report.drift < 1e-5)
  assert(report.sole > 0)
  for (const [id, d] of Object.entries(report.results)) {
    assert(d.lowest > -0.005 && d.lowest < 0.03, id + ' ground clearance')
    assert(d.minY > 0.02, id + ' limb through floor')
  }
  assert(report.contacts.draws > 0 && report.contacts.error < 0.0001)
  assert(Math.max(...report.contacts.tipErrors) < 0.007)
  assert.equal(report.idle, 1)
  assert.equal(report.final, 0)
} finally {
  await browser.close()
}
