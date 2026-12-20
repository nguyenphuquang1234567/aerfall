// Fast simulation check. An automated caster always targets the first
// Warden that locks on. This does not measure frame rate or human difficulty.
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { City, tick, startPhysics } from '../../src/vesperport/physics.js'
import { Grimoire } from '../../src/vesperport/magic.js'
import { nightWatch } from '../../src/vesperport/hunt.js'
import { ledger } from '../../src/vesperport/ledger.js'

await startPhysics()
const city = new City()
try {
  const magic = new Grimoire(city, {}, () => {})
  const watch = (city.watch = nightWatch(new Scene(), city, magic, () => {}))
  const journal = ledger(city)
  for (let i = 0; i < 90 / tick; i++) city.step()
  const idle = { seconds: Math.round(city.time), broken: city.broken, dead: city.residents.dead }
  assert.deepEqual(idle, { seconds: 90, broken: 0, dead: 0 })
  city.warp(new Vector3(0, 36, 0))
  watch.toggle()
  for (let i = 0; i < 130 / tick && !watch.ended && watch.wave < 7; i++) {
    const guard = watch.guards.find((p) => p.body.isEnabled() && p.fixed && p.locked)
    if (guard && !magic.active) magic.trigger(0, guard.pos, guard.pos.clone().sub(city.feet).normalize())
    magic.update(tick, 0)
    city.step()
    journal.update()
  }
  const unlocked = journal.feats.filter((_, i) => journal.has(i)).map(([title]) => title)
  console.log(JSON.stringify({ idle, wave: watch.wave, kills: watch.kills, hits: watch.hits, unlocked }))
  assert.equal(watch.wave, 7)
  assert.ok(unlocked.includes('Clock hunter') && unlocked.includes('The last hour'))
} finally {
  city.dispose()
}
