import { bladeContact, path as bladePath } from '../src/kurome/bond.js'
import { Vector3 } from 'three'
import { execution, CONTACT, SEAM_Y, SEAM_Z, STATION, bladePoint } from '../src/kurome/cut.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Kurome, moves, danger } from '../src/kurome/duel.js'
import { lock, cross } from '../src/kurome/retainers.js'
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
test('Requiem has five locked cuts and only the steel causes damage', () => {
  for (const hard of [false, true]) {
    const g = new Kurome(() => {}, kits[0])
    g.setHard(hard)
    const f = g.field
    f.enter(g)
    f.begin(g)
    f.conduct(g, 'phantom')
    const a = f.cast
    let hp = f.life,
      count = 0
    const x = f.x,
      z = f.z
    const locked = new Map()
    until(g, () => {
      for (const p of a.marks) {
        const snapshot = [p.x, p.z, p.s, p.c, p.from, p.to, p.r]
        if (!locked.has(p)) locked.set(p, snapshot)
        assert.deepEqual(snapshot, locked.get(p))
        assert.ok(danger(p, p.x, p.z))
        for (const s of [1, -1]) {
          const offset = (u, v) => danger(p, p.x + p.c * u + p.s * v, p.z - p.s * u + p.c * v)
          assert.equal(offset(s * (p.r + 0.001), 0), false)
          assert.equal(offset(s * (p.r - 0.001), 0), true)
          assert.equal(offset(s * 0.5, -p.from + 0.15), false)
          assert.equal(offset(s * 0.5, p.to - 0.35), true)
        }
      }
      if (a.fired > count) {
        const p = a.marks[count++]
        assert.equal(a.poseTime, p.time)
        assert.equal(a.vanished, false)
        assert.ok(p.landed)
        hp -= Math.round(p.damage * (hard ? 1.3 : 1))
      }
      assert.equal(f.life, hp)
      assert.ok(Math.hypot(f.x - x, f.z - z) < 0.001, 'The attacker moved Liora')
      return !f.cast
    })
    assert.equal(count, 5)
    assert.equal(a.length, 3.5)
    assert.ok(a.beats[4] - a.beats[3] > 0.75)
    assert.ok(a.length - a.beats[4] > 0.7)
  }
})
test('Requiem can be parried with each kit, dodged or interrupted during the pause', () => {
  for (const kit of kits)
    for (let i = 0; i < 5; i++) {
      const { g, f } = round(kit)
      f.conduct(g, 'phantom')
      const a = f.cast
      until(g, () => a.t >= a.beats[i] - 0.066)
      const life = f.life
      g.press('attack')
      until(g, () => a.fired > i)
      assert.ok(a.marks[i].parried, kit + ' ' + i)
      assert.equal(life, f.life)
    }
  const { g, f, events } = round()
  f.conduct(g, 'phantom')
  f.life = 15000
  until(g, () => f.cast.t > 0.732)
  g.press('dash')
  until(g, () => f.cast.fired === 1)
  assert.equal(f.life, 15560)
  assert.equal(f.cast.marks[0].landed, undefined)
  until(g, () => f.cast.t > 2.16)
  assert.ok(f.cast.vanished)
  f.poise = 0
  g.tick(1 / 60)
  assert.equal(f.cast, null)
  for (let j = 0; j < 53; j++) g.tick(1 / 60)
  assert.equal(events.filter(([type]) => type === 'accent').length, 4)
})
test('Requiem entries, pass and braking stay inside the rail for both hands', () => {
  for (let i = 0; i < 24; i++) {
    const { g, f } = round()
    const bearing = (i * Math.PI) / 12
    f.serial = i % 2
    g.yaw = 3.11 * bearing
    g.x = f.x = 13.49 * Math.sin(bearing)
    g.z = f.z = 13.49 * Math.cos(bearing)
    f.conduct(g, 'phantom')
    const a = f.cast
    until(g, () => {
      assert.ok(Math.hypot(f.ox, f.oz) <= 13.50001)
      for (const p of a.marks) {
        assert.ok(Math.hypot(p.entryX, p.entryZ) <= 13.50001)
        assert.ok(Math.hypot(p.exitX, p.exitZ) <= 13.50001)
      }
      return !f.cast
    })
    assert.equal(a.fired, 5)
  }
})
test('Sidestepping is sufficient, even without a weapon action', () => {
  const { g, f } = round()
  f.conduct(g, 'phantom')
  const hp = f.life
  for (let i = 0; i < 240 && f.cast; i++) {
    const p = f.current,
      step = pilot(g, false)
    assert.equal(g.action, null)
    g.tick(1 / 60, ...step)
    assert.equal(f.life, hp, p?.kind)
  }
  assert.equal(f.cast, null)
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
  const core = new Vector3(0, SEAM_Y, SEAM_Z)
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
    return point.z - SEAM_Z
  }
  assert.ok(side(CONTACT - 0.058) > 1.1)
  for (const dt of [0, 0.007, 0.017, 0.033]) {
    bladePoint(point, execution(CONTACT + dt, pose), STATION)
    assert.ok(point.distanceTo(core) < 1e-6)
  }
  assert.ok(side(CONTACT + 0.21) < -1.1)
})

