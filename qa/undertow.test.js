import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, Matrix4, PerspectiveCamera, Quaternion, Vector3, Vector4 } from 'three'
import { corsairStride } from '../src/gait.js'
import { runSource } from '../work/undertow/run.mjs'
import { Combat } from '../src/combat.js'
import { readActions } from '../src/skymeasure/rig.js'
import { haul, tideKit, tideCues } from '../src/undertow/moves.js'
import { exposure, reflectedLight } from '../src/undertow/dusk.js'
import { cutlassWake } from '../src/undertow/wake.js'
import { broadside } from '../src/undertow/camera.js'

test('Siren keeps a thick, camera-independent cross-section through a cut', () => {
  const { g } = training()
  g.press('attack')
  const origin = new Vector3()
  for (const touch of [false, true]) {
    const group = new Group()
    const pipe = { touch, staffAxes: new Matrix4().makeTranslation(0, 1, 5) }
    const wake = cutlassWake(group, pipe)
    const mesh = group.children[0]
    const { position, uv, stroke } = mesh.geometry.attributes
    const draw = (frame) => {
      g.action.t = frame / 60
      haul(g, g.action)
      wake.draw(g.action, origin.set(g.x, 0, g.z))
    }
    draw(12)
    assert.ok(mesh.visible)
    // Measure the depth perpendicular to the full width of the middle section.
    let start = 0
    while (start < uv.count && uv.getX(start) < 0.5) start++
    let end = start
    while (end < uv.count && uv.getX(end) === 0.5) end++
    assert.ok(end > start)
    const from = new Vector3().fromBufferAttribute(position, start)
    const axis = new Vector3()
      .fromBufferAttribute(position, (start + end) / 2)
      .sub(from)
      .normalize()
    let radius = 0
    for (let i = start; i < end; i++) {
      const v = new Vector3().fromBufferAttribute(position, i).sub(from)
      radius = Math.max(radius, v.addScaledVector(axis, -v.dot(axis)).length())
    }
    assert.ok(radius > 0.05)
    // The view can change brush coordinates, but never the shape of the sweep.
    const held = position.array.slice()
    pipe.staffAxes.makeTranslation(0, 6, 0)
    draw(12)
    assert.deepEqual(position.array, held)
    assert.ok(stroke.array.every(Number.isFinite))
    assert.ok(uv.array.every(Number.isFinite))
    draw(24)
    assert.equal(mesh.visible, false)
    assert.equal(mesh.geometry.drawRange.count, 0)
  }
})

test('Siren leaves the cut in place through the aerial turn and draws both E strokes separately', () => {
  const { g } = training()
  g.press('e')
  const group = new Group()
  const wake = cutlassWake(group, { staffAxes: new Matrix4() })
  const mesh = group.children[0]
  const { position, stroke, uv } = mesh.geometry.attributes
  const origin = new Vector3()
  const draw = (frame) => {
    g.action.t = frame / 60
    haul(g, g.action)
    wake.draw(g.action, origin.set(g.x, 0, g.z))
    return mesh.geometry.drawRange.count
  }
  // Jump directly to contact, with no prior tip or grip samples.
  const oneCut = draw(116)
  assert.ok(oneCut > 0)
  let mid = 0
  while (mid < uv.count && uv.getX(mid) < 0.5) mid++
  assert.ok(mid > 0 && stroke.getZ(mid) > 0.5)
  const atHit = new Vector3().fromBufferAttribute(position, mid)
  const before = origin.clone()
  draw(119)
  assert.ok(origin.distanceTo(before) > 0.2)
  assert.ok(stroke.getZ(mid) > 0.5)
  assert.ok(new Vector3().fromBufferAttribute(position, mid).distanceTo(atHit) < 1e-5)
  assert.equal(draw(122), 2 * oneCut)
  assert.ok(mesh.geometry.drawRange.count <= mesh.geometry.index.count)
  assert.ok(position.array.every(Number.isFinite))
  assert.equal(draw(126), oneCut)
  assert.equal(draw(87), 0)
  assert.equal(draw(116), oneCut)
  assert.ok(new Vector3().fromBufferAttribute(position, mid).distanceTo(atHit) < 1e-5)
})

