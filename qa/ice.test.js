import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { IceQueen, inside, iceMoves, iceClips, threatened } from '../src/ice/duel.js'
import { vitality, rim } from '../src/rift/duel.js'
import { lance } from '../src/ice/quiver.js'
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
      if (p.count) {
        const angle = p.yaw + p.twist * 5
        assert.ok(inside(p, p.x + 5 * Math.sin(angle), p.z + 5 * Math.cos(angle)))
        assert.ok(
          !inside(
            p,
            p.x + 5 * Math.sin(angle + Math.PI / p.count),
            p.z + 5 * Math.cos(angle + Math.PI / p.count),
          ),
        )
      } else {
        assert.ok(inside(p, p.x, p.z))
        assert.ok(inside(p, p.x + p.c * p.w * 0.99, p.z - p.s * p.w * 0.99))
        assert.ok(!inside(p, p.x + p.c * p.w * 1.01, p.z - p.s * p.w * 1.01))
        assert.ok(!inside(p, p.x + p.s * p.h * 1.01, p.z + p.c * p.h * 1.01))
      }
      const snapshot = { ...p }
      g.x = p.x - f.ox + (p.count ? 5 * Math.sin(p.yaw + p.twist * 5) : 0)
      g.z = p.z - f.oz + (p.count ? 5 * Math.cos(p.yaw + p.twist * 5) : 0)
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
      for (let i = 0; i < 750 && f.cast; i++) {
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
  for (const id of ['ballet', 'midnight']) {
    g.damage(999999)
    for (let j = 0; j < 190 && !f.cast; j++) g.tick(1 / 60)
    assert.equal(f.cast.id, id)
    for (let j = 0; j < 96; j++) g.tick(1 / 60)
    g.press('r')
    assert.equal(g.action, null)
    while (f.cast) {
      const { x, z, stop } = evade(g)
      const d = Math.hypot(x, z)
      g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? z / d : 0)
    }
  }
  g.damage(999999)
  g.tick(0.02)
  assert.equal(f.state, 'won')
})
test('Ivory Quiver banks, stops at its finite warning and plants every dart inside the rim', () => {
  const dart = {}
  for (const ox of [0, 4.5, 8])
    for (const r of [2.12, 9, 13.4999])
      for (let j = 0; j < 20; j++) {
        const g = fight(),
          f = g.field
        f.move(g, ox, 0)
        g.x = r * Math.cos(j * 0.314) - ox
        g.z = r * Math.sin(j * 0.314)
        f.resolve(g)
        f.conduct(g, 'needles')
        const a = f.cast
        for (let n = 0; n < 125; n++) g.tick(1 / 60, Math.cos(j + 0.3), Math.sin(j + 0.3))
        assert.equal(a.spots.length, 5)
        for (const m of a.spots) {
          const ex = a.x + m.range * m.s,
            ez = a.z + m.range * m.c
          assert.ok(Math.hypot(ex, ez) <= rim + 1e-6)
          assert.ok(!inside(m, ex + 0.015 * m.s, ez + 0.015 * m.c))
          for (let k = -2; k <= 2; k++)
            for (let n = -60; n < 19; n++) {
              const b = lance(dart, a, m, m.time + n / 60, k)
              if (!b.size) continue
              assert.ok(
                Math.max(Math.hypot(b.x, b.z), Math.hypot(b.tx, b.tz)) + 0.46 * b.size <= rim + 0.00001,
              )
              if (n === 0) {
                assert.ok(Math.abs(b.ty) < 0.05)
                assert.ok(inside(m, b.tx, b.tz), JSON.stringify([m, b]))
              }
            }
        }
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
test('The wyrm revisits its last breach, catches a running flank and resurfaces twice at the finale', () => {
  const g = fight(),
    f = g.field
  f.conduct(g, 'ballet')
  const a = f.cast
  assert.equal(a.length, 12)
  while (a.marked < 6) g.tick(1 / 60)
  assert.deepEqual(
    a.spots.filter((m) => m.bite).map((m) => m.i),
    [0, 1, 2, 3, 4, 5],
  )
  for (const m of a.spots) {
    assert.ok(Math.hypot(m.x, m.z) < rim)
    if (m.echo && !m.flank)
      assert.ok(a.spots.some((p) => p.i < m.i && p.bite && p.x === m.x && p.z === m.z))
  }
  assert.deepEqual(
    a.spots.filter((p) => p.flank).map((p) => p.i),
    [2, 4],
  )
  assert.equal(a.spots.filter((p) => p.i === 5 && p.echo).length, 2)
})
test('Orchard blade and petal boundaries leave traversable gaps at every radius', () => {
  const g = fight(),
    f = g.field
  f.move(g, 0, 0)
  f.conduct(g, 'midnight')
  const a = f.cast
  assert.equal(a.length, 12)
  while (a.marked < 6) g.tick(1 / 60)
  assert.deepEqual(
    a.spots.map((p) => p.count),
    [5, 6, 2, 3, 6, 8],
  )
  for (const p of a.spots)
    for (let j = 0; j < p.count; j++)
      for (const r of [1.31, 4.7, 9, 13.49]) {
        const theta = p.yaw + p.twist * r + (2 * Math.PI * j) / p.count
        for (const offset of [0, -0.99, 0.99, 1.01, -1.01]) {
          const angle = theta + p.half * offset
          assert.equal(threatened(a, p.i, r * Math.sin(angle), r * Math.cos(angle)), Math.abs(offset) < 1)
        }
      }
})
test('Holding one direction takes punishment in every pattern without changing vitality', () => {
  for (const id in iceMoves) {
    const g = fight('skyweaver'),
      f = g.field
    f.conduct(g, id)
    for (let i = 0; i < 750 && f.cast; i++) g.tick(1 / 60, 1, 0)
    assert.ok(f.life < vitality, id)
    assert.ok(f.life > 0)
  }
})
