import {
  iceBeat,
  windBeat,
  meteorBeat,
  sealBeat,
  pillarEnd,
  pillarShot,
  windLive,
  advanceWind,
  aimWind,
  windEnd,
  windSegments,
  windTime,
  windPoint,
} from '../src/veil/tempest.js'
import { dodge } from './veyra/dodge.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  Veil,
  danger,
  spells,
  hardSpells,
  volleyRelease,
  volleyReturn,
  handoff,
  locks,
} from '../src/veil/duel.js'
import { fault } from '../src/veil/fault.js'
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

test('Velvet Brood still fires in Phase 1 on Hard mode instead of being overwritten by Witchfire Volley', () => {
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
test('Maw, tempest and eclipse have valid safe spots at every orientation', () => {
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
    const storm = f.cast
    assert.equal(storm.marks.flat().length, 0)
    while (storm.fired < meteorBeat) f.step(g, 1 / 60)
    assert.equal(storm.marks[windBeat].length, 1)
    assert.equal(storm.marks[meteorBeat][0].x, f.x)
    assert.equal(storm.marks[meteorBeat][0].z, f.z)
    for (const [j, list] of storm.marks.entries()) {
      assert.ok(list.length > 0 && list.length <= 9)
      for (const p of list) {
        assert.equal(danger(storm, j, p.x, p.z), !storm.invert[j])
        // At least one direction out of each disc must remain open.
        const beyond = [-1, 1].some(
          (sign) =>
            danger(storm, j, p.x + sign * p.c * (p.w + 0.01), p.z - sign * p.s * (p.w + 0.01)) ===
            !!storm.invert[j],
        )
        assert.ok(beyond)
      }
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
          if (a.id === 'witness') {
            x = p.s * 7 - f.x
            z = p.c * 7 - f.z
          } else {
            ;[x, z] = dodge(f)
          }
          stop = 0.16
        } else if (a?.id === 'trace' && a.fired < 4) {
          // The last trio re-aims. Read the new gap once the first rank clears.
          const p = a.fired ? a.marks[3][0] : a.marks[0][0]
          x = p ? p.x + 2.36 * p.c - f.x : 0
          z = p ? p.z - 2.36 * p.s - f.z : 0
          stop = 0.17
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
      assert.equal(seen.has('orrery'), hard)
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
test('Witchfire locks four trios in court space and judges the circle shown for each blast', () => {
  for (const fps of [20, 60, 144]) {
    const g = duel('viridia', undefined, true),
      f = g.field
    f.move(g, 3, 2)
    g.x = -8
    g.z = -6
    f.resolve(g)
    f.conduct(g, 'trace')
    const a = f.cast
    assert.equal(a.name, 'Witchfire Volley')
    assert.ok(!f.cueing)
    assert.equal(a.marks.flat().length, 0)
    for (const [i, at] of volleyRelease.entries()) {
      assert.equal(a.marks[i].length, 0)
      while (a.t < at) f.step(g, 1 / fps)
      assert.equal(a.marks[i].length, 3)
      for (const p of a.marks[i]) {
        assert.ok(Math.hypot(p.x, p.z) <= rim)
        assert.ok(danger(a, i, p.x, p.z))
        assert.ok(danger(a, i, p.x + p.w - 0.001, p.z))
        assert.ok(!danger(a, i, p.x + p.w + 0.001, p.z))
      }
    }
    const frozen = structuredClone(a.marks)
    f.move(g, 0, 0)
    f.resolve(g)
    while (f.cast) g.tick(1 / fps)
    assert.deepEqual(a.marks, frozen)
    assert.equal(a.fired, 4)
    assert.equal(f.life, 18640 - Math.round(1920 * 1.3) - Math.round(2080 * 1.3))
    f.conduct(g, 'trace')
    assert.equal(f.cueing, false)
    f.poise = 0
    g.tick(1 / fps)
    assert.ok(f.open && !f.cast && !f.airborne)
  }
})

test('Witchfire leaves a walkable gap on either side on every kit, including near the rim', () => {
  for (const kit of kits)
    for (const hz of [20, 60, 144])
      for (const [r, yaw] of [
        [1.3, 0],
        [9, -0.48],
        [13.3, 2.27],
      ])
        for (const side of [-1, 1]) {
          const g = duel(kit, undefined, true),
            f = g.field
          f.move(g, 0, 0)
          g.x = r * Math.sin(yaw)
          g.z = r * Math.cos(yaw)
          f.resolve(g)
          f.conduct(g, 'trace')
          const a = f.cast
          // Wait 150 ms after the camera returns, then run 2.35 m sideways.
          while (f.cast) {
            const across = (f.x - a.snap.x) * Math.cos(yaw) - (f.z - a.snap.z) * Math.sin(yaw)
            const run = a.t >= volleyReturn + 0.15 && Math.abs(across) < 2.14 ? side : 0
            g.tick(1 / hz, run * Math.cos(yaw), -run * Math.sin(yaw))
            assert.equal(f.life, 18640, [kit, hz, r, side, a.t].join(' '))
          }
          assert.equal(a.fired, 4)
          assert.ok(!f.cueing && !f.airborne)
        }
})

test('Witchfire practice only changes the Hard opener', () => {
  for (const hard of [true, false]) {
    const g = new Veil(() => {}, 'viridia'),
      f = g.field
    g.setHard(hard)
    f.startWithVolley = true
    f.begin(g)
    for (let i = 0; i < 120 && !f.cast; i++) g.tick(1 / 60)
    assert.equal(f.cast.id, hard ? 'trace' : 'hex')
  }
})

test('Orrery · choose either orbit, rewind both positions and escape the union', () => {
  for (const side of [-1, 1]) {
    const g = duel('viridia', undefined, true),
      f = g.field
    f.move(g, 0, 0)
    f.conduct(g, 'orrery')
    const a = f.cast,
      p = a.marks[0][0]
    assert.deepEqual(
      a.marks.map((x) => x.length),
      [1, 0, 0, 0, 0, 0],
    )
    assert.ok(!danger(a, 0, 0, 7))
    assert.ok(danger(a, 0, 0, 7 + p.w - p.d + 0.01))
    assert.ok(!danger(a, 0, 0, 7 + p.w - p.d - 0.01))
    assert.ok(danger(a, 0, Math.sqrt(p.w ** 2 - p.d ** 2) + 0.01, 7))
    f.x = side
    f.z = 7
    f.step(g, a.beats[0])
    assert.equal(a.side, side)
    for (const [i, j] of [
      [0, 4],
      [1, 3],
    ]) {
      const first = a.marks[i][0],
        echo = a.marks[j][0]
      assert.equal(first.x, echo.x)
      assert.equal(first.z, echo.z)
      assert.ok(first.d < echo.d)
    }
    assert.ok(side * a.marks[2][0].x > 0)
    for (const p of a.marks[5]) assert.ok(danger(a, 5, p.x, p.z))
    assert.ok(danger(a, 5, 0, 7) && !danger(a, 5, 4, 7))
  }
})

test('Orrery · the court follows rotated strikes, dims the flash and clears on interruption', () => {
  const g = duel('nightbloom', undefined, true)
  const f = g.field
  g.x = -3
  g.z = 4
  f.resolve(g)
  f.conduct(g, 'orrery')
  const a = f.cast
  const { update, uniforms } = fault()
  const { span, faultAxis, faultLight, refugeRadius } = uniforms
  for (const [i, beat] of a.beats.entries()) {
    f.step(g, beat + 0.01 - a.t)
    const [p, q = p] = a.marks[i]
    update(a, false)
    assert.deepEqual(faultAxis.value.toArray(), [(p.x + q.x) / 2, (p.z + q.z) / 2, p.s, p.c])
    assert.equal(span.value.z, i === 5 ? 0 : p.d)
    assert.equal(refugeRadius.value, i === 5 ? 0 : p.w)
    const normal = faultLight.value.toArray()
    update(a, true)
    assert.ok(faultLight.value.y < normal[1])
    assert.equal(faultLight.value.x, normal[0])
    update(null, false)
    for (const u of [span, faultAxis, faultLight]) assert.equal(u.value.lengthSq(), 0)
    assert.equal(refugeRadius.value, 0)
    update(a, false)
    assert.deepEqual(faultLight.value.toArray(), normal)
  }
})

test('Orrery · standing in the wrong place on each beat hurts only Liora', () => {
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
    f.conduct(g, 'orrery')
    const a = f.cast,
      hp = g.hp,
      poise = f.poise
    while (f.cast) {
      g.z = a.fired === 5 ? 7 : 1.3
      g.x = 0
      g.tick(1 / hz)
    }
    assert.deepEqual(
      damage,
      a.powers.map((n) => Math.round(1.3 * n)),
    )
    assert.equal(g.hp, hp)
    assert.equal(f.poise, poise)
    assert.equal(f.open, 0)
  }
})

test('Orrery · pause attacks for the portrait then beat both directions at a run on every kit', () => {
  for (const kit of kits)
    for (const hz of [20, 60, 144])
      for (const [r, yaw] of [
        [1.3, 0],
        [13.32, 2.26],
        [7, -0.78],
      ])
        for (const side of [-1, 1]) {
          const g = duel(kit, undefined, true),
            f = g.field
          f.move(g, 0, 0)
          g.x = r * Math.sin(yaw)
          g.z = r * Math.cos(yaw)
          f.resolve(g)
          f.conduct(g, 'orrery')
          const a = f.cast
          g.press('attack')
          assert.ok(!g.action)
          // Stop one step before handoff. Simulate a 150 ms reaction after each tell.
          g.tick(handoff - 1 / hz, 1, 0)
          assert.ok(f.cueing && Math.abs(Math.hypot(g.x, g.z) - r) < 1e-4)
          while (f.cast) {
            let [x, z] = dodge(f)
            if (!a.fired) {
              x += side * Math.cos(yaw) * 0.79
              z -= side * Math.sin(yaw) * 0.79
            }
            const d = Math.hypot(x, z)
            if (d > 0.16 && a.t > (a.fired ? a.beats[a.fired - 1] : handoff) + 0.15)
              g.tick(1 / hz, x / d, z / d)
            else g.tick(1 / hz)
            assert.equal(f.life, 18640, [kit, hz, r, yaw, side, a.t, a.fired, g.x, g.z].join(' '))
          }
          assert.equal(a.side, side)
          assert.equal(a.fired, 6)
          assert.ok(!f.airborne && !f.shelter && !f.cueing)
        }
})

test('Midnight Orrery practice uses the standard 51% gate and leaves Dark Flame next', () => {
  const g = new Veil(() => {}, 'viridia'),
    f = g.field
  g.setHard(true)
  f.startWithOrrery = true
  f.begin(g)
  assert.equal(g.hp, 84150)
  while (!f.cast) g.tick(1 / 60)
  assert.equal(f.cast.id, 'orrery')
  assert.equal(g.gateHP, 56100)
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

test('Dark Flame holds the player during the portrait, then locks each volley only once', () => {
  const g = duel('viridia', undefined, true),
    f = g.field
  f.move(g, 0, 0)
  f.conduct(g, 'dirge')
  const a = f.cast
  const entry = [g.x, g.z]
  assert.ok(f.cueing)
  while (f.cueing) g.tick(1 / 60, 1, 0)
  assert.deepEqual([g.x, g.z], entry)
  const frozen = []
  while (f.cast === a) {
    for (let j = 0; j < a.marks.length; j++) {
      assert.equal(a.marks[j].length > 0, a.t >= locks[j])
      if (a.marks[j].length) {
        frozen[j] ??= JSON.stringify(a.marks[j])
        assert.equal(JSON.stringify(a.marks[j]), frozen[j])
      }
    }
    g.tick(1 / 60, 1, 0)
  }
  assert.equal(a.fired, 8)
  assert.equal(frozen.length, 8)
  assert.equal(f.cueing, false)
  assert.equal(f.airborne, false)
})

test('Dark Flame catches a held strafe and makes the last two craters switch sides', () => {
  for (const side of [-1, 1]) {
    const g = duel('viridia', undefined, true),
      f = g.field
    f.move(g, 0, 0)
    g.x = 0
    g.z = 7
    f.resolve(g)
    f.conduct(g, 'dirge')
    const a = f.cast
    while (a.fired < 6 && f.cast === a)
      g.tick(1 / 60, (side * g.z) / (g.distance || 1), (-side * g.x) / (g.distance || 1))
    assert.ok(f.life < 18640)
    while (f.cast === a) {
      const [x, z] = dodge(f),
        len = Math.hypot(x, z)
      g.tick(1 / 60, len > 0.17 ? x / len : 0, len > 0.17 ? z / len : 0)
    }
    assert.equal(a.fired, 8)
    const p = a.marks[6][0],
      q = a.marks[7][0]
    assert.ok(p.d > 0)
    for (const pos of [a.marks[4][0], a.marks[5][0], p]) {
      assert.equal(danger(a, 6, pos.x, pos.z), false)
      assert.equal(danger(a, 7, pos.x, pos.z), true)
    }
    for (const sign of [-1, 1]) {
      for (const [i, m] of [
        [6, p],
        [7, q],
      ]) {
        for (const off of [-0.01, 0.01]) {
          const d = sign * (m.w + off)
          assert.equal(danger(a, i, p.x + d * p.c, p.z - d * p.s), i === 6 ? off > 0 : off < 0)
        }
      }
    }
  }
})

test('Dark Flame counts overlaps once and gives no dash, healing or reversal reward', () => {
  const hits = []
  const g = duel(
      'viridia',
      (type, p) => {
        if (type === 'wound') hits.push(p)
      },
      true,
    ),
    f = g.field
  f.move(g, 0, 0)
  f.conduct(g, 'dirge')
  const a = f.cast,
    hp = g.hp,
    guard = f.poise,
    dodgeAt = f.dodge
  g.action = { id: 'dash', t: 0.1 }
  while (f.cast === a) {
    const i = a.fired,
      p = a.marks[i]?.[0]
    if (p) {
      f.x = p.x + (i === 6 ? 5 * p.c : 0)
      f.z = p.z - (i === 6 ? 5 * p.s : 0)
    }
    if (i === 6) f.life = 18640
    f.step(g, 1 / 60)
  }
  assert.deepEqual(
    hits,
    a.powers.map((n) => Math.round(n * 1.3)),
  )
  assert.equal(f.dodge, dodgeAt)
  assert.equal(g.hp, hp)
  assert.equal(f.poise, guard)
  assert.equal(f.open, 0)
  assert.equal(f.cast, null)
})

test('All kits can clear the third Hard gate on foot from either side, centre or rim', () => {
  for (const hz of [20, 60, 144])
    for (const kit of kits)
      for (const distance of [1.26, 7, rim])
        for (const sign of [-1, 1]) {
          const g = duel(kit, undefined, true),
            f = g.field
          f.phase = 2
          f.encore = true
          f.idle = f.ox = f.oz = 0
          f.serial = sign > 0 ? 0 : 1
          g.hp = g.gateHP
          g.x = distance * Math.sin(sign * 1.41)
          g.z = distance * Math.cos(sign * 1.41)
          f.resolve(g)
          g.tick(1 / hz)
          const a = f.cast
          assert.equal(a.id, 'dirge')
          let sheltered = false
          while (f.cast === a) {
            const [x, z] = dodge(f),
              r = Math.hypot(x, z)
            if (r < 0.17) g.tick(1 / hz)
            else g.tick(1 / hz, x / r, z / r)
            assert.equal(f.life, 18640, JSON.stringify({ kit, hz, sign, distance, beat: a.fired }))
            if (f.shelter) sheltered = true
          }
          assert.ok(sheltered)
          assert.equal(f.open, 0)
          f.nextExtra = 100
          f.index = 8
          f.idle = 0
          g.tick(1 / hz)
          assert.equal(f.cast?.id ?? f.flightPlan?.id, 'dirge')
        }
})

test('The Dark Flame practice link enters the Hard gate only', () => {
  for (const hard of [false, true]) {
    const g = new Veil(() => {}, 'nightbloom')
    g.setHard(hard)
    const f = g.field
    f.startWithFlame = true
    f.begin(g)
    assert.equal(f.phase, hard ? 2 : 1)
    assert.equal(g.hp, hard ? g.gateHP : g.maxLife)
    for (let i = 0; i < 150 && !f.cast; i++) g.tick(1 / 60)
    assert.equal(f.cast?.id, hard ? 'dirge' : 'hex')
  }
})

test('Vesper Tempest uses the real first HP gate. Both sword gaps and a vortex sidestep work from centre to rim with every kit', () => {
  for (const hard of [false, true])
    for (const kit of kits)
      for (const fps of [20, 60, 144])
        for (const side of [-1, 1]) {
          const g = new Veil(() => {}, kit),
            f = g.field
          g.setHard(hard)
          f.startWithTempest = true
          f.begin(g)
          assert.equal(g.hp, Math.round(0.68 * g.maxLife))
          while (!f.cast) g.tick(1 / fps)
          const a = f.cast
          assert.equal(a.id, 'vesperal')
          const start = fps === 20 ? 1.3 : fps === 60 ? 6 : rim - 0.02
          g.x = Math.sin(0.763) * start
          g.z = Math.cos(0.763) * start
          f.resolve(g)
          f.conduct(g, 'vesperal')
          const b = f.cast
          f.escapeSide = side
          let n = 0
          while (f.cast) {
            const i = b.fired
            const [x, z] = dodge(f)
            const length = Math.hypot(x, z)
            const moving = length > 0.19 && b.t > b.tells[i] + 0.16
            const wasHeld = f.cueing
            g.tick(1 / fps, moving ? x / length : 0, moving ? z / length : 0)
            if (i !== b.fired) {
              assert.equal(wasHeld, false)
              assert.equal(f.life, 18640, [kit, hard, fps, side, i, f.x, f.z].join(' '))
              n++
            }
          }
          assert.equal(n, 8)
          assert.equal(f.phase, 2)
          assert.equal(f.airborne, false)
          assert.equal(f.cueing, false)
        }
})

test('Vesper Tempest holds its column for two seconds after one hit, with movement available', () => {
  for (const fps of [20, 60, 144])
    for (const hard of [false, true])
      for (const move of [false, true]) {
        const wounds = []
        const g = duel(
          'viridia',
          (event, data) => {
            if (event === 'wound' && g.field.cast.fired === sealBeat + 1) wounds.push(data)
          },
          hard,
        )
        const f = g.field
        f.move(g, 0, 0)
        f.resolve(g)
        f.conduct(g, 'vesperal')
        const a = f.cast
        while (a.t < 15.8) g.tick(1 / fps)
        // Deliberately miss the refuge. The light remains after the damage.
        const p = a.marks[sealBeat][0]
        g.x = p.x - f.ox + 4.7
        f.resolve(g)
        const x = g.x,
          impact = a.beats[sealBeat]
        assert.equal(impact, 16.06)
        assert.equal(pillarEnd - impact, 2)
        let frames = 0
        while (a.t < pillarEnd) {
          g.tick(1 / fps, move && a.t >= 16 ? 1 : 0, 0)
          assert.equal(f.cast, a)
          assert.equal(f.cueing, false)
          if (a.t >= impact && a.t < pillarEnd) {
            frames++
            assert.equal(f.airborne, true)
            assert.equal(f.curtainCall, !move && a.t >= pillarShot)
          }
        }
        assert.equal(frames, 2 * fps)
        assert.deepEqual(wounds, [hard ? 3965 : 3050])
        if (move) assert.ok(g.x > x + 0.5)
        while (f.cast) g.tick(1 / fps)
        assert.equal(f.airborne, false)
        assert.equal(f.curtainCall, false)
        assert.equal(wounds.length, 1)
      }
})

test('Every sword rank and lightning fork hits its own red marks only on impact', () => {
  for (const hard of [false, true])
    for (const fps of [20, 60, 144]) {
      const wounds = []
      const g = duel(
        'viridia',
        (e, n) => {
          if (e === 'wound') wounds.push([g.field.cast.t, n])
        },
        hard,
      )
      const f = g.field
      f.move(g, 0, 0)
      f.resolve(g)
      f.conduct(g, 'vesperal')
      const a = f.cast
      for (let i = 0; i < windBeat; i++) {
        while (a.t < a.tells[i]) g.tick(1 / fps)
        assert.equal(f.cueing, false)
        assert.ok(a.beats[i] - a.tells[i] >= 0.75)
        if (i <= iceBeat) assert.ok(a.beats[i] - a.t >= 0.71)
        assert.equal(wounds.length, i)
        const p = a.marks[i][0]
        assert.equal(a.marks[i].length, i < iceBeat ? 5 : 3)
        assert.ok(danger(a, i, p.x, p.z))
        if (i >= iceBeat) {
          for (let j = iceBeat; j < windBeat; j++) assert.equal(danger(a, j, p.x, p.z), i === j)
        }
        g.x = p.x - f.ox
        g.z = p.z - f.oz
        f.resolve(g)
        while (a.fired === i) g.tick(1 / fps)
        assert.equal(wounds.length, i + 1)
        assert.ok(wounds[i][0] >= a.beats[i] && wounds[i][0] - a.beats[i] <= 1 / fps + 1e-6)
        assert.equal(wounds[i][1], Math.round(a.powers[i] * (hard ? 1.3 : 1)))
      }
    }
})

test('Both lightning volleys lock five distinct damaging sites, including at the wall', () => {
  for (const hard of [false, true])
    for (const distance of [0, 6, 6.8, 6.81, 10.1, rim])
      for (let site = 0; site < 5; site++) {
        const wounds = []
        const g = duel(
          'viridia',
          (event, amount) => {
            if (event === 'wound') wounds.push(amount)
          },
          hard,
        )
        const f = g.field
        f.move(g, 0, 0)
        f.conduct(g, 'vesperal')
        const a = f.cast
        for (let i = 0; i < iceBeat; i++) {
          const yaw = site * 1.27 + i * 0.76
          g.x = distance * Math.sin(yaw)
          g.z = distance * Math.cos(yaw)
          f.resolve(g)
          while (a.t < a.tells[i]) g.tick(1 / 60)
          const marks = a.marks[i]
          assert.equal(marks.length, 5)
          assert.ok(Math.hypot(marks[0].x - f.x, marks[0].z - f.z) < 1e-6)
          const p = marks[site]
          assert.ok(Math.hypot(p.x, p.z) <= rim + 1e-6)
          for (const q of marks)
            if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > p.w + q.w + 0.5)
          const locked = structuredClone(marks)
          g.x = p.x
          g.z = p.z
          f.resolve(g)
          while (a.fired === i) g.tick(1 / 60)
          assert.deepEqual(marks, locked)
          assert.equal(wounds.length, i + 1)
          assert.equal(wounds[i], Math.round(a.powers[i] * (hard ? 1.3 : 1)))
        }
      }
})

test('Tempest bends across the lock and back, with the warning pinned to the swept path', () => {
  for (const yaw of [0, 0.72, -1.86, Math.PI]) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const x = 1 - 2.54 * c + 6 * s,
      z = -1 + 2.54 * s + 6 * c
    const a = { yaw }
    aimWind(a, 1, -1, x, z)
    const { route, dx, dz } = a.track
    let length = 0,
      min = Infinity,
      max = -Infinity
    for (let i = 0; i <= windSegments; i++) {
      const k = 4 * i
      const p = windPoint({}, a.track, (windEnd * i) / windSegments)
      assert.ok(Math.hypot(route[k] - p.x, route[k + 1] - p.z) < 0.00001)
      assert.ok(Math.abs(Math.hypot(route[k + 2], route[k + 3]) - 1) < 0.00001)
      if (i) length += Math.hypot(p.x - route[k - 4], p.z - route[k - 3])
      const cross = ((p.x - x) * dz - (p.z - z) * dx) / Math.hypot(dx, dz)
      min = Math.min(min, cross)
      max = Math.max(max, cross)
    }
    assert.ok(length > 19 && min < -4 && max > 4)
    const lock = windPoint({}, a.track, 1)
    assert.ok(Math.hypot(lock.x - x, lock.z - z) < 1e-6)
  }
})

test('Vortex damage is local, once per pass, and follows contact time, including a dash through the foot', () => {
  for (const hard of [false, true])
    for (const fps of [20, 60, 144])
      for (const route of ['hold', 'away', 'dash', 'cross']) {
        const hits = []
        const g = duel(
          'viridia',
          (e, n) => {
            if (e === 'wound' && g.field.cast.fired === windBeat) hits.push([g.field.cast.t, n])
          },
          hard,
        )
        const f = g.field
        f.move(g, 0, 0)
        f.resolve(g)
        f.conduct(g, 'vesperal')
        const a = f.cast
        while (!a.track) g.tick(1 / fps)
        const foot = a.marks[windBeat][0]
        const { x, z, dx, dz } = a.track
        assert.ok(Math.hypot(x + dx - f.x, z + dz - f.z) < 0.001)
        assert.equal(a.invert[windBeat], undefined)
        assert.ok(a.invert[sealBeat])
        let dash = false
        while (a.t < a.beats[windBeat]) {
          if (route === 'dash' && !dash && a.t >= 8.81) {
            g.press('dash')
            dash = true
          }
          if (route === 'cross' && a.t > 8.64 && a.t < 8.98) {
            const point = windPoint({}, a.track, windTime(a.t))
            g.x = point.x - f.ox
            g.z = point.z - f.oz
            f.resolve(g)
          }
          g.tick(1 / fps, dash ? -1 : 0, route === 'away' ? 1 : 0)
          const point = windPoint({}, a.track, windTime(Math.min(a.t, a.beats[windBeat])))
          assert.ok(Math.hypot(point.x - foot.x, point.z - foot.z) < 0.0001)
          if (a.t < windLive) assert.equal(hits.length, 0)
        }
        const contact = route === 'hold' || route === 'cross'
        assert.equal(hits.length, +contact, route + ' ' + fps)
        if (contact) {
          assert.ok(hits[0][0] >= windLive && hits[0][0] < 9.13)
          assert.equal(hits[0][1], hard ? 2977 : 2290)
        }
        if (route === 'dash') assert.ok(f.dodge > 0)
        assert.equal(a.marks[meteorBeat][0].x, f.x)
        assert.equal(a.marks[meteorBeat][0].z, f.z)
      }
})
test('A fast crossing between samples cannot tunnel through a live vortex', () => {
  const a = {
    t: 8.77,
    track: { x: 0, z: 0, dx: 0, dz: 0, bx: 0, bz: 0 },
    windPlayerX: -2,
    windPlayerZ: 0,
  }
  const foot = { w: 1.64 }
  assert.ok(advanceWind(a, foot, 2, 0, 8.72))
  a.t += 0.05
  assert.ok(!advanceWind(a, foot, -2, 0, 8.77))
})
