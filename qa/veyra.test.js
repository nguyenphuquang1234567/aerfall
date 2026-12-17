import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  Veil,
  danger,
  spells,
  hardSpells,
  imprintTime,
  pillarLock,
  shadowLock,
  ashTime,
} from '../src/veil/duel.js'
import { kits } from '../src/combat.js'
import { maxLife, rim } from '../src/rift/duel.js'
function duel(kit, emit = () => {}, hard = false) {
  const g = new Veil(emit, kit)
  g.setHard(hard)
  assert.equal(g.hard, hard)
  g.field.begin(g)
  return g
}
test('Veyra respects the active weapon rotation', () => {
  const g = duel('viridia'),
    seen = []
  for (let i = 0; i < kits.length; i++) {
    seen.push(g.kit)
    g.press('swap')
  }
  assert.equal(g.kit, 'viridia')
  assert.deepEqual(new Set(seen), new Set(kits))
  assert.ok(!seen.includes('yozora'))
})
test('Splinter Hex locks three escalating crystal bursts in sequence', () => {
  const g = duel(),
    f = g.field
  f.conduct(g, 'hex')
  const a = f.cast
  assert.equal(a.beats.length, 3)
  assert.ok(danger(a, 0, f.x, f.z))
  assert.ok(a.marks[0].length >= 2)
  assert.ok(!a.marks[1].length && !a.marks[2].length)
  // Step right out of Beat 0 (1.02s); Beat 1 locks at 0.90s
  for (let i = 0; i < 62; i++) g.tick(1 / 60, 1, 0)
  const p1 = a.marks[1][0]
  assert.ok(p1 && p1.x > 3)
  assert.ok(!danger(a, 0, p1.x, p1.z))
  assert.ok(danger(a, 1, p1.x, p1.z))
  assert.ok(!a.marks[2].length)
  // Step forward out of Beat 1's short axis (1.84s); Beat 2 locks at 1.70s
  for (let i = 0; i < 50; i++) g.tick(1 / 60, 0, -1)
  const p2 = a.marks[2][0]
  assert.ok(p2 && a.marks[2].length >= 2)
  assert.ok(danger(a, 2, p2.x, p2.z))
  // Step left-forward through Beat 2's open corridor (2.66s) until cast finishes
  for (let i = 0; i < 120 && f.cast; i++) g.tick(1 / 60, -1, 0)
  assert.equal(f.life, 18640)
})

