// Play the real result clock, with a fatal hit during the Tornado windup and a second
// run on Normal with touch and reduced camera motion. Retry must rejoin
// the skin, hide every blood mesh and restore the regular defeat delay.
import assert from 'node:assert/strict'
import { create, url, out } from '../setup.mjs'
import { curtain } from '../../../src/ice/ending.js'

for (const touch of [false, true]) {
  const { p, b, errors } = await create(touch, 1280, 720, url + (touch ? '' : '&difficulty=hard'))
  const name = touch ? 'touch' : 'hard'
  try {
    await p.evaluate((touch) => {
      const { g, camera, scene, pipe, cam } = qa
      const f = g.field
      f.begin(g)
      f.move(g, 0, 0)
      f.resolve(g)
      f.phase = 3
      f.encore = true
      f.yaw = 1.27
      if (touch) {
        pipe.reduce(true)
        cam.reduce(true)
      } else {
        f.conduct(g, 'palace')
        f.cast.t = 3
      }
      qa.frame(0)
      const root = scene.getObjectByName('Ice Queen')
      const skin = root.getObjectByName('Body').geometry.attributes.skinIndex.array
      const saved = skin.slice()
      window.check = () => {
        const at = (key) =>
          root.getObjectByName('mixamorig' + key).getWorldPosition(camera.position.clone())
        const head = at('Head')
        const gap = head.distanceTo(at('Neck'))
        const screen = head.project(camera)
        return {
          state: qa.g.field.state,
          t: qa.g.field.result,
          gap,
          head: Math.max(Math.abs(screen.x), Math.abs(screen.y)),
          blood: root.getObjectByName('Blood on ice').visible,
          changed: skin.reduce((n, v, i) => n + (v !== saved[i]), 0),
          panel: document.querySelector('#endscreen').classList.contains('result'),
          gl: document.querySelector('#game').getContext('webgl2').getError(),
        }
      }
      g.hp = 1
      g.damage(1, { id: 'attack' })
      qa.frame(1 / 60)
      qa.play()
    }, touch)
    const until = (t) => p.waitForFunction((t) => qa.g.field.result >= t, t, { timeout: 8800 })
    const snap = async (id) => {
      const r = await p.evaluate(() => window.check())
      await p.screenshot({ path: out + name + '-' + id + '.jpg', quality: 92 })
      assert.equal(r.gl, 0)
      return r
    }
    await until(0.84)
    const cut = await snap('cut')
    assert.equal(cut.state, 'won')
    assert.ok(cut.changed === 303 && cut.gap > 0.3 && cut.blood && !cut.panel)
    await until(1.93)
    const knees = await snap('knees')
    assert.ok(!knees.panel && knees.head < 1)
    await until(3.65)
    const prone = await snap('prone')
    assert.ok(!prone.panel && prone.head < 0.96 && prone.changed === 303)
    await until(curtain + 0.04)
    await p.evaluate(() => qa.freeze())
    const result = await snap('end')
    assert.equal(result.panel, true)
    await p.click('#retry')
    await p.evaluate(() => qa.frame(0))
    const retry = await snap('retry')
    assert.ok(
      retry.state === 'duel' && !retry.blood && retry.gap < 0.3 && !retry.panel && retry.changed === 0,
    )
    const loss = await p.evaluate(() => {
      qa.g.field.end(qa.g, false)
      for (let i = 0; i < 106; i++) qa.frame(1 / 60, false)
      qa.frame(0)
      return window.check()
    })
    assert.ok(loss.state === 'lost' && loss.panel && !loss.blood && loss.changed === 0)
    assert.deepEqual(errors, [])
    console.log(name, cut.changed, 'skin indices restored, result at', result.t, 'loss at', loss.t)
  } finally {
    await b.close()
  }
}
