import { castInEncounter } from './lunarch/cast.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Expedition, inTell, vitality } from '../src/expedition/field.js'
import { height, shrines, winds, dist, radius, altar } from '../src/expedition/atlas.js'
import { kits } from '../src/combat.js'

function setup(kit = 'viridia', population = false) {
  const g = new Expedition(() => {}, kit, 1889)
  const f = g.field
  if (!population) f.enemies = []
  return { g, f }
}
function run(g, duration, x = 0, z = 0, hz = 60) {
  for (let i = 0; i < Math.round(duration * hz); i++) g.tick(1 / hz, x, z, false)
}
test('Distinct wild packs roam and return across a continuous heightfield', () => {
  const { g, f } = setup('viridia', true)
  assert.equal(f.enemies.length, 91)
  assert.equal(f.enemies.filter((e) => e.elite).length, 4)
  const positions = f.enemies.map((e) => [e.x, e.z])
  run(g, 4)
  assert.ok(f.enemies.filter((e, i) => dist(...positions[i], e) > 1).length > 45)
  assert.ok(height(-75, -94) - height(0, 112) > 13)
  for (const point of shrines) {
    assert.ok(f.travel(g, point))
    run(g, 0.1)
    assert.ok(dist(point.x, point.z, f) < 1)
    assert.ok(Math.abs(height(f.x, f.z) - f.elevation - f.oy) < 0.01)
  }
})
for (const kit of kits)
  test(kit + ' can fight in the field with every skill', () => {
    for (const key of kit === 'skyweaver' ? ['q', 'e', 'f', 'g', 'r'] : ['q', 'e', 'f', 'r']) {
      const { g, f } = setup(kit)
      const e = f.spawn('hydra', 0, 108.7)
      e.stagger = 100
      castInEncounter(g, key, run, 1)
      assert.ok(e.hp < e.max, kit + ' ' + key)
      assert.equal(e.max - e.hp, g.total)
      assert.equal(g.action, null)
    }
  })
