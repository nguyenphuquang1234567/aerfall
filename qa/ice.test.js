import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { IceQueen, inside, iceMoves, iceClips, threatened } from '../src/ice/duel.js'
import { vitality, rim } from '../src/rift/duel.js'
import { kits } from '../src/combat.js'
import { evade } from './ice/controller.js'
function fight(kit = 'nightbloom', emit = () => {}) {
  const g = new IceQueen(emit, kit)
  g.field.begin(g)
  return g
}
test('Ice Queen is Normal only with four spells, two ultimates and a local sound bank', () => {
  const g = new IceQueen(() => {})
  g.setHard(true)
  assert.equal(g.hard, false)
  assert.equal(Object.values(iceMoves).filter((a) => a.ultimate).length, 2)
  assert.equal(Object.keys(iceMoves).length, 6)
  assert.equal(g.maxLife, 110000)
  for (const key of iceClips) assert.ok(existsSync('public/sfx/' + key + '.wav'), key)
  assert.ok(existsSync('public/assets/icequeen.glb'))
})
test('Every mark is locked, has a unique hit, and uses the advertised orientation and footprint', () => {
  for (const id in iceMoves) {
    const events = []
    const g = fight('viridia', (key, d) => events.push([key, d])),
      f = g.field
    f.conduct(g, id)
    const a = f.cast
    let life = vitality
    for (let i = 0; i < a.beats.length; i++) {
      while (a.marked <= i) g.tick(1 / 60)
      const p = a.spots.find((m) => m.i === i)
      assert.ok(inside(p, p.x, p.z))
      assert.ok(inside(p, p.x + p.c * p.w * 0.99, p.z - p.s * p.w * 0.99))
      assert.ok(!inside(p, p.x + p.c * p.w * 1.01, p.z - p.s * p.w * 1.01))
      assert.ok(!inside(p, p.x + p.s * p.h * 1.01, p.z + p.c * p.h * 1.01))
      const snapshot = { ...p }
      g.x = (p.safe ? a.cx : p.x) - f.ox
      g.z = (p.safe ? a.cz : p.z) - f.oz
      while (a.t < a.beats[i]) g.tick(1 / 60)
      assert.deepEqual(snapshot, p)
      life -= a.power[i]
      assert.equal(f.life, life, id + ' #' + i)
    }
    while (f.cast) g.tick(1 / 60)
    assert.equal(events.filter((e) => e[0] === 'accent').length, a.beats.length)
    for (const [event, payload] of events)
      if (event === 'cue') assert.ok(iceClips.includes(payload[0]), payload[0])
  }
})
test('All 12 weapon kits can avoid all six attacks with ordinary movement', () => {
  for (const kit of kits)
    for (const id in iceMoves) {
      const g = fight(kit),
        f = g.field
      f.conduct(g, id)
      for (let i = 0; i < 720 && f.cast; i++) {
        const { x, z, stop } = evade(g)
        const d = Math.hypot(x, z)
        g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? z / d : 0)
        assert.ok(Math.hypot(f.x, f.z) <= rim + 1e-5)
      }
      assert.equal(f.life, vitality, kit + ' ' + id)
      assert.equal(f.cast, null)
    }
})
test('A stationary target gets hit, dash timing works and a lethal bite cancels later beats', () => {
  const g = fight(),
    f = g.field
  f.conduct(g, 'needles')
  for (let i = 0; i < 57; i++) g.tick(1 / 60)
  g.press('dash')
  for (let i = 0; i < 10; i++) g.tick(1 / 60)
  assert.equal(f.life, vitality)
  assert.ok(f.dodge > 0)
  const h = fight()
  h.field.life = 500
  h.field.conduct(h, 'maw')
  for (let i = 0; i < 210; i++) h.tick(1 / 60)
  assert.equal(h.field.state, 'lost')
  assert.equal(h.field.cast, null)
})
test('Normal phase gates, R lockout, final win and break recovery', () => {
  const g = fight(),
    f = g.field
  f.poise = 0
  g.tick(0.01)
  assert.ok(f.open)
  for (const id of ['whale', 'sun']) {
    g.damage(999999)
    for (let j = 0; j < 190 && !f.cast; j++) g.tick(1 / 60)
    assert.equal(f.cast.id, id)
    for (let j = 0; j < 96; j++) g.tick(1 / 60)
    g.press('r')
    assert.equal(g.action, null)
    while (f.cast) g.tick(1 / 60)
  }
  g.damage(999999)
  g.tick(0.02)
  assert.equal(f.state, 'won')
})
test('Even a breach baited at the arena edge lands on the lake', () => {
  for (const d of [1.3, 4, 6.1, 10, 13.49])
    for (let i = 0; i < 12; i++) {
      const g = fight(),
        f = g.field
      f.move(g, 0, 0)
      g.x = d * Math.cos(i)
      g.z = d * Math.sin(i)
      f.resolve(g)
      f.conduct(g, 'whale')
      for (let j = 0; j < 200; j++) g.tick(1 / 60)
      const m = f.cast.spots[1]
      assert.ok(Math.hypot(m.x, m.z) <= rim)
    }
})
test('The second volley predicts escape once, then stops tracking', () => {
  for (const sign of [-1, 1]) {
    const g = fight(),
      f = g.field
    f.conduct(g, 'needles')
    while (f.cast.fired === 0) g.tick(1 / 60, sign, 0)
    const m = f.cast.spots.at(-1)
    assert.ok(m.fork)
    const course = m.yaw
    assert.equal(Math.sign(course), sign)
    for (let i = 0; i < 28; i++) g.tick(1 / 60, -sign, 0)
    assert.equal(m.yaw, course)
  }
})
test('The last grip inverts the two palm marks exactly once', () => {
  const g = fight(),
    f = g.field
  f.conduct(g, 'sun')
  const a = f.cast
  while (a.fired < 1) g.tick(1 / 60)
  for (const p of a.spots.filter((p) => p.i === 0)) {
    assert.ok(threatened(a, 0, p.x, p.z))
    assert.equal(threatened(a, 1, p.x, p.z), false)
  }
  assert.ok(threatened(a, 1, a.cx, a.cz))
  const safe = a.spots.at(-1)
  g.x = safe.x - f.ox
  g.z = safe.z - f.oz
  while (a.fired < 2) g.tick(1 / 60)
  assert.equal(f.life, vitality)
  assert.equal(threatened(a, 2, f.x, f.z), true)
})
test('The whale strikes the landing and the new vent on the same beat, then locks its fracture', () => {
  const g = fight(),
    f = g.field
  f.conduct(g, 'whale')
  const a = f.cast
  while (a.t < 4.7) g.tick(1 / 60)
  assert.ok(a.spots.at(-1).crack && !a.spots.at(-1).box)
  assert.equal(threatened(a, 1, f.x, f.z), true)
  while (a.t < 6.64) g.tick(1 / 60)
  assert.ok(a.spots.at(-1).crack && a.spots.at(-1).box)
  assert.equal(threatened(a, 2, f.x, f.z), true)
})
test('Holding one direction takes punishment in every pattern without changing vitality', () => {
  for (const id in iceMoves) {
    const g = fight('skyweaver'),
      f = g.field
    f.conduct(g, id)
    for (let i = 0; i < 720 && f.cast; i++) g.tick(1 / 60, 1, 0)
    assert.ok(f.life < vitality, id)
    assert.ok(f.life > 0)
  }
})
