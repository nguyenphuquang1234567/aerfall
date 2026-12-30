import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat } from '../src/combat.js'
import { Expedition } from '../src/expedition/field.js'
import { BossRift } from '../src/rift/duel.js'
import { Athanasia } from '../src/athy/duel.js'
import { ground, aerial, breaks, orbit, impact, exchange, wheel } from '../src/lunarch/moves.js'
import { moonPose, boardRoll } from '../src/lunarch/pose.js'
import { moonRig, fingerWeight } from '../src/lunarch/rig.js'
import { grip } from '../src/lunarch/blade.js'
import { flightHeight } from '../src/lunarch/state.js'
import { lunarFX } from '../src/lunarch/fx.js'
import { history } from '../src/lunarch/sumi.js'
import { bladeTrail } from '../src/lunarch/trail.js'
import { waltz } from '../src/lunarch/waltz.js'
import { Group, Vector3 } from 'three'

function setup(Mode = Combat) {
  const events = []
  const g = new Mode(
    (event, data) => events.push([event, data, g.time]),
    'lunarch',
    Mode === Expedition ? 118 : undefined,
  )
  if (Mode === Expedition) {
    g.field.enemies = []
    g.field.solids = []
    g.field.cells = null
  }
  if (Mode === BossRift || Mode === Athanasia) {
    g.field.begin(g)
    g.field.idle = 30
  }
  const signals = (event) => events.filter((x) => x[0] === event).map((x) => x[1])
  return { g, signals, f: g.field }
}
// Stop on simulation time. Contact holds are intentionally excluded from the clock.
function until(g, end, hz = 120, x = 0, z = 0, auto = false) {
  let limit = hz * 30
  while (g.time + 1e-8 < end && --limit) g.tick(1 / hz, x, z, auto)
  assert.ok(limit > 0)
}
for (const hz of [30, 60, 120]) {
  test('Hold launches into a distinct aerial string at ' + hz + ' Hz', () => {
    const { g, signals } = setup()
    // Stop on the ninth hit so a faster step rate cannot start another air loop.
    while (g.hits < 9 && g.time < 4.6) g.tick(1 / hz, 0, 0, true)
    assert.deepEqual(
      signals('start')
        .slice(0, 9)
        .map((a) => a.id),
      ground.concat(aerial),
    )
    assert.deepEqual(
      signals('hit')
        .slice(0, 9)
        .map((h) => h.a.id),
      ground.concat(aerial),
    )
    assert.ok(
      signals('start')
        .slice(5, 9)
        .every((a) => a.air),
    )
    assert.equal(g.moon.swapped, 0)
    assert.ok(g.moon.momentum > 42 && g.moon.momentum <= 100)
    until(g, 5.4, hz)
    assert.equal(g.loft, 0)
  })
  test('Five distinct E contacts without discontinuous motion at ' + hz + ' Hz', () => {
    const { g, signals } = setup()
    g.press('e')
    let maxStep = 0
    while (g.time < 1.93) {
      g.steer = g.time > 0.55 ? -1 : 1
      const { x, z } = g
      g.tick(1 / hz, 0, 0)
      maxStep = Math.max(maxStep, Math.hypot(x - g.x, z - g.z))
    }
    assert.ok(maxStep < 32 / hz)
    assert.deepEqual(
      signals('hit').map((h) => h.i),
      [0, 1, 2, 3, 4],
    )
    assert.ok(g.cd.e > 3.99 && g.cd.e <= 4.08)
  })
  test('An unattended Rush cannot hit, spend empty wings or reset cooldown at ' + hz + ' Hz', () => {
    const { g, signals } = setup()
    g.press('r')
    assert.equal(g.moon.energy, 0)
    assert.equal(g.action.id, 'wake')
    until(g, 0.46, hz)
    g.press('r')
    assert.equal(g.action, null)
    assert.ok(g.moon.rush)
    until(g, 9.1, hz)
    assert.equal(g.moon.rush, null)
    assert.equal(signals('hit').length, 0)
    assert.equal(signals('rupture').length, 0)
    until(g, 22.2, hz)
    g.press('r')
    assert.equal(g.action, null)
    while (g.moon.energy < 100 && g.time < 30) g.tick(1 / hz, 0, 0, true)
    assert.equal(g.moon.energy, 100)
  })
  test('Six real markers per loop, one manually committed Moonfall at ' + hz + ' Hz', () => {
    const { g, signals } = setup()
    g.press('r')
    while (g.moon.rush.cuts < 12 && g.time < 4.6) g.tick(1 / hz, 0, 0, true)
    assert.deepEqual(
      signals('hit').map((d) => d.a.id),
      [...Array(2)].flatMap(() => ['fang', 'rake', 'reel', 'reel', 'sunder', 'sunder']),
    )
    assert.equal(g.moon.energy, 0)
    g.press('r')
    until(g, g.time + 0.09, hz)
    const a = g.action
    assert.equal(a.id, 'moonfall')
    assert.equal(a.cuts, 12)
    assert.equal(g.moon.rush, null)
    until(g, a.at + impact - 0.08, hz)
    assert.equal(signals('rupture').length, 0)
    until(g, a.at + 1.35, hz)
    assert.equal(signals('rupture').length, 1)
    assert.equal(signals('cue').filter((c) => c[0] === 'ln_thunder').length, 1)
    assert.ok(Math.abs(a.struckAt - a.at - impact) < 1.01 / hz)
    const big = signals('hit').filter((d) => d.big)
    assert.equal(big.length, 1)
    assert.ok(big[0].power > 10000)
    assert.ok(g.cd.r > 15)
    g.press('attack')
    assert.equal(g.action.id, 'a')
  })
  test(
    'Pass requires contact, crosses the target and branches to a reverse pair at ' + hz + ' Hz',
    () => {
      const { g, signals } = setup()
      g.press('r')
      until(g, 0.41, hz, 0, 0, true)
      const z = g.z
      g.press('dash')
      until(g, g.time + 0.12, hz)
      assert.equal(g.action.id, 'bloodstep')
      assert.ok(g.evading)
      until(g, g.time + 0.22, hz)
      assert.ok(!g.evading && g.z * z < 0)
      assert.equal(g.moon.rush.cuts, 4)
      g.press('attack')
      assert.equal(g.action.id, 'riposte')
      until(g, g.time + 0.39, hz)
      assert.equal(g.moon.rush.cuts, 6)
      assert.deepEqual(
        signals('hit').map((h) => h.a.id),
        ['fang', 'bloodstep', 'riposte', 'riposte'],
      )
    },
  )
}
test('A far miss never earns a feather. A lateral pass misses and still spends its dodge.', () => {
  const { g } = setup()
  g.z = 10.5
  g.press('r')
  until(g, 0.41)
  g.press('attack')
  until(g, 0.63)
  assert.equal(g.moon.rush.cuts, 0)
  until(g, 0.94)
  g.press('attack')
  until(g, 1.22)
  assert.equal(g.moon.rush.cuts, 1)
  g.moveDir = Math.PI / 2
  g.press('dash')
  until(g, 1.57)
  assert.equal(g.moon.rush.cuts, 1)
  assert.ok(g.cd.dash > 0)
  g.press('attack')
  assert.notEqual(g.action.id, 'riposte')
})
test('A pursuit catch deflects once and immediately forges three extra blades', () => {
  const { g } = setup()
  g.press('r')
  until(g, 0.25)
  g.press('q')
  until(g, 0.72)
  g.press('q')
  until(g, 1.11)
  const count = g.moon.rush.cuts
  assert.equal(g.catchWound(120), true)
  assert.equal(g.catchWound(120), false)
  assert.equal(g.moon.rush.cuts, count + 3)
})
test('The high crescent settles before the low one, including at full Momentum', () => {
  const hands = [new Group(), new Group()]
  hands[0].position.set(-0.55, 1.2, 0)
  hands[1].position.set(0.55, 1.2, 0)
  const rig = moonRig(new Group(), hands, new Group())
  const handle = new Vector3()
  for (const air of [false, true]) {
    for (const swapped of [0, 1]) {
      const { g } = setup()
      g.moon.momentum = 100
      g.moon.swapped = swapped
      g.chainUntil = 1
      g.chain = 2
      g.airChain = air
      g.loft = air ? 1 : 0
      g.press('attack')
      const { id, haste } = g.action
      const first = air ? 1 : 0
      const high = rig.halves[(1 - first) ^ swapped]
      const low = rig.halves[first ^ swapped]
      const check = (at) => {
        until(g, at / haste, 240)
        rig.place(g)
      }
      check(g.moves[id].hit[0])
      g.press('attack')
      check(exchange.swap)
      assert.equal(g.moon.swapped, 1 - swapped)
      assert.equal(high.free, 1)
      assert.equal(low.free, 1)
      assert.ok(high.mesh.position.y > low.mesh.position.y + 0.9)
      assert.ok((exchange.low.catch - exchange.high.catch) / haste >= 0.12)
      check(exchange.high.catch + 0.025)
      assert.equal(high.free, 0)
      assert.ok(low.free > 0.2)
      assert.equal(fingerWeight(g, first, true), 1)
      assert.equal(fingerWeight(g, 1 - first, true), 0)
      check(exchange.low.catch + 0.025)
      assert.equal(g.action.id, id)
      for (const [j, half] of rig.halves.entries()) {
        handle.set(0, grip, 0).applyMatrix4(half.mesh.matrix)
        assert.ok(handle.distanceTo(hands[j ^ g.moon.swapped].position) < 1e-6)
      }
      check(exchange.ready + 0.014)
      assert.equal(g.action.id, air ? 'shear' : 'd')
    }
  }
  rig.dispose()
})
test('The fourth cut holds the wheel through contact and returns both grips before chaining', () => {
  const { g } = setup()
  g.chainUntil = 1
  g.chain = 3
  g.airChain = false
  g.press('attack')
  until(g, wheel.hit)
  assert.equal(g.hits, 1)
  assert.equal(fingerWeight(g, 0, true), 0)
  assert.equal(fingerWeight(g, 1, true), 1)
  until(g, wheel.catch + 0.03)
  assert.equal(fingerWeight(g, 0, true), 1)
  assert.equal(fingerWeight(g, 1, true), 1)
  assert.ok(g.action.t < g.moves.d.cancel)
})
test('A vertical Q remembers its aim after the key lifts, and recast reaches the moving disc', () => {
  const { g } = setup()
  g.climb = 1
  g.aimLock = true
  g.press('q')
  g.climb = 0
  until(g, 0.56)
  const { x, y, z } = g.moon.disc
  assert.ok(y > 8)
  g.press('q')
  assert.equal(g.action.id, 'pursuit')
  until(g, 1.01)
  assert.ok(Math.hypot(g.x - x, g.z - z, g.loft + 1.02 - y) < 0.08)
  assert.equal(g.moon.disc, null)
  assert.ok(g.cd.q > 3.9)
  until(g, 1.27)
  g.press('e')
  assert.ok(g.action.air)
  until(g, 2.52)
  assert.ok(g.loft > 0.91)
})
test('Q pierces two targets once each way, recalls and stops accepting recasts at four seconds', () => {
  const { g, f, signals } = setup(Expedition)
  const enemies = [108, 103].map((z) => f.spawn('hydra', 0, z))
  for (const e of enemies) e.stagger = 100
  f.locked = enemies[0]
  g.press('q')
  until(g, 4.19)
  assert.ok(!g.moon.disc.back)
  assert.ok(enemies.every((e) => e.hp < e.max))
  assert.equal(signals('hit').length, 2)
  const lost = enemies.map((e) => e.hp)
  until(g, 4.29)
  assert.ok(g.moon.disc.back)
  g.press('q')
  assert.equal(g.action, null)
  until(g, 4.85)
  assert.ok(enemies.every((e, i) => e.hp < lost[i]))
  assert.equal(signals('hit').length, 4)
  assert.equal(g.moon.disc, null)
  assert.ok(g.cd.q > 0)
})
test('Q disc and pursuit respect a solid, altitude clears the same obstacle', () => {
  const { g, f } = setup(Expedition)
  f.solids = [{ x: 0, z: 107, r: 1, h: 2 }]
  g.lookYaw = Math.PI
  g.press('q')
  until(g, 0.79)
  assert.ok(g.moon.disc.blocked && g.moon.disc.z > 108)
  g.press('q')
  until(g, 1.71)
  assert.ok(f.z > 108)
  g.press('f')
  g.climb = 1
  until(g, 2.72)
  assert.ok(g.loft > 3)
  until(g, 3.35, 60, 0, -1)
  assert.ok(f.z < 106)
})
test('E can change lock mid-combo and deliver its finisher to another enemy', () => {
  const { g, f, signals } = setup(Expedition)
  const a = f.spawn('hydra', 0, 109),
    b = f.spawn('hydra', 5, 106)
  a.stagger = b.stagger = 100
  f.locked = a
  g.press('e')
  until(g, 0.356)
  assert.ok(a.hp < a.max && b.hp === b.max)
  f.lock(g, true)
  until(g, 1.78)
  assert.equal(f.target, b)
  assert.ok(b.hp < b.max)
  assert.equal(signals('hit').at(-1).i, 4)
})
for (const next of ['dash', 'q', 'f', 'r']) {
  test('Input buffer waits for a cut before cancelling E into ' + next, () => {
    const { g, signals } = setup()
    g.press('e')
    until(g, 0.155)
    g.press(next)
    assert.equal(g.action.id, 'e')
    until(g, 0.313)
    assert.equal(g.action.id, next === 'r' ? 'wake' : next)
    assert.equal(signals('hit').length, 1)
    assert.ok(g.cd.e > 5.65)
  })
}
test('Flight accelerates, steers, shoots from the release bearing, barrel rolls and dives', () => {
  const { g, signals } = setup()
  g.press('f')
  until(g, 0.65)
  g.climb = 1
  until(g, 1, 120, 1, 0)
  g.climb = 0
  const vx = g.vx
  until(g, 1.87, 120, 1, 0, true)
  assert.ok(g.vx > vx)
  assert.ok(g.loft > 3)
  assert.ok(signals('hit').filter((h) => h.a.id === 'shot').length >= 2)
  g.press('dash')
  until(g, 2.26)
  assert.equal(g.action.id, 'dash')
  assert.ok(boardRoll(g) > 2)
  until(g, 2.62)
  g.press('f')
  assert.equal(g.action.id, 'dive')
  assert.equal(g.moon.flight, 0)
  until(g, 3.31)
  assert.equal(g.loft, 0)
  assert.equal(signals('hit').at(-1).a.id, 'dive')
})
for (const key of ['q', 'e']) {
  test('Flight transitions directly to ' + key, () => {
    const { g } = setup()
    g.press('f')
    until(g, 0.76)
    g.press(key)
    assert.equal(g.moon.flight, 0)
    assert.ok(g.action.air)
    assert.equal(g.action.id, key)
    until(g, 1.1)
    assert.ok(g.loft > 0)
  })
}
test('No out-of-combat farming, flight expires after 5 seconds and Momentum drains', () => {
  const { g } = setup(Expedition)
  until(g, 3.1, 60, 1, 0)
  g.press('f')
  until(g, 8.04, 60, 0, -1)
  assert.ok(g.moon.flight > 0)
  until(g, 8.23, 60, 0, -1)
  assert.equal(g.moon.flight, 0)
  until(g, 9, 60)
  assert.equal(g.loft, 0)
  assert.equal(g.moon.momentum, 0)
  const { g: active } = setup()
  active.press('e')
  until(active, 2)
  assert.ok(active.moon.momentum > 40)
  until(active, 14, 60, 1, 0)
  assert.equal(active.moon.momentum, 0)
})
test('Boss clock runs. A real counter strips half and interrupts J. An evaded one strips nothing', () => {
  const { g, f } = setup(BossRift)
  g.z = 2
  f.resolve(g)
  const life = f.life,
    at = f.clock
  g.press('r')
  until(g, 1.2, 120, 0, 0, true)
  assert.ok(f.clock > at + 1)
  const cuts = g.moon.rush.cuts
  assert.ok(cuts >= 3)
  f.wound(g, 400)
  assert.equal(f.life, life - 400)
  assert.equal(g.moon.rush.cuts, Math.floor(cuts / 2))
  assert.equal(g.action, null)
  g.press('dash')
  f.wound(g, 400)
  assert.ok(f.life >= life - 400)
  assert.equal(g.moon.rush.cuts, Math.floor(cuts / 2))
})
test('The verdict still accepts a fresh parry', () => {
  const { g: other, f: boss } = setup(Athanasia)
  boss.cast = { id: 'verdict', t: 16.6, broken: 2 }
  other.press('attack')
  assert.ok(boss.cast.deflected)
})
test('Both blades stay seated in the exchanged palms through Rush and its finisher', () => {
  const hands = [new Group(), new Group()]
  hands[0].position.set(-0.55, 1, 0)
  hands[1].position.set(0.55, 1, 0)
  const rig = moonRig(new Group(), hands)
  const sample = new Float32Array(27)
  const { g } = setup()
  const mid = new Vector3()
  const error = (i) => {
    const mesh = rig.halves[i].mesh
    mesh.updateMatrixWorld()
    mid.set(0, grip, 0).applyMatrix4(mesh.matrixWorld)
    return mid.distanceTo(hands[i ^ g.moon.swapped].position)
  }
  rig.place(g)
  assert.ok(error(0) < 0.0001 && error(1) < 0.0001)
  while (g.time < 1.34) {
    g.tick(1 / 120, 0, 0, g.time < 1.05)
    rig.place(g)
  }
  assert.equal(g.moon.swapped, 1)
  assert.ok(error(0) < 0.0001 && error(1) < 0.0001)
  until(g, 2)
  g.press('r')
  for (let i = 0; i < 460; i++) {
    if (i === 275) g.press('r')
    g.tick(1 / 120, 0, 0, i < 275)
    rig.place(g)
    moonPose(g, sample, 0)
    assert.ok(sample.every(Number.isFinite))
    for (const j of [0, 1]) {
      assert.ok(error(j) < 0.0001)
      assert.ok(rig.halves[j].mesh.matrix.elements.every(Number.isFinite))
    }
  }
  assert.ok(g.moon.release?.confirmed)
  rig.dispose()
})
test('Pursuit blocks one evadable hit in the catch window only', () => {
  const { g } = setup()
  g.press('q')
  until(g, 0.555)
  g.press('q')
  assert.equal(g.catchWound(50), false)
  until(g, 0.94)
  assert.equal(g.catchWound(50), true)
  assert.equal(g.catchWound(50), false)
  until(g, 1.13)
  assert.equal(g.catchWound(50), false)
})
test('All four skill inputs chain from every basic cut and from other skills', () => {
  const skills = ['q', 'e', 'f', 'r']
  for (const start of [...ground, ...aerial, 'q', 'e', 'f', 'dash', 'shot', 'pursuit', 'dive']) {
    for (const next of skills) {
      const { g } = setup()
      if (ground.includes(start) || aerial.includes(start)) {
        const high = aerial.includes(start)
        g.loft = high ? 1.65 : 0
        g.chainUntil = 1
        g.airChain = high
        g.chain = (high ? aerial : ground).indexOf(start)
        g.press('attack')
      } else if (start === 'pursuit') {
        g.press('q')
        until(g, 0.46)
        g.press('q')
      } else if (start === 'shot' || start === 'dive') {
        g.press('f')
        until(g, 0.71)
        g.press(start === 'shot' ? 'attack' : 'f')
      } else g.press(start)
      assert.equal(g.action.id, start)
      const t = start === 'e' ? 0.284 : g.moves[start].cancel + 0.012
      const due = g.time + t / g.action.haste
      until(g, due)
      const before = g.action
      const cd = g.cd[next]
      g.press(next)
      const expected =
        start === 'q' && next === 'q'
          ? 'pursuit'
          : (start === 'f' || start === 'shot') && next === 'f'
            ? 'dive'
            : cd > 0
              ? before?.id
              : next
      assert.equal(g.action?.id, expected === 'r' ? 'wake' : expected, start + ' -> ' + next)
      until(g, g.time + 0.17)
      assert.ok([g.x, g.z, g.loft, g.yaw].every(Number.isFinite))
    }
  }
})
test('The gripping hand stays curled when the other hilt joins it', () => {
  const { g } = setup()
  g.press('e')
  until(g, 1.55)
  assert.ok(fingerWeight(g, 1) > 0.94 && fingerWeight(g, 0) < 0.15)
  until(g, 1.89)
  assert.ok(fingerWeight(g, 1) > 0.94 && fingerWeight(g, 0) > 0.94)
})
test('Airborne steering leaves the free shot on the camera heading', () => {
  const { g } = setup(Expedition)
  g.lookYaw = Math.PI
  g.press('f')
  until(g, 0.86, 120, 1, 0)
  g.press('attack')
  until(g, 1.02, 120, 1, 0)
  assert.ok(g.moon.bolts[0].vz < -45)
})
test('The barrel roll lifts and flips the rider without lifting the camera path', () => {
  const { g } = setup()
  g.press('f')
  until(g, 0.85)
  const base = flightHeight(g)
  g.press('dash')
  until(g, 1.08)
  assert.ok(g.loft > base + 1 && Math.abs(boardRoll(g)) > 3)
  assert.ok(Math.abs(flightHeight(g) - base) < 1e-6)
  until(g, 1.38)
  assert.ok(Math.abs(flightHeight(g) - base) < 1e-6)
})
test('Steering changes the attack path. Disengaging bleeds the chain without an automatic hit', () => {
  for (const sign of [1, -1]) {
    const { g, signals } = setup()
    g.steer = sign
    g.press('r')
    until(g, 0.64, 120, 0, 0, true)
    assert.ok(g.x * sign > 0.7)
    until(g, 1.6)
    const cuts = g.moon.rush.cuts
    assert.ok(cuts >= 2)
    until(g, 2.26)
    assert.ok(g.moon.rush.cuts < cuts)
    until(g, 9.2)
    assert.equal(signals('rupture').length, 0)
  }
})
test('The strike bearing stays fixed after commitment and a sidestep defeats Moonfall', () => {
  const { g, signals } = setup()
  g.press('r')
  until(g, 0.419, 120, 0, 0, true)
  g.press('r')
  const a = g.action
  assert.equal(a.id, 'moonfall')
  const dir = a.dir
  // A moving arena origin represents an opponent sidestepping to world x=4.
  const { g: other, f } = setup(BossRift)
  other.z = 2
  f.resolve(other)
  other.press('r')
  until(other, 0.419, 120, 0, 0, true)
  other.press('r')
  const cast = other.action
  assert.equal(cast.id, 'moonfall')
  f.move(other, f.ox + 4, f.oz)
  until(other, 1.2)
  assert.equal(cast.confirmed, 0)
  until(g, 1.2)
  assert.equal(a.dir, dir)
  assert.ok(a.confirmed)
  assert.ok(signals('hit').at(-1).power < 2000)
})
test('Moonfall staggers and throws a surviving normal farther than an elite', () => {
  function knock(type) {
    const { g, f } = setup(Expedition)
    const e = f.spawn(type, 0, 109.7)
    e.hp = e.max = 35000
    e.stagger = 0
    f.locked = e
    g.press('r')
    until(g, 0.42, 120, 0, 0, true)
    g.press('r')
    until(g, 0.93)
    assert.ok(e.hp < 34000 && e.stagger > f.clock)
    return Math.hypot(e.recoilX, e.recoilZ)
  }
  assert.ok(knock('iceclaw') > knock('hydra') * 2)
})
test('A missed shot or air throw earns no energy or momentum. Swapping clears projectiles without a cooldown refresh.', () => {
  const { g } = setup(Expedition)
  g.moon.energy = 0
  g.climb = 1
  g.press('q')
  until(g, 0.72)
  assert.ok(g.moon.disc)
  g.press('swap')
  assert.ok(!g.moon.disc)
  assert.ok(g.selectKit('lunarch'))
  assert.ok(g.cd.q > 4.1)
  assert.equal(g.moon.energy, 0)
  assert.equal(g.moon.momentum, 0)
})

