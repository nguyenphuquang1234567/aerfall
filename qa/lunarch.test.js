import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat } from '../src/combat.js'
import { Expedition } from '../src/expedition/field.js'
import { BossRift } from '../src/rift/duel.js'
import { Athanasia } from '../src/athy/duel.js'
import { ground, aerial, breaks, orbit, impact, exchange, wheel } from '../src/lunarch/moves.js'
import { moonPose, boardRoll } from '../src/lunarch/pose.js'
import { moonRig, fingerWeight } from '../src/lunarch/rig.js'
import { grip, radius } from '../src/lunarch/blade.js'
import { flightHeight } from '../src/lunarch/state.js'
import { lunarShot } from '../src/lunarch/camera.js'
import { lunarFX } from '../src/lunarch/fx.js'
import { history } from '../src/lunarch/sumi.js'
import { bladeTrail } from '../src/lunarch/trail.js'
import { crust } from '../src/lunarch/fracture.js'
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
  test('The Sky Has Fallen stays on the same six markers at ' + hz + ' Hz', () => {
    const { g, signals } = setup()
    g.press('r')
    assert.equal(g.moon.energy, 0)
    const a = g.action,
      dir = a.dir
    g.steer = 1
    until(g, 2, hz)
    assert.equal(a.stage, dir)
    g.press('dash')
    until(g, 5.2, hz)
    assert.equal(a, g.action)
    assert.ok(a.stage > dir + 2.38)
    const final = a.stage
    until(g, 7, hz)
    assert.ok(Math.abs(g.loft - 39) < 0.01)
    until(g, impact - 0.05, hz)
    assert.equal(signals('rupture').length, 0)
    until(g, impact + 0.08, hz)
    assert.equal(a.stage, final)
    assert.equal(signals('rupture').length, 1)
    assert.ok(Math.abs(g.moon.scar.at - impact) < 1.01 / hz)
    assert.deepEqual(
      signals('hit').map((h) => h.i),
      [0, 1, 2, 3, 4, 5],
    )
    assert.equal(signals('cue').filter((c) => c[0] === 'ln_rift').length, 1)
    until(g, 12.9, hz)
    g.press('attack')
    until(g, 13.11, hz)
    assert.equal(g.loft, 0)
    assert.equal(g.action.id, 'a')
    until(g, 22.2, hz)
    g.press('r')
    assert.equal(g.action, null)
    assert.equal(g.moon.energy, 7)
    // Seven energy per normal including the first buffered hit. The two
    // exchanges now have separate catches on every pass through the air string.
    while (g.moon.energy < 100 && g.time < 29.3) g.tick(1 / hz, 0, 0, true)
    assert.equal(signals('hit').filter((h) => h.a.id !== 'r').length, 15)
    assert.equal(g.moon.energy, 100)
  })
}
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
    assert.equal(g.action.id, next)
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
test('R breaks enemy posture, dash evades, and the verdict still accepts a fresh parry', () => {
  const { g, f } = setup(BossRift)
  const poise = f.poise
  g.press('r')
  until(g, 10.32)
  assert.equal(f.poise, poise)
  until(g, 10.55)
  assert.ok(f.poise < poise)
  until(g, 13.1)
  const life = f.life
  g.press('dash')
  f.wound(g, 400)
  assert.equal(life, f.life)
  const { g: other, f: boss } = setup(Athanasia)
  boss.cast = { id: 'verdict', t: 16.6, broken: 2 }
  other.press('attack')
  assert.ok(boss.cast.deflected)
})
test('Physical halves exchange palms, form one 30 m edge and stay finite through all tracks', () => {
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
  for (let i = 0; i < 1650; i++) {
    g.tick(1 / 120, 0, 0)
    rig.place(g)
    moonPose(g, sample, 0)
    assert.ok(sample.every(Number.isFinite))
    const [b, c] = rig.halves
    assert.ok(b.mesh.matrix.elements.every(Number.isFinite))
    if (g.action?.t > 6.9 && g.action.t < 7.1) {
      assert.ok(Math.abs(b.mesh.scale.x * 2 * radius - 30) < 0.002)
      assert.ok(b.mesh.position.distanceTo(c.mesh.position) < 1e-5)
    }
  }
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
      assert.equal(g.action?.id, expected, start + ' -> ' + next)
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
test('The hunt can turn through a wide arc without taking the camera with it', () => {
  const { g } = setup()
  g.lookYaw = 2.25
  g.press('r')
  g.steer = -1
  const eye = new Vector3(),
    target = new Vector3(),
    path = new Vector3(),
    look = new Vector3()
  const yaw = g.lookYaw - Math.PI
  const cast = g.action
  assert.equal(cast.stage, g.lookYaw)
  while (g.action) {
    for (const reduced of [false, true]) {
      target.set(g.x, g.loft + 1, g.z)
      eye.copy(target).add(new Vector3(5 * Math.sin(yaw), 1, 5 * Math.cos(yaw)))
      lunarShot(g, 16 / 9, path, look, eye, target, 47, reduced)
      assert.ok(Math.abs(Math.atan2(eye.x - target.x, eye.z - target.z) - yaw) < 1e-5)
    }
    g.tick(1 / 60, 0, 0)
  }
  assert.ok(cast.stage < g.lookYaw - 2.4)
})
test('Rupture staggers and throws a surviving normal farther than an elite', () => {
  function knock(type) {
    const { g, f } = setup(Expedition)
    const e = f.spawn(type, 0, 109.7)
    e.hp = e.max = 35000
    e.stagger = 0
    f.locked = e
    g.press('r')
    until(g, 10.56)
    assert.ok(e.hp < 23000 && e.stagger > f.clock)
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

test('Liora drives the sharpened rim into the floor on the R damage frame', () => {
  const { g } = setup()
  const rig = moonRig(new Group(), [new Group(), new Group()], new Group())
  g.press('r')
  g.action.stage = 1.32
  const p = new Vector3()
  function clearance(t) {
    g.action.t = g.time = t
    rig.place(g)
    let floor = Infinity
    for (const { mesh } of rig.halves) {
      const vertices = mesh.geometry.getAttribute('position')
      for (let i = 0; i < vertices.count; i++) {
        p.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrix)
        floor = Math.min(floor, p.y)
      }
    }
    return floor
  }
  assert.ok(clearance(impact - 0.09) > 0.75)
  const y = clearance(impact)
  assert.ok(y < 0 && y > -0.09, 'rim at ' + y + ' m')
  rig.dispose()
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

test('Both halves of the moon meet along the cut and release closed fragments', () => {
  for (const touch of [false, true]) {
    const seams = [1, -1].map((side) => {
      const shell = crust(side, touch)
      const { position, pivot, uv } = shell.attributes
      const seam = new Set()
      const edges = new Map()
      // Match vertices across triangle boundaries within Float32 rounding.
      const key = (i) =>
        new Vector3()
          .fromBufferAttribute(position, i)
          .toArray()
          .map((x) => Math.round(x * 1e5))
          .join(',')
      for (let i = 0; i < position.count; i += 3) {
        const vertices = [key(i), key(i + 1), key(i + 2)]
        if (uv.getY(i) === -1) {
          for (const point of vertices) seam.add(point)
          continue
        }
        // Each edge belongs to two faces on the same shard, including
        // the back and side walls revealed when the fragments rotate.
        for (let j = 0; j < 3; j++) {
          const edge = pivot.getW(i) + '/' + [vertices[j], vertices[(j + 1) % 3]].sort().join('/')
          edges.set(edge, (edges.get(edge) || 0) + 1)
        }
      }
      assert.ok(edges.size && seam.size > 3)
      for (const count of edges.values()) assert.equal(count, 2)
      shell.dispose()
      return seam
    })
    assert.deepEqual(seams[0], seams[1])
  }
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
        assert.equal(advance(9.4).filter((name) => name.startsWith('Lunar • umbra ')).length, 2)
        const fracture = advance(10.68)
        for (const part of ['cleft', 'crushed stone', 'sheared metal'])
          assert.ok(fracture.includes('Lunar • ' + part), part)
        assert.ok(fxScene.getObjectByName('Lunar • umbra 1').material.uniforms.broken.value > 0)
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
