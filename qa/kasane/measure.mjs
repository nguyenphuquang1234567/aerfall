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
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=kasane')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const report = await page.evaluate(() => {
    qa.freeze()
    const { hero, state, frame } = qa
    const { left, right } = hero.twin
    const blades = [left, right]
    const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true)
    const v = left.tip.clone(),
      v2 = v.clone(),
      axis = v.clone(),
      rotation = hero.obj.quaternion.clone(),
      bind = blades.map((b) => b.socket.parent.rest.clone().invert()),
      points = []
    const pos = skin.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.055) points.push(i)
    // Socket distance is constant even with a folded wrist or open fingers.
    // Check the dressed fingertips in each blade's own grip coordinates.
    state.reset()
    for (let i = 0; i < 18; i++) frame(1 / 60, false)
    const fingertips = {}
    for (const { blade, socket } of blades) {
      const toBlade = blade.matrixWorld.clone().invert().multiply(skin.matrixWorld)
      for (let i = 0; i < pos.count; i++) {
        const bone = skin.skeleton.bones[skin.geometry.attributes.skinIndex.getX(i)].name
        if (!bone.startsWith(socket.parent.name) || !bone.endsWith('3')) continue
        skin.getVertexPosition(i, v).applyMatrix4(toBlade)
        if (Math.abs(v.y) < 0.075)
          fingertips[bone] = Math.min(fingertips[bone] ?? Infinity, Math.hypot(v.x, v.z) * 1000)
      }
    }
    let drift = 0,
      samples = 0,
      overflow = 0,
      invalid = 0
    const results = {},
      contacts = {}
    const hud = qa.effects.getObjectByName('Kasane')
    for (const hz of [30, 60, 120]) {
      for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r', 'dash', 'chain', 'run', 'runCut']) {
        state.reset()
        const { g } = qa
        for (let i = 0; i < 12; i++) frame(1 / 60, false)
        const d = (results[id] ??= {
          minY: 3,
          lowest: 3,
          peak: 0,
          speed: 0,
          drift: 0,
          wrist: 0,
          spread: 0,
          when: 0,
          slip: 0,
          total: 0,
        })
        const last = blades.map((b) => b.tip.clone())
        const feet = [hero.nodes.LeftFoot, hero.nodes.RightFoot]
        const prevFeet = feet.map((b) => b.getWorldPosition(v.clone()))
        const emit = g.emit
        let at = -1
        g.emit = (k, data) => {
          if (k === 'hit') at = data.i
          emit(k, data)
        }
        const running = id === 'run' || id === 'runCut'
        if (id === 'chain') g.press('attack')
        else if (running) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))
        else g.press(id)
        // A moving cut marks the target for two seconds after contact.
        const secs =
          id === 'chain' ? 3.2 : id === 'runCut' ? 3 : running ? 1.9 : g.moves[id].length + 0.63
        for (let i = 0; i < hz * secs; i++) {
          if (id === 'chain' && i > 0 && i % Math.round(0.29 * hz) === 0) g.press('attack')
          if (id === 'runCut' && i === Math.round(0.48 * hz)) g.press('attack')
          if (running && i === Math.round(1.25 * hz))
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))
          frame(1 / hz, false)
          const a = g.action
          d.spread = Math.max(d.spread, left.center.distanceTo(right.center))
          for (let j = 0; j < 2; j++) {
            const b = blades[j]
            const hand = b.socket.parent
            const palm = hand.getWorldPosition(v)
            const dist = Math.abs(palm.distanceTo(b.center) - b.socket.position.length() * 0.01)
            axis
              .set(j ? -1 : 1, 0, 0)
              .applyQuaternion(hand.getWorldQuaternion(rotation).multiply(bind[j]))
            const forearm = palm.sub(hand.parent.getWorldPosition(v2))
            d.wrist = Math.max(d.wrist, (axis.angleTo(forearm) * 180) / Math.PI)
            d.drift = Math.max(d.drift, dist)
            drift = Math.max(drift, dist)
            d.minY = Math.min(d.minY, b.tip.y, b.heel.y)
            const speed = last[j].distanceTo(b.tip) * hz
            if (speed > d.speed) {
              d.speed = speed
              d.when = [hz, a?.id, a?.t, j]
            }
            last[j].copy(b.tip)
            if (at >= 0 && a && id !== 'chain' && hz === 60) {
              const hand = g.moves[a.id].hands[at]
              if (hand === 0 || hand === (j ? 1 : -1)) {
                const touch = Math.hypot(b.tip.x, b.tip.z)
                contacts[id + at + (j ? 'R' : 'L')] = [touch, b.tip.y].map((x) => +x.toFixed(3))
              }
            }
            feet[j].getWorldPosition(v)
            if (v.y < 0.18 && prevFeet[j].y < 0.18) {
              const slip = v.distanceTo(prevFeet[j])
              d.total++
              if (slip * hz > 1.55) d.slip++
            }
            prevFeet[j].copy(v)
          }
          at = -1
          for (const m of hud.children)
            if (m.visible) {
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
    frame(0.02)
    return {
      samples,
      drift,
      results,
      overflow,
      invalid,
      contacts,
      fingertips,
      sole: points.length,
      final: qa.pipe.stats.fx,
    }
  })
  fs.mkdirSync('work/record/kasane', { recursive: true })
  fs.writeFileSync('work/record/kasane/rig.json', JSON.stringify(report, null, 2))
  console.log(report.samples, report.drift, report.overflow, report.invalid, report.sole, report.final)
  for (const [k, d] of Object.entries(report.results))
    console.log(
      k,
      ...[d.minY, d.lowest, d.peak, d.speed, d.slip / d.total].map((x) => x.toFixed(3)),
      d.when,
    )
  console.log(report.contacts)
  console.log('Fingertip radii (mm)', report.fingertips)
  assert.equal(Object.keys(report.fingertips).length, 10)
  for (const [name, radius] of Object.entries(report.fingertips))
    assert(radius > 14 && radius < 18, name + ' grip at ' + radius + ' mm')
  assert.deepEqual(errors, [])
  assert.equal(report.overflow + report.invalid, 0)
  assert(report.drift < 1e-5)
  assert(report.sole > 0)
  assert(report.results.run.spread < 0.85, 'keep both grips close to the hips')
  for (const [id, d] of Object.entries(report.results)) {
    assert(d.wrist < (id === 'run' ? 17 : 33), id + ' wrist at ' + d.wrist + ' degrees')
    assert(d.lowest > -0.005 && d.lowest < 0.03, id + ' ground clearance')
    assert(d.minY > 0.02, id + ' blade through floor')
  }
  assert.equal(report.final, 0)
} finally {
  await browser.close()
}
