// The game runs at normal speed throughout. Read an approaching pedestrian
// from the spawn street, aim by dragging and use the default spell bindings.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const dir = 'work/record/port/citizens/'
fs.mkdirSync(dir, { recursive: true })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const snap = (name) => page.screenshot({ path: dir + name + '.jpg', quality: 93 })
try {
  if (!process.env.PORTURL) await page.context().setOffline(true)
  await page.goto(process.env.PORTURL || pathToFileURL('Vesperport.html').href + '?qa')
  await page.waitForFunction(() => window.port?.city.time > 0.42)
  await page.mouse.move(570, 300)
  await page.mouse.down({ button: 'right' })
  const [dx, dy] = await page.evaluate(() => {
    const g = port,
      c = g.city
    const p = c.locals
      .filter((p) => p.pos.x > 1.6 && p.pos.z < c.feet.z - 1)
      .sort((a, b) => a.pos.distanceToSquared(c.feet) - b.pos.distanceToSquared(c.feet))[0]
    const v = p.pos.clone().sub(c.feet)
    const r = Math.hypot(v.x, v.z)
    return [
      (Math.atan2(v.x, -v.z) - Math.asin(0.79 / r) - g.yaw) / 0.004,
      (Math.atan2(1.47 - v.y - p.chest - p.floorY, Math.sqrt(r * r - 0.79 ** 2)) - g.pitch) / 0.0038,
    ]
  })
  await page.mouse.move(570 + dx, 300 + dy, { steps: 4 })
  await page.mouse.up({ button: 'right' })
  await page.waitForFunction(() => !!port.focus, null, { timeout: 1200 })
  const id = await page.evaluate(() => port.focus.id)
  await snap('reticle')
  await page.mouse.click(640, 360)
  await page.waitForFunction((id) => port.city.locals[id].dead, id, { timeout: 2500 })
  await page.waitForTimeout(120)
  await snap('blood')
  await page.waitForTimeout(480)
  await snap('hit')
  await page.waitForFunction(() => !port.magic.active)
  const hit = await page.evaluate((id) => {
    const p = port.city.locals[id]
    return {
      id,
      model: p.model,
      dead: p.dead,
      cause: p.cause,
      joints: p.fallen.list.length,
      travel: p.start.distanceTo(p.pos),
      voice: port.city.residents.said,
      blood: port.blood.stats,
    }
  }, id)
  assert.ok(hit.dead && hit.cause === 'silk' && hit.joints === 8 && hit.travel > 0.25)
  assert.ok(hit.blood.bursts > 0 && hit.blood.landed > 0)
  await page.keyboard.press('3')
  await page.waitForFunction((id) => !port.city.locals[id].dead, id, { timeout: 3200 })
  await page.waitForTimeout(740)
  await snap('restore')
  await page.waitForFunction(() => !port.magic.active)
  const after = await page.evaluate((id) => {
    const p = port.city.locals[id]
    return {
      living: !p.dead,
      sensor: p.col.isSensor(),
      joints: !!p.fallen,
      speed: p.speed,
      restored: port.city.residents.restored,
      cleared: port.blood.stats.cleared,
    }
  }, id)
  console.log({ hit, after, errors })
  assert.ok(after.living && after.sensor && !after.joints && after.restored >= 1 && after.cleared > 0)
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + 'aim.json', JSON.stringify({ hit, after, errors }, null, 2) + '\n')
} finally {
  await browser.close()
}
