import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Combat } from '../src/combat.js'
import { spearCues, spearMoves } from '../src/skymeasure/moves.js'
import { crossing } from '../src/skymeasure/plant.js'

function setup(z = 4.2) {
  const events = []
  const g = new Combat(
    (k, d) => events.push([k, d?.id ?? d?.a?.id, d?.i, d?.a?.t, d?.power ?? d?.[0]]),
    'skymeasure',
  )
  g.x = 0
  g.z = z
  g.yaw = Math.PI
  g.immortal = true
  return { g, events }
}
function until(g, at, hz = 60, x = 0) {
  for (let i = 0; i < 8 * hz; i++) {
    if (!g.action || g.action.t >= at) return
    g.tick(1 / hz, x, 0, false)
  }
  assert.fail('Action did not return control')
}
test('Blender take lengths, point constraint, authored holds and stereo files agree with the score', () => {
  const buffer = readFileSync('public/assets/skymeasure.bin')
  const offset = 4 + buffer.readUInt32LE()
  const { clips, bones, plates } = JSON.parse(buffer.subarray(4, offset))
  const stride = 44 + (bones.length + 1) * 8
  assert.equal(bones.filter((n) => !n.endsWith('Guard')).length, 50)
  assert.deepEqual(
    bones.filter((n) => n.endsWith('Guard')),
    ['RightGuard', 'LeftGuard'],
  )
  assert.equal(plates.RightGuard.length, 764)
  assert.equal(plates.LeftGuard.length, 800)
  assert.equal(new Set([...plates.RightGuard, ...plates.LeftGuard]).size, 1564)
  assert.equal(Object.keys(clips).length, 9)
  const channel = (id, f, k) => buffer.readFloatLE(offset + clips[id][0] + stride * f + 4 * k)
  for (const [id, m] of Object.entries(spearMoves)) {
    assert.equal(clips[id][1] / 60, m.length)
    for (const t of m.hit) assert.ok(t < m.cancel)
    for (const [t, k] of m.cues) assert.ok(spearCues.includes(k) && t < m.length)
  }
  for (let n = 14; n <= 36; n++) {
    assert.ok(Math.abs(channel('q', n, 3) + 0.455) < 1e-5)
    assert.ok(Math.abs(channel('q', n, 4) - 0.009) < 1e-5)
    assert.ok(Math.abs(channel('q', n, 5) + crossing[n] * 3.25 - 0.934) < 1e-5)
  }
  for (let n = 119; n <= 164; n++) {
    assert.ok(Math.abs(channel('r', n, 6) - 6.245) < 1e-4)
    assert.equal(channel('r', n, 8), 0)
  }
  assert.equal(channel('f', 35, 8), 0)
  assert.equal(channel('f', 76, 8), 1)
  assert.equal(channel('f', 76, 9), 1)
  for (const k of spearCues) {
    const sound = readFileSync('public/sfx/' + k + '.wav')
    assert.equal(sound.readUInt16LE(22), 2)
    assert.equal(sound.readUInt32LE(24), 44100)
    assert.ok(sound.length > 14000)
  }
})
for (const hz of [30, 60, 120]) {
  test('Confirmed strikes and cues fire once per crossing at ' + hz + ' Hz', () => {
    for (const id of ['q', 'e', 'f', 'r']) {
      const { g, events } = setup()
      g.press(id)
      until(g, Infinity, hz)
      assert.equal(g.action, null)
      const m = spearMoves[id]
      const hits = events.filter(([k]) => k === 'hit')
      assert.deepEqual(
        hits.map((e) => e[2]),
        m.hit.map((_, i) => i),
      )
      hits.forEach((e, i) => assert.ok(Math.abs(e[3] - m.hit[i]) <= 1 / hz + 1e-6))
      assert.deepEqual(
        events.filter((e) => e[0] === 'cue').map((e) => e[4]),
        m.cues.map((c) => c[1]),
      )
      assert.ok(g.total > 0)
      if (id === 'q') assert.ok(Math.abs(g.z + 1.61) < 1e-6)
    }
  })
  test('Vault exits and grounded links respect the committed aerial phases at ' + hz + ' Hz', () => {
    const { g } = setup()
    g.press('q')
    until(g, 0.51, hz)
    assert.equal(g.catchWound(100), true)
    assert.equal(g.catchWound(100), false)
    g.press('e')
    assert.equal(g.action.id, 'q')
    until(g, 1.06, hz)
    g.press('e')
    for (let i = 0; i < 6 && g.action?.id === 'q'; i++) g.tick(1 / hz, 0, 0, false)
    assert.ok(Math.cos(g.action.from) > 0.99)
    until(g, 0.36, hz)
    assert.equal(g.action.id, 'e')
    g.press('f')
    until(g, 0.5, hz)
    assert.equal(g.action.id, 'f')
    assert.equal(g.catchWound(0), false)
    assert.equal(g.catchWound(250), true)
    assert.equal(g.cd.q, 0)
    assert.equal(g.catchWound(250), false)
    until(g, Infinity, hz)
  })
}
test('Three Roads picks either flank then reads movement again for the last bound', () => {
  const left = setup().g,
    right = setup().g
  for (const g of [left, right]) {
    g.press('e')
    until(g, 0.34, 60, g === left ? -1 : 1)
  }
  assert.ok(left.x * right.x < 0)
  for (const g of [left, right]) until(g, 1.41, 60, 1)
  assert.ok(left.x * right.x > 0)
})
test('Parry has an exact damage benefit and expires before the two-hand extension', () => {
  const a = setup().g,
    b = setup().g
  for (const g of [a, b]) {
    g.press('f')
    assert.equal(g.catchWound(100), false)
    until(g, 0.5)
    if (g === a) assert.ok(g.catchWound(100))
    until(g, 1.1)
    assert.equal(g.catchWound(100), false)
    until(g, Infinity)
  }
  assert.equal(a.total, b.total * 1.5)
})
test('Swap waits through the perch and the landing, missing a faraway enemy still consumes cooldown', () => {
  const { g } = setup()
  g.press('r')
  until(g, 2.3)
  g.press('swap')
  g.press('dash')
  assert.equal(g.action.id, 'r')
  until(g, Infinity)
  assert.equal(g.kit, 'fulmen')
  assert.ok(g.selectKit('skymeasure'))
  assert.ok(g.cd.r > 0)
  const far = setup(10.83).g
  far.press('f')
  until(far, Infinity)
  assert.equal(far.total, 0)
  assert.ok(far.cd.f > 0)
})