test('Velvet Brood still fires in Phase 1 on Hard mode instead of being overwritten by Stolen Steps', () => {
  const g = duel('viridia', undefined, true),
    f = g.field,
    order = []
  let last = 0
  for (let i = 0; i < 60 * 30 && order.length < 6; i++) {
    if (f.cast && f.cast.serial !== last) {
      last = f.cast.serial
      order.push(f.cast.id)
    }
    f.step(g, 1 / 60)
  }
  assert.ok(order.includes('trace'))
  assert.ok(order.includes('flockfall'))
})
test('Maw, wings and eclipse have valid safe spots at every orientation', () => {
  for (let i = 0; i < 40; i++) {
    const g = duel(),
      f = g.field
    g.x = Math.sin(i) * 5
    g.z = Math.cos(i) * 5
    f.move(g, 0, 0)
    f.resolve(g)
    f.conduct(g, 'maw')
    assert.ok(danger(f.cast, 0, 0, 0) && !danger(f.cast, 1, 0, 0))
    assert.ok(!danger(f.cast, 0, 0, -7) && danger(f.cast, 1, 0, -7))
    f.conduct(g, 'vesperal')
    for (const [j, [p]] of f.cast.marks.entries()) {
      assert.ok(!danger(f.cast, j, p.x, p.z))
      assert.ok(danger(f.cast, j, p.x + p.c * (p.w + 0.01), p.z - p.s * (p.w + 0.01)))
    }
    f.conduct(g, 'witness')
    for (const p of f.cast.marks[0]) {
      assert.ok(danger(f.cast, 0, p.s * 4.64, p.c * 4.64))
      assert.ok(!danger(f.cast, 0, p.s * 4.66, p.c * 4.66))
      assert.ok(danger(f.cast, 0, p.s * 7 + p.c * 2.2, p.c * 7 - p.s * 2.2))
    }
  }
})
test('Exactly one impact and audio transient per beat at 20, 60 and 144 Hz', () => {
  for (const [id, move] of Object.entries({ ...spells, ...hardSpells }))
    for (const rate of [20, 60, 144]) {
      const times = [],
        audio = []
      const g = duel(
        'skyweaver',
        (event, d) => {
          if (event === 'accent') times.push(d.a.t)
          if (event === 'cue' && d[0] === 'v_' + (move.hits?.[audio.length] ?? move.hit))
            audio.push(g.field.cast.t)
        },
        !!hardSpells[id],
      )
      const f = g.field
      f.conduct(g, id)
      while (f.cast) g.tick(1 / rate)
      assert.equal(times.length, move.beats.length)
      assert.deepEqual(times, audio)
      times.forEach((t, i) => assert.ok(t >= move.beats[i] && t - move.beats[i] <= 1 / rate + 1e-7))
    }
})
test('Defeat, and no damage during a guard transition', () => {
  const g = duel(),
    f = g.field
  g.damage(1e6)
  assert.equal(g.hp, g.gateHP)
  for (let i = 0; i < 120 * 60 && f.state === 'duel'; i++) g.tick(1 / 60)
  assert.equal(f.state, 'lost')
})
for (const hard of [false, true])
  for (const kit of kits)
    test('Clear the complete encounter, ' + kit + (hard ? ' Hard' : ' Normal'), () => {
      const g = duel(kit, undefined, hard),
        f = g.field,
        seen = new Set()
      for (let i = 0; i < 60 * 220 && f.state === 'duel'; i++) {
        const a = f.cast
        if (a) seen.add(a.id)
        let x = -g.x,
          z = -g.z,
          stop = 2.34
        if (a?.ultimate && a.fired < a.beats.length) {
          const p = a.marks[a.fired][0]
          if (a.id === 'dirge') {
            const sign = a.t < shadowLock || a.t >= ashTime ? 0 : 4.3
            x = p.x + sign * p.c - f.x
            z = p.z - sign * p.s - f.z
          } else if (a.id === 'vespers') {
            ;[x, z] = escapeVespers(a, f)
          } else if (a.id === 'witness') {
            x = p.s * 7 - f.x
            z = p.c * 7 - f.z
          } else {
            const u = a.fired < 2 ? Math.sign(p.x * p.c - p.z * p.s) * 2.54 : 0
            x = p.c * u + 3.9 * p.s - f.x
            z = -p.s * u + 3.9 * p.c - f.z
          }
          stop = 0.16
        } else if (!f.flightPlan && !f.hpGate) {
          const dt = a?.beats[a.fired] - a?.t
          if (!a?.ultimate && !g.cd.dash && dt > 0 && dt < 0.135) g.press('dash')
          if (!g.action)
            for (const k of ['r', 'q', 'e', 'f', 'attack']) {
              if (!g.cd[k] && g.distance < (k === 'attack' ? 2.92 : k === 'q' || k === 'r' ? 7.75 : 3.7))
                g.press(k)
              if (g.action) break
            }
        }
        const len = Math.hypot(x, z)
        g.tick(1 / 60, len > stop ? x / len : 0, len > stop ? z / len : 0)
        assert.ok(Math.hypot(f.x, f.z) <= rim + 0.00001)
      }
      assert.equal(f.state, 'won')
      assert.equal(g.total, hard ? 165000 : maxLife)
      assert.equal(seen.has('trace'), hard)
      assert.equal(seen.has('vespers'), hard)
      assert.ok(seen.has('vesperal'))
      assert.equal(seen.has('dirge'), hard)
      assert.equal(seen.has('witness'), !hard)
    })
test('Normal excludes both new spells and selection is locked in combat', () => {
  const g = duel()
  g.setHard(true)
  assert.equal(g.hard, false)
  for (const id in hardSpells) {
    g.field.conduct(g, id)
    assert.equal(g.field.cast, null)
  }
})
test('Stolen Steps keeps the bent path, not the chord, even after a rebase', () => {
  for (const fps of [20, 60, 144]) {
    const g = duel('viridia', undefined, true),
      f = g.field
    f.move(g, 3, 2)
    g.x = -8
    g.z = -6
    f.resolve(g)
    f.conduct(g, 'trace')
    const a = f.cast
    while (a.t < imprintTime) {
      const t = a.t + 1 / fps
      f.x = -5 + Math.min(1, t / 0.75) * 10
      f.z = -4 + Math.max(0, t - 0.75) * 10
      f.step(g, 1 / fps)
    }
    assert.ok(danger(a, 0, -5, -4) && danger(a, 0, 5, -4) && danger(a, 0, 5, 3.8))
    assert.ok(!danger(a, 0, 0, 0))
    const frozen = JSON.stringify(a.marks[0])
    f.x = f.z = 0
    while (f.cast) {
      if (a.marks[1].length) {
        // Step cleanly out of Beat 2's mirrored cross & endpoint bloom
        f.x = -5
        f.z = 5
      }
      f.step(g, 1 / fps)
    }
    assert.equal(frozen, JSON.stringify(a.marks[0]))
    assert.equal(a.marks[1].length, 3)
    assert.equal(f.life, 18640)
  }
})
function escapeVespers(a, f) {
  let x, z
  const theta = a.yaw + Math.PI / 6 + 0.82 * Math.max(0, Math.min(a.beats[3], a.t) - a.beats[0])
  const radius = a.fired === 4 ? 4.35 : a.fired === 5 ? 9.64 : 8.1
  x = radius * Math.sin(theta) - f.x
  z = radius * Math.cos(theta) - f.z
  return [x, z]
}