test('Hard locks at all three thresholds and releases the sister only after three interceptions', () => {
  const g = new Kurome(() => {}, kits[0])
  const f = g.field
  g.setHard(true)
  f.enter(g)
  f.begin(g)
  assert.equal(g.maxLife, 238500)
  assert.equal(f.select(g), 'retainers')
  f.life = 99999
  for (const [id, fraction] of [
    ['ball', 0.68],
    ['ninth', 0.51],
    ['sisters', 0.34],
  ]) {
    g.damage(1e6)
    assert.equal(g.hp, Math.round(g.maxLife * fraction))
    until(g, () => f.cast?.id === id)
    const a = f.cast
    for (let i = 0; i < 2500 && f.cast; i++) g.tick(1 / 60, ...pilot(g, false))
    assert.equal(f.cast, null)
    if (id === 'sisters') {
      assert.equal(a.freed, 3)
      assert.equal(a.marks.filter((p) => p.cut).length, 3)
      assert.ok(f.open > 2.7)
    }
  }
})
test('An untouched ritual keeps all threads, narrows the refuge and grants no opening', () => {
  const { g, f } = round(kits[0])
  f.life = 99999
  f.conduct(g, 'sisters')
  const a = f.cast
  until(g, () => !f.cast, 2500)
  assert.equal(a.freed || 0, 0)
  assert.equal(a.marks.at(-1).r, 1.89)
  assert.equal(f.open, 0)
})

