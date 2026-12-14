import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.stack)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 1500))
    }
  })
  const dir = 'work/record/field/'
  fs.mkdirSync(dir, { recursive: true })
  await page.goto(
    process.argv.includes('offline')
      ? pathToFileURL('Aerfall.html').href
      : 'http://127.0.0.1:5177/?mode=expeditions',
  )
  const snap = async (n) => page.screenshot({ path: dir + n + '.jpg', quality: 91 })
  await page.waitForSelector('#load', { state: 'detached', timeout: 17000 })
  await page.waitForTimeout(320)
  await snap('home')
  if (process.argv.includes('offline')) {
    await page.keyboard.press('g')
    await snap('offline')
    await page.keyboard.press('Escape')
    await page.keyboard.press('w')
  } else {
    const run = async (f) => page.evaluate(f)
    console.log(await run(() => [qa.pipe.stats, qa.g.field.enemies.length, qa.g.field.solids.length]))
    await page.keyboard.press('g')
    await page.waitForTimeout(250)
    await snap('map')
    await page.keyboard.press('g')
    console.log(
      await run(async () => {
        qa.sfx.unlock()
        const a = [],
          start = performance.now()
        let t = start
        for (let i = 0; i < 100; i++) {
          await new Promise(requestAnimationFrame)
          const n = performance.now()
          a.push(n - t)
          t = n
        }
        return { fps: Math.round(100000 / (t - start)), p95: a.sort((a, b) => a - b)[94] }
      }),
    )
    if (!process.argv.includes('short')) {
      await run(() => {
        qa.freeze()
        window.move = (x, z, pan = 0) => {
          const { g, cam } = qa
          g.action = null
          g.field.travel(g, { x, z })
          cam.orbit(pan, 19)
          for (let i = 0; i < 4; i++) qa.frame(1 / 60)
          return qa.pipe.stats
        }
      })
      for (const [key, x, z, pan] of [
        ['vale', -106, 18, -104],
        ['pass', -75, -94, -57],
        ['rift', 104, 28, 0],
        ['choir', 48, -76, 0],
        ['windmill', -11, 101, -70],
        ['melee', -4, 99, 0],
        ['warden', -47, -79, 0],
        ['hydra', -73, 46, 0],
      ]) {
        console.log(key, await page.evaluate(([x, z, a]) => move(x, z, a), [x, z, pan]))
        await snap(key)
      }
      await run(() => {
        move(-9, 65)
        qa.g.field.engaged = 0
        qa.frame(0)
      })
      await snap('lift')
      await page.keyboard.press('x')
      await run(() => {
        for (let i = 0; i < 127; i++) qa.frame(1 / 60, false)
        qa.frame(0)
      })
      await snap('flight')
      await run(() => {
        for (let i = 0; i < 190; i++) qa.frame(1 / 60, false)
        qa.frame(0)
        move(48, -86)
        qa.g.field.awaken()
        for (let i = 0; i < 190; i++) qa.frame(1 / 60, false)
        qa.frame(0)
      })
      await snap('boss')
      await run(() => {
        qa.g.press('r')
        for (let i = 0; i < 152; i++) qa.frame(1 / 60, false)
        qa.frame(0)
      })
      await snap('ultimate')
    }
  }
  if (errors.length) throw Error('Browser errors ' + errors.length)
} finally {
  await browser.close()
}