test('Venom follows the struck enemy through retarget, weapon swap, and a lethal pulse', () => {
  const { g, f } = setup()
  const a = f.spawn('briarhog', 0, 107),
    b = f.spawn('iceclaw', 7, 110),
    c = f.spawn('puffcap', 1.5, 107)
  a.stagger = b.stagger = c.stagger = 50
  g.press('q')
  run(g, 1.4)
  assert.equal(a.venom.stacks, 2)
  assert.equal(c.venom.stacks, 2)
  assert.equal(b.venom.stacks, 0)
  f.locked = b
  g.press('swap')
  a.hp = 50
  run(g, 1.4)
  assert.equal(a.hp, 0)
  assert.equal(f.kills, 1)
  assert.equal(f.target, b)
  assert.equal(g.venom, b.venom)
  assert.ok(c.hp < c.max)
})
test('No dummy damage on an empty field, no arena radius clamp', () => {
  const { g, f } = setup()
  g.press('r')
  run(g, 6)
  assert.equal(g.total, 0)
  run(g, 16, 0, 1)
  assert.ok(f.z > 175 && f.z <= radius(f.x, f.z))
})
test('Windways travel both ways and can be left in midair', () => {
  const { g, f } = setup()
  for (const w of winds) {
    f.travel(g, w)
    f.launch(g, w)
    assert.ok(f.flight)
    run(g, 6)
    assert.equal(f.lift, 0)
    assert.ok(!f.flight)
    assert.ok(dist(w.a, w.b, f) < 2)
  }
  const w = winds[0]
  f.travel(g, w)
  f.launch(g, w)
  run(g, 2)
  f.lock(g)
  assert.ok(!f.locked)
  const { x, z } = f
  assert.ok(f.lift > 10)
  f.land()
  run(g, 1)
  assert.ok(dist(x, z, f) < 0.5)
  assert.equal(f.lift, 0)
})
test('Lane and ring boundaries, dash immunity, cooldown credit and recovery from defeat', () => {
  const { g, f } = setup()
  assert.equal(inTell({ x: 0, z: 0, r: 1, dir: Math.PI / 2, length: 8 }, 5, 0), true)
  assert.equal(inTell({ x: 0, z: 0, r: 1, dir: Math.PI / 2, length: 8 }, 0, 5), false)
  assert.equal(inTell({ x: 0, z: 0, r: 9, inner: 3 }, 0, 2), false)
  const h = { owner: f.spawn('puffcap', 1, 108), x: f.x, z: f.z, r: 8, inner: 0, damage: 20000 }
  g.cd.q = 3
  g.press('dash')
  run(g, 0.15)
  f.strike(g, h)
  assert.equal(f.life, vitality)
  assert.ok(g.cd.q < 2)
  run(g, 0.36)
  f.strike(g, h)
  assert.equal(f.life, 0)
  run(g, 2.87)
  assert.equal(f.life, vitality)
  assert.equal(f.down, 0)
})
test('Watcher can be flanked and Matriarch healing can be broken', () => {
  const { g, f } = setup()
  const owl = f.spawn('warden', 0, 108)
  f.attack(owl)
  assert.equal(owl.guard, true)
  assert.equal(f.injure(g, owl, 1000), 220)
  f.travel(g, { x: 0, z: 104 })
  run(g, 0.1)
  assert.equal(owl.mode, 'broken')
  assert.equal(f.hazards.length, 0)
  const plant = f.spawn('hydra', 3, 100)
  plant.attack = 1
  f.attack(plant)
  assert.equal(plant.mode, 'channel')
  f.injure(g, plant, 2400)
  assert.equal(plant.mode, 'broken')
})
test('Boars can crash into scenery. Terrain blocks the charge.', () => {
  const { g, f } = setup()
  f.installSolids([{ x: 0, z: 109, r: 0.68 }])
  const e = f.spawn('briarhog', 0, 105)
  f.attack(e)
  run(g, 1.6)
  assert.equal(e.mode, 'broken')
  assert.equal(f.life, vitality)
})
test('Breach needs occupation. Invasion needs two waves. Far events expire and clean up.', () => {
  const { g, f } = setup()
  f.nextEvent = 500
  const ev = f.event('Sky breach', { x: 0, z: 112 })
  // Briarbacks can push Liora out of the circle. Return to finish the remaining time.
  run(g, 7.5)
  assert.ok(ev.progress > 4 && ev.progress < 7.5)
  const remaining = 9 - ev.progress
  for (const e of f.enemies) f.injure(g, e, 9000)
  run(g, 1)
  assert.ok(Math.abs(9 - ev.progress - remaining) < 0.001)
  run(g, 1, 1, -0.25)
  run(g, remaining + 0.2)
  assert.ok(ev.done)
  assert.equal(f.clears, 1)
  const raid = f.event('Invasion', { x: 70, z: 60 })
  for (let i = 1; i <= 2; i++) {
    assert.equal(raid.wave, i)
    for (const e of f.enemies.filter((e) => e.hp && e.event === raid)) f.injure(g, e, 50000)
    run(g, 0.1)
  }
  assert.equal(f.clears, 2)
  assert.equal(f.events.length, 0)
  for (const key of ['Rogue elite', 'Ambush']) f.event(key, { x: 40, z: 95 })
  run(g, 88, 0, 0, 30)
  assert.equal(f.events.length, 0)
  assert.equal(f.enemies.length, 0)
})
test('Both Cindermaw gloves connect at the edge of Vael’s body', () => {
  const { g, f } = setup('cindermaw')
  f.travel(g, { x: altar.x, z: altar.z + 3 })
  f.awaken()
  const b = f.boss
  f.locked = b
  b.stagger = 60
  const hp = b.hp
  for (let i = 0; i < 73; i++) g.tick(1 / 60, 0, 0, true)
  assert.equal(g.hits, 3)
  assert.equal(g.embers, 3)
  assert.ok(g.distance >= 2.36 - 1e-6)
  assert.equal(g.total, hp - b.hp)
})
test('Vael wakes, telegraphs attacks, summons a brood, enters last phase and can die', () => {
  const { g, f } = setup()
  f.travel(g, { x: altar.x, z: altar.z + 12 })
  f.nextBoss = 0.5
  run(g, 2.76)
  const b = f.boss
  assert.ok(b && b.aggro)
  assert.ok(f.hazards.length >= 6)
  f.injure(g, b, 34000)
  run(g, 0.1)
  assert.equal(b.phase, 2)
  assert.equal(f.enemies.filter((e) => e.master === b).length, 2)
  f.injure(g, b, 34000)
  run(g, 0.1)
  assert.equal(b.phase, 3)
  f.injure(g, b, 50000)
  run(g, 2)
  assert.equal(f.boss, null)
  assert.equal(f.clears, 1)
  assert.equal(f.fallenBoss, b)
  assert.ok(f.enemies.every((e) => !e.hp))
  run(g, 1.3)
  assert.equal(f.fallenBoss, null)
  assert.equal(f.enemies.length, 0)
})
test('Long seeded session keeps encounter caps and world coordinates finite', () => {
  const { g, f } = setup('viridia', true)
  let peak = 0
  for (let i = 0; i < 30 * 230; i++) {
    if (i % 87 === 0) g.press(['q', 'swap', 'e', 'f', 'r'][i % 5])
    g.tick(1 / 30, Math.sin(i * 0.004), Math.cos(i * 0.004), false)
    assert.ok(Number.isFinite(g.x + g.z + f.elevation + f.life))
    assert.ok(f.events.length <= 2)
    peak = Math.max(peak, f.enemies.length)
  }
  assert.ok(peak <= 105)
})
test('Manual targeting cycles through a group without moving the player', () => {
  const { g, f } = setup()
  const a = f.spawn('briarhog', 0, 107),
    b = f.spawn('puffcap', 4, 107),
    c = f.spawn('iceclaw', -4, 107)
  f.lock(g)
  assert.equal(f.locked, a)
  for (const e of [b, c, a]) {
    f.lock(g, true)
    assert.equal(f.locked, e)
    assert.equal(f.target, e)
    assert.equal(g.x + f.ox, 0)
    assert.equal(g.z + f.oz, 112)
  }
  f.lock(g)
  assert.equal(f.locked, null)
})