test('Siren cuts only at sword cues and leaves no trail on a dash, shot or recovery', () => {
  const group = new Group()
  const wake = cutlassWake(group, { staffAxes: new Matrix4(), touch: true })
  const mesh = group.children[0]
  const origin = new Vector3()
  for (const [id, move] of Object.entries(tideKit)) {
    const { g } = training()
    if ('abc'.includes(id)) {
      g.chain = 'abc'.indexOf(id)
      g.chainUntil = 1
      g.press('attack')
    } else g.press(id)
    const a = g.action
    const cuts = move.hit.filter((_, i) => ['cut', 'plunge', 'cross'].includes(move.kinds[i]))
    if (id === 'r') cuts.push(131 / 60, 181 / 60)
    const draw = (time) => {
      a.t = time
      if (id !== 'dash') haul(g, a)
      wake.draw(a, origin.set(g.x, 0, g.z))
      return mesh.visible
    }
    for (const time of cuts) {
      assert.ok(draw(time), id + ' at ' + time * 60)
      const v = wake.direction(a, time * 60, new Vector3())
      assert.ok(Math.abs(v.length() - 1) < 1e-6)
    }
    for (const t of move.hit)
      if (cuts.every((at) => Math.abs(t - at) > 10 / 60)) assert.equal(draw(t), false)
    if (id === 'dash') assert.equal(draw(12 / 60), false)
    assert.equal(draw(move.length), false)
  }
})

test('Hải Táng keeps the E landing visible when the player lowers the camera', () => {
  const g = { action: { id: 'e', t: 0 }, distance: 2 }
  for (let f = 125; f <= 165; f++) {
    g.action.t = f / 60
    const eye = new Vector3(0, 1, 7)
    broadside(g, 16 / 9, new Vector3(), eye, new Vector3(0, 1, 0), 45, false, 1, -0.095, 1, 0)
    assert.ok(eye.y >= 0.3, 'camera crossed the floor on frame ' + f)
  }
})

test('Hải Táng ships three indexed weapons with shared finishes and fits the original triangle budget', async () => {
  const { NodeIO } = await import('@gltf-transform/core')
  const root = (await new NodeIO().read('public/assets/undertow.glb')).getRoot()
  assert.deepEqual(
    root
      .listMeshes()
      .map((m) => m.getName())
      .sort(),
    ['Leviathan', 'Matchlock', 'Siren'],
  )
  const [finish] = root.listMaterials()
  assert.equal(root.listMaterials().length, 1)
  assert.ok(finish.getBaseColorTexture() && finish.getMetallicRoughnessTexture())
  const points = {}
  let triangles = 0
  for (const mesh of root.listMeshes()) {
    const name = mesh.getName()
    assert.ok(root.listNodes().some((n) => n.getName() === name && n.getMesh() === mesh))
    assert.equal(mesh.listPrimitives().length, 1)
    const [p] = mesh.listPrimitives()
    assert.equal(p.getMaterial(), finish)
    assert.equal(p.getMode(), 4)
    triangles += p.getIndices().getCount() / 3
    for (const key of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
      assert.ok(p.getAttribute(key).getArray().every(Number.isFinite), name + ' ' + key)
    }
    const shade = p.getAttribute('COLOR_0')
    assert.ok(shade.getMin([])[0] < shade.getMax([])[0], name + ' lost the contact shadows')
    points[name] = p.getAttribute('POSITION')
  }
  assert.ok(triangles <= 34824, triangles + ' tris')

  // The rig's trail, muzzle flash and the rider's boots use prop-local metres.
  const near = (positions, matches) => {
    const point = []
    for (let i = 0; i < positions.getCount(); i++) {
      if (matches(...positions.getElement(i, point))) return true
    }
    return false
  }
  assert.ok(near(points.Siren, (x, y, z) => Math.hypot(x - 0.173, y - 1.34, z) < 0.001))
  assert.ok(
    near(points.Matchlock, (x, y, z) => Math.abs(x - 0.39) < 0.002 && Math.hypot(y - 0.111, z) < 0.05),
  )
  for (const side of [-1, 1]) {
    assert.ok(
      near(
        points.Leviathan,
        (x, y, z) => Math.abs(y - 1.784) < 0.001 && Math.hypot(x - side * 2.425, z) < 0.38,
      ),
    )
  }
  assert.ok(Math.abs(points.Leviathan.getMin([])[2] + 0.74) < 0.002)
})

