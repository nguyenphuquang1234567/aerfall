import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const folder = 'work/record/cinder'
fs.mkdirSync(folder, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
try {
  for (const touch of [false, true]) {
    const page = await b.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
    })
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text().slice(0, 420))
        errors.push(m.text().slice(0, 420))
      }
    })
    await page.goto('http://127.0.0.1:5177/?style=cindermaw')
    await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
    const stats = await page.evaluate(async () => {
      const { hero, sfx } = qa,
        { hands } = hero.cinder
      await sfx.ctx.resume()
      sfx.unlock()
      qa.sample('', 0)
      const g = qa.g,
        cues = [],
        result = { contacts: 0, drift: 0, fx: 0, steps: 0, min: {}, floor: 99, misaligned: 0 }
      const real = sfx.play.bind(sfx)
      sfx.play = (k, ...args) => {
        if (k === 'c_punch') result.contacts++
        if (k.startsWith('c_')) {
          if (!sfx.buffers[k]) throw Error(k)
          cues.push(k)
        }
        return real(k, ...args)
      }
      const p = hero.obj.position.clone(),
        w = p.clone(),
        d = p.clone(),
        t = p.clone()
      for (const id of ['q', 'a', 'b', 'c', 'e', 'f', 'r', 'dash']) {
        g.press(id)
        if (!g.action) throw Error('failed to begin ' + id)
        const starts = g.action
        let min = 99
        while (g.action && result.steps < 1500) {
          qa.frame(1 / 60, result.steps % 3 === 0)
          result.steps++
          result.fx = Math.max(result.fx, qa.pipe.stats.fx)
          if (!Number.isFinite(qa.camera.position.length())) throw Error('camera')
          for (const { glove, wrist, fore } of hands) {
            if (!glove.visible) throw Error('missing gauntlet')
            w.setFromMatrixPosition(wrist.matrixWorld)
            d.subVectors(w, p.setFromMatrixPosition(fore.matrixWorld)).normalize()
            t.set(0, 0, 1).applyQuaternion(glove.quaternion)
            result.misaligned = Math.max(result.misaligned, t.distanceTo(d))
            result.drift = Math.max(result.drift, w.addScaledVector(d, 0.061).distanceTo(glove.position))
            if ((id === 'f' || id === 'r') && glove.position.y < 0.5) {
              const points = glove.geometry.attributes.position
              for (let i = 0; i < points.count; i++) {
                p.fromBufferAttribute(points, i)
                  .multiplyScalar(glove.scale.x)
                  .applyQuaternion(glove.quaternion)
                  .add(glove.position)
                result.floor = Math.min(result.floor, p.y)
              }
            }
          }
          const gap = hands[0].glove.position.distanceTo(hands[1].glove.position)
          if (gap < min) {
            min = gap
            result.min[id] = [gap.toFixed(3), starts.t.toFixed(3)]
          }
        }
      }
      result.unique = [...new Set(cues)].length
      result.hits = g.hits
      result.total = g.total
      g.press('swap')
      qa.frame(0.016)
      result.hidden = hands.every((h) => !h.glove.visible)
      return result
    })
    console.log({ touch, ...stats })
    assert.equal(stats.unique, 11)
    assert.equal(stats.contacts, 15)
    assert.equal(stats.hidden, true)
    assert.ok(stats.floor >= -0.008 && stats.floor < 0.035)
    for (const [id, [gap]] of Object.entries(stats.min))
      assert.ok(+gap > 0.32, id + ' gauntlets too close')
    assert.ok(stats.drift < 0.00001 && stats.misaligned < 0.0001)
    assert.ok(stats.fx <= (touch ? 20 : 45))
    await page.evaluate(() => {
      qa.freeze()
      for (let i = 0; i < qa.g.kits.length - 1; i++) qa.g.press('swap')
      qa.pipe.bloom.value = 0
      qa.cam.reduce(true)
      qa.pipe.reduce(true)
      qa.sample('r', 1.68)
      if (qa.cam.reverseAngle) throw Error('reverse angle in reduced mode')
    })
    await page.waitForTimeout(230)
    await page.screenshot({ path: folder + '/raw-' + touch + '.jpg' })
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
