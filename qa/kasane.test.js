import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, kits } from '../src/combat.js'
import { Expedition } from '../src/expedition/field.js'
import { BossRift } from '../src/rift/duel.js'
import { twinMoves, twinCues } from '../src/kasane/moves.js'
import fs from 'node:fs'

function fight(Type = Combat) {
  const hits = [],
    cues = []
  const g = new Type(
    (type, d) => {
      if (type === 'hit') hits.push([d.a.id, d.i, d.power, d.a.closed === d.i, d.big])
      if (type === 'cue') cues.push(d[0])
    },
    'kasane',
    Type === Expedition ? 19 : undefined,
  )
  const f = g.field
  if (f?.rift) {
    f.begin(g)
    f.idle = 50
  }
  if (f?.enemies) {
    f.enemies = []
    f.solids = []
  }
  return { g, f, hits, cues }
}
function until(g, done, hz = 60) {
  for (let i = 0; i < 7 * hz && !done(); i++) g.tick(1 / hz, 0, 0, false)
  assert.ok(done())
}
function cast(g, k, hz) {
  g.press(k)
  if (k === 'attack') assert.match(g.action.id, /^[abc]$/)
  else assert.equal(g.action?.id, k)
  until(g, () => !g.action, hz)
}
test('Both blades use their own action set, and every requested cue ships as stereo PCM', () => {
  assert.equal(kits.at(-1), 'kasane')
  assert.deepEqual(
    Object.keys(twinMoves).filter((k) => twinMoves[k].name),
    ['q', 'e', 'f', 'r'],
  )
  for (const c of twinCues) {
    const wav = fs.readFileSync('public/sfx/' + c + '.wav')
    assert.equal(wav.readUInt16LE(22), 2)
    assert.equal(wav.readUInt32LE(24), 32000)
    assert(wav.length > 4096)
  }
  for (const [key, m] of Object.entries(twinMoves)) {
    assert(m.hit.every((t, i) => t < m.cancel && (!i || t > m.hit[i - 1])))
    assert(m.cues.every(([t, k]) => t < m.length && twinCues.includes(k)))
    if (key !== 'dash') assert.equal(m.hit.length, m.hands.length)
  }
})
test('Kasane carries the blades in step without changing run or sprint speed', () => {
  for (const hz of [30, 60, 120]) {
    for (const Type of [Combat, Expedition]) {
      const { g } = fight(Type)
      const steps = []
      g.emit = (event, side) => {
        if (event === 'step') steps.push(side)
      }
      const sprint = Type === Expedition
      const speed = sprint ? 7.9 : 5.3
      g.vz = -speed
      for (let i = 0; i < hz; i++) g.tick(1 / hz, 0, -1, false)
      assert(Math.abs(g.gait.speed - speed) < 1e-6)
      assert(Math.abs(g.gait.phase - (sprint ? 0.2 : speed / 3.32 - 1)) < 1e-6)
      assert.deepEqual(steps, sprint ? ['left', 'right', 'left', 'right'] : ['left', 'right', 'left'])
    }
  }
})
for (const hz of [30, 60, 120]) {
  test('Kasane opens on the flank and closes exactly once at ' + hz + ' Hz', () => {
    const { g, hits, cues } = fight()
    cast(g, 'q', hz)
    assert(!g.fold.open)
    cast(g, 'e', hz)
    assert(g.fold.open)
    const first = g.fold.angle
    cast(g, 'f', hz)
    assert(g.fold.closedAt > 0)
    assert(Math.cos(first - Math.atan2(g.x, g.z)) > 0.91)
    assert.equal(g.cd.q, 0)
    cast(g, 'r', hz)
    assert.equal(g.fold, null)
    assert.equal(hits.length, 17)
    assert.equal(hits.filter((h) => h[3]).length, 1)
    assert.equal(hits.filter((h) => h[4]).length, 1)
    assert.equal(hits.at(-1)[4], true)
    assert.equal(g.total, 21570)
    assert.equal(cues.filter((c) => c === 'ks_part').length, 1)
  })
  test(
    'An actual reversal during E bends the path and preserves the active hand at ' + hz + ' Hz',
    () => {
      const { g, hits } = fight()
      g.x = 0
      g.z = 1.44
      g.steer = 1
      g.press('e')
      const a = g.action
      until(g, () => hits.length >= 2, hz)
      const bearing = Math.atan2(g.x, g.z)
      assert(bearing > 0.4)
      g.steer = -1
      let maxStep = 0
      while (a.t < 0.763) {
        const x = g.x,
          z = g.z
        g.tick(1 / hz, 0, 0, false)
        maxStep = Math.max(maxStep, Math.hypot(g.x - x, g.z - z))
      }
      assert.equal(g.action, a)
      assert.equal(hits.length, 4)
      assert(Math.atan2(g.x, g.z) < bearing - 0.65)
      assert(maxStep * hz < 9.1)
    },
  )
}
test('Whiffs spend cooldown and never open folds, even while the enemy is flying', () => {
  const { g, f, hits } = fight(BossRift)
  f.flightPlan = { t: 0 }
  const can = f.canHit()
  f.flightPlan = null
  assert(!can)
  g.z = 10.8
  g.x = 0
  cast(g, 'e')
  assert.equal(hits.length, 0)
  assert(!g.fold && g.cd.e > 0)
})
test('A buffered skill can sacrifice remaining contacts but never refund their cooldown', () => {
  const { g, hits } = fight()
  g.press('attack')
  g.press('q')
  assert.equal(g.action.id, 'a')
  until(g, () => g.action?.id === 'q')
  g.press('e')
  until(g, () => g.action?.id === 'e')
  assert.equal(g.chain, 1)
  until(g, () => g.action.confirmed)
  g.press('attack')
  until(g, () => g.action?.id === 'b')
  assert.equal(hits.map((h) => h[0]).join(''), 'aqe')
  assert(g.cd.q > 0 && g.cd.e > 0)
  until(g, () => g.action.confirmed)
  g.press('dash')
  assert.equal(g.action.id, 'dash')
  g.press('swap')
  until(g, () => g.kit !== 'kasane')
  assert(g.cd.dash > 0 && !g.fold)
})
test('Holding attack gives the last stroke time to land before resuming the basic chain', () => {
  const { g, hits } = fight()
  g.press('e')
  for (let i = 0; i < 95; i++) g.tick(1 / 60, 0, 0, true)
  assert.equal(
    hits
      .slice(0, 6)
      .map((h) => h[0])
      .join(''),
    'eeeeab',
  )
})
test('The return window expires. A late or wrong-side contact earns no bonus', () => {
  const { g, hits } = fight()
  cast(g, 'q')
  cast(g, 'e')
  g.steer = 1
  cast(g, 'f')
  assert.equal(hits.filter((h) => h[3]).length, 0)
  until(g, () => !g.fold)
  assert.equal(g.fold, null)
})
test('Each ordinary skill remains vulnerable. Shared dodge can still evade', () => {
  for (const k of ['q', 'e', 'f']) {
    const { g, f } = fight(BossRift)
    g.z = 2
    g.press(k)
    until(g, () => g.action.confirmed)
    const before = f.life
    f.wound(g, 770)
    assert.equal(f.life, before - 770)
    g.press('dash')
    f.wound(g, 770)
    assert.equal(f.life, before - 210)
  }
})
test('A retarget between Q strokes preserves world position and removes the prior mark', () => {
  const { g, f, hits } = fight(Expedition)
  const first = f.spawn('iceclaw', 0, 106),
    second = f.spawn('iceclaw', 3.2, 107)
  first.stagger = second.stagger = 10
  f.locked = first
  g.press('q')
  until(g, () => hits.length === 1)
  const x = f.x,
    z = f.z,
    heading = g.yaw
  assert.equal(g.fold.target, first)
  f.lock(g, true)
  until(g, () => f.target === second)
  assert(Math.hypot(x - f.x, z - f.z) < 0.42)
  assert(Math.cos(g.yaw - heading) > 0.94)
  assert.equal(g.fold, null)
  g.press('e')
  until(g, () => g.fold?.target === second)
  assert(second.hp < second.max)
})
test('The same chase stops dealing damage across a wall', () => {
  for (const wall of [false, true]) {
    const { g, f } = fight(Expedition)
    if (wall) f.installSolids([{ x: 0, z: 108.7, r: 4, hx: 4, hz: 0.13, c: 1, s: 0 }])
    const e = f.spawn('iceclaw', 0, 107.6)
    e.stagger = 100
    cast(g, 'q')
    assert.equal(g.total, wall ? 0 : 1753)
    if (wall) assert(f.z > 109.18)
  }
})

test('All four basic contacts reach Vael at the edge of his collision body', () => {
  const { g, f, hits } = fight(Expedition)
  const boss = f.spawn('tempest', f.x, f.z - 2.4)
  f.locked = boss
  boss.stagger = 10
  for (let i = 0; i < 3; i++) cast(g, 'attack', 60)
  assert.equal(hits.map((h) => h[0]).join(''), 'abcc')
  assert(g.distance >= 2.36 && boss.hp < boss.max)
  boss.z = f.z - 8
  cast(g, 'attack', 60)
  assert.equal(hits.length, 4)
})
