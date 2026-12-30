import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { Group, Vector3, Quaternion, PerspectiveCamera, Vector4 } from 'three'
import { Combat } from '../src/combat.js'
import { readActions } from '../src/skymeasure/rig.js'
import { zephyr, sounds } from '../src/zephyr/moves.js'
import { expose } from '../src/zephyr/sky.js'
import { volumes } from '../src/zephyr/volume.js'

function training(distance = 4.2) {
  const hits = [],
    cues = []
  const g = new Combat((event, item) => {
    if (event === 'hit') hits.push([item.a.id, item.i, item.power])
    if (event === 'cue') cues.push(item[0])
  }, 'zephyr')
  g.immortal = true
  g.x = 0
  g.z = distance
  g.yaw = Math.PI
  return { g, hits, cues }
}

function run(g, hz = 120, frame = Infinity) {
  const a = g.action
  for (let i = 0; i < hz * 7; i++) {
    if (!g.action || g.action !== a || a.t * 60 >= frame) return
    g.tick(1 / hz, 0, 0, false)
    assert.ok(Number.isFinite(g.x + g.z + g.yaw))
  }
  assert.fail('Did not release ' + a.id)
}

test('Thiên Kính uses a coloured, indexed double bevel and three moving pairs of vanes', async () => {
  const root = (await new NodeIO().read('public/assets/zephyr.glb')).getRoot()
  const blade = root
    .listNodes()
    .find((x) => x.getName() === 'Aster')
    .getMesh()
  const [p] = blade.listPrimitives()
  const pos = p.getAttribute('POSITION'),
    uv = p.getAttribute('TEXCOORD_0')
  const color = p.getAttribute('COLOR_0')
  const channels = Array.from({ length: 4 }, () => new Set()),
    palette = new Set()
  const vertex = [],
    texel = [],
    rgb = []
  let high = 0,
    depth = 0
  for (let i = 0; i < pos.getCount(); i++) {
    pos.getElement(i, vertex)
    uv.getElement(i, texel)
    color.getElement(i, rgb)
    palette.add(
      rgb
        .slice(0, 3)
        .map((x) => Math.round(x * 10))
        .join(','),
    )
    channels[Math.floor(texel[1] * 4)].add(Math.sign(vertex[0]))
    high = Math.max(high, vertex[1])
    if (vertex[1] > 0.42) depth = Math.max(depth, Math.abs(vertex[2]))
  }
  for (const pair of channels) assert.ok(pair.has(1) && pair.has(-1))
  assert.ok(palette.size >= 10)
  assert.ok(depth > 0.009 && Math.abs(high - 1.346) < 0.001)
  assert.equal(p.getIndices().getCount() / 3, 7800)
})

test('Every 60 Hz pose and marker matches the shipped Blender data', () => {
  const file = readFileSync('public/assets/zephyr.bin')
  const data = readActions(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
  assert.equal(new Set(data.bones).size, 52)
  assert.deepEqual(Object.keys(data.clips).sort(), ['idle', 'run', ...Object.keys(zephyr)].sort())
  const q = new Quaternion()
  for (const [id, m] of Object.entries(zephyr)) {
    assert.equal(m.length, data.clips[id][1] / 60)
    assert.ok(m.hit.every((t) => t < m.cancel))
    assert.ok(m.cues.every(([t, key]) => t >= 0 && t < m.length && sounds.includes(key)))
    for (let j = 0; j <= data.clips[id][1]; j++) {
      data.select(id, j / 60)
      assert.ok(Number.isFinite(data.scalar(0) + data.scalar(1) + data.scalar(2)))
      for (let k = 0; k <= data.bones.length; k++)
        assert.ok(Math.abs(data.rotation(q, k).length() - 1) < 0.00001)
    }
  }
})

test('18 stereo samples are audible and leave headroom at 32 kHz', () => {
  assert.equal(sounds.length, 18)
  for (const key of sounds) {
    const b = readFileSync('public/sfx/' + key + '.wav')
    assert.equal(b.toString('ascii', 0, 4), 'RIFF')
    assert.equal(b.readUInt16LE(20), 1)
    assert.equal(b.readUInt16LE(22), 2)
    assert.equal(b.readUInt32LE(24), 32000)
    assert.equal(b.readUInt16LE(34), 16)
    let peak = 0,
      side = 0
    for (let i = b.indexOf('data') + 8; i + 3 < b.length; i += 4) {
      const l = b.readInt16LE(i),
        r = b.readInt16LE(i + 2)
      peak = Math.max(peak, Math.abs(l), Math.abs(r))
      side += Math.abs(l - r)
    }
    assert.ok(peak > 6000 && peak < 32767 && side > 0, key)
  }
})

for (const hz of [20, 60, 144]) {
  test('Thiên Kính keeps all 21 hits and their cues at ' + hz + ' Hz', () => {
    const { g, hits, cues } = training()
    for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r']) {
      g.press('abc'.includes(id) ? 'attack' : id)
      assert.equal(g.action.id, id)
      const a = g.action
      run(g, hz)
      assert.equal(a.confirmed, 2 ** zephyr[id].hit.length - 1)
    }
    assert.equal(hits.length, 21)
    assert.equal(g.total, 27170)
    assert.deepEqual(
      cues,
      ['a', 'b', 'c', 'q', 'e', 'f', 'r'].flatMap((k) => zephyr[k].cues.map((c) => c[1])),
    )
  })
  test('Skylark calls down once, preserves seven hits and spends one cooldown at ' + hz + ' Hz', () => {
    const { g, hits, cues } = training()
    g.press('e')
    run(g, hz, 44)
    g.press('e')
    assert.ok(!g.action.called)
    run(g, hz, 60)
    const cd = g.cd.e
    g.press('e')
    g.press('e')
    assert.ok(g.action.called)
    assert.equal(cd, g.cd.e)
    run(g, hz)
    assert.equal(cues.filter((x) => x === 'zk_guard').length, 1)
    assert.deepEqual(
      hits.map((h) => h[1]),
      [0, 1, 2, 3, 4, 5, 6],
    )
    assert.ok(g.time < zephyr.e.length - 0.09)
  })
}

