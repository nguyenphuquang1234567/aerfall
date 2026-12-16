import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const folder = 'work/record/yozora'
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
    await page.goto('http://127.0.0.1:5177/?style=yozora')
    await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
    const stats = await page.evaluate(async () => {
      const { hero, sfx, effects } = qa
      await sfx.ctx.resume()
      sfx.unlock()
      qa.sample('', 0)
      const g = qa.g,
        cues = new Set(),
        tails = effects.getObjectByName('Yozora.Spirit tails')
      let fx = 0,
        steps = 0,
        contacts = 0
      const shrineSounds = []
      const real = sfx.play.bind(sfx)
      sfx.play = (k, ...args) => {
        if (k.startsWith('y_')) {
          if (!sfx.buffers[k]) throw Error('missing ' + k)
          if (g.action?.id === 'e') {
            shrineSounds.push(k)
            if (k === 'y_seal' || k === 'y_discharge') contacts++
          } else if (k === 'y_snap') contacts++
          cues.add(k)
        }
        return real(k, ...args)
      }
      const counts = {},
        pulses = []
      const gate = effects.getObjectByName('Yozora.Thunder Shrine')
      const storm = effects.getObjectByName('Yozora.Lightning leaders')
      const veins = effects.getObjectByName('Yozora.Return stroke')
      const slate = effects.getObjectByName('Yozora.Shattered slate')
      const sweeps = effects.getObjectByName('Yozora.Tail sweeps')
      const paws = effects.getObjectByName('Yozora.Stockings')
      const idle = qa.pipe.stats.fx
      for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r', 'dash']) {
        g.press(id)
        if (!g.action) throw Error(id)
        let seen = 0
        while (g.action && steps < 1500) {
          qa.frame(1 / 60, steps++ % 4 === 0)
          if (
            !hero.yozora.focus.visible ||
            !Number.isFinite(qa.camera.position.length() + hero.yozora.point.length())
          )
            throw Error('lantern or camera')
          if (id === 'e' || id === 'r') {
            const bits = g.action?.confirmed || 0
            if (bits > seen) {
              const i = Math.floor(Math.log2(bits))
              if (id === 'e') {
                if (!gate.visible || (i === 1 && !storm.visible)) throw Error('gate or discharge missing')
                if (veins.visible !== (i === 1) || slate.visible !== (i === 1))
                  throw Error('ground strike out of sync')
                if (Math.abs(gate.instanceMatrix.array[13]) > 0.064) throw Error('gate above ground')
              } else if (i < 3) {
                const { originAge, strikeData } = sweeps.geometry.attributes
                let rays = 0
                for (let j = 0; j < sweeps.count; j++) {
                  if (strikeData.getX(j) === i && Math.abs(originAge.getW(j)) <= 1 / 60) rays++
                }
                if (!sweeps.visible || rays !== 3 || !originAge.array.every(Number.isFinite))
                  throw Error('missing tail triplet')
              }
              if (id === 'r' && i === 3) {
                if (
                  !effects.getObjectByName('Yozora.Fire plumes').visible ||
                  !effects.getObjectByName('Yozora.Storm branches').visible
                )
                  throw Error('late finishing burst')
                const point = paws.position.clone()
                const transform = paws.matrix.clone()
                const verts = paws.geometry.attributes.position
                for (const leg of [1, 3]) {
                  paws.getMatrixAt(leg, transform)
                  let bottom = Infinity
                  for (let j = 0; j < verts.count; j++)
                    bottom = Math.min(
                      bottom,
                      point.fromBufferAttribute(verts, j).applyMatrix4(transform).y,
                    )
                  if (!(bottom >= 0 && bottom < 0.05)) throw Error('paw contact ' + bottom)
                }
              }
              pulses.push(id + i)
              seen = bits
            }
          }
          if (tails.visible) counts[id] = Math.max(counts[id] || 0, tails.count)
          fx = Math.max(fx, qa.pipe.stats.fx)
          for (const o of effects.children) {
            if (o.visible && o.name.startsWith('Yozora.') && o.isInstancedMesh) {
              if (o.count > o.instanceMatrix.count || !o.instanceMatrix.array.every(Number.isFinite))
                throw Error(o.name)
            }
          }
        }
        if (
          tails.visible ||
          gate.visible ||
          storm.visible ||
          sweeps.visible ||
          veins.visible ||
          slate.visible
        )
          throw Error('lingering spell')
      }
      g.press('swap')
      qa.frame(1 / 60)
      if (hero.yozora.focus.visible || g.kit !== 'cindermaw') throw Error('swap')
      return {
        fx,
        idle,
        pulses,
        steps,
        counts,
        contacts,
        shrineSounds,
        unique: cues.size,
        gl: document.querySelector('#game').getContext('webgl2').getError(),
      }
    })
    console.log({ touch, ...stats })
    assert.deepEqual(stats.pulses, ['e0', 'e1', 'r0', 'r1', 'r2', 'r3'])
    assert.ok(stats.fx <= (touch ? 20 : 45))
    assert.deepEqual(stats.counts, { f: 3, r: 9 })
    assert.equal(stats.gl, 0)
    assert.equal(stats.contacts, 14)
    assert.deepEqual(stats.shrineSounds, [
      'y_swish',
      'y_suzu',
      'y_rain',
      'y_seal',
      'y_arc',
      'y_spark',
      'y_discharge',
    ])
    assert.equal(stats.unique, 15)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
