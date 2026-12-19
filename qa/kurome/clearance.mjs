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
    ball: [18.31, 19.32, 19.94, 21.16],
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
                : ['Chandelier', 'Lustre0', 'Lustre1', 'MusicBox', 'WardKey']
          const matrix = scene.matrixWorld.clone(),
            instance = matrix.clone()
          const point = scene.position.clone(),
            delta = point.clone()
          if (qa.effects.getObjectByName('Undertow') || qa.effects.getObjectByName('BloodIron'))
            throw Error('Old plume or spire geometry still registered')
          while (f.cast && f.cast.t < t) {
            f.life = 18640
            frame(1 / 120, false)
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
                const shapes = m.geometry.morphAttributes.position
                const weights = m.morphTargetInfluences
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
      if (t === 3.92 || t === 21.16 || t === 4.54 || t === 4.14) continue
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
    if (id === 'ball') {
      assert.equal(hits, 7)
      report.aligned = hits
    }
    console.log(id, report)
    if (report.samples === 0 || report.min < 0) errors.push(id + ' floor penetration')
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
    .toFile('work/record/kurome/clearance.jpg')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
