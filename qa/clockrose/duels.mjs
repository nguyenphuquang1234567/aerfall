import { evade } from '../hard/evade.mjs'
import { Clockrose, handAngle } from '../../src/clockrose/garden.js'
import { kits } from '../../src/combat.js'
import assert from 'node:assert/strict'
for (const kit of kits) {
  const g = new Clockrose(() => {}, kit),
    f = g.field
  const hard = process.argv.includes('--hard')
  if (hard) g.setHard(true)
  f.begin(g)
  const seen = new Set()
  let seal = false
  for (let i = 0; i < 180 * 60 && f.state === 'duel'; i++) {
    const a = f.cast
    if (a) seen.add(a.id)
    if (hard && evade(g)) continue
    if (a?.broken) seal = true
    let x = -g.x,
      z = -g.z,
      stop = 2.39
    if (a?.id === 'dial' && a.t < a.beats[3]) {
      const idx = a.beats.findIndex((b) => b > a.t)
      const heading = handAngle(a, Math.min(2, idx)) + Math.PI / 4
      x = 3.8 * Math.sin(heading) - g.x
      z = 3.8 * Math.cos(heading) - g.z
      stop = 0.27
    } else if (!f.flightPlan && !f.hpGate) {
      const dt = a?.beats.find((b) => b > a.t) - a?.t
      if (a?.id !== 'cocoon' && !g.cd.dash && dt >= 0 && dt < 0.145) {
        g.moveDir = Math.atan2(x, z)
        g.press('dash')
      }
      if (!g.action)
        for (const k of ['r', 'q', 'e', 'f', 'attack']) {
          if (g.distance < (k === 'attack' ? 2.91 : k === 'r' || k === 'q' ? 8 : 3.68) && !g.cd[k])
            g.press(k)
          if (g.action) break
        }
    }
    const length = Math.hypot(x, z)
    g.tick(1 / 60, length > stop ? x / length : 0, length > stop ? z / length : 0)
  }
  console.log(
    kit,
    f.state,
    g.time.toFixed(1),
    f.life,
    g.total,
    [...seen].join(','),
    'cocoon broken',
    seal,
  )
  if (hard) assert.ok(seen.has('pendulum') && seen.has('hourglass'))
  assert.equal(f.state, 'won')
  assert.equal(g.total, hard ? 165000 : 110000)
  assert.ok(seen.has('dial') && seen.has('cocoon') && seal)
}
