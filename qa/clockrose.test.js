import { castInEncounter } from './lunarch/cast.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Clockrose, moves, danger, travel, footprint, sealPower } from '../src/clockrose/garden.js'
import { kits } from '../src/combat.js'
import { maxLife, vitality, rim } from '../src/rift/duel.js'
const setup = (kit = 'nightbloom') => {
  const log = []
  const g = new Clockrose((name, v) => log.push({ name, v, time: g.field.clock }), kit)
  const f = g.field
  f.begin(g)
  f.oz = 0
  g.z = 7
  f.resolve(g)
  return { f, g, log }
}
function run(g, sec, hz = 60, x = 0, z = 0) {
  for (let i = 0; i < Math.round(sec * hz); i++) g.tick(1 / hz, x, z)
}
for (const hz of [24, 60, 120])
  test('Clockrose timing and contact sounds at ' + hz + ' Hz', () => {
    for (const [id, m] of Object.entries(moves)) {
      const { g, f, log } = setup()
      f.conduct(g, id)
      run(g, m.length + 0.03, hz)
      const played = log.filter((e) => e.name === 'accent')
      assert.equal(played.length, m.beats.length, id)
      played.forEach((ev, i) => {
        assert.ok(Math.abs(ev.time - m.beats[i]) < 1.001 / hz)
        const cue = log[log.indexOf(ev) + 1]
        assert.equal(cue.name, 'cue')
        assert.equal(cue.v[0], 'm_' + m.sound)
        assert.equal(cue.time, ev.time)
      })
      assert.equal(f.cast, null)
      if (id === 'flock') assert.equal(f.life, vitality - 2 * m.power)
      if (id === 'lunge') assert.equal(f.life, vitality - m.power)
      if (id === 'cocoon') assert.equal(f.life, vitality - m.power)
    }
  })
test('Moving flock, lunge, petals and clock boundaries', () => {
  const { g, f } = setup()
  const choose = (id) => {
    f.conduct(g, id)
    return f.cast
  }
  let a = choose('flock')
  a.t = a.beats[0] + 0.6
  assert.ok(danger(a, 0, 0, travel(0.6)))
  assert.ok(!danger(a, 0, 0, travel(0.6) - 2))
  a = choose('lunge')
  assert.ok(danger(a, 0, 1.41, 3) && !danger(a, 0, 1.43, 3))
  a = choose('briar')
  assert.ok(danger(a, 0, 0, 3) && !danger(a, 1, 0, 3))
  assert.ok(!danger(a, 0, 0, 6) && danger(a, 1, 0, 6))
  a = choose('dial')
  assert.ok(danger(a, 0, 0, 8) && !danger(a, 1, 0, 8) && danger(a, 2, 0, 8))
  assert.ok(!danger(a, 3, 0, 5.4) && danger(a, 3, 0, 5.43))
})
test('Keepsake plays the route backwards in stage space', () => {
  const { f, g } = setup()
  f.conduct(g, 'echo')
  run(g, 1.56, 60, 1, 0)
  const a = f.cast
  assert.equal(a.spots.length, 5)
  for (let i = 0; i < 4; i++) assert.ok(footprint(a, i).x > footprint(a, i + 1).x)
  assert.ok(!danger(a, 0, 0, 7) && danger(a, 4, 0, 7))
})
test('Cocoon shatters once and refunds a vulnerable window', () => {
  const { g, f, log } = setup()
  f.conduct(g, 'cocoon')
  g.press('r')
  assert.equal(g.action, null)
  run(g, 2)
  g.damage(sealPower - 1)
  assert.equal(f.cast.seal, 1)
  g.damage(1)
  g.damage(500)
  assert.ok(f.cast.broken)
  run(g, 1.62)
  assert.equal(f.life, vitality)
  assert.ok(f.open > 2)
  assert.equal(g.damage(100), 148)
  assert.equal(log.filter((e) => e.name === 'accent').length, 1)
  assert.ok(!log.some((e) => e.v?.[0] === 'm_midnight'))
})
test('Failed cocoon penetrates dash, camera and arena stay bounded', () => {
  const { g, f } = setup()
  f.conduct(g, 'cocoon')
  run(g, 6.6, 60, 0, 1)
  g.press('dash')
  run(g, 0.2)
  assert.equal(f.life, vitality - 10500)
  assert.ok(Math.hypot(f.x, f.z) <= rim + 0.00001)
})
test('Swapping and casting across all active kits', () => {
  for (const kit of kits) {
    for (const id of ['q', 'e', 'f', 'r']) {
      const { g, f } = setup(kit)
      g.z = 2.64
      f.idle = 50
      castInEncounter(g, id, run, 0.2)
      assert.ok(g.hp < maxLife, kit + ' ' + id)
      g.press('swap')
      run(g, 1)
      assert.notEqual(g.kit, kit)
    }
  }
})
test('A perfect dash rewards timing and guard break interrupts normal actions', () => {
  const { f, g } = setup()
  f.conduct(g, 'lunge')
  f.life -= 1500
  f.poise = 2600
  run(g, 1.04)
  g.moveDir = 0
  g.press('dash')
  run(g, 0.23)
  assert.equal(f.life, vitality - 940)
  assert.ok(f.open > 0)
  assert.equal(f.cast, null)
})
