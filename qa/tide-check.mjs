import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const viridia = process.argv.includes('--viridia')
const vesper = process.argv.includes('--vesper')
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1200, height: 675 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500))
    })
    await page.goto(
      'http://127.0.0.1:5177/?style=' + (viridia ? 'viridia' : vesper ? 'vesper' : 'tideglass'),
    )
    await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
    const stats = await page.evaluate(() => {
      const { hero, pipe, scene, sfx } = qa
      const vesper = qa.g.vesper,
        viridia = qa.g.viridia,
        prop = viridia ? hero.viridia : vesper ? hero.vesper : hero.tide
      const stats = { count: 0, collar: 0, fx: 0, cues: [], contacts: 0 }
      const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true)
      const p = hero.obj.position.clone(),
        q = p.clone(),
        b = p.clone(),
        v = p.clone(),
        top = p.clone()
      const tail = scene.getObjectByName('ScarfTail1')
      const play = sfx.play.bind(sfx)
      sfx.play = function (key, ...args) {
        if (!sfx.buffers[key]) throw Error('Missing ' + key)
        if (key === (viridia ? 'sap' : vesper ? 'snap' : 'foam')) stats.contacts++
        if (!stats.cues.includes(key)) stats.cues.push(key)
        return play(key, ...args)
      }
      for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r', 'dash']) {
        qa.sample('', 0)
        const { g } = qa
        g.z = 1.33
        g.x = 0
        g.yaw = Math.PI
        for (let i = 0; i < 18; i++) qa.frame(1 / 60, false)
        g.press(id)
        for (let n = 0; n < 390 && g.action; n++) {
          qa.frame(1 / 60, n % 12 === 0)
          const a = tail.geometry.attributes.position
          skin.getVertexPosition(23402, p).applyMatrix4(skin.matrixWorld)
          skin.getVertexPosition(23540, q).applyMatrix4(skin.matrixWorld)
          top.fromBufferAttribute(a, 0).lerp(v.fromBufferAttribute(a, 8), 0.5)
          stats.collar = Math.max(stats.collar, top.distanceTo(b.lerpVectors(p, q, 0.12)))
          stats.count++
          stats.fx = Math.max(stats.fx, pipe.stats.fx)
          if (
            !prop.focus.visible ||
            hero.blade.sword.parent.visible ||
            !prop.focus.matrixWorld.elements.every(Number.isFinite)
          )
            throw Error('prop state')
          if (!qa.camera.matrixWorld.elements.every(Number.isFinite)) throw Error('camera')
        }
        if (g.action) throw Error('action stuck')
      }
      qa.sample('', 0)
      if (pipe.stats.fx !== 0) throw Error('effect did not reset')
      return stats
    })
    console.log(mobile ? 'touch' : 'desktop', stats)
    assert(stats.collar < 0.0001)
    assert.equal(stats.contacts, viridia ? 15 : vesper ? 21 : 19)
    assert(stats.fx <= (mobile ? 20 : 45))
    for (const [tag, id, t] of [
      ['raw', 'r', 2.59],
      ['reduced', 'r', 2.54],
      [viridia ? 'molt' : vesper ? 'storm' : 'beam', 'f', 1.08],
    ]) {
      await page.evaluate(
        ([tag, id, t]) => {
          qa.cam.reduce(tag === 'reduced')
          qa.pipe.reduce(tag === 'reduced')
          qa.pipe.bloom.value = tag === 'raw' ? 0 : 1
          qa.sample(id, t)
        },
        [tag, id, t],
      )
      await page.waitForTimeout(117)
      await page.screenshot({
        path:
          (viridia ? 'qa/viridia-' : vesper ? 'qa/vesper-' : 'qa/tide-') +
          tag +
          (mobile ? '-touch' : '') +
          '.jpg',
        quality: 94,
      })
    }
    await page.close()
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.equal(errors.length, 0)
}