test('Hải Táng keeps the anchor etching on confirmed contact and clears it during hitstop', () => {
  const camera = new PerspectiveCamera(45, 16 / 9, 0.06, 180)
  camera.position.set(4, 2, 7)
  camera.lookAt(0, 1, 0)
  camera.updateMatrixWorld()
  const lens = new Vector4(),
    storm = new Vector4(),
    point = new Vector3()
  const action = { id: 'r', t: 164 / 60, move: tideKit.r, confirmed: 1 }
  const { g } = training()
  const read = (age, reduced = false, incoming = false, current = action) =>
    exposure(current, lens, storm, reduced, false, age, incoming, camera, point, g)
  read(0)
  assert.equal(storm.z, 0)
  action.confirmed |= 2
  read(0.01)
  assert.equal(storm.z, 1)
  assert.ok(lens.z > 0)
  read(0.05)
  assert.equal(storm.z, 1)
  read(0.063)
  assert.ok(storm.z < 0)
  read(0.125)
  assert.ok(storm.z === 0)
  read(0, false, true)
  assert.equal(storm.z, 0)
  read(0, true)
  assert.equal(lens.z, 0)
  assert.equal(storm.w, 0)
  camera.aspect = 9 / 16
  read(0)
  assert.equal(storm.z, 0)
  read(0, false, false, null)
  assert.deepEqual(storm.toArray(), [0, 0, 0, 0])
  assert.deepEqual(lens.toArray(), [0.5, 0.5, 0, 0])
})

test('Hải Táng contact light follows impact colour and never survives a whiff or reset', () => {
  const foot = new Vector4()
  for (const [id, move] of Object.entries(tideKit)) {
    for (const [i, t] of move.hit.entries()) {
      const action = { id, t, dir: 0.24, move, confirmed: 0 }
      reflectedLight(action, foot, false)
      assert.equal(foot.x, 0)
      action.confirmed = 1 << i
      reflectedLight(action, foot, false)
      if (id === 'r' && i === 0) {
        assert.equal(foot.x, 0)
        continue
      }
      assert.ok(foot.x > 0 && foot.y > 0 && foot.w === action.dir)
      if (id === 'r') assert.equal(foot.z > 0.5, i === 2)
      const full = foot.x
      reflectedLight(action, foot, true)
      assert.ok(foot.x > 0 && foot.x < full)
      reflectedLight(null, foot, false)
      assert.deepEqual(foot.toArray(), [0, 0, 0, 0])
      action.t += 0.7
      reflectedLight(action, foot, false)
      assert.equal(foot.x, 0)
    }
  }
})