test('The three graves are distinct and the four contacts use the original player lock', () => {
  for (const kit of kits) {
    const { g, f } = round(kit)
    f.conduct(g, 'retainers')
    const a = f.cast
    assert.equal(a.ultimate, false)
    assert.equal(a.graves.length, 3)
    const hp = f.life
    for (const [i, beat] of a.beats.entries()) {
      until(g, () => !!f.current)
      const p = f.current
      assert.equal(p.index, i)
      assert.ok(danger(p, p.x, p.z))
      if (i === 1) {
        assert.equal(danger(p, p.sx, p.sz), false)
        assert.equal(danger(p, p.sx - p.s, p.sz - p.c), false)
      }
      until(g, () => a.t >= beat - 0.025)
      const life = f.life
      until(g, () => a.fired > i)
      assert.equal(life - f.life, p.damage)
      if (i < 3) assert.ok(g.stop > 0 && g.stop <= 0.045)
      assert.equal(f.current, undefined)
      assert.ok(a.t - beat < 0.018)
    }
    assert.equal(hp - f.life, 8500)
    until(g, () => f.recovering)
    assert.ok(f.oz > f.z)
    assert.ok(a.length - a.t > 0.865)
  }
})
test('Three Before Me can be walked out of at the rail and on the inside', () => {
  for (const hz of [30, 60, 120])
    for (const angle of [0, 0.87, 2.3, -1.32])
      for (const r of [1.85, 3.25, 8.2, 13.43]) {
        const { g, f } = round(kits[0])
        f.move(g, 0, 0)
        f.x = g.x = r * Math.sin(angle)
        f.z = g.z = r * Math.cos(angle)
        f.conduct(g, 'retainers')
        const a = f.cast
        while (f.cast) {
          g.tick(1 / hz, ...pilot(g, false))
          assert.equal(g.action, null)
          assert.equal(g.stop, 0, 'A miss must not arrest player movement')
          assert.ok(Math.hypot(f.ox, f.oz) <= 13.501)
        }
        assert.equal(f.life, 18640, 'rim ' + [hz, angle, r])
        assert.equal(a.fired, 4)
      }
})
test('The finishing draw takes a short step back, crosses the lock on time and stops inside the rail', () => {
  for (const [origin, target] of [
    [0, 0.4],
    [12.9, 13.5],
    [-13.3, -13],
  ]) {
    const p = { index: 3, x: 0, z: target, time: moves.retainers.beats[3] }
    const a = { origin: { x: 0, z: origin }, view: 0, marks: [null, null, null, p] }
    lock(p, a)
    assert.ok(Math.abs(p.sz - Math.max(-13.5, target - 3.14)) < 1e-6)
    let z = origin
    const field = {
      move(_, x, next) {
        assert.ok(Math.abs(x) < 1e-6 && Math.abs(next) <= 13.500001)
        z = next
      },
    }
    for (let ms = -340; ms <= 110; ms += 5) {
      const before = z
      a.t = p.time + ms / 1000
      cross(field, null, a)
      assert.ok(ms <= -180 ? z <= before + 1e-6 : z >= before - 1e-6)
      if (ms === 0) assert.ok(Math.abs(z - target) < 1e-6)
    }
    assert.ok(a.landed)
    assert.ok(Math.abs(z - Math.min(13.5, target + 2.15)) < 1e-6)
  }
})
test('A fresh attack meets the pike or the blade on every kit, a held attack does not', () => {
  for (const kit of kits)
    for (const i of [0, 3])
      for (const early of [false, true]) {
        const { g, f } = round(kit)
        f.conduct(g, 'retainers')
        const a = f.cast
        until(g, () => a.t >= a.beats[i] - (early ? 0.23 : 0.076))
        const life = f.life
        g.press('attack')
        until(g, () => a.fired > i)
        assert.equal(!!a.marks[i].parried, !early)
        // A lunging basic can physically leave the lane even if too early.
        const inside = danger(a.marks[i], f.x, f.z)
        assert.equal(life - f.life, early && inside ? a.marks[i].damage : 0)
      }
})
test('Breaking the summoner before a blow cancels all pending impacts', () => {
  for (const at of [0.54, 1.72, 2.46, 3.24, 4.27, 4.53]) {
    const { g, f, events } = round(kits[1])
    f.conduct(g, 'retainers')
    until(g, () => f.cast.t >= at)
    const life = f.life,
      n = f.cast.fired
    f.poise = 0
    for (let i = 0; i < 90; i++) g.tick(1 / 60)
    assert.equal(f.cast, null)
    assert.equal(f.life, life)
    assert.equal(events.filter(([type]) => type === 'accent').length, n)
  }
})
test('Both sword orders can be completed from the outer edge without an invulnerability window', () => {
  for (const angle of [0, 0.84, 2.61, -1.5])
    for (const side of [-1, 1]) {
      const { g, f } = round(kits[0])
      f.view = angle
      g.x = f.x = side * 12.8 * Math.cos(angle)
      g.z = f.z = -side * 12.8 * Math.sin(angle)
      f.conduct(g, 'sisters')
      const a = f.cast,
        life = f.life
      for (let i = 0; i < 2500 && f.cast; i++) {
        g.tick(1 / 60, ...pilot(g, false))
        assert.notEqual(g.action?.id, 'dash')
      }
      assert.equal(a.choice, side)
      assert.equal(a.freed, 3)
      assert.equal(f.life, life)
    }
})

