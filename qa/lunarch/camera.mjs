import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const out = 'work/record/lunarch/'
fs.mkdirSync(out, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5286/') + '?style=lunarch')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const report = await page.evaluate(() => {
    const { frame, cam, state, hero, camera, input } = qa
    qa.freeze()
    const tests = {}
    const p = camera.position.clone()
    const key = (code, down = true) =>
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
    for (const reduced of [false, true])
      for (const id of ['e', 'f', 'r']) {
        input.release()
        state.reset()
        cam.reduce(reduced)
        state.lock = true
        for (let i = 0; i < 65; i++) frame(1 / 60, false)
        const data = {
          yaw: 0,
          pitch: 0,
          roll: 0,
          maxYawStep: 0,
          maxPitchStep: 0,
          maxFovStep: 0,
          outside: 0,
          frames: 0,
        }
        const g = qa.g
        const read = () => {
          const m = camera.matrixWorld.elements,
            d = 180 / Math.PI
          return [d * Math.atan2(m[8], m[10]), d * Math.asin(m[9]), d * Math.asin(m[1]), camera.fov]
        }
        let last = read()
        g.press(id)
        for (let i = 0; i < { e: 116, f: 259, r: 358 }[id]; i++) {
          if (i === 16 && id === 'e') key('KeyA')
          if (id === 'f') {
            if (i === 26) {
              key('KeyX')
              key('KeyD')
            }
            if (i === 58) key('KeyX', false)
            if (i === 68) g.press('attack')
            if (i === 92) g.press('dash')
            if (i === 115) {
              key('KeyD', false)
              key('KeyA')
            }
            if (i === 170) {
              key('KeyA', false)
              key('KeyW')
            }
            if (i === 194) {
              key('KeyW', false)
              g.press('f')
            }
          }
          if (id === 'r' && i === 4) key('KeyJ')
          if (id === 'r' && i === 61) g.press('dash')
          if (id === 'r' && i === 229) {
            key('KeyJ', false)
            g.press('r')
          }
          if (id === 'r' && i === 122) key('KeyD')
          if (id === 'r' && i === 144) key('KeyD', false)
          frame(1 / 60, false)
          const v = read(),
            yaw = Math.abs(((v[0] - last[0] + 540) % 360) - 180),
            pitch = Math.abs(v[1] - last[1])
          data.yaw += yaw
          data.pitch += pitch
          data.maxYawStep = Math.max(data.maxYawStep, yaw)
          data.maxPitchStep = Math.max(data.maxPitchStep, pitch)
          data.maxFovStep = Math.max(data.maxFovStep, Math.abs(last[3] - v[3]))
          data.roll = Math.max(data.roll, Math.abs(v[2]))
          data.frames++
          hero.nodes.Hips.getWorldPosition(p).project(camera)
          if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) data.outside++
          last = v
        }
        if (id === 'r' && !g.moon.release?.confirmed) throw Error('Missing finisher')
        tests[id + (reduced ? '-reduced' : '')] = Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, +v.toFixed(3)]),
        )
      }
    return tests
  })
  console.table(report)
  fs.writeFileSync(out + (process.env.TAKE || 'camera') + '.json', JSON.stringify(report, null, 2))
  if (!process.env.BASELINE)
    for (const [id, v] of Object.entries(report)) {
      assert.ok(v.roll < 0.01 && v.maxYawStep < 1 && v.maxPitchStep < 1, id)
      assert.ok(v.outside === 0, id)
    }
} finally {
  await browser.close()
}