test('The stroke follows a curved arc in seconds and never bridges a pause, reset or teleport', () => {
  for (const hz of [30, 60, 120, 360]) {
    const h = history(5)
    const v = new Vector3()
    for (let i = 0; i <= 8; i++) h.push(i / hz, v.set(i, i * i * 0.25, 0))
    // Hit-stop and screenshots may send the same pose more than once.
    assert.ok(Math.abs(h.push(8 / hz, v) - 4 / hz) < 1e-8)
    for (const t of [6.5, 5, 5.5, 6, 5.25]) {
      h.at(t / hz, v)
      assert.ok(v.distanceTo(new Vector3(t, t * t * 0.25, 0)) < 1e-6)
    }
    assert.equal(h.push(9 / hz, v.set(45, 0, 0)), 0)
    assert.equal(h.push(0, v), 0)
    assert.equal(h.push(0.3, v), 0)
    h.reset()
    assert.equal(h.push(0.31, v), 0)
  }
})

test('The Rush brush follows the rim and roll of the blade and clears on discontinuities', () => {
  for (const [hz, touch, reduced] of [
    [30, true, false],
    [60, false, false],
    [120, false, true],
  ]) {
    const group = new Group()
    const trail = bladeTrail(group, { touch, reduced }, null, 0)
    const blade = { edge: new Vector3(), tip: new Vector3(), mesh: new Group() }
    const g = { time: 0, action: { id: 'fang', t: 0 }, field: { ox: 0 } }
    const draw = (x, roll) => {
      blade.edge.set(x, 1, 0)
      blade.mesh.position.set(x, 1 - Math.cos(roll), Math.sin(roll))
      blade.tip.copy(blade.mesh.position).x += 0.5
      g.action.t = g.time
      trail.draw(g, blade, 1, 0.135, 1.64, 0, g.action, true, 1)
    }
    for (let i = 0; i <= hz / 5; i++) {
      g.time = i / hz
      draw(g.time * 20, g.time * 6)
    }
    const brush = group.getObjectByName('Gravity Waltz • dive edge 0')
    const geo = brush.geometry
    assert.ok(brush.visible)
    assert.equal(geo.instanceCount, touch || reduced ? 4 : 7)
    const { position, radialSize, bank, travel, bristle } = geo.attributes
    assert.equal(position.getX(0), 4)
    const tailX = 4 - 20 * 0.135 * (reduced ? 0.74 : 1)
    assert.ok(Math.abs(position.getX(position.count - 1) - tailX) < 1e-5)
    assert.ok(Math.abs(radialSize.getZ(0) - Math.sin(1.2)) < 1e-5)
    assert.ok(Math.abs(bank.getZ(0) + Math.cos(1.2)) < 1e-5)
    assert.equal(new Set(Array.from({ length: geo.instanceCount }, (_, i) => bristle.getX(i))).size, 3)
    const samples = [position, radialSize, bank, travel]
    const held = samples.map((a) => a.array.slice())
    draw(4, 1.2)
    assert.deepEqual(
      samples.map((a) => a.array),
      held,
    )
    // Shifting the field origin must move both ends together.
    g.field.ox = 100
    draw(-96, 1.2)
    assert.ok(brush.visible)
    assert.equal(position.getX(0), -96)
    assert.ok(Math.abs(position.getX(position.count - 1) - (tailX - 100)) < 1e-4)
    g.time += 1 / hz
    draw(0, 1.2)
    assert.equal(
      group.children.some((o) => o.visible),
      false,
    )
    g.time += 1 / hz
    draw(1, 1.2)
    assert.ok(brush.visible)
    g.action = { id: 'rake' }
    draw(2, 1.2)
    assert.equal(geo.instanceCount, 0)
    assert.ok(!brush.visible)
  }
})

