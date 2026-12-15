import { evade } from '../hard/evade.mjs'
import { Folio } from '../../src/folio/duel.js'
import { kits } from '../../src/combat.js'
import { maxLife, rim } from '../../src/rift/duel.js'
import assert from 'node:assert/strict'

// Run the simulation through the ordinary press and movement interfaces.
// The player waits for the two whale passes and seeks one bookmark each time.
for (const kit of kits) {
  const g = new Folio(() => {}, kit)
  const f = g.field
  const hard = process.argv.includes('--hard')
  if (hard) g.setHard(true)
  f.begin(g)
  const seen = new Set()
  let saved = false
  for (let i = 0; i < 60 * 210 && f.state === 'duel'; i++) {
    const a = f.cast
    if (a) seen.add(a.id)
    if (hard && evade(g)) continue
    let x = -g.x,
      z = -g.z,
      stop = 2.31
    if (a?.saved) saved = true
    if (a?.id === 'whale' && a.fired < 2) {
      const m = a.marks[a.fired]
      x = z = 0
      if (m) {
        const dx = Math.cos(m.yaw),
          dz = -Math.sin(m.yaw)
        const sign = dx * m.x + dz * m.z > 0 ? -1 : 1
        x = m.x + dx * sign * 4.46 - f.x
        z = m.z + dz * sign * 4.46 - f.z
        stop = 0.32
      }
    } else if (a?.id === 'final' && !a.saved && a.t < a.beats[0]) {
      x = a.spots[0].x - f.x
      z = a.spots[0].z - f.z
      stop = 0.27
    } else if (!f.flightPlan && !f.hpGate) {
      const dt = a?.beats[a.fired] - a?.t
      if (!a?.ultimate && !g.cd.dash && dt > 0 && dt < 0.13) g.press('dash')
      if (!g.action)
        for (const k of ['r', 'q', 'e', 'f', 'attack']) {
          if (!g.cd[k] && g.distance < (k === 'attack' ? 2.88 : k === 'q' || k === 'r' ? 7.9 : 3.6))
            g.press(k)
          if (g.action) break
        }
    }
    const length = Math.hypot(x, z)
    g.tick(1 / 60, length > stop ? x / length : 0, length > stop ? z / length : 0)
    assert.ok(Math.hypot(f.x, f.z) <= rim + 0.0001)
  }
  console.log(kit, f.state, g.time.toFixed(1), f.life, g.total, [...seen], saved)
  if (hard) assert.ok(seen.has('starpost') && seen.has('mosaic'))
  assert.equal(f.state, 'won')
  assert.equal(g.total, hard ? 165000 : maxLife)
  assert.ok(seen.has('whale') && seen.has('final') && saved)
}
