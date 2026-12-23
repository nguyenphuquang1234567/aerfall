import { create } from './setup.mjs'
import assert from 'node:assert/strict'

for (const touch of [false, true]) {
  const { p, b, errors } = await create(touch)
  try {
    const profiles = await p.evaluate(() => {
      const { state, frame, pipe, scene } = qa
      const rows = {}
      for (const id of ['idle', 'foil', 'well', 'rose', 'moth', 'palace', 'verdict', 'waltz', 'swan']) {
        state.reset()
        const g = qa.g,
          f = g.field
        f.begin(g)
        f.oz = 0
        g.z = 7
        f.resolve(g)
        f.idle = 999
        for (let i = 0; i < 60; i++) frame(1 / 60, false)
        if (id !== 'idle') f.conduct(g, id)
        f.life = 100000
        const row = (rows[id] = { calls: 0, fx: 0, tris: 0, lights: 0 })
        for (let i = 0; i < 1200; i++) {
          const sample = i % 12 === 0
          frame(1 / 60, sample)
          if (sample) {
            for (const key of ['calls', 'fx', 'tris']) row[key] = Math.max(row[key], pipe.stats[key])
            let lights = 0
            scene.traverseVisible((o) => {
              if (o.isPointLight && o.intensity > 0) lights++
            })
            row.lights = Math.max(row.lights, lights)
          }
          if (!f.cast) break
        }
      }
      return rows
    })
    console.log(touch ? 'touch' : 'desktop')
    console.table(profiles)
    for (const row of Object.values(profiles)) {
      assert.ok(row.fx <= (touch ? 20 : 45))
      assert.ok(row.lights <= 1)
    }
    assert.equal(profiles.idle.lights, 0)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
