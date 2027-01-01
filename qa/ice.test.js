import { lastSounds } from '../src/ice/ending.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { IceQueen, inside, iceMoves, iceClips, threatened } from '../src/ice/duel.js'
import { vitality, rim } from '../src/rift/duel.js'
import { lance } from '../src/ice/quiver.js'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { kits, smooth } from '../src/combat.js'
import { clipLane, ridgeCells } from '../src/ice/polarSpan.js'
import { tideSpine } from '../src/ice/tideSpine.js'
import { links, joints } from '../src/ice/dragonRig.js'
import { evade } from './ice/controller.js'
function fight(kit = 'nightbloom', emit = () => {}) {
  const g = new IceQueen(emit, kit)
  g.field.begin(g)
  return g
}
test('Ice Queen keeps four spells and two ultimates on Normal, with Hard selectable before entering', () => {
  const g = new IceQueen(() => {})
  assert.equal(g.hard, false)
  g.setHard(true)
  assert.equal(g.hard, true)
  assert.equal(g.maxLife, 165000)
  g.setHard(false)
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
      g.x = p.x - f.ox
      g.z = p.z - f.oz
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
      for (let i = 0; i < Math.ceil(iceMoves[id].length * 60) + 4 && f.cast; i++) {
        const { x, z, stop } = evade(g)
        const d = Math.hypot(x, z)
        g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? z / d : 0)
        assert.ok(Math.hypot(f.x, f.z) <= rim + 1e-5)
      }
      assert.equal(f.life, vitality, kit + ' ' + id)
      assert.equal(f.cast, null)
    }
})
test('A stationary target gets hit, dash timing works and a lethal clap cancels later beats', () => {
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
  for (const id of ['ballet', 'wyrm']) {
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
test('Cathedral seals both sides of each aisle and rotates six spokes around one locked point', () => {
  const g = fight(),
    f = g.field
  f.conduct(g, 'ballet')
  const a = f.cast
  assert.equal(a.length, 16.55)
  while (a.marked < 7) g.tick(1 / 60)
  for (const i of [0, 1, 2, 3, 6]) {
    const pair = a.spots.filter((m) => m.i === i)
    assert.equal(pair.length, 2)
    const { c, s, center, half } = pair[0]
    for (const side of [-1, 1])
      for (const delta of [-0.02, 0.02]) {
        const u = center + side * (half + delta)
        assert.equal(threatened(a, i, u * c, -u * s), delta > 0)
      }
  }
  const first = a.spots.filter((m) => m.i === 4),
    second = a.spots.filter((m) => m.i === 5)
  assert.equal(first.length, 3)
  assert.equal(second.length, 3)
  for (const [j, m] of first.entries()) {
    const n = second[j]
    assert.deepEqual([m.x, m.z], [n.x, n.z])
    assert.ok(Math.abs(n.yaw - m.yaw - Math.PI / 6) < 1e-8)
    for (const d of [-5, 5]) {
      const x = m.x + d * n.s,
        z = m.z + d * n.c
      assert.equal(threatened(a, 4, x, z), false)
      assert.equal(threatened(a, 5, x, z), true)
    }
  }
})
test('Repeat casts never introduce an ultimate before its own health gate', () => {
  const g = fight(),
    f = g.field
  assert.equal(iceMoves.ballet.name, 'Cathedral of Rime')
  assert.deepEqual(iceMoves.ballet.beats, [6.84, 7.97, 8.97, 9.95, 11.9, 13.01, 14.12])
  for (const phase of [2, 3]) {
    f.phase = phase
    f.index = 8
    f.idle = f.ultCycle = 0
    f.cast = null
    for (let j = 0; j < 90 && !f.cast; j++) g.tick(1 / 60)
    assert.equal(f.cast.id, phase === 2 ? 'ballet' : 'wyrm')
    assert.equal(f.phase, phase)
    assert.equal(f.index, 0)
  }
})
test('The ice dragon locks its breath and reopens the previous sites once per beat', () => {
  const g = fight(),
    f = g.field
  f.conduct(g, 'wyrm')
  const a = f.cast
  assert.equal(a.length, 22.4)
  assert.ok(a.tells[0] < a.beats[0] - 1.4)
  while (a.marked < a.tells.length) g.tick(1 / 60)
  assert.deepEqual(
    a.spots.filter((p) => p.breath).map((p) => p.i),
    [0, 1, 2, 3, 4, 5, 6, 7],
  )
  for (const m of a.spots) {
    assert.ok(Math.hypot(m.x, m.z) < rim)
    if (m.echo) assert.ok(a.spots.some((p) => p.breath && p.i < m.i && p.x === m.x && p.z === m.z))
  }
  assert.equal(a.spots.filter((m) => m.i === 2 && m.echo).length, 2)
})
test('The airborne pass reverses, then only the two latest prints reopen in the finale', () => {
  const g = fight()
  const f = g.field
  f.conduct(g, 'wyrm')
  const a = f.cast
  for (let i = 0; i < a.beats.length; i++) {
    assert.ok(a.tells[i] > (a.beats[i - 1] ?? 0))
    assert.ok(a.beats[i] - a.tells[i] >= 1)
    while (a.marked === i) g.tick(1 / 60)
    const locked = a.spots.filter((m) => m.i === i)
    assert.equal(locked.length, [1, 2, 3, 1, 2, 2, 3, 3][i])
    assert.equal(locked[0].sweep, i === 3 ? 1 : i === 4 ? -1 : 0)
    if (locked[0].sweep) assert.ok(locked[0].h > 3 * locked[0].w)
    const snapshot = structuredClone(locked)
    while (a.fired === i) {
      const { x, z, stop } = evade(g)
      const d = Math.hypot(x, z)
      g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? z / d : 0)
    }
    assert.deepEqual(locked, snapshot)
  }
  const prints = a.spots.filter((p) => p.breath)
  const final = a.spots.filter((p) => p.i === 7 && p.echo)
  for (const [i, m] of final.entries()) {
    const prev = prints[i + 5]
    assert.deepEqual([m.x, m.z, m.yaw], [prev.x, prev.z, prev.yaw])
    assert.ok(threatened(a, 7, m.x, m.z))
  }
  assert.equal(f.life, vitality)
})
test('Blind circling and repeated dashes both take multiple hits from the ice dragon', () => {
  for (const circle of [true, false]) {
    const g = fight('skyweaver'),
      f = g.field
    g.z = 9
    f.resolve(g)
    f.conduct(g, 'wyrm')
    let count = 0
    while (f.cast) {
      const hp = f.life
      if (circle) g.tick(1 / 60, g.z / g.distance, -g.x / g.distance)
      else {
        g.press('dash')
        g.tick(1 / 60)
      }
      if (f.life < hp) count++
    }
    assert.ok(count >= 4)
    assert.ok(f.life > 0)
  }
})
test('Holding one direction takes punishment in every pattern without changing vitality', () => {
  for (const id in iceMoves) {
    const g = fight('skyweaver'),
      f = g.field
    f.conduct(g, id)
    for (let i = 0; i < Math.ceil(iceMoves[id].length * 60) + 4 && f.cast; i++) g.tick(1 / 60, 1, 0)
    assert.ok(f.life < vitality, id)
    assert.ok(f.life > 0)
  }
})
test('The ice dragon reads both running directions at lock and leaves room to reverse', () => {
  for (const direction of [1, -1]) {
    const g = fight('skyweaver'),
      f = g.field
    f.conduct(g, 'wyrm')
    const a = f.cast
    let locked
    while (a.t < a.beats[1]) {
      g.tick(1 / 60, (direction * g.z) / g.distance, (-direction * g.x) / g.distance)
      if (a.marked === 2 && !locked) {
        const p = a.spots.find((m) => m.i === 1 && m.breath)
        locked = { ...p }
        const x = f.x - a.x,
          z = f.z - a.z
        assert.ok(direction * ((p.x - a.x) * z - (p.z - a.z) * x) > 0)
        assert.ok(
          !inside(p, f.x - (direction * 2 * z) / g.distance, f.z + (direction * 2 * x) / g.distance),
        )
      }
    }
    assert.deepEqual(
      a.spots.find((m) => m.i === 1 && m.breath),
      locked,
    )
    assert.equal(f.life, vitality - a.power[1])
  }
})

test('Both palms enclose the player at lock, including the two changes of direction', () => {
  const g = fight(),
    f = g.field
  f.move(g, -1.3, 1.78)
  g.x = 6.2
  g.z = 1.6
  f.resolve(g)
  f.conduct(g, 'maw')
  const a = f.cast
  assert.equal(a.name, 'Glacial Clap')
  assert.equal(a.beats.length, 3)
  for (const [i, beat] of a.beats.entries()) {
    while (a.marked <= i) g.tick(1 / 60, i === 1 ? 1 : -1, i === 1 ? 0 : 1)
    const m = a.spots[i]
    assert.ok(m.box && inside(m, f.x, f.z))
    assert.ok(Math.hypot(m.x - a.x, m.z - a.z) > 2)
    assert.ok(m.w >= 4.6 && m.h >= 2.6 && m.time === beat)
    const locked = { ...m }
    while (a.fired === i) g.tick(1 / 60, i === 1 ? -1 : 1, i === 1 ? 1 : 0)
    assert.deepEqual(m, locked)
  }
})
test('Seven locked volleys leave a gap between paired curtains and only deal one hit at the crossing', () => {
  const events = []
  const g = fight('nightbloom', (name, payload) => {
    if (name === 'cue') events.push(payload[0])
  })
  const f = g.field
  f.conduct(g, 'bloom')
  const a = f.cast
  assert.equal(a.name, 'Bullet Rain')
  assert.equal(a.beats.length, 7)
  for (let i = 0; i < 7; i++) {
    while (a.marked <= i) g.tick(1 / 60)
    const marks = a.spots.filter((m) => m.i === i)
    assert.equal(marks.length, [1, 2, 1, 2, 1, 2, 2][i])
    assert.ok(marks.every((m) => m.box && m.time - m.start >= 0.7))
    const [p, q] = marks
    if (i === 6) {
      assert.ok(Math.abs(p.c * q.c + p.s * q.s) < 1e-6)
      assert.ok(inside(p, f.x, f.z) && inside(q, f.x, f.z))
    } else if (q) {
      assert.ok(!threatened(a, i, (p.x + q.x) / 2, (p.z + q.z) / 2))
    }
    const hp = f.life
    while (a.fired === i) g.tick(1 / 60)
    assert.equal(hp - f.life, a.power[i])
  }
  assert.equal(events.filter((k) => k === 'iq_salvo').length, 7)
})
test('The moving queen leaves a stationary player in lake space and returns to the original landing point', () => {
  const g = fight()
  const f = g.field
  f.move(g, 0.9, -0.4)
  g.x = 0
  g.z = 2.2
  f.resolve(g)
  const x = f.x,
    z = f.z
  f.conduct(g, 'wyrm')
  const a = f.cast
  let travel = 0
  while (f.cast) {
    g.tick(1 / 60)
    travel = Math.max(travel, Math.hypot(f.ox - a.x, f.oz - a.z))
    assert.ok(Math.hypot(x - f.x, z - f.z) < 1e-6)
  }
  assert.ok(travel > 3 && !f.airborne)
  assert.ok(Math.hypot(f.ox - a.x, f.oz - a.z) < 1e-6)
})
test('Circling and repeated dash presses are unsafe against both new casts', () => {
  for (const id of ['bloom', 'maw']) {
    for (const circle of [true, false]) {
      const g = fight('skyweaver'),
        f = g.field
      g.z = 9
      f.resolve(g)
      f.conduct(g, id)
      let count = 0
      while (f.cast) {
        const life = f.life
        if (circle) g.tick(1 / 60, g.z / g.distance, -g.x / g.distance)
        else {
          g.press('dash')
          g.tick(1 / 60)
        }
        if (life > f.life) count++
      }
      assert.ok(count >= (circle ? (id === 'bloom' ? 4 : 2) : 1))
    }
  }
})
test('Re-entering the last dragon blast stays dangerous until breakup, once across three sites', () => {
  for (const mode of ['late', 'dash', 'after']) {
    const g = fight(),
      f = g.field
    f.conduct(g, 'wyrm')
    const a = f.cast
    while (!f.freezing && f.cast) {
      const { x, z, stop } = evade(g),
        d = Math.hypot(x, z)
      g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? z / d : 0)
    }
    assert.ok(f.freezing && f.shelter)
    assert.equal(f.life, vitality)
    assert.notEqual(f.hint, 'Counterattack')
    const sites = a.spots.filter((m) => m.i === 7)
    const enter = (p) => {
      g.x = p.x - f.ox
      g.z = p.z - f.oz
      f.resolve(g)
    }
    for (let i = 0; i < (mode === 'after' ? 66 : 8); i++) g.tick(1 / 60)
    if (mode === 'dash') g.press('dash')
    enter(sites[0])
    g.tick(1 / 60)
    if (mode === 'dash') assert.ok(f.dodge > 0)
    while (f.freezing) {
      enter(sites[1])
      g.tick(1 / 60)
    }
    assert.equal(f.hint, 'Counterattack')
    assert.equal(f.life, mode === 'late' ? vitality - a.power[7] : vitality)
  }
})

test('Ordinary tracking leads with the head, steps on alternate feet and settles after a reversal', () => {
  const g = fight()
  const f = g.field
  f.idle = 100
  const planted = [false, false]
  let lead = 0,
    swing = 0,
    trail = 0
  for (let j = 0; j < 330; j++) {
    const angle = j < 75 ? 1.42 : j < 150 ? -1.26 : 0
    g.x = 4 * Math.sin(angle)
    g.z = 4 * Math.cos(angle)
    f.resolve(g)
    const was = f.yaw,
      speed = f.facing.speed,
      feet = f.facing.feet.slice()
    g.tick(1 / 60)
    const m = f.facing
    assert.ok(Math.abs(f.yaw - was) <= 3.81 / 60)
    assert.ok(Math.abs(m.speed - speed) <= 34.01 / 60)
    assert.ok(m.feet.some((v, i) => v === feet[i]) || m.phase < 0.1)
    if (m.lift > 0.5) planted[1 - m.moving] = true
    if (j < 75) {
      lead = Math.max(lead, m.look - m.chest)
      swing = Math.max(swing, m.swing - m.trail)
      trail = Math.max(trail, m.trail - m.swing)
    }
    if (j === 96) {
      const sample = JSON.stringify(m)
      g.tick(0)
      assert.equal(JSON.stringify(m), sample)
    }
  }
  assert.deepEqual(planted, [true, true])
  assert.ok(lead > 0.1 && swing > 0.1 && trail > 0.1)
  assert.ok(Math.abs(f.yaw) < 1e-5 && Math.abs(f.facing.look) < 1e-5)
  assert.equal(f.facing.moving, -1)
})

test('Yaw takes the short arc across the seam and ignores noise directly behind the queen', () => {
  const run = (hz, start, target) => {
    const g = fight()
    const f = g.field
    f.idle = 100
    f.yaw = start
    let last = start
    for (let i = 0; i < hz * 2; i++) {
      const a = target + (i % 2 && i < hz / 4 ? 0.01 : 0)
      g.x = 4 * Math.sin(a)
      g.z = 4 * Math.cos(a)
      g.tick(1 / hz)
      assert.ok(f.yaw >= last - 1e-5)
      last = f.yaw
    }
    assert.ok(Math.abs(f.yaw - (target < 0 ? target + 2 * Math.PI : target)) < 1e-4)
  }
  for (const hz of [30, 60, 120]) {
    run(hz, Math.PI - 0.2, -Math.PI + 0.2)
    run(hz, 0, Math.PI - 0.005)
  }
})

function winter(kit = 'nightbloom', emit = () => {}) {
  const g = new IceQueen(emit, kit)
  g.setHard(true)
  g.field.begin(g)
  g.field.move(g, 0, 0)
  g.field.resolve(g)
  return g
}
function stepOut(g, hz = 60) {
  const { x, z, stop } = evade(g),
    d = Math.hypot(x, z)
  g.tick(1 / hz, d > stop ? x / d : 0, d > stop ? z / d : 0)
}
test('Hard opens with the breakable Tornado. Normal never casts either extra spell', () => {
  const normal = fight()
  for (const id of ['palace', 'solstice']) {
    normal.field.conduct(normal, id)
    assert.equal(normal.field.cast, null)
  }
  const g = winter(),
    f = g.field
  for (let i = 0; i < 180 && !f.cast; i++) g.tick(1 / 60)
  assert.equal(f.cast.id, 'palace')
  assert.equal(f.cast.name, 'Tornado')
  assert.ok(!f.cast.ultimate)
  while (f.cueing) g.tick(1 / 60)
  f.poise = 0
  g.tick(1 / 60)
  assert.ok(f.open)
  assert.equal(f.cast, null)
  assert.ok(existsSync('public/assets/ice-polar.glb'))
})
test('The Hard gates survive overkill, lock R, and prevent skipping the third ultimate with a queued hit', () => {
  const g = winter(),
    f = g.field
  for (const [id, gate] of [
    ['ballet', 0.68],
    ['wyrm', 0.42],
    ['solstice', 0.18],
  ]) {
    g.damage(999999)
    assert.equal(g.hp, Math.round(g.maxLife * gate))
    for (let i = 0; i < 180 && !f.cast; i++) g.tick(1 / 60)
    const a = f.cast
    assert.equal(a.id, id)
    assert.ok(a.ultimate)
    while (f.cueing) g.tick(1 / 60)
    g.press('r')
    assert.equal(g.action, null)
    if (id === 'solstice') {
      g.damage(999999)
      assert.equal(g.hp, 1)
    }
    for (let i = 0; i < 1500 && f.cast; i++) stepOut(g)
    assert.equal(f.cast, null)
    assert.equal(f.life, vitality)
  }
  g.damage(999999)
  g.tick(0.02)
  assert.equal(f.state, 'won')
  assert.equal(g.total, g.maxLife)
})
test('Hard practice starts at the last gate and re-enters the regular deck after Winter Solstice', () => {
  const g = new IceQueen(() => {}, 'nightbloom'),
    f = g.field
  g.setHard(true)
  f.startWithSolstice = true
  f.begin(g)
  assert.equal(g.hp, 29700)
  for (let i = 0; i < 150 && !f.cast; i++) g.tick(1 / 60)
  assert.equal(f.cast.id, 'solstice')
  assert.equal(f.encore, true)
  while (f.cast) stepOut(g)
  for (let i = 0; i < 150 && !f.cast; i++) g.tick(1 / 60)
  assert.equal(f.cast.id, 'bloom')
})
test('Every kit can read and walk out of both Hard attacks at 30, 60 and 120 Hz', () => {
  for (const hz of [30, 60, 120])
    for (const kit of kits)
      for (const id of ['palace', 'solstice']) {
        const cues = [],
          hits = []
        const g = winter(kit, (event, payload) => {
            if (event === 'cue') cues.push(payload[0])
            if (event === 'accent') hits.push(payload.i)
          }),
          f = g.field
        f.conduct(g, id)
        const a = f.cast
        for (let j = 0; j <= hz * a.length + 1 && f.cast; j++) {
          stepOut(g, hz)
          assert.equal(f.life, vitality, kit + ' ' + hz + ' ' + id + ' #' + a.fired)
          assert.ok(Math.hypot(f.x, f.z) <= rim + 1e-5)
        }
        assert.equal(f.cast, null)
        assert.deepEqual(
          hits,
          a.beats.map((_, i) => i),
        )
        for (const k of cues) assert.ok(iceClips.includes(k), k)
        assert.equal(cues.length, 1 + a.sounds.length + a.beats.length)
      }
})
test('Skyweaver can sidestep all four runs and the ice burst with a 350 ms reaction delay', () => {
  const g = winter('skyweaver')
  g.z = 9
  const f = g.field
  f.resolve(g)
  f.conduct(g, 'palace')
  const a = f.cast
  assert.equal(a.beats.length, 5)
  let steer = { x: 0, z: 0, stop: 0 }
  for (let i = 0; i <= 60 * a.length + 2 && f.cast; i++) {
    // Maintain the old input during the delay, including on a reversal.
    const mark = a.spots.at(-1)
    if (mark && a.t >= mark.start + 0.35) steer = evade(g)
    const { x, z, stop } = steer,
      d = Math.hypot(x, z)
    g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? z / d : 0)
    assert.equal(f.life, vitality, 'Tornado beat ' + a.fired)
  }
  assert.equal(a.fired, 5)
  const runs = a.spots.filter((m) => m.launch !== undefined)
  assert.equal(runs.length, 4)
  assert.ok(runs.every((m) => m.launch - m.start >= 0.88))
  assert.equal(f.cast, null)
})