test('Vespers strikes six times, echoes the previous locks and never turns damage on Veyra', () => {
  for (const hz of [20, 60, 144]) {
    const damage = [],
      g = duel(
        'viridia',
        (e, v) => {
          if (e === 'wound') damage.push(v)
        },
        true,
      ),
      f = g.field
    f.move(g, 0, 0)
    g.z = 8
    g.x = 0
    f.resolve(g)
    f.conduct(g, 'vespers')
    const a = f.cast,
      hp = g.hp,
      guard = f.poise
    assert.deepEqual(
      a.marks.map((parts) => parts.length),
      [3, 1, 2, 3, 1, 1],
    )
    assert.ok(danger(a, 0, 1.47, 9) && !danger(a, 0, 1.49, 9))
    assert.ok(danger(a, 4, 6.41, 0) && !danger(a, 4, 6.39, 0))
    assert.ok(danger(a, 5, 7.09, 0) && !danger(a, 5, 7.11, 0))
    while (f.cast) {
      if (a.fired === 5) g.z = 4
      g.tick(1 / hz)
      assert.equal(f.shelter, false)
    }
    assert.deepEqual(
      damage,
      a.powers.map((n) => Math.round(1.3 * n)),
    )
    assert.equal(hp, g.hp)
    assert.equal(guard, f.poise)
    assert.equal(f.open, 0)
    assert.equal(a.marks[3][2], a.marks[1][0])
    assert.equal(a.marks[3][1], a.marks[2][0])
  }
})
test('All six Vespers attacks can be avoided at a run from the rim, centre and diagonal', () => {
  for (const hz of [20, 60, 144])
    for (const yaw of [0, 2.26, -0.78])
      for (const r of [1.3, 13.32]) {
        const g = duel('viridia', undefined, true),
          f = g.field
        f.move(g, 0, 0)
        g.x = r * Math.sin(yaw)
        g.z = r * Math.cos(yaw)
        f.resolve(g)
        f.conduct(g, 'vespers')
        const a = f.cast,
          locked = new Map()
        while (f.cast) {
          const [x, z] = escapeVespers(a, f),
            len = Math.hypot(x, z)
          if (len > 0.16) g.tick(1 / hz, x / len, z / len)
          else g.tick(1 / hz)
          for (let i = 1; i <= 3; i++) {
            if (a.t < a.beats[i] - pillarLock) continue
            const p = a.marks[i][0]
            if (!locked.has(i)) locked.set(i, [p.x, p.z])
            assert.deepEqual([p.x, p.z], locked.get(i))
          }
          assert.equal(f.life, 18640, 'beat ' + a.fired + ' at ' + hz)
        }
        assert.equal(locked.size, 3)
      }
})
test('Sever locks the escape line once, punishes running straight, allows a turn or a silver return', () => {
  for (const hard of [false, true])
    for (const rate of [20, 60, 144])
      for (const path of ['straight', 'turn', 'reflect']) {
        const cues = []
        const g = duel(
          'viridia',
          (e, d) => {
            if (e === 'cue') cues.push(d[0])
          },
          hard,
        )
        const f = g.field
        f.conduct(g, 'seam')
        const a = f.cast,
          p = a.marks[0][0]
        assert.deepEqual(a.beats, [1.16, 2.07])
        assert.equal(a.length, 3.06)
        assert.equal(a.marks[1].length, 0)
        assert.ok(danger(a, 0, p.x, p.z))
        while (!a.fired) {
          f.x = p.x + p.c * 2.7
          f.z = p.z - p.s * 2.7
          f.step(g, 1 / rate)
        }
        const q = a.marks[1][0]
        assert.ok(danger(a, 1, q.x, q.z))
        assert.ok(Math.abs(q.c * p.c + q.s * p.s) < 1e-6)
        assert.equal(q.w, hard ? 2.78 : 2.32)
        while (f.cast) {
          const walk = Math.min(3.2, (a.t - a.beats[0]) * 4.8)
          const across = path === 'turn' ? 0 : path === 'straight' ? walk : -walk
          const along = path === 'turn' ? walk : 0
          f.x = q.x + p.c * across + p.s * along
          f.z = q.z - p.s * across + p.c * along
          f.step(g, 1 / rate)
          if (path !== 'reflect') assert.equal(q, a.marks[1][0])
        }
        assert.equal(f.life, 18640 - (path === 'straight' ? (hard ? 2587 : 1990) : 0))
        assert.equal(f.poise, path === 'reflect' ? 6900 : 10300)
        assert.equal(!!a.reflected, path === 'reflect')
        assert.equal(cues.filter((k) => k === 'v_sever').length, 2)
        assert.equal(cues.filter((k) => k === 'v_thread').length, 2)
      }
})

