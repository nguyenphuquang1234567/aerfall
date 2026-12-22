import { evade } from './athy/controller.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Athanasia, moves, danger, clips } from '../src/athy/duel.js'
import { kits } from '../src/combat.js'
import { vitality } from '../src/rift/duel.js'
import { existsSync } from 'node:fs'
const start = (kit, events = () => {}) => {
  const g = new Athanasia(events, kit)
  g.field.begin(g)
  return g
}
test('Normal only, four ordinary spells and two ultimates with playable cues', () => {
  assert.equal(Object.keys(moves).length, 6)
  assert.equal(Object.values(moves).filter((a) => a.ultimate).length, 2)
  for (const key of clips) assert.ok(existsSync('public/sfx/' + key + '.wav'), key)
  for (const a of Object.values(moves)) {
    for (const [, k] of a.notes) assert.ok(clips.includes('at_' + k))
    for (const [, , k] of a.strikes) assert.ok(clips.includes('at_' + k))
  }
  const g = new Athanasia(() => {})
  g.setHard(true)
  assert.equal(g.hard, false)
})
test('distance, commitment, running, repeat lock and cooldown change her choice', () => {
  const g = start(),
    f = g.field
  g.z = 2
  assert.equal(f.select(g), 'foil')
  f.readyAt.foil = 8
  g.vx = 4.4
  assert.equal(f.select(g), 'rose')
  g.z = 5
  g.vx = 0
  f.previous = 'rose'
  assert.equal(f.select(g), 'moth')
  g.z = 2
  g.press('attack')
  assert.equal(f.select(g), 'well')
})
function drive(g, hz = 60, answer = 'timed') {
  const f = g.field,
    a = f.cast
  for (let j = 0; j < hz * 23 && a === f.cast; j++) {
    let { x, z, clash, stop } = evade(g)
    if (clash && answer !== 'held') g.press('attack')
    if (answer === 'early' && a.t >= 15.67 && a.t < 15.79) g.press('attack')
    const d = Math.hypot(x, z)
    if (d <= stop) x = z = 0
    else {
      x /= d
      z /= d
    }
    g.tick(1 / hz, x, z, answer === 'held' && a.t > 15.34)
  }
  assert.equal(f.cast, null)
  return a
}
for (const kit of kits)
  test(kit + ' · beat every move at 30, 60 and 120 Hz using movement and a fresh attack', () => {
    for (const hz of [30, 60, 120])
      for (const id in moves) {
        let hits = 0
        const g = start(kit, (e) => {
            if (e === 'accent') hits++
          }),
          f = g.field
        f.oz = 0
        g.z = 7
        f.resolve(g)
        f.conduct(g, id)
        const a = drive(g, hz)
        assert.equal(f.life, vitality, [kit, id, hz, a.saved])
        assert.equal(hits, a.beats.length)
        assert.equal(a.saved, hits)
        if (a.ultimate) assert.equal(f.open, 2.75)
        if (id === 'verdict') {
          assert.equal(a.broken, 3)
          assert.ok(a.deflected >= 16.5 && a.deflected < 17.05)
        }
      }
  })
for (const id in moves)
  test(id + ' · ignoring every warning causes damage', () => {
    const g = start(),
      f = g.field
    f.conduct(g, id)
    const a = f.cast
    for (let i = 0; i < 1500 && f.cast; i++) g.tick(1 / 60)
    assert.ok(f.life < vitality)
    if (id === 'verdict') assert.ok(!a.deflected)
  })
for (const answer of ['held', 'early'])
  test(answer + ' attack cannot parry the execution, even with 3 broken seals', () => {
    const g = start(),
      f = g.field
    f.conduct(g, 'verdict')
    const a = drive(g, 60, answer)
    assert.equal(a.broken, 3)
    assert.equal(!!a.deflected, false)
    assert.equal(!!a.attempted, answer === 'early')
    assert.equal(f.life, vitality - 10200)
  })
