import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { Folio, danger, spells } from '../src/folio/duel.js'
import { maxLife, vitality, rim, introTime } from '../src/rift/duel.js'
import { kits } from '../src/combat.js'

function setup(id, range = 6) {
  const log = []
  const g = new Folio((type, data) => log.push({ type, data, t: g.field.cast?.t }), kits[0])
  const f = g.field
  f.begin(g)
  f.oz = 0
  g.z = range
  f.resolve(g)
  f.idle = 100
  if (id) f.conduct(g, id)
  return { g, f, a: f.cast, log }
}
function stepTo(g, goal, hz = 60) {
  const a = g.field.cast
  for (let i = 0; i < hz * 23 && g.field.cast === a && a.t < goal; i++) g.tick(1 / hz)
  assert.ok(a.t >= goal)
}
test('Nemi has her own opening and every style is selectable after the title', () => {
  const g = new Folio(() => {}, kits[0]),
    f = g.field
  f.enter(g)
  for (let j = 0; j < Math.ceil(introTime * 60) + 1; j++) g.tick(1 / 60)
  assert.equal(f.state, 'duel')
  const loaded = new Set()
  for (let i = 0; i < kits.length; i++) {
    loaded.add(g.kit)
    g.press('swap')
  }
  assert.deepEqual(loaded, new Set(kits))
  assert.equal(Object.keys(spells).length, 6)
  assert.equal(Object.values(spells).filter((x) => x.ultimate).length, 2)
  assert.equal(new Set(Object.values(spells).map((x) => x.sound)).size, 6)
})
for (const [id, spell] of Object.entries(spells))
  test(id + ' locks each mark before the matching sound and accent at 30, 60 and 120 Hz', () => {
    for (const hz of [30, 60, 120]) {
      const { g, f, a, log } = setup(id)
      for (const [i, at] of spell.beats.entries()) {
        stepTo(g, at - spell.lead + 0.001, hz)
        assert.equal(a.fired, i)
        const m = a.marks[i]
        assert.equal(m.at, at)
        assert.equal(m.start, at - spell.lead)
        const saved = { ...m }
        stepTo(g, at, hz)
        assert.deepEqual(m, saved)
        assert.equal(a.fired, i + 1)
        const impulse = log.filter((e) => e.type === 'accent')[i]
        assert.ok(impulse.t >= at && impulse.t <= at + 1 / hz + 1e-7)
        assert.ok(
          log.some(
            (e) =>
              e.type === 'cue' &&
              e.data[0] === 'n_' + (spell.hits?.[i][0] ?? spell.sound) &&
              e.t === impulse.t,
          ),
        )
      }
      stepTo(g, spell.length, hz)
      assert.equal(f.cast, null)
      for (const event of log.filter((e) => e.type === 'cue'))
        assert.ok(existsSync('public/sfx/' + event.data[0] + '.wav'), event.data[0])
    }
  })
