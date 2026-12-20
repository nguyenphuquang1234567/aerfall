import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir = 'work/record/port/'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => {
  console.log(e.message.slice(-460))
  errors.push(e.message)
})
page.on('console', (e) => {
  if (e.type() === 'error') {
    console.log(e.text().slice(-320))
    errors.push(e.text().slice(-320))
  }
})
const key = (k) => page.keyboard.press(k),
  wait = (n) => page.waitForTimeout(n)
const snap = (n) => page.screenshot({ path: dir + n + '.jpg', quality: 92 })
const phase = async () =>
  await page.evaluate(() => {
    const c = port.city,
      w = c.watch,
      r = c.residents
    return {
      time: c.time,
      dead: r.dead,
      saved: r.restored,
      alarmed: r.alarms,
      speech: r.said.slice(-6),
      shots: w.shots,
      wave: w.wave,
      kills: w.kills,
      damage: w.hits,
      held: c.stasis.size,
      launched: c.castsOfRain,
      broken: c.broken,
      fallen: c.fallen,
      street: c.paved,
      points: port.journal.count,
      disabled: w.ended,
    }
  })
const until = (fn, n = 12000) => page.waitForFunction(fn, null, { timeout: n })
const aim = async (type) => {
  const [yaw, pitch] = await page.evaluate((type) => {
    let v = port.city.watch.guards[0].pos.clone()
    if (type === 'pier') v.set(6.32, 1.79, 14.3)
    if (type === 'street') v.set(-6.4, 2.8, 11.95)
    v.sub(port.city.feet)
    const d = Math.hypot(v.x, v.z)
    const angle = Math.atan2(v.x, -v.z) - Math.asin(0.79 / d)
    return [
      Math.atan2(Math.sin(angle - port.yaw), Math.cos(angle - port.yaw)),
      Math.atan2(1.47 - v.y, d) - port.pitch,
    ]
  }, type)
  const n = Math.ceil(Math.max(Math.abs(yaw), Math.abs(pitch) * 1.9))
  for (let i = 0; i < n; i++) {
    await page.mouse.move(612, 300)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(612 + yaw / n / 0.004, 300 + pitch / n / 0.0038, { steps: 3 })
    await page.mouse.up({ button: 'right' })
  }
  await wait(70)
}
try {
  await page.goto(process.env.PORTURL || 'http://127.0.0.1:5189/?mode=sandbox&qa')
  await until(() => window.port?.city.time > 0.44, 21000)
  await snap('festival')
  await key('v')
  await until(() => port.city.watch.warning)
  await aim('guard')
  await snap('hunter')
  await key('2')
  await until(() => port.city.watch.kills >= 1, 3500)
  await until(() => !port.magic.active)
  await aim('pier')
  await key('2')
  await until(() => port.magic.active?.i === 6)
  await until(() => !port.magic.active)
  await wait(310)
  await key('q')
  await wait(250)
  console.log('freeze', await phase())
  await snap('still')
  await aim('street')
  await key('q')
  await wait(570)
  await snap('storm')
  await until(() => port.city.watch.wave >= 2)

  const report = await phase()
  console.log('pursuit', report)
  assert.ok(report.launched === 1 && report.kills > 0 && report.alarmed > 0)
  await key('v')
  await key('Tab')
  await page.click('#journalHeading')
  await page.locator('#journalPort').scrollIntoViewIfNeeded()
  await snap('records')
  assert.equal(await page.locator('#journalPort li').count(), 12)
  await page.click('#resetPort')
  await until(() => window.port?.city.time > 0.55)
  await key('f')
  await page.keyboard.down('Space')
  await until(() => port.city.feet.y > 34)
  await page.keyboard.up('Space')
  await wait(880)
  await key('v')
  await until(() => port.city.watch.ended, 35000)
  const end = await phase()
  console.log('end', end)
  assert.equal(end.damage, 3)
  await key('v')
  await until(
    () =>
      port.city.watch.enabled &&
      port.city.watch.integrity === 3 &&
      port.city.watch.guards[0].body.isEnabled(),
  )
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + 'hunt.json', JSON.stringify({ report, end, errors }, null, 2))
} finally {
  console.log(await phase().catch(() => errors))
  await b.close()
}
