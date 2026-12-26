import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Group, Matrix4 } from 'three'
import { Combat } from '../src/combat.js'
import { Expedition } from '../src/expedition/field.js'
import { BossRift } from '../src/rift/duel.js'
import { canCatch, fulmenCues, hammerPower } from '../src/fulmen/moves.js'
import { layer } from '../src/fulmen/materials.js'
import { raptor } from '../src/fulmen/raptor.js'

test('The thunderbird fits the original triangle budget through reveal, dive and return', () => {
  for (const touch of [false, true]) {
    const root = new Group()
    const pipe = { staffAxes: new Matrix4() }
    const layers = [
      layer(root, pipe, 'Flight feathers', 'PLUME', 7, touch ? 6500 : 12200, true),
      layer(root, pipe, 'Pinions', 'METAL', 8, touch ? 8500 : 12000, true),
      layer(root, pipe, 'Filigree', 'LIGHT', 11, touch ? 11000 : 16500),
    ]
    const draw = raptor(...layers, touch)
    for (const t of [2.4, 2.73, 3.12, 3.8, 4.27, 4.82]) {
      for (const layer of layers) layer.begin(t)
      draw({ t, bearing: 1.25, caught: t > 3 })
      let triangles = 0
      for (const layer of layers) {
        layer.end()
        if (!layer.mesh.visible) continue
        const { attributes, drawRange } = layer.mesh.geometry
        assert.ok(drawRange.count <= attributes.position.count)
        for (const attr of Object.values(attributes))
          assert.ok(attr.array.subarray(0, drawRange.count * attr.itemSize).every(Number.isFinite))
        triangles += drawRange.count / 3
      }
      assert.equal(triangles > 0, t > 2.52 && t < 4.719)
      assert.ok(triangles <= (touch ? 2316 : 4080))
    }
    assert.equal(root.children.length, layers.length)
    for (const layer of layers) layer.dispose()
  }
})

function run(Type = Combat, hz = 60) {
  const hits = [],
    cues = [],
    splash = []
  const g = new Type(
    (ev, d) => {
      if (ev === 'hit') hits.push([d.a.id, d.i, d.power, d.a.t])
      if (ev === 'cue') cues.push(d[0])
      if (ev === 'splash') splash.push(d.e)
    },
    'fulmen',
    Type === Expedition ? 19 : undefined,
  )
  const f = g.field
  if (f?.rift) {
    f.begin(g)
    f.idle = 80
    g.lockWeapon = true
  }
  if (f?.enemies) {
    f.enemies = []
    f.solids = []
    f.installSolids([])
  }
  function until(done, x = 0, z = 0, hold = false) {
    for (let i = 0; i < 8 * hz && !done(); i++) g.tick(1 / hz, x, z, hold)
    assert(done(), 'stalled in ' + g.action?.id + ' at ' + g.time)
  }
  const idle = () => until(() => !g.action)
  const at = (t) => until(() => g.action?.t >= t)
  function cast(key, x, z) {
    g.press(key)
    const a = g.action
    if (key === 'attack') assert.match(a?.id, /^[abc]$/)
    else assert.equal(a?.id, key)
    until(() => !g.action, x, z)
    return a
  }
  return { g, f, until, idle, at, cast, hits, cues, splash }
}