test('one clasp alone cannot break the sentence', () => {
  const g = start(),
    f = g.field
  f.conduct(g, 'verdict')
  const a = f.cast
  a.broken = 1
  a.t = 16.66
  g.press('attack')
  assert.ok(!a.deflected && danger(a, 4, 0, 0))
})
test('the second thrust returns after passing the player and actually reaches its marked endpoint', () => {
  const g = start(),
    f = g.field
  g.z = 3
  f.resolve(g)
  f.conduct(g, 'foil')
  for (let i = 0; i < 130; i++) {
    g.tick(1 / 60)
    const a = f.cast
    if (a.t > 1.24 && a.t < 1.42) {
      assert.ok(f.oz > f.z)
      assert.ok(Math.abs(f.oz - a.spots[0].end.z) < 1e-5)
    }
  }
  assert.ok(f.cast.spots[1].c < 0)
})
test('the gravity well changes position even without player input', () => {
  const g = start(),
    f = g.field
  f.conduct(g, 'well')
  const before = g.distance
  for (let i = 0; i < 60; i++) g.tick(1 / 60)
  assert.ok(g.distance < before - 1.85)
})
test('guard break interrupts a normal and amplifies damage', () => {
  const g = start(),
    f = g.field
  f.conduct(g, 'moth')
  g.damage(10700)
  g.tick(1 / 60)
  assert.equal(f.cast, null)
  assert.equal(f.open, 2.75)
  assert.equal(g.damage(1000), 1480)
})
test('gates protect both finales, including a transition during repositioning', () => {
  const g = start(),
    f = g.field
  f.approach(g, 'well')
  for (let i = 0; i < 35; i++) g.tick(1 / 60)
  for (const id of ['palace', 'verdict']) {
    g.damage(1e7)
    assert.equal(g.hp, g.gateHP)
    for (let i = 0; i < 210 && !f.cast; i++) g.tick(1 / 60)
    assert.equal(f.cast.id, id)
    assert.ok(Math.hypot(f.ox, f.oz) < 0.001)
    g.press('r')
    assert.equal(g.action, null)
    g.damage(1e7)
    assert.ok(g.hp > 0)
    drive(g)
  }
  g.damage(1e7)
  g.tick(1 / 60)
  assert.equal(f.state, 'won')
})
test('both thrusts finish on their finite warning cap at long range and near the rim', () => {
  for (const hz of [20, 30, 60, 120]) {
    for (const [ox, oz, px, pz] of [
      [0, 0, 4.4, 10.5],
      [-4.2, 4.7, 11.1, 6.64],
      [4.1, -5.1, -8.8, -9.1],
      [0.9, 4.4, -0.32, 2.1],
    ]) {
      const g = start(),
        f = g.field
      f.ox = ox
      f.oz = oz
      g.x = px - ox
      g.z = pz - oz
      f.resolve(g)
      f.conduct(g, 'foil')
      const a = f.cast
      let completed = 0
      while (a.fired < 2 && a.t < 3) {
        const i = a.fired
        g.tick(1 / hz)
        const p = a.spots[i]
        if (!p) continue
        const x = p.end.x,
          z = p.end.z
        assert.ok(Math.hypot(x, z) <= 13.43001)
        assert.ok(Math.abs((x - p.x) * p.c - (z - p.z) * p.s) < 1e-6)
        assert.equal(danger(a, i, x - 0.01 * p.s, z - 0.01 * p.c), true)
        assert.equal(danger(a, i, x + 0.01 * p.s, z + 0.01 * p.c), false)
        assert.equal(danger(a, i, x - 0.03 * p.s + 1.62 * p.c, z - 0.03 * p.c - 1.62 * p.s), false)
        if (i < a.fired) {
          assert.ok(Math.hypot(x - f.ox, z - f.oz) < 1e-6)
          if (i === 0) assert.ok(p.range >= Math.hypot(px - ox, pz - oz) - 0.0001)
          completed++
        }
      }
      assert.equal(completed, 2)
    }
  }
})
test('the three placed towers cast directional shadows and the last narrows', () => {
  const g = start(),
    f = g.field
  f.ox = f.oz = 0
  g.z = 5
  f.resolve(g)
  f.conduct(g, 'palace')
  const a = f.cast
  for (let i = 0; i < 600 && a.fired < 3; i++) g.tick(1 / 60)
  assert.equal(a.spots.length, 3)
  for (let j = 0; j < 3; j++) {
    const b = a.spots[j],
      x = b.x + 2 * b.s,
      z = b.z + 2 * b.c
    assert.ok(Math.hypot(b.x, b.z) < 7.001)
    assert.equal(danger(a, 3 + j, x, z), false)
    assert.equal(danger(a, 3 + j, b.x - 2 * b.s, b.z - 2 * b.c), true)
    assert.equal(danger(a, 3 + j, x + 1.52 * b.c, z - 1.52 * b.s), j === 2)
    assert.equal(danger(a, 3 + j, x + 7 * b.s, z + 7 * b.c), true)
  }
})
