import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const mode of ['expeditions', 'training', 'fallback']) {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 240))
    })
    if (mode === 'fallback')
      await page.addInitScript(() => {
        Element.prototype.requestPointerLock = () => Promise.reject(new Error('unavailable'))
      })
    await page.goto('http://127.0.0.1:5177/?mode=' + (mode === 'training' ? mode : 'expeditions'))
    await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
    const read = () =>
      page.evaluate(() => ({
        yaw: qa.cam.yaw,
        user: !!document.pointerLockElement,
        move: qa.input.read(),
        attack: qa.g.action?.id,
        paused: qa.state.paused,
      }))
    await page.mouse.move(500, 340)
    const start = await read()
    await page.mouse.move(612, 345, { steps: 8 })
    const idle = await read()
    assert.ok(Math.abs(idle.yaw - start.yaw) > 0.24 && idle.move[0] === 0 && idle.move[1] === 0)
    await page.keyboard.down('w')
    await page.waitForTimeout(115)
    const base = await read()
    await page.mouse.move(709, 330, { steps: 10 })
    const turn = await read()
    await page.mouse.down()
    const hit = await read()
    await page.mouse.move(800, 400, { steps: 4 })
    const attack = await read()
    await page.mouse.up()
    await page.keyboard.down('d')
    await page.keyboard.up('w')
    const strafe = await read()
    await page.keyboard.up('d')
    await page.waitForTimeout(100)
    const free = await read()
    await page.mouse.move(680, 390, { steps: 10 })
    const after = await read()
    assert.ok(Math.abs(after.yaw - free.yaw) > 0.26)
    await page.keyboard.down('Alt')
    await page.waitForTimeout(75)
    const released = await read()
    await page.mouse.move(529, 325, { steps: 6 })
    assert.equal((await read()).yaw, released.yaw)
    assert.equal(released.user, false)
    await page.keyboard.up('Alt')
    await page.waitForTimeout(70)
    await page.mouse.move(618, 352, { steps: 5 })
    assert.ok(Math.abs((await read()).yaw - released.yaw) > 0.15)
    await page.keyboard.down('a')
    await page.waitForTimeout(80)
    await page.keyboard.press(mode === 'training' ? 'p' : 'g')
    await page.waitForTimeout(100)
    const menu = await read()
    console.log(
      mode,
      JSON.stringify({
        start,
        idle,
        after,
        released,
        base,
        turn,
        hit,
        attack,
        strafe,
        free,
        menu,
        errors,
      }),
    )
    assert.ok(Math.abs(turn.yaw - base.yaw) > 0.25 && Math.abs(turn.move[0]) > 0.25)
    assert.ok(hit.attack && hit.move[2] && !strafe.move[2])
    assert.ok(Math.abs(attack.yaw - turn.yaw) > 0.05)
    assert.equal(strafe.user, base.user)
    assert.ok(free.user === base.user && free.move[0] === 0 && free.move[1] === 0)
    assert.ok(!menu.user && menu.paused)
    await page.mouse.move(603, 346, { steps: 5 })
    assert.equal((await read()).yaw, menu.yaw)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await b.close()
}
