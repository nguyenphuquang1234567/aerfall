import { create, out } from './setup.mjs'
import { cut } from '../../src/athy/lastPage.js'
import assert from 'node:assert/strict'
const { b, p, errors } = await create(!!process.env.TOUCH, 1600, 900)
try {
  await p.click('#enter-rift')
  await p.evaluate(() => {
    const { g, frame } = qa,
      f = g.field
    f.begin(g)
    f.phase = 3
    f.idle = 99
    g.z = 2.6
    f.resolve(g)
    for (let i = 0; i < 55; i++) frame(1 / 60, false)
    g.damage(g.hp + 1)
  })
  for (const age of [0.105, 0.205, 0.32, 0.46, 0.78, 1.09]) {
    const data = await p.evaluate((t) => {
      const { g, frame, scene, camera, pipe } = qa,
        f = g.field
      while (f.result < t - 1 / 60) frame(1 / 60, false)
      frame(t - f.result)
      const jets = scene.getObjectByName('Athanasia • jets'),
        spray = scene.getObjectByName('Athanasia • spray')
      const { position, normal } = jets.geometry.attributes,
        v = camera.position.clone()
      const range = jets.geometry.index.array.slice(0, jets.geometry.drawRange.count)
      const used = 1 + Math.max(...range.slice(-80))
      let min = 2,
        max = 0
      for (let i = 0; i < used; i++) {
        if (!Number.isFinite(v.fromBufferAttribute(position, i).length()))
          throw Error('nonfinite position')
        if (normal) {
          const r = v.fromBufferAttribute(normal, i).length()
          min = Math.min(min, r)
          max = Math.max(max, r)
        }
      }
      return [f.result, used, min, max, spray.count, pipe.stats.calls, pipe.stats.tris]
    }, cut + age)
    console.log(data)
    if (!process.env.BEFORE) assert.ok(data[2] > 0.99 && data[3] < 1.01)
    await p.screenshot({
      path:
        out +
        'liquid-' +
        (process.env.BEFORE ? 'before' : process.env.TOUCH ? 'touch' : 'after') +
        '-' +
        age +
        '.png',
    })
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
