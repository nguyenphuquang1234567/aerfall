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
    const panes = effects.getObjectByName('Mirrorblade · gallery')
    const swords = effects.getObjectByName('Mirrorblade · sabres')
    const tails = effects.getObjectByName('Polar night · skate silks')
    const skaters = [0, 1].map((i) => qa.scene.getObjectByName('Mirrorblade · skater ' + i))
    const boots = skaters.map((skater, i) =>
      skater.getObjectByName(i ? 'mixamorigLeftToeBase' : 'mixamorigRightToeBase'),
    )
    const wyrm = effects.getObjectByName('Ice dragon · sovereign')
    const beam = effects.getObjectByName('Ice dragon · breath')
    const mist = effects.getObjectByName('Ice dragon · windblown powder')
    const crown = effects.getObjectByName('Polar night · breath finale 0')
    const banks = Array.from({ length: 6 }, (_, i) =>
      effects.getObjectByName('Polar night · frozen breath ' + i),
    )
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
      for (const id of ['calve', 'ballet', 'wyrm']) {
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
          if (id === 'ballet') {
            // At the halfway point each supporting skate, silk and floor
            // engraving must share the same world-space point.
            const mid = (a.tells[i] + time) * 0.5
            while (a.t < mid - 1e-7) step(Math.min(1 / 60, mid - a.t))
            frame(0)
            const marks = a.spots.filter((m) => m.i === i)
            if (!panes.visible || panes.count !== 6 - i || !swords.visible) throw Error('mirror count')
            if (tails.count !== marks.length) throw Error('wrong number of ribbons')
            for (const [j, m] of marks.entries()) {
              const l = (m.lo + m.hi) * 0.5
              const u = l * l * m.bend
              const gl = panes.material.uniforms
              const track = gl.cuts.value[j],
                axis = gl.warn.value[j]
              worst = max(
                worst,
                hypot(
                  track.z - l,
                  track.x - m.bend,
                  axis.x - m.x,
                  axis.y - m.z,
                  axis.z - m.c,
                  axis.w - m.s,
                ),
              )
              const v = tails.geometry.getAttribute('stroke')
              worst = max(worst, Math.abs(v.getY(j) - l), Math.abs(v.getX(j) - m.bend))
              check(tails, j, m.x, m.z)
              if (m.hand === 2) continue
              if (!skaters[m.hand].visible) throw Error('missing skater')
              const foot = boots[m.hand].matrixWorld.elements
              worst = max(
                worst,
                hypot(
                  foot[12] + f.ox - (m.x + u * m.c + l * m.s),
                  foot[14] + f.oz - (m.z - u * m.s + l * m.c),
                ),
              )
              matched++
            }
          }
          // A sweeping jet only passes through the centre at the exact hit time.
          const sample = id === 'wyrm' ? time : time + 0.002
          while (a.t < sample - 1e-8) step(Math.min(1 / 60, sample - a.t))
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
            if (!panes.visible || panes.count !== 6 - i || wyrm.visible) throw Error('incorrect mirrors')
          } else {
            const bones = wyrm.material.uniforms.spine.value
            if (!wyrm.visible || !beam.visible || !bones.every((b) => b.elements.every(Number.isFinite)))
              throw Error('bad skeleton')
            const m = group[0]
            const tip = beam.position.clone().set(0, 0, 1).applyMatrix4(beam.matrixWorld)
            worst = max(worst, hypot(tip.x + f.ox - m.x, tip.z + f.oz - m.z, tip.y - 0.14))
            matched++
            // Verify the mouth socket, source and endpoint independently.
            const jaw = bones[1].clone().premultiply(bones[0].clone().invert())
            const angle = Math.atan2(jaw.elements[6], jaw.elements[5])
            const source = beam.position
              .clone()
              .set(0, -0.24 - 0.32 * angle, 1.37)
              .applyMatrix4(bones[0])
              .applyMatrix4(wyrm.matrixWorld)
            worst = max(
              worst,
              source.distanceTo(beam.position.clone().setFromMatrixPosition(beam.matrixWorld)),
            )
            matched++
            let k = 0
            if (!mist.visible) throw Error('missing ice spray')
            const { scars, iceAxes } = wyrm.material.uniforms
            for (const patch of group) {
              const index = scars.value.findIndex(
                (v, j) =>
                  v.w > 0 &&
                  Math.abs(v.z) < 1e-6 &&
                  Math.abs(v.w - patch.w) < 1e-6 &&
                  Math.abs(iceAxes.value[j].z - patch.h) < 1e-6 &&
                  hypot(v.x - patch.x, v.y - patch.z) < 1e-6,
              )
              if (index < 0) throw Error('missing frozen imprint')
              const dir = iceAxes.value[index]
              worst = max(
                worst,
                hypot(dir.x - patch.c, dir.y - patch.s),
                Math.abs(dir.w - (patch.sweep || 0)),
              )
              matched++
              const o = patch.breath && i === a.beats.length - 1 ? crown : banks[k++]
              if (!o.visible) throw Error('frozen patch missing')
              if (o !== crown) {
                // An ellipse changes root spacing, never the aspect ratio
                // of a shard. Include the short echoes and both long sweeps.
                const { x, y, z } = o.scale
                const spread = o.material.uniforms.spacing.value
                if (y < 0.75 || Math.abs(x) !== y || z !== y) throw Error('flattened ice')
                worst = max(worst, hypot(3 * spread.x * y - patch.w, 4.7 * spread.y * y - patch.h))
              }
              worst = max(
                worst,
                hypot(o.position.x - patch.x, o.position.z - patch.z),
                Math.abs(o.rotation.y - patch.yaw),
              )
              matched++
            }
          }
        }
        while (f.cast) step(1 / 60)
        frame(0)
        if (
          [panes, swords, tails, ...skaters, wyrm, beam, mist, crown, ...banks, ...faults].some(
            (o) => o.visible,
          )
        )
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