test('Tornado locks once per run, passes through the old target and brakes on the fourth', () => {
  const g = winter(),
    f = g.field
  f.conduct(g, 'palace')
  const a = f.cast
  for (let i = 0; i < 4; i++) {
    while (a.marked === i) stepOut(g)
    const m = a.run,
      x = f.x,
      z = f.z
    assert.equal(m.i, i)
    assert.ok(inside(m, x, z))
    const startX = f.ox,
      startZ = f.oz
    while (a.t < m.launch - 1 / 60) stepOut(g)
    assert.equal(f.ox, startX)
    assert.equal(f.oz, startZ)
    while (a.t < m.time) stepOut(g)
    assert.ok(Math.abs(f.ox - x - (i === 3 ? 0 : 3.6) * m.s) < 1e-6)
    assert.ok(Math.abs(f.oz - z - (i === 3 ? 0 : 3.6) * m.c) < 1e-6)
    assert.ok(Math.hypot(f.x - x, f.z - z) > m.w)
    assert.equal(f.life, vitality)
    assert.ok(!inside(m, startX, startZ))
  }
  while (a.marked === 4) stepOut(g)
  for (const m of a.spots.filter((m) => m.petal)) assert.ok(Math.hypot(m.x - f.ox, m.z - f.oz) < 1e-6)
})

