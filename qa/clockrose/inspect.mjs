import fs from 'node:fs'
import { chromium } from 'playwright'
fs.mkdirSync('work/record/clockrose', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  p.on('pageerror', (e) => console.error(e.stack))
  p.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.log(msg.text().slice(0, 2500))
  })
  await p.goto('http://127.0.0.1:5177/?mode=clockrose')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 17000 })
  await p.evaluate(() => qa.freeze())
  for (const param of process.argv.slice(2)) {
    const [key, t, mode, degrees, radius] = param.split('_')
    if (mode === 'mobile') await p.setViewportSize({ width: 844, height: 390 })
    if (mode === 'portrait') await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForTimeout(150)
    console.log(
      param,
      await p.evaluate(
        ([key, t, mode, degrees, radius]) => {
          const { state, frame, pipe, camera } = qa
          state.reset()
          const g = qa.g,
            f = g.field
          if (key !== 'ready') f.enter(g)
          if (!['ready', 'intro'].includes(key)) {
            f.begin(g)
            f.idle = 100
            if (key === 'briar') g.z = 3
            if (['dial', 'cocoon'].includes(key)) {
              g.z = radius || 7
              f.oz = 0
            }
            if (Number.isFinite(degrees)) {
              const angle = (degrees * Math.PI) / 180
              qa.cam.orbit((qa.cam.yaw - angle) / 0.005, 0)
              g.z = (radius || 7) * Math.cos(angle)
              g.x = (radius || 7) * Math.sin(angle)
              f.ox = f.oz = 0
            }
            f.resolve(g)
            if (key === 'lost' || key === 'won') {
              if (key === 'lost') f.life = 0
              f.end(g, key === 'won')
            } else if (key !== 'idle') f.conduct(g, key)
          }
          pipe.bloom.value = mode === 'dim' ? 0 : 1
          for (let j = 0; j < Math.round(t * 60); j++) frame(1 / 60, false)
          frame(0)
          return [pipe.stats, camera.position.toArray(), f.state, f.life]
        },
        [key, +t, mode, +degrees, +radius],
      ),
    )
    await p.waitForTimeout(370)
    await p.screenshot({ path: 'work/record/clockrose/' + param + '.png' })
  }
} finally {
  await browser.close()
}