test('Still Water consumes exactly one strike and only doubles the return', () => {
  const { g, hits, cues } = training()
  g.cd.q = 4
  g.press('f')
  run(g, 120, 4)
  assert.equal(g.catchWound(80), false)
  run(g, 120, 12)
  assert.equal(g.catchWound(0), false)
  assert.equal(g.catchWound(80), true)
  assert.equal(g.catchWound(80), false)
  assert.equal(g.cd.q, 0)
  run(g)
  assert.equal(cues.filter((x) => x === 'zk_guard').length, 1)
  assert.equal(hits[0][2], Math.round(1043 * 0.85))
  assert.equal(hits[1][2], Math.round(1043 * 1.9 * 2 * 1.015))
  const late = training().g
  late.press('f')
  run(late, 120, 26)
  assert.equal(late.catchWound(60), false)
})

test('Twin Reflections can close from either flank and misses blocked strikes', () => {
  const ends = [-1, 1].map((sign) => {
    const { g, hits } = training(8.5)
    g.moveDir = g.yaw + (sign * Math.PI) / 2
    g.press('q')
    run(g)
    assert.equal(hits.length, 3)
    return g.x
  })
  assert.ok(ends[0] > 0.7 && ends[1] < -0.7)
  const { g, hits } = training()
  g.field = {
    enemies: [],
    aim() {},
    resolve() {},
    canHit() {
      return false
    },
  }
  g.press('q')
  const a = g.action
  run(g)
  assert.equal(hits.length, 0)
  assert.equal(a.confirmed, 0)
})

test('R uses the isolated stage only for the cinematic, with no flash on a miss or reduced motion', () => {
  const { g } = training()
  g.press('r')
  const camera = new PerspectiveCamera(50, 1.8, 0.06, 180)
  camera.position.z = 7
  camera.updateMatrixWorld()
  const rig = { blade: { visible: true }, gem: new Vector3(), tip: new Vector3() }
  const stage = new Vector4(),
    lens = new Vector4(),
    focus = new Vector3()
  function grade(frame, quiet = false) {
    g.action.t = frame / 60
    expose(g, camera, rig, stage, lens, focus, quiet, 0.02, false)
    assert.ok(Number.isFinite(stage.length() + lens.length()))
  }
  grade(138)
  assert.equal(stage.w, 1)
  grade(138, true)
  assert.equal(stage.w, 0)
  grade(209)
  assert.equal(stage.z, 0)
  g.action.confirmed = 2
  grade(209)
  assert.equal(stage.z, 1)
  grade(209, true)
  assert.equal(stage.z, 0)
  g.bare = true
  grade(138)
  assert.equal(stage.length(), 0)
})

test('Closed strokes retain depth at a grazing view and reset between kits', () => {
  const root = new Group()
  const batch = volumes(root, {}, { value: 0 }, 'depth', 1, 12, 8, 1)
  for (let j = 0; j <= batch.n; j++) {
    batch.points[j].set(j, 0, 0)
    batch.width[j] = 0.46
  }
  batch.finish(3, 0.3, 1, 0.37, new Vector3(0, 0, 1), 0.29)
  batch.draw()
  const mesh = root.children[0]
  const xyz = mesh.geometry.attributes.position
  assert.ok(Math.abs(xyz.getY(2)) > 0.1)
  assert.ok(Math.abs(xyz.getZ(4)) > 0.4)
  assert.ok(xyz.array.every(Number.isFinite))
  batch.clear()
  batch.draw()
  assert.ok(!mesh.visible)
  const { g } = training()
  g.press('r')
  g.press('swap')
  assert.equal(g.kit, 'zephyr')
  run(g)
  assert.equal(g.kit, 'undertow')
  g.selectKit('zephyr')
  assert.ok(g.cd.r > 0)
})