test('Tornado sweeps the eye during travel and hits at most once per pass, including the rim', () => {
  for (const range of [7, rim]) {
    const g = winter(),
      f = g.field
    g.x = 0
    g.z = range
    f.resolve(g)
    f.conduct(g, 'palace')
    const a = f.cast
    let expected = vitality
    for (let i = 0; i < 4; i++) {
      while (a.marked === i) g.tick(1 / 60)
      const m = a.run
      assert.ok(m.h > 0 || i === 3)
      while (a.t < m.launch - 1 / 60) g.tick(1 / 60)
      assert.equal(f.life, expected)
      expected -= Math.round(1.3 * a.power[i])
      while (a.t < m.time) {
        g.tick(1 / 60)
        assert.ok(Math.hypot(f.ox, f.oz) <= rim + 1e-6)
        assert.ok(Math.hypot(f.x, f.z - range) < 1e-5)
        if (i === 0 && a.t > m.time - 0.09) assert.equal(f.life, expected)
      }
      assert.equal(f.life, expected)
    }
  }
})

test('A player crossing the moving eye between samples is hit. A timed dash can evade it', () => {
  for (const dodge of [true, false]) {
    const g = winter(),
      f = g.field
    g.z = 8
    f.resolve(g)
    f.conduct(g, 'palace')
    const a = f.cast
    while (!a.run) g.tick(1 / 60)
    const m = a.run
    while (a.t < m.launch + 0.25) g.tick(1 / 60)
    assert.equal(f.life, vitality)
    if (dodge) g.press('dash')
    // The player crosses the queen from front to back in one simulation step.
    g.z = -4
    f.resolve(g)
    f.step(g, 1 / 30)
    assert.equal(a.resolved, 0)
    assert.equal(f.life, vitality - (dodge ? 0 : Math.round(1.3 * a.power[0])))
    while (a.t < m.time + 0.02) g.tick(1 / 60)
    assert.equal(f.life, vitality - (dodge ? 0 : Math.round(1.3 * a.power[0])))
  }
})