test('Packed creatures have real weighted limbs and finite inverse bind matrices', async () => {
  const { NodeIO } = await import('@gltf-transform/core')
  const io = new NodeIO()
  for (const [species, count] of Object.entries({
    briarhog: 22,
    iceclaw: 19,
    puffcap: 7,
    cinderfin: 9,
    warden: 9,
    hydra: 10,
    tempest: 32,
  })) {
    const root = (await io.read('public/assets/' + species + '.glb')).getRoot()
    const node = root.listNodes().find((n) => n.getMesh())
    const skin = node.getSkin()
    assert.ok(skin, species)
    assert.equal(skin.listJoints().length, count)
    assert.ok(skin.getInverseBindMatrices().getArray().every(Number.isFinite))
    const totals = new Float64Array(count)
    for (const p of node.getMesh().listPrimitives()) {
      const ids = p.getAttribute('JOINTS_0').getArray(),
        weights = p.getAttribute('WEIGHTS_0').getArray()
      assert.equal(weights.length, 4 * p.getAttribute('POSITION').getCount())
      for (let i = 0; i < weights.length; i += 4) {
        let sum = 0
        for (let j = i; j < i + 4; j++) {
          assert.ok(ids[j] < count && weights[j] >= 0)
          totals[ids[j]] += weights[j]
          sum += weights[j]
        }
        assert.ok(Math.abs(sum - 1) < 0.00001)
      }
    }
    assert.ok(
      totals.every((x) => x > 1),
      species + ' unweighted joint ' + totals,
    )
  }
})
test('A moving Briarback strikes once at contact, prior to the end of the lane', () => {
  const { g, f } = setup()
  const e = f.spawn('briarhog', 0, 106)
  f.attack(e)
  const hit = f.hazards[0]
  run(g, 0.84)
  assert.equal(f.life, vitality)
  run(g, 0.35)
  assert.ok(hit.contact.time < hit.end)
  assert.equal(f.life, vitality - hit.damage)
  run(g, 0.53)
  assert.equal(f.life, vitality - hit.damage)
})
test('Matriarch locks three distinct launch times and the cinematic freezes their progress', () => {
  const { g, f } = setup()
  const e = f.spawn('hydra', 0, 106)
  f.attack(e)
  assert.deepEqual(
    f.hazards.map((h) => h.side),
    [-1, 0, 1],
  )
  assert.ok(f.hazards.every((h) => h.start < h.launch && h.launch < h.end))
  run(g, 0.8)
  assert.deepEqual(
    f.hazards.map((h) => !!h.fired),
    [true, false, false],
  )
  const start = f.clock
  g.press('r')
  run(g, 0.5)
  assert.equal(f.clock, start)
  assert.deepEqual(
    f.hazards.map((h) => !!h.fired),
    [true, false, false],
  )
})