test('Full wings can still be punished during the wind-up', () => {
  const { g, signals } = setup()
  g.press('r')
  until(g, 3.24, 120, 0, 0, true)
  assert.equal(g.moon.rush.cuts, 12)
  g.press('r')
  until(g, 3.59)
  assert.equal(g.action.id, 'moonfall')
  g.loseBlades()
  assert.equal(g.action.cuts, 6)
  until(g, 4.14)
  const hit = signals('hit').find((d) => d.big)
  assert.ok(hit.power > 4000 && hit.power < 6000)
  g.loseBlades()
  assert.equal(hit.a.cuts, 6)
})
test('The folded pinions anchor to the rim, freeze on hitstop and break at discontinuities', () => {
  for (const hz of [30, 60, 120]) {
    const group = new Group()
    const trail = bladeTrail(group, { touch: hz === 30 }, null, 0)
    const blade = { edge: new Vector3(), tip: new Vector3(), tail: new Vector3(), mesh: new Group() }
    const g = { time: 0, action: { id: 'a' } }
    const draw = (x) => {
      blade.edge.set(x, 1, 0)
      blade.tip.set(x, 1.5, 0)
      blade.tail.set(x, 0.5, 0)
      trail.draw(g, blade, 1, 0.103, 1, 0, g.action)
    }
    for (let i = 0; i <= hz / 5; i++) {
      g.time = i / hz
      draw(g.time * 20)
    }
    const visible = () => group.children.filter((o) => o.visible)
    assert.deepEqual(
      visible().map((o) => o.name),
      ['Lunar • pinions 0'],
    )
    const { geometry } = visible()[0]
    const { socket, point, vane } = geometry.attributes
    assert.equal(geometry.instanceCount, 5)
    const middle = 2
    assert.equal(socket.getX(middle), 4)
    assert.ok(point.getX(middle) < point.getX(0))
    assert.ok(point.getY(0) > 1 && point.getY(4) < 1)
    assert.ok(vane.getY(middle) < 0)
    const before = point.array.slice()
    draw(4)
    assert.deepEqual(point.array, before)
    g.time += 1 / hz
    draw(54)
    assert.deepEqual(visible(), [])
    g.time += 1 / hz
    draw(55)
    assert.ok(visible().length)
    g.action = { id: 'b' }
    draw(56)
    assert.deepEqual(visible(), [])
  }
})