test('Each blue refuge reuses a locked mark. Only the interior of the rotated diamond is safe', () => {
  const id = 'solstice'
  const g = winter(),
    f = g.field
  f.conduct(g, id)
  const a = f.cast
  while (f.cast) stepOut(g)
  const spots = a.spots.filter((m) => m.refuge)
  assert.equal(spots.length, 2)
  assert.deepEqual(
    spots.map((m) => Math.round(1000 * m.w)),
    [2030, 1880],
  )
  for (const m of spots) {
    assert.ok(Math.abs(m.h - m.w * 1.16) < 1e-8)
    const p = a.spots.find((p) => p.i === m.i - 2)
    assert.deepEqual([m.x, m.z, m.yaw], [p.x, p.z, p.yaw])
    for (const [u, v, danger] of [
      [0, 0, false],
      [0.74, -0.25, false],
      [0.74, -0.27, true],
      [-0.91, 0.13, true],
    ]) {
      assert.equal(
        inside(m, m.x + m.w * m.c * u + m.h * m.s * v, m.z - m.w * m.s * u + m.h * m.c * v),
        danger,
      )
    }
  }
  const [one, two] = spots
  assert.ok(Math.abs(Math.hypot(one.x - two.x, one.z - two.z) - 3.92) < 0.0001)
  for (const m of a.spots.filter((m) => m.bend)) {
    const y = 8,
      x = m.bend * y * y
    assert.ok(inside(m, m.x + m.c * x + m.s * y, m.z - m.s * x + m.c * y))
    assert.ok(!inside(m, m.x + m.s * y, m.z + m.c * y))
  }
})
test('Invulnerability outside blue fails and an early exit from the final wedge deals just one hit', () => {
  for (const id of ['palace', 'solstice']) {
    for (const blue of id === 'solstice' ? [true, false] : [false]) {
      const g = winter(),
        f = g.field
      f.conduct(g, id)
      const a = f.cast,
        i = blue ? 6 : a.beats.length - 1
      while (a.t < a.beats[i] + (blue ? -0.062 : 0.19)) stepOut(g)
      const m = a.spots.find((m) => m.i === i)
      const d = blue ? 3.8 : 0
      g.x = m.x - f.ox + d
      g.z = m.z - f.oz
      f.resolve(g)
      if (blue) {
        g.press('dash')
        assert.equal(g.action.id, 'dash')
      } else assert.ok(f.freezing)
      for (let j = 0; j < 14; j++) g.tick(1 / 60)
      assert.equal(f.life, vitality - Math.round(1.3 * a.power[i]))
    }
  }
})