test('Sever the Seam deals 1990 (2587 Hard) per cut when standing inside the seam', () => {
  for (const hard of [false, true]) {
    const g = duel('nightbloom', undefined, hard),
      f = g.field
    f.conduct(g, 'seam')
    const a = f.cast,
      p0 = a.marks[0][0]
    while (f.cast) {
      f.x = p0.x
      f.z = p0.z
      f.step(g, 1 / 60)
    }
    const perHit = Math.round(1990 * (hard ? 1.3 : 1))
    assert.equal(f.life, 18640 - 2 * perHit)
  }
})

test('A short sidestep and reversal reflect Sever with normal movement on both diagonals', () => {
  for (const hard of [false, true])
    for (const serial of [0, 1])
      for (const rate of [20, 60, 144]) {
        const g = duel('nightbloom', undefined, hard)
        const f = g.field
        f.serial = serial
        f.move(g, 2, -3)
        f.resolve(g)
        f.conduct(g, 'seam')
        const a = f.cast,
          p = a.marks[0][0]
        while (f.cast) {
          const dir = a.t < 0.59 ? 0 : a.t < 1.16 ? 1 : -1
          g.tick(1 / rate, dir * p.c, -dir * p.s)
        }
        assert.ok(a.reflected > a.beats[0] && a.reflected < a.beats[1])
        assert.equal(f.life, 18640)
        assert.equal(f.poise, 6900)
        assert.equal(f.shelter, false)
        assert.equal(a.marks[1][0].x, a.x)
        assert.equal(a.marks[1][0].z, a.z)
      }
})

test('The silver return only arms on a clean dodge and expires on the second cut', () => {
  for (const step of [0, 2.7]) {
    const g = duel('nightbloom')
    const f = g.field
    f.conduct(g, 'seam')
    const a = f.cast,
      p = a.marks[0][0]
    while (f.cast) {
      const offset = a.fired === 0 ? step : a.fired === 1 && step ? 1 : -1
      f.x = p.x + offset * p.c
      f.z = p.z - offset * p.s
      f.step(g, 1 / 60)
    }
    assert.equal(!!a.reflected, false)
    assert.equal(f.poise, 10300)
    assert.equal(f.life, step ? 16650 : 14660)
  }
})

test('Five distinct pyres ignite once each. Only the original pair leaves shelter', () => {
  for (const distance of [1.26, 4.85, 8, rim]) {
    for (let i = 0; i < 5; i++) {
      const hits = []
      const g = duel(
        'viridia',
        (e, n) => {
          if (e === 'wound') hits.push(n)
        },
        true,
      )
      const f = g.field
      f.ox = f.oz = 0
      f.serial = i % 2
      f.x = distance * Math.sin(i * 1.7)
      f.z = distance * Math.cos(i * 1.7)
      f.conduct(g, 'dirge')
      const a = f.cast,
        [first, second] = a.marks
      while (a.t < 2) f.step(g, 1 / 60)
      assert.equal(first.length, 5)
      assert.deepEqual(second, first.slice(0, 2))
      const p = first[i]
      assert.ok(Math.hypot(p.x, p.z) + p.w <= 13.73)
      for (const q of first) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > p.w + q.w)
      assert.ok(danger(a, 0, p.x, p.z))
      assert.equal(danger(a, 1, p.x, p.z), i >= 2)
      f.x = p.x
      f.z = p.z
      while (f.cast) f.step(g, 1 / 60)
      assert.deepEqual(
        hits,
        i < 2 ? [4056, 598, 598, 598] : [4056, 598, 598, 598, 7956, 806, 806, 806, 806, 806],
      )
      assert.equal(f.open, 0)
    }
  }
})

