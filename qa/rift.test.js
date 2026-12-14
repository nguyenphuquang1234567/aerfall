import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BossRift, score, danger, vitality, maxLife, waveRadius, rim } from '../src/rift/duel.js'
import { kits } from '../src/combat.js'
function setup(kit = 'skyweaver', start = true) {
  const log = [],
    g = new BossRift((event, data) => log.push([event, data, g.field.clock]), kit),
    f = g.field
  if (start) f.begin(g)
  return { g, f, log }
}
function run(g, t, hz = 60, dx = 0, dz = 0) {
  for (let i = 0; i < Math.round(t * hz); i++) g.tick(1 / hz, dx, dz)
}
test('Lobby and cinematic accept no attacks, auto-start after last shot', () => {
  const { g, f } = setup('vesper', false)
  g.press('q')
  assert.equal(g.action, null)
  f.enter(g)
  run(g, 8.3, 60, 1, 0)
  assert.equal(f.state, 'intro')
  assert.equal(g.x, 0)
  run(g, 0.3)
  assert.equal(f.state, 'duel')
  assert.equal(f.phase, 1)
  assert.equal(f.enemies, undefined)
})
for (const kit of kits)
  test(kit + ' can hit Ilyra with every skill and switch freely', () => {
    for (const key of ['q', 'e', 'f', 'r']) {
      const { g, f } = setup(kit)
      f.idle = 12
      g.z = 2.5
      g.press(key)
      run(g, g.moves[key].length + 0.68)
      assert.ok(g.total > 0, key)
      assert.equal(maxLife - g.hp, g.total)
      g.press('swap')
      assert.notEqual(g.kit, kit)
    }
  })
for (const hz of [24, 60, 120])
  test('All beats fire once and share a clock with their impact sound at ' + hz + ' Hz', () => {
    for (const [id, move] of Object.entries(score)) {
      const { g, f, log } = setup()
      f.conduct(g, id)
      run(g, move.length + 0.04, hz)
      const events = log.filter(([e]) => e === 'accent')
      assert.equal(events.length, move.beats.length, id)
      events.forEach((ev, i) => {
        assert.ok(Math.abs(ev[2] - move.beats[i]) <= 1.001 / hz)
        const cue = log[log.indexOf(ev) + 1]
        assert.equal(cue[0], 'cue')
        assert.equal(cue[2], ev[2])
      })
      assert.equal(f.cast, null)
    }
  })
test('Each move has its own safe response and locked origin', () => {
  const { g, f } = setup()
  f.conduct(g, 'reprise')
  assert.ok(danger(f.cast, 0, 0, 0))
  assert.ok(!danger(f.cast, 0, 0, -5))
  f.conduct(g, 'strings')
  assert.ok(danger(f.cast, 0, 0, 6))
  assert.ok(!danger(f.cast, 0, 2, 6))
  assert.ok(danger(f.cast, 1, 2, 6))
  f.conduct(g, 'keys')
  run(g, 1.52, 60, 1, 0)
  assert.equal(f.cast.spots.length, 3)
  assert.deepEqual(f.cast.spots[0], { x: 0, z: 6 })
  assert.ok(!danger(f.cast, 0, f.x, f.z))
  f.conduct(g, 'surge')
  assert.equal(waveRadius(f.cast), 1 - 1.22 * 11)
  f.conduct(g, 'cathedral')
  assert.ok(danger(f.cast, 0, f.ox, f.oz))
  assert.ok(!danger(f.cast, 1, f.ox, f.oz))
  assert.ok(danger(f.cast, 1, 2.5, f.oz))
  f.conduct(g, 'eclipse')
  assert.ok(danger(f.cast, 0, 0, 0))
  for (const p of f.cast.spots) assert.ok(!danger(f.cast, 0, p.x, p.z))
})
test('A precise dash avoids the entire moving crest and breaks poise', () => {
  const { g, f } = setup()
  f.life -= 1000
  f.conduct(g, 'surge')
  run(g, 1.74)
  g.press('dash')
  run(g, 1.76)
  assert.equal(f.life, vitality - 440)
  assert.equal(f.poise, 7550)
  f.poise = 0
  run(g, 0.05)
  assert.ok(f.open)
  assert.equal(g.damage(1000), 1480)
})
test('Boss phase gates at 68% and 34% each trigger the correct ultimate', () => {
  const { g, f } = setup()
  for (const [n, id] of [
    [2, 'cathedral'],
    [3, 'eclipse'],
  ]) {
    g.damage(999999)
    assert.equal(g.hp, Math.round((n === 2 ? 0.68 : 0.34) * maxLife))
    run(g, 2.39)
    assert.equal(f.phase, n)
    assert.equal(f.cast.id, id)
    g.press('r')
    assert.equal(g.action, null)
    run(g, score[id].length - f.cast.t + 0.12)
  }
  g.damage(999999)
  run(g, 0.08)
  assert.equal(f.state, 'won')
  assert.equal(g.total, maxLife)
})
test('Stage bounds persist and the world-space position of a stationary hero survives a leap', () => {
  const { g, f } = setup()
  f.idle = 20
  run(g, 3, 60, 1, 0)
  assert.ok(Math.hypot(f.x, f.z) <= rim + 1e-6)
  const x = f.x,
    z = f.z
  g.vx = g.vz = 0
  f.approach(g, 'cathedral')
  run(g, 1.01)
  assert.ok(Math.hypot(f.x - x, f.z - z) < 1e-6)
  assert.ok(Math.hypot(f.ox, f.oz) < 1e-6)
})
test('Sun requires shelter, defeat stops inputs and enemy state', () => {
  const { g, f } = setup()
  f.life = 100
  f.oz = 0
  g.z = 3
  f.resolve(g)
  f.conduct(g, 'eclipse')
  run(g, 4.75)
  g.moveDir = Math.PI
  g.press('dash')
  run(g, 2.21)
  assert.equal(f.state, 'lost')
  assert.equal(f.cast, null)
  assert.ok(f.down >= 1.9)
  g.press('e')
  assert.equal(g.action, null)
})

test('A tell interrupted just before impact stays readable after a cinematic', () => {
  const { g, f } = setup('viridia')
  f.conduct(g, 'keys')
  run(g, 1.07)
  const due = f.cast.t
  g.press('r')
  run(g, g.moves.r.length + 0.18)
  assert.equal(f.cast.t, due)
  assert.equal(f.life, vitality)
  run(g, 0.62)
  assert.ok(f.cast.t > due)
})
