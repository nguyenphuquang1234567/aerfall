// Check the crystal arrangement on the rendered cast, including the
// largest possible six-way fracture, when its origin is dead centre.
import assert from 'node:assert/strict'
import { rim } from '../../src/rift/duel.js'
import { create, url } from './setup.mjs'
import { evade } from './controller.js'
for (const touch of [false, true]) {
  const { b, p, errors } = await create(touch, 1280, 720, url + '&difficulty=hard')
  try {
    await p.evaluate('window.evade=' + evade.toString())
    const result = await p.evaluate(
      ({ touch, rim }) => {
        const { effects, frame } = qa
        const begin = (id) => {
          qa.state.reset()
          const { g } = qa
          const f = g.field
          f.begin(g)
          f.move(g, 0, 0)
          f.resolve(g)
          f.idle = 100
          f.conduct(g, id)
          if (f.cast?.id !== id) throw Error('Missing cast ' + id)
          qa.input.read = () => {
            const { x, z, stop } = evade(g)
            const d = Math.hypot(x, z)
            return d > stop ? [x / d, z / d, false] : [0, 0, false]
          }
          return f.cast
        }
        const advance = (cast, time) => {
          for (let n = 0; n < 1000 && qa.g.field.cast === cast && cast.t + 1e-5 < time; n++)
            frame(1 / 60, false)
          if (qa.g.field.cast !== cast || cast.t + 1e-5 < time)
            throw Error('Could not reach ' + time + 's of ' + cast.id)
          frame(0)
        }
        const court = begin('ballet')
        const fans = effects.getObjectByName('Rime · ice cusps')
        const crown = effects.getObjectByName('Rime · high altar')
        // The surface should hide the lower part of the ice. A scale change
        // would squash the facets, even if the visible tip ended at the same Y.
        const checkDescent = (mesh) => {
          const held = mesh.instanceMatrix.array.slice(0, 16 * mesh.count)
          return () => {
            const current = mesh.instanceMatrix.array
            if (held.length !== 16 * mesh.count) throw Error(mesh.name + ' lost ice during descent')
            let distance = 0
            for (let i = 0; i < mesh.count; i++) {
              if (mesh.instanceColor.getZ(i) < 2) continue // scenery
              if (mesh.instanceColor.getX(i) !== 1) throw Error(mesh.name + ' reversed growth')
              const k = 16 * i
              for (let j = 0; j < 16; j++) {
                if (j !== 13 && current[k + j] !== held[k + j])
                  throw Error(mesh.name + ' changed more than Y during descent')
              }
              const dy = held[k + 13] - current[k + 13]
              if (!(dy > 0) || (distance && distance !== dy))
                throw Error(mesh.name + ' did not descend as one piece')
              distance = dy
            }
            if (!distance) throw Error('No descending ice in ' + mesh.name)
            return distance
          }
        }
        // Project the actual snow skirts onto a strike axis. A full set of
        // endpoints alone didn't catch isolated little islands in between.
        const outline = (mesh) => {
          const { position, carve } = mesh.geometry.attributes
          const skirt = []
          for (let i = 0; i < position.count; i++) {
            if (carve.getX(i) === 11 && carve.getZ(i) === 1)
              skirt.push([position.getX(i), position.getZ(i)])
          }
          return skirt
        }
        const skirt = outline(fans)
        const skirtScale = (mesh, i) => 0.951 + 0.12 * (mesh.instanceColor.getZ(i) % 1)
        const checkRow = (mesh, m, side = 0) => {
          const row = []
          const matrix = mesh.matrix.clone()
          for (let i = 0; i < mesh.count; i++) {
            mesh.getMatrixAt(i, matrix)
            const e = matrix.elements
            if (mesh.instanceColor.getZ(i) < 2) continue
            const across = e[12] * m.c - e[14] * m.s
            if (side ? (across - m.center) * side <= 0 : Math.abs(across - m.x * m.c + m.z * m.s) > 0.001)
              continue
            const along = e[12] * m.s + e[14] * m.c
            const spread = skirtScale(mesh, i)
            const edge = skirt.map(
              ([x, z]) => along + spread * ((e[0] * x + e[8] * z) * m.s + (e[2] * x + e[10] * z) * m.c),
            )
            row.push({ along, left: Math.min(...edge), right: Math.max(...edge) })
          }
          row.sort((a, b) => a.along - b.along)
          let overlap = Infinity
          for (let i = 1; i < row.length; i++) overlap = Math.min(overlap, row[i - 1].right - row[i].left)
          if (row.length < 2 || !(overlap > 0))
            throw Error('Disconnected ice at ' + m.time + 's, overlap ' + overlap)
          return overlap
        }
        const at = (time) => {
          advance(court, time)
          for (const mesh of [fans, crown]) {
            const data = mesh.instanceMatrix.array
            for (let i = 0; i < 16 * mesh.count; i++)
              if (!Number.isFinite(data[i])) throw Error('Bad crystal transform')
          }
          return [fans.count, crown.count]
        }
        const start = at(0.2),
          pair = at(1.42),
          crest = at(2.81)
        const altar = checkDescent(crown)
        at(4.0)
        const descent = { cathedral: altar() }
        const clear = at(4.86),
          wall = at(7.04)
        const joined = court.spots.filter((m) => m.i === 0).map((m) => checkRow(fans, m, m.side))
        at(12.24)
        const lines = court.spots.filter((m) => m.i === 4 && m.sword)
        for (const m of lines) m.x = m.z = 0
        frame(0)
        const tips = lines.map((m) => {
          joined.push(checkRow(fans, m))
          const arms = [0, 0]
          const mat = fans.matrix.clone()
          for (let i = 0; i < fans.count; i++) {
            fans.getMatrixAt(i, mat)
            const x = mat.elements[12],
              z = mat.elements[14]
            if (Math.abs(x * m.c - z * m.s) > 0.001) continue
            const along = x * m.s + z * m.c
            const j = along < 0 ? 0 : 1
            arms[j] = Math.max(arms[j], Math.abs(along))
          }
          return arms
        })
        const drawn = fans.count
        const bank = effects.getObjectByName('Solstice · pressure ridge')
        if (fans.geometry !== bank.geometry || fans.material !== bank.material)
          throw Error('The ridge must use the original crystal fan')
        const palace = begin('palace')
        for (const time of [3.51, 12.27]) {
          advance(palace, time)
          for (const m of palace.spots.filter((m) => m.i === (time < 4 ? 0 : 8)))
            joined.push(checkRow(bank, m))
        }
        const palaceRays = checkDescent(bank)
        advance(palace, 12.82)
        descent.palace = palaceRays()
        // Measure the union of the planted bases, excluding both spray and
        // flying chips. A single row across the mark misses most of this area.
        const ctx = new OffscreenCanvas(1, 1).getContext('2d')
        const project = (mesh) => {
          const matrix = mesh.matrix.clone()
          const skirt = outline(mesh)
          for (let i = 0; i < mesh.count; i++) {
            if (mesh.instanceColor.getZ(i) < 2) continue
            mesh.getMatrixAt(i, matrix)
            const e = matrix.elements,
              k = skirtScale(mesh, i)
            for (const [j, [x, z]] of skirt.entries()) {
              const X = e[12] + k * (x * e[0] + z * e[8])
              const Z = e[14] + k * (x * e[2] + z * e[10])
              if (j === 0) ctx.moveTo(X, Z)
              else ctx.lineTo(X, Z)
            }
            ctx.closePath()
          }
        }
        const footprint = (m) => {
          ctx.beginPath()
          project(fans)
          let total = 0,
            covered = 0
          for (let u = -32; u <= 32; u++)
            for (let v = -32; v <= 32; v++) {
              if (u * u + v * v > 32 * 32) continue
              const x = m.x + (u * m.w * m.c + v * m.h * m.s) / 32
              const z = m.z + (v * m.h * m.c - u * m.w * m.s) / 32
              if (Math.hypot(x, z) > rim) continue
              total++
              if (ctx.isPointInPath(x, z)) covered++
            }
          return covered / total
        }
        const winter = begin('solstice')
        qa.cam.reduce(touch)
        qa.pipe.reduce(touch)
        const peak = (mesh) => {
          let flash = 0
          for (let k = 0; k < mesh.count; k++) flash = Math.max(flash, mesh.instanceColor.getY(k))
          return flash
        }
        const prints = [4, 5, 8].map((i) => {
          const t = winter.beats[i]
          advance(winter, t - 0.03)
          if (fans.count) throw Error('Ice before strike landed')
          advance(winter, t + 0.11)
          const flash = peak(fans)
          advance(winter, t + 0.28)
          const m = winter.spots.find((m) => m.i === i)
          const print = { beat: t, fans: fans.count, coverage: footprint(m), flash, settled: peak(fans) }
          const printDepth = checkDescent(fans)
          advance(winter, t + 0.45)
          print.descent = printDepth()
          advance(winter, t + 0.75)
          if (fans.count) throw Error('Ice still obscures the next shelter')
          return print
        })
        const flanks = effects.getObjectByName('Solstice · ridge flanks')
        advance(winter, winter.beats[9] + 0.16)
        const flare = peak(flanks)
        advance(winter, winter.beats[9] + 0.52)
        ctx.beginPath()
        project(bank)
        project(flanks)
        const widths = []
        for (const m of winter.spots.filter((m) => m.petal)) {
          for (const sign of [-1, 1]) {
            let total = 0,
              covered = 0
            for (let j = 0; j < 180; j++)
              for (let k = -10; k <= 10; k++) {
                const l = sign * (j + 0.5) * 0.15,
                  side = (k * m.w) / 10
                const x = m.x + m.s * l + m.c * side,
                  z = m.z + m.c * l - m.s * side
                if (Math.hypot(x, z) > rim) continue
                total++
                if (ctx.isPointInPath(x, z)) covered++
              }
            widths.push(covered / total)
          }
        }
        const finale = { edges: flanks.count, flare, settled: peak(flanks), widths }
        const centre = checkDescent(bank)
        const edges = checkDescent(flanks)
        advance(winter, winter.beats[9] + winter.finalHold + 0.33)
        descent.solstice = centre()
        if (edges() !== descent.solstice) throw Error('The flanks separated from the ridge')
        advance(winter, winter.beats[9] + 1.7)
        if (flanks.count) throw Error('Ridge edges remained after the final thaw')
        return {
          touch,
          descent,
          start,
          pair,
          crest,
          clear,
          wall,
          tips,
          capacity: fans.instanceMatrix.count,
          drawn,
          joined,
          prints,
          finale,
          gl: document.querySelector('#game').getContext('webgl2').getError(),
        }
      },
      { touch, rim },
    )
    console.log(result)
    assert.deepEqual(result.start, [0, 0])
    assert.deepEqual(result.pair, [2, 0])
    assert.equal(result.crest[1], 1)
    assert.deepEqual(result.clear, [0, 0])
    assert.ok(result.wall[0] > 0)
    assert.equal(result.tips.length, 3)
    // Transform matrices are float32. Allow 1 mm at the lake boundary.
    assert.ok(result.tips.flat().every((v) => Math.abs(v - rim) < 0.001))
    assert.equal(result.joined.length, 9)
    for (const print of result.prints) {
      assert.ok(print.coverage > 0.9)
      assert.ok(Math.abs(print.flash - (touch ? 0.27 : 1)) < 0.01)
      assert.equal(print.settled, 0)
    }
    assert.ok(result.finale.flare > 0 && result.finale.settled === 0)
    assert.equal(result.finale.widths.length, 6)
    assert.ok(result.finale.widths.every((v) => v > 0.85))
    assert.ok(result.drawn < result.capacity)
    assert.equal(result.gl, 0)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
