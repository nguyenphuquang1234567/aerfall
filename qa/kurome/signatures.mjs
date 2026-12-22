// Deterministic checkpoints complement the live (audio + RAF) hard.mjs captures.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const touch = !!process.env.TOUCH
const quiet = !!process.env.QUIET
const dir = 'work/record/duovfx/' + (process.argv[2] || (touch ? 'touch' : 'desktop'))
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-2000))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.url(), r.status()])
  })
  await page.goto(
    'http://127.0.0.1:5177/?mode=kurome&style=nightbloom&difficulty=' + (touch ? 'hard' : 'normal'),
  )
  await page
    .waitForFunction(() => window.qa && !document.querySelector('#load'))
    .catch((e) => {
      if (errors.length) throw Error(errors.join('\n'))
      throw e
    })
  const idle = await page.evaluate(
    async ([quiet, bloom]) => {
      qa.freeze()
      const { g, frame, cam, pipe, sfx } = qa,
        f = g.field
      await sfx.ready
      cam.reduce(quiet)
      pipe.reduce(quiet)
      pipe.bloom.value = bloom
      f.enter(g)
      f.begin(g)
      frame(1 / 60)
      window.startCast = (id) => {
        f.cast = null
        f.idle = 1
        f.open = 0
        f.poise = 10300
        f.life = 18640
        g.stop = 0
        f.move(g, 0, 0)
        g.x = f.x = 0
        g.z = f.z = 3.25
        f.yaw = 0
        frame(1 / 60)
        f.conduct(g, id)
      }
      return pipe.stats
    },
    [quiet, +!process.env.NOBLOOM],
  )
  console.log({ idle })
  const results = { idle }
  const sets = {
    heir: [
      0.56, 0.84, 1.08, 1.18, 1.37, 1.6, 1.74, 1.84, 1.97, 2.13, 2.36, 2.61, 2.71, 3.2, 3.72, 4.08, 4.66,
      4.81, 5.26, 5.43, 5.56, 5.6, 5.72, 5.93, 6.31, 6.69, 7.47,
    ],
    retainers: [
      0.34, 0.53, 0.75, 1, 1.25, 1.43, 1.61, 1.76, 1.85, 2.11, 2.38, 2.55, 2.65, 2.93, 3.19, 3.36, 3.47,
      3.63, 3.84, 4.06, 4.22, 4.34, 4.44, 4.63, 4.89, 5.3, 5.46,
    ],
  }
  for (const [id, keys] of Object.entries(sets)) {
    if (process.env.CAST && process.env.CAST !== id) continue
    await page.evaluate((id) => startCast(id), id)
    const stats = (results[id] = {})
    const tiles = []
    const W = 420,
      H = touch ? 194 : 236
    for (const t of keys) {
      stats[t] = await page.evaluate((t) => {
        const { frame, pipe, effects, g } = qa,
          a = g.field.cast
        for (let j = 0; j < 780 && a === g.field.cast && a.t < t - 1e-6; j++)
          frame(Math.min(1 / 60, t - a.t), false)
        frame(0)
        if (!a || Math.abs(a.t - t) > 0.001) throw Error('Seek failed ' + t)
        const group = effects.getObjectByName('Kurome · signatures')
        if (!group?.visible) throw Error('Missing signature at ' + t)
        const batches = {}
        group.traverseVisible((m) => {
          if (!m.isMesh) return
          const geom = m.geometry
          batches[m.name] = m.isInstancedMesh ? m.count : geom.drawRange.count
          if (
            m.isInstancedMesh &&
            (m.count > m.instanceMatrix.count ||
              !m.instanceMatrix.array.every(Number.isFinite) ||
              !m.instanceColor.array.every(Number.isFinite))
          )
            throw Error(m.name + ' instances')
          if (
            geom.drawRange.count !== Infinity &&
            geom.drawRange.count > (geom.index?.count ?? geom.attributes.position.count)
          )
            throw Error(m.name + ' overflow')
          for (const attr of Object.values(geom.attributes))
            if (!attr.array.every(Number.isFinite)) throw Error(m.name + ' attribute')
        })
        const hands = group.getObjectByName('Three Before Me · puppeteers')
        let cords = 0
        if (hands.visible) {
          for (const m of hands.material.uniforms.pose.value)
            if (!m.elements.every(Number.isFinite)) throw Error('Invalid puppet joint')
          const ink = group.getObjectByName('Kurome · metallic threads').geometry
          const { stroke, position } = ink.attributes
          // Each cord starts with one pair of vertices at u=0, v=±1.
          let last = -1
          for (let j = 0; j < ink.drawRange.count; j++) last = Math.max(last, ink.index.getX(j))
          const ends = []
          for (let j = 0; j <= last; j += 2) {
            if (stroke.getZ(j) !== 2) continue
            if (stroke.getX(j) === 0) cords++
            if (stroke.getX(j) === 1)
              ends.push(
                hands.position
                  .clone()
                  .fromBufferAttribute(position, j)
                  .lerp(hands.position.clone().fromBufferAttribute(position, j + 1), 0.5),
              )
          }
          // Before release, check each knot against an independently sampled
          // animated joint. A correct count alone misses detached strings.
          const first = [1.43, 2.38, 3.19].indexOf(t)
          if (first !== -1) {
            for (const name of ['The Rook', 'The Mourner', 'The Headsman'].slice(first)) {
              const actor = qa.scene.getObjectByName(name)
              const bones = actor.material.uniforms.bones.value
              for (const joint of [9, 1, 15]) {
                const socket = actor.position
                  .clone()
                  .set(0, joint === 1 ? 0.18 : 0, 0)
                  .applyMatrix4(bones[joint])
                  .applyMatrix4(actor.matrix)
                const i = ends.findIndex((v) => v.distanceTo(socket) < 0.001)
                if (i === -1) throw Error(name + ' loose string at ' + t)
                ends.splice(i, 1)
              }
            }
          }
        }
        return { ...pipe.stats, draws: Object.keys(batches).length, batches, cords }
      }, t)
      assert.ok(stats[t].fx <= (touch ? 20 : 45))
      assert.ok(stats[t].depth)
      assert.deepEqual(errors, [])
      const img = await page.screenshot({ path: dir + '/' + id + t + '.jpg', quality: 94 })
      const tile = await sharp(img).resize(W, H, { fit: 'fill' }).jpeg({ quality: 91 }).toBuffer()
      const info = await sharp(tile).stats()
      assert.ok(info.channels[0].stdev > 12, 'empty view ' + t)
      if (id === 'retainers') {
        // Sample an unobstructed patch of deck, outside the warning and the HUD.
        const data = await sharp(tile)
          .extract({ left: touch ? 86 : 38, top: Math.floor(H * 0.64), width: 36, height: 14 })
          .raw()
          .toBuffer()
        let luma = 0
        for (let j = 0; j < data.length; j += 3)
          luma += 0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2]
        stats[t].deck = Math.round((luma * 3) / data.length)
      }
      tiles.push({ input: tile, left: W * (tiles.length % 3), top: H * Math.floor(tiles.length / 3) })
    }
    await sharp({
      create: { width: W * 3, height: H * Math.ceil(tiles.length / 3), channels: 3, background: '#000' },
    })
      .composite(tiles)
      .jpeg({ quality: 94 })
      .toFile(dir + '/' + id + '.jpg')
    const peak = {}
    for (const stat of Object.values(stats))
      for (const key of ['fx', 'draws', 'calls', 'tris']) peak[key] = Math.max(peak[key] || 0, stat[key])
    console.log(id, peak)
    assert.ok(peak.draws <= 3)
    if (id === 'heir') {
      assert.ok(stats[0.84].batches['Kurome · metallic threads'])
      assert.ok(stats[1.6].batches['Sweet Madness · spider lilies'] >= 4)
      assert.ok(stats[3.72].batches['Sweet Madness · swallowtails'] > 0)
      assert.ok(stats[5.93].batches['Sweet Madness · spider lilies'] >= 6)
      assert.equal(stats[7.47].draws, 0)
    } else {
      for (const [t, n] of [
        [1.43, 3],
        [2.38, 2],
        [3.19, 1],
        [3.63, 0],
      ]) {
        assert.equal(stats[t].batches['Three Before Me · puppeteers'] ?? 0, n, 'Hands at ' + t)
        assert.equal(stats[t].cords, 3 * n, 'Tethers at ' + t)
      }
      for (const t of [1.85, 2.65, 3.47, 4.44])
        assert.ok(stats[t].batches['Three Before Me · petals'] > 0)
      assert.equal(stats[5.46].draws, 0)
      for (const t of keys) assert.ok(stats[t].deck >= 0.8 * stats[5.46].deck, 'Deck blacked out at ' + t)
    }
  }
  // Each new cast switches sides. Keep the reference shots in their original
  // sequence and exercise interruption separately, after both contact sheets.
  for (const id of Object.keys(sets)) {
    if (!results[id]) continue
    await page.evaluate((id) => {
      const { g, frame, effects } = qa
      startCast(id)
      for (let i = 0; i < 96; i++) frame(1 / 60, false)
      frame(0)
      const group = effects.getObjectByName('Kurome · signatures')
      const ink = group.getObjectByName('Kurome · metallic threads').geometry
      const count = ink.drawRange.count
      const snapshot = ink.attributes.position.array.slice()
      frame(0)
      if (
        !count ||
        count !== ink.drawRange.count ||
        !snapshot.every((v, i) => v === ink.attributes.position.array[i])
      )
        throw Error('Non-repeatable held frame')
      g.field.cast = null
      frame(0)
      if (group.visible || group.children.some((m) => m.visible) || ink.drawRange.count)
        throw Error('stale cast')
    }, id)
  }
  fs.writeFileSync(dir + '/stats.json', JSON.stringify(results, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
