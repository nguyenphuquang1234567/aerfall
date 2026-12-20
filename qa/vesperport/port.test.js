import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 as V } from 'three'
import { bloodEffects } from '../../src/vesperport/blood.js'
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
  p.body.setTranslation({ x: 0, y: p.chest, z: 16 }, true)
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

test('all nine supplied avatars have a matching voice and react independently', (t) => {
  const c = start(t)
  assert.equal(c.locals.length, 108)
  assert.equal(new Set(c.locals.map((p) => p.model)).size, 9)
  for (const p of c.locals) assert.equal(p.actor === 'atsushi', [1, 5].includes(p.model))
  const residents = c.locals.slice(0, 5)
  for (const [i, p] of residents.entries()) p.pos.set(i - 2, 0, 13)
  const at = new V(0, 1, 16)
  c.residents.panic(at, 4)
  at.setScalar(70)
  assert.equal(new Set(residents.map((p) => p.panicMode)).size, 3)
  assert.ok(residents.every((p) => p.threat.z === 16 && p.flee.z < 0 && p.fear > 0))
  for (let i = 0; i < 67; i++) c.step()
  assert.ok(residents.filter((p) => p.speed > 3).length >= 3)
})

test('a warning propagates to bystanders outside the original radius only once', (t) => {
  const c = start(t)
  const [first, next] = c.locals
  first.pos.set(0, 0, 16)
  next.pos.set(2.4, 0, 16)
  const at = new V(0, 0, 16.2)
  c.residents.panic(at, 0.45)
  assert.equal(next.fear, 0)
  const firstPause = first.pause
  c.residents.panic(at, 0.45)
  assert.equal(first.pause, firstPause)
  for (let i = 0; i < 45; i++) c.step()
  assert.ok(next.fear > 0)
  assert.equal(next.threat.distanceTo(at), 0)
  assert.equal(next.relay, 0)
})

test('a flying crate provokes an evasive step before contact', (t) => {
  const c = start(t)
  const p = c.locals[3],
    b = c.pieces.find((b) => b.kind === 'crate')
  p.pos.set(0, 0, 15)
  c.free(b)
  b.pos.set(0, 2, 20)
  b.body.setTranslation(b.pos, true)
  b.body.setLinvel({ x: 0, y: 0, z: -15 }, true)
  b.speed = 15
  c.residents.incoming()
  assert.ok(c.residents.dodges > 0 && p.fear > 0 && Math.abs(p.flee.x) > 0.9)
  assert.equal(p.dead, false)
  for (let i = 0; i < 10; i++) c.step()
  assert.ok(Math.abs(p.pos.x) > 0.01)
})

test('fall, witness, renewed danger and recall release physical joints and the reserved witness', (t) => {
  const c = start(t)
  const r = c.residents,
    p = c.locals[5]
  const count = () => [c.world.bodies.len(), c.world.colliders.len(), c.world.impulseJoints.len()]
  const [nb, nc, nj] = count()
  p.pos.set(-0.7, 0, 14)
  r.fall(p, new V(0.3, 3.6, -2), 'test')
  assert.deepEqual(count(), [nb + 8, nc + 9, nj + 8])
  for (let i = 0; i < 18 * 60 && !p.helper?.kneel; i++) c.step()
  assert.ok(p.helper?.kneel && r.vigils > 0)
  const helper = p.helper
  r.panic(helper.pos, 1, 'wall')
  assert.ok(!p.helper && !helper.checking && !helper.kneel && helper.fear > 0)
  for (let i = 0; i < 3; i++) {
    const pos = p.pos.clone()
    r.mend(pos, 3)
    assert.ok(!p.dead && !p.fallen && p.col.isSensor())
    assert.deepEqual(count(), [nb, nc, nj])
    assert.ok(p.recallFrom.distanceTo(pos) < 0.1)
    if (i < 2) r.fall(p, new V(0, 3, 0), 'test')
  }
})

test('a lethal hit scatters drops, stains the ground, pools once and reverses on recall', (t) => {
  const c = start(t)
  const scene = new Scene()
  const fx = bloodEffects(scene, c, false)
  const p = c.locals[5]
  c.notify = (type, pos, citizen) => {
    if (type === 'loss') fx.loss(citizen)
    if (type === 'revive') fx.revive(citizen)
  }
  p.pos.set(-0.7, 0, 14)
  c.residents.fall(p, new V(0.3, 3.6, -2), 'silk')
  c.residents.fall(p, new V(0, 0, 0), 'silk')
  fx.update(c.time)
  assert.equal(fx.stats.bursts, 1)
  assert.equal(fx.stats.drops, 19)
  for (let i = 0; i < 210; i++) {
    c.step()
    fx.update(c.time)
  }
  assert.equal(fx.stats.drops, 0)
  assert.equal(fx.stats.pooled, 1)
  assert.ok(fx.stats.marks > 1)
  assert.ok(scene.children[1].instanceMatrix.array.every(Number.isFinite))
  const marks = fx.stats.marks
  c.residents.mend(p.pos.clone(), 3)
  fx.update(c.time)
  assert.equal(fx.stats.marks, 0)
  assert.equal(fx.stats.cleared, marks)
  assert.ok(Math.abs(p.col.halfHeight() + p.col.radius() - p.chest) < 1e-5)
  fx.dispose()
  assert.equal(scene.children.length, 0)
})

test('touch and reduced-motion bursts stay bounded and an early recall cancels pending drops', (t) => {
  const c = start(t)
  const scene = new Scene()
  const fx = bloodEffects(scene, c, true)
  const a = c.locals[0],
    b = c.locals[1]
  c.notify = (type, pos, p) => {
    if (type === 'loss') fx.loss(p, p === a)
    if (type === 'revive') fx.revive(p)
  }
  c.residents.fall(a, new V(2, 2, 0), 'silk')
  c.residents.fall(b, new V(0, 2, 2), 'silk')
  fx.update(c.time)
  assert.equal(fx.stats.drops, 5 + 12)
  c.residents.mend(a.pos.clone(), 1)
  fx.update(c.time)
  assert.equal(fx.stats.drops, 12)
  for (const p of c.locals.slice(2, 17)) c.residents.fall(p, new V(1, 1, 2), 'debris')
  fx.update(c.time)
  assert.equal(fx.stats.drops, 150)
  c.residents.mend(new V(), 200)
  fx.update(c.time + 1)
  assert.equal(fx.stats.drops + fx.stats.marks + fx.stats.pooled, 0)
  fx.dispose()
})

test('resting debris retains collision and takes a new impulse after a mass collapse', (t) => {
  const c = start(t)
  const box = c.pieces.find((p) => p.kind === 'crate')
  c.free(box)
  box.body.setTranslation(new V(0, 0.5 * box.size.y, 14), true)
  for (let i = 0; i < 100; i++) c.step()
  assert.ok(box.speed < 0.11)
  box.body.wakeUp()
  for (let i = 0; i < 3; i++) c.restPiles()
  assert.ok(box.body.isSleeping() && box.body.isDynamic() && !box.col.isSensor())
  const startY = box.pos.y
  c.launch(box, new V(0, 10, 0))
  assert.ok(!box.body.isSleeping())
  for (let i = 0; i < 10; i++) c.step()
  assert.ok(box.pos.y > startY + 0.3)
})
