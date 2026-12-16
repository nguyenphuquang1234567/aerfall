import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Veil, danger, spells, hardSpells, imprintTime } from '../src/veil/duel.js'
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
test('The second hex locks once, after the first warning', () => {
  const g = duel(),
    f = g.field
  f.conduct(g, 'hex')
  const a = f.cast
  assert.ok(danger(a, 0, f.x, f.z))
  assert.ok(!a.marks[1].length)
  for (let i = 0; i < 63; i++) g.tick(1 / 60, 1, 0)
  const p = a.marks[1][0]
  assert.ok(p.x > 3)
  assert.ok(!danger(a, 0, p.x, p.z))
  assert.ok(danger(a, 1, p.x, p.z))
  for (let i = 0; i < 65; i++) g.tick(1 / 60, -1, 0)
  assert.equal(f.life, 18640)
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
          if (event === 'cue' && d[0] === 'v_' + move.hit) audio.push(g.field.cast.t)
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
        if (a?.spindle && !a.fired && !a.spindle.reversed) {
          const dx = f.x - a.spindle.x,
            dz = f.z - a.spindle.z
          const correction = (Math.hypot(dx, dz) - 1.92) * 0.86
          x = dz - dx * correction
          z = -dx - dz * correction
          stop = 0
        } else if (a?.ultimate && a.fired < a.beats.length) {
          const p = a.marks[a.fired][0]
          if (a.id === 'queen') {
            x = p.x - f.x
            z = p.z - f.z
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
      assert.equal(seen.has('queen'), hard)
      assert.ok(seen.has('vesperal') && seen.has('witness'))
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
    const frozen = JSON.stringify(a.marks)
    f.x = f.z = 0
    while (f.cast) f.step(g, 1 / fps)
    assert.equal(frozen, JSON.stringify(a.marks))
    assert.equal(f.life, 18640)
  }
})
test('Crown of Lies requires a real pickup AND return before the verdict', () => {
  for (const steps of [0, 1, 2]) {
    const sounds = []
    const g = duel(
        'viridia',
        (e, d) => {
          if (e === 'cue') sounds.push(d[0])
        },
        true,
      ),
      f = g.field
    f.phase = 2
    assert.equal(g.gateHP, 84150)
    f.conduct(g, 'queen')
    assert.equal(g.gateHP, 56100)
    const a = f.cast
    const visit = (p) => {
      f.x = p.x
      f.z = p.z
      f.step(g, 0.02)
    }
    for (let i = 0; i < 30; i++) visit(a.glasses[0])
    assert.ok(!a.taken)
    if (steps) visit(a.glasses[a.trueIndex])
    if (steps === 2) visit(a.seal)
    while (f.cast) f.step(g, 0.02)
    assert.equal(f.life, steps === 2 ? 18640 : 8448)
    assert.equal(f.open, steps === 2 ? 2.75 : 0)
    assert.equal(sounds.includes('v_pearl'), steps >= 1)
    assert.equal(sounds.includes('v_unseal'), steps === 2)
  }
})

test('Sever the Seam reverses in either direction at a third of a turn and stays reversed', () => {
  for (const hard of [false, true])
    for (const rate of [20, 60, 144])
      for (const side of [-1, 1]) {
        const cues = []
        const g = duel(
            'viridia',
            (event, d) => {
              if (event === 'cue') cues.push(d[0])
            },
            hard,
          ),
          f = g.field
        f.conduct(g, 'seam')
        const a = f.cast,
          p = a.spindle,
          theta = Math.atan2(f.x - p.x, f.z - p.z)
        assert.deepEqual(a.marks, [[]])
        for (let i = 1; i <= rate * 2; i++) {
          const phi = theta + ((side * Math.PI * 2) / 3) * (1 - Math.abs(1 - i / rate))
          f.x = p.x + 2.7 * Math.sin(phi)
          f.z = p.z + 2.7 * Math.cos(phi)
          f.step(g, 1 / rate)
          assert.equal(danger(a, 0, f.x, f.z), i < rate)
        }
        assert.equal(p.progress, 1)
        while (f.cast) f.step(g, 1 / rate)
        assert.equal(f.life, 18640)
        assert.equal(f.poise, 6700)
        assert.equal(cues.filter((k) => k === 'v_unwind').length, 1)
      }
})
test('Running through the spindle, retracing an arc or dashing at verdict cannot bypass the binding', () => {
  for (const hard of [false, true])
    for (const trial of ['straight', 'retrace', 'late', 'idle']) {
      const g = duel('nightbloom', undefined, hard),
        f = g.field
      f.conduct(g, 'seam')
      const a = f.cast,
        p = a.spindle
      const dx = f.x - p.x,
        dz = f.z - p.z
      for (let frame = 1; frame <= 60; frame++) {
        if (trial === 'straight') {
          f.x = p.x + dx * (1 - frame / 30)
          f.z = p.z + dz * (1 - frame / 30)
        } else if (trial === 'retrace') {
          const angle = Math.atan2(dx, dz) + 1.63 * Math.sin((frame * Math.PI) / 60)
          f.x = p.x + 2.7 * Math.sin(angle)
          f.z = p.z + 2.7 * Math.cos(angle)
        }
        f.step(g, 1 / 60)
      }
      assert.ok(p.progress < 1e-6)
      while (a.t < 2.82) f.step(g, 1 / 60)
      if (trial === 'late') g.press('dash')
      while (f.cast) f.step(g, 1 / 60)
      assert.equal(f.life, 18640 - (hard ? 4368 : 3360))
      assert.equal(f.poise, 10300)
    }
})
test('Spindle leaves room for both turns with the player or caster at the rim', () => {
  for (const z of [0, 2, 5, 8, 11, 13.5])
    for (const r of [0, 3, 7, 9.5, 11])
      for (let i = 0; i < 48; i++) {
        const g = duel(),
          f = g.field
        f.move(g, r * Math.sin((i * Math.PI) / 24), r * Math.cos((i * Math.PI) / 24))
        g.x = -f.ox
        g.z = z - f.oz
        if (g.distance < 1.26) continue
        f.resolve(g)
        f.conduct(g, 'seam')
        const p = f.cast.spindle
        assert.ok(Math.hypot(p.x, p.z) < rim - 2)
        assert.ok(Math.hypot(p.x - f.ox, p.z - f.oz) > 1.26 + 2)
      }
})

test('A reversed spindle can break guard and clears its tether at the transition', () => {
  const g = duel('viridia'),
    f = g.field
  f.poise = 3400
  f.conduct(g, 'seam')
  const a = f.cast,
    p = a.spindle,
    h = Math.atan2(f.x - p.x, f.z - p.z)
  for (let i = 1; i <= 120; i++) {
    const theta = h + 0.021 * i
    f.x = p.x + 2.7 * Math.sin(theta)
    f.z = p.z + 2.7 * Math.cos(theta)
    f.step(g, 1 / 60)
  }
  while (!a.fired) f.step(g, 1 / 60)
  assert.equal(f.poise, 0)
  assert.equal(f.life, 18640)
  assert.ok(f.cast?.spindle.reversed)
  for (let i = 0; i < 32; i++) f.step(g, 1 / 60)
  assert.ok(f.open > 2)
  assert.equal(f.cast, null)
})
