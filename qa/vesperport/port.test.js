import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 as V } from 'three'
import { startPhysics, City, tick } from '../../src/vesperport/physics.js'
import { speechEnvelope } from '../../src/vesperport/sound.js'
import { Grimoire } from '../../src/vesperport/magic.js'
import { support, layout } from '../../src/vesperport/district.js'
await startPhysics()
function start(t) {
  const city = new City(87)
  t.after(() => city.dispose())
  return city
}
test('a single pier can bridge, an isolated storey cannot', () => {
  const block = layout().buildings[0]
  for (const p of block.parts) {
    p.fixed = true
    p.hp = p.hardness
  }
  const drop = (p) => {
    p.fixed = false
  }
  drop(block.rings[0][0])
  support(block, drop)
  assert.ok(block.rings[1][0].fixed)
  block.rings[0].forEach(drop)
  support(block, drop)
  assert.ok(block.parts.every((p) => !p.fixed))
})
test('a small blow cracks, a fast loose bay fractures, recall reconnects its colliders', (t) => {
  const c = start(t),
    b = c.buildings[0],
    p = b.rings[0].find((p) => p.kind === 'shop')
  c.weaken(p, 0.45)
  assert.ok(p.fixed && p.hp < p.hardness)
  c.weaken(p, 2, new V(0, 5, 16))
  p.body.setGravityScale(-0.13, true)
  c.fracture(p)
  assert.equal(c.chips.size, 4)
  assert.ok(!p.body.isEnabled() && p.children.every((x) => x.body.isDynamic() && x.body.mass() > 0))
  for (let i = 0; i < 32; i++) c.step()
  assert.ok(p.children[0].pos.distanceTo(p.home) > 2)
  c.mend(p.home, 13)
  for (let i = 0; i < 135; i++) c.step()
  assert.equal(c.chips.size, 0)
  assert.ok(p.fixed && p.body.isEnabled() && p.body.isFixed() && p.hp === p.hardness && !p.col.isSensor())
  assert.ok(p.pos.distanceTo(p.home) < 0.001)
  c.free(p)
  assert.equal(p.body.gravityScale(), 1)
})
test('all spells integrate at 60 Hz and restore gravity after inversion', (t) => {
  const c = start(t),
    m = new Grimoire(c, {}, () => {}),
    v = new V(0, 0, -1)
  function cast(i, target) {
    assert.ok(m.trigger(i, target, v))
    for (let j = 0; j < 420 && m.active; j++) {
      m.update(tick, 0)
      c.step()
    }
    assert.equal(m.active, null)
  }
  cast(0, new V(12, 2.2, 18))
  assert.ok(c.fallen > 0)
  cast(1, new V(10, 2, 18))
  assert.ok(c.held.length > 0)
  cast(1, new V(-9, 4, 18))
  assert.equal(c.held.length, 0)
  cast(2, new V(12, 3, 17))
  assert.ok(c.rebuilt > 0)
  cast(4, new V(-12, 4, -12))
  for (const p of c.moving) assert.equal(p.body.gravityScale(), 1)
  cast(5, new V(0, 6, 1))
  cast(3, new V(0, 2, 3))
  assert.ok(c.feet.z < 7)
  assert.ok(c.chain > 0 && c.fractures > 0 && c.chips.size <= 448)
  for (const p of c.moving) assert.ok(Number.isFinite(p.pos.length()))
})
test('the five bells can be claimed once each, even after repair', (t) => {
  const c = start(t)
  for (const p of c.pieces.filter((p) => p.relic)) {
    c.free(p)
    c.mend(p.home, 2)
    for (let i = 0; i < 140; i++) c.step()
    assert.ok(p.fixed)
    c.free(p)
  }
  assert.equal(c.found, 5)
})
test('a moving carriage can be boarded, steered, and left', (t) => {
  const c = start(t),
    p = c.traffic[0]
  c.warp(new V(p.pos.x, 1.9, p.pos.z))
  assert.ok(c.board())
  const at = c.ride.pos.clone()
  for (let i = 0; i < 45; i++) {
    c.steer(1, 0, false)
    c.step()
  }
  assert.ok(c.ride.pos.distanceTo(at) > 2)
  c.board()
  assert.equal(c.ride, null)
  assert.ok(!c.collider.isSensor())
})
test('silk kills a resident once, their solid body falls, and recall brings them back', (t) => {
  const c = start(t),
    r = c.residents,
    p = c.locals.at(-1)
  const spell = { i: 0, p: p.pos.clone().setY(0.95), f: new V(0, 0, -1), right: new V(1, 0, 0) }
  const origin = p.pos.clone()
  r.spell(spell)
  const total = r.losses
  assert.ok(total > 0 && p.dead && !p.col.isSensor() && p.body.isDynamic())
  r.spell(spell)
  assert.equal(r.losses, total)
  for (let j = 0; j < 96; j++) c.step()
  assert.ok(p.pos.distanceTo(origin) > 0.2)
  c.mend(origin, 14)
  assert.ok(!p.dead && p.col.isSensor() && p.body.isKinematic())
  assert.equal(p.pos.distanceTo(origin), 0)
  assert.ok(r.restored > 0 && r.losses === r.restored + r.dead)
  assert.ok(r.alarms > 0 && r.said.length > 0)
})
test('a fast piece of falling stone is lethal through an actual Rapier sensor event', (t) => {
  const c = start(t),
    p = c.locals.at(-1),
    b = c.pieces.find((b) => b.kind === 'crate')
  c.free(b)
  p.pause = 10
  const at = new V(0, 6, 16)
  p.pos.set(0, 0, 16)
  p.body.setTranslation({ x: 0, y: 0.86, z: 16 }, true)
  b.body.setTranslation(at, true)
  b.pos.copy(at)
  b.body.setLinvel({ x: 0, y: -13, z: 0 }, true)
  for (let i = 0; i < 43; i++) c.step()
  assert.ok(p.dead)
  assert.equal(p.cause, 'debris')
})
test('stasis locks debris in place, blocks recall, and relaunches it as a salvo', (t) => {
  const c = start(t)
  const b = c.pieces.find((b) => b.street && b.pos.distanceTo(c.feet) < 8)
  c.free(b, new V(0, 12, 0))
  for (let i = 0; i < 10; i++) c.step()
  const origin = b.pos.clone()
  const direction = new V(0, 0, -1)
  assert.ok(c.suspend(new V(0, 8, 0), direction))
  c.mend(origin, 2)
  for (let i = 0; i < 35; i++) c.step()
  assert.ok(b.frozen && !b.repair && b.pos.distanceTo(origin) < 0.001)
  assert.ok(c.suspend(new V(0, 12, -20), direction))
  assert.ok(!b.frozen && b.body.isDynamic() && b.body.linvel().z < -20)
  assert.equal(c.castsOfRain, 1)
})
test('a horizontal slab splits into four colliding cells and joins the building again', (t) => {
  const c = start(t),
    b = c.buildings[1].floors[0][0]
  c.free(b)
  c.fracture(b)
  assert.equal(b.children.length, 4)
  for (const fragment of b.children) {
    assert.ok(fragment.body.mass() > 0)
    assert.ok(Math.abs(fragment.home.y - b.home.y) < 0.001)
  }
  c.mend(b.home, 8)
  for (let j = 0; j < 126; j++) c.step()
  assert.ok(b.fixed && !b.children && b.body.isEnabled())
})

test('the speech envelope follows syllables and closes during a pause', () => {
  const samples = new Float32Array(32000)
  samples.fill(0.2, 8000, 16000)
  samples.fill(-0.12, 24000, 28800)
  const levels = speechEnvelope({ sampleRate: 32000, getChannelData: () => samples })
  assert.equal(levels[0], 0)
  assert.ok(levels[20] > 0.95)
  assert.ok(levels[44] < 0.02)
  assert.ok(levels[50] > 0.5 && levels[50] < 0.7)
  assert.ok(levels.every((n) => n >= 0 && n <= 1))
})
