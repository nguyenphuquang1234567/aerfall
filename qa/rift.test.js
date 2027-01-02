import { castInEncounter } from './lunarch/cast.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BossRift, score, danger, vitality, maxLife, waveRadius, rim } from '../src/rift/duel.js'
import { kits } from '../src/combat.js'
import { arcHeight, footwork, landing, posePlayer } from '../src/rift/motion.js'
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
    for (const key of kit === 'skyweaver' ? ['q', 'e', 'f', 'g', 'r'] : ['q', 'e', 'f', 'r']) {
      const { g, f } = setup(kit)
      f.idle = 12
      g.z = 2.5
      castInEncounter(g, key, run, 0.68)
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
  f.conduct(g, 'lastBow')
  const a = f.cast
  run(g, 2.66)
  assert.equal(a.spots.length, 0)
  while (!a.spots.length && a.t < 2.75) g.tick(1 / 60)
  const first = a.spots[0]
  assert.equal(first.x, f.x)
  assert.equal(first.z, f.z)
  run(g, 1.56, 60, 1, 0)
  assert.equal(a.spots.length, 2)
  assert.ok(a.spots[1].x > first.x + 4)
  for (const [i, p] of a.spots.entries()) {
    assert.ok(danger(a, i, p.x, p.z))
    assert.ok(!danger(a, i, p.x + 2 * p.c, p.z - 2 * p.s))
    assert.ok(danger(a, 2, p.x + 2 * p.c, p.z - 2 * p.s))
  }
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
    [3, 'lastBow'],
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
test('The unison reads both strokes once, even during a dash, and ends a lethal duel', () => {
  const { g, f, log } = setup()
  f.oz = 0
  g.z = 6
  f.resolve(g)
  f.conduct(g, 'lastBow')
  const a = f.cast
  run(g, 7.45)
  assert.equal(vitality - f.life, a.damage[0] + a.damage[1])
  assert.deepEqual(
    log
      .filter(([e]) => e === 'cue')
      .map(([, d]) => d[0])
      .filter((k) => k.startsWith('il_')),
    [
      'il_section',
      'il_tap',
      'il_snap',
      'il_tap',
      'il_draw',
      'il_left',
      'il_tap',
      'il_draw',
      'il_right',
      'il_snap',
      'il_snap',
    ],
  )
  f.life = a.damage[2]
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

test('Rift curves preserve holds and continue through intermediate poses at different refresh rates', () => {
  const pose = (x) => [x, 0, 0, 0, Math.cos(x), Math.sin(x), 0]
  const book = {
    sweep: [
      [0, pose(0)],
      [0.25, pose(0.5)],
      [0.5, pose(1)],
      [1, pose(1)],
    ],
  }
  const run = (hz) => {
    const f = { clock: 0 },
      play = posePlayer(book, pose(0), pose(0.1), [4], 0.14)
    const values = []
    for (let frame = 0; frame <= hz; frame++) {
      const t = (f.clock = frame / hz)
      const p = play(f, 'sweep', t)
      assert.ok(Math.abs(Math.hypot(p[4], p[5]) - 1) < 1e-7)
      const snapshot = [...p]
      if (frame % (hz / 30) === 0) values.push(snapshot)
      assert.deepEqual([...play(f, 'sweep', t)], snapshot)
    }
    assert.ok(values[8][5] - values[7][5] > 0.045)
    assert.ok(Math.abs(values[26][0] - 1) < 1e-7)
    assert.equal(play({ clock: 0 }, null, 0)[0], 0)
    return values
  }
  const frames = run(60)
  assert.deepEqual(run(30), frames)
  assert.deepEqual(run(120), frames)
})

test('A pivot keeps a foot anchored and takes the short path across the angle seam', () => {
  for (const hz of [30, 60, 120]) {
    const legs = [{ s: 1 }, { s: -1 }]
    const pivot = footwork(legs, { threshold: 0.23, duration: 0.17, height: 0.048, shift: 0.031 })
    pivot(Math.PI - 0.1, 0, 0, true)
    const steps = new Set()
    for (let i = 1; i <= hz; i++) {
      const before = legs.map((l) => l.yaw)
      const state = pivot(-Math.PI + 0.84, 0, 1 / hz, false)
      assert.ok(legs.some((l, k) => l.lift === 0 && l.yaw === before[k]))
      for (const l of legs) if (l.lift > 0) steps.add(l)
      assert.ok(Math.abs(state.yaw - Math.PI) < 1.2)
      if (i === hz) assert.ok(Math.abs(state.yaw - Math.PI - 0.84) < 1e-4)
    }
    assert.equal(steps.size, 2)
  }
})

test('An interrupted dive lands continuously and freezes during hit stop', () => {
  const motion = landing()
  assert.equal(arcHeight(0.55, 0.55, 1.56), 0)
  assert.equal(arcHeight(1.56, 0.55, 1.56), 0)
  assert.ok(arcHeight(0.551, 0.55, 1.56) < 0.00002)
  motion('dive', 0, true, 3.64, 1, Math.PI)
  const start = { ...motion('broken', 1 / 60, false, 0, 0) }
  assert.ok(start.height > 3.5)
  assert.deepEqual(motion('broken', 0, false, 0, 0), start)
  assert.equal(motion('broken', 0.5, false, 0, 0).height, 0)
  motion('dive', 0, false, 3.64, 1)
  assert.equal(motion(null, 0, true, 0, 0).height, 0)
})

test('The boss does not reverse a jump when the player crosses behind her', () => {
  const { g, f } = setup()
  f.flightPlan = { start: 0 }
  g.x = 0.01
  g.z = -3
  f.faceInFlight(g, 0.5)
  const previous = f.yaw
  g.x = -0.01
  f.faceInFlight(g, 0.51)
  assert.ok(Math.abs(f.yaw - previous) < 0.05)
})

for (const hz of [24, 60, 120])
  test('One Last Bow remembers both angles and leaves a real opening at ' + hz + ' Hz', () => {
    const { g, f, log } = setup()
    f.oz = 0
    g.z = 7
    f.resolve(g)
    f.conduct(g, 'lastBow')
    const a = f.cast
    run(g, 2.74, hz)
    run(g, 0.63, hz, 1, 0)
    run(g, 0.88, hz)
    run(g, 0.66, hz, -1, 0)
    run(g, 0.97, hz)
    run(g, 1.21, hz, -1, 0)
    assert.ok(f.shelter)
    run(g, 3.12, hz)
    assert.equal(f.life, vitality)
    assert.equal(f.cast, null)
    assert.deepEqual(
      log.filter(([e]) => e === 'hush').map(([, b]) => b),
      [true, false],
    )
    assert.equal(log.filter(([e]) => e === 'accent').length, 3)
    assert.equal(a.spots.length, 2)
  })

for (const hard of [false, true])
  test(
    'Practice plays the real Movement III gate, with an interruptible bow ' + (hard ? 'Hard' : 'Normal'),
    () => {
      const { g, f } = setup('viridia', false)
      g.setHard(hard)
      f.startWithBow = true
      f.begin(g)
      assert.equal(g.hp, Math.round(g.maxLife * 0.34))
      run(g, 1.13)
      assert.equal(f.cast.id, 'lastBow')
      assert.equal(f.phase, 3)
      assert.ok(f.cueing)
      const position = [g.x, g.z, g.time]
      g.press('q')
      run(g, 1.93, 60, 1, 0)
      assert.deepEqual([g.x, g.z, g.time], position)
      assert.equal(g.action, null)
      run(g, 5.98)
      assert.equal(f.life, hard ? 5484 : 8520)
      assert.ok(f.curtainCall)
      run(g, 0.15, 60, 1, 0)
      assert.ok(g.x > position[0])
      assert.ok(!f.curtainCall)
      g.press('q')
      assert.equal(g.action?.id, 'q')
      run(g, 0.38)
      assert.ok(!f.curtainCall)
    },
  )
test('A fatal first stroke can finish visually without a second cue or hit', () => {
  const { g, f, log } = setup()
  f.life = 1000
  f.conduct(g, 'lastBow')
  run(g, 4.06)
  assert.equal(f.cast, null)
  assert.equal(f.state, 'lost')
  assert.ok(f.lastStroke.t > f.lastStroke.release)
  run(g, 6.5)
  assert.equal(f.lastStroke, null)
  assert.equal(log.filter(([e]) => e === 'accent').length, 1)
  assert.equal(
    log.some(([e, d]) => e === 'cue' && ['il_right', 'il_tutti', 'il_solo'].includes(d[0])),
    false,
  )
})
