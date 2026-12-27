// Check instance translations from the live renderer against all six
// endpoints, including an aim directly along the diameter from the rim.
import assert from 'node:assert/strict'
import { rim } from '../../../src/rift/duel.js'
import { create, url } from '../setup.mjs'
import { evade } from '../controller.js'
for (const touch of [false, true]) {
  const { b, p, errors } = await create(touch, 1280, 720, url + '&difficulty=hard')
  try {
    await p.evaluate('window.evade=' + evade.toString())
    const report = await p.evaluate(
      ({ rim, touch }) => {
        const { effects, frame, cam, pipe } = qa
        if (touch) {
          cam.reduce(true)
          pipe.reduce(true)
          pipe.bloom.value = 0
        }
        const mesh = effects.getObjectByName('Solstice · pressure ridge')
        const matrix = mesh.matrix.clone()
        const checks = []
        for (const id of ['palace', 'solstice']) {
          qa.state.reset()
          const g = qa.g,
            f = g.field
          f.begin(g)
          f.move(g, 0, 0)
          f.resolve(g)
          f.conduct(g, id)
          const a = f.cast
          qa.input.read = () => {
            const { x, z, stop } = evade(g),
              length = Math.hypot(x, z)
            return length > stop ? [x / length, z / length, false] : [0, 0, false]
          }
          while (f.cast && a.t < a.beats.at(-1) + 0.38) frame(1 / 60, false)
          if (!f.cast || f.life !== 18640) throw Error('Cast lost before the eruption')
          const lines = a.spots.filter((m) => m.petal)
          if (lines.length !== 3) throw Error('Missing warning')
          const axis = lines[0]
          for (const distance of [null, 0, 7, rim - 0.02]) {
            // Re-render this frame with each target. Keep the original axes.
            if (distance !== null)
              for (const m of lines) {
                m.x = distance * axis.s
                m.z = distance * axis.c
              }
            frame(0)
            const points = []
            for (let i = 0; i < mesh.count; i++) {
              if (mesh.instanceColor.getZ(i) < 2) continue
              mesh.getMatrixAt(i, matrix)
              const e = matrix.elements
              if (!Number.isFinite(e[5]) || e[5] <= 0.1) throw Error('Missing crystal height')
              points.push([e[12], e[14]])
            }
            let worst = 0,
              reach = 0
            for (const m of lines)
              for (const sign of [-1, 1]) {
                // Solve |centre + direction*t|² = radius² independently.
                const b = m.x * m.s + m.z * m.c
                const t = -b + sign * Math.sqrt(b * b + rim ** 2 - m.x * m.x - m.z * m.z)
                const x = m.x + t * m.s,
                  z = m.z + t * m.c
                const nearest = Math.min(...points.map(([X, Z]) => Math.hypot(X - x, Z - z)))
                worst = Math.max(worst, nearest)
                reach = Math.max(reach, Math.abs(t))
              }
            checks.push({ id, distance, reach, count: points.length, worstMM: worst * 1000 })
          }
        }
        return { checks, gl: document.querySelector('#game').getContext('webgl2').getError() }
      },
      { rim, touch },
    )
    console.log({
      touch,
      checks: report.checks.length,
      endpoints: report.checks.length * 6,
      reach: Math.max(...report.checks.map((c) => c.reach)),
      worstMM: Math.max(...report.checks.map((c) => c.worstMM)),
    })
    for (const c of report.checks) assert.ok(c.worstMM < 1, JSON.stringify(c))
    assert.ok(report.checks.some((c) => c.reach > 26.9))
    assert.equal(report.gl, 0)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