test('Both sisters share the aperture and timing on all equipped weapons, even at low frame rates', () => {
  for (const hz of [30, 60, 120])
    for (const [i, kit] of kits.entries()) {
      const { g, f, events } = round(kit)
      g.setHard(true)
      f.view = i * 0.71
      const health = f.life
      f.conduct(g, 'sisters')
      const a = f.cast
      let locked
      for (let j = 0; j < 38 * hz && f.cast; j++) {
        g.tick(1 / hz, ...pilot(g, false))
        const p = f.current
        if (p?.locked) {
          if (p !== locked?.p) locked = { p, angle: p.nodes[0].yaw }
          assert.equal(p.nodes[0].yaw, locked.angle)
        }
        for (const q of [a.ku, a.sis]) assert.ok(Number.isFinite(q.x + q.z + q.yaw + q.lift))
        assert.notEqual(g.action?.id, 'dash')
      }
      assert.equal(a.fired, 10)
      assert.equal(f.life, health)
      assert.equal(a.freed, 3)
      const [first, reply, cross] = a.marks
      assert.equal(first.nodes[0].white, false)
      assert.equal(reply.nodes[0].white, true)
      assert.equal(reply.nodes[0].x, first.x)
      assert.equal(reply.nodes[0].z, first.z)
      assert.deepEqual(
        cross.nodes.map((q) => q.white),
        [false, true],
      )
      const finish = a.marks.at(-1)
      const x = finish.side * Math.sin(finish.yaw) * 7,
        z = finish.side * Math.cos(finish.yaw) * 7
      assert.equal(danger(finish, x, z), false)
      assert.equal(danger(finish, -x, -z), true)
      for (const step of [-0.001, 0.001]) {
        const dx = (finish.r + step) * Math.cos(finish.yaw),
          dz = -(finish.r + step) * Math.sin(finish.yaw)
        assert.equal(danger(finish, x + dx, z + dz), step > 0)
      }
      for (const name of ['kn_heirloom', 'kn_coronet'])
        assert.equal(events.filter(([type, data]) => type === 'cue' && data[0] === name).length, 1)
    }
})

test('Baiting the blade without leaving the rose does not free the puppet', () => {
  const { g, f } = round(kits[0])
  f.conduct(g, 'sisters')
  f.life = 99999
  const a = f.cast
  for (let i = 0; i < 910 && a.fired < 4; i++) {
    const p = f.current
    if (p?.knot && p.locked) g.tick(1 / 60, 0, 0)
    else g.tick(1 / 60, ...pilot(g, false))
  }
  assert.equal(a.marks[3].aligned, true)
  assert.equal(a.freed, 0)
  assert.ok(f.life < 99999)
})

test('A flight into the ritual has complete actor poses on frame zero', () => {
  const { g, f } = round(kits[0])
  f.flightPlan = { id: 'sisters', x: 4, z: -5, t: 0.839, start: f.yaw }
  g.tick(1 / 60)
  const a = f.cast
  assert.equal(a.t, 0)
  for (const body of [a.ku, a.sis])
    for (const k of ['x', 'z', 'yaw', 'lift', 'lean', 'strike']) assert.ok(Number.isFinite(body[k]), k)
})

test('Missed threads leave the metal, floor reflection and camera punch inside the locked cut', () => {
  const knot = Object.freeze({ x: 3.1, z: -4.6 })
  const scratch = {}
  for (let i = 0; i < 96; i++) {
    const blade = Object.freeze({ x: -7.5, z: -10, yaw: (i * Math.PI) / 48, r: 1.65 })
    const mark = Object.freeze({ nodes: [blade], x: 0, z: 12, knot, aligned: false })
    const { x, z } = bladeContact(mark, scratch)
    const edge = bladePath(blade, {})
    const area = (x - edge.x) * (edge.Z - edge.z) - (z - edge.z) * (edge.X - edge.x)
    assert.ok(Math.abs(area) < 1e-6)
    assert.ok(Math.hypot(x, z) < 14)
  }
  assert.equal(bladeContact({ aligned: true, knot }, scratch), knot)
  const fold = Object.freeze({ x: 0, z: 0, petals: true })
  assert.equal(bladeContact(fold, scratch), fold)
})
