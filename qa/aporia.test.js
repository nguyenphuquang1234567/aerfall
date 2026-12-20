import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, kits, maxHP } from '../src/combat.js'
import { staffMoves } from '../src/aporia/moves.js'
import { BossRift } from '../src/rift/duel.js'
import { Expedition } from '../src/expedition/field.js'

function create(Type = Combat) {
  const hits = [],
    cues = []
  const g = new Type(
    (event, d) => {
      if (event === 'hit') hits.push({ id: d.a.id, power: d.power, at: d.a.t, big: d.big })
      if (event === 'cue') cues.push(d[0])
    },
    'aporia',
    Type === Expedition ? 71 : undefined,
  )
  if (g.field?.rift) {
    g.field.begin(g)
    g.field.idle = 100
  }
  return { g, hits, cues }
}
function advance(g, sec, hz = 60, auto = false) {
  for (let n = 0; n < Math.round(sec * hz); n++) g.tick(1 / hz, 0, 0, auto)
}
test('Aporia has its own moves, queues a swap and carries only the shared dash across styles', () => {
  const { g } = create()
  const names = new Set()
  for (const kit of kits) {
    const c = new Combat(() => {}, kit)
    for (const key of ['q', 'e', 'f', 'r']) {
      const name = c.moves[key].name
      assert(!names.has(name))
      names.add(name)
    }
  }
  g.press('q')
  advance(g, 0.52)
  g.press('swap')
  g.press('q')
  assert(!g.action.aligned)
  advance(g, 1.4)
  assert(g.cinder && g.cd.q === 0)
  g.press('dash')
  g.press('swap')
  advance(g, 0.5)
  assert(g.vesper && g.cd.dash > 0)
  while (!g.staff) g.press('swap')
  assert(g.cd.q > 0)
})
for (const hz of [24, 60, 144]) {
  test('Aporia action, contact and cue clocks at ' + hz + ' Hz', () => {
    for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r']) {
      const { g, hits, cues } = create()
      const m = staffMoves[id]
      g.press(id)
      advance(g, m.length + 0.52, hz)
      assert(!g.action)
      assert.equal(hits.length, m.hit.length)
      for (const [i, hit] of hits.entries()) {
        assert(Math.abs(m.hit[i] - hit.at) <= 1 / hz + 0.000001)
        assert.equal(hit.big, id === 'r' && i === m.hit.length - 1)
      }
      assert.deepEqual(cues.sort(), [...m.cues.map((x) => x[1]), ...(m.align ? ['ap_key'] : [])].sort())
      assert.equal(g.hp, maxHP - hits.reduce((sum, h) => sum + h.power, 0))
    }
    const { g, hits } = create()
    advance(g, 1.53, hz, true)
    assert.deepEqual(
      hits.map((h) => h.id),
      ['a', 'b', 'c'],
    )
  })
  test('One timed release, no extra cooldown or duplicate contact at ' + hz + ' Hz', () => {
    for (const id of ['q', 'e', 'f']) {
      const { g, hits, cues } = create()
      const m = staffMoves[id]
      g.press(id)
      advance(g, (m.align[0] + m.align[1]) * 0.5, hz)
      const cooldown = g.cd[id],
        clock = g.time
      g.press(id)
      g.press(id)
      assert(g.action.aligned)
      assert.equal(g.time, clock)
      assert.equal(g.action.t, m.release)
      assert.equal(g.cd[id], cooldown)
      advance(g, 1.57, hz)
      assert.equal(hits.length, m.hit.length)
      assert.equal(cues.filter((k) => k === 'ap_key').length, 1)
      if (id === 'q') assert.equal(hits[0].power, 2736)
    }
  })
}
test('Tapping early releases a normal ray. Missing in the field creates no damage', () => {
  const { g } = create()
  g.press('q')
  advance(g, 0.36)
  g.press('q')
  assert.equal(g.action.aligned, false)
  advance(g, 0.35)
  assert.equal(g.total, 1710)
  const { g: empty } = create(Expedition)
  empty.field.enemies = []
  empty.press('q')
  advance(empty, 0.55)
  empty.press('q')
  advance(empty, 0.91)
  assert.equal(empty.total, 0)
})
test('Stolen Hour returns one ordinary attack, respects mandatory hits and clears on cancel', () => {
  const { g, hits } = create(BossRift)
  const life = g.field.life
  g.press('e')
  advance(g, 0.67)
  g.press('e')
  assert(g.timeWard)
  g.field.wound(g, 444, false)
  assert.equal(g.field.life, life - 444)
  assert(g.timeWard)
  g.field.wound(g, 3900)
  assert(!g.timeWard)
  g.field.wound(g, 123)
  assert.equal(g.field.life, life - 567)
  advance(g, 1.5)
  assert.equal(hits[1].power, Math.round(1380 * 1.28 * 1.015) + 2200)
  const { g: d } = create(BossRift)
  d.press('e')
  advance(d, 0.71)
  d.press('e')
  d.press('dash')
  assert.equal(d.action.id, 'dash')
  assert(!d.timeWard)
  advance(d, 1.6)
  assert.equal(d.total, 0)
})
test('Stolen Hour captures an expedition hazard and returns it to the anchored opponent', () => {
  const { g } = create(Expedition),
    f = g.field
  f.enemies = []
  const owner = f.spawn('hydra', 0, 108.7)
  owner.stagger = 100
  g.press('e')
  advance(g, 0.67)
  g.press('e')
  const before = f.life
  f.strike(g, { x: f.x, z: f.z, r: 4, inner: 0, owner, damage: 977 })
  assert.equal(f.life, before)
  assert.equal(g.action.captured, 977)
  advance(g, 1.33)
  assert.equal(owner.max - owner.hp, Math.round(1380 * 0.72) + Math.round(1380 * 1.28 * 1.015) + 977)
})
test('Roche Limit samples missing HP at the final contact and respects boss gates', () => {
  function finish(hp) {
    const { g, hits } = create()
    g.hp = hp
    g.press('f')
    advance(g, 0.85)
    g.press('f')
    advance(g, 1.61)
    return hits
  }
  const full = finish(40000),
    low = finish(10000)
  assert.equal(full[0].power, low[0].power)
  assert(low[1].power > full[1].power)
  const { g } = create(BossRift)
  g.hp = g.gateHP + 222
  g.press('r')
  advance(g, 6.2)
  assert.equal(g.hp, g.gateHP)
  assert.equal(g.total, 222)
  assert(!g.foresight)
})
test('The returning star releases one spell on gold without skipping its cooldown', () => {
  for (const id of ['q', 'e', 'f']) {
    const { g, hits } = create()
    g.press('r')
    advance(g, 6)
    assert(g.foresight)
    g.cd[id] = 0.25
    g.press(id)
    assert(!g.action && g.foresight)
    advance(g, 0.3)
    g.press(id)
    assert(g.action.aligned && g.action.foreseen && !g.foresight)
    assert.equal(g.timeWard, id === 'e')
    assert.equal(g.action.t, staffMoves[id].release)
    assert.equal(g.cd[id], staffMoves[id].cool)
    advance(g, 0.18)
    assert.equal(hits.at(-1).id, id)
    advance(g, 8)
    g.press(id)
    assert.equal(g.action.t, 0)
    assert(!g.action.aligned)
  }
})
test('Foresight survives a swap and a normal strike. A missed ultimate cannot create it', () => {
  const { g } = create()
  g.press('r')
  g.press('swap')
  advance(g, 6.25)
  assert(g.cinder && g.foresight)
  g.press('q')
  assert(!g.action.aligned)
  advance(g, 1.8)
  for (let i = 1; i < kits.length; i++) g.press('swap')
  assert(g.staff)
  g.press('attack')
  advance(g, 0.85)
  assert(g.foresight)
  g.press('e')
  assert(g.timeWard && !g.foresight)
  const { g: empty } = create(Expedition)
  empty.field.enemies = []
  empty.press('r')
  advance(empty, 6.25)
  assert(!empty.foresight)
})
