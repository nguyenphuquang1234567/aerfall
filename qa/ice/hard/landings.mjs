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
            id === 'palace' ? 'Palace · looking glass' : 'Winter Solstice · crown swords',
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
              if (id === 'palace') {
                // At the centre even the longest secondary has room.
                // Sample the contact instants independently of the render
                // score so that a shifted echo or a stacked volley fails.
                const offsets = [
                  [],
                  [0.068],
                  [0.16],
                  [0.11, 0.277],
                  [0.042, 0.15],
                  [0.21],
                  [0.08, 0.136],
                  [0.105, 0.33],
                  [0.053, 0.128, 0.159, 0.267, 0.311],
                ][i]
                const lanes = a.spots.filter((p) => p.i === i)
                for (const lane of lanes) lane.x = lane.z = 0
                for (const [k, at] of offsets.entries()) {
                  show(at)
                  if (mesh.count <= k + 1) throw Error('Missing echo ' + i)
                  const [X, Y, Z] = tipAt(k + 1)
                  if (Math.abs(Y) > 0.001 || Math.hypot(X, Z) > rim) throw Error('Off-beat echo ' + i)
                  const inLane = lanes.some((lane) => {
                    const x = Math.abs(X * lane.c - Z * lane.s)
                    const z = Math.abs(X * lane.s + Z * lane.c)
                    return lane.refuge ? x / lane.w + z / lane.h > 1 : x < 0.001
                  })
                  if (!inLane) throw Error('Echo missed its lane ' + i)
                  data.secondary++
                }
                for (const lane of lanes) {
                  lane.x = x
                  lane.z = z
                }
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
      assert.equal(results.placements, id === 'palace' ? 117 : 91)
      assert.equal(results.secondary, id === 'palace' ? 16 : 0)
      assert.ok(results.worstMM < 1)
    }
  } finally {
    await b.close()
  }
}