test('The Tornado recovery gives the camera back on the frame the weapon special begins', () => {
  const g = winter(),
    f = g.field
  f.conduct(g, 'palace')
  while (f.cast.t < 13.4) stepOut(g)
  assert.ok(f.curtainCall)
  g.press('r')
  assert.equal(g.action?.id, 'r')
  assert.ok(!f.curtainCall)
  const clock = f.cast.t
  for (let j = 0; j < 40; j++) g.tick(1 / 60)
  assert.equal(f.cast.t, clock)
})

test('Every pressure ridge spans the actual red strip on both budgets, including off-centre casts', () => {
  for (const id of ['palace', 'solstice']) {
    const g = winter()
    g.field.conduct(g, id)
    const a = g.field.cast
    while (g.field.cast) stepOut(g)
    const petals = a.spots.filter((m) => m.petal)
    assert.equal(petals.length, 3)
    for (const touch of [false, true]) {
      const offsets = touch ? [0, -0.65, 0.65] : [0, -0.44, 0.44, -0.8, 0.8]
      for (const radius of [0, 4, 9, rim - 0.001])
        for (let i = 0; i < 32; i++) {
          const x = radius * Math.cos((i * Math.PI) / 16),
            z = radius * Math.sin((i * Math.PI) / 16)
          let stones = touch ? 19 * 3 : 33 * 5
          for (const mark of petals) {
            const m = { ...mark, x, z }
            for (const u of offsets) {
              const side = u * m.w,
                span = {}
              if (!clipLane(m, side, span)) {
                assert.ok(Math.abs(x * m.c - z * m.s + side) >= rim)
                continue
              }
              const n = ridgeCells(span, touch)
              stones += n + 1
              assert.ok((span.end - span.start) / n <= (touch ? 1.13 : 0.87) + 1e-6)
              for (const along of [span.start, span.end]) {
                const endX = x + side * m.c + along * m.s,
                  endZ = z - side * m.s + along * m.c
                assert.ok(Math.abs(Math.hypot(endX, endZ) - rim) < 1e-6)
                assert.ok(inside(m, endX, endZ))
              }
            }
          }
          assert.ok(stones <= (touch ? 336 : 704))
        }
    }
  }
})
test('Swimming dragon stays upright through the second lock and the release behind its jaw', () => {
  const spine = Array.from({ length: joints.chain + links }, () => new Matrix4())
  const pose = tideSpine(spine)
  const previous = spine.map(() => new Quaternion())
  const q = new Quaternion(),
    p = new Vector3(),
    scale = new Vector3(),
    hit = new Vector3()
  const cast = { x: 0, z: 0, c: 1, s: 0 }
  for (let i = 0; i < 33; i++)
    for (const r of [5, 9, rim - 0.02]) {
      const x = r * Math.cos(i * 2.4),
        z = r * Math.sin(i * 2.4)
      for (let frame = 0; frame < 386; frame++) {
        const t = 9.6 + frame / 60
        const second = smooth(12.01, 12.52, t)
        hit.set(x + 3.92 * second * Math.cos(5 * i), 0.13, z + 3.92 * second * Math.sin(5 * i))
        pose(cast, t, hit, smooth(10.57, 11.43, t) * (1 - smooth(13.12, 13.9, t)))
        for (let j = joints.chain; j < spine.length; j++) {
          const mat = spine[j]
          // Do not decompose hidden joints when a wave tapers to zero.
          if (mat.elements[0] ** 2 + mat.elements[1] ** 2 + mat.elements[2] ** 2 < 0.000001) continue
          mat.decompose(p, q, scale)
          if (frame && scale.x > 0.04) {
            const turn = (previous[j].angleTo(q) * 180) / Math.PI
            assert.ok(turn < (j === joints.chain ? 6 : 10))
          }
          previous[j].copy(q)
        }
      }
    }
})

