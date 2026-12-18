// A full duel from fresh HP. The driver knows the visible telegraphs,
// but can only send movement and ordinary button inputs.
import { pilot } from './pilot.mjs'
import { Kurome } from '../../src/kurome/duel.js'
import { kits } from '../../src/combat.js'
import assert from 'node:assert/strict'
for (const kit of kits) {
  const g = new Kurome(() => {}, kit),
    f = g.field
  if (process.env.HARD) g.setHard(true)
  f.enter(g)
  f.begin(g)
  const seen = new Set()
  for (let i = 0; i < 60 * (g.hard ? 420 : 240) && f.state === 'duel'; i++) {
    if (f.cast?.ultimate) seen.add(f.cast.id)
    g.tick(1 / 60, ...pilot(g))
  }
  console.log(kit, f.state, f.fightTime.toFixed(2), f.life, g.hp, [...seen])
  assert.equal(f.state, 'won')
  assert.equal(seen.size, g.hard ? 3 : 2)
}
