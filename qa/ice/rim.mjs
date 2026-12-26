// Measure actual instanced lance vertices, including the gold vanes, throughout
// a volley aimed along the inside edge and one aimed across the full lake.
import { create, out } from './setup.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { rim } from '../../src/rift/duel.js'
const { b, p, errors, capture } = await create()
try {
  const tests = []
  for (const [id, x, z] of [
    ['oblique', 7.65, 0],
    ['across', -1, -7.9],
  ]) {
    await p.evaluate(
      ({ x, z, r }) => {
        const { g, cam, frame } = qa,
          f = g.field
        if (f.state !== 'duel') f.begin(g)
        f.cast = null
        f.idle = 60
        f.life = 18640
        f.move(g, x, z)
        g.x = -x
        g.z = r - z
        f.resolve(g)
        f.yaw = Math.atan2(g.x, g.z)
        g.yaw = f.yaw + Math.PI
        cam.reset()
        for (let j = 0; j < 64; j++) frame(1 / 60, false)
        f.conduct(g, 'needles')
      },
      { x, z, r: rim - 0.002 },
    )
    const metrics = await p.evaluate(async () => {
      const { g, scene, frame } = qa,
        f = g.field
      const group = scene.getObjectByName('Polar night · spear')
      const vertices = group.geometry.attributes.position.array
      let maximum = 0,
        checks = 0
      window.advanceDarts = (to) => {
        while (f.cast.t < to - 0.00001) {
          frame(Math.min(1 / 120, to - f.cast.t), false)
          const matrices = group.instanceMatrix.array
          for (let k = 0; k < group.count; k++) {
            const i = 16 * k
            for (let j = 0; j < vertices.length; j += 3) {
              const u = vertices[j],
                v = vertices[j + 1],
                w = vertices[j + 2]
              const x = matrices[i] * u + matrices[i + 4] * v + matrices[i + 8] * w + matrices[i + 12]
              const z =
                matrices[i + 2] * u + matrices[i + 6] * v + matrices[i + 10] * w + matrices[i + 14]
              maximum = Math.max(maximum, x * x + z * z)
              checks++
            }
          }
        }
        frame(0)
        return {
          maximum: Math.sqrt(maximum),
          checks,
          marks: f.cast.spots.map((m) => ({ x: m.x + m.h * m.s, z: m.z + m.h * m.c })),
        }
      }
      return advanceDarts(1.54)
    })
    await capture('rim-' + id + '-lock')
    await p.evaluate(() => advanceDarts(1.755))
    await capture('rim-' + id + '-impact')
    const all = await p.evaluate(() => advanceDarts(3.02))
    assert.ok(all.checks > metrics.checks && all.maximum > 10 && all.maximum <= rim)
    assert.ok(all.marks.length === 5 && all.marks.every((m) => Math.hypot(m.x, m.z) <= rim + 1e-6))
    tests.push({ id, ...all })
  }
  assert.deepEqual(errors, [])
  console.log(tests)
  writeFileSync(out + 'rim.json', JSON.stringify({ rim, tests, errors }, null, 2))
} finally {
  await b.close()
}