test('Ice Queen victory interrupts Tornado and scores the fall once, even across skipped frames', () => {
  for (const hard of [false, true]) {
    for (const rate of [24, 60, 120]) {
      const cues = []
      const g = new IceQueen((event, payload) => {
        if (event === 'cue') cues.push(payload[0])
      })
      g.setHard(hard)
      const f = g.field
      f.begin(g)
      f.phase = 3
      f.encore = true
      if (hard) {
        f.conduct(g, 'palace')
        f.cast.t = 3
      }
      g.hp = 1
      assert.equal(g.damage(10, { id: 'attack' }), 1)
      g.tick(1 / rate)
      assert.equal(f.state, 'won')
      assert.equal(f.cast, null)
      const life = f.life
      cues.length = 0
      for (let i = 0; i < rate * 6; i++) {
        g.tick(0)
        g.tick(1 / rate)
      }
      assert.equal(f.life, life)
      assert.deepEqual(
        cues,
        lastSounds.map(([, key]) => 'iq_' + key),
      )
      for (const cue of cues) assert.ok(iceClips.includes(cue), cue)
    }
  }
  const cues = []
  const g = fight('nightbloom', (event, payload) => {
    if (event === 'cue') cues.push(payload[0])
  })
  g.field.end(g, false)
  cues.length = 0
  for (let i = 0; i < 360; i++) g.tick(1 / 60)
  assert.deepEqual(cues, [])
})