test('Orbit Breaker banks once per hand, closes before the finisher and clears its effects', () => {
  for (const [swapped, touch, reduced, maxPlates] of [
    [0, false, false, 7],
    [1, true, false, 5],
    [1, false, true, 3],
  ]) {
    const { g } = setup()
    const scene = new Group()
    const rig = moonRig(new Group(), [new Group(), new Group()], new Group())
    let impulses = 0
    const fx = lunarFX(
      scene,
      {
        touch,
        reduced,
        focusImpact() {
          impulses++
        },
      },
      rig,
    )
    const fan = rig.halves.map((_, i) => scene.getObjectByName('Lunar • pinions ' + i))
    const chips = scene.getObjectByName('Orbit Breaker • gold leaf')
    const emit = g.emit
    g.emit = (type, data) => {
      if (type === 'hit') fx.hit(data, g)
      emit(type, data)
    }
    g.moon.swapped = swapped
    g.press('e')
    assert.deepEqual(g.moves.e.hit, [0.26, 0.55, 0.84, 1.13, 1.54])
    const seen = new Array(breaks.length)
    let hit = 0,
      peak = 0
    const previous = [false, false]
    const releases = [0, 0]
    while (g.time < 2.1) {
      g.tick(1 / 120, 0, 0)
      rig.place(g)
      fx.update(g)
      const t = g.action?.t
      assert.ok(fan.filter((o) => o.visible).length <= 1)
      for (let i = 0; i < 2; i++) {
        const loose = rig.halves[i].free > 0.5
        if (loose && !previous[i]) releases[i]++
        previous[i] = loose
        if (fan[i].visible) {
          // As the crescent brakes, the shorter reduced-motion trail may
          // have already folded by the exact damage tick.
          if (t >= breaks[hit] - 0.095) {
            assert.equal(i ^ swapped, hit < 2 ? 1 : 0)
            seen[hit] = i ^ swapped
          }
          peak = Math.max(peak, fan[i].geometry.instanceCount)
          for (const attr of Object.values(fan[i].geometry.attributes))
            assert.ok(attr.array.every(Number.isFinite))
        }
      }
      if (t >= orbit.lock && t < orbit.drive) {
        assert.ok(!fan.some((o) => o.visible))
        assert.ok(rig.halves[0].mesh.position.distanceTo(rig.halves[1].mesh.position) < 1e-5)
      }
      if (t >= breaks[hit]) {
        assert.ok(chips.visible)
        assert.equal(impulses > 0, hit === 4 && !reduced)
        if (hit < 4) {
          const hand = hit < 2 ? 1 : 0
          const edge = rig.halves[hand ^ swapped].edge
          assert.ok(Math.hypot(edge.x, edge.z) < 0.3)
          assert.equal(fingerWeight(g, hand, true), 0)
        }
        hit++
      }
    }
    assert.equal(peak, maxPlates)
    assert.deepEqual(releases, [1, 1])
    assert.deepEqual(seen, [1, 1, 0, 0, 0])
    assert.ok(!chips.visible && !fan.some((o) => o.visible))
    fx.dispose()
    rig.dispose()
    assert.equal(scene.children.length, 0)
  }
})

