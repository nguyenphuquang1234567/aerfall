import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const bow = process.argv.includes('--vela')
const hammer = process.argv.includes('--fulmen')
const name = hammer ? 'Fulmen' : bow ? 'Vela' : 'Kasane'
const style = name.toLowerCase()
const dev = process.env.DEV,
  touch = !!process.env.TOUCH
const base = dev || process.env.BUILD
const dir =
  'work/record/' + style + '/' + (dev ? 'dev' : base ? 'dist' : 'offline') + (touch ? '-touch' : '')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
try {
  const modes = process.argv.slice(2).filter((m) => m !== '--vela' && m !== '--fulmen')
  for (const mode of modes.length
    ? modes
    : ['training', 'expeditions', 'rift', 'clockrose', 'sayo', 'nemi', 'veyra', 'kurome']) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1152, height: 648 },
      isMobile: touch,
      hasTouch: touch,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 550))
    })
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
    if (!base) await page.context().setOffline(true)
    const url = (base || pathToFileURL('Aerfall.html').href) + '?style=' + style + '&mode=' + mode
    await page.goto(!base && mode === 'training' ? pathToFileURL('Aerfall-' + name + '.html').href : url)
    await page.waitForSelector('#load', { state: 'detached', timeout: 18000 })
    await page.waitForSelector('#hud.' + style, { state: 'attached', timeout: 18000 })
    assert.equal(await page.evaluate(() => typeof window.qa), dev ? 'object' : 'undefined')
    assert.equal(await page.locator('#swap b').textContent(), name)
    const press = (k) =>
      touch ? page.tap('.skill.' + k) : page.keyboard.press(k === 'dash' ? 'Space' : k)
    const shot = (label) =>
      page.screenshot({ path: dir + '/' + mode + '-' + label + '.jpg', quality: 92 })
    const boss = !['training', 'expeditions'].includes(mode)
    if (boss) {
      const b = page.locator('[data-weapon=' + style + ']')
      await page.click('[data-weapon=viridia]')
      await b.click()
      assert.equal(await b.getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('[data-weapon]').count(), 10)
      const clipped = await page.locator('#playbill button').evaluateAll((buttons) =>
        buttons
          .filter((b) => {
            const { left, top, width, height, right, bottom } = b.getBoundingClientRect()
            return (
              left < 0 ||
              top < 0 ||
              right > innerWidth ||
              bottom > innerHeight ||
              !b.contains(document.elementFromPoint(left + width / 2, top + height / 2))
            )
          })
          .map((b) => b.textContent.trim()),
      )
      assert.deepEqual(clipped, [], mode + ' lobby controls')
      if (mode === 'rift') await shot('lobby')
      await page.click('#enter-rift')
      await page.click('#skip-rift')
      await page.waitForSelector('[data-play=duel]')
    }
    if (mode === 'expeditions' && dev) {
      await page.evaluate(() => {
        const { g } = qa,
          f = g.field
        const enemy = f.spawn('iceclaw', f.x, f.z - 6)
        const other = f.spawn('briarhog', f.x + 3, f.z - 5)
        f.locked = enemy
        window.challengers = [enemy, other]
      })
    }
    const hp = () =>
      page.evaluate(() => parseFloat(document.querySelector('.boss-life i').style.transform.slice(7)))
    const before = boss ? await hp() : 0
    await press('q')
    await page.waitForTimeout(360)
    if (mode === 'expeditions' && dev) await page.keyboard.press('c')
    await shot('q')
    if (boss) {
      await page.waitForFunction(
        (before) => parseFloat(document.querySelector('.boss-life i').style.transform.slice(7)) < before,
        before,
        { timeout: 2300 },
      )
      console.log(mode, 'Q', before, await hp())
    }
    if (dev) {
      await press('e')
      await page.waitForTimeout(282)
      await press('f')
      await page.waitForTimeout(306)
      await press('dash')
      await page.waitForTimeout(197)
      await shot('dodge')
      await page.waitForTimeout(405)
      await page.keyboard.down('a')
      await page.keyboard.down('j')
      await page.waitForTimeout(855)
      await page.keyboard.up('a')
      await page.keyboard.down('d')
      await page.waitForTimeout(900)
      await page.keyboard.up('j')
      await page.keyboard.up('d')
      await shot('chain')
      await page.waitForFunction(() => !qa.g.action)
      await press('r')
      await page.waitForTimeout(2250)
      await shot('r')
      await page.waitForTimeout(2580)
      const result = await page.evaluate(() => ({
        damage: qa.g.total,
        hp: qa.g.field?.life,
        cooldown: qa.g.cd.r,
        stats: qa.pipe.stats,
        field: window.challengers?.map((e) => e.hp),
      }))
      console.log(mode, result)
      assert.ok(result.damage > 0)
    } else if (mode === 'training') {
      // Wait on the actual damage from each last cut. Screenshots and touch
      // input can take different amounts of time on a cold shader cache.
      const through = (hp) =>
        page.waitForFunction(
          (hp) => +document.querySelector('.hp').getAttribute('aria-valuenow') === hp,
          hp,
          { timeout: 3700 },
        )
      if (hammer) {
        await through(39082)
        await press('q')
        await page.waitForSelector('.return-cut.open:not([hidden])')
        await press(touch ? 'attack' : 'j')
        await page.waitForTimeout(910)
        await press('e')
        await page.waitForTimeout(570)
        await press('f')
        await page.waitForTimeout(1460)
        await press('r')
        await page.waitForSelector('.catch-tide:not([hidden])')
        if (touch) await page.touchscreen.tap(422, 195)
        else await press('j')
        await page.waitForSelector('.catch-tide.caught')
        await shot('r')
        await page.waitForSelector('#hud.cinematic', { state: 'detached' })
        const hp = Number(await page.getAttribute('.hp', 'aria-valuenow'))
        assert.ok(hp < 23000 && hp > 0, 'Fulmen damage ' + (40000 - hp))
        console.log(mode, 'Q Q catch E F R ring', 40000 - hp)
      } else if (bow) {
        await through(38530)
        const prompt = (word) =>
          page.waitForFunction(
            (word) => document.querySelector('.return-cut').textContent.includes(word),
            word,
            { timeout: 2700 },
          )
        await press('e')
        await prompt('Hook')
        await press('f')
        await prompt('Return')
        await press('f')
        await through(31738)
        await page.waitForTimeout(452)
        await press('r')
        await page.waitForSelector('#hud.cinematic')
        await page.waitForTimeout(2370)
        await shot('r')
        await page.waitForSelector('.catch-tide:not([hidden])')
        if (touch) await page.touchscreen.tap(422, 195)
        else await page.keyboard.press('j')
        await page.waitForSelector('.catch-tide.caught')
        await through(20760)
        await prompt('Hook')
        await page.waitForSelector('#hud.cinematic', { state: 'detached' })
        await page.waitForTimeout(660)
        await press('f')
        await prompt('Return')
        await press('f')
        await through(13848)
        console.log(mode, 'Q E F F R catch F F', 40000 - 13848)
      } else {
        // The training dummy is immortal. Read the actual combo counter.
        const combo = (hits, damage) =>
          page.waitForFunction(
            ([hits, text]) =>
              Number(document.querySelector('.combo b').textContent) === hits &&
              document.querySelector('.combo small').textContent === text,
            [hits, damage.toLocaleString('en-US') + ' DMG'],
            { timeout: 3700 },
          )
        await combo(3, 1753)
        await page.waitForSelector('.return-cut:not([hidden])')
        await press('e')
        await combo(7, 4302)
        await page.waitForSelector('.return-cut.open')
        await press('f')
        await combo(10, 8350)
        await page.waitForFunction(
          () => document.querySelector('.return-cut').textContent.includes('Fold'),
          null,
          { timeout: 1200 },
        )
        await page.waitForTimeout(210)
        await press('r')
        await page.waitForSelector('#hud.cinematic')
        await page.waitForTimeout(2690)
        await shot('r')
        await page.waitForSelector('#hud.cinematic', { state: 'detached' })
        await page.waitForTimeout(760)
        await combo(17, 21570)
        console.log(mode, 'Kasane Q E F R', 17, 'hits', 21570, 'damage')
      }
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  console.log(dir, { errors })
  await browser.close()
}
