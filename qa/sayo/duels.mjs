import { evade } from '../hard/evade.mjs'
import { Eaves } from '../../src/sayo/duel.js'
import { kits } from '../../src/combat.js'
import assert from 'node:assert/strict'
for (const kit of kits) {
  const g = new Eaves(() => {}, kit),
    f = g.field
  const hard = process.argv.includes('--hard')
  if (hard) g.setHard(true)
  f.begin(g)
  const seen = []
  let seal = false
  for (let i = 0; i < 180 * 60 && f.state === 'duel'; i++) {
    const a = f.cast
    if (a && !seen.includes(a.id)) seen.push(a.id)
    if (hard && evade(g)) continue

    let x = -g.x,
      z = -g.z,
      stop = 2.39

    const opening = f.phase === 1 && !seen.includes('dive')
    if (a?.id === 'murder') {
      const j = a.beats.findIndex((at, i) => a.t < at + (i === 3 ? 0 : 1.09))
      const u = a.side * [-3.25, 3.25, -2.4, 0][j < 0 ? 3 : j],
        v = 1.89
      x = u * Math.cos(a.yaw) + v * Math.sin(a.yaw) - g.x
      z = -u * Math.sin(a.yaw) + v * Math.cos(a.yaw) - g.z
      stop = 0.34
    } else if (a?.id === 'silence') {
      const i = a.t < a.beats[0] ? 0 : 1
      const p = a.marks[i]
      x = z = 0
      if (p && a.t < a.beats[i] - 0.97) {
        const rot = Math.atan2(p.x, p.z) + (Math.hypot(p.x, p.z) < 7 ? Math.PI / 2 : 0)
        x = p.x - 4.76 * Math.sin(rot) - f.x
        z = p.z - 4.76 * Math.cos(rot) - f.z
        stop = 0.45
      }
      if (a.t > a.beats[1] && !a.contacts) seal = true
    } else if (opening && a?.id === 'sever') {
      const u = a.t < 1.28 ? 2.21 : 0
      x = a.x + u * Math.cos(a.yaw) + 6.81 * Math.sin(a.yaw) - f.x
      z = a.z - u * Math.sin(a.yaw) + 6.81 * Math.cos(a.yaw) - f.z
      stop = 0.32
    } else if (opening && a?.id === 'rake') {
      x = g.x
      z = g.z
      stop = g.distance > 6.2 ? 100 : 0.12
    } else if (opening && a?.id === 'wire') {
      const u = a.t < 2.37 ? 2.43 : 4.06
      x = a.x + u * Math.cos(a.yaw) - f.x
      z = a.z - u * Math.sin(a.yaw) - f.z
      stop = 0.26
    } else if (!f.flightPlan && !f.hpGate) {
      const dt = a?.beats.find((b) => b > a.t) - a?.t
      if (a?.id !== 'silence' && !g.cd.dash && dt >= 0 && dt < 0.145) {
        g.moveDir = Math.atan2(x, z)
        g.press('dash')
      }
      if (!opening && !g.action)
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
    'silent counter',
    seal,
  )
  if (hard) assert.ok(seen.includes('knot') && seen.includes('moonfall'))
  assert.equal(f.state, 'won')
  assert.equal(g.total, hard ? 165000 : 110000)
  assert.ok(seen.includes('murder') && seen.includes('silence') && seal)
}
