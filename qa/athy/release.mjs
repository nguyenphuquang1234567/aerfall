import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const dir = 'work/record/athy/'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const tag of ['offline', 'touch', 'portrait']) {
    const errors = [],
      touch = tag !== 'offline',
      portrait = tag === 'portrait'
    const p = await b.newPage({
      viewport: portrait
        ? { width: 390, height: 844 }
        : touch
          ? { width: 844, height: 390 }
          : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
    })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error' || e.text().includes('GL_INVALID')) errors.push(e.text().slice(0, 660))
    })
    p.on('requestfailed', (r) => errors.push(r.url().slice(0, 160)))
    const press = (selector) => (touch ? p.tap(selector) : p.click(selector))
    const shot = (name) => p.screenshot({ path: dir + tag + name + '.jpg', type: 'jpeg', quality: 93 })
    const local = !process.env.PREVIEW
    if (local) await p.context().setOffline(true)
    await p.goto(
      local ? pathToFileURL('Aerfall-Athanasia.html').href : process.env.PREVIEW + '?mode=athanasia',
    )
    await p.waitForSelector('#playbill h1')
    await p.waitForSelector('#load', { state: 'detached' })
    assert.equal(await p.evaluate(() => typeof window.qa), 'undefined')
    if (local) assert.equal(await p.evaluate(() => Object.keys(window.AERFALL_ASSETS).length), 0)
    assert.equal(await p.locator('#playbill h1').textContent(), 'Athanasia')
    assert.equal(await p.isVisible('#hard'), true)
    await press('#hard')
    await p.waitForSelector('#hard[aria-pressed="true"]')
    assert.match(await p.textContent('.signature'), /The Name He Forgot/)
    await shot('-hard')
    await press('#normal')
    await p.waitForSelector('#normal[aria-pressed="true"]')
    if (!portrait) await press('#hard')
    await shot('-menu')
    await press('[data-weapon=nightbloom]')
    await press('[data-weapon=viridia]')
    await press('#enter-rift')
    await p.waitForSelector('[data-play=intro]')
    await press('#skip-rift')
    await p.waitForSelector('[data-play=duel]')
    await press('#audio')
    assert.equal(await p.getAttribute('#audio', 'aria-label'), 'Unmute')
    await press('#audio')
    await p.waitForSelector('#instruction.active')
    await p.waitForTimeout(517)
    const img = await shot('-duel')
    const spread = (await sharp(img).stats()).channels.map((c) => Math.round(c.stdev))
    assert.ok(spread.every((x) => x > 10))
    await press('.skill.q')
    await p.waitForFunction(
      () => document.querySelector('.boss-life i').style.transform !== 'scaleX(1)',
      null,
      { timeout: 4500 },
    )
    await press('#pause')
    await press('#reset')
    await p.waitForSelector('[data-play=ready]')
    assert.equal(await p.getAttribute('#hard', 'aria-pressed'), String(!portrait))
    if (!touch) {
      await press('#athy-rift')
      await p.waitForFunction(() => document.querySelector('#playbill h1')?.textContent === 'Ilyra')
      await press('#athy-rift')
      await p.waitForFunction(() => document.querySelector('#playbill h1')?.textContent === 'Athanasia')
    }
    if (local && !touch) {
      for (const [key, move] of [
        ['Hard', 'Wind-Up Waltz'],
        ['Swan', 'The Name He Forgot'],
      ]) {
        await p.goto(pathToFileURL('Aerfall-Athanasia-' + key + '.html').href)
        await p.waitForSelector('#hard[aria-pressed=true]')
        await p.waitForSelector('#load', { state: 'detached' })
        for (let run = 0; run < (key === 'Swan' ? 2 : 1); run++) {
          await p.keyboard.press('Enter')
          if (key === 'Hard') {
            await p.waitForSelector('[data-play=intro]')
            await p.keyboard.press('Space')
          }
          await p.waitForSelector('[data-play=duel]')
          await p.waitForFunction(
            (name) => document.querySelector('#instruction b').textContent === name,
            move,
            { timeout: 6800 },
          )
          if (key === 'Swan') {
            assert.equal(
              await p.locator('.boss-life i').evaluate((el) => el.style.transform),
              'scaleX(0.51)',
            )
            await p.waitForTimeout(910)
            await shot('-practice' + run)
            await press('#pause')
            await press('#reset')
            await p.waitForSelector('[data-play=ready]')
          }
        }
      }
    }
    console.log(tag, spread, errors)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await b.close()
}