test('Gravity Waltz shoots the original three tapered facets along the flight vector', () => {
  const group = new Group()
  const flight = waltz(group, {}, null)
  const shot = group.getObjectByName('Gravity Waltz • bolts')
  const { g } = setup()
  g.moon.bolts.push({ x: 2, y: 3, z: -1, vx: 3, vy: 4, vz: 0 })
  flight.update(g)
  assert.equal(shot.geometry.type, 'OctahedronGeometry')
  assert.equal(shot.count, 3)
  for (let j = 0; j < 3; j++) {
    const column = (i) => new Vector3().fromArray(shot.instanceMatrix.array, 16 * j + 4 * i)
    assert.ok(column(3).distanceTo(new Vector3(2 - 0.6 * j, 3 - 0.8 * j, -1)) < 1e-6)
    assert.ok(column(1).distanceTo(new Vector3(0.6, 0.8, 0).multiplyScalar(1.07)) < 1e-6)
    assert.ok(Math.abs(column(0).length() - (0.106 - 0.038 * j)) < 1e-6)
    assert.ok(Math.abs(column(2).length() - (0.083 - 0.024 * j)) < 1e-6)
    const color = new Vector3().fromBufferAttribute(shot.instanceColor, j)
    const expected = j ? new Vector3(2.1, 0.028, 0.057) : new Vector3(2.95, 2.27, 1.61)
    assert.ok(color.distanceTo(expected) < 1e-6)
  }
  g.moon.bolts.length = 0
  flight.update(g)
  assert.equal(shot.count, 0)
  assert.equal(shot.visible, false)
})

