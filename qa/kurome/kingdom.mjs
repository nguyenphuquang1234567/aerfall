import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'work/record/kurome/kingdom/'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-870))
    }
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('Enter')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  await page.evaluate(async () => {
    qa.freeze()
    const { g, frame, sfx, scene, effects } = qa,
      f = g.field
    await sfx.ready
    f.begin(g)
    f.move(g, 0, 0)
    f.view = 0
    f.yaw = 0
    g.z = f.z = 5
    f.x = g.x = 0
    f.life = 100000
    f.conduct(g, 'kingdom')
    window.k = f.cast
    window.idleYaw = qa.cam.yaw
    window.contacts = 0
    window.court = scene.getObjectByName('Kingdom of the Dead')
    window.foam = effects.getObjectByName('Kingdom of the Dead')
    for (const id of [...k.music.map((r) => r[1]), ...k.orders.map((r) => r[4])])
      if (!sfx.buffers['kn_' + id]?.duration) throw Error(id)
  })
  const times = [
    0.91, 1.23, 1.56, 2.48, 3.52, 3.74, 3.8, 4.83, 4.97, 5.98, 6.41, 6.49, 7.71, 8.59, 9.4, 9.88, 9.98,
    11.38, 11.46, 12.85, 13.96, 14.38, 14.52, 14.72, 15.32, 16.5,
  ]
  for (const t of times) {
    const metrics = await page.evaluate((t) => {
      const { g, frame, pipe } = qa
      while (k.t < t && g.field.cast === k) frame(1 / 60, false)
      frame(0, true)
      if (g.field.cast !== k || !court.visible || !foam.visible) throw Error('lost cast')
      const u = foam.getObjectByName('Royal decree').material.uniforms
      const p = g.field.current
      if (
        p &&
        (u.locks.value[0].x !== p.u ||
          u.locks.value[0].y !== p.v ||
          u.locks.value[0].z !== p.r ||
          u.orders.value[0].x !== p.index)
      )
        throw Error('lock')
      // Compare the actual instance and joint palettes against the locked
      // formation on the first frame to resolve each hit.
      const last = k.marks[k.fired - 1]
      if (last && Math.abs(last.time - t) < 0.0001) {
        if (k.t - last.time > 1 / 60 + 0.0001) throw Error('late contact')
        const j = last.index
        if (j <= 2) {
          const wave = court.getObjectByName(
            ['The sword levy • assault', 'The blind volley', 'The iron bearers • assault'][j],
          )
          const m = wave.matrix.clone()
          if (!wave.visible || !wave.count) throw Error('missing attack ' + j)
          for (let n = 0; n < wave.count; n++) {
            wave.getMatrixAt(n, m)
            const [x, y, z] = m.elements.slice(12)
            const du = x - last.u,
              dv = z - last.v
            if (j === 0 && (Math.abs(du - (n - 2) * last.span) > 0.01 || Math.abs(dv) > 1.5))
              throw Error('lunge')
            if (
              j === 1 &&
              (Math.abs(dv - last.span * Math.round(dv / last.span)) > last.r || Math.abs(y) > 0.02)
            )
              throw Error('arrow')
            if (j === 2 && Math.abs(Math.abs(du) - last.span) > 0.01) throw Error('hammer')
          }
        } else {
          const titan = court.getObjectByName('The Forgotten Colossus')
          const bones = titan.material.uniforms.bones.value
          const hand = bones[j === 5 ? 14 : last.side < 0 ? 4 : 7].elements
          if (!titan.visible || Math.abs(hand[12] - last.u) > 0.04 || hand[13] > 1.65)
            throw Error('execution out of sync ' + hand.slice(12))
        }
        contacts++
      }
      court.traverseVisible((m) => {
        if (
          m.material?.uniforms?.bones &&
          !m.material.uniforms.bones.value.every((o) => o.elements.every(Number.isFinite))
        )
          throw Error(m.name)
        if (m.isInstancedMesh && m.count > m.instanceMatrix.count) throw Error('overflow')
      })
      return [k.t.toFixed(2), pipe.stats]
    }, t)
    console.log(...metrics)
    await page.screenshot({ path: out + t + '.jpg' })
    if (t === 13.96) {
      for (const angle of [1.57, 3.14, 0]) {
        await page.evaluate((angle) => {
          qa.cam.orbit((qa.cam.yaw - angle) * 200, 0)
          qa.frame(0, true)
        }, angle)
        await page.screenshot({ path: out + 'orbit-' + angle + '.jpg' })
      }
    }
  }
  await page.evaluate(() => {
    const { g, frame } = qa,
      f = g.field
    while (f.cast === k) frame(1 / 60, false)
    frame(0, true)
    if (court.visible || foam.visible || f.current || qa.sfx.story) throw Error('cleanup')
    if (contacts !== 6) throw Error('missing contacts ' + contacts)
    if (Math.abs(qa.cam.yaw - idleYaw) > 1e-5 || !qa.camera.position.toArray().every(Number.isFinite))
      throw Error('orbit not restored')
    // Exercise all shared props after the army is dismissed.
    for (const id of ['heir', 'tailor', 'trace', 'phantom', 'ball', 'retainers', 'sisters']) {
      f.begin(g)
      f.life = 1e7
      f.open = 0
      f.poise = 10300
      f.move(g, 0, 0)
      f.conduct(g, id)
      const cast = f.cast
      for (let i = 0; i < cast.length * 42 + 10 && f.cast === cast; i++) frame(1 / 30, i % 43 === 0)
      if (f.cast === cast || court.visible || foam.visible) throw Error(id)
    }
    for (const win of [false, true]) {
      f.begin(g)
      f.conduct(g, 'kingdom')
      for (let i = 0; i < 260; i++) frame(1 / 30, false)
      f.end(g, win)
      frame(0.016, true)
      if (court.visible || foam.visible || f.current || qa.sfx.story) throw Error('interrupted')
    }
  })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
