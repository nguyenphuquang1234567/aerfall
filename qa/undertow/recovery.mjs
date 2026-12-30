import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 675 } })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
  })
  await p.goto((process.env.BASE || 'http://127.0.0.1:5358/') + '?style=undertow&qa')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.keyboard.press('r')
  await p.waitForFunction(() => qa.hero.undertow.anchor.visible && qa.g.action.t > 1.4)
  await p.keyboard.press('Escape')
  await p.waitForFunction(() => qa.state.paused && qa.sfx.ctx.state === 'suspended')
  const at = await p.evaluate(() => qa.g.action.t)
  await p.waitForTimeout(250)
  assert.equal(await p.evaluate(() => qa.g.action.t), at)
  await p.click('#reset')
  await p.waitForFunction(() => !qa.g.action && qa.pipe.stats.fx === 0 && qa.sfx.ctx.state === 'running')
  assert.equal(await p.evaluate(() => qa.hero.undertow.anchor.visible), false)
  const passes = await p.evaluate(() => {
    qa.freeze()
    const { state, frame, hero, pipe } = qa
    const report = []
    for (let i = 0; i < 4; i++) {
      state.reset()
      frame(1 / 60)
      const g = qa.g
      for (const key of ['q', 'e', 'f', 'r']) {
        g.press(key)
        for (let n = 0; g.action && n < 370; n++) frame(1 / 60, n % 8 === 0)
        frame(1 / 60)
        if (g.action || pipe.stats.fx || hero.undertow.anchor.visible)
          throw Error('Effect did not release after ' + key)
      }
      report.push([g.total, pipe.stats.geo, pipe.stats.textures])
      g.switchKit()
      frame(0.016)
      if (hero.undertow.gun.visible || hero.undertow.blade.visible)
        throw Error('Equipment survived a swap')
      g.selectKit('undertow')
      frame(0.016)
    }
    return report
  })
  console.log('Pause, reset, switch and replay', passes)
  assert.deepEqual(errors, [])
  assert.ok(passes.every((p) => p[0] === 25343))
  assert.deepEqual(passes[1], passes[3])
} finally {
  await browser.close()
}
