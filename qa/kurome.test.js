import { Vector3 } from 'three'
import { execution, CONTACT, HEART_Y, HEART_Z, STATION, bladePoint } from '../src/kurome/cut.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Kurome, moves, danger } from '../src/kurome/duel.js'
import { pilot } from './kurome/pilot.mjs'
import { kits } from '../src/combat.js'
function round(kit) {
  const events = []
  const g = new Kurome((type, data) => events.push([type, data]), kit)
  const f = g.field
  f.enter(g)
  f.begin(g)
  return { g, f, events }
}
function until(g, check, max = 1800) {
  for (let i = 0; i < max && !check(); i++) g.tick(1 / 60)
  assert.ok(check())
}
test('The Velvet Wake respects both HP locks, the new repeat rule and Normal only', () => {
  for (const kit of kits) {
    const { g, f } = round(kit)
    g.setHard(true)
    assert.equal(g.hard, false)
    for (const [id, phase] of [
      ['ball', 2],
      ['ninth', 3],
    ]) {
      assert.equal(
        g.damage(1e6),
        Math.round(0.32 * g.maxLife) + (phase === 3 ? Math.round(0.02 * g.maxLife) : 0),
      )
      assert.equal(g.hp, g.gateHP)
      until(g, () => f.cast?.id === id)
      assert.equal(f.phase, phase)
      g.press('r')
      assert.equal(g.action, null)
      f.life = 99999
      until(g, () => !f.cast)
      assert.equal(f.phase, phase)
    }
    for (const expected of ['ninth', 'ball', 'ninth']) {
      f.index = 8
      f.idle = 0
      until(g, () => !!f.cast)
      assert.equal(f.cast.id, expected)
      assert.equal(f.phase, 3)
      f.cast = null
    }
    g.damage(1e6)
    g.tick(1 / 60)
    assert.equal(f.state, 'won')
  }
})
test('A perfect dodge heals, stagger interrupts, ultimates cannot be staggered', () => {
  const { g, f } = round()
  f.life = 10000
  f.conduct(g, 'heir')
  g.press('dash')
  f.wound(g, 1300)
  assert.equal(f.life, 10560)
  assert.equal(f.poise, 7550)
  f.poise = 0
  g.tick(1 / 60)
  assert.equal(f.open, 2.75)
  assert.equal(f.cast, null)
  f.open = 0
  f.conduct(g, 'ball')
  f.poise = 0
  g.tick(1 / 60)
  assert.ok(f.cast.ultimate)
})
for (const id in moves)
  test(id + ' • no skipped contact, legal telegraphs, consistent at 30/60/120 Hz', () => {
    for (const hz of [30, 60, 120]) {
      const { g, f, events } = round()
      f.life = 99999
      f.conduct(g, id)
      const a = f.cast
      for (let j = 0; j < (a.length + 0.1) * hz && f.cast; j++) g.tick(1 / hz)
      assert.equal(f.cast, null)
      assert.equal(a.fired, a.beats.length)
      assert.deepEqual(
        events.filter((e) => e[0] === 'accent').map((e) => e[1].i),
        a.beats.map((_, i) => i),
      )
      for (const p of a.marks) {
        assert.ok(p.time - p.start > 0.65)
        let safe = 0,
          unsafe = 0
        for (let x = -13; x <= 13; x++)
          for (let z = -13; z <= 13; z++) if (Math.hypot(x, z) < 13.5) danger(p, x, z) ? unsafe++ : safe++
        assert.ok(safe > 14 && unsafe > 0, p.kind)
      }
    }
  })