function training(range = 4.2) {
  const events = []
  const g = new Combat((key, v) => {
    if (key === 'hit') events.push({ key, index: v.i, t: v.a.t, id: v.a.id, power: v.power })
    if (key === 'cue') events.push({ key, name: v[0] })
  }, 'undertow')
  g.immortal = true
  g.z = range
  g.x = 0
  g.yaw = Math.PI
  return { g, events }
}
function to(g, f = Infinity, hz = 60, dx = 0, auto = false) {
  const a = g.action
  for (let i = 0; i < 8 * hz; i++) {
    if (!g.action || g.action !== a || g.action.t * 60 >= f) return
    g.tick(1 / hz, dx, 0, auto)
  }
  assert.fail('Action has not released control')
}
test('Hải Táng uses a complete Blender score, shared pauldron weights and stereo samples', () => {
  const data = readFileSync('public/assets/undertow.bin')
  const start = 4 + data.readUInt32LE()
  const { bones, clips, plates } = JSON.parse(data.subarray(4, start))
  const sky = readFileSync('public/assets/skymeasure.bin')
  const reference = JSON.parse(sky.subarray(4, 4 + sky.readUInt32LE()))
  assert.deepEqual(plates, reference.plates)
  assert.equal(new Set(bones).size, 52)
  assert.deepEqual(Object.keys(clips).sort(), ['idle', 'run', ...Object.keys(tideKit)].sort())
  const step = 44 + 8 * (bones.length + 1)
  for (const [key, m] of Object.entries(tideKit)) {
    assert.equal(m.length, clips[key][1] / 60)
    assert.ok(m.hit.every((t) => t < m.cancel))
    assert.ok(m.cues.every(([t, s]) => t < m.length && tideCues.includes(s)))
    assert.equal(m.kinds.length, m.hit.length)
    assert.equal(m.mult.length, m.hit.length)
  }
  const sample = (f, k) => data.readFloatLE(start + clips.r[0] + step * f + 4 * k)
  assert.ok(sample(110, 1) > 6.5 && sample(110, 6) === 1)
  assert.ok(sample(164, 4) < 0 && sample(164, 1) > 4)
  assert.ok(sample(182, 1) < 0.8 && sample(204, 6) === 1 && sample(222, 6) < 0.001)
  assert.equal(tideCues.length, 15)
  for (const name of tideCues) {
    const wave = readFileSync('public/sfx/' + name + '.wav')
    assert.equal(wave.toString('ascii', 0, 4), 'RIFF')
    assert.equal(wave.readUInt16LE(22), 2)
    assert.equal(wave.readUInt32LE(24), 44100)
    assert.equal(wave.readUInt16LE(34), 16)
    assert.ok(wave.length > 44000)
  }
})
test('Hải Táng seats the sword sleeve under the rigid cap throughout every swing', () => {
  const bytes = readFileSync('public/assets/undertow.bin')
  const { select, rotation, bones, clips, sleeve, plates } = readActions(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  )
  const arm = bones.indexOf('RightArm')
  const guard = bones.indexOf('RightGuard')
  const shell = new Set(plates.RightGuard)
  const cloth = new Set()
  for (const [i, ...pairs] of sleeve) {
    assert.ok(!shell.has(i) && !cloth.has(i))
    cloth.add(i)
    assert.ok(pairs.length >= 2 && pairs.length <= 8 && pairs.length % 2 === 0)
    let total = 0
    for (let k = 0; k < pairs.length; k += 2) {
      assert.ok(bones[pairs[k]] && pairs[k + 1] > 0)
      total += pairs[k + 1]
    }
    assert.ok(Math.abs(total - 65535) <= 2)
  }
  // The projecting corner of the cuff in F and the top of the shoulder braid.
  for (const i of [8647, 8648, 8649, 22282]) {
    const [, joint, weight] = sleeve.find(([v]) => v === i)
    assert.equal(joint, guard)
    assert.ok(weight > 0.7 * 65535)
  }
  const a = new Quaternion(),
    b = new Quaternion()
  const upper = new Vector3(),
    cap = new Vector3()
  for (const [id, [, end]] of Object.entries(clips)) {
    for (let f = 0; f <= end; f++) {
      select(id, f / 60)
      rotation(a, arm + 1)
      rotation(b, guard + 1)
      upper.set(0, 1, 0).applyQuaternion(a)
      cap.set(0, 1, 0).applyQuaternion(b)
      assert.ok(upper.distanceTo(cap) < 0.0002, id + ' cap drift at ' + f)
      if (id === 'f' && f === 14) assert.ok(a.angleTo(b) > 1, 'cap rolled over with the sword')
    }
  }
})

