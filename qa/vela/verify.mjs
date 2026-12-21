import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = 'work/record/vela/verify'
fs.mkdirSync(dir, { recursive: true })
const report = { errors: [], images: {} }
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID/.test(m.text())) report.errors.push(m.text().slice(0, 300))
  })
  page.on('requestfailed', (r) => report.errors.push(r.url().slice(0, 90)))
  const base = process.env.BASE || 'http://127.0.0.1:5192/'
  await page.goto(base + '?style=vela')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const key = (k) => page.keyboard.press(k)
  const shot = async (label) => {
    const raw = await page.screenshot({ path: dir + '/' + label + '.jpg', quality: 92 })
    const { channels } = await sharp(raw).stats()
    const deviation = channels.map((c) => Math.round(c.stdev))
    report.images[label] = deviation
    assert(
      deviation.some((n) => n > 18),
      label + ' variation',
    )
  }
  await key('q')
  await page.waitForFunction(() => qa.g.pin && qa.sfx.ctx.state === 'running')
  await key('p')
  await page.waitForFunction(() => qa.sfx.ctx.state === 'suspended')
  const t = await page.evaluate(() => qa.g.time)
  await page.waitForTimeout(250)
  await shot('pause')
  assert.equal(await page.evaluate(() => qa.g.time), t)
  await page.click('#reset')
  await page.waitForFunction(
    () =>
      !qa.state.paused &&
      !qa.g.pin &&
      !qa.g.action &&
      qa.sfx.ctx.state === 'running' &&
      !qa.sfx.active.size,
  )
  await key('m')
  assert(await page.evaluate(() => qa.sfx.muted))
  await key('m')
  assert(!(await page.evaluate(() => qa.sfx.muted)))
  await page.evaluate(() => {
    qa.pipe.bloom.value = 0
  })
  await key('r')
  for (const [name, at] of [
    ['draw', 0.84],
    ['breach', 1.91],
    ['arch', 2.67],
    ['dive', 3.42],
    ['water', 3.9],
    ['recovery', 4.65],
  ]) {
    await page.waitForFunction((t) => qa.g.action?.t > t, at, { timeout: 3500 })
    await shot(name)
  }
  await page.waitForFunction(() => !qa.g.action)
  assert(await page.evaluate(() => qa.g.pin && !qa.g.pin.caught && qa.g.hits === 2))
  await page.evaluate(() => qa.freeze())
  // Check the mesh in world space on consecutive display frames, including
  // hitstop. Seeking by action time alone would skip any repeated poses.
  report.dive = await page.evaluate(() => {
    const cetus = qa.effects.getObjectByName('Cetus')
    const point = cetus.position.clone()
    return [30, 60, 120].map((hz) => {
      qa.state.reset()
      qa.g.press('r')
      let last,
        minSpeed = Infinity,
        frames = 0
      for (let i = 0; i < hz * 5; i++) {
        qa.frame(1 / hz, false)
        const t = qa.g.action.t
        if (t < 3.5) continue
        if (t > 4.31) break
        // Follow the nose through contact and the body through the water.
        const y = cetus.localToWorld(point.set(0, 0, 0.477)).y
        if (last !== undefined) minSpeed = Math.min(minSpeed, (last - y) * hz)
        last = y
        frames++
      }
      return { hz, frames, minSpeed, hits: qa.g.hits }
    })
  })
  console.log('Cetus descent', report.dive)
  for (const { hz, frames, minSpeed, hits } of report.dive)
    assert(frames >= hz * 0.75 && minSpeed > 5 && hits === 2, 'continuous dive at ' + hz)
  // Replay both the loaded bow and the rolling surf after a different cast.
  for (const [label, name, time, minimum] of [
    ['replay', 'Goldwork', 2.84, 100],
    ['daybreak', 'Daybreak', 4.18, 50000],
  ]) {
    report[label] = await page.evaluate(
      ([name, time]) => {
        const snapshot = () => {
          qa.sample('r', time)
          const mesh = qa.effects.getObjectByName('Vela • ' + name)
          if (!mesh.visible) throw Error('Missing ' + name + ' at ' + time)
          const positions = mesh.geometry.attributes.position.array
          return [
            ...qa.camera.matrixWorld.elements,
            ...qa.hero.bow.nock.toArray(),
            ...positions.subarray(0, mesh.geometry.drawRange.count * 3),
          ]
        }
        const first = snapshot()
        qa.sample('f', 0.459)
        const second = snapshot()
        if (first.length !== second.length) throw Error('Geometry changed for ' + name)
        return {
          count: first.length,
          delta: first.reduce((n, v, i) => Math.max(n, Math.abs(v - second[i])), 0),
        }
      },
      [name, time],
    )
    console.log(name, 'reset delta', report[label])
    assert(report[label].count > minimum && report[label].delta < 1e-4)
  }
  report.framing = {}
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction((r) => Math.abs(qa.camera.aspect - r) < 0.001, width / height)
    const result = await page.evaluate(() => {
      const { state, frame, camera, hero } = qa
      const actor = hero.bow.grip.clone()
      const samples = []
      for (const id of ['q', 'r']) {
        for (const d of [1.39, 4.4, 10.6]) {
          state.reset()
          const g = qa.g
          g.x = 0
          g.z = d
          g.yaw = Math.PI
          for (let i = 0; i < 26; i++) frame(1 / 60, false)
          g.press(id)
          const times =
            id === 'q' ? [0.197, 0.299, 0.374, 0.532] : [0.65, 1.04, 1.36, 2.6, 3.075, 3.55, 3.97, 4.51]
          for (const at of times) {
            for (let i = 0; i < 310 && g.action.t < at; i++) frame(1 / 60, false)
            hero.nodes[id === 'r' && at < 1.2 ? 'neck' : 'Spine02']
              .getWorldPosition(actor)
              .project(camera)
            samples.push([id, d, at, +actor.x.toFixed(3), +actor.y.toFixed(3), +actor.z.toFixed(3)])
          }
        }
      }
      return samples
    })
    report.framing[width] = result
    console.log(
      width,
      'outside',
      result.filter((a) => a.slice(3).some((n) => !Number.isFinite(n) || Math.abs(n) > 1)),
    )
  }
  assert.deepEqual(report.errors, [])
  assert(
    Object.values(report.framing)
      .flat()
      .every((a) => a.slice(3).every((n) => Number.isFinite(n) && Math.abs(n) <= 1)),
  )
} finally {
  fs.writeFileSync(dir + '/metrics.json', JSON.stringify(report, null, 2))
  await browser.close()
}
