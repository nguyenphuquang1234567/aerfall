import { evade } from '../hard/evade.mjs'
import { Folio, danger } from '../../src/folio/duel.js'
import { kits } from '../../src/combat.js'
import { maxLife, rim } from '../../src/rift/duel.js'
import assert from 'node:assert/strict'

// Run the simulation through the ordinary press and movement interfaces.
// The player waits for the two whale passes and leaves the coral ink before each chapter beat.
for (const kit of kits) {
  const g = new Folio(() => {}, kit)
  const f = g.field
  const hard = process.argv.includes('--hard')
  if (hard) g.setHard(true)
  f.begin(g)
  const seen = new Set()
  let goal,
    beats = 0,
    initialLife
  for (let i = 0; i < 60 * 210 && f.state === 'duel'; i++) {
    const a = f.cast
    if (a) seen.add(a.id)
    if (hard && evade(g)) continue
    let x = -g.x,
      z = -g.z,
      stop = 2.31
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
    } else if (a?.id === 'final') {
      initialLife ??= f.life
      assert.equal(f.life, initialLife, 'bot missed a print')
      beats = a.fired
      const m = a.marks[a.fired]
      if (m && goal?.m !== m) {
        let cost = Infinity
        for (let tx = -12.5; tx <= 12.5; tx += 0.5)
          for (let tz = -12.5; tz <= 12.5; tz += 0.5) {
            const d = Math.hypot(tx, tz)
            if (d < 2.5 || d > 12.8) continue
            if (
              [
                [0, 0],
                [0.5, 0],
                [-0.5, 0],
                [0, 0.5],
                [0, -0.5],
              ].some(([a, b]) => danger(m, tx + a, tz + b))
            )
              continue
            const value = Math.hypot(tx - f.x, tz - f.z) + 0.22 * d
            if (value < cost) {
              cost = value
              goal = { x: tx, z: tz, m }
            }
          }
      }
      x = m ? goal.x - f.x : 0
      z = m ? goal.z - f.z : 0
      stop = 0.14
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
  console.log(kit, f.state, g.time.toFixed(1), f.life, g.total, [...seen], beats)
  if (hard) assert.ok(seen.has('starpost') && seen.has('mosaic'))
  assert.equal(f.state, 'won')
  assert.equal(g.total, hard ? 165000 : maxLife)
  assert.ok(seen.has('whale') && seen.has('final') && beats === 6)
}
