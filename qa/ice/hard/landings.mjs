// Measure the blade tip on the active timeline. Test the world matrices
// submitted by the effects pass, including placements against the arena rim.
import assert from 'node:assert/strict'
import { rim } from '../../../src/rift/duel.js'
import { create, url } from '../setup.mjs'
import { evade } from '../controller.js'
for (const touch of [false, true]) {
  const { b, p, errors } = await create(touch, 1280, 720, url + '&difficulty=hard')
  try {
    await p.evaluate('window.evade=' + evade.toString())
    for (const id of ['palace', 'solstice']) {
      const results = await p.evaluate(
        ({ rim, touch, id }) => {
          qa.state.reset()
          const { g, effects, frame } = qa,
            f = g.field
          f.begin(g)
          f.move(g, 0, 0)
          f.resolve(g)
          f.conduct(g, id)
          const a = f.cast
          if (touch) {
            qa.cam.reduce(true)
            qa.pipe.reduce(true)
            qa.pipe.bloom.value = 0
          }
          qa.input.read = () => {
            const { x, z, stop } = evade(g),
              d = Math.hypot(x, z)
            return d > stop ? [x / d, z / d, false] : [0, 0, false]
          }
          const mesh = effects.getObjectByName(
            id === 'palace' ? 'Solstice · rapiers' : 'Winter Solstice · crown swords',
          )
          const matrix = mesh.matrix.clone()
          const beam = effects.getObjectByName('Ice dragon · breath')
          function tipAt(index = 0) {
            if (!mesh.visible || !mesh.count) throw Error('No primary blade at ' + a.t)
            mesh.getMatrixAt(index, matrix)
            const m = matrix.elements
            return [m[12] + m[4], m[13] + m[5], m[14] + m[6]]
          }
          const data = { placements: 0, worstMM: 0, thrusts: [], jets: 0, secondary: 0 }
          if (id === 'palace') {
            const wind = effects.getObjectByName('Tornado · snow wall')
            const glass = effects.getObjectByName('Tornado · frozen wind')
            const trails = effects.getObjectByName('Tornado · wind trails')
            const runs = new Set()
            while (a.t < a.beats.at(-1) - 0.08) {
              frame(1 / 60, false)
              const m = a.run
              if (m && a.t >= m.launch && a.t < m.time) {
                if (!wind.visible || !trails.visible) throw Error('Missing wind during rush')
                runs.add(m.i)
                const error = Math.hypot(wind.position.x - f.ox, wind.position.z - f.oz)
                data.worstMM = Math.max(data.worstMM, error * 1000)
              }
            }
            data.placements = runs.size
            if (!glass.visible || mesh.count !== 12) throw Error('Incomplete frozen shell')
            const lanes = a.spots.filter((m) => m.petal)
            const rays = new Map()
            for (let j = 0; j < mesh.count; j++) {
              const [x, y, z] = tipAt(j)
              if (y < 3) throw Error('Low blade')
              const lane = lanes.find((m) => Math.abs((x - m.x) * m.c - (z - m.z) * m.s) < 0.001)
              if (!lane) throw Error('Blade missed warning')
              const key =
                lanes.indexOf(lane) * 2 + Number((x - lane.x) * lane.s + (z - lane.z) * lane.c > 0)
              rays.set(key, (rays.get(key) || 0) + 1)
            }
            if (rays.size !== 6 || [...rays.values()].some((n) => n !== 2)) throw Error('Unpaired blades')
            data.secondary = mesh.count
            f.poise = 0
            frame(1 / 60)
            if (f.cast || wind.visible || glass.visible || trails.visible || (mesh.visible && mesh.count))
              throw Error('Tornado survived guard break')
            return data
          }
          for (let i = 0; i <= 8; i++) {
            const beat = a.beats[i]
            while (a.t < beat - 0.12) frame(1 / 60, false)
            const m = a.spots.find((m) => m.i === i)
            function show(d) {
              a.t = beat + d
              frame(0, false)
            }
            if (m.brand) {
              show(-0.075)
              if (!beam.visible || beam.material.uniforms.front.value >= 1)
                throw Error('Premature contact')
              show(0)
              beam.updateMatrix()
              const tip = beam.position.clone().set(0, 0, 1).applyMatrix4(beam.matrix)
              if (
                !beam.visible ||
                beam.material.uniforms.front.value < 1 ||
                Math.hypot(tip.x - m.x, tip.z - m.z) > 0.001
              )
                throw Error('Displaced dragon strike')
              data.jets++
            } else {
              show(-0.05)
              const h = tipAt()[1]
              if (h < 1) throw Error('Low approach at ' + beat)
              data.thrusts.push([i, h.toFixed(2)])
              const x = m.x,
                z = m.z
              for (let j = -1; j < 12; j++) {
                if (j >= 0) {
                  m.x = rim * Math.sin((j * Math.PI) / 6)
                  m.z = rim * Math.cos((j * Math.PI) / 6)
                }
                show(0)
                const [X, Y, Z] = tipAt(),
                  dx = X - m.x,
                  dz = Z - m.z
                if (Math.hypot(X, Z) > rim + 0.001) throw Error('Missed rim')
                const footprint =
                  Math.abs(dx * m.c - dz * m.s) / m.w + Math.abs(dx * m.s + dz * m.c) / m.h
                if (m.refuge && footprint < 1.0) throw Error('Blade in refuge')
                const error = m.refuge ? Math.abs(Y) : Math.hypot(dx, Y, dz)
                data.worstMM = Math.max(data.worstMM, error * 1000)
                data.placements++
              }
              m.x = x
              m.z = z
              show(0.05)
              if (tipAt()[1] > -0.15) throw Error('Weapon failed to embed')
            }
            // Restore the uninterrupted encounter clock including damage triggers.
            a.t = beat - 0.1
            while (a.t < beat + 0.071) frame(1 / 60, false)
          }
          return data
        },
        { rim, touch, id },
      )
      console.log({ id, touch, ...results })
      assert.deepEqual(errors, [])
      assert.equal(results.jets, id === 'palace' ? 0 : 2)
      assert.equal(results.placements, id === 'palace' ? 4 : 91)
      assert.equal(results.secondary, id === 'palace' ? 12 : 0)
      assert.ok(results.worstMM < 1)
    }
  } finally {
    await b.close()
  }
}
