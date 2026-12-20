// Use only normal flight, mouse aim and cast keys. The QA hook reads locations.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
const dir = 'work/record/port/'
fs.mkdirSync(dir, { recursive: true })
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-200))
})
const wait = (n) => page.waitForTimeout(n)
const key = (k) => page.keyboard.press(k)
async function turn(yaw, pitch) {
  const [u, v] = await page.evaluate(() => [port.yaw, port.pitch])
  const dx = Math.atan2(Math.sin(yaw - u), Math.cos(yaw - u)),
    dy = pitch - v
  const n = Math.ceil(Math.max(Math.abs(dx) / 1.25, Math.abs(dy) / 0.68))
  for (let i = 0; i < n; i++) {
    await page.mouse.move(610, 304)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(610 + dx / n / 0.004, 304 + dy / n / 0.0038, { steps: 6 })
    await page.mouse.up({ button: 'right' })
  }
  await wait(180)
}
async function cast() {
  await key('2')
  await page.waitForFunction(() => !!port.magic.active, null, { timeout: 3000 })
  await page.waitForFunction(() => !port.magic.active)
  await wait(160)
}
try {
  await page.context().setOffline(true)
  await page.goto(pathToFileURL('Vesperport.html').href + '?qa')
  await page.waitForFunction(() => window.port?.city.time > 0.5)
  await key('f')
  await page.keyboard.down('Space')
  await page.waitForFunction(() => port.city.feet.y > 32)
  await page.keyboard.up('Space')
  await page.keyboard.down('w')
  await page.waitForFunction(() => port.city.feet.z < 2)
  await page.keyboard.up('w')
  await wait(1000)
  const progress = []
  for (let attempt = 0; attempt < 8; attempt++) {
    const next = await page.evaluate(() => {
      const c = port.city
      const p = port.art.towers
        .filter((b) => !b.claimed)
        .sort((a, b) => a.pos.distanceToSquared(c.feet) - b.pos.distanceToSquared(c.feet))[0]
      if (!p) return null
      return p.pos.clone().sub(c.feet).toArray()
    })
    if (!next) break
    const [x, y, z] = next
    const dist = Math.hypot(x, z)
    const yaw = Math.atan2(x, -z) - Math.asin(0.79 / dist)
    await turn(yaw, Math.atan2(1.47 - y, dist))
    await cast()
    const result = await page.evaluate(() => ({ held: port.city.held.length, bells: port.city.found }))
    progress.push(result)
    if (result.held) {
      await turn(yaw, 0.85)
      await cast()
    }
  }
  await turn(-0.54, 0.34)
  await wait(3500)
  const label = await page.locator('#bells').innerText()
  const report = { progress, label, errors }
  console.log(report)
  await page.screenshot({ path: dir + 'dawn.jpg', quality: 92 })
  assert.equal(label, 'Dawn restored')
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + 'dawn.json', JSON.stringify(report, null, 2))
} finally {
  await b.close()
}
