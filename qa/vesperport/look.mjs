import { chromium } from 'playwright'
import fs from 'node:fs'
const sm = process.argv.includes('touch'),
  base = 'work/record/port/'
fs.mkdirSync(base, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-webgl'],
})
const p = await browser.newPage({
  viewport: sm ? { width: 844, height: 390 } : { width: 1280, height: 720 },
  isMobile: sm,
  hasTouch: sm,
})
p.on('pageerror', (e) => console.error(e))
p.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(-1600))
})
try {
  await p.goto(process.env.PORTURL || 'http://127.0.0.1:5189/?mode=sandbox&qa')
  await p.waitForFunction(() => window.port && !document.querySelector('#load'), null, { timeout: 15000 })
  const snap = async (name) => {
    await p.screenshot({ path: base + name + '.jpg', quality: 92 })
  }
  const e = await p.evaluate(async () => {
    const start = performance.now(),
      t = port.city.time
    for (let i = 0; i < 35; i++) await new Promise(requestAnimationFrame)
    const gl = port.pipe.renderer.getContext()
    return {
      fps: 35000 / (performance.now() - start),
      t: port.city.time - t,
      target: port.target.toArray(),
      pos: port.city.feet.toArray(),
      stats: port.pipe.stats,
      gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      audio: port.audio.errors,
    }
  })
  console.log(e)
  await snap(sm ? 'touch' : 'street')
  await p.evaluate(() => {
    port.freeze(true)
    port.city.warp(port.city.feet.clone().set(3, 23, 33))
    port.flying = true
    port.yaw = 0.38
    port.pitch = 0.56
    port.draw(0)
  })
  await snap(sm ? 'smallflight' : 'flight')
  await p.evaluate(() => {
    port.yaw = Math.PI
    port.pitch = 0.025
    port.zoom = 3.6
    port.city.warp(port.city.feet.clone().set(0, 0, 16))
    port.draw(0)
  })
  await snap(sm ? 'smallface' : 'face')
} finally {
  await browser.close()
}
