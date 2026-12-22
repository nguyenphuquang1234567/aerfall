import { evade } from '../hard/evade.mjs'
import assert from 'node:assert/strict'
import { BossRift } from '../../src/rift/duel.js'
import { kits } from '../../src/combat.js'
for (const kit of kits) {
  const g = new BossRift(() => {}, kit),
    f = g.field
  const hard = process.argv.includes('--hard')
  if (hard) g.setHard(true)
  f.begin(g)
  const seen = new Set()
  let dodge = 0,
    prior = 0
  for (let i = 0; i < (hard ? 165 : 120) * 60 && f.state === 'duel'; i++) {
    if (f.cast) seen.add(f.cast.id)
    if (hard && evade(g)) continue
    const a = f.cast,
      k = a?.id
    let dx = -g.x / g.distance,
      dz = -g.z / g.distance
    if (k === 'lastBow' && a.t < a.beats[2]) {
      const i = a.t < a.beats[0] ? 0 : a.t < a.beats[1] ? 1 : 2
      const p = a.spots[Math.min(1, i)]
      dx = dz = 0
      if (p) {
        const sign = i === 0 ? 1 : -1
        const d = sign * ((f.x - p.x) * p.c - (f.z - p.z) * p.s)
        if (d < (i < 2 ? 2.4 : 4)) {
          dx = p.c * sign
          dz = -p.s * sign
        }
      }
    } else if (k === 'cathedral' && a.t < 5.32) {
      const j = a.beats.findIndex((b) => b > a.t)
      const c = Math.cos(a.yaw),
        s = Math.sin(a.yaw)
      const x = f.x * c - f.z * s,
        n = j === 1 ? 0 : 2.5
      const u = 2 * (Math.round((x - n) / 5) * 5 + n - x)
      dx = c * Math.max(-1, Math.min(1, u))
      dz = -s * Math.max(-1, Math.min(1, u))
    } else {
      if (g.distance < 2.85) dx = dz = 0
      const dangerTime =
        k === 'surge' ? 1.22 + (g.distance - 1) / 11 - a.t : a?.beats.find((t) => t >= a.t) - a?.t
      if (!g.cd.dash && dangerTime >= 0 && dangerTime < 0.15) {
        g.moveDir = Math.atan2(-g.x, -g.z)
        g.press('dash')
      }
      if (
        (!g.action || (g.yozora && g.action.t >= g.moves[g.action.id].cancel)) &&
        !f.flightPlan &&
        !f.hpGate
      ) {
        const current = g.action
        for (const id of ['r', 'q', 'e', 'f', 'attack']) {
          if (!g.cd[id] && g.distance < (id === 'attack' ? 2.99 : id === 'q' || id === 'r' ? 9 : 4.1))
            g.press(id)
          if (g.action !== current) break
        }
      }
    }
    g.tick(1 / 60, dx, dz)
    if (prior !== f.dodge) {
      prior = f.dodge
      dodge++
    }
  }
  if (hard) assert.ok(seen.has('cadence') && seen.has('requiem'))
  assert.equal(f.state, 'won', kit)
  assert.equal(g.total, hard ? 165000 : 110000)
  console.log(kit, f.state, g.time.toFixed(2), f.life, g.hp, dodge - 1)
}