test('Crossing multiple victims in one sweep gives one award per marker', () => {
  const { g, f, signals } = setup(Expedition)
  const foes = [-0.3, 0.3].map((x) => f.spawn('iceclaw', x, 109.7))
  for (const e of foes) {
    e.hp = e.max = 35000
    e.stagger = 5
  }
  f.locked = foes[0]
  g.press('r')
  until(g, 0.419, 120, 0, 0, true)
  assert.equal(g.moon.rush.cuts, 1)
  assert.ok(foes.every((e) => e.hp < 35000))
  g.press('r')
  until(g, 1.12)
  assert.equal(signals('hit').filter((h) => h.big).length, 1)
  assert.ok(foes.every((e) => e.hp < 34000))
})

test('Switching out of a ride or a split moon cannot leave a stroke on the next weapon', () => {
  for (const touch of [false, true]) {
    const fxScene = new Group()
    const rig = moonRig(new Group(), [new Group(), new Group()], new Group())
    const fx = lunarFX(fxScene, { touch, reduced: touch }, rig)
    const active = () => {
      const names = []
      fxScene.traverseVisible((o) => {
        if (!o.isMesh) return
        for (const attr of Object.values(o.geometry.attributes)) {
          assert.ok(attr.array.every(Number.isFinite), o.name)
          if (attr.isInstancedBufferAttribute) assert.ok(o.geometry.instanceCount <= attr.count)
        }
        if (o.isInstancedMesh) {
          assert.ok(o.instanceMatrix.array.every(Number.isFinite), o.name)
          assert.ok(o.count > 0 && o.count <= o.instanceMatrix.count)
        }
        names.push(o.name)
      })
      return names
    }
    for (const id of ['f', 'r']) {
      const { g } = setup()
      g.press(id)
      let t = 0
      function advance(end) {
        while (t < end) {
          t += 1 / 60
          g.tick(1 / 60, 0, 0)
          rig.place(g)
          fx.update(g)
        }
        return active()
      }
      if (id === 'f') {
        assert.deepEqual(advance(0.8), [])
        assert.equal(rig.halves[0].mesh.material.uniforms.light.value.z, 1)
        g.press('dash')
        assert.deepEqual(advance(1.036), touch ? [] : ['Gravity Waltz • filings'])
        advance(1.37)
        g.press('f')
        assert.ok(advance(1.74).some((name) => name.startsWith('Gravity Waltz • dive edge ')))
        assert.equal(advance(1.99).filter((name) => name.startsWith('Gravity Waltz • cut ')).length, 2)
      } else {
        const opening = advance(0.24)
        assert.ok(opening.includes('Blood Moon • split brush'))
        assert.ok(opening.includes('Blood Moon • ink spray'))
        assert.ok(!opening.includes('Blood Moon • twelve plum knives'))
        const brush = fxScene.getObjectByName('Blood Moon • split brush').geometry
        const { startWidth, lowerKind, upperSeed, facingAlpha } = brush.attributes
        assert.equal(brush.instanceCount, touch ? 12 : 26)
        const half = brush.instanceCount / 2
        assert.ok(facingAlpha.getZ(0) * facingAlpha.getZ(half) < 0)
        assert.ok(startWidth.getX(0) * startWidth.getX(half) < 0)
        assert.ok(Math.abs(lowerKind.getZ(0) - lowerKind.getZ(2)) > 0.05)
        const held = upperSeed.array.slice()
        fx.update(g)
        assert.deepEqual(upperSeed.array, held)
        g.press('attack')
        const hunt = advance(0.59)
        assert.ok(hunt.includes('Blood Moon • twelve plum knives'))
        g.press('r')
        const recast = advance(0.81)
        assert.ok(!recast.includes('Blood Moon • split brush'))
        assert.ok(recast.includes('Moonfall • cutting lane'))
        const burst = advance(1.26)
        assert.ok(burst.includes('Blood Moon • gold leaf'))
        assert.ok(burst.includes('Moonfall • split cinnabar'))
        assert.ok(burst.includes('Moonfall • winter buds'))
        assert.ok(burst.includes('Moonfall • petal squall'))
        assert.deepEqual(advance(2.92), [])
      }
      fx.reset()
      assert.deepEqual(active(), [])
      const idle = setup().g
      rig.place(idle)
      fx.update(idle)
      assert.deepEqual(active(), [])
    }
    fx.dispose()
    assert.equal(fxScene.children.length, 0)
    rig.dispose()
  }
})