test('Hải Táng Blender motion matches the shared Run clip before foot planting', async () => {
  const { nodes, sample } = await runSource()
  const bytes = readFileSync('public/assets/undertow.bin')
  const { select, rotation, scalar, bones, clips } = readActions(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  )
  const q = new Quaternion()
  const hip = new Vector3()
  assert.equal(clips.run[1], corsairStride.frames)
  for (let f = 0; f <= corsairStride.frames; f++) {
    sample(f / corsairStride.frames, 1)
    select('run', f / 60)
    hip.set(scalar(0), scalar(1), scalar(2)).multiplyScalar(100)
    assert.ok(hip.distanceTo(nodes.Hips.position) < 0.0001)
    for (const [index, name] of bones.entries()) {
      rotation(q, index + 1)
      if (/Arm|Hand|Guard/.test(name)) {
        if (nodes[name]) nodes[name].quaternion.copy(q)
        continue
      }
      assert.ok(q.angleTo(nodes[name].quaternion) < 0.0001, name + ' diverged at frame ' + f)
    }
    // Measure across the moving rib cage, even when the runner is leaning.
    // The former cutlass elbow reached the centre of the jacket mid-stride.
    const chest = nodes.Spine.getWorldPosition(new Vector3())
    const inverse = nodes.Spine.getWorldQuaternion(q).invert()
    for (const [side, sign] of [
      ['Right', -1],
      ['Left', 1],
    ]) {
      const elbow = nodes[side + 'ForeArm'].getWorldPosition(new Vector3())
      assert.ok(sign * elbow.sub(chest).applyQuaternion(inverse).x > 0.195, side + ' elbow at ' + f)
    }
  }
})

test('Hải Táng keeps a straight sword wrist and carries the arm through each cut', async () => {
  const { nodes } = await runSource()
  const data = readFileSync('public/assets/undertow.bin')
  const { select, rotation, bones, clips } = readActions(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  )
  const samples = bones.map((name) => nodes[name])
  const shoulder = new Vector3(),
    elbow = new Vector3(),
    wrist = new Vector3(),
    knuckle = new Vector3()
  for (const [id, [, end]] of Object.entries(clips)) {
    // Dead Reckoning cuts the line and slashes on landing between damage events.
    const cuts =
      id === 'r'
        ? [131, 181]
        : (tideKit[id]?.hit
            .filter((_, i) => ['cut', 'cross', 'plunge'].includes(tideKit[id].kinds[i]))
            .map((t) => Math.round(t * 60)) ?? [])
    let minX = Infinity,
      maxX = -Infinity
    for (let f = 0; f <= end; f += 0.5) {
      select(id, f / 60)
      for (const [i, node] of samples.entries()) if (node) rotation(node.quaternion, i + 1)
      nodes.RightArm.getWorldPosition(shoulder)
      nodes.RightForeArm.getWorldPosition(elbow)
      nodes.RightHand.getWorldPosition(wrist)
      nodes.RightHandMiddle1.getWorldPosition(knuckle)
      if (id === 'a' && f >= 6 && f <= 16) {
        minX = Math.min(minX, wrist.x)
        maxX = Math.max(maxX, wrist.x)
      }
      const palm = knuckle.sub(wrist)
      const forearm = wrist.sub(elbow)
      const upper = elbow.sub(shoulder)
      assert.ok(forearm.angleTo(palm) < (7 * Math.PI) / 180, id + ' wrist at frame ' + f)
      if (cuts.some((at) => Math.abs(f - at) <= 2)) {
        const bend = (upper.angleTo(forearm) * 180) / Math.PI
        assert.ok(bend > 5 && bend < 26, id + ' elbow at frame ' + f + ' bent ' + bend)
      }
    }
    // Relative to the pelvis, so a longer step alone cannot pass this check.
    if (id === 'a') assert.ok(maxX - minX > 0.84, 'Opening sweep stopped short')
  }
})

