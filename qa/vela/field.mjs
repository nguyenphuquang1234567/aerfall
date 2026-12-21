import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'work/record/vela/field-check'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const report = { errors: [] }
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('requestfailed', (r) => report.errors.push(r.url().slice(0, 100)))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID'))
      report.errors.push(m.text().slice(0, 300))
  })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=vela&mode=expeditions')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const key = (k) => page.keyboard.press(k)
  const shot = (k) => page.screenshot({ path: out + '/' + k + '.jpg', quality: 93 })
  await key('m')
  report.setup = await page.evaluate(() => {
    qa.freeze()
    const { g, frame } = qa,
      f = g.field
    const native = f.enemies
      .filter((e) => Math.hypot(e.x - f.x, e.z - f.z) < 23)
      .map((e) => [e.type, e.x, e.z])
    f.enemies = []
    f.hazards = []
    f.events = []
    f.nextEvent = f.nextBoss = Infinity
    const pack = (window.pack = [
      f.spawn('hydra', 0, 105),
      f.spawn('iceclaw', 0.36, 109.15),
      f.spawn('puffcap', -0.18, 102.45),
      f.spawn('briarhog', 4, 106),
    ])
    for (const e of pack) {
      e.stagger = 40
      e.yaw = Math.PI
    }
    f.locked = pack[0]
    window.advance = (seconds) => {
      for (let i = 0; i < Math.round(seconds * 60); i++) frame(1 / 60, false)
      frame(0)
      return {
        pos: [f.x, f.z],
        target: f.target?.type,
        pin: g.pin && [g.pin.x, g.pin.z],
        hp: pack.map((e) => e.hp),
        total: g.total,
      }
    }
    return {
      native,
      solids: f.solids.length,
      poses: pack.map((e) => [e.type, e.x, e.z]),
      start: advance(0.4),
    }
  })
  const tick = (t) => page.evaluate((t) => advance(t), t)
  await key('q')
  report.pin = await tick(0.98)
  await shot('placed')
  await key('c')
  report.retarget = await tick(0.24)
  assert.equal(report.retarget.target, 'iceclaw')
  assert.deepEqual(report.pin.pin, report.retarget.pin)
  await shot('lock')
  for (let i = 0; i < 3; i++) await key('c')
  report.relock = await tick(0.18)
  assert.equal(report.relock.target, 'hydra')
  await key('f')
  report.entry = await tick(0.31)
  await shot('entry')
  report.return = await tick(0.65)
  await shot('exit')
  assert(report.entry.hp[1] < report.pin.hp[1] && report.return.hp[1] === report.entry.hp[1])
  assert(report.return.hp[0] < report.pin.hp[0] && report.return.hp[2] < report.pin.hp[2])
  assert.equal(report.return.hp[3], report.pin.hp[3])
  await key('e')
  await tick(0.22)
  report.interruption = await page.evaluate(() => {
    const { g, hero } = qa,
      f = g.field
    f.strike(g, { owner: pack[0], x: f.x, z: f.z, r: 3, inner: 0, damage: 20000 })
    advance(0.75)
    return { down: f.down, life: f.life, visible: hero.bow.body.visible, action: g.action, pin: g.pin }
  })
  await shot('down')
  assert(
    report.interruption.down &&
      !report.interruption.visible &&
      !report.interruption.action &&
      !report.interruption.pin,
  )
  await tick(2.3)
  report.recovered = await page.evaluate(() => ({
    life: qa.g.field.life,
    bow: qa.hero.bow.body.visible,
    line: qa.g.pin,
  }))
  await shot('recovered')
  assert(report.recovered.bow && !report.recovered.line && report.recovered.life === 18640)
  report.tree = await page.evaluate(() => {
    qa.state.reset()
    qa.frame(0)
    const { g } = qa,
      f = g.field
    f.enemies = []
    const tree = f.solids
      .filter(
        (o) =>
          o.kind === 'tree' &&
          o.h > 7 &&
          f.solids.every(
            (p) =>
              p === o ||
              p.kind === 'branch' ||
              Math.hypot(o.x - p.x, Math.max(o.z - p.z - 4, 0, p.z - o.z - 6)) > p.r + 1,
          ),
      )
      .sort((a, b) => Math.hypot(a.x, a.z - 115) - Math.hypot(b.x, b.z - 115))[0]
    window.oak = tree
    f.travel(g, { x: tree.x, z: tree.z + 4.35 })
    const e = f.spawn('iceclaw', tree.x, tree.z - 3.46)
    e.stagger = 40
    f.locked = e
    for (let i = 0; i < 32; i++) qa.frame(1 / 60, false)
    qa.frame(0)
    return [tree.x, tree.z, tree.r, e.x, e.z]
  })
  await key('q')
  report.blockedShot = await page.evaluate(() => {
    const { g } = qa
    for (let i = 0; i < 58; i++) qa.frame(1 / 60, false)
    qa.frame(0)
    return { line: g.pin, damage: g.total }
  })
  assert.equal(report.blockedShot.damage, 0)
  assert(!report.blockedShot.line)
  await key('f')
  report.blockedVault = await page.evaluate(() => {
    const { g } = qa,
      f = g.field
    let gap = Infinity
    for (let i = 0; i < 56; i++) {
      qa.frame(1 / 60, false)
      gap = Math.min(gap, Math.hypot(f.x - oak.x, f.z - oak.z) - oak.r - 0.36)
    }
    qa.frame(0)
    return { gap, z: f.z - oak.z, damage: g.total, pin: g.pin }
  })
  await shot('trunk')
  assert(
    report.blockedVault.gap >= -1e-5 &&
      report.blockedVault.gap < 0.1 &&
      report.blockedVault.z > 0 &&
      !report.blockedVault.damage &&
      !report.blockedVault.pin,
  )
  report.wound = await page.evaluate(() => {
    const { g, hero } = qa,
      f = g.field
    f.strike(g, { owner: f.enemies[0], x: f.x, z: f.z, r: 3, inner: 0, damage: 20 })
    qa.frame(1 / 60)
    return { start: hero.style.flash.value, clock: f.clock }
  })
  await key('r')
  Object.assign(
    report.wound,
    await page.evaluate(() => {
      for (let i = 0; i < 60; i++) qa.frame(1 / 60, false)
      qa.frame(0)
      return { end: qa.hero.style.flash.value, frozen: qa.g.field.clock, action: qa.g.action?.id }
    }),
  )
  assert.equal(report.wound.action, 'r')
  assert.equal(report.wound.clock, report.wound.frozen)
  assert(report.wound.start > 0.7 && report.wound.end < 0.001)
  assert.deepEqual(report.errors, [])
} finally {
  fs.writeFileSync(out + '/run.json', JSON.stringify(report, null, 2))
  console.log(report)
  await browser.close()
}
