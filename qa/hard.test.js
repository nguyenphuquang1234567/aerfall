import test from 'node:test'
import assert from 'node:assert/strict'
import { BossRift, vitality } from '../src/rift/duel.js'
import { Clockrose } from '../src/clockrose/garden.js'
import { Eaves } from '../src/sayo/duel.js'
import { Folio } from '../src/folio/duel.js'
import { Veil } from '../src/veil/duel.js'
import { hardMoves, repertoire, stave, threat } from '../src/rift/hard/score.js'

const bosses = [
  [BossRift, 'cadence', 'requiem', 'cathedral', 'eclipse'],
  [Clockrose, 'pendulum', 'hourglass', 'dial', 'cocoon'],
  [Eaves, 'knot', 'moonfall', 'murder', 'silence'],
  [Folio, 'starpost', 'mosaic', 'whale', 'final'],
]
function duel(Boss, hard = true, emit = () => {}) {
  const g = new Boss(emit)
  g.setHard(hard)
  g.field.begin(g)
  return g
}
function untilCast(g) {
  for (let n = 0; n < 240 && !g.field.cast; n++) g.tick(1 / 60)
  return g.field.cast?.id
}
// Pairs of safe and exposed points in the locked mark's coordinate system.
const inside = [0, 5],
  outside = [5, 5],
  centre = [0, 0],
  edge = [0, -3]
const samples = {
  cadence: [
    [inside, outside],
    [outside, inside],
  ],
  requiem: [
    [
      [stave(4, 0), 4],
      [9, 4],
    ],
    [
      [stave(4, 1), 4],
      [9, 4],
    ],
    [inside, inside],
  ],
  pendulum: [
    [outside, inside],
    [outside, inside],
  ],
  hourglass: [9, 4, 8.5].map((r) => [
    [r, 0],
    [0, 1],
  ]),
  knot: [
    [edge, centre],
    [centre, edge],
  ],
  moonfall: Array(4).fill([outside, inside]),
  starpost: Array(2).fill([[3, 4], inside]),
  mosaic: [
    [
      [2, 2],
      [-2, 2],
    ],
    [
      [-2, 2],
      [2, 2],
    ],
    [
      [2, 2],
      [-2, 2],
    ],
    [inside, outside],
  ],
}
function moveTo(g, mark, [u, v]) {
  const { cos, sin } = Math
  const { yaw, x, z } = mark
  const f = g.field
  g.x = x + u * cos(yaw) + v * sin(yaw) - f.ox
  g.z = z - u * sin(yaw) + v * cos(yaw) - f.oz
  f.resolve(g)
}
for (const [Boss, normal, ultimate, oldFirst, oldLast] of bosses) {
  test(Boss.name + ' keeps Normal independent and locks difficulty on entry', () => {
    const g = duel(Boss, false),
      f = g.field
    assert.equal(g.hp, 110000)
    g.setHard(true)
    assert.equal(g.hard, false)
    f.wound(g, 1000)
    assert.equal(f.life, vitality - 1000)
    assert.throws(() => f.conduct(g, normal), /outside Hard/)
    assert.ok(untilCast(g) && !f.cast.extra)
    f.phase = 2
    assert.equal(g.gateHP, 37400)
    const hard = duel(Boss)
    assert.deepEqual(repertoire(hard.field), [normal, ultimate])
    assert.equal(hard.hp, 165000)
    hard.field.wound(hard, 1000)
    assert.equal(hard.field.life, vitality - 1300)
    assert.equal(untilCast(hard), normal)
  })
  test(Boss.name + ' preserves both transitions and adds a single 51% ultimate', () => {
    const g = duel(Boss),
      f = g.field
    for (const [cap, id] of [
      [112200, oldFirst],
      [84150, ultimate],
      [56100, oldLast],
    ]) {
      g.damage(1e6)
      assert.equal(g.hp, cap)
      assert.equal(g.damage(1e6), 0)
      assert.equal(untilCast(g), id)
      assert.ok(f.cast.ultimate)
      g.press('r')
      assert.ok(!g.action)
      if (id === ultimate) {
        assert.equal(f.phase, 2)
        assert.equal(f.encore, true)
        assert.ok(Math.hypot(f.ox, f.oz) < 0.01)
      }
      // Isolate the next threshold from damage taken in this cast.
      f.cast = null
      f.idle = 0
    }
    assert.equal(f.phase, 3)
    assert.equal(g.gateHP, 0)
  })
  for (const id of [normal, ultimate]) {
    test(
      id + ' locks a rotated, translated warning and deals damage only in the indicated region',
      () => {
        for (const exposed of [false, true]) {
          const g = duel(Boss),
            f = g.field
          f.ox = -1
          f.oz = -2
          g.x = 2.4
          g.z = 3.2
          f.resolve(g)
          f.conduct(g, id)
          const a = f.cast
          for (let i = 0; i < a.beats.length; i++) {
            moveTo(g, a.marks[i], samples[id][i][Number(exposed)])
            assert.equal(threat(a, i, f.x, f.z) <= 0, exposed, id + ' mark ' + i)
            const hp = f.life
            while (a.fired <= i && f.cast) f.step(g, 1 / 60)
            assert.equal(hp - f.life, exposed ? Math.round(a.damage[i] * 1.3) : 0, id + ' beat ' + i)
            if (id === 'pendulum' && i === 0) assert.deepEqual([a.marks[1].x, a.marks[1].z], [f.x, f.z])
          }
        }
      },
    )
    test(id + ' keeps every impact, animation beat and hit sound together at 24, 60 and 120 Hz', () => {
      for (const hz of [24, 60, 120]) {
        const events = []
        const g = duel(Boss, true, (type, data) => {
          if (type === 'accent') events.push(['impact', data.i, data.a.t])
          if (type === 'cue' && data[0] === 'h_' + id + '_hit') events.push(['hit', g.field.cast.t])
        })
        const f = g.field
        f.conduct(g, id)
        for (let n = 0; n < hz * 10 && f.cast; n++) g.tick(1 / hz)
        const { beats } = hardMoves[id]
        assert.equal(f.cast, null)
        assert.equal(f.state, 'duel')
        assert.equal(events.length, beats.length * 2)
        for (const [i, at] of beats.entries()) {
          const t = events[i * 2][2]
          assert.ok(t >= at && t - at < 1 / hz + 1e-8)
          assert.deepEqual(events.slice(i * 2, i * 2 + 2), [
            ['impact', i, t],
            ['hit', t],
          ])
        }
      }
    })
  }
}
test('One caught chord protects against the Requiem finale even if the second chord is missed', () => {
  const g = duel(BossRift),
    f = g.field
  f.conduct(g, 'requiem')
  const a = f.cast
  moveTo(g, a.marks[0], [stave(4, 0), 4])
  while (!a.fired) g.tick(1 / 60)
  assert.ok(a.chord)
  while (f.cast) g.tick(1 / 60)
  assert.equal(vitality - f.life, Math.round(a.damage[1] * 1.3))
})