test('Swept collision stops a through-dash and slides oblique motion along a trunk across a cell boundary', () => {
  const { g, f } = setup()
  f.installSolids([{ x: 12, z: 100, r: 0.45, kind: 'tree' }])
  f.travel(g, { x: 9, z: 100 })
  g.x += 6
  f.resolve(g)
  assert.ok(f.x < 11.2 && f.x > 11.18)
  g.x += 1.2
  g.z += 1.2
  f.resolve(g)
  assert.ok(f.z > 101 && f.x < 12)
  assert.ok(Math.hypot(f.x - 12, f.z - 100) >= 0.81)
})
test('Enemy body separation cannot push Liora inside a trunk', () => {
  const { g, f } = setup()
  f.installSolids([{ x: 0, z: 107, r: 0.43, kind: 'tree' }])
  f.travel(g, { x: 0, z: 107.88 })
  f.spawn('briarhog', 0, 108.5)
  f.resolve(g)
  assert.ok(f.z >= 107.79 - 1e-6)
})

test('A fatal interruption cancels queued moves and pauses locomotion until waystone recovery', () => {
  for (const kit of kits)
    for (const hz of [30, 60, 120]) {
      const { g, f } = setup(kit)
      const owner = f.spawn('iceclaw', 0, 108)
      g.press('e')
      run(g, 0.1, 1, 0, hz)
      g.press('swap')
      assert.ok(g.pendingSwap)
      f.strike(g, { owner, x: f.x, z: f.z, r: 3, inner: 0, damage: 20000 })
      const start = [f.x, f.z]
      assert.equal(g.action, null)
      assert.equal(f.life, 0)
      g.press('q')
      g.press('swap')
      run(g, 2, 1, 0, hz)
      assert.deepEqual([f.x, f.z], start)
      assert.equal(g.kit, kit)
      assert.ok(!g.pendingSwap && !g.action && f.down > 1.95)
      run(g, 0.81, 0, 0, hz)
      assert.equal(f.down, 0)
      assert.equal(f.life, vitality)
      assert.ok(dist(f.x, f.z, shrines[f.zone]) < 1)
      g.press('attack')
      assert.ok(g.action)
    }
})

test('Falling creatures stop targeting and dealing damage while their poses settle', () => {
  for (const type of ['briarhog', 'iceclaw', 'puffcap', 'cinderfin', 'warden', 'hydra']) {
    const { g, f } = setup()
    const e = f.spawn(type, 0, 108)
    f.lock(g)
    f.attack(e)
    f.injure(g, e, 2e6)
    assert.equal(f.locked, null)
    assert.equal(f.injure(g, e, 2000), 0)
    assert.equal(f.kills, 1)
    run(g, 0.3)
    assert.equal(f.hazards.length, 0)
    assert.ok(!e.landed && !e.rush)
    run(g, 1.1)
    assert.ok(e.landed && g.time - e.defeatedAt < e.fallDuration)
    assert.equal(f.life, vitality)
    assert.equal(f.target, null)
    f.travel(g, { x: 48, z: -96 })
    e.respawn = f.clock + 0.25
    run(g, 1)
    assert.equal(e.hp, e.max)
    assert.equal(e.defeatedAt, undefined)
  }
})
test('Vael completes the third storm wave before starting the next attack', () => {
  const { g, f } = setup()
  f.travel(g, { x: 48, z: -89 })
  const e = f.spawn('tempest', 48, -100)
  e.attack = 1
  e.phase = 3
  e.aggro = true
  f.attack(e)
  run(g, 4.28)
  assert.equal(e.castType, 1)
  assert.ok(f.hazards.some((h) => h.done && h.inner === 6.12))
  run(g, 0.57)
  assert.equal(e.castType, 2)
})

test('A returning Briarback gives the falling player space after a lethal rush', () => {
  const { g, f } = setup()
  f.travel(g, { x: 48, z: -97 })
  const e = f.spawn('briarhog', 48, -102.2)
  e.aggro = true
  f.life = 900
  f.attack(e)
  run(g, 1.7)
  assert.ok(f.down > 0 && e.mode === 'return')
  const before = dist(f.x, f.z, e)
  assert.ok(before > 2)
  run(g, 1.94)
  assert.equal(dist(f.x, f.z, e), before)
  run(g, 1.64)
  assert.ok(dist(e.hx, e.hz, e) < 1.5)
})

