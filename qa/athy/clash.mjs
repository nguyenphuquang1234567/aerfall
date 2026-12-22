import assert from 'node:assert/strict'
import { create } from './setup.mjs'
import { evade } from './controller.js'
// Use the movement sim to break the seals. Exercise the actual HUD pointer
// handler in both touch orientations and the canvas click on desktop.
for (const mode of ['mobile', 'vertical', 'mouse']) {
  const { p, b, errors, capture } = await create(mode !== 'mouse')
  try {
    if (mode === 'vertical') await p.setViewportSize({ width: 390, height: 844 })
    await p.click('#enter-rift')
    await p.evaluate('window.evade=' + evade.toString())
    const pre = await p.evaluate(() => {
      const { g, frame } = qa,
        f = g.field
      f.begin(g)
      f.oz = 0
      g.z = 7
      f.resolve(g)
      f.conduct(g, 'verdict')
      for (let j = 0; j < 1250 && f.cast.t < 16.59; j++) {
        const { x, z, stop } = evade(g)
        const r = Math.hypot(x, z)
        g.tick(1 / 60, r > stop ? x / r : 0, r > stop ? z / r : 0)
      }
      frame(1 / 120)
      return [f.cast.broken, f.cast.attempted || 0, document.querySelector('#athy-clash b').textContent]
    })
    assert.deepEqual(pre, [3, 0, 'Attack'])
    await capture(mode + '-clash')
    if (mode === 'mouse') await p.mouse.click(360, 260)
    else await p.tap('.skill.attack')
    const result = await p.evaluate(() => {
      const { g, frame } = qa,
        f = g.field
      for (let j = 0; j < 49; j++) frame(1 / 60, false)
      frame(0)
      return [f.life, f.cast.deflected, f.cast.saved]
    })
    console.log(mode, pre, result, errors)
    assert.equal(result[0], 18640)
    assert.ok(result[1] >= 16.5 && result[1] < 17.05)
    assert.equal(result[2], 5)
    await capture(mode + '-dawn')
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
