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
    const choir = effects.getObjectByName('Rime · high choir')
    const sword = effects.getObjectByName('Rime · judgment')
    const ledges = effects.getObjectByName('Rime · stepping stones')
    const walls = effects.getObjectByName('Rime · windows')
    const wyrm = effects.getObjectByName('Ice dragon · sovereign')
    const beam = effects.getObjectByName('Ice dragon · breath')
    const forks = [1, 2].map((i) => effects.getObjectByName('Ice dragon · fork ' + i))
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
            const mid = (a.tells[i] + time) * 0.5
            while (a.t < mid - 1e-7) step(Math.min(1 / 60, mid - a.t))
            frame(0)
            const marks = a.spots.filter((m) => m.i === i)
            if (!choir.visible || wyrm.visible || marks.length !== (marks[0].sword ? 3 : 2))
              throw Error('missing choir or marks')
            const gl = choir.material.uniforms
            for (const [j, m] of marks.entries()) {
              const w = gl.warn.value[j],
                b = gl.bounds.value[j],
                cut = gl.cuts.value[j]
              worst = max(
                worst,
                hypot(
                  w.x - m.x,
                  w.y - m.z,
                  w.z - m.c,
                  w.w - m.s,
                  b.x - m.w,
                  b.y - m.h,
                  cut.x - (m.side || 0),
                ),
              )
              matched++
            }
          }
          // The ledge and the sweep line up at contact. Both the jet and
          // the queen keep moving immediately afterwards.
          const sample = id === 'calve' ? time + 0.002 : time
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
            if (i < 4) check(ledges, 0, f.ox, f.oz)
            const m = group[0]
            if (m.sword) {
              if (!sword.visible || sword.position.y > 0) throw Error('sword failed to land')
              const v = sword.matrixWorld.elements
              worst = max(worst, hypot(v[12] + f.ox - m.x, v[14] + f.oz - m.z))
              matched++
            } else {
              step(0.1)
              frame(0)
              if (!walls.visible || !walls.count) throw Error('missing lancets')
              const v = walls.instanceMatrix.array
              for (let j = 0; j < walls.count; j++) {
                const x = v[16 * j + 12],
                  z = v[16 * j + 14]
                const dist = Math.abs(x * m.c - z * m.s - m.center)
                worst = max(worst, Math.abs(dist - m.half - 0.31))
                matched++
              }
            }
          } else {
            const bones = wyrm.material.uniforms.spine.value
            if (!wyrm.visible || !beam.visible || !bones.every((b) => b.elements.every(Number.isFinite)))
              throw Error('bad skeleton')
            // Every red footprint must receive a live stream on its
            // damage frame, even when two old sites share a centre.
            for (const [slot, jet] of [beam, ...forks].entries()) {
              const mark = group[slot]
              if (jet.visible !== !!mark) throw Error('wrong jet count at ' + time)
              if (!mark) continue
              const { power, front, exhaust } = jet.material.uniforms
              if (!(power.value > 0.7 && front.value >= 1 && exhaust.value === 0))
                throw Error('late or empty stream at ' + time)
              const tip = jet.position.clone().set(0, 0, 1).applyMatrix4(jet.matrixWorld)
              worst = max(worst, hypot(tip.x + f.ox - mark.x, tip.z + f.oz - mark.z, tip.y - 0.14))
              matched++
              if (!slot) continue
              // Transform the fork origin back into the primary shader's
              // box. At that depth it must lie on the curved centre line.
              const base = jet.position
                .clone()
                .setFromMatrixPosition(jet.matrixWorld)
                .applyMatrix4(beam.matrixWorld.clone().invert())
              const { heading, lift, reach } = beam.material.uniforms
              const u = base.z
              if (!(u > 0 && u < 0.3 && mark.echo)) throw Error('detached fork at ' + time)
              const lead = reach.value * u * (1 - u) ** 3,
                rise = 1.74 * u * (1 - u)
              worst = max(
                worst,
                hypot(
                  base.x - heading.value.x * lead - lift.value.x * rise,
                  base.y - heading.value.y * lead - lift.value.y * rise,
                ),
              )
              matched++
            }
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
          [choir, sword, ledges, walls, wyrm, beam, ...forks, mist, crown, ...banks, ...faults].some(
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
