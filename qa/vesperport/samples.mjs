import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const p = await b.newPage({ viewport: { width: 1152, height: 648 } })
let errors = 0
p.on('pageerror', (e) => {
  console.log('ERR', e)
  errors++
})
p.on('console', (m) => {
  if (m.type() === 'error' && errors++ < 3) console.log(m.text().slice(-1500))
})
const dir = 'work/record/port/'
fs.mkdirSync(dir, { recursive: true })
try {
  await p.goto(process.env.PORTURL || 'http://127.0.0.1:5189/?mode=sandbox&qa')
  await p.waitForFunction(() => !!window.port)
  await p.evaluate(() => {
    port.freeze(true)
    port.audio.unlock()
  })
  for (const [i, stamps] of [
    [0, [0.27, 0.47, 1.25]],
    [1, [0.91, 1.3]],
    [6, [0.47, 1.32]],
    [2, [1.06, 2.5]],
    [4, [1.48, 2.96, 3.76, 5.5]],
    [5, [2.09, 3.57, 4.55, 6.8]],
    [3, [0.53, 1.5]],
  ]) {
    await p.evaluate((i) => {
      port.flying = true
      const v = port.city.feet.clone()
      if (i === 0 || i === 4 || i === 5 || i === 3)
        port.city.warp(v.set(i === 5 ? 24 : 0, i >= 4 ? 10 : 2.3, i === 5 ? 30 : 21))
      if (i === 4 || i === 0 || i === 5 || i === 6 || i === 3)
        port.yaw = i === 5 ? -0.49 : i === 6 ? -0.72 : i === 3 ? -0.54 : 0.56
      port.pitch = i >= 4 && i !== 6 ? 0.31 : 0.118
      port.draw(0)
      port.cast(i === 6 ? 1 : i)
    }, i)
    let t = 0
    for (const stamp of stamps) {
      const data = await p.evaluate((s) => {
        const t = port.city.time
        while (port.city.time - t < s - 0.005)
          port.frame(Math.min(0.099, s - (port.city.time - t) + 0.003))
        return [
          port.magic.active?.id,
          port.magic.active?.t,
          port.pipe.stats.fx,
          port.city.broken,
          port.city.chain,
          port.city.fallen,
          port.city.rebuilt,
          port.city.found,
          port.city.held.length,
        ]
      }, stamp - t)
      console.log(i, stamp, data)
      t = stamp
      await p.screenshot({ path: dir + i + '-' + stamp + '.jpg', quality: 90 })
    }
  }
} finally {
  await b.close()
}
if (errors) throw Error('render errors ' + errors)
