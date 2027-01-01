import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import sharp from 'sharp'
import { Group, Matrix4, Vector3, Quaternion, PerspectiveCamera, Vector4, PointLight } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Combat } from '../src/combat.js'
import { readActions } from '../src/skymeasure/rig.js'
import {
  zephyr,
  volley,
  sounds,
  contacts,
  fractureFrame,
  glassSupport,
  stillFrame,
  tideFrame,
} from '../src/zephyr/moves.js'
import { glassLift, glassRecoil, glassShot, glassVolley } from '../src/zephyr/camera.js'
import { cutSampler } from '../src/zephyr/rig.js'
import { expose } from '../src/zephyr/sky.js'
import { volumes } from '../src/zephyr/volume.js'
import { glassFX } from '../src/zephyr/fx.js'
import { waterEnd } from '../src/zephyr/surf.js'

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

test('Thiên Kính fits the Meshy blade and its three moving pairs to the original sockets', async () => {
  const root = (await new NodeIO().read('public/assets/zephyr.glb')).getRoot()
  const node = root.listNodes().find((x) => x.getName() === 'Aster')
  assert.equal(node.getExtras().geometry, 'meshy-t2.5')
  assert.equal(node.getExtras().texture, 'meshy-n1')
  const [p] = node.getMesh().listPrimitives()
  assert.equal(node.getMesh().listPrimitives().length, 1)
  const indices = p.getIndices().getArray()
  assert.ok(indices.length / 3 <= 7800, 'Aster exceeded the original triangle budget')
  const color = p.getMaterial().getBaseColorTexture()
  assert.deepEqual(color.getSize(), [2048, 2048])
  const pixels = await sharp(color.getImage()).removeAlpha().raw().toBuffer()
  const pos = p.getAttribute('POSITION'),
    uv = p.getAttribute('TEXCOORD_0')
  const parts = p.getAttribute('_PART').getArray()
  const wings = new Set(),
    palette = new Set(),
    bezel = new Set()
  const xyz = [],
    st = []
  let high = 0,
    depth = 0,
    grip = 0
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y, z] = pos.getElement(i, xyz)
    const [u, v] = uv.getElement(i, st)
    assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1)
    const index = 3 * (Math.round(u * 2047) + Math.round(v * 2047) * 2048)
    palette.add([0, 1, 2].map((c) => pixels[index + c] >> 5).join())
    if (parts[i] >= 1 && parts[i] <= 3) wings.add(Math.sign(x) * parts[i])
    if (parts[i] === 5 && z > 0 && Math.abs(Math.hypot(x, y - 0.151) - 0.05) < 0.003)
      bezel.add([x, y].join())
    if (parts[i] === 6 && Math.abs(y) < 0.06) {
      assert.ok(Math.abs(Math.hypot(x, z) - 0.0155) < 0.001, 'handle no longer fits the glove')
      grip++
    }
    high = Math.max(high, y)
    if (y > 0.42 && parts[i] === 4) depth = Math.max(depth, Math.abs(z))
  }
  assert.deepEqual(wings, new Set([-3, -2, -1, 1, 2, 3]))
  assert.ok(palette.size >= 10 && grip > 30)
  assert.ok(depth > 0.009 && Math.abs(high - 1.346) < 0.001)
  assert.ok(bezel.size >= 24, 'faceted gem setting')
  // Meshy triangulates the bevels without regular edge loops. Sample both
  // sides every 2 cm and reject angular jumps in the actual cutting edge.
  const rails = [new Float64Array(57), new Float64Array(57)]
  const points = pos.getArray()
  for (let k = 0; k < indices.length; k += 3) {
    const part = parts[indices[k]]
    for (let j = 0; j < 3; j++) {
      const a = indices[k + j],
        b = indices[k + ((j + 1) % 3)]
      assert.equal(parts[b], part, 'triangle spans two hinge groups')
      if (part !== 4) continue
      const y0 = points[a * 3 + 1],
        y1 = points[b * 3 + 1]
      for (let i = 0; i < rails[0].length; i++) {
        const y = 0.2 + 0.02 * i
        if (y0 <= y === y1 <= y) continue
        const x = points[a * 3] + ((points[b * 3] - points[a * 3]) * (y - y0)) / (y1 - y0)
        const rail = rails[x < 0 ? 0 : 1]
        rail[i] = Math.max(rail[i], Math.abs(x))
      }
    }
  }
  for (const rail of rails) {
    assert.ok(rail.every((w) => w > 0))
    const angles = rail.slice(1).map((x, i) => Math.atan2(x - rail[i], 0.02))
    for (let i = 1; i < angles.length; i++)
      assert.ok(Math.abs(angles[i] - angles[i - 1]) < (8 * Math.PI) / 180, 'corner at ' + i)
  }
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

test('Thiên Kính carries the shoulders forward through the retreat and the cut', async () => {
  const pose = readActions(Uint8Array.from(readFileSync('public/assets/zephyr.bin')).buffer)
  const rig = (await new NodeIO().read('public/assets/rig.glb')).getRoot()
  // Rebuild the hip-to-neck line in the target plane (+Z is forward).
  // Side bends can tip the chest backwards once the hips have turned.
  const spine = ['Spine02', 'Spine01', 'Spine', 'neck'].map((name) => {
    const node = rig.listNodes().find((joint) => joint.getName() === name)
    return {
      offset: new Vector3().fromArray(node.getTranslation()),
      parent: pose.bones.indexOf(node.getParentNode().getName()) + 1,
    }
  })
  const parentRotation = new Quaternion()
  const rotation = new Quaternion()
  const neck = new Vector3()
  const step = new Vector3()
  for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r']) {
    let previous = 0
    let inversions = 0
    for (let f = 0; f <= pose.clips[id][1]; f++) {
      pose.select(id, f / 60)
      rotation.identity()
      neck.set(0, 0, 0)
      for (const { offset, parent } of spine) {
        rotation.multiply(pose.rotation(parentRotation, parent))
        neck.add(step.copy(offset).applyQuaternion(rotation))
      }
      const tilt = (Math.atan2(neck.z, neck.y) * 180) / Math.PI
      // E deliberately inverts once. It must keep rotating forward
      // through the tuck and be upright before the leg reaches down.
      if (id === 'e' && f >= 84 && f <= 97) {
        const advance = (tilt - previous + 360) % 360
        assert.ok(advance > 0 && advance < 45, 'stalled or reversed flip at ' + f)
        if (tilt < previous) inversions++
        if (f === 97) assert.ok(Math.abs(tilt) < 10, 'E did not open before landing')
      } else {
        assert.ok(tilt > -8, id + ' fell back at ' + f)
        if (zephyr[id].hit.includes(f / 60)) assert.ok(tilt > 0, id + ' recoiled on contact at ' + f)
      }
      previous = tilt
    }
    if (id === 'e') assert.equal(inversions, 1, 'E must complete one forward flip')
  }
})

test('Aster opens wide on the windup and stays in line with the forearm through release', async () => {
  const pose = readActions(Uint8Array.from(readFileSync('public/assets/zephyr.bin')).buffer)
  const rig = (await new NodeIO().read('public/assets/rig.glb')).getRoot()
  const joint = (name) => rig.listNodes().find((node) => node.getName() === name)
  const upper = new Vector3().fromArray(joint('RightForeArm').getTranslation())
  const lower = new Vector3().fromArray(joint('RightHand').getTranslation())
  // The glove points along world -X in the bind pose. Convert to the same
  // local space as the baked hand keys so forearm roll isn't counted as bend.
  const palm = new Vector3(-1, 0, 0).transformDirection(
    new Matrix4().fromArray(joint('RightHand').getWorldMatrix()).invert(),
  )
  const rotation = (name) => pose.rotation(new Quaternion(), pose.bones.indexOf(name) + 1)
  const windups = {
    a: [7],
    b: [34, 38],
    c: [13, 32, 35],
    q: [27, 33, 36],
    e: [7, 29, 48, 71, 98, 99, 134],
    f: [58, 129, 155, 188, 226, 239],
    r: [43, 83, 96, 110, 148, 158, 192, 204, 264],
  }
  for (const [id, [, end]] of Object.entries(pose.clips)) {
    for (let f = 0; f <= end; f++) {
      pose.select(id, f / 60)
      const wrist = lower.angleTo(palm.clone().applyQuaternion(rotation('RightHand')))
      const open = windups[id]?.includes(f)
      assert.ok(wrist < ((open ? 11 : 17) * Math.PI) / 180, id + ' bent wrist at ' + f)
      const downswing =
        (id === 'e' && f === 104) || (id === 'f' && f === 194) || (id === 'r' && f === 208)
      if (open || downswing) {
        const elbow = upper.angleTo(lower.clone().applyQuaternion(rotation('RightForeArm')))
        assert.ok(elbow > 0.08 && elbow < 0.3, id + ' locked or folded elbow at ' + f)
      }
    }
  }
})