test('Hares latch separately, running after the first print avoids only that stamp', () => {
  const { g, a, f } = setup('hare')
  stepTo(g, 0.48)
  const m = a.marks[0]
  assert.equal(danger(m, 0, 6), true)
  g.x = 2.36
  f.resolve(g)
  stepTo(g, 1.11)
  assert.equal(f.life, vitality)
  assert.equal(m.x, 0)
  stepTo(g, 1.94)
  assert.equal(f.life, vitality - a.power)
  assert.equal(a.marks[1].x, 2.36)
})
test('Ink and surf measure perpendicular distance, not distance to the projected centre', () => {
  for (const id of ['whale', 'quill']) {
    const { g, a } = setup(id)
    stepTo(g, a.beats[0] - 0.35)
    const m = a.marks[0],
      s = Math.sin(m.yaw),
      c = Math.cos(m.yaw)
    for (const sign of [-1, 1])
      for (const delta of [-0.01, 0.01]) {
        const lateral = sign * (m.w + delta)
        assert.equal(danger(m, m.x + s * 5 + c * lateral, m.z + c * 5 - s * lateral), delta < 0)
      }
    g.x = m.x + c * (m.w + 0.13)
    g.z = m.z - s * (m.w + 0.13)
    stepTo(g, a.beats[0])
    assert.equal(g.field.life, vitality)
  }
})
test('First the outer pages, then only the spine. Switching lanes avoids both.', () => {
  const { g, f, a } = setup('fold')
  stepTo(g, 1.54)
  assert.equal(f.life, vitality)
  g.x = 3
  stepTo(g, 2.71)
  assert.equal(f.life, vitality)
  assert.equal(danger(a.marks[1], 0, 6), true)
  assert.equal(danger(a.marks[0], 3, 6), true)
})
test('The paper walls leave a hole until the central keep pops up', () => {
  const { g, a, f } = setup('keep', 2.5)
  stepTo(g, 1.36)
  assert.equal(f.life, vitality)
  assert.equal(danger(a.marks[0], 5, 0), true)
  assert.equal(danger(a.marks[0], 7.2, 0), false)
  stepTo(g, 2.43)
  assert.equal(f.life, vitality - a.power)
})
test('The Final Page writes two locked curves, staggered stars, then inverts the North Star', () => {
  const { g, a, f, log } = setup('final')
  assert.equal(a.name, 'The Final Page')
  assert.equal(a.beats.length, 6)
  assert.equal('spots' in a, false)
  assert.equal('saved' in a, false)
  for (let i = 0; i < 6; i++) {
    stepTo(g, a.beats[i] - a.lead + 0.04)
    const mark = a.marks[i]
    if (i < 2) assert.ok(danger(mark, f.x, f.z))
    if (i === 2 || i === 3) {
      assert.equal(danger(mark, 0, 7), i === 2)
      assert.equal(danger(mark, 3.5, 3.5), i === 3)
    }
    if (i > 3) {
      assert.equal(danger(mark, 0, 6), i === 5)
      assert.equal(danger(mark, 7, 6), i === 4)
    }
    stepTo(g, a.beats[i] + 0.01)
  }
  assert.deepEqual(
    log.filter((e) => e.type === 'wound').map((e) => e.data),
    [1550, 1710, 1830, 5260],
  )
  assert.equal(f.poise, 10300)
  stepTo(g, 18)
  assert.ok(f.recovering)
  stepTo(g, a.length)
  assert.equal(f.cast, null)
})
test('All eight tips and notches reverse on the last page, including a rotated cast', () => {
  for (const angle of [0, -0.75, 1.54]) {
    const { g, a, f } = setup('final')
    a.yaw = angle
    stepTo(g, 14.79)
    assert.match(f.hint, /inside the blue star/)
    g.x = -7.2
    g.z = 2.9
    f.resolve(g)
    stepTo(g, 17.46)
    assert.match(f.hint, /Leave the star/)
    const [, , , , outside, inside] = a.marks
    assert.equal(inside.yaw, outside.yaw)
    assert.equal(inside.w, outside.w)
    const radius = inside.w
    for (let n = 0; n < 8; n++) {
      const theta = (n * Math.PI) / 4
      // Diagonal tips have half the reach on each axis. Notches are
      // already outside the star at 0.55 of the cardinal radius.
      for (const [turn, scale, safe] of [
        [0, (n % 2 ? Math.SQRT1_2 : 1) * 0.99, true],
        [0, (n % 2 ? Math.SQRT1_2 : 1) * 1.01, false],
        [Math.PI / 8, 0.55, false],
        [Math.PI / 8, 0.42, true],
      ]) {
        const u = (Math.sin(theta + turn) * radius * scale) / 1.12
        const v = Math.cos(theta + turn) * radius * scale
        const x = u * Math.cos(angle) + v * Math.sin(angle)
        const z = v * Math.cos(angle) - u * Math.sin(angle)
        assert.equal(danger(outside, x, z), !safe)
        assert.equal(danger(inside, x, z), safe)
      }
    }
  }
})
test('Dashing through a Final Page hit grants no healing, shield or counter', () => {
  const { g, a, f } = setup('final')
  f.life = 7100
  stepTo(g, a.beats[0] - 0.02)
  g.press('dash')
  stepTo(g, a.beats[0] + 0.01)
  assert.equal(f.life, 7100)
  assert.equal(f.shelter, false)
  assert.equal(f.poise, 10300)
  assert.equal(g.hp, maxLife)
})
test('Lethal damage cancels the story and all later sound and damage cues', () => {
  const { g, f, a, log } = setup('final')
  f.life = 1
  stepTo(g, a.beats[0])
  assert.equal(f.state, 'lost')
  assert.equal(f.cast, null)
  const n = log.length
  for (let i = 0; i < 21 * 60; i++) g.tick(1 / 60)
  assert.equal(log.length, n)
})
test('Correctly timed dash through the centre preserves health and breaks concentration', () => {
  const { g, f } = setup('hare')
  stepTo(g, 1.036)
  g.press('dash')
  stepTo(g, 1.11)
  assert.equal(f.life, vitality)
  assert.equal(f.poise, 10300 - 2750)
})
test('Interrupting a tell cancels its scheduled hits and opens the damage window', () => {
  const { g, f, log } = setup('quill')
  stepTo(g, 0.59)
  g.damage(10500, { id: 'a' })
  g.tick(0.02)
  assert.ok(f.open > 0)
  assert.equal(f.cast, null)
  assert.equal(g.damage(1000, { id: 'b' }), 1480)
  for (let j = 0; j < 170; j++) g.tick(1 / 60)
  assert.equal(f.open, 0)
  assert.equal(log.filter((e) => e.type === 'accent').length, 0)
})
test('Gate damage cannot skip a chapter and the two ultimate sequences return to real combat', () => {
  const { g, f, log } = setup()
  f.idle = 0
  for (const [id, phase, k] of [
    ['whale', 2, 0.68],
    ['final', 3, 0.34],
  ]) {
    g.damage(maxLife, { id: 'r' })
    assert.equal(g.hp, Math.round(maxLife * k))
    for (let j = 0; j < 90 && !f.cast; j++) g.tick(1 / 60)
    assert.equal(f.phase, phase)
    assert.equal(f.cast.id, id)
    // Dodge the whale so this checks both chapters through recovery.
    if (id === 'whale') {
      for (const at of spells[id].beats) {
        stepTo(g, at - 0.05)
        g.press('dash')
      }
    }
    stepTo(g, spells[id].length)
  }
  assert.deepEqual(
    log.filter((e) => e.type === 'hush').map((e) => e.data),
    [true, false, true, false],
  )
  g.damage(maxLife, { id: 'e' })
  g.tick(0.02)
  assert.equal(f.state, 'won')
  assert.equal(g.total, maxLife)
})
test('A close second chapter follow-up is a keep, a distant one is a hare', () => {
  for (const range of [3, 7]) {
    const { g, a, f } = setup('quill', range)
    f.phase = 2
    stepTo(g, a.length)
    for (let j = 0; j < 9; j++) g.tick(1 / 60)
    assert.equal(f.cast?.id, range === 3 ? 'keep' : 'hare')
  }
})
test('A glide rebases the world without moving Liora, defeat clears the active cast', () => {
  const { g, f } = setup()
  const x = f.x,
    z = f.z
  f.glide(g, 'keep')
  assert.equal(f.canHit(), false)
  for (let j = 0; j < 75; j++) g.tick(1 / 60)
  assert.ok(Math.hypot(f.x - x, f.z - z) < 1e-6)
  assert.equal(f.cast?.id, 'keep')
  f.life = 1
  stepTo(g, 1.31)
  assert.equal(f.state, 'lost')
  assert.equal(f.cast, null)
  assert.equal(f.flightPlan, null)
})
