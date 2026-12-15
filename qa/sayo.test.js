import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { Eaves, arts, danger, holdTime, gap, front, wave } from '../src/sayo/duel.js'
import { maxLife, vitality, rim } from '../src/rift/duel.js'
import { kits } from '../src/combat.js'

function fight(id, range = 7) {
  const events = []
  const g = new Eaves((name, data) => events.push({ name, data, t: g.field.cast?.t }), 'nightbloom')
  const f = g.field
  f.begin(g)
  f.oz = 0
  g.z = range
  f.resolve(g)
  f.idle = 1000
  if (id) f.conduct(g, id)
  return { g, f, events, a: f.cast }
}
function until(g, t, hz = 60) {
  const a = g.field.cast
  for (let i = 0; i < 12 * hz && a === g.field.cast && a.t < t; i++) g.tick(1 / hz)
}
test('The Silent Eaves has four attacks, two finishers, all kits and distinct hit cues', () => {
  const { g } = fight()
  const scores = Object.values(arts)
  assert.equal(scores.length, 6)
  assert.equal(scores.filter((m) => m.ultimate).length, 2)
  assert.equal(new Set(scores.map((m) => m.hit.join('-'))).size, 6)
  const found = new Set()
  for (let i = 0; i < kits.length; i++) {
    found.add(g.kit)
    g.press('swap')
  }
  assert.deepEqual(found, new Set(kits))
})
for (const [id, art] of Object.entries(arts)) {
  test(id + ' contacts, audio files and hit events share the score', () => {
    const { g, events } = fight(id, id === 'rake' ? 3 : 7)
    until(g, art.length)
    const contacts = events.filter((e) => e.name === 'accent')
    assert.equal(contacts.length, art.beats.length)
    for (const [i, b] of art.beats.entries()) {
      const dt = contacts[i].t - b
      assert.ok(dt >= 0 && dt <= 1 / 60 + 1e-6)
      assert.ok(
        events.some((e) => e.name === 'cue' && e.data[0] === 's_' + art.hit[i] && e.t === contacts[i].t),
      )
    }
    for (const e of events)
      if (e.name === 'cue') assert.ok(existsSync('public/sfx/' + e.data[0] + '.wav'), e.data[0])
  })
}
for (const hz of [30, 60, 120])
  test('Red Afterimage passes through a stationary player at ' + hz + ' Hz', () => {
    const { g, f } = fight('sever')
    until(g, 1.12, hz)
    assert.equal(f.life, vitality)
    until(g, 1.17, hz)
    assert.equal(f.life, vitality - arts.sever.power)
    assert.ok(Math.abs(f.z - 7) < 0.001)
    until(g, 2.4, hz)
    assert.equal(f.life, vitality - arts.sever.power)
  })
test('A stationary half-light guard only protects against one side', () => {
  const { a } = fight('rake')
  for (const sign of [-1, 1]) {
    assert.equal(danger(a, 0, 0, sign * 3), sign === 1)
    assert.equal(danger(a, 1, 0, sign * 3), sign === -1)
  }
  assert.equal(danger(a, 0, 0, 4.31), false)
  assert.equal(danger(a, 1, 0, -5.14), false)
})
test('Crossing a live thread costs one hit. The central snap costs another', () => {
  const { g, f, a } = fight('wire')
  assert.equal(danger(a, 0, 2.1, 6), false)
  assert.equal(danger(a, 1, 2.1, 6), true)
  assert.equal(danger(a, 0, 4.18, 6), true)
  until(g, 2.36)
  assert.equal(f.life, vitality - a.power)
  until(g, 3.2)
  assert.equal(f.life, vitality - 2 * a.power)
})
test('Dive ring expands independently of the initial landing and ends at the rim', () => {
  const { a } = fight('dive')
  a.t = a.beats[0] + 0.38
  assert.equal(danger(a, 1, 3.2, 7), false)
  a.t += 0.36
  assert.equal(danger(a, 1, wave(0.74), 7), true)
  assert.equal(danger(a, 1, 2, 7), false)
  assert.equal(danger(a, 0, 2, 7), true)
})
test('Feather walls rotate with the cast and leave the indicated passage open', () => {
  const { a } = fight('murder')
  a.yaw = 0.87
  const at = (i, u, v) =>
    danger(a, i, Math.sin(a.yaw) * v + Math.cos(a.yaw) * u, Math.cos(a.yaw) * v - Math.sin(a.yaw) * u)
  for (let j = 0; j < 3; j++) {
    a.t = a.beats[j] + 0.82
    const v = front(0.82),
      safe = gap(a, j)
    assert.equal(at(j, safe, v), false)
    assert.equal(at(j, safe + 2.22, v), true)
    assert.equal(at(j, safe + 2.22, v + 1.1), false)
  }
  assert.equal(at(3, 2.87, 0), false)
  assert.equal(at(3, 2.9, 0), true)
})
test('Leave both shadows, hold on the two heartbeats and earn a guard break', () => {
  const { g, f, a, events } = fight('silence')
  for (const [i, b] of a.beats.entries()) {
    until(g, b - holdTime - 1.21)
    g.x = i ? 0 : 5
    until(g, b - 0.14)
    assert.ok(a.marks[i].watch && f.shelter)
    until(g, b + 0.02)
    assert.equal(a.contacts, 0)
  }
  until(g, a.length)
  assert.ok(f.open > 2.7)
  assert.equal(f.life, vitality)
  assert.deepEqual(
    events.filter((e) => e.name === 'hush').map((e) => e.data),
    [true, false, true, false],
  )
  assert.equal(g.damage(100), 148)
})
test('A late dodge outside the shadow is detected even if Liora returns', () => {
  const { g, f, a } = fight('silence')
  until(g, 0.8)
  g.x = 5
  until(g, 2.9)
  g.x = 6
  until(g, 3)
  g.x = 5
  assert.ok(a.marks[0].moved)
  until(g, 3.33)
  g.press('dash')
  until(g, 3.51)
  assert.equal(f.life, vitality - 5400)
})
test('The phase gate stops excess damage and centres the next ultimate', () => {
  const { g, f } = fight()
  f.idle = 0
  assert.equal(g.damage(maxLife), 35200)
  for (let i = 0; i < 180 && f.phase < 2; i++) g.tick(1 / 60)
  assert.equal(f.cast.id, 'murder')
  assert.equal(f.phase, 2)
  assert.equal(g.damage(maxLife), 37400)
  g.press('r')
  assert.equal(g.action, null)
  for (let i = 0; i < 720 && f.phase < 3; i++) g.tick(1 / 60)
  assert.equal(f.cast.id, 'silence')
  assert.equal(f.phase, 3)
  assert.ok(Math.hypot(f.ox, f.oz) < 0.01)
  assert.ok(Math.hypot(f.x, f.z) <= rim)
})
test('A broken guard during a vault waits until both feet return', () => {
  const { g, f } = fight('dive')
  until(g, 0.81)
  f.poise = 0
  until(g, 1.36)
  assert.equal(f.cast.id, 'dive')
  until(g, 1.63)
  assert.equal(f.cast, null)
  assert.ok(f.open > 2.5)
})

test('The last flock keeps its passage cue until the birds have crossed the arena', () => {
  const { a, f } = fight('murder')
  a.t = a.beats[2] + 0.82
  assert.equal(f.hint, arts.murder.cue)
  a.t = a.beats[2] + 1.43
  assert.match(f.hint, /Collapse/)
})