test('A short draw braces the trailing foot, a long draw releases it, and landings precede the cut', () => {
  const file = readFileSync('public/assets/zephyr.bin')
  const pose = readActions(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
  for (const [id, rear] of [
    ['a', 0],
    ['b', 1],
  ]) {
    const t = 8 / 60
    pose.select(id, t)
    assert.ok(pose.scalar(7 + rear) > 0.06)
    assert.equal(glassSupport({ id, range: 4.4, t }, rear), 0)
    for (const range of [1.29, 1.5, 1.71]) {
      const { g } = training(range)
      g.chain = id === 'a' ? 0 : 1
      g.chainUntil = 1
      g.press('attack')
      for (let i = 0; i < 24; i++) {
        g.tick(1 / 120, 0, 0, false)
        const a = g.action
        assert.equal(a.id, id)
        assert.ok(g.distance <= range + 1e-6)
        pose.select(id, a.t)
        const sole = (side) => pose.scalar(7 + side) * (1 - glassSupport(a, side))
        assert.ok(Math.min(sole(0), sole(1)) < 0.018)
      }
    }
  }
  for (const [id, i, side] of [
    ['a', 0, 1],
    ['b', 0, 0],
    ['b', 1, 0],
    ['c', 2, 1],
    ['q', 2, 1],
    ['e', 6, 1],
    ['f', 8, 1],
    ['r', 1, 1],
    ['r', 2, 0],
  ]) {
    for (const delta of [-1, 0, 1]) {
      pose.select(id, zephyr[id].hit[i] + delta / 60)
      assert.ok(pose.scalar(7 + side) < 0.025, id + ' ' + i + ' missed its plant')
    }
  }
})

test('The buffered draw and backhand pass the same shoulder, wrist and legs to the next cut', () => {
  const pose = readActions(Uint8Array.from(readFileSync('public/assets/zephyr.bin')).buffer)
  for (const [outgoing, incoming] of [
    ['a', 'b'],
    ['b', 'c'],
  ]) {
    pose.select(outgoing, zephyr[outgoing].cancel)
    const from = pose.bones.map((_, i) => pose.rotation(new Quaternion(), i + 1))
    pose.select(incoming, 0)
    for (const [i, name] of pose.bones.entries()) {
      if (!/Shoulder|Arm|Hand$|Leg|Foot|Hips/.test(name)) continue
      const turn = from[i].angleTo(pose.rotation(new Quaternion(), i + 1))
      assert.ok(turn < 0.025, outgoing + ' to ' + incoming + ' snapped ' + name)
    }
  }
})

test('Slash 2 brakes on the right heel twice and the E and F finishers keep their footing', () => {
  const pose = readActions(Uint8Array.from(readFileSync('public/assets/zephyr.bin')).buffer)
  for (const range of [1.62, 3.4, 4.2]) {
    for (const [id, start, end, boot] of [
      ['b', 10, 15, 7],
      ['b', 25, 30, 7],
      ['e', 103, 110, 8],
      ['f', 192, 236, 8],
    ]) {
      const { g } = training(range)
      g.chain = 1
      g.chainUntil = 1
      g.press(id === 'b' ? 'attack' : id)
      run(g, 240, start)
      const { x, z, yaw } = g
      if (id === 'f') assert.ok(Math.abs(g.distance - 2.04) < 0.01)
      for (let f = start; f <= end; f++) {
        run(g, 240, f)
        pose.select(id, f / 60)
        assert.ok(pose.scalar(boot) < 0.005, id + ' released the lead foot at ' + f)
        assert.ok(Math.hypot(g.x - x, g.z - z, g.yaw - yaw) < 1e-6, id + ' slid at ' + f)
      }
    }
  }
  // Outside the close approach, F still dives its original 70 cm.
  for (const range of [5.9, 9]) {
    const { g } = training(range)
    g.press('f')
    run(g, 120, 158)
    const takeoff = g.distance
    run(g, 120, 194)
    assert.ok(Math.abs(takeoff - g.distance - 0.7) < 1e-6)
  }
})

test('Slash 2 and the E/F finishers drive low and through the centre of the training target', () => {
  const pose = readActions(Uint8Array.from(readFileSync('public/assets/zephyr.bin')).buffer)
  function blade(id, frame) {
    pose.select(id, frame / 60)
    const grip = new Vector3(pose.scalar(3), pose.scalar(4), pose.scalar(5))
    const tip = new Vector3(0, 1.346, 0).applyQuaternion(pose.rotation(new Quaternion(), 0)).add(grip)
    return { grip, tip, hip: pose.scalar(1) }
  }
  for (const [id, f, range] of [
    ['b', 12, 1.64],
    ['b', 26, 1.64],
    ['e', 104, 1.65],
    ['f', 194, 2.04],
    ['f', 229, 2.04],
  ]) {
    const { grip, tip, hip } = blade(id, f)
    const at = (range - grip.z) / (tip.z - grip.z)
    assert.ok(at > 0 && at < 1 && Math.abs(grip.clone().lerp(tip, at).x) < 0.2, id + ' missed at ' + f)
    assert.ok(hip < (id === 'b' ? 0.66 : 0.62), id + ' stood up before contact at ' + f)
    assert.ok(grip.z > (id === 'b' ? 0.87 : 0.97), id + ' pulled the hilt in at ' + f)
    for (let t = f - 3; t <= f + 7; t += 0.25) {
      assert.ok(blade(id, t).tip.y > 0.05, id + ' struck the floor at ' + t)
    }
  }
  for (const [id, contact] of [
    ['e', 104],
    ['f', 194],
  ]) {
    for (let f = contact + 2; f <= contact + 7; f++) {
      assert.ok(blade(id, f).hip < 0.54, id + ' lost the lunge at ' + f)
    }
  }
  const windup = blade('f', 226)
  const finish = blade('f', 232)
  assert.ok(windup.hip < 0.5 && windup.tip.x - finish.tip.x > 2.7 && finish.tip.y - windup.tip.y > 1.4)
})

test('Confirmed sword cuts hold the contact frame even when a display step overshoots it', () => {
  for (const hz of [30, 60, 120, 144]) {
    const sample = cutSampler()
    for (const [id, first] of [
      ['b', 0],
      ['e', 6],
      ['f', 8],
    ]) {
      const { g } = training()
      g.chain = 1
      g.chainUntil = 1
      g.press(id === 'b' ? 'attack' : id)
      const a = g.action
      let last = 0
      const held = new Set()
      while (g.action) {
        g.tick(1 / hz, 0, 0, false)
        const time = sample(a, g.stop)
        const hit = 31 - Math.clz32(a.confirmed)
        if (hit >= first && g.stop > 0) {
          assert.equal(time, a.move.hit[hit])
          held.add(hit)
        }
        assert.ok(time >= last && time <= a.t)
        last = time
      }
      assert.equal(held.size, a.move.hit.length - first)
      assert.equal(last, a.t)
      assert.equal(sample({ ...a, confirmed: 0 }, 0), a.t)
    }
  }
})

test('Skylark and Still Water plant, compress and push off before changing direction', () => {
  const pose = readActions(Uint8Array.from(readFileSync('public/assets/zephyr.bin')).buffer)
  for (const [id, start, low, end] of [
    ['e', 44, 47, 50],
    ['f', 148, 150, 160],
  ]) {
    const { g } = training()
    g.press(id)
    run(g, 240, start)
    const { x, z, yaw } = g
    for (let f = start; f <= end; f++) {
      run(g, 240, f)
      pose.select(id, f / 60)
      assert.ok(Math.min(pose.scalar(7), pose.scalar(8)) < 0.016, id + ' floated at ' + f)
      assert.ok(Math.hypot(g.x - x, g.z - z, g.yaw - yaw) < 1e-6, id + ' slid at ' + f)
    }
    pose.select(id, low / 60)
    const crouch = pose.scalar(1)
    for (const f of [start - 2, end + 4]) {
      pose.select(id, f / 60)
      assert.ok(pose.scalar(1) > crouch + 0.3, id + ' lost its weight transfer at ' + f)
    }
  }
  assert.equal(glassSupport({ id: 'e', t: 10 / 60, range: 1.55 }, 0), 1)
  assert.equal(glassSupport({ id: 'e', t: 10 / 60, range: 4.2 }, 0), 0)
})

test('R has a single ascent and keeps the knees quiet through the wing fold', () => {
  const pose = readActions(Uint8Array.from(readFileSync('public/assets/zephyr.bin')).buffer)
  const legs = ['RightUpLeg', 'LeftUpLeg', 'RightLeg', 'LeftLeg'].map((name) => ({
    index: pose.bones.indexOf(name) + 1,
    last: new Quaternion(),
  }))
  const rotation = new Quaternion()
  let peak = 0,
    height = 0,
    descending = false
  for (let f = 34; f <= 207; f++) {
    pose.select('r', f / 60)
    const y = pose.scalar(1)
    if (height - y > 0.001) descending = true
    if (descending) assert.ok(y <= height + 0.001, 'second lift at ' + f)
    if (y > height) peak = f
    height = y
    if (f < 70 || f > 190) continue
    if (f >= 118 && f <= 169) assert.ok(y > 3.9 && y < 4.12, 'lost the apex at ' + f)
    for (const leg of legs) {
      pose.rotation(rotation, leg.index)
      if (f > 70) assert.ok(rotation.angleTo(leg.last) < (3 * Math.PI) / 180, 'knee kick at ' + f)
      leg.last.copy(rotation)
    }
  }
  assert.ok(peak >= 145 && peak <= 164)
  assert.ok(height < 1)
})

test('The Inverted Sea falls towards the target and comes to rest on the front heel', () => {
  for (const distance of [1.55, 4.2, 9]) {
    const { g } = training(distance)
    g.press('r')
    run(g, 120, 183)
    const apex = g.distance
    run(g, 120, 207)
    assert.ok(g.distance < apex - 0.6)
    const landing = g.distance
    run(g, 120, 244)
    assert.ok(Math.abs(g.distance - landing) < 1e-6)
  }
})

test('Skylark clears melee range on the second jump, even on an early call-down', () => {
  for (const early of [false, true]) {
    const { g } = training(1.54)
    g.press('e')
    run(g, 120, 60)
    if (early) g.press('e')
    run(g, 120, 80)
    assert.ok(Math.abs(g.distance - 3.39) < 0.01)
    run(g, 120, 104)
    assert.ok(Math.abs(g.distance - 1.65) < 1e-6)
  }
})

test('Normal cuts and mirror skills kick on the confirmed stroke and settle during a held pose', () => {
  // Right and down are positive, measured in the projection of a stationary point.
  const directions = {
    a: [[-1, -1]],
    b: [
      [1, 1],
      [1, -1],
    ],
    c: [
      [1, 1],
      [-1, 1],
      [1, 1],
    ],
    q: [
      [1, 1],
      [-1, 1],
      [-1, 1],
    ],
    e: [
      [1, -1],
      [1, 1],
      [1, -1],
      [1, 1],
      [0, 1],
      [-1, 1],
      [1, 1],
    ],
  }
  for (const [id, strokes] of Object.entries(directions)) {
    const move = zephyr[id]
    assert.equal(strokes.length, move.hit.length)
    const peaks = strokes.map(([x, y], i) => {
      function sample(age, confirmed, quiet = false) {
        const camera = new PerspectiveCamera(50, 1.8, 0.06, 180)
        camera.position.z = 7
        const action = { id, glass: true, move, t: move.hit[i], confirmed }
        if (!quiet) glassRecoil(camera, action, i, age)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        const offset = new Vector3().project(camera)
        const lens = new Vector4()
        expose(
          { action },
          camera,
          { blade: { visible: true } },
          new Vector4(),
          lens,
          new Vector3(),
          quiet,
          age,
          false,
        )
        return [(offset.x * camera.aspect) / 2, -offset.y / 2, camera.fov - 50, lens.w]
      }
      const bit = 1 << i
      for (const missed of [sample(0, 0), sample(0, bit - 1), sample(0.28, bit), sample(0, bit, true)]) {
        assert.ok(
          missed.every((v) => Math.abs(v) < 1e-8),
          [id, i, ...missed].join(' '),
        )
      }
      const [dx, dy, zoom, stress] = sample(0, bit)
      assert.ok(x ? dx * x > 0 : Math.abs(dx) < 1e-6)
      assert.ok(dy * y > 0 && Math.abs(zoom) > 0 && stress > 0)
      return Math.hypot(dx, dy)
    })
    if (id !== 'a') assert.ok(peaks.at(-1) > Math.max(...peaks.slice(0, -1)))
  }
})

test('Each confirmed cut has exactly one take with a transient in its first frame', () => {
  for (const [id, m] of Object.entries(zephyr)) {
    assert.equal(contacts[id]?.length ?? 0, m.hit.length)
    for (const [key, gain, rate] of contacts[id] ?? []) {
      assert.ok(sounds.includes(key) && gain > 0 && rate > 0)
      const b = readFileSync('public/sfx/' + key + '.wav')
      const start = b.indexOf('data') + 8
      let peak = 0
      for (let i = start; i < start + 4 * Math.floor((32000 * rate) / 60); i += 2)
        peak = Math.max(peak, Math.abs(b.readInt16LE(i)))
      assert.ok(peak > 4200, key)
    }
  }
})

test('Air swings never play a contact and consecutive hits use different takes', () => {
  const impacts = new Set(
    Object.values(contacts)
      .flat()
      .map(([key]) => key),
  )
  for (const [id, m] of Object.entries(zephyr)) {
    for (const [, key] of m.cues) assert.ok(!impacts.has(key), id + ' plays ' + key + ' on a miss')
    for (let i = 1; i < m.hit.length; i++) assert.notEqual(contacts[id][i][0], contacts[id][i - 1][0])
  }
  assert.notEqual(contacts.f.at(-1)[0], contacts.r[1][0])
})

test('41 stereo samples are audible and leave headroom at 32 kHz', () => {
  assert.equal(sounds.length, 41)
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

test('J, Q, E and F closing blows keep their weight when the two speakers are summed', () => {
  // Measure the first 160 ms at the authored pitch and gain, before the
  // shared compressor. R retains its original balance across all three hits.
  function power([key, gain, rate]) {
    const b = readFileSync('public/sfx/' + key + '.wav')
    const start = b.indexOf('data') + 8
    const frames = Math.round(32000 * 0.16 * rate)
    let energy = 0
    for (let i = start; i < start + frames * 4; i += 4) {
      const mono = (b.readInt16LE(i) + b.readInt16LE(i + 2)) / 65536
      energy += mono * mono
    }
    return (energy * gain * gain) / frames
  }
  for (const id of ['b', 'c', 'q', 'e', 'f']) {
    const levels = contacts[id].map(power)
    const lead = Math.max(...levels.slice(0, -1))
    const finish = levels.at(-1)
    assert.ok(10 * Math.log10(finish / lead) > 3, id)
  }
})

test('The original F explosions and R keep their own samples and playback settings', () => {
  assert.deepEqual(contacts.f.slice(-2), [
    ['zk_pin', 1.48, 1],
    ['zk_rift', 1.73, 1],
  ])
  assert.deepEqual(contacts.r, [
    ['zk_fold', 1.53, 1.04],
    ['zk_thunder', 1.66, 1],
    ['zk_return', 1.6, 0.95],
  ])
  const sea = new Set(zephyr.r.cues.map(([, key]) => key))
  for (const layer of ['mirror', 'dive', 'refract', 'lace', 'guard']) {
    assert.ok(sounds.includes('zk_' + layer))
    assert.ok(sea.has('zk_sea_' + layer))
    assert.ok(!sea.has('zk_' + layer))
  }
  assert.deepEqual(
    zephyr.f.cues.slice(-4).map(([t, key]) => [Math.round(t * 60), key]),
    [
      [165, 'zk_sea_mirror'],
      [182, 'zk_sea_dive'],
      [210, 'zk_fall'],
      [232, 'zk_swell'],
    ],
  )
})

for (const hz of [20, 60, 144]) {
  test('Thiên Kính keeps all 29 hits and their cues at ' + hz + ' Hz', () => {
    const { g, hits, cues } = training()
    for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r']) {
      g.press('abc'.includes(id) ? 'attack' : id)
      assert.equal(g.action.id, id)
      const a = g.action
      run(g, hz)
      assert.equal(a.confirmed, 2 ** zephyr[id].hit.length - 1)
    }
    assert.equal(hits.length, 29)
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

test('Still Water takes four seconds plus confirmed holds and keeps its full parry window', () => {
  const m = zephyr.f
  const duration = 4
  assert.equal(m.clock.elapsed(m.length), duration)
  for (const t of [0, 0.1, 0.25, 0.4]) assert.equal(m.clock.sample(t), t)
  for (const t of [...m.hit, ...m.cues.map(([at]) => at), m.cancel, m.length])
    assert.ok(Math.abs(m.clock.sample(m.clock.elapsed(t)) - t) < 1e-9)

  for (const hz of [20, 30, 60, 120, 144]) {
    const { g, hits } = training()
    g.chainUntil = 1
    g.press('f')
    assert.equal(g.chainUntil, duration + 0.42)
    const a = g.action
    let dodge, link, release
    let step = 0
    while (g.action && step < (duration + 1) * hz) {
      step++
      const before = hits.length
      g.tick(1 / hz, 0, 0, false)
      if (g.canLink('dash')) dodge ??= step / hz
      if (g.canLink('r')) link ??= step / hz
      if (hits.length !== before && before >= 8) {
        assert.equal(stillFrame(a, g.stop), before === 8 ? 194 : 229)
        if (before === 9) release = step / hz
      }
    }
    assert.equal(g.action, null)
    assert.equal(g.total, 3177)
    assert.ok(Math.abs(g.time - duration) <= 1 / hz)
    assert.ok(Math.abs(g.cd.f + g.time - 8) < 1e-9)
    // A crossing is observed on the first tick at or after its due time.
    const holds = (n) => m.stop.slice(0, n).reduce((sum, t) => sum + t, 0)
    const onTime = (actual, due) => assert.ok(actual >= due - 1e-9 && actual <= due + 1 / hz)
    onTime(dodge, m.clock.elapsed(81 / 60) + holds(2))
    onTime(release, 202 / 60 + holds(9))
    onTime(link, m.clock.elapsed(m.cancel) + holds(10))
    onTime(step / hz, duration + holds(10))

    const miss = training().g
    miss.field = { enemies: [], aim() {}, resolve() {}, canHit: () => false }
    miss.press('f')
    for (let i = 1; i < duration * hz; i++) miss.tick(1 / hz, 0, 0, false)
    assert.equal(miss.action.id, 'f')
    miss.tick(1 / hz, 0, 0, false)
    assert.equal(miss.action, null)
    assert.equal(miss.total, 0)
  }
})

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
  const normal = training()
  normal.g.press('f')
  run(normal.g)
  assert.equal(normal.g.total, 3177)
  assert.equal(hits.length, 10)
  assert.equal(hits[0][2], Math.round(1043 * 0.17))
  assert.deepEqual(hits.slice(0, 9), normal.hits.slice(0, 9))
  assert.equal(hits[9][2], Math.round(1043 * 1.9 * 2 * (1 + 9 * 0.015)))
  const late = training().g
  late.press('f')
  run(late, 120, 26)
  assert.equal(late.catchWound(60), false)
})

test('Still Water can break away after the cross. Only a parry allows early Q', () => {
  for (const key of ['dash', 'q']) {
    const { g, hits } = training()
    g.press('f')
    assert.equal(g.cd.f, 8)
    run(g, 120, 12)
    if (key === 'q') assert.ok(g.catchWound(80))
    run(g, 120, 80)
    assert.ok(!g.canLink(key))
    run(g, 120, 81)
    assert.ok(g.canLink('dash'))
    assert.equal(g.canLink('q'), key === 'q')
    assert.ok(!g.canLink('r'))
    g.press(key)
    assert.equal(g.action.id, key)
    run(g)
    assert.deepEqual(
      hits.filter((h) => h[0] === 'f').map((h) => h[1]),
      [0, 1],
    )
    assert.ok(g.cd.f > 0)
  }
})

test('F lifts the reflected panes during the first hold, then opens the sky on release', async () => {
  const { g } = training()
  const parent = new Group()
  const spearCamera = new PerspectiveCamera(50, 1.8, 0.06, 180)
  spearCamera.position.z = 7
  spearCamera.updateMatrixWorld()
  const glass = await glassRig()
  const fx = glassFX(parent, { spearCamera, touch: false, reduced: false }, { glass }, new PointLight())
  const pane = parent.getObjectByName('Falling facets')
  const sky = parent.getObjectByName('Inverted mirror')
  g.press('f')
  const a = g.action
  run(g, 120, 194)
  const start = stillFrame(a, g.stop)
  const held = a.t
  fx.update(g)
  assert.equal(pane.count, 1)
  assert.ok(!sky.visible)
  for (let j = 0; j < 3; j++) g.tick(1 / 60, 0, 0, false)
  fx.update(g)
  assert.equal(a.t, held)
  assert.ok(Math.abs(stillFrame(a, g.stop) - start - 3) < 1e-6)
  assert.equal(pane.count, 3)
  const ground = new Matrix4(),
    lifted = new Matrix4()
  pane.getMatrixAt(0, ground)
  pane.getMatrixAt(1, lifted)
  assert.ok(lifted.elements[13] > ground.elements[13])
  run(g, 120, 222)
  assert.equal(stillFrame(a, g.stop), a.t * 60)
  run(g, 120, 229)
  g.tick(1 / 60, 0, 0, false)
  fx.update(g)
  assert.ok(!pane.visible && sky.visible)
  assert.ok(Math.abs(sky.material.uniforms.clock.value * 60 - stillFrame(a, g.stop)) < 1e-6)
  g.press('dash')
  assert.equal(g.action.id, 'dash')
  fx.update(g)
  assert.ok(!sky.visible && !pane.visible)
  const debris = parent.getObjectByName('Broken firmament')
  run(g, 120, 16)
  fx.update(g)
  assert.ok(debris.visible && debris.count > 100)
  assert.ok(parent.getObjectByName('Upwelling').visible)
  run(g)
  fx.update(g)
  assert.ok(!g.action && debris.visible, 'fallout should survive a dodge')
  for (let i = 0; i < 60; i++) g.tick(1 / 60, 0, 0, false)
  fx.update(g)
  assert.ok(!debris.visible && !debris.count)
  assert.ok(!parent.getObjectByName('Upwelling').visible)
  fx.dispose()
})

test('F leaves glass at the old target after recovery and clears it on reset', async () => {
  const { g } = training()
  const parent = new Group()
  const glass = await glassRig()
  const spearCamera = new PerspectiveCamera()
  const fx = glassFX(parent, { spearCamera, touch: false, reduced: false }, { glass }, new PointLight())
  const debris = parent.getObjectByName('Broken firmament')
  g.press('f')
  run(g, 120, 262)
  fx.update(g)
  run(g)
  g.field = { ox: 4, oy: 0.2, oz: -5 }
  fx.update(g)
  assert.ok(debris.visible && debris.count > 50)
  assert.deepEqual(debris.position.toArray(), [-4, -0.2, 5])
  assert.ok(parent.getObjectByName('Upwelling').position.equals(debris.position))
  fx.reset()
  fx.update(g)
  assert.ok(!debris.visible)
  fx.dispose()
})

test('F holds the blade while glass moves and the impact fades in real time', () => {
  const { g } = training()
  g.press('f')
  const a = g.action
  const camera = new PerspectiveCamera(50, 1.8, 0.06, 180)
  camera.position.z = 7
  camera.updateMatrixWorld()
  const rig = { blade: { visible: true } }
  const stage = new Vector4(),
    lens = new Vector4(),
    focus = new Vector3()
  function sample(age, quiet = false) {
    expose(g, camera, rig, stage, lens, focus, quiet, age, false)
    assert.equal(stage.z, 0)
    return lens.w
  }
  run(g, 120, 194)
  assert.ok(sample(0.01) > 0.9)
  assert.equal(sample(0.01, true), 0)
  assert.equal(sample(0.16), 0)
  const pin = camera.clone()
  glassRecoil(pin, a, 8, 0)
  assert.ok(pin.rotation.x > 0.009 && pin.rotation.x < 0.014)
  assert.ok(pin.fov > 49.3 && pin.fov < 49.6)
  const blocked = { ...a, confirmed: 0 }
  assert.equal(stillFrame(blocked, 0), a.t * 60)
  glassRecoil(camera, blocked, 8, 0)
  assert.equal(camera.fov, 50)
  run(g, 120, 229)
  const held = a.t
  const start = fractureFrame(a, g.stop)
  assert.equal(start, 0)
  assert.ok(sample(0.02) > 1)
  for (let i = 0; i < 4; i++) g.tick(1 / 60, 0, 0, false)
  assert.equal(a.t, held)
  assert.ok(Math.abs(fractureFrame(a, g.stop) - start - 4) < 1e-6)
  assert.ok(sample(0.22) < 0.21)
  assert.equal(sample(0.02, true), 0)
  a.confirmed = 0
  assert.ok(sample(0.02) < 0.21)
  // A miss follows the raw clip, with neither a contact pose nor a hold.
  assert.equal(fractureFrame(a, g.stop), (held - a.move.hit[9]) * 60)
  const view = (confirmed, age) => {
    const cam = new PerspectiveCamera(50, 1.8, 0.06, 180)
    a.confirmed = confirmed ? 1 << 9 : 0
    glassRecoil(cam, a, 9, age)
    return cam
  }
  assert.ok(view(1, 0).rotation.x > pin.rotation.x && view(1, 0.04).rotation.x < 0)
  assert.ok(view(1, 0.068).rotation.x < -0.007 && view(1, 0.068).fov > 50.5)
  for (let ms = 0; ms < 320; ms++) {
    const cam = view(1, ms / 1000)
    assert.ok(Math.hypot(cam.rotation.x, cam.rotation.y) < 0.016)
    assert.ok(Math.abs(cam.fov - 50) < 1 && Math.abs(cam.rotation.z) < 1e-6)
  }
  assert.equal(view(1, 0.32).rotation.x, 0)
  assert.equal(view(0, 0).fov, 50)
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

test('R folds, strikes down, recoils on impact and cuts back across the view', () => {
  const { g } = training()
  g.press('r')
  const a = g.action
  const shot = (i, age, confirmed) => {
    const view = new PerspectiveCamera(48, 16 / 9, 0.06, 180)
    glassRecoil(view, { ...a, confirmed }, i, age)
    view.updateProjectionMatrix()
    view.updateMatrixWorld()
    const p = new Vector3(0, 0, -7).project(view)
    return [(p.x * view.aspect) / 2, -p.y / 2, view.fov - 48]
  }
  for (let i = 0; i < 3; i++) {
    const bit = 1 << i
    assert.ok(shot(i, 0, bit - 1).every((v) => v === 0))
    assert.ok(shot(i, 0.3, bit).every((v) => v === 0))
  }
  const fold = shot(0, 0, 1),
    cut = shot(1, 0, 3),
    crest = shot(1, 0.084, 3),
    back = shot(2, 0, 7)
  assert.ok(fold[0] < 0 && fold[2] < 0)
  assert.ok(cut[1] > 2 * fold[1] && cut[1] > Math.abs(cut[0]))
  assert.ok(crest[1] < -0.025 && back[0] < -0.04 && back[2] > 0)
  for (const i of [1, 2]) {
    run(g, 120, a.move.hit[i] * 60)
    const held = a.t
    const start = tideFrame(a, g.stop)
    for (let j = 0; j < 5; j++) g.tick(1 / 120, 0, 0, false)
    assert.equal(a.t, held)
    assert.ok(Math.abs(tideFrame(a, g.stop) - start - 2.5) < 1e-6)
    assert.equal(tideFrame({ ...a, confirmed: 0 }, 0), held * 60)
    assert.ok(Math.abs(tideFrame({ ...a, t: held + 0.5 }) - (held + 0.5) * 60) < 1e-6)
  }
})

test('R holds the camera bearing through both splashes and returns to the player', () => {
  const { g } = training()
  g.press('r')
  const anchor = new Vector3(g.x, 0, g.z)
  for (const yaw of [-0.72, 0.72]) {
    const bearing = (f) => {
      g.action.t = f / 60
      const eye = new Vector3(0, 0, 5)
      const look = new Vector3()
      glassShot(g, 16 / 9, anchor, eye, look, 43, false, yaw, 0.275, 1, 0)
      eye.sub(look)
      return Math.atan2(eye.x, eye.z)
    }
    const start = bearing(208)
    for (const f of [220, 240, 244, 259, 271, 282, 287]) {
      assert.ok(Math.abs(bearing(f) - start) < 1e-6, 'camera panned during the curl at ' + f)
    }
    let last = start
    for (let f = 288; f <= 311; f++) {
      const angle = bearing(f)
      assert.ok(Math.abs(angle - last) < 0.03, 'abrupt return at ' + f)
      last = angle
    }
    assert.ok(Math.abs(last - yaw) < 1e-6)
  }
})

test('R kicks on takeoff before any hit and settles before the wings open', () => {
  function view(frame) {
    const camera = new PerspectiveCamera(42, 16 / 9, 0.06, 180)
    camera.position.z = 7
    glassLift(camera, frame)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const projected = new Vector3().project(camera)
    return { x: (projected.x * camera.aspect) / 2, y: -projected.y / 2, zoom: camera.fov - 42 }
  }
  const toe = view(34),
    launch = view(43)
  assert.ok(toe.y < -0.015 && launch.y < 1.6 * toe.y)
  assert.ok(launch.zoom > 4 && view(46).zoom < -1 && view(46).y > 0.01)
  for (let f = 30; f < 69; f += 0.25) {
    const { x, y, zoom } = view(f)
    assert.ok(Math.abs(x) < 0.02 && Math.abs(y) < 0.05 && Math.abs(zoom) < 5)
  }
  for (const f of [29, 69, 116, 138, 160, 208]) assert.deepEqual(view(f), view(0))
  assert.deepEqual(view(43), launch)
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
  grade(43)
  assert.ok(lens.w > 1)
  grade(43, true)
  assert.equal(lens.w, 0)
  grade(138)
  assert.equal(lens.w, 0)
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
  grade(43)
  assert.equal(lens.w, 0)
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

async function loadMesh(name) {
  let file = readFileSync('public/assets/' + name + '.glb')
  if (name === 'zephyr') {
    // Node has no browser image loader. Exercise the real geometry here
    // and check the embedded colour map on the source asset above.
    const io = new NodeIO()
    const doc = await io.readBinary(file)
    for (const texture of doc.getRoot().listTextures()) texture.dispose()
    file = await io.writeBinary(doc)
  }
  return (await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '')).scene
}

test('Blender foil retains its 65 path samples and the source library keeps the archived wave poses', async () => {
  const lib = await loadMesh('zephyr.wake')
  const rows = new Set()
  const uv = lib.getObjectByName('Foil').geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) rows.add(uv.getX(i))
  assert.equal(rows.size, 65)
  for (let i = 0; i <= 64; i++) assert.ok(rows.has(i / 64))
  const wave = lib.getObjectByName('Breaker')
  const geo = wave.geometry
  assert.ok(geo.morphTargetsRelative)
  const xyz = geo.attributes.position
  function extent(axis, pose) {
    const offset = pose && geo.morphAttributes.position[wave.morphTargetDictionary[pose]]
    let high = -Infinity
    for (let i = 0; i < xyz.count; i++) {
      high = Math.max(high, xyz.getComponent(i, axis) + (pose ? offset.getComponent(i, axis) : 0))
    }
    return high
  }
  assert.ok(extent(1, 'Gather') < 0.5 * extent(1))
  assert.ok(extent(0, 'Runout') > 2 * extent(0))
  assert.ok(extent(1, 'Runout') < 0.3 * extent(1))
})

test('E and F use a closed, two-sided quill solid separate from the R wing', async () => {
  const library = await loadMesh('zephyr.wake')
  const quill = library.getObjectByName('Quill').geometry
  const wing = library.getObjectByName('Plume').geometry
  assert.equal(wing.index.count, 800 * 3)
  quill.computeBoundingBox()
  assert.ok(quill.boundingBox.max.z > 0.12 && quill.boundingBox.min.z < -0.12)
  // Each edge must have a neighbour running in the opposite direction,
  // including the notches and the two very narrow ends.
  const edges = new Set()
  const indices = quill.index.array
  for (let i = 0; i < indices.length; i++) {
    const a = indices[i],
      b = indices[i % 3 === 2 ? i - 2 : i + 1]
    assert.notEqual(a, b)
    if (!edges.delete(b + ',' + a)) {
      assert.ok(!edges.has(a + ',' + b))
      edges.add(a + ',' + b)
    }
  }
  assert.equal(edges.size, 0)
})

test('F reflections and R splashes advance through impact holds while the hand stays still', () => {
  for (const [id, frame] of [
    ['f', 62],
    ['f', 87],
    ['r', 208],
    ['r', 244],
  ]) {
    const { g } = training()
    g.press(id)
    run(g, 240, frame)
    const a = g.action
    const at = a.t
    const start = tideFrame(a, g.stop)
    assert.ok(Math.abs(start - at * 60) < 1e-6)
    const dt = g.stop / 2
    assert.ok(dt > 0)
    g.tick(dt, 0, 0, false)
    assert.equal(a.t, at)
    assert.ok(Math.abs(tideFrame(a, g.stop) - start - dt * 60) < 1e-6)
  }
})

test('Skylark pins the hand, then kicks back as the mirror opens, only on contact', () => {
  const { g } = training()
  g.press('e')
  run(g, 240, 104)
  const a = g.action
  const at = a.t
  const hold = g.stop
  assert.equal(hold, 0.078)
  const start = fractureFrame(a, hold)
  g.tick(hold / 2, 0, 0, false)
  assert.equal(a.t, at)
  assert.ok(Math.abs(fractureFrame(a, g.stop) - start - hold * 30) < 1e-6)
  const sample = (age, confirmed, reduced = false) => {
    const camera = new PerspectiveCamera(50, 16 / 9, 0.06, 180)
    camera.position.z = 7
    const action = { ...a, confirmed }
    if (!reduced) glassRecoil(camera, action, 6, age)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const stage = new Vector4(),
      lens = new Vector4()
    expose(
      { action, stop: Math.max(0, hold - age) },
      camera,
      { blade: { visible: true } },
      stage,
      lens,
      new Vector3(),
      reduced,
      age,
      false,
    )
    return [camera.fov - 50, camera.rotation.x, lens.w, stage.w]
  }
  const impact = sample(0, a.confirmed)
  const rise = sample(hold, a.confirmed)
  assert.ok(impact[0] < -5 && impact[1] > 0.08 && impact[2] > 1)
  assert.ok(rise[0] > 5 && rise[1] < -0.05 && rise[2] > 0.9)
  assert.ok(rise[3] < impact[3] && impact[3] < 0)
  assert.deepEqual(sample(0, 63), [0, 0, 0, 0])
  assert.deepEqual(sample(0, a.confirmed, true), [0, 0, 0, 0])
  assert.ok(
    sample(0.27, a.confirmed)
      .slice(0, 3)
      .every((v) => Math.abs(v) < 1e-8),
  )
})

async function glassRig() {
  const library = await loadMesh('zephyr.wake')
  const blade = (await loadMesh('zephyr')).getObjectByName('Aster')
  return {
    library,
    blade,
    tip: new Vector3(),
    gem: new Vector3(0, 1, -2),
    face: new Vector3(0, 1.6, -2),
    hand: new Vector3(0, 1, -2),
    charge: { value: 0.5 },
  }
}

test('Released cuts advance in one direction without a folded tip or a second loop', async () => {
  const glass = await glassRig()
  glass.tip.set(0.8, 1.4, -0.2)
  const parent = new Group()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.z = 6
  const fx = glassFX(parent, { spearCamera, touch: false, reduced: false }, { glass }, new PointLight())
  const trail = parent.getObjectByName('Sword light')
  const { position, style } = trail.geometry.attributes
  const steps = 72,
    sides = 16
  // Opposite points on each closed section share a midpoint on the cut.
  const point = (i) => new Vector3().fromBufferAttribute(position, i)
  const centre = (j) => point(j * sides).lerp(point(j * sides + sides / 2), 0.5)
  for (const [id, hit] of [
    ['a', 0],
    ['b', 0],
    ['e', 0],
    ['f', 2],
    ['f', 3],
  ]) {
    const move = zephyr[id]
    const action = { glass: true, id, move, dir: 0, confirmed: 1 << hit, range: 2 }
    const update = (age) => {
      action.t = move.hit[hit] + age / 60
      fx.update({ x: 0, z: -2, action })
    }
    update(0)
    update(3)
    assert.ok(trail.visible)
    assert.equal(trail.geometry.drawRange.count, steps * sides * 6)
    const along = centre(steps).sub(centre(0)).setZ(0).normalize()
    for (let j = 1; j <= steps; j++) {
      assert.ok(
        centre(j)
          .sub(centre(j - 1))
          .dot(along) > 0,
        id + ' folded at ' + j,
      )
    }
    const mid = (steps / 2) * sides
    const span = () => point(mid).distanceTo(point(mid + sides / 2))
    const peak = span()
    assert.ok(style.getX(0) > 0)
    update(10)
    assert.ok(trail.visible && span() < peak)
    assert.equal(style.getX(0), 0)
  }
  fx.dispose()
})

test('E leaves the mirror at the first target when F changes focus, then clears it on reset', async () => {
  const glass = await glassRig()
  const parent = new Group()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.set(-1, 2, 6)
  const fx = glassFX(parent, { spearCamera, touch: false, reduced: false }, { glass }, new PointLight())
  const floor = parent.getObjectByName('Skylark • silvering')
  const blades = parent.getObjectByName('Skylark • falling glass')
  const action = { glass: true, id: 'e', move: zephyr.e, range: 2, dir: 0, confirmed: 127, t: 120 / 60 }
  const g = { x: 0, z: -2, action, time: 5, field: { ox: 3, oy: 1, oz: -2 } }
  fx.update(g)
  const old = floor.position.clone().add(new Vector3(3, 1, -2))
  const angle = floor.rotation.y
  g.action = { ...action, id: 'f', move: zephyr.f, confirmed: 0, t: 1 / 60, dir: 1 }
  g.field = { ox: -2, oy: 0, oz: 4 }
  g.time += 1 / 60
  spearCamera.rotateY(0.4)
  fx.update(g)
  assert.ok(floor.visible && blades.visible)
  assert.ok(
    floor.position
      .clone()
      .add(new Vector3(-2, 0, 4))
      .distanceTo(old) < 1e-6,
  )
  assert.equal(floor.rotation.y, angle)
  fx.reset()
  fx.update(g)
  assert.ok(!floor.visible && !blades.visible)
  fx.dispose()
})

test('Q sends two broad reflections from opposite sides and closes the panes on the lunge', async () => {
  const glass = await glassRig()
  const parent = new Group()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.z = 6
  const fx = glassFX(parent, { spearCamera }, { glass }, new PointLight())
  const action = { glass: true, id: 'q', move: zephyr.q, dir: 0, range: 3, confirmed: 0 }
  const mirrors = parent.getObjectByName('Mirrors and light shafts')
  const { position, style } = mirrors.geometry.attributes
  const n = 32,
    sides = 12
  const point = (i) => new Vector3().fromBufferAttribute(position, i)
  const centre = (i) => point(i).lerp(point(i + sides / 2), 0.5)
  function at(frame, kind) {
    action.t = frame / 60
    fx.update({ x: 0, z: -3, action })
    const indices = []
    if (!mirrors.visible) return indices
    const count = mirrors.geometry.drawRange.count / (6 * n * sides)
    for (let j = 0; j < count; j++) {
      const base = j * (n + 1) * sides
      if (style.getX(base) === kind) indices.push(base)
    }
    return indices
  }
  assert.equal(at(12, 2).length, 2)
  for (const [f, sign] of [
    [21, -1],
    [28, 1],
  ]) {
    const start = at(f - 3, 3).find((i) => centre(i).x * sign > 2)
    assert.ok(start != null)
    const flight = centre(start + n * sides)
    assert.ok(flight.x * sign > 0.5)
    assert.ok(!parent.getObjectByName('Mercury threads').visible)
    const index = at(f, 3).find((i) => centre(i).x * sign > 2)
    assert.ok(index != null)
    assert.ok(centre(index + n * sides).distanceTo(new Vector3(0, 1.03, 0)) < 1e-5)
    // Across and through the middle of the shaft, measured in world metres.
    const mid = index + (n / 2) * sides
    assert.ok(point(mid).distanceTo(point(mid + 6)) > 1.5)
    assert.ok(point(mid + 3).distanceTo(point(mid + 9)) > 0.5)
  }
  const panes = (f) => at(f, 7).map((i) => Math.abs(centre(i + (n / 2) * sides).x))
  // At 35 the second travelling face has cleared the two closing ones.
  const open = panes(35),
    closed = panes(40)
  assert.equal(open.length, 2)
  assert.equal(closed.length, 2)
  assert.ok(open.every((x) => x > 1.2) && closed.every((x) => x < 0.01))
  at(50, 7)
  assert.ok(!mirrors.visible)
  fx.dispose()
})

test('F fires fifteen timed passes but still deals damage on the four original accents', () => {
  const cuts = zephyr.f.cues.filter(([, key]) => key === 'zk_keel' || key === 'zk_hiss')
  assert.equal(volley.length, 15)
  assert.equal(cuts.length, volley.length)
  assert.deepEqual(
    zephyr.f.hit.slice(4, 8).map((t) => Math.round(60 * t)),
    [137, 146, 155, 164],
  )
  for (const [i, shot] of volley.entries()) {
    assert.equal(Math.round(cuts[i][0] * 60), shot.at - 5)
    assert.equal(Math.sign(cuts[i][4]), shot.side)
    if (i) assert.ok([3, 4].includes(shot.at - volley[i - 1].at))
  }
})

test('F stays level with light, continuous recoil between contacts and settles before the pin', () => {
  function kick(f, hit) {
    const camera = new PerspectiveCamera(50, 16 / 9, 0.06, 180)
    camera.position.z = 7
    glassVolley(camera, f)
    const move = zephyr.f
    for (let i = 7; i >= 4; i--) {
      const age = f / 60 - move.hit[i]
      if (age < 0) continue
      glassRecoil(camera, { id: 'f', move, confirmed: hit ? 255 : 0 }, i, age)
      break
    }
    // Composing two pitch/yaw kicks produces a tiny Euler roll (<0.003°).
    assert.ok(Math.abs(camera.rotation.z) < 0.00005)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const p = new Vector3().project(camera)
    return new Vector3((p.x * camera.aspect) / 2, p.y / 2, (camera.fov - 50) / 100)
  }
  for (const f of [100, 120, 179, 186]) assert.ok(kick(f, true).length() < 1e-6)
  // Bound the shift at quarter frames too, including the confirmed kick.
  for (let f = 120; f < 179; f += 0.25) {
    const p = kick(f, true)
    assert.ok(Math.hypot(p.x, p.y) < 0.012 && Math.abs(p.z) < 0.003)
    if (Number.isInteger(f) && f >= 125 && f <= 170)
      assert.ok(p.distanceTo(kick(f - 1, true)) > 0.001, 'idle shot ' + f)
    assert.deepEqual(kick(f, true), p)
  }
  for (const { at, damage } of volley) {
    if (damage) assert.ok(kick(at, true).distanceTo(kick(at, false)) > 0.003)
  }
})

test('F fixes six mirrors in the world and feeds each blade through its own centre', async () => {
  const glass = await glassRig()
  const parent = new Group()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.set(-1, 2, 6)
  const fx = glassFX(parent, { spearCamera, touch: false, reduced: false }, { glass }, new PointLight())
  const action = { glass: true, id: 'f', move: zephyr.f, range: 2, dir: 0, confirmed: 0 }
  const lenses = parent.getObjectByName('Mirror gates (F)')
  const blades = parent.getObjectByName('Six refractions')
  const planes = blades.material.uniforms.exitPlanes.value
  assert.ok(lenses.isInstancedMesh)
  assert.equal(lenses.instanceMatrix.count, 6)
  const { position } = lenses.geometry.attributes
  let relief = 0
  for (let i = 0; i < position.count; i++) {
    if (Math.hypot(position.getX(i), position.getY(i)) > 1.0001) continue
    relief = Math.max(relief, Math.abs(position.getZ(i)))
  }
  assert.ok(relief > 0.03 && relief < 0.06, 'thin raised lip around the face')
  const fixed = new Map(),
    emerging = new Set(),
    clear = new Set()
  const matrix = new Matrix4()
  const arrivals = new Set()
  for (let f = 109; f <= 186; f += 0.5) {
    // Follow a moving target on a slope while orbiting the camera.
    const origin = new Vector3(10 + f * 0.009, f * 0.002, 8 - f * 0.004)
    const field = { ox: origin.x, oy: origin.y, oz: origin.z }
    spearCamera.rotateY(0.008)
    action.t = f / 60
    fx.update({ x: 0, z: -2, action, field })
    const hubs = new Map(),
      normals = new Map()
    assert.equal(lenses.visible, lenses.count !== 0)
    for (let j = 0; j < lenses.count; j++) {
      const id = lenses.instanceColor.getX(j)
      lenses.getMatrixAt(j, matrix)
      const hub = new Vector3().setFromMatrixPosition(matrix).add(origin)
      const span = new Vector3().setFromMatrixColumn(matrix, 0)
      const up = new Vector3().setFromMatrixColumn(matrix, 1)
      assert.ok(Math.abs(up.length() - span.length()) < 1e-6)
      assert.ok(Math.abs(up.dot(span)) < 1e-6)
      normals.set(id, span.cross(up).normalize())
      const firing = volley.some(({ at, lane }) => lane === id && at - f === 7)
      if (firing) assert.ok(lenses.instanceColor.getY(j) > 0.9)
      if (!fixed.has(id)) fixed.set(id, hub)
      assert.ok(hub.distanceTo(fixed.get(id)) < 1e-5, 'mirror moved at ' + f)
      hubs.set(id, hub)
    }
    if (f >= 123 && f <= 170) assert.equal(hubs.size, 6)
    if (f >= 129 && f <= 170) assert.ok(blades.count >= 3, 'gap in volley at ' + f)
    if (f === 186) assert.ok(!lenses.visible)
    for (let i = 0; i < blades.count; i++) {
      const normal = new Vector3().fromArray(planes, 4 * i)
      if (!normal.lengthSq()) continue // The large finishing sword is never clipped.
      blades.getMatrixAt(i, matrix)
      const grip = new Vector3().setFromMatrixPosition(matrix)
      const axis = new Vector3().setFromMatrixColumn(matrix, 1)
      const tip = grip.clone().addScaledVector(axis, 1.346)
      const distance = normal.dot(grip) + planes[4 * i + 3]
      assert.ok(normal.dot(axis) > 0)
      const crossing = grip.addScaledVector(axis, -distance / normal.dot(axis)).add(origin)
      const match = [...hubs].find(([, hub]) => crossing.distanceTo(hub) < 1e-5)
      assert.ok(match, 'off-centre sword at ' + f)
      assert.ok(Math.abs(normal.dot(normals.get(match[0]))) > 0.9999, 'wrong exit plane at ' + f)
      const shot = volley.find((shot) => shot.at === f && shot.lane === match[0])
      if (shot && Math.abs(tip.y - 1.03 - shot.y) < 1e-5) arrivals.add(f)
      if (distance < 0) emerging.add(match[0])
      else clear.add(match[0])
    }
  }
  assert.equal(fixed.size, 6)
  assert.equal(emerging.size, 6)
  assert.equal(clear.size, 6)
  assert.equal(arrivals.size, 15)
  fx.dispose()
})

test('R keeps the lens on the moving light through the splash, return and release', async () => {
  const glass = await glassRig()
  const camera = new PerspectiveCamera(50, 16 / 9, 0.06, 180)
  camera.position.set(0, 2, 9)
  camera.updateMatrixWorld()
  const pipe = { spearCamera: camera, touch: false, reduced: false }
  const lamp = new PointLight()
  const fx = glassFX(new Group(), pipe, { glass }, lamp)
  const stage = new Vector4(),
    lens = new Vector4(),
    focus = new Vector3()
  const action = { glass: true, id: 'r', move: zephyr.r, dir: Math.PI / 2, range: 3 }
  const g = { x: -3, z: 0, glass: true, action }
  function at(frame, hits, stop = 0) {
    action.t = frame / 60
    action.confirmed = hits
    g.stop = stop
    fx.update(g)
    expose(g, camera, glass, stage, lens, focus, pipe.reduced, 0.1, false)
    const point = lamp.position.clone().project(camera)
    assert.ok(Math.abs(2 * lens.x - 1 - point.x) < 1e-6 && Math.abs(2 * lens.y - 1 - point.y) < 1e-6)
    return lamp.intensity
  }
  const peak = at(222, 3)
  assert.ok(peak > 0 && lamp.position.x > 0.5 && lamp.position.y > 1.4 && lens.z > 1)
  pipe.reduced = true
  const dim = at(222, 3)
  assert.ok(dim > 0 && dim < peak / 2 && lens.w === 0)
  pipe.reduced = false
  at(244, 7, zephyr.r.stop[2])
  assert.ok(lamp.position.distanceTo(new Vector3(0, 1.14, 0)) < 1e-5)
  const release = at(255, 7)
  assert.ok(lamp.position.x > 1 && lamp.position.y < 1)
  assert.ok(at(269, 7) < release && lamp.position.x > 4 && lamp.position.y < 0.25)
  assert.equal(at(232, 0), 0)
  assert.equal(lens.z + Math.abs(stage.z) + lens.w, 0)
  at(222, 3)
  fx.reset()
  assert.equal(lamp.intensity, 0)
  fx.dispose()
})

test('R opens deep shafts and separates its rising and returning water from the folding wings', async () => {
  const glass = await glassRig()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.set(-1, 2, 6)
  for (const touch of [false, true]) {
    const parent = new Group()
    const fx = glassFX(parent, { spearCamera, touch, reduced: touch }, { glass }, new PointLight())
    const wing = parent.getObjectByName('Plume')
    const light = parent.getObjectByName('Inverted Sea light')
    const plume = parent.getObjectByName('Water plumes')
    const action = { glass: true, id: 'r', move: zephyr.r, dir: 0, range: 3, confirmed: 0 }
    function at(f) {
      action.t = f / 60
      fx.update({ x: 0, z: -3, action })
    }
    // Opposite vertices measure the two diameters of the closed section.
    function sections(mesh, kind) {
      if (!mesh.visible) return []
      const { position, style } = mesh.geometry.attributes
      const n = mesh === light ? (touch ? 18 : 32) : touch ? 32 : 56
      const sides = touch ? 8 : mesh === light ? 12 : 16
      const out = []
      const point = (i) => new Vector3().fromBufferAttribute(position, i)
      const count = mesh.geometry.drawRange.count / (6 * n * sides)
      for (let i = 0; i < count; i++) {
        const start = i * (n + 1) * sides
        if (style.getX(start) !== kind) continue
        const mid = start + (n * sides) / 2
        out.push({
          foot: point(start),
          tip: point(start + n * sides),
          axis: point(mid)
            .sub(point(mid + sides / 2))
            .normalize(),
          width: point(mid).distanceTo(point(mid + sides / 2)),
          depth: point(mid + sides / 4).distanceTo(point(mid + (3 * sides) / 4)),
        })
      }
      return out
    }
    at(50)
    const beam = sections(light, 4).find((x) => x.foot.distanceTo(glass.gem) < 0.5)
    assert.ok(beam.width > 1.8 && beam.depth > 1)
    at(82)
    const arcs = sections(light, 8)
    assert.equal(arcs.length, 2)
    assert.ok(arcs.every((x) => x.width > 1 && x.depth > 0.6))
    at(138)
    assert.equal(wing.count, touch ? 18 : 30)
    assert.ok(!light.visible && !plume.visible)
    at(182)
    assert.equal(sections(light, 8).length, 3)
    // The jet leaves the edge, meets the torso on the hit frame and
    // detaches from the blade as its trailing end catches up.
    const chest = new Vector3(0, 1.03, 0)
    glass.tip.set(-0.56, 1.73, -2.31)
    for (const frame of [208, 244]) {
      at(frame - 4)
      const [early] = sections(plume, 3)
      assert.ok(early.foot.distanceTo(glass.tip) < 1e-5)
      assert.ok(early.tip.z > early.foot.z && early.tip.z < -0.7)
      at(frame)
      const [jet] = sections(plume, 3)
      assert.ok(jet.tip.distanceTo(chest) < 1e-5)
      assert.ok(jet.width > 1.4 && jet.depth > 0.8)
      at(frame + 9)
      const [tail] = sections(plume, 3)
      assert.ok(tail.foot.distanceTo(chest) < jet.foot.distanceTo(chest) * 0.6)
      assert.ok(tail.tip.distanceTo(chest) < 1e-5)
      at(frame + 15)
      assert.equal(sections(plume, 3).length, 0)
    }
    at(215)
    const rising = sections(plume, 1)[0]
    at(230)
    const faces = sections(light, 9)
    assert.equal(faces.length, 2)
    assert.ok(faces.every((x) => x.width > 4 && x.depth > 0.45))
    const cuts = sections(light, 10)
    assert.equal(cuts.length, 1)
    const [cut] = cuts
    assert.ok(cut.foot.y < 0 && cut.tip.y > 2 && cut.width > 1 && cut.depth > 0.5)
    const crest = sections(plume, 1)[0]
    assert.ok(crest.foot.distanceTo(rising.foot) < 1e-5 && Math.abs(crest.foot.y) < 0.02)
    assert.ok(crest.tip.y > rising.tip.y + 2 && crest.tip.y > 5)
    at(247)
    for (const kind of [0, 1, 2]) {
      const [body] = sections(plume, kind)
      assert.ok(body.width > 1.7 && body.depth > 0.85)
      assert.equal(Math.sign(body.tip.x - body.foot.x), kind === 2 ? 1 : -1)
    }
    at(258)
    assert.ok(sections(plume, 1)[0].tip.y < crest.tip.y - 1.5)
    at(230)
    assert.deepEqual(sections(plume, 1)[0], crest)
    assert.deepEqual(sections(light, 10), cuts)
    // In the landing hold both panes share one outline. Only the second
    // moves, travelling past the target in the direction of the strike.
    action.dir = touch ? 0.87 : 0
    const side = new Vector3(Math.cos(action.dir), 0, -Math.sin(action.dir))
    const forward = new Vector3(Math.sin(action.dir), 0, Math.cos(action.dir))
    at(214)
    const stacked = sections(light, 9)
    assert.ok(stacked[0].tip.distanceTo(stacked[1].tip) < 0.03)
    let last = 0
    for (const f of [217, 222, 228, 235, 243]) {
      at(f)
      const [fixed, moving] = sections(light, 9)
      assert.deepEqual(fixed, stacked[0])
      assert.ok(fixed.axis.distanceTo(side) < 1e-5 && moving.axis.distanceTo(side) < 1e-5)
      const offset = moving.tip.clone().sub(fixed.tip)
      assert.ok(Math.abs(offset.dot(side)) < 1e-5 && Math.abs(offset.y) < 1e-5)
      const depth = offset.dot(forward)
      assert.ok(depth > last)
      last = depth
    }
    assert.ok(last > 1.4)
    at(215)
    assert.deepEqual(sections(light, 9), stacked)
    fx.reset()
    assert.ok(!plume.visible && !light.visible && !wing.visible)
    fx.dispose()
  }
})

test('R water splits on the target, falls and replays in the direction of each cut', async () => {
  const glass = await glassRig()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.set(0, 2, 9)
  for (const touch of [false, true]) {
    const parent = new Group()
    const fx = glassFX(parent, { spearCamera, touch, reduced: touch }, { glass }, new PointLight())
    assert.equal(parent.getObjectByName('Breaker'), undefined)
    const splash = parent.getObjectByName('Impact splash')
    const drops = parent.getObjectByName('Spindrift').geometry
    const { position, flow, uv } = splash.geometry.attributes
    const action = { glass: true, id: 'r', move: zephyr.r, range: 3, confirmed: 0 }
    const point = new Vector3()
    for (const dir of [0, 0.87, -2]) {
      action.dir = dir
      const side = new Vector3(Math.cos(dir), 0, -Math.sin(dir))
      const forward = new Vector3(Math.sin(dir), 0, Math.cos(dir))
      const g = { glass: true, x: -3 * forward.x, z: -3 * forward.z, action }
      function at(f) {
        action.t = f / 60
        fx.update(g)
      }
      function bounds(f) {
        at(f)
        assert.ok(splash.visible)
        assert.ok(flow.array.every(Number.isFinite))
        assert.ok(position.array.every(Number.isFinite))
        let left = 0,
          right = 0,
          top = 0,
          bottom = Infinity,
          depth = 0
        for (let j = 0; j < position.count; j++) {
          // Measure the flying front. Water is still being fed into the trailing edge.
          if (uv.getX(j) < 0.55) continue
          point.fromBufferAttribute(position, j)
          left = Math.min(left, point.dot(side))
          right = Math.max(right, point.dot(side))
          top = Math.max(top, point.y)
          bottom = Math.min(bottom, point.y)
          depth = Math.max(depth, Math.abs(point.dot(forward)))
        }
        return { left, right, top, bottom, depth }
      }
      const peaks = []
      for (const hit of [208, 244]) {
        at(hit)
        assert.ok(!splash.visible)
        const root = bounds(hit + 1)
        assert.ok(root.top > 1 && root.top < 1.8 && root.bottom < 0.2)
        assert.ok(root.right - root.left < 1.8 && root.depth < 0.7)
        const peak = bounds(hit + 12)
        peaks.push(peak)
        assert.ok(peak.top > 3.6 && peak.left < -2.5 && peak.right > 2.5 && peak.depth > 1.7)
        assert.ok(peak.bottom >= 0)
        const count = drops.instanceCount
        assert.ok(count > 100 && count < drops.attributes.location.count)
        const spray = drops.attributes.location.array.slice(0, 4 * count)
        const shape = position.array.slice()
        const fall = bounds(hit + 29)
        assert.ok(fall.top < peak.top * 0.68 && fall.bottom >= 0)
        assert.ok(bounds(hit + 34).top < 0.1)
        at(hit + 35.5)
        assert.ok(!splash.visible)
        at(hit + 12)
        assert.deepEqual(position.array, shape)
        assert.equal(drops.instanceCount, count)
        assert.deepEqual(drops.attributes.location.array.slice(0, 4 * count), spray)
      }
      const [down, back] = peaks
      assert.ok(back.right - back.left > 1.2 * (down.right - down.left))
    }
    fx.dispose()
  }
})

test('R drains before control returns and leaves no water after interruption or reset', async () => {
  const glass = await glassRig()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.set(0, 2, 9)
  for (const touch of [false, true]) {
    const parent = new Group()
    const fx = glassFX(parent, { spearCamera, touch, reduced: touch }, { glass }, new PointLight())
    const film = parent.getObjectByName('Spill from the mirrored sky')
    const { flood, opacity } = film.material.uniforms
    const splash = parent.getObjectByName('Impact splash')
    const drops = parent.getObjectByName('Spindrift')
    const jet = parent.getObjectByName('Water plumes')
    const r = { glass: true, id: 'r', move: zephyr.r, dir: 0.42, range: 3, confirmed: 7 }
    const g = { glass: true, x: 0, z: -3, action: r }
    function at(f) {
      g.action = r
      r.t = f / 60
      fx.update(g)
    }
    function dry() {
      assert.ok(!film.visible && !splash.visible && !jet.visible && !drops.visible)
    }
    at(207)
    assert.ok(!film.visible && !splash.visible)
    at(230)
    assert.ok(film.visible && flood.value.w === 0)
    at(252)
    assert.ok(film.visible && splash.visible && drops.visible && flood.value.w > 0)
    at(272)
    assert.ok(film.visible && opacity.value > 0.99)
    let previous = opacity.value
    for (const f of [280, 288, 296, 302]) {
      at(f)
      assert.ok(film.visible && opacity.value > 0 && opacity.value < previous)
      previous = opacity.value
    }
    assert.ok(waterEnd <= 304 && waterEnd < zephyr.r.length * 60)
    for (const f of [waterEnd, 311, 312]) {
      at(f)
      dry()
    }
    for (const action of [
      null,
      { glass: true, id: 'q', move: zephyr.q, dir: -1, range: 3, confirmed: 0, t: 0 },
    ]) {
      at(247)
      assert.ok(film.visible && splash.visible && jet.visible && drops.visible)
      g.action = action
      fx.update(g)
      dry()
    }
    at(247)
    fx.reset()
    dry()
    fx.dispose()
  }
})

test('Every stroke plays through recovery and the same effect library survives a renderer restart', async () => {
  const glass = await glassRig()
  const spearCamera = new PerspectiveCamera()
  spearCamera.position.set(-1, 2, 6)
  const parent = new Group()
  const glow = new PointLight()
  for (const touch of [false, true]) {
    const fx = glassFX(parent, { spearCamera, touch, reduced: touch }, { glass }, glow)
    const group = parent.children[0]
    const mesh = (name) => group.getObjectByName(name)
    const g = { x: 0, z: -2 }
    for (const [id, move] of Object.entries(zephyr)) {
      const action = (g.action = {
        glass: true,
        id,
        move,
        range: 2,
        dir: 0,
        confirmed: 0,
        parried: touch,
      })
      let swept = false
      for (let f = 0; f <= Math.round(60 * move.length); f++) {
        action.t = f / 60
        for (let i = 0; i < move.hit.length; i++) if (action.t >= move.hit[i]) action.confirmed |= 1 << i
        glass.tip.set(Math.sin(0.22 * f), 1.3, -2 + Math.cos(0.22 * f))
        fx.update(g)
        swept ||= mesh('Foil').visible
        const trail = mesh('Sword light')
        // The last station of each held stroke has zero radius. Its
        // vertices must stay on the tip until the reflection releases.
        if (
          (id === 'a' && (f === 11 || f === 12 || f === 13)) ||
          (id === 'b' && (f === 12 || f === 26)) ||
          (id === 'c' && f === 39) ||
          (id === 'q' && f === 40) ||
          (id === 'e' && (f === 17 || f === 104)) ||
          (id === 'f' && [32, 194, 229].includes(f))
        ) {
          assert.ok(trail.visible, id + ' @ ' + f)
          const geo = trail.geometry
          const last = geo.getIndex().getX(geo.drawRange.count - 1)
          const point = new Vector3().fromBufferAttribute(geo.attributes.position, last)
          assert.ok(point.distanceTo(glass.tip) < 1e-5, id + ' @ ' + f)
        }
        if (id === 'b' && f === 29)
          assert.equal(trail.geometry.drawRange.count, 2 * (touch ? 40 * 10 : 72 * 16) * 6)
        const plumes = mesh('Water plumes')
        if (id !== 'r' || f <= 201 || f >= 271) assert.ok(!plumes.visible)
        if (id === 'r') {
          assert.equal(mesh('Quill').count, 0)
          if (f === 138) assert.equal(mesh('Plume').count, touch ? 18 : 30)
          if (f >= 163) assert.equal(mesh('Plume').count, 0)
          if (f === 230 || f === 247) {
            const indices = (touch ? 32 * 8 : 56 * 16) * 6
            assert.ok(plumes.visible)
            assert.equal(plumes.geometry.drawRange.count / indices, f === 230 ? 2 : 4)
            assert.ok(plumes.geometry.attributes.position.array.every(Number.isFinite))
          }
        } else {
          assert.equal(mesh('Plume').count, 0)
          if (id === 'e' && f === 24) assert.equal(mesh('Quill').count, 2)
          if (id === 'f' && f === 194) assert.equal(mesh('Quill').count, 3)
        }
        const cross = mesh('Crossing blades (F)')
        const splash = mesh('Impact splash')
        if (id !== 'r' || f < 208 || f >= 279) assert.ok(!splash.visible)
        if (id !== 'f' || f <= 57 || f >= 88) assert.ok(!cross.visible)
        if (id === 'f') {
          if (f < 229) assert.ok(!mesh('Spill from the mirrored sky').visible)
          if (f === 240) assert.ok(mesh('Spill from the mirrored sky').visible)
          if (f === 62 || f === 74) {
            assert.ok(cross.visible)
            assert.ok(cross.geometry.attributes.position.array.every(Number.isFinite))
            const perCut = 6 * (touch ? 32 * 8 : 56 * 12)
            if (f === 62) {
              // Both cuts are already visible at contact. The first
              // outgoing blade starts moving during the 21 ms hold.
              fx.update({ ...g, stop: move.stop[1] })
              assert.equal(cross.geometry.drawRange.count, 2 * perCut)
              fx.update({ ...g, stop: 0 })
              assert.equal(cross.geometry.drawRange.count, 3 * perCut)
            } else assert.equal(cross.geometry.drawRange.count, 6 * perCut)
          }
          if (f === 74) {
            const blades = mesh('Six refractions')
            assert.equal(blades.count, 4)
            const directions = []
            for (let i = 0; i < 4; i++) {
              const matrix = new Matrix4()
              blades.getMatrixAt(i, matrix)
              directions.push(new Vector3().setFromMatrixColumn(matrix, 1).normalize())
            }
            for (let i = 0; i < 2; i++) {
              const low = directions[i],
                high = directions[i + 2]
              assert.ok(low.x * (i ? 1 : -1) > 0.8 && high.x * low.x > 0)
              assert.ok(high.y > low.y + 0.16 && high.z < low.z - 0.3)
            }
          }
        }
        const silver = mesh('Skylark • silvering')
        const glassBlades = mesh('Skylark • falling glass')
        const refraction = mesh('Skylark • refraction')
        if (id === 'e') {
          assert.ok(!mesh('Spill from the mirrored sky').visible)
          if (f === 104 || f === 111) {
            assert.ok(silver.visible && glassBlades.visible)
            assert.equal(refraction.visible, !touch)
            assert.ok(glassBlades.count <= (touch ? 10 : 16))
          }
          if (f === 111) assert.ok(glassBlades.count >= 5)
        }
        if (id !== 'e' || f >= 139 || f <= 98)
          assert.ok(!silver.visible && !glassBlades.visible && !refraction.visible)
        if (id === 'r' && f === 230) {
          assert.ok(splash.visible)
          const spray = mesh('Spindrift').geometry
          assert.ok(spray.instanceCount > 0 && spray.instanceCount <= spray.attributes.location.count)
          assert.ok(spray.attributes.location.array.every(Number.isFinite))
        }
        if (id === 'f' && f === 73) assert.equal(mesh('Rift').count, 2)
        if (id === 'f' && f === 227) assert.ok(!mesh('Broken firmament').visible)
        if (id === 'f' && f === 269) assert.ok(mesh('Broken firmament').count >= (touch ? 20 : 50))
        if (id === 'f' && (f === 227 || f === 269))
          assert.ok(!mesh('Inverted mirror').visible && !mesh('Falling facets').visible)
        if (id === 'f' && f === 269) {
          assert.ok(!mesh('Ascending current').visible)
          assert.ok(mesh('Upwelling').visible)
        }
        if (id === 'f' && f === 240) {
          assert.ok(mesh('Inverted mirror').visible)
          assert.ok(mesh('Broken firmament').count >= 40)
          assert.ok(mesh('Ascending current').visible)
        }
        for (const m of group.children) {
          if (!m.visible || !m.isInstancedMesh) continue
          assert.ok(m.count > 0 && m.count <= m.instanceMatrix.count)
          assert.ok(m.instanceMatrix.array.every(Number.isFinite), m.name)
        }
      }
      assert.ok(swept, id)
      assert.ok(mesh('Foil').geometry.attributes.position.array.every(Number.isFinite))
      g.action = null
      fx.update(g)
      assert.ok(group.children.every((m) => !m.visible))
      assert.equal(glow.intensity, 0)
    }
    fx.dispose()
    assert.equal(parent.children.length, 0)
  }
})
