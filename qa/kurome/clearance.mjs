// Sweep the actual indexed models with the runtime transform, instead of
// inferring floor height from the origin of the grip.
import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const views = [],
  errors = []
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 230))
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(() => {
    qa.freeze()
    qa.g.field.begin(qa.g)
  })
  for (const [id, times] of Object.entries({
    tailor: [1.32, 1.56, 1.76, 2.98, 3.92],
    trace: [1.51, 2.53, 3.94, 4.54],
    casket: [1.82, 2.46, 3.44, 4.14],
    ball: [18.31, 19.32, 19.94, 21.16],
    ninth: [
      4.5, 4.84, 5.01, 7.04, 9.12, 11.51, 12.97, 13.14, 14.82, 16.94, 17.44, 19.93, 21.212, 21.345,
      21.475, 21.81, 22.34, 22.93, 23.97,
    ],
  })) {
    const report = { min: Infinity, samples: 0, byMesh: {} }
    let hits = 0
    for (const t of times) {
      const stats = await page.evaluate(
        ([id, t]) => {
          const { g, frame, scene, cam } = qa,
            f = g.field
          if (f.cast?.id !== id) {
            f.life = 18640
            f.move(g, 0, 0)
            f.x = g.x = 0
            f.z = g.z = 6
            cam.orbit(cam.yaw * 200, 0)
            frame(0, false)
            f.conduct(g, id)
            if (id === 'trace') {
              const play = g.tick.bind(g)
              g.tick = (dt, ...args) =>
                f.cast?.id === 'trace' && f.cast.t < 1.58 ? play(dt, 1, 0) : play(dt, ...args)
            }
          }
          let hits = 0
          let min = Infinity,
            samples = 0,
            closest = 0,
            byMesh = {}
          const models =
            id === 'tailor'
              ? ['Clasp-1', 'Clasp1', 'LeftShear', 'RightShear']
              : id === 'trace'
                ? ['Pins']
                : id === 'casket'
                  ? ['Reliquary0', 'Reliquary1', 'Manacles', 'WardKey', 'Escutcheon']
                  : id === 'ball'
                    ? ['Chandelier', 'Lustre0', 'Lustre1', 'MusicBox', 'WardKey']
                    : ['Execution', 'SwordHand', 'Digits', 'Sabres', 'RegentCrown', 'RegentJaw']
          const matrix = scene.matrixWorld.clone(),
            instance = matrix.clone()
          const toBlade = matrix.clone(),
            bind = matrix.clone(),
            point = scene.position.clone(),
            delta = point.clone()
          const digit = scene.getObjectByName('Digits')
          const pose = { morphTargetInfluences: digit.geometry.morphAttributes.position.map(() => 0) }
          const sword = scene.getObjectByName('Execution')
          // Read the actual chisel tip from the indexed blade.
          const sabres = scene.getObjectByName('Sabres')
          const vertices = sabres.geometry.attributes.position
          const tip = point.clone().fromBufferAttribute(vertices, 0)
          for (let i = 1; i < vertices.count; i++)
            if (vertices.getY(i) > tip.y) tip.fromBufferAttribute(vertices, i)
          const links = qa.effects.getObjectByName('Fetters')
          const hooks = qa.effects.getObjectByName('NeedleJaw')
          const dolls = qa.effects.getObjectByName('Poppets')
          const left = qa.effects.getObjectByName('Porcelain-1'),
            right = qa.effects.getObjectByName('Porcelain1')
          if (qa.effects.getObjectByName('Undertow') || qa.effects.getObjectByName('BloodIron'))
            throw Error('Old plume or spire geometry still registered')
          while (f.cast && f.cast.t < t) {
            f.life = 18640
            frame(1 / 120, false)
            if (id === 'ninth') {
              const a = f.cast,
                m = a.marks[a.fired - 1]
              const hook = m?.kind === 'suture'
              if ((hook || m?.kind === 'thrall') && a.t - m.time < 1 / 120) {
                const group = hook
                  ? qa.effects.getObjectByName('NeedleJaw')
                  : scene.getObjectByName('Sabres')
                const c = Math.cos(m.yaw),
                  s = Math.sin(m.yaw)
                let checked = 0
                for (const q of m.nodes) {
                  const axis = q.x * c - q.z * s
                  if (!hook && Math.abs(axis) >= 14.16 + m.r) continue
                  group.getMatrixAt(checked++, instance)
                  const { x, y, z } = hook
                    ? point.setFromMatrixPosition(instance)
                    : point.copy(tip).applyMatrix4(instance)
                  if (!hook) {
                    if (!links.visible || y > 0.36 || y < 0.09)
                      throw Error('Blade height ' + y + ' at ' + m.time)
                    let nearest = Infinity
                    for (let i = 0; i < links.count; i++) {
                      links.getMatrixAt(i, instance)
                      delta.setFromMatrixPosition(instance)
                      nearest = Math.min(nearest, Math.hypot(delta.x - x, delta.z - z))
                    }
                    if (nearest > 0.79) throw Error('Chain missed point by ' + nearest + ' at ' + m.time)
                  }
                  const deviation = hook
                    ? Math.hypot(x - q.x, z - q.z)
                    : Math.abs(x * c - z * s - Math.min(14.16, Math.max(-14.16, axis)))
                  if (!group.visible || !(deviation < 0.001) || (hook && Math.abs(y - 0.049) > 0.001))
                    throw Error(m.kind + ' off mark at ' + m.time)
                }
                if (group.count !== checked || !checked)
                  throw Error('Wrong number of ' + m.kind + ' at ' + m.time)
                hits++
              }
              const age = m ? a.t - m.time : -1
              if (m?.kind === 'hand' && age < 0.22) {
                if (!left.visible || !right.visible) throw Error('Missing mask at ' + a.t)
                left.getMatrixAt(0, instance)
                point.setFromMatrixPosition(instance)
                right.getMatrixAt(0, instance)
                const span = point.distanceTo(delta.setFromMatrixPosition(instance))
                if ((age < 0.009 && span > 1.1) || (age > 0.153 && span < 4))
                  throw Error('Seam separation ' + span)
              }
              if (hook && age > 0.21 && age < 0.41) {
                if (dolls.count !== 5 || hooks.count !== 5 || !dolls.visible)
                  throw Error('Missing puppets at ' + a.t)
                for (let j = 0; j < 5; j++) {
                  hooks.getMatrixAt(j, instance)
                  point.setFromMatrixPosition(instance)
                  dolls.getMatrixAt(j, instance)
                  if (point.distanceTo(delta.setFromMatrixPosition(instance)) > 0.001)
                    throw Error('Detached doll ' + j)
                }
              }
              const souls = qa.effects.getObjectByName('ReleasedSouls')
              if ((a.t < 21.395 || a.t > 23.94) && (souls.visible || souls.count))
                throw Error('Souls outside release window')
              if (a.t > 22 && a.t < 23 && (!souls.visible || souls.count !== 8))
                throw Error('Missing soul')
              for (let i = 0; i < souls.count; i++) {
                souls.getMatrixAt(i, instance)
                if (!instance.elements.every(Number.isFinite) || instance.elements[13] < 6.5)
                  throw Error('Invalid release transform')
              }
              if (a.t >= 17.23) {
                for (const key of [
                  'NeedleJaw',
                  'ShatteredMask',
                  'Porcelain-1',
                  'Porcelain1',
                  'Poppets',
                  'Sleeves',
                  'Fetters',
                  'Sabres',
                ]) {
                  const prop = qa.effects.getObjectByName(key) ?? scene.getObjectByName(key)
                  if (prop.visible) throw Error('Leftover ' + key + ' during the jaw cut')
                }
              }
            }
            if (id === 'ball') {
              const target = f.cast.marks[f.cast.fired]
              const until = target?.time - f.cast.t
              if (until > 0 && until <= 1 / 120) {
                const key = scene.getObjectByName('WardKey')
                key.getMatrixAt(0, instance)
                const [x, , z] = instance.elements.slice(12)
                if (!key.visible || !key.count || Math.hypot(x - target.x, z - target.z) > 0.001)
                  throw Error('Key off mark ' + target.time)
                hits++
              }
            }
            if (f.cast.t < (id === 'ball' ? 13.6 : 0.1)) continue
            const gripping = id === 'ninth' && sword.visible
            if (gripping) {
              sword.updateWorldMatrix(true, false)
              toBlade.copy(sword.matrixWorld).invert()
            }
            if (id === 'ninth' && f.cast.t >= 21.34 && f.cast.t < 21.37) {
              const point = sword.position.clone().set(0.166 * 0.61 * 0.61, 3.29 * 0.61, 0)
              sword.localToWorld(point)
              const dist = scene
                .getObjectByName('RegentCrown')
                .getWorldPosition(sword.position.clone())
                .distanceTo(point)
              if (!(dist < 0.018)) throw Error('blade missed seam by ' + dist)
            }
            if (id === 'trace' && Math.abs(f.cast.t - 1.89) < 0.005) {
              // Sample actual vertices of the captured running pose. Bone matrices
              // already encode world translation, including a moving stage.
              for (let i = 0; i < 3; i++) {
                const m = scene.getObjectByName('Imprint' + i)
                const q = m.userData.point
                const center = m.position.clone().set(0, 0, 0)
                const temp = center.clone(),
                  matrix = m.matrix.clone()
                m.updateWorldMatrix(true, false)
                const g = m.geometry.attributes
                for (let j = 0; j < g.position.count; j += 43) {
                  const v = m.position
                    .clone()
                    .fromBufferAttribute(g.position, j)
                    .applyMatrix4(m.bindMatrix)
                  temp.set(0, 0, 0)
                  for (let k = 0; k < 4; k++) {
                    const index = g.skinIndex.getComponent(j, k)
                    matrix.fromArray(m.skeleton.boneMatrices, index * 16)
                    temp.addScaledVector(v.clone().applyMatrix4(matrix), g.skinWeight.getComponent(j, k))
                  }
                  center.add(temp.applyMatrix4(m.bindMatrixInverse).applyMatrix4(m.matrixWorld))
                }
                center.divideScalar(Math.ceil(g.position.count / 43))
                if (!m.visible || !(Math.hypot(center.x + f.ox - q.x, center.z + f.oz - q.z) < 0.63))
                  throw Error('misaligned imprint ' + i)
              }
            }
            for (const key of models) {
              const m = scene.getObjectByName(key)
              if (!m?.visible || !m.parent.visible) continue
              m.updateWorldMatrix(true, false)
              const p = m.geometry.attributes.position
              for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) {
                if (m.isInstancedMesh) {
                  m.getMatrixAt(k, instance)
                  matrix.multiplyMatrices(m.matrixWorld, instance)
                } else matrix.copy(m.matrixWorld)
                const test = gripping && (key === 'SwordHand' || (key === 'Digits' && k >= 5))
                if (test) bind.multiplyMatrices(toBlade, matrix)
                // Instanced finger poses live in the morph texture. The rest
                // vertices alone miss the moving knuckles during the grasp.
                const shapes = m.geometry.morphAttributes.position
                if (m === digit) m.getMorphAt(k, pose)
                const weights = m === digit ? pose.morphTargetInfluences : m.morphTargetInfluences
                const e = matrix.elements
                for (let j = 0; j < p.count; j++) {
                  point.fromBufferAttribute(p, j)
                  if (shapes)
                    for (let i = 0; i < shapes.length; i++) {
                      if (!weights[i]) continue
                      point.addScaledVector(delta.fromBufferAttribute(shapes[i], j), weights[i])
                      point.addScaledVector(delta.fromBufferAttribute(p, j), -weights[i])
                    }
                  const y = e[1] * point.x + e[5] * point.y + e[9] * point.z + e[13]
                  if (test) {
                    const v = point.applyMatrix4(bind)
                    const grip = Math.abs(v.y + 0.391) <= 0.386 && Math.hypot(v.x, v.z) < 0.066
                    const gem =
                      (Math.abs(v.x) + Math.abs(Math.abs(v.z) - 0.079)) / 0.135 +
                        Math.abs(v.y - 0.183) / 0.22 <
                        1 ||
                      (Math.abs(v.x) + Math.abs(Math.abs(v.z) - 0.159)) / 0.095 +
                        Math.abs(v.y - 0.177) / 0.167 <
                        1 ||
                      (Math.abs(v.x) + Math.abs(Math.abs(v.z) - 0.24)) / 0.02 +
                        Math.abs(v.y - 0.191) / 0.081 <
                        1
                    if (grip || gem)
                      throw Error(
                        key + ' ' + k + ' inside ' + (grip ? 'handle' : 'guard gem') + ' at ' + f.cast.t,
                      )
                  }
                  if (y < min) {
                    min = y
                    closest = f.cast.t
                  }
                  if (!(key in byMesh) || byMesh[key] > y) byMesh[key] = y
                  if (!Number.isFinite(y)) throw Error(key + ' nonfinite vertex')
                }
                samples++
              }
            }
          }
          return { min, closest, samples, byMesh, hits }
        },
        [id, t],
      )
      hits += stats.hits
      report.samples += stats.samples
      for (const [key, y] of Object.entries(stats.byMesh))
        report.byMesh[key] = Math.min(report.byMesh[key] ?? Infinity, y)
      if (stats.min < report.min) {
        report.min = stats.min
        report.closest = stats.closest
      }
      if (t === 3.92 || t === 21.16 || t === 22.93 || t === 4.54 || t === 4.14) continue
      for (const rot of [0, 1.39, Math.PI, -0.72]) {
        await page.evaluate((r) => {
          const { cam, frame, g } = qa
          cam.orbit((cam.yaw - g.field.cast.view - r) * 200, 0)
          frame(0)
        }, rot)
        views.push(
          await sharp(await page.screenshot())
            .resize(324)
            .toBuffer(),
        )
      }
    }
    if (id === 'ball' || id === 'ninth') {
      assert.equal(hits, id === 'ball' ? 7 : 5)
      report.aligned = hits
    }
    console.log(id, report)
    if (
      report.samples === 0 ||
      report.min < 0 ||
      (id === 'ninth' &&
        ['Execution', 'RegentCrown', 'RegentJaw'].some((key) => report.byMesh[key] === undefined))
    )
      errors.push(id + ' floor penetration')
  }
  // Both choices are sampled in-game, including the instant when the
  // second set of spikes would normally be visible.
  for (const seal of [true, false]) {
    const result = await page.evaluate((seal) => {
      const { scene, g, frame } = qa,
        f = g.field
      f.begin(g)
      f.move(g, 0, 0)
      g.x = f.x = 0
      g.z = f.z = 6
      frame(0, false)
      f.conduct(g, 'casket')
      while (!f.current) frame(1 / 120, false)
      const p = f.current,
        q = p.nodes[seal ? p.white : 1]
      g.x = q.x - f.ox
      g.z = q.z - f.oz
      while (f.cast.t < 3.43) frame(1 / 120, false)
      frame(0)
      const count = (name) => {
        const m = scene.getObjectByName(name)
        return m.visible ? m.count : 0
      }
      return {
        canceled: !!f.cast.marks[1].canceled,
        gate: count('Palisade'),
        plate: count('Escutcheon'),
        keys: count('WardKey'),
      }
    }, seal)
    console.log('Coffin lock', result)
    assert.equal(result.canceled, seal)
    assert.equal(result.gate > 0, !seal)
    assert.equal(result.plate, seal ? 0 : 2)
    assert.equal(result.keys, 0)
  }
  await sharp({
    create: {
      width: 4 * 324,
      height: 183 * Math.ceil(views.length / 4),
      channels: 3,
      background: 'black',
    },
  })
    .composite(views.map((input, i) => ({ input, left: (i % 4) * 324, top: Math.floor(i / 4) * 183 })))
    .jpeg({ quality: 91 })
    .toFile('qa/kurome/clearance.jpg')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
