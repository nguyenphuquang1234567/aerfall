import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'work/record/beauty/'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 880, height: 660 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  await page.goto('http://127.0.0.1:5177/?mode=rift')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(() => {
    qa.freeze()
    document.querySelector('#hud').hidden = true
    qa.state.reset()
    qa.frame(0.36, false)
  })
  for (const [name, a, d, y] of [
    ['Face', 0, 0.51, 0.089],
    ['Face', 0.88, 0.62, 0.094],
    ['Face', -1.33, 0.52, 0.055],
    ['RightGlove', 0.17, 0.39, 0.045],
    ['LeftGlove', -0.49, 0.39, 0.045],
  ]) {
    await page.evaluate(
      ([name, a, d, y]) => {
        const { scene, g, camera, pipe } = qa
        const boss = scene.getObjectByName('Ilyra')
        const face = name === 'Face'
        const obj = boss.getObjectByName(face ? 'Head' : name)
        const focus = obj.localToWorld(obj.position.clone().set(0, y, face ? 0.05 : 0))
        if (face) obj.getWorldPosition(focus).add(obj.position.clone().set(0, y, 0.036))
        camera.position.copy(focus)
        camera.position.x += d * Math.sin(a)
        camera.position.z += d * Math.cos(a)
        camera.fov = 31
        camera.lookAt(focus)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.draw(0.01, g)
      },
      [name, a, d, y],
    )
    await page.screenshot({ path: dir + name + a + '.png' })
  }
  const results = await page.evaluate(() => {
    const { scene, state, frame } = qa
    const obj = scene.getObjectByName('Ilyra')
    const out = {}
    for (const key of ['reprise', 'strings', 'keys', 'surge', 'cathedral', 'lastBow']) {
      state.reset()
      const g = qa.g,
        f = g.field
      f.begin(g)
      g.z = 7
      f.oz = 0
      f.resolve(g)
      f.conduct(g, key)
      const sides = ['Left', 'Right'].map((side) => {
        const hand = obj.getObjectByName(side + 'Glove')
        const fan = obj.getObjectByName(side + 'Fan')
        const end = obj.getObjectByName(side + 'Hand')
        return {
          s: side === 'Left' ? 1 : -1,
          hand,
          fan,
          end,
          q: hand.quaternion.clone(),
          prev: fan.quaternion.clone(),
          point: hand.position.clone(),
          cent: hand.position.clone(),
        }
      })
      const stats = { errorMM: 0, pinErrorMM: 0, axisErrorMM: 0, handDeg: 0, fanDeg: 0, frame: 0 }
      const n = Math.floor(f.cast.length * 60)
      for (let j = 0; j < n; j++) {
        frame(1 / 60, false)
        for (const { s, hand, fan, end, q, prev, point, cent } of sides) {
          end.getWorldPosition(point)
          hand.getWorldPosition(cent)
          stats.errorMM = Math.max(stats.errorMM, point.distanceTo(cent) * 1000)
          hand.localToWorld(cent.set(0, 0.075, 0.004))
          fan.localToWorld(point.set(0, -0.048 / 0.83, 0))
          stats.pinErrorMM = Math.max(stats.pinErrorMM, point.distanceTo(cent) * 1000)
          // Check another point 48 mm up the handle. One point alone would
          // miss a handle rotating through the knuckles about the palm.
          hand.localToWorld(
            cent.set(-s * 0.048 * Math.sqrt(1 - 0.36 * 0.36), 0.075 + 0.048 * 0.36, 0.004),
          )
          fan.getWorldPosition(point)
          stats.axisErrorMM = Math.max(stats.axisErrorMM, point.distanceTo(cent) * 1000)
          if (j) {
            stats.handDeg = Math.max(stats.handDeg, (q.angleTo(hand.quaternion) * 180) / Math.PI)
            const delta = (prev.angleTo(fan.quaternion) * 180) / Math.PI
            if (delta > stats.fanDeg) {
              stats.fanDeg = delta
              stats.frame = j
            }
          }
          q.copy(hand.quaternion)
          prev.copy(fan.quaternion)
        }
      }
      out[key] = stats
    }
    return out
  })
  assert.deepEqual(errors, [])
  console.table(results)
  for (const r of Object.values(results)) {
    assert.ok(r.errorMM < 0.01 && r.pinErrorMM < 0.01 && r.axisErrorMM < 0.01)
    assert.ok(r.handDeg < 27 && r.fanDeg < 38)
  }
} finally {
  await b.close()
}
