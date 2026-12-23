// Measure the arms on the loaded GLB, including the actual bind offsets.
// Use the upper-arm frame for hinge direction so turning can't fool the test.
import { create, out } from './setup.mjs'
import { moves } from '../../src/athy/duel.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const { p, b, errors, capture } = await create()
try {
  const measurements = await p.evaluate((ids) => {
    const { scene, state, frame } = qa
    const root = scene.getObjectByName('Princess')
    const sides = ['Left', 'Right'].map((side) =>
      ['Arm', 'ForeArm', 'Hand', 'Middle1'].map((k) => root.getObjectByName(side + k)),
    )
    const v = root.position.clone(),
      w = v.clone(),
      q = root.quaternion.clone()
    const prev = sides.map(([, e, h]) => [e.quaternion.clone(), h.quaternion.clone()])
    const rad = 180 / Math.PI
    const rows = []
    for (const hz of [30, 60, 120])
      for (const id of ['ready', 'intro', 'idle', ...ids]) {
        state.reset()
        const g = qa.g,
          f = g.field
        g.setHard(true)
        if (id === 'intro') f.enter(g)
        else if (id !== 'ready') {
          f.begin(g)
          f.idle = 100
          f.life = 100000
          f.oz = 0
          g.z = 7
          f.resolve(g)
          frame(1 / hz, false)
          if (id !== 'idle') f.conduct(g, id)
        }
        const stats = {
          hz,
          id,
          flex: 0,
          wrist: 0,
          step: 0,
          forearmStep: 0,
          side: 0,
          lengthError: 0,
          up: 1,
        }
        const length = f.cast?.length ?? (id === 'intro' ? 8 : 3)
        for (let j = 0; j < length * hz; j++) {
          frame(1 / hz, false)
          for (const [i, [a, e, h, k]] of sides.entries()) {
            const arm = e.position
            const fore = v.copy(h.position).applyQuaternion(e.quaternion)
            stats.flex = Math.max(stats.flex, arm.angleTo(fore) * rad)
            if (id === 'ready' || id === 'idle') {
              // Compare little-finger and thumb components of the flexion.
              stats.side = Math.max(stats.side, Math.abs(fore.y) / Math.max(1e-6, fore.z))
            }
            stats.wrist = Math.max(
              stats.wrist,
              h.position.angleTo(w.copy(k.position).applyQuaternion(h.quaternion)) * rad,
            )
            if (j) {
              stats.step = Math.max(stats.step, prev[i][1].angleTo(h.quaternion) * rad)
              stats.forearmStep = Math.max(stats.forearmStep, prev[i][0].angleTo(e.quaternion) * rad)
            }
            prev[i][0].copy(e.quaternion)
            prev[i][1].copy(h.quaternion)
            const scale = root.children[0].scale.x
            const length = (a, b) => a.getWorldPosition(v).distanceTo(b.getWorldPosition(w)) / scale
            stats.lengthError = Math.max(
              stats.lengthError,
              Math.abs(length(a, e) - e.position.length()),
              Math.abs(length(e, h) - h.position.length()),
            )
            if (id === 'swan' && !i && f.cast?.t > 0.78 && f.cast.t < 1.18) {
              stats.up = Math.min(stats.up, v.set(0, -1, 0).applyQuaternion(h.getWorldQuaternion(q)).y)
            }
          }
        }
        rows.push(stats)
      }
    return rows
  }, Object.keys(moves))
  fs.writeFileSync(out + 'arms.json', JSON.stringify(measurements, null, 2))
  console.table(
    measurements
      .filter((row) => row.hz === 60)
      .map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(4) : v]),
        ),
      ),
  )
  await p.evaluate(() => {
    qa.state.reset()
    qa.frame(0)
  })
  await capture('arms-menu')
  for (const r of measurements) {
    assert.ok(r.lengthError < 1e-5, r.id)
    assert.ok(r.side < 0.28, r.id)
    assert.ok(r.up > 0.88, r.id)
    assert.ok(r.step * r.hz < 330, r.id)
    assert.ok(r.wrist < 40, r.id)
    assert.ok(r.flex < 137, r.id)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