test('Hải Táng carries the raised cutlass into Slash 2 and stays over the hips on attacks', async () => {
  const { nodes } = await runSource()
  const bytes = readFileSync('public/assets/undertow.bin')
  const { select, rotation, bones, clips } = readActions(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  )
  select('a', tideKit.a.cancel)
  const link = bones.map((_, i) => rotation(new Quaternion(), i + 1))
  select('b', 0)
  for (const [i, name] of bones.entries())
    assert.ok(link[i].angleTo(rotation(new Quaternion(), i + 1)) < 0.06, 'A → B discontinuity at ' + name)

  // A positive local chest angle can still lean away from the target
  // once the hips turn. Test the actual silhouette along the attack axis.
  const hip = new Vector3(),
    line = new Vector3()
  const spine = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head'].map((name) => [
    nodes[name],
    bones.indexOf(name) + 1,
  ])
  for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r']) {
    for (let f = 0; f <= clips[id][1]; f += 0.5) {
      // Crossfire and the release from the anchor each include a full flip.
      if ((id === 'f' && f > 14 && f < 31) || (id === 'r' && f > 133 && f < 165)) continue
      select(id, f / 60)
      for (const [bone, index] of spine) rotation(bone.quaternion, index)
      nodes.Head.getWorldPosition(line).sub(nodes.Hips.getWorldPosition(hip))
      const degrees = (Math.atan2(line.z, line.y) * 180) / Math.PI
      assert.ok(degrees >= ('abc'.includes(id) ? -4 : -10), id + ' leans back at frame ' + f)
    }
  }
})

test('Both Hải Táng cuts land the closing step before contact and never backpedal at close range', () => {
  for (const [id, end] of [
    ['a', 1.58],
    ['b', 1.61],
  ]) {
    for (const range of [1.32, 1.58, 1.9, 4.2, 7]) {
      const { g } = training(range)
      g.chain = id === 'b' ? 1 : 0
      g.chainUntil = 1
      g.press('attack')
      const landing = range - Math.min(tideKit[id].chase, Math.max(0, range - end))
      for (let f = 1; f <= 12; f++) {
        const previous = g.distance
        g.tick(1 / 60, 0, 0, false)
        assert.ok(g.distance <= previous + 1e-6 && previous - g.distance < 0.43, id + ' stride at ' + f)
        if (f <= 2) assert.ok(Math.abs(g.distance - range) < 1e-6)
        if (f >= 11) assert.ok(Math.abs(g.distance - landing) < 1e-6)
      }
    }
  }
})

test('Hải Táng keeps the running seam closed and carries the knees through the tuck', () => {
  const bytes = readFileSync('public/assets/undertow.bin')
  const { select, rotation, scalar, bones, clips } = readActions(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  )
  const previous = bones.map(() => new Quaternion()),
    sample = new Quaternion()
  for (const [id, [, end]] of Object.entries(clips)) {
    for (let f = 0; f <= end; f++) {
      select(id, f / 60)
      for (const i of [7, 8]) assert.ok(scalar(i) >= 0)
      bones.forEach((name, index) => {
        if (!/Foot|Leg/.test(name)) return
        rotation(sample, index + 1)
        if (f > 0)
          assert.ok(sample.angleTo(previous[index]) < Math.PI / 3, id + ' ' + name + ' frame ' + f)
        previous[index].copy(sample)
      })
    }
  }
  for (const id of ['idle', 'run']) {
    select(id, 0)
    const pose = bones.map((_, i) => rotation(new Quaternion(), i + 1)),
      root = [scalar(0), scalar(1), scalar(2)]
    select(id, clips[id][1] / 60)
    pose.forEach((q, i) => assert.ok(rotation(sample, i + 1).angleTo(q) < 0.001, id + ' ' + bones[i]))
    root.forEach((v, i) => assert.ok(Math.abs(v - scalar(i)) < 0.0001))
  }
})

