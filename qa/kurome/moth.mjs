// Exercise the actual skeleton, print and Web Audio when the camera crosses
// behind Kurome. Run with Vite serving the game on port 5189.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const hz = Number(process.env.HZ || 60)
const dir = 'work/record/kurome/moth'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error' || e.text().includes('GL_INVALID')) errors.push(e.text().slice(0, 450))
  })
  await page.goto(
    'http://127.0.0.1:5189/?mode=kurome&difficulty=hard&style=nightbloom&opening=deaths-head-silk',
  )
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(async (hz) => {
    qa.freeze()
    const { g, frame, cam, sfx, effects, scene } = qa,
      f = g.field
    await sfx.ready
    f.enter(g)
    f.begin(g)
    const group = effects.getObjectByName('Kurome · signatures')
    const mark = group.getObjectByName('Silk · impression 1')
    const blade = scene.getObjectByName('Yatsufusa')
    const check = (value, msg) => {
      if (!value) throw Error(msg)
    }
    window.setup = (z, angle) => {
      cam.reset()
      f.cast = null
      f.idle = 1
      f.life = 18640
      f.open = 0
      g.stop = 0
      f.move(g, 0, 0)
      g.x = f.x = 0
      g.z = f.z = z
      f.yaw = z < 0 ? Math.PI : 0
      frame(1 / hz)
      check(!group.visible && !sfx.quiet, 'leaked cast')
      f.conduct(g, 'moth')
      window.angle = angle
    }
    window.seek = (t) => {
      const a = f.cast
      for (let j = 0; j < 900 && a === f.cast && a.t < t - 1e-6; j++)
        frame(Math.min(1 / hz, t - a.t), false)
      if (t > 1) cam.orbit((cam.yaw - window.angle) * 200, 0)
      frame(0)
      check(a && Math.abs(a.t - t) < 0.001, 'seek ' + t)
      const p = f.current
      if (p) {
        const u = mark.material.uniforms
        check(mark.visible && u.kind.value === p.index && u.radius.value === p.r, 'print ' + t)
        check(
          u.axis.value.x === p.c &&
            u.axis.value.y === -p.s &&
            u.centre.value.x === p.x &&
            u.centre.value.y === p.z,
          'lock ' + t,
        )
      }
      if (t > 1 && t < 5.38) {
        const geo = group.getObjectByName('Kurome · metallic threads').geometry
        const { position, stroke } = geo.attributes
        let knots = 0
        for (let j = 0; j < geo.drawRange.count / 3; j += 2)
          if (stroke.getX(j) === 0 && stroke.getZ(j) === 2) {
            if (knots === 0) {
              const tip = blade.localToWorld(blade.position.clone().set(0.07, 1.027, 0))
              const start = tip
                .clone()
                .fromBufferAttribute(position, j)
                .lerp(tip.clone().fromBufferAttribute(position, j + 1), 0.5)
              check(start.sub(tip).sub({ x: f.ox, y: 0, z: f.oz }).length() < 0.001, 'blade socket')
            }
            if (++knots === 2) break
          }
        check(knots === 2, 'cords')
      }
      check(!!sfx.quiet === (t >= 5.393 && t < 5.49), 'vacuum ' + t)
      if (t === 5.49) {
        const end = a.marks[4]
        const tip = blade.localToWorld(blade.position.clone().set(0.07, 1.027, 0))
        const dx = tip.x + f.ox - end.x,
          dz = tip.z + f.oz - end.z
        return [
          dx * end.c - dz * end.s,
          tip.y,
          dz * end.c + dx * end.s,
          Math.hypot(dx, dz),
          Math.hypot(end.x - f.ox, end.z - f.oz),
        ].map((n) => +n.toFixed(4))
      }
    }
  }, hz)
  const images = []
  for (const [z, angle] of [
    [3.25, 0],
    [3.25, Math.PI / 2],
    [3.25, Math.PI],
    [-13.49, 0],
  ]) {
    await page.evaluate((args) => setup(...args), [z, angle])
    for (const t of [1.45, 2.4, 3.23, 4.18, 5.25, 5.43, 5.49]) {
      const tip = await page.evaluate((t) => seek(t), t)
      if (tip) {
        console.log({ hz, z, angle, tip })
        assert.ok(tip[3] < 0.055 && tip[1] > 0.015 && tip[1] < 0.11, 'blade misses the locked mark')
      }
      if ([1.45, 3.23, 5.25, 5.49].includes(t)) {
        const tile = await sharp(await page.screenshot({ type: 'jpeg', quality: 93 }))
          .resize(384, 216)
          .jpeg({ quality: 93 })
          .toBuffer()
        images.push({
          input: tile,
          left: 384 * (images.length % 4),
          top: 216 * Math.floor(images.length / 4),
        })
      }
    }
  }
  await page.evaluate(() => {
    setup(3.25, 0)
    seek(5.43)
    setup(3.25, 0)
  })
  assert.deepEqual(errors, [])
  await sharp({ create: { width: 1536, height: 864, channels: 3, background: '#000' } })
    .composite(images)
    .jpeg({ quality: 93 })
    .toFile(dir + '/angles.jpg')
} finally {
  await browser.close()
}
