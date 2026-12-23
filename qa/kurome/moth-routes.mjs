// Start in melee, at range, and along the rail. The pilot can walk, but
// cannot look ahead, use a skill or dash through a missed transition.
import { Kurome } from '../../src/kurome/duel.js'
import { pilot } from './pilot.mjs'
import { kits } from '../../src/combat.js'
import assert from 'node:assert/strict'
const radii = [1.26, 3.3, 9, 12.89, 13.34, 13.5]
for (const delay of [0.32, 0.44]) {
  let count = 0,
    unhurt = 0
  const contacts = {}
  for (let j = 0; j < 60; j++)
    for (let k = 0; k < radii.length; k++)
      for (let side = 0; side < 2; side++) {
        const g = new Kurome(() => {}, kits[j % kits.length]),
          f = g.field
        g.setHard(true)
        f.enter(g)
        f.begin(g)
        f.serial = side
        f.move(g, 0, 0)
        const angle = (j * Math.PI) / 30
        f.view = angle * 0.78 + k * 0.77
        f.x = g.x = radii[k] * Math.sin(angle)
        f.z = g.z = radii[k] * Math.cos(angle)
        f.conduct(g, 'moth')
        const cast = f.cast
        while (f.cast) {
          const p = f.current
          const move = p && f.cast.t - p.start >= delay ? pilot(g, false) : [0, 0]
          g.tick(1 / 60, ...move)
          assert.equal(g.action, null)
        }
        assert.equal(cast.fired, 5)
        if (f.life === 18640) unhurt++
        for (const p of cast.marks) if (p.landed) contacts[p.kind] = (contacts[p.kind] || 0) + 1
        count++
      }
  console.log({ delay, count, unhurt, contacts })
  if (delay === 0.32) assert.equal(unhurt, count)
  else assert.ok(unhurt < count, 'Late exits should be punished')
}