for (const hz of [24, 60, 120]) {
  test('Fulmen has a continuous heavy string and one hit per crossed mark at ' + hz + ' Hz', () => {
    const { g, hits, until, idle, cast, cues } = run(Combat, hz)
    until(() => hits.length === 3, 0, 0, true)
    idle()
    assert.deepEqual(
      hits.map((h) => h[0]),
      ['a', 'b', 'c'],
    )
    for (const [k, i, , t] of hits) assert(Math.abs(t - g.moves[k].hit[i]) <= 1 / hz + 1e-6)
    cast('q')
    assert(g.post && g.cd.q === 0)
    g.cd.f = 4
    const time = g.time
    for (const k of 'abc') {
      const a = cast('attack')
      assert(a.remote && a.id === k && a.destination === g.post)
    }
    assert(Math.abs(g.cd.f - (4 - (g.time - time) - 3 * 0.34)) < 1e-6)
    const recall = cast('q')
    assert(recall.recall && g.cd.q > 0 && !g.post)
    assert.equal(g.chimes, 0)
    cast('e')
    cast('f')
    cast('r')
    assert.deepEqual(
      hits.map((h) => h[0]),
      'abcqabcqeefffrrr'.split(''),
    )
    assert.equal(g.loft, 0)
    assert(cues.includes('fu_fall'))
  })
  test('A fresh recall catches once, buffers J and repays flight time at ' + hz + ' Hz', () => {
    const { g, hits, at, until, cast } = run(Combat, hz)
    cast('q')
    g.cd.e = 4
    g.press('q')
    at(0.174)
    assert(canCatch(g.action))
    g.press('attack')
    assert(!canCatch(g.action))
    g.press('attack')
    at(0.42)
    assert.equal(g.chimes, 1)
    assert(g.cd.e < 1.48 && g.cd.e > 1.36)
    until(() => !g.action)
    assert.deepEqual(
      hits.map((h) => h[0]),
      ['q', 'q', 'a'],
    )
    g.press('f')
    assert.equal(g.action.load, 1)
    assert.equal(g.chimes, 0)
    at(0.868)
    g.press('attack')
    until(() => !g.action)
    assert.equal(g.chimes, 1)
    assert.equal(g.cd.e, 0)
  })
  test('Skyhook can trade the descent for three airborne rebounds at ' + hz + ' Hz', () => {
    const { g, hits, at, cast, idle } = run(Combat, hz)
    cast('q')
    g.press('e')
    at(0.476)
    assert(g.action.post && !g.post)
    assert(g.loft > 2.57)
    g.press('f')
    assert.equal(g.action.id, 'f')
    assert.equal(hammerPower(g.action, 0), 1.23)
    idle()
    assert.deepEqual(
      hits.map((h) => h[0]),
      ['q', 'e', 'f', 'f', 'f'],
    )
    assert.equal(g.loft, 0)
  })
  test(
    'R consumes three chimes. Only a fresh ring followed by contact refreshes flight at ' + hz + ' Hz',
    () => {
      const { g, at, idle, hits } = run(Combat, hz)
      g.chimes = 3
      g.cd.q = g.cd.e = 12
      g.press('r')
      assert.equal(g.chimes, 0)
      at(1.33)
      g.press('attack')
      assert(!g.action.caught)
      at(2.13)
      g.press('attack')
      assert(g.action.caught)
      at(3.81)
      assert(g.cd.q > 0 && g.cd.e > 0)
      idle()
      assert.equal(g.cd.e + g.cd.q, 0)
      assert.equal(hits.length, 3)
      assert.equal(hits[2][2], Math.round(1820 * 3.36 * 1.39 * 1.25 * 1.03))
      assert(g.cd.r > 0 && g.loft === 0)
    },
  )
}
test('Holding J through a return and the bell swing does not grant a timing bonus', () => {
  for (const key of ['q', 'r']) {
    const { g, cast, until } = run()
    if (key === 'q') cast('q')
    g.press(key)
    const a = g.action
    until(() => g.action !== a, 0, 0, true)
    assert(!a.caught && !g.chimes)
  }
})
test('Out-of-window taps and a missed finisher cannot reset skills', () => {
  const { g, cast, at, idle } = run()
  cast('q')
  g.press('q')
  at(0.434)
  g.press('attack')
  idle()
  assert.equal(g.chimes, 0)
  g.cd.q = g.cd.e = 12
  g.press('r')
  at(2.04)
  g.press('attack')
  g.restore = g.time + 8
  idle()
  assert(g.cd.q > 0 && g.cd.e > 0)
})
test('Strafing changes the parked side. The airborne steering input changes the exit', () => {
  const left = run(),
    right = run()
  left.cast('q', -1, 0)
  right.cast('q', 1, 0)
  assert(left.g.post.x < -2.6 && right.g.post.x > 2.6)
  left.cast('e', -1, 0)
  right.cast('e', 1, 0)
  assert(Math.hypot(left.g.x - right.g.x, left.g.z - right.g.z) > 0.5)
})
test('An evade interrupts Cross Peal, recalls the head and cancels unused contacts', () => {
  const { g, at, idle, hits } = run()
  g.press('f')
  at(0.37)
  g.press('dash')
  assert.equal(g.action.id, 'dash')
  assert(g.action.move.catch < g.action.move.cancel)
  idle()
  assert.deepEqual(
    hits.map((h) => h[0]),
    ['f'],
  )
  assert(!g.post && !g.loft)
})
test('A suspended hammer keeps its world position across targets. Switching weapons releases it.', () => {
  const { g, f, cast } = run(Expedition)
  const first = f.spawn('hydra', 0, 106),
    second = f.spawn('iceclaw', 4, 108)
  first.stagger = second.stagger = 99
  f.locked = first
  cast('q')
  const point = { ...g.post }
  assert(point.z < 105)
  f.lock(g, true)
  assert.equal(f.target, second)
  assert.deepEqual(g.post, point)
  const a = cast('attack')
  assert(a.remote && a.confirmed)
  assert(second.hp < second.max)
  g.chimes = 2
  g.switchKit()
  assert(!g.hammer && !g.post && !g.chimes)
})
test('Cover stops the throw and its damage. A remote cut hits an exposed bystander once.', () => {
  const { g, f, cast, splash } = run(Expedition)
  f.installSolids([{ x: 0, z: 108.7, r: 4, hx: 4, hz: 0.13, c: 1, s: 0 }])
  const primary = f.spawn('hydra', 0, 107.6),
    near = f.spawn('iceclaw', 0.73, 107.6)
  primary.stagger = near.stagger = 99
  f.locked = primary
  const q = cast('q')
  assert.equal(g.total, 0)
  assert(q.blocked && g.post.z > 108.83)
  f.solids = []
  f.installSolids([])
  cast('attack')
  assert.deepEqual(splash, [near])
  assert(g.total > 0)
})
test('The vault steals exactly one dodgeable wound and cannot bypass an unavoidable one', () => {
  const { g, f, at } = run(BossRift)
  const life = f.life
  g.press('e')
  at(0.361)
  f.wound(g, 311, false)
  assert.equal(f.life, life - 311)
  assert.equal(g.chimes, 0)
  f.wound(g, 311)
  assert.equal(f.life, life - 311)
  assert.equal(g.chimes, 1)
  f.wound(g, 311)
  assert.equal(f.life, life - 622)
  assert.equal(g.chimes, 1)
  f.end(g, false)
  assert(!g.action && !g.chimes && !g.loft && !g.post)
})
test('Fulmen has the specified Meshy pipeline and all seventeen stereo cues', () => {
  const meta = JSON.parse(fs.readFileSync('work/meshy/fulmen/request.json'))
  assert.equal(meta.ai_model, 'meshy-t2.5')
  assert.equal(meta.texture_model, 'meshy-n1')
  const bytes = fs.readFileSync('public/assets/fulmen.glb')
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  assert.equal(new Set(fulmenCues).size, 17)
  for (const key of fulmenCues) {
    const wav = fs.readFileSync('public/sfx/' + key + '.wav')
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
    assert.equal(wav.readUInt16LE(22), 2)
    assert.equal(wav.readUInt32LE(24), 32000)
    assert(wav.length > 32_000)
  }
})

test('Leaving the finale during recovery restores the mix exactly once', () => {
  const { g, at, idle } = run()
  const events = []
  g.emit = (ev, a) => {
    if (ev === 'start' || ev === 'end') events.push([ev, a.id])
  }
  g.press('r')
  at(5.131)
  g.press('q')
  idle()
  assert.deepEqual(events, [
    ['start', 'r'],
    ['end', 'r'],
    ['start', 'q'],
    ['end', 'q'],
  ])
  assert(g.post)
})
test('The post returns when Liora leaves the encounter, and travel clears the charge', () => {
  const { g, f, cast, until, idle } = run(Expedition)
  cast('q')
  assert(g.post)
  until(() => g.action?.recall, 1, 0)
  idle()
  assert(!g.post)
  g.chimes = 3
  f.travel(g, { x: 0, z: 112 })
  assert(!g.chimes)
})