for (const hz of [24, 30, 60, 120, 144])
  test('All 24 contacts and their sound triggers fire exactly once at ' + hz + ' Hz', () => {
    let count = 0
    for (const [key, m] of Object.entries(tideKit)) {
      const { g, events } = training()
      if ('abc'.includes(key)) {
        g.chain = 'abc'.indexOf(key)
        g.chainUntil = 1
        g.press('attack')
      } else g.press(key)
      const a = g.action
      assert.equal(a.id, key)
      to(g, Infinity, hz)
      assert.equal(g.action, null)
      const hits = events.filter((e) => e.key === 'hit')
      count += hits.length
      assert.deepEqual(
        hits.map((e) => e.index),
        m.hit.map((_, i) => i),
      )
      assert.equal(a.confirmed, (1 << hits.length) - 1)
      for (const e of hits)
        assert.ok(e.power > 0 && e.t >= m.hit[e.index] && e.t - m.hit[e.index] <= 1 / hz + 1e-6)
      assert.deepEqual(
        events.filter((e) => e.key === 'cue').map((e) => e.name),
        m.cues.map((c) => c[1]),
      )
    }
    assert.equal(count, 24)
  })
test('Steering is locked at takeoff. An air dash bends the swing without dropping a shot', () => {
  const { g } = training(),
    { g: mirror } = training(),
    { g: baseline } = training()
  for (const actor of [g, mirror, baseline]) {
    actor.press('e')
    to(actor, 15, 120, actor === mirror ? -1 : 1)
    to(actor, 62, 120, actor === mirror ? 1 : -1)
  }
  assert.ok(Math.abs(g.x + mirror.x) < 0.00001 && Math.abs(g.z - mirror.z) < 0.00001)
  assert.ok(Math.abs(g.x) > 1)
  const a = g.action
  g.press('dash')
  assert.equal(g.evading, true)
  assert.ok(g.kits.every((k) => k.dash === tideKit.dash.cool))
  to(g, 71, 120)
  to(baseline, 71, 120)
  assert.ok(Math.hypot(g.x - baseline.x, g.z - baseline.z) > 0.75)
  to(g, 91, 120)
  assert.equal(g.evading, false)
  to(baseline, 91, 120)
  assert.ok(Math.hypot(g.x - baseline.x, g.z - baseline.z) < 0.00001)
  assert.equal(g.action, a)
  to(g)
  assert.equal(g.hits, 7)
})
test('A zip can parry one evadable attack, reloading Crossfire only on success', () => {
  const { g } = training()
  g.cd.f = 6
  g.press('q')
  to(g, 11)
  assert.equal(g.catchWound(200), false)
  assert.ok(g.cd.f > 0)
  to(g, 18)
  assert.equal(g.catchWound(0), false)
  assert.equal(g.catchWound(200), true)
  assert.equal(g.cd.f, 0)
  assert.equal(g.catchWound(200), false)
})
test('A missed cut never credits a contact. A ranged shot in the same action still lands', () => {
  const { g, events } = training(9)
  g.press('f')
  const a = g.action
  to(g)
  assert.equal(a.confirmed, 30)
  assert.deepEqual(
    events.filter((e) => e.key === 'hit').map((e) => e.index),
    [1, 2, 3, 4],
  )
})
test('Holding attack chains three moves. R rejects early cancels but honors an exit buffered at the end', () => {
  const { g } = training()
  g.press('attack')
  for (const id of ['a', 'b', 'c']) {
    assert.equal(g.action.id, id)
    to(g, Infinity, 60, 0, id !== 'c')
  }
  assert.equal(g.hits, 6)
  g.press('r')
  const a = g.action
  to(g, 104)
  g.press('dash')
  assert.equal(g.next, null)
  assert.equal(g.action, a)
  to(g, 240)
  g.press('q')
  assert.equal(g.next.key, 'q')
  to(g)
  g.tick(1 / 60, 0, 0, false)
  assert.equal(g.action.id, 'q')
  assert.equal(a.confirmed, 7)
})