const allUltBosses = [
  [BossRift, 'cathedral', 'eclipse', 'requiem', 'eclipse'],
  [Clockrose, 'dial', 'cocoon', 'hourglass', 'cocoon'],
  [Eaves, 'murder', 'silence', 'moonfall', 'silence'],
  [Folio, 'whale', 'final', 'mosaic', 'final'],
  [Veil, 'vesperal', 'witness', 'vespers', 'dirge'],
]

test('All five bosses only repeat unlocked ultimates in both Normal and Hard without demoting phase', () => {
  for (const [Boss, ult1, ult2Normal, encoreUlt, ult2Hard] of allUltBosses)
    for (const hard of [false, true]) {
      const ult2 = hard ? ult2Hard : ult2Normal
      const triggerAt8 = (g) => {
        const f = g.field
        f.cast = f.flightPlan = f.chain = null
        f.nextExtra = 999
        f.index = 8
        f.idle = 0
        f.hpGate = false
        g.tick(1 / 60)
        return f.cast?.id ?? f.flightPlan?.id
      }
      // Phase 1 (no ultimate used yet): cannot repeat any ultimate
      const g = duel(Boss, hard),
        f = g.field
      const p1 = triggerAt8(g)
      assert.ok(![ult1, ult2, encoreUlt].includes(p1), `${Boss.name} P1 leaked ult ${p1}`)

      // Phase 2 (ult 1 unlocked): repeats ult 1
      f.phase = 2
      f.encore = false
      f.ultCycle = 0
      assert.equal(triggerAt8(g), ult1)

      // Phase 2 Hard after encore: alternates encoreUlt -> ult1
      if (hard) {
        f.encore = true
        f.ultCycle = 0
        assert.equal(triggerAt8(g), encoreUlt)
        assert.equal(triggerAt8(g), ult1)
      }

      // Phase 3: cycles ult2 -> (encoreUlt on Hard) -> ult1, and never demotes phase below 3
      f.phase = 3
      f.encore = hard
      f.ultCycle = 0
      const order = hard ? [ult2, encoreUlt, ult1] : [ult2, ult1]
      for (const expected of order) {
        const chosen = triggerAt8(g)
        assert.equal(chosen, expected)
        // Finish flightPlan if boss leaped/glided to center, verify phase stays 3
        for (let n = 0; n < 120 && f.flightPlan; n++) g.tick(1 / 60)
        assert.equal(f.phase, 3)
      }
    }
})
