import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { create } from './setup.mjs'
import { clips } from '../../src/athy/duel.js'

// Verify embedded runtime assets byte for byte without executing the standalone JS.
const hair = readFileSync('src/athy/locks.bin').toString('base64')
assert.ok(hair && readFileSync('Aerfall.html', 'utf8').includes(hair), 'Missing hair partition')
const embedded = {}
for (const chunk of [10, 11]) {
  const script = readFileSync('Aerfall.assets-' + chunk + '.js', 'utf8')
  const from = script.indexOf('{"./')
  assert.ok(from > 0)
  Object.assign(embedded, JSON.parse(script.slice(from, script.lastIndexOf('}') + 1)))
}
for (const path of ['assets/athanasia.glb', ...clips.map((name) => 'sfx/' + name + '.wav')]) {
  const data = readFileSync('public/' + path)
  assert.ok(data.equals(readFileSync('dist/' + path)), path)
  assert.ok(data.equals(Buffer.from(embedded['./' + path].base64, 'base64')), path)
}
console.log('Model and', clips.length, 'clips match source, Vite and offline builds')

const { b, p, errors, capture } = await create(false)
try {
  await p.click('#enter-rift')
  for (const id of ['palace', 'verdict', 'swan']) {
    const final = await p.evaluate((id) => {
      qa.state.reset()
      const { g, frame, sfx, pipe } = qa,
        f = g.field
      f.begin(g)
      f.oz = 0
      g.z = 7
      f.resolve(g)
      f.conduct(g, id)
      const a = f.cast
      // Coast through the earlier checks, then force a fatal final hit.
      // This exercises the normal collision, termination and cleanup path.
      for (let j = 0; j < 1200 && a.fired < a.beats.length - 1; j++) {
        f.life = 18640
        frame(1 / 60, false)
      }
      f.life = 100
      if (id === 'swan') {
        g.z = -5
        f.resolve(g)
      }
      for (let j = 0; j < 220 && f.state === 'duel'; j++) frame(1 / 60, false)
      for (let j = 0; j < 15; j++) frame(1 / 60, false)
      frame(1 / 60)
      return {
        state: f.state,
        life: f.life,
        tail: f.lastStroke?.id,
        cast: !!f.cast,
        muted: sfx.quiet,
        fx: pipe.stats.fx,
      }
    }, id)
    console.log(id, final)
    assert.equal(final.state, 'lost')
    assert.equal(final.life, 0)
    assert.equal(final.tail, id)
    assert.equal(final.muted, false)
    assert.equal(final.cast, false)
    assert.ok(final.fx > 0)
    await capture(id + '-lethal')
    const result = await p.evaluate(() => {
      const { g, frame, pipe, scene, sfx } = qa,
        f = g.field
      for (let j = 0; j < 105; j++) frame(1 / 60, false)
      frame(1 / 60)
      let lights = 0
      scene.traverseVisible((x) => {
        if (x.isPointLight && x.intensity > 0) lights++
      })
      return [
        !!f.lastStroke,
        !!f.cast,
        !!sfx.story,
        lights,
        f.life,
        pipe.stats.fx,
        document.querySelector('#game').getContext('webgl2').getError(),
      ]
    })
    assert.deepEqual(result, [false, false, false, 0, 0, 0, 0])
    await p.click('#retry')
    assert.equal(await p.evaluate(() => qa.g.field.life), 18640)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
