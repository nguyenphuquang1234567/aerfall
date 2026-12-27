// Measure the actual 60 Hz poses submitted to the skin. A correct muzzle
// position alone misses a roll flip anywhere further down the spine.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { create, out } from './setup.mjs'
import { evade } from './controller.js'
const { b, p, errors } = await create()
try {
  await p.evaluate('window.evade=' + evade.toString())
  const rows = await p.evaluate(() => {
    const { g, frame, effects, cam } = qa
    const f = g.field
    const rig = effects.getObjectByName('Ice dragon · sovereign')
    const jets = ['breath', 'fork 1', 'fork 2'].map((n) => effects.getObjectByName('Ice dragon · ' + n))
    const spine = rig.material.uniforms.spine.value
    const position = rig.position.clone(),
      scale = position.clone()
    const rotation = rig.quaternion.clone(),
      previous = spine.map(() => rotation.clone())
    const valid = spine.map(() => false)
    const deg = 180 / Math.PI
    const rows = []
    for (const path of ['still', 'evade', 'clockwise', 'counterclockwise', 'near']) {
      f.begin(g)
      f.move(g, 0, 0)
      g.x = 0
      g.z = path === 'near' ? 1.51 : 7
      g.yaw = Math.PI
      f.resolve(g)
      f.life = 18640
      f.yaw = 0
      f.cast = null
      f.idle = 150
      cam.reset()
      frame(0, false)
      f.conduct(g, 'wyrm')
      const a = f.cast
      valid.fill(false)
      let frames = 0,
        entry = 0,
        skull = 0,
        attack = 0,
        bend = 0,
        contacts = 0,
        maxOffset = 0
      while (f.cast === a && frames < 1360) {
        const beat = a.fired
        if (path === 'evade') {
          const m = evade(g),
            d = Math.hypot(m.x, m.z)
          g.tick(1 / 60, d > m.stop ? m.x / d : 0, d > m.stop ? m.z / d : 0)
        } else if (path === 'clockwise' || path === 'counterclockwise') {
          const sign = path === 'clockwise' ? 1 : -1
          g.tick(1 / 60, (sign * g.z) / g.distance, (-sign * g.x) / g.distance)
        } else g.tick(1 / 60)
        frame(0, false)
        frames++
        if (a.fired !== beat) {
          const group = a.spots.filter((m) => m.i === beat)
          for (const [j, jet] of jets.entries()) {
            const mark = group[j]
            if (jet.visible !== !!mark) throw Error('wrong stream count ' + path + ' ' + beat)
            if (!mark) continue
            // Positions are in lake coordinates. A moving sweep may have
            // travelled a fraction of a frame beyond its centre.
            const tip = position.set(0, 0, jet.scale.z).applyQuaternion(jet.quaternion).add(jet.position)
            const offset = Math.hypot(tip.x - mark.x, tip.y - 0.14, tip.z - mark.z)
            if (!(offset <= (mark.sweep ? 0.04 * mark.h : 1e-5))) throw Error('missed print ' + offset)
            if (!mark.sweep) maxOffset = Math.max(maxOffset, offset)
            contacts++
          }
        }
        if (!rig.visible) continue
        for (let j = 0; j < spine.length; j++) {
          const matrix = spine[j]
          if (!matrix.elements.every(Number.isFinite)) throw Error('invalid joint ' + j)
          if (matrix.determinant() < 0.00001) continue
          matrix.decompose(position, rotation, scale)
          if (valid[j]) {
            const delta = deg * previous[j].angleTo(rotation)
            if (a.t < a.tells[0]) entry = Math.max(entry, delta)
            else if (j === 0) skull = Math.max(skull, delta)
            else attack = Math.max(attack, delta)
          }
          // Slots 0..11 are rigid attachments. The continuous curve begins at 12.
          if (j > 12 && valid[j - 1]) bend = Math.max(bend, deg * previous[j - 1].angleTo(rotation))
          previous[j].copy(rotation)
          valid[j] = true
        }
      }
      if (a.fired !== 8 || !valid.every(Boolean)) throw Error('incomplete cast ' + path)
      rows.push({ path, frames, entry, skull, attack, bend, contacts, maxOffset })
    }
    return rows
  })
  assert.deepEqual(errors, [])
  console.table(rows)
  for (const r of rows) {
    assert.equal(r.contacts, 17)
    assert.ok(
      Math.abs(r.frames - 1344) <= 1 && r.entry < 9 && r.skull < 9 && r.attack < 9 && r.bend < 32,
      JSON.stringify(r),
    )
  }
  writeFileSync(out + 'flight.json', JSON.stringify(rows, null, 2) + '\n')
} finally {
  await b.close()
}
