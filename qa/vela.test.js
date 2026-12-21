import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Combat } from '../src/combat.js'
import { Gait, bowStride, cycleDistance } from '../src/gait.js'
import { Expedition } from '../src/expedition/field.js'
import { BossRift } from '../src/rift/duel.js'
import { atCrest, bowCues, bowMoves, gap, hasReturn, strung, pinLife } from '../src/vela/moves.js'

function setup(Type = Combat, hz = 60) {
  const hit = [],
    sounds = [],
    splash = []
  const g = new Type(
    (event, d) => {
      if (event === 'hit') hit.push([d.a.id, d.i, d.power, !!d.a.crest, !!d.a.returning])
      if (event === 'cue') sounds.push(d[0])
      if (event === 'splash') splash.push(d.e)
    },
    'vela',
    Type === Expedition ? 19 : undefined,
  )
  const f = g.field
  if (f?.rift) {
    g.lockWeapon = true
    f.begin(g)
    f.idle = 60
  }
  if (f?.enemies) {
    f.enemies = []
    f.solids = []
  }
  function until(done, x = 0, z = 0) {
    for (let i = 0; i < 10 * hz && !done(); i++) g.tick(1 / hz, x, z, false)
    assert(done(), 'timed out in ' + g.action?.id + ' at ' + g.time)
  }
  function cast(k, x, z) {
    g.press(k)
    if (k === 'attack') assert.match(g.action?.id, /^[abc]$/)
    else assert.equal(g.action?.id, k)
    until(() => !g.action, x, z)
  }
  const advance = (s) => {
    const end = g.time + s
    until(() => g.time >= end)
  }
  return { g, f, hit, sounds, splash, until, cast, advance }
}
test('Vela limits sprint cadence while retaining movement speed and alternating footfalls', () => {
  for (const hz of [30, 60, 120]) {
    const gait = new Gait(),
      steps = []
    for (let i = 0; i < hz; i++)
      gait.advance(7.9 / hz, 1 / hz, true, (_, side) => steps.push(side), bowStride)
    assert.deepEqual(steps, ['left', 'right', 'left', 'right'])
    assert(Math.abs(gait.speed - 7.9) < 1e-6)
    assert(Math.abs(gait.phase - 0.04) < 1e-6)
    const phase = gait.phase
    gait.advance(0.1, 1 / hz, false, () => {})
    assert(Math.abs(gait.phase - phase - 0.1 / cycleDistance) < 1e-6)
  }
})
test('Vela uses a finite cable, even when the endpoints coincide', () => {
  assert.equal(gap(0, 0, 3, 0, 6, 0), 3)
  assert.equal(gap(0, 0, 3, 4, 3, 4), 5)
  assert.equal(gap(0, 0, -1, 2, 1, 2), 2)
})
for (const hz of [30, 60, 120]) {
  test('A hook and exactly one reverse ride follow the stored corner at ' + hz + ' Hz', () => {
    const { g, hit, until, cast } = setup(Combat, hz)
    cast('q')
    const pin = g.pin
    assert(strung(g))
    g.press('e')
    until(() => g.action.t >= 0.382)
    assert(atCrest(g.action))
    const x = g.x,
      z = g.z
    assert(!strung(g))
    g.press('f')
    assert(g.action.crest)
    until(() => g.action.t >= 0.482)
    assert(hasReturn(g))
    assert.equal(g.pin.x, x)
    assert.equal(g.pin.z, z)
    g.press('f')
    until(() => g.action?.returning)
    assert(Math.hypot(g.x - pin.x, g.z - pin.z) < 0.04)
    until(() => !g.action)
    assert(Math.hypot(g.x - x, g.z - z) < 0.04)
    assert.deepEqual(
      hit.map((h) => [h[0], ...h.slice(3)]),
      [
        ['q', false, false],
        ['e', false, false],
        ['f', true, false],
        ['f', false, true],
      ],
    )
    g.press('f')
    assert(!g.action && !hasReturn(g) && g.cd.f > 0)
  })
  test('A fresh tack from either shoulder swings to the far side at ' + hz + ' Hz', () => {
    const tracks = []
    for (const side of [-1, 1]) {
      const { g, hit, until } = setup(Combat, hz)
      g.steer = side
      g.x = 0
      g.z = 4.5
      g.press('e')
      until(() => g.action.t > 0.422)
      tracks.push(g.x)
      until(() => !g.action)
      assert.equal(hit.length, 2)
      assert(g.z < 0 && strung(g))
      assert.equal(g.pin.z, 4.5)
    }
    assert(tracks[0] < -1.35 && tracks[1] > 1.35)
  })
  test('Steer a caught draw, bend an off-axis ride, and rewind at ' + hz + ' Hz', () => {
    for (const side of [-1, 1]) {
      const { g, hit, cast, until } = setup(Combat, hz)
      g.x = 0
      g.z = 4.6
      cast('q')
      g.cd.f = 8
      g.cd.e = 7
      g.press('r')
      until(() => g.action.t > 2.77)
      g.steer = side
      g.press('attack')
      assert(g.action.caught)
      until(() => !g.action)
      assert(g.x * side > 2.8 && g.pin.caught && !strung(g))
      assert.equal(g.cd.e + g.cd.f, 0)
      cast('f')
      assert(hasReturn(g))
      cast('f')
      assert.equal(hit.map((h) => h[0]).join(''), 'qrrff')
    }
  })
}
test('The second draw tolerates a missed input, suppresses mashing and preserves the ordinary release', () => {
  for (const timing of [0, 2.37, 3.3]) {
    const { g, until, hit } = setup()
    g.press('r')
    g.steer = -1
    if (timing) {
      until(() => g.action.t >= timing)
      g.press('attack')
      if (timing < 2.6) {
        until(() => g.action.t >= 2.77)
        g.press('attack')
      }
    }
    until(() => !g.action)
    assert(!g.pin.caught && strung(g))
    assert.equal(hit.length, 2)
    assert.equal(g.cd.f, 0)
  }
})
test('J can strafe. A taut line boosts basic shots, shortens E and lasts through the third draw', () => {
  const { g, cast, hit } = setup()
  const start = g.x
  cast('attack', 1, 0)
  assert(g.x > start + 1)
  assert.equal(hit[0][2], bowMoves.a.power)
  cast('q')
  g.cd.e = 8
  const t = g.time,
    expires = g.pin.until
  for (let i = 0; i < 3; i++) cast('attack')
  assert(strung(g))
  assert(hit[2][2] >= bowMoves.a.power * 1.45)
  assert(Math.abs(8 - g.cd.e - (g.time - t) - 1.95) < 1e-5)
  assert(g.pin.until > expires + 1 && g.pin.until - g.time < pinLife)
})
test('An off-axis F still travels to the pin, but cannot hit a remote enemy or exchange ends', () => {
  const { g, cast, hit } = setup()
  cast('q')
  g.x = 5
  g.z = 0
  const pin = g.pin
  assert(!strung(g))
  cast('f')
  assert.equal(g.pin, pin)
  assert(Math.hypot(g.x - pin.x, g.z - pin.z) < 0.03)
  assert.equal(hit.length, 1)
})
test('Jumping the chime cannot earn a return. Waiting loses the kink but preserves the ride', () => {
  for (const t of [0.18, 0.42, 0.593]) {
    const { g, until, cast, advance } = setup()
    cast('q')
    g.press('e')
    until(() => g.action.t >= t)
    g.press('f')
    assert.equal(!!g.action.crest, t === 0.42)
    until(() => !g.action)
    if (t === 0.42) {
      assert(hasReturn(g))
      advance(1.5)
      assert(g.pin && !hasReturn(g))
      g.press('f')
      assert(!g.action.bend)
    } else assert(g.cd.f > 0)
  }
})
test('Q does not plant on a miss. Switching clears the pin without clearing cooldowns', () => {
  const { g, cast, advance } = setup()
  cast('q')
  g.press('swap')
  assert(!g.pin && !g.bow)
  g.selectKit('vela')
  assert(g.cd.q > 0)
  advance(4)
  cast('q')
  advance(6.1)
  assert(!g.pin)
  const far = setup(Expedition)
  const e = far.f.spawn('hydra', 0, 91)
  e.stagger = 99
  far.f.locked = e
  far.cast('q')
  assert(!far.g.pin)
  far.cast('r')
  assert.equal(far.g.total, 0)
  assert(!far.g.pin)
})
test('The field sweep strikes bystanders once each along both halves of the flight', () => {
  const { g, f, splash, cast } = setup(Expedition)
  const primary = f.spawn('hydra', 0, 106)
  const near = f.spawn('iceclaw', 0.45, 109.5),
    far = f.spawn('briarhog', -0.4, 103.72)
  const outside = f.spawn('iceclaw', 2.42, 103.72)
  for (const e of f.enemies) e.stagger = 10
  f.locked = primary
  cast('f')
  assert.equal(splash.length, 2)
  assert(splash[0] === near && splash[1] === far)
  assert(primary.hp < primary.max && outside.hp === outside.max && g.pin)
})
test('Switching target keeps the pin fixed. The second opponent can sidestep the stored bend', () => {
  const { g, f, cast, until, hit } = setup(Expedition)
  const first = f.spawn('hydra', 0, 106),
    second = f.spawn('iceclaw', 5, 108)
  first.stagger = second.stagger = 99
  f.locked = first
  cast('q')
  const pin = g.pin
  assert(strung(g))
  f.lock(g, true)
  until(() => f.target === second)
  assert.equal(g.pin, pin)
  assert(!strung(g))
  f.lock(g, true)
  until(() => f.target === first)
  g.press('e')
  until(() => g.action.t > 0.39)
  g.press('f')
  until(() => !g.action)
  assert(hasReturn(g))
  first.x += 5
  cast('f')
  assert.equal(hit.filter((h) => h[0] === 'f').length, 1)
})
test('Neither a shot nor a vault goes through a solid wall', () => {
  for (const k of ['q', 'f']) {
    const { g, f, cast } = setup(Expedition)
    f.installSolids([{ x: 0, z: 108.7, r: 4, hx: 4, hz: 0.13, c: 1, s: 0 }])
    const e = f.spawn('iceclaw', 0, 107.6)
    e.stagger = 100
    cast(k)
    assert.equal(g.total, 0)
    assert(f.z > 109.18)
    assert(!g.pin)
  }
})
test('A trunk catches the pin behind the target and severs a line crossed while strafing', () => {
  const { g, f, cast, until } = setup(Expedition)
  const e = f.spawn('hydra', 0, 106)
  e.stagger = 100
  f.installSolids([
    { x: 0, z: 103, r: 0.4 },
    { x: 1, z: 110, r: 0.31 },
  ])
  cast('q')
  assert(g.total > 0 && strung(g))
  assert(Math.abs(g.pin.z - 103.76) < 0.001)
  until(() => f.x >= 1.85, 1, 0)
  assert(!g.pin)
})
test('Boss Rift holds the loadout, registers the line and clears it at the end', () => {
  const { g, f, cast } = setup(BossRift)
  cast('q')
  assert(g.total > 0 && g.pin)
  g.press('swap')
  assert(g.bow)
  cast('f')
  assert.equal(g.hits, 2)
  f.end(g, false)
  assert(!g.pin)
})
test('Vela has packed geometry, a sea plate and all sixteen stereo action sounds', () => {
  for (const s of ['vela', 'vela-cetus']) {
    const bytes = fs.readFileSync('public/assets/' + s + '.glb')
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
    assert.equal(bytes.readUInt32LE(8), bytes.length)
  }
  assert(fs.statSync('public/assets/vela-sea.jpg').size > 40000)
  assert.equal(new Set(bowCues).size, 16)
  for (const key of bowCues) {
    const bytes = fs.readFileSync('public/sfx/' + key + '.wav')
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    assert.equal(bytes.readUInt16LE(22), 2)
    assert.equal(bytes.readUInt32LE(24), 32000)
  }
})
