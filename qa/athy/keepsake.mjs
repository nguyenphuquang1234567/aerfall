import assert from 'node:assert/strict'
import { create } from './setup.mjs'
import { evade } from './controller.js'
import { clips } from '../../src/athy/duel.js'
for (const mode of ['desktop', 'touch', 'portrait']) {
  const { p, b, errors, capture } = await create(mode !== 'desktop')
  try {
    if (mode === 'portrait') await p.setViewportSize({ width: 390, height: 844 })
    const click = (s) => (mode === 'desktop' ? p.click(s) : p.tap(s))
    await click('#hard')
    assert.match(p.url(), /difficulty=hard/)
    await p.evaluate(() => qa.frame(0))
    await capture('hard/' + mode + '-menu')
    await click('#enter-rift')
    await p.evaluate('window.evade=' + evade.toString())
    await p.waitForFunction(
      (names) => names.every((k) => qa.sfx.buffers[k]?.numberOfChannels === 2),
      clips,
    )
    await p.evaluate((mode) => {
      qa.pipe.bloom.value = mode === 'touch' ? 0 : 1
      qa.cam.reduce(mode === 'portrait')
      qa.pipe.reduce(mode === 'portrait')
      qa.input.read = () => {
        if (!qa.g.field.cast) return [0, 0, false]
        const { x, z, stop } = evade(qa.g)
        const d = Math.hypot(x, z)
        return d > stop ? [x / d, z / d, false] : [0, 0, false]
      }
    }, mode)
    for (const [id, times] of Object.entries({
      waltz: [0.6, 1.34, 1.48, 3.46, 4.97, 5.17, 5.85],
      swan: [
        0.94, 2.48, 4.97, 5.21, 6.39, 7.69, 8.52, 9.65, 10.56, 12.07, 13.87, 14.11, 14.22, 14.53, 15.82,
        16.94,
      ],
    })) {
      await p.evaluate((id) => {
        qa.state.reset()
        const { g, frame } = qa,
          f = g.field
        if (!g.hard) throw Error('lost difficulty')
        f.begin(g)
        f.oz = 0
        g.z = 7
        f.resolve(g)
        frame(1 / 60, false)
        f.conduct(g, id)
        window.move = f.cast
      }, id)
      for (const t of times) {
        const r = await p.evaluate((t) => {
          const { frame, camera, pipe, g } = qa
          for (let i = 0; i < 1300 && move.t < t - 1e-5; i++) frame(1 / 60, false)
          frame(0)
          const foot = camera.position.clone().set(g.x, 0.12, g.z).project(camera)
          const plane = qa.effects.getObjectByName('Court warning')
          let err = 0
          if (move.id === 'swan' && move.fired >= 3 && move.fired < 6) {
            const target = move.spots[5 - move.fired]
            const { x, z } = target
            const u = plane.material.uniforms.origin.value
            err = Math.hypot(u.x - x, u.y - z)
          }
          return {
            life: g.field.life,
            px: foot.x,
            py: foot.y,
            cue: g.field.cueing,
            end: move.fired === move.beats.length,
            err,
            mode: plane.material.uniforms.mode.value,
            stats: pipe.stats,
          }
        }, t)
        assert.equal(r.life, 18640)
        assert.ok(r.err < 0.00001)
        if (!r.cue && !r.end)
          assert.ok(Math.max(Math.abs(r.px), Math.abs(r.py)) < 0.92, JSON.stringify([mode, t, r]))
        await capture('hard/' + mode + '-' + id + t)
      }
      console.log(
        mode,
        id,
        await p.evaluate(() => [move.saved, move.spots.length, qa.pipe.bloom.value, qa.cam.reduced]),
      )
    }
    const status = await p.evaluate(() => {
      qa.state.reset()
      const { g, frame, sfx, pipe, input, scene } = qa,
        f = g.field
      f.begin(g)
      f.conduct(g, 'swan')
      f.life = 90000
      for (let j = 0; j < 960 && f.cast.t < 14.08; j++) frame(1 / 60, false)
      const quiet = sfx.quiet,
        before = f.cast.t
      input.pause(true)
      frame(1 / 30)
      const after = f.cast.t
      input.pause(false)
      qa.state.reset()
      frame(1 / 60)
      let lit = 0
      scene.traverseVisible((o) => {
        if (o.isPointLight && o.intensity > 0) lit++
      })
      return [quiet, before === after, sfx.quiet, !!sfx.story, pipe.stats.fx, lit]
    })
    console.log('reset', status)
    assert.deepEqual(status, [true, true, false, false, 0, 0])
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