test('Pagoda spires and windmills block movement along their full rotated footprint', () => {
  const { f } = setup()
  f.installSolids([])
  const spireBoxes = f.solids.filter((o) => o.hx && Math.hypot(o.x + 88, o.z + 119) < 10)
  assert.equal(spireBoxes.length, 2)
  const mainBox = spireBoxes.find((o) => o.hx > 6)
  const stairBox = spireBoxes.find((o) => o.hx < 4)
  assert.ok(mainBox && stairBox)
  // Flanking the front staircase lets Liora walk right up to the front railing without an invisible wall.
  const c = mainBox.c,
    s = mainBox.s
  const sideStart = {
    x: -88 + 4.5 * c + 8.5 * s,
    z: -119 - 4.5 * s + 8.5 * c,
  }
  const sideTarget = {
    x: -88 + 4.5 * c + 5.8 * s,
    z: -119 - 4.5 * s + 5.8 * c,
  }
  f.moveSolid(sideStart, sideTarget.x, sideTarget.z, 0.36)
  const sideLocalZ = (sideStart.x + 88) * s + (sideStart.z + 119) * c
  assert.ok(sideLocalZ < 6.2, `expected player to reach railing (~5.9m), got ${sideLocalZ}`)
  // Center approach stops tightly at the front staircase.
  const stairStart = {
    x: stairBox.x + s * (stairBox.hz + 2),
    z: stairBox.z + c * (stairBox.hz + 2),
  }
  assert.ok(f.moveSolid(stairStart, stairBox.x, stairBox.z, 0.36))
  const stairLz = (stairStart.x - stairBox.x) * s + (stairStart.z - stairBox.z) * c
  assert.ok(stairLz >= stairBox.hz + 0.35, `expected stairLz >= ${stairBox.hz + 0.35}, got ${stairLz}`)
  // Windmill footprint also blocks a dash aimed at its wall.
  const mill = f.solids.find((o) => o.hx && Math.hypot(o.x + 17, o.z - 82) < 2)
  assert.ok(mill && mill.hx > 5 && mill.hz > 2.5)
  const p = {
    x: mill.x + mill.c * (mill.hx + 1.5),
    z: mill.z - mill.s * (mill.hx + 1.5),
  }
  assert.ok(f.moveSolid(p, mill.x, mill.z, 0.36))
  const lx = (p.x - mill.x) * mill.c - (p.z - mill.z) * mill.s
  assert.ok(lx >= mill.hx + 0.35, `expected lx >= ${mill.hx + 0.35}, got ${lx}`)
})

test('Vael prowls dynamically and executes aerial storm swoops with clean touchdown', () => {
  const { g, f } = setup()
  f.travel(g, { x: altar.x, z: altar.z + 10 })
  f.awaken()
  const b = f.boss
  b.aggro = true
  b.ready = f.clock + 8
  b.nextSwoop = f.clock + 0.1
  const sx = b.x,
    sz = b.z
  let peakAir = 0,
    sawSwoop = false
  for (let i = 0; i < 150; i++) {
    run(g, 1 / 60)
    if (b.swoop) sawSwoop = true
    if ((b.airY || 0) > peakAir) peakAir = b.airY
  }
  assert.ok(sawSwoop, 'Vael should trigger an aerial storm swoop')
  assert.ok(peakAir > 3.2, `expected Vael flight height > 3.2m, got ${peakAir}`)
  assert.equal(b.swoop, null, 'Vael should finish swoop and touch down')
  assert.equal(b.air, 0)
  assert.ok(Math.hypot(b.x - sx, b.z - sz) > 3.5, 'Vael should reposition significantly')
  // After landing, Vael keeps prowling around the challenger instead of standing frozen.
  const lx = b.x,
    lz = b.z
  run(g, 0.8)
  assert.ok(Math.hypot(b.x - lx, b.z - lz) > 1.5, 'Vael should prowl continuously between casts')
})

test('Thunderweave damages the marked pack, keeping distant enemies and empty ground safe', () => {
  const { g, f } = setup('skyweaver')
  const primary = f.spawn('hydra', 0, 105)
  const close = f.spawn('iceclaw', 2.7, 105)
  const far = f.spawn('iceclaw', 5.5, 105)
  primary.stagger = close.stagger = far.stagger = 50
  f.locked = primary
  g.press('g')
  run(g, 2)
  assert.ok(primary.hp < primary.max)
  assert.ok(close.hp < close.max)
  assert.equal(far.hp, far.max)
  assert.equal(g.total, primary.max - primary.hp + close.max - close.hp)
  const empty = setup('skyweaver').g
  empty.press('g')
  run(empty, 2)
  assert.equal(empty.total, 0)
})