test('Long fire remains visual after each impact and allows a full run back to silver', () => {
  const hits = []
  const g = duel(
    'viridia',
    (event, n) => {
      if (event === 'wound') hits.push(n)
    },
    true,
  )
  const f = g.field
  f.ox = f.oz = f.x = 0
  f.z = 7
  f.conduct(g, 'dirge')
  const a = f.cast
  assert.deepEqual(a.beats, [3.04, 7.48])
  assert.ok(Math.abs(a.beats[1] - ashTime - 2.44) < 1e-6)
  while (f.cast) {
    f.step(g, 1 / 60)
    if (a.t > 3.1 && a.t < ashTime) assert.equal(f.shelter, false)
    if (a.t >= ashTime && a.t < 6.7) assert.equal(f.shelter, true)
    if (a.t >= 6.7) f.x = 5
  }
  assert.deepEqual(hits, [4056, 598, 598, 598, 7956, 806, 806, 806, 806, 806])
  assert.equal(f.open, 0)
})

test('Funeral for Two burns only the player, with independent hits and no reversal or dash reward', () => {
  for (const hz of [20, 60, 144]) {
    for (let hits = 0; hits < 4; hits++) {
      const hurt = []
      const g = duel(
        'nightbloom',
        (e, n) => {
          if (e === 'wound') hurt.push(n)
        },
        true,
      )
      const f = g.field
      f.ox = f.oz = 0
      f.x = 7
      f.z = 0
      f.conduct(g, 'dirge')
      const a = f.cast,
        hp = g.hp,
        guard = f.poise
      const [near, far] = a.marks[0]
      assert.equal(near.x, 7)
      f.x = 0
      f.z = 8
      while (a.t < 2) f.step(g, 1 / hz)
      assert.equal(near.z, 8)
      assert.equal(far.z, -8)
      assert.equal(a.marks[1][0], near)
      assert.equal(a.marks[1][1], far)
      const locked = JSON.stringify(a.marks)
      const dodge = f.dodge
      g.action = { id: 'dash', t: 0.05 }
      while (f.cast) {
        f.x = 0
        f.z = a.t >= ashTime ? (hits & 2 ? 1 : far.z) : hits & 1 ? near.z : 1
        f.step(g, 1 / hz)
      }
      const expected = []
      if (hits & 1) expected.push(4056, 598, 598, 598)
      if (hits & 2) expected.push(7956, 806, 806, 806, 806, 806)
      assert.deepEqual(hurt, expected)
      assert.equal(f.life, 18640 - hurt.reduce((l, r) => l + r, 0))
      assert.equal(f.dodge, dodge)
      assert.equal(g.hp, hp)
      assert.equal(f.poise, guard)
      assert.equal(f.open, 0)
      assert.ok(!a.returned && !a.reflected)
      assert.equal(JSON.stringify(a.marks), locked)
    }
  }
})

test('Last Hard gate and repeat use the same pyres. Running out and back works from the rim', () => {
  for (const hz of [20, 60, 144]) {
    const g = duel('viridia', () => {}, true),
      f = g.field
    f.phase = 2
    f.encore = true
    f.idle = f.ox = f.oz = 0
    g.hp = g.gateHP
    g.x = 0
    g.z = rim
    f.resolve(g)
    g.tick(1 / hz)
    const a = f.cast
    assert.equal(a.id, 'dirge')
    assert.ok(danger(a, 0, f.x, f.z))
    while (f.cast === a) {
      if (a.t < 2.03) {
        g.tick(1 / hz)
        continue
      }
      const p = a.marks[0][0],
        x = p.x + (a.t < ashTime + 0.07 ? 4.62 : 0) - f.x,
        z = p.z - f.z
      const r = Math.hypot(x, z)
      if (r < 0.19) g.tick(1 / hz)
      else g.tick(1 / hz, x / r, z / r)
    }
    assert.equal(f.life, 18640)
    assert.equal(f.open, 0)
    f.nextExtra = 100
    f.index = 8
    f.idle = 0
    g.tick(1 / hz)
    assert.equal(f.cast?.id ?? f.flightPlan?.id, 'dirge')
  }
})
