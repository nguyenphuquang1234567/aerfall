// Exercise the real encounter clock/pose, including both ultimate portraits.
// VIDEO=1 writes 60 Hz close-ups of these clips without the HUD.
import { create } from './setup.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

const dir = 'work/record/ice-face/frames/'
mkdirSync(dir, { recursive: true })
const video = !!process.env.VIDEO
const { b, p, errors } = await create(false, 1280, 720)
const shots = [
  ['intro', 135, 99, null],
  ['needles', 0, 95, -0.22],
  ['bloom', 0, 96, 0.34],
  ['maw', 49, 105, -0.32],
  ['calve', 99, 71, 0.23],
  ['hurt', 0, 79, -0.12],
  ['ballet', 0, 72, null],
  ['midnight', 0, 72, null],
  ['idle', 173, 102, 0.11],
]
const report = {}
try {
  const meta = await p.evaluate(() => {
    const { g, scene, camera: c, pipe, frame } = qa,
      f = g.field
    const boss = scene.getObjectByName('Ice Queen'),
      head = boss.getObjectByName('Head')
    const bone = boss.getObjectByName('mixamorigHead')
    const draw = pipe.draw
    let angle
    pipe.draw = (...args) => {
      if (angle !== null) {
        const center = bone.getWorldPosition(c.position.clone())
        center.y += 0.112
        const a = angle + f.yaw
        c.position.set(center.x + 1.03 * Math.sin(a), center.y + 0.002, center.z + 1.03 * Math.cos(a))
        c.lookAt(center)
        c.fov = 29
        c.updateProjectionMatrix()
        c.updateMatrixWorld()
      }
      draw.apply(pipe, args)
    }
    const dt = 1 / 60
    const weights = head.morphTargetInfluences
    let shot, elapsed
    window.prepare = (id, first, yaw) => {
      elapsed = 0
      angle = yaw
      shot = id
      if (id === 'intro') {
        f.state = 'intro'
        f.intro = 0
      } else {
        if (f.state !== 'duel') f.begin(g)
        f.move(g, 0, 0)
        g.x = 0
        g.z = 6
        g.yaw = Math.PI
        f.resolve(g)
        Object.assign(f, {
          life: 18640,
          yaw: 0,
          cast: null,
          idle: 100,
          open: 0,
          poise: 10300,
          hitAt: -10,
          flightPlan: null,
        })
        qa.cam.reset()
        for (let i = 0; i < 48; i++) frame(dt, false)
        f.clock = 0
        if (id !== 'idle' && id !== 'hurt') f.conduct(g, id)
      }
      for (let i = 0; i < first; i++) frame(dt, false)
    }
    window.samplePortrait = (capture) => {
      if (shot === 'hurt' && elapsed === 17) g.damage(500)
      if (shot === 'hurt' && elapsed === 49) g.damage(10800)
      elapsed++
      frame(dt, capture)
      const photo = capture
        ? document.querySelector('#game').toDataURL('image/jpeg', 0.97).split(',')[1]
        : null
      return { weights: weights.slice(), photo }
    }
    return {
      names: head.morphTargetDictionary,
      images: ['Head', 'Body', 'Hair'].map((n) => {
        const m = boss.getObjectByName(n).material
        return [m.type, m.map.colorSpace, m.map.image.width, m.map.image.height]
      }),
    }
  })
  assert.equal(Object.keys(meta.names).length, 11)
  for (const map of meta.images) assert.deepEqual(map, ['MeshBasicMaterial', 'srgb', 4096, 4096])
  let total = 0
  for (const [id, first, n, yaw] of shots) {
    await p.evaluate(([id, first, yaw]) => prepare(id, first, yaw), [id, first, yaw])
    const peaks = Object.fromEntries(Object.keys(meta.names).map((k) => [k, 0]))
    for (let i = 0; i < n; i++) {
      const capture = video || i % 12 === 0
      const { weights, photo } = await p.evaluate((capture) => samplePortrait(capture), capture)
      for (const [k, j] of Object.entries(meta.names)) {
        const value = weights[j]
        assert.ok(Number.isFinite(value) && value <= 1 && value >= (k.startsWith('look') ? -1 : 0), k)
        peaks[k] = Math.max(peaks[k], Math.abs(value))
      }
      if (photo)
        writeFileSync(
          dir + (video ? String(total).padStart(4, '0') : id + '-' + i) + '.jpg',
          Buffer.from(photo, 'base64'),
        )
      total++
    }
    report[id] = peaks
    console.log(id, total, peaks.eyeBlinkLeft, peaks.mouthSmileLeft, peaks.jawOpen)
  }
  assert.ok(report.intro.eyeBlinkLeft > 0.98 && report.intro.mouthSmileLeft > 0.8)
  assert.ok(report.idle.lookRight > 0.4)
  assert.ok(report.hurt.browSoft > 0.9)
  assert.ok(report.ballet.eyeBlinkLeft > 0.99 && report.ballet.mouthSmileLeft > 0.84)
  assert.ok(report.midnight.browDown > 0.8 && report.midnight.jawOpen > 0.42)
  for (const k of ['needles', 'calve', 'maw', 'bloom']) assert.ok(report[k].jawOpen > 0.24)
  assert.deepEqual(errors, [])
  assert.equal(await p.evaluate(() => document.querySelector('#game').getContext('webgl2').getError()), 0)
  writeFileSync(dir + '../motion.json', JSON.stringify({ meta, report, total }, null, 2))
} finally {
  await b.close()
}