test('Silver coffin can bury the second attack before the revenants can act', () => {
  for (const seal of [true, false]) {
    const { g, f, events } = round()
    f.conduct(g, 'casket')
    until(g, () => !!f.current)
    const q = f.current.nodes[seal ? f.current.white : 1]
    g.x = q.x - f.ox
    g.z = q.z - f.oz
    until(g, () => f.cast.fired === 2)
    assert.equal(f.cast.marks[1].canceled, seal || undefined)
    assert.equal(events.filter(([type]) => type === 'accent').length, seal ? 1 : 2)
    assert.equal(f.life, seal ? 18640 : 18640 - 3280 - 3940)
  }
})
test('Opening the shears reverses the cut around the same hinge', () => {
  const { g, f } = round()
  f.conduct(g, 'tailor')
  until(g, () => f.current?.kind === 'open')
  const [p, q] = f.cast.marks
  for (let x = -12; x <= 12; x++)
    for (let z = -12; z <= 12; z++) assert.notEqual(danger(p, x, z), danger(q, x, z))
})
test('Returning to a marked footprint is necessary even mid-dash', () => {
  const { g, f } = round()
  f.conduct(g, 'trace')
  while (f.cast.t < 1.58) g.tick(1 / 60, 1, 0)
  const past = f.current,
    trail = structuredClone(past.nodes)
  assert.equal(trail.length, 8)
  assert.ok(trail.at(-1).x - trail[0].x > 5)
  until(g, () => f.current?.kind === 'future')
  const q = f.current
  assert.deepEqual(q.nodes, trail)
  assert.ok(q.nodes.every((p) => danger(past, p.x, p.z) && !danger(q, p.x, p.z)))
  g.x = -7 - f.ox
  g.z = -2 - f.oz
  until(g, () => q.time - f.cast.t < 0.1)
  const life = f.life
  g.press('dash')
  until(g, () => f.cast.fired === 2)
  assert.equal(f.life, life - q.damage)
})
test('The dancer and the marks are independent of the camera. Six safe beats earn a break', () => {
  for (const id of ['ball', 'ninth']) {
    const { g, f } = round()
    f.move(g, 0, 0)
    f.view = 1.8
    f.conduct(g, id)
    const a = f.cast
    let marks = 0
    while (f.cast) {
      f.view += 0.07
      const p = f.current
      if (p && a.marks.length > marks) {
        marks++
        if (p.kind === 'sever') {
          assert.deepEqual(p.nodes, [a.marks[0], a.marks[2]])
          assert.ok(p.nodes.every((q) => !danger(p, q.x, q.z)))
        }
        const frozen = structuredClone(p)
        g.tick(1 / 60, ...pilot(g, false))
        assert.deepEqual(p, frozen)
      } else g.tick(1 / 60, ...pilot(g, false))
    }
    assert.equal(a.view, 1.8)
    assert.equal(marks, a.beats.length)
    assert.equal(f.life, 18640)
    if (id === 'ball') {
      assert.equal(a.dances, 6)
      assert.equal(f.open, 2.75)
    }
  }
})
test('An ivory step cuts all accumulated strings after consecutive misses', () => {
  const { g, f } = round()
  f.conduct(g, 'ball')
  g.z = -11 - f.oz
  until(g, () => f.cast.fired === 2)
  assert.equal(f.cast.knots, 2)
  until(g, () => f.current?.index === 2)
  g.x = f.current.x - f.ox
  g.z = f.current.z - f.oz
  until(g, () => f.cast.fired === 3)
  assert.equal(f.cast.knots, 0)
})
test('The last cut is reachable on foot from the rim even if both hands land together', () => {
  const { g, f } = round()
  f.move(g, 0, 0)
  f.life = 1e5
  f.conduct(g, 'ninth')
  g.z = 9.9
  until(g, () => f.current?.kind === 'sever')
  const life = f.life
  g.z = -13.45
  f.resolve(g)
  while (f.cast.fired < 8) g.tick(1 / 60, 0, 1)
  assert.equal(f.life, life)
})
test('A finisher resolves even against lethal burst damage. Death clears commands.', () => {
  const { g, f } = round()
  f.conduct(g, 'ninth')
  g.damage(1e6)
  assert.equal(g.hp, 1)
  f.life = 1
  until(g, () => f.state === 'lost')
  assert.equal(f.cast, null)
  assert.equal(f.leap, null)
})
test('Eight decisions cover all four families without repeating either of the previous two', () => {
  const { g, f } = round()
  const attacks = Array.from({ length: 8 }, () => f.select(g))
  assert.equal(new Set(attacks).size, 4)
  for (let j = 2; j < 8; j++) assert.ok(!attacks.slice(j - 2, j).includes(attacks[j]))
})

test('The Ninth String goes through the centre of the pendant and exits on its far side', () => {
  assert.equal(CONTACT, moves.ninth.orders.find((o) => o[1] === 'sever')[0])
  const point = new Vector3(),
    pose = {}
  const core = new Vector3(0, HEART_Y, HEART_Z)
  function side(time) {
    const p = execution(time, pose)
    // Find the section nearest the centre in X. Specifically check depth
    // to distinguish a cut from a sword passing across the camera.
    let lo = 0,
      hi = 1
    for (let j = 0; j < 26; j++) {
      const u = (lo + hi) * 0.5
      if (bladePoint(point, p, u).x > 0) lo = u
      else hi = u
    }
    assert.ok(Math.abs(point.x) < 0.001)
    return point.z - HEART_Z
  }
  assert.ok(side(CONTACT - 0.058) > 1.1)
  for (const dt of [0, 0.007, 0.017, 0.033]) {
    bladePoint(point, execution(CONTACT + dt, pose), STATION)
    assert.ok(point.distanceTo(core) < 1e-6)
  }
  assert.ok(side(CONTACT + 0.21) < -1.1)
})
