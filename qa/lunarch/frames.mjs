import { chromium } from 'playwright'
import fs from 'node:fs'
const out = 'work/record/lunarch/' + (process.env.TAKE || 'frames')
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 648 } })
  p.on('pageerror', (e) => console.error(e.message, e.stack))
  p.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 900))
  })
  await p.goto((process.env.BASE || 'http://127.0.0.1:5286/') + '?style=lunarch')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 16000 })
  await p.evaluate(() => {
    qa.freeze()
    if (location.search.includes('nobloom')) qa.pipe.bloom.value = 0
  })
  let i = 0
  for (const [id, times] of Object.entries({
    idle: [0],
    attack: [0.13, 0.21, 0.46, 0.96, 1.22, 1.63, 1.99, 2.5],
    q: [0.16, 0.39, 0.73],
    e: [0.248, 0.661, 1.38, 1.536],
    f: [0.29, 0.6, 1.13],
    r: [
      0.08, 0.19, 0.31, 0.42, 0.85, 1.17, 1.65, 2.38, 2.93, 3.24, 3.41, 3.52, 3.63, 3.71, 3.79, 3.87, 4.1,
      4.45, 5.51,
    ],
  })) {
    if (process.argv.length > 2 && !process.argv.includes(id)) continue
    await p.evaluate((id) => {
      window.fired = false
      qa.input.release()
      qa.state.reset()
      qa.frame(1 / 60)
      if (id === 'attack') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }))
      else if (id !== 'idle') qa.g.press(id)
      if (id === 'r') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }))
    }, id)
    for (const time of times) {
      const data = await p.evaluate(
        ([id, time]) => {
          const { frame, g, hero, camera } = qa
          let limit = 999
          while ((id === 'attack' || id === 'r' ? g.time : (g.action?.t ?? g.time)) < time && --limit) {
            if (id === 'r' && g.time > 3.24 && !window.fired) {
              window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ' }))
              g.press('r')
              window.fired = true
            }
            frame(1 / 120, false)
          }
          frame(0, true)
          const v = hero.moon.halves[0].edge.clone()
          hero.nodes.Hips.getWorldPosition(v).project(camera)
          return [g.action?.id, g.loft, v.x, v.y, qa.pipe.stats.fx, g.total]
        },
        [id, time],
      )
      console.log(
        i,
        id,
        time,
        data.map((x) => (typeof x === 'number' ? Number(x.toFixed(2)) : x)),
      )
      await p.screenshot({ path: out + '/' + String(i++).padStart(3, '0') + '.jpg', quality: 90 })
    }
  }
} finally {
  await browser.close()
}
