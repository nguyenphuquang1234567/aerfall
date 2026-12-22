import { create } from './setup.mjs'
import assert from 'node:assert/strict'
for (const touch of [false, true]) {
  const { b, p, errors } = await create(touch)
  try {
    const results = await p.evaluate(() => {
      const { state, effects, frame, camera: c } = qa
      const stripe = effects.getObjectByName('Court warning')
      const uniforms = stripe.material.uniforms
      const end = c.position.clone(),
        point = end.clone()
      let hits = 0,
        drift = 0,
        screen = 0
      for (const hz of [30, 60, 120]) {
        for (const [ox, oz, x, z] of [
          [0, 0, 0, 7],
          [-4.2, 4.7, 11.1, 6.64],
          [4.1, -5.1, -8.8, -9.1],
          [0.9, 4.4, -0.32, 2.1],
        ]) {
          state.reset()
          const g = qa.g,
            f = g.field
          f.begin(g)
          f.ox = ox
          f.oz = oz
          g.x = x - ox
          g.z = z - oz
          f.resolve(g)
          f.yaw = Math.atan2(g.x, g.z)
          frame(1 / hz, false)
          f.conduct(g, 'foil')
          const a = f.cast
          for (let j = 0; j < hz * 4 && a.fired < 2; j++) {
            const i = a.fired
            frame(1 / hz, false)
            if (i !== a.fired) {
              drift = Math.max(drift, Math.hypot(end.x - f.ox, end.z - f.oz))
              hits++
            } else if (a.spots[i]) {
              if (!stripe.visible || uniforms.beat.value !== i || uniforms.lock.value !== 1)
                throw Error('missing locked stripe')
              const n = uniforms.normal.value,
                origin = uniforms.origin.value
              end.set(origin.x - n.y * uniforms.extent.value, 0, origin.y + n.x * uniforms.extent.value)
              if (a.beats[i] - a.t < 0.48) {
                point.set(end.x - f.ox, 0.04, end.z - f.oz).project(c)
                screen = Math.max(screen, Math.abs(point.y), Math.abs(point.x))
              }
            }
          }
        }
      }
      return { hits, drift, screen }
    })
    console.log(touch ? 'touch' : 'desktop', results, errors)
    assert.equal(results.hits, 24)
    assert.ok(results.drift < 1e-5)
    assert.ok(results.screen < 1)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