test('Moonfall splits on contact and only a confirmed twelve-cut release sends out swallows', () => {
  for (const mode of ['full', 'quiet', 'wounded', 'miss']) {
    const reduced = mode === 'quiet'
    const { g, f } = setup(mode === 'miss' ? BossRift : Combat)
    const scene = new Group()
    const rig = moonRig(new Group(), [new Group(), new Group()], new Group())
    const fx = lunarFX(scene, { touch: reduced, reduced }, rig)
    const face = scene.getObjectByName('Moonfall • split cinnabar')
    const phase = face.material.uniforms.season.value
    const blades = scene.getObjectByName('Blood Moon • twelve plum knives')
    const birds = scene.getObjectByName('Moonfall • twelve swallows')
    const petals = scene.getObjectByName('Moonfall • petal squall')
    const lane = scene.getObjectByName('Moonfall • cutting lane')
    function draw() {
      rig.place(g)
      fx.update(g)
      const names = []
      scene.traverseVisible((obj) => {
        if (!obj.isMesh) return
        names.push(obj.name)
        for (const a of Object.values(obj.geometry.attributes))
          if (a.isInstancedBufferAttribute) assert.ok(obj.geometry.instanceCount <= a.count, obj.name)
      })
      return names
    }
    if (mode === 'miss') {
      g.z = 2
      f.resolve(g)
    }
    g.lookYaw = 2.3
    g.press('r')
    until(g, 3.24, 120, 0, 0, true)
    assert.equal(g.moon.rush.cuts, 12)
    draw()
    if (mode === 'wounded') {
      g.loseBlades()
      until(g, 3.31)
      assert.equal(g.moon.rush.cuts, 6)
      assert.ok(draw().includes('Blood Moon • gold leaf'))
    }
    g.press('r')
    // The last cut can buffer the recast through its recovery.
    until(g, g.time + 0.09)
    const release = g.moon.release
    assert.ok(release, mode)
    assert.equal(release.bank, g.lookYaw)
    g.lookYaw += 1
    if (mode === 'miss') f.move(g, f.ox + 6, f.oz)
    until(g, release.at + impact - 0.064)
    assert.ok(draw().includes(lane.name))
    assert.equal(face.parent.rotation.y, release.bank + Math.PI)
    assert.ok(phase.x < 0 && !birds.visible && !petals.visible)
    while (!release.struckAt && g.time - release.at < 0.6) g.tick(1 / 120, 0, 0)
    draw()
    assert.equal(phase.x, 0)
    assert.equal(phase.y, mode === 'miss' ? 0 : 1)
    const cut = scene.getObjectByName('Blood Moon • split brush')
    assert.equal(cut.visible, mode !== 'miss')
    assert.equal(cut.geometry.instanceCount, mode === 'miss' ? 0 : 6)
    const held = blades.geometry.attributes.rootGlow.array.slice()
    draw()
    assert.deepEqual(blades.geometry.attributes.rootGlow.array, held)
    until(g, release.struckAt + 0.26)
    const names = draw()
    assert.equal(names.includes(petals.name), mode !== 'miss')
    assert.equal(names.includes(birds.name), mode === 'full' || reduced)
    if (birds.visible) assert.equal(birds.geometry.instanceCount, reduced ? 4 : 12)
    until(g, release.struckAt + 1.68)
    assert.deepEqual(draw(), [])
    fx.dispose()
    rig.dispose()
  }
})
