// Inspect the matrices submitted to the renderer, including after a translated
// cast. The simulation uses lake coordinates and the camera uses boss space.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { create, out } from './setup.mjs'
const { p, b, errors } = await create()
try {
  const rows = await p.evaluate(() => {
    const { g, frame, effects, cam } = qa,
      f = g.field
    const { sin, cos, hypot, max } = Math
    const wyrm = effects.getObjectByName('Rime · the wyrm below')
    const fountain = effects.getObjectByName('Rime · calving spray')
    const swords = effects.getObjectByName('Rime · winter thorns')
    const trunk = effects.getObjectByName('Rime · weeping cherry')
    const faults = Array.from({ length: 3 }, (_, i) =>
      effects.getObjectByName('Polar night · thrust fault ' + i),
    )
    const rows = []
    f.begin(g)
    for (const [ox, oz, bearing, r] of [
      [0, 0, 0, 6],
      [1.45, -0.78, 1.42, 10.71],
      [-0.34, 0.42, -1.2, 3.08],
    ]) {
      for (const id of ['calve', 'ballet', 'midnight']) {
        f.cast = null
        f.idle = 100
        f.life = 18640
        f.move(g, ox, oz)
        g.x = sin(bearing) * r
        g.z = cos(bearing) * r
        f.resolve(g)
        cam.reset()
        f.yaw = bearing
        frame(1 / 60, false)
        f.conduct(g, id)
        const a = f.cast
        let frames = 0
        function step(dt) {
          if (f.cast !== a || frames++ > Math.ceil(a.length * 60) + 12)
            throw Error('stalled or interrupted ' + id)
          frame(dt, false)
        }
        let worst = 0,
          matched = 0
        const check = (o, j, x, z) => {
          if (!o.visible || j >= o.count) throw Error('missing ' + o.name + ' ' + j)
          const e = o.instanceMatrix.array
          worst = max(
            worst,
            hypot(
              e[j * 16 + 12] + o.parent.position.x + f.ox - x,
              e[j * 16 + 14] + o.parent.position.z + f.oz - z,
            ),
          )
          matched++
        }
        for (const [i, time] of a.beats.entries()) {
          while (a.t < time + 0.002) step(Math.min(1 / 60, time + 0.002 - a.t))
          frame(0)
          const group = a.spots.filter((m) => m.i === i)
          if (id === 'calve') {
            for (const [j, m] of group.entries()) {
              const o = faults[j]
              if (!o.visible) throw Error('missing fault')
              worst = max(
                worst,
                hypot(o.position.x - m.x, o.position.z - m.z),
                Math.abs(o.rotation.y - m.yaw),
              )
              matched++
            }
          } else if (id === 'ballet') {
            if (!wyrm.visible || fountain.count !== group.length) throw Error('wrong number of breaches')
            const bones = wyrm.material.uniforms.spine.value
            if (!bones.every((b) => b.elements.every(Number.isFinite))) throw Error('invalid spine')
            for (const [j, m] of group.entries()) check(fountain, j, m.x, m.z)
          } else {
            const [m] = group
            if (!trunk.visible || swords.count !== m.count) throw Error('wrong number of swords')
            for (let j = 0; j < m.count; j++) {
              const angle = m.yaw + m.radius * m.twist + (2 * Math.PI * j) / m.count
              check(swords, j, m.x + m.radius * sin(angle), m.z + m.radius * cos(angle))
            }
          }
        }
        while (f.cast) step(1 / 60)
        frame(0)
        if ([wyrm, fountain, swords, trunk, ...faults].some((o) => o.visible))
          throw Error('summon survived cast')
        rows.push({ id, ox, oz, bearing, r, matched, maxError: worst })
      }
    }
    return rows
  })
  assert.deepEqual(errors, [])
  for (const row of rows) assert.ok(row.matched > 0 && row.maxError < 0.00001, JSON.stringify(row))
  writeFileSync(out + 'summons.json', JSON.stringify(rows, null, 2) + '\n')
  console.table(rows)
} finally {
  await b.close()
}
