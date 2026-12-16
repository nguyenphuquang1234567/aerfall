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
        if (a?.ultimate && a.fired < a.beats.length) {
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

test('Sever the Seam cuts two crossed corridors with original timing, damage and SFX', () => {
  for (const hard of [false, true])
    for (const rate of [20, 60, 144]) {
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
        p0 = a.marks[0][0],
        p1 = a.marks[1][0]
      assert.equal(a.cue, 'Cross the seam, then turn')
      assert.deepEqual(a.beats, [1.16, 2.07])
      assert.equal(a.length, 3.06)
      assert.ok(danger(a, 0, p0.x, p0.z))
      assert.ok(danger(a, 1, p1.x, p1.z))
      // Dodge outside each cut in turn.
      while (f.cast) {
        const p = a.marks[Math.min(a.fired, 1)][0]
        f.x = p.x + p.c * 3.1
        f.z = p.z - p.s * 3.1
        f.step(g, 1 / rate)
      }
      assert.equal(f.life, 18640)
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
