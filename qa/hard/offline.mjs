import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const touch of [false, true]) {
    const p = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1366, height: 768 },
      isMobile: touch,
      hasTouch: touch,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-360))
    })
    await p.context().setOffline(true)
    const tap = (sel) => (touch ? p.tap(sel) : p.click(sel))
    const ready = async () => {
      await p.waitForSelector('#load', { state: 'detached' })
      await p.waitForSelector('#enter-rift:visible')
    }
    const active = async (id) => {
      await p.waitForSelector('#' + id + '[aria-pressed=true]')
      await ready()
    }
    await p.goto(pathToFileURL('Aerfall.html').href + '?mode=rift')
    await ready()
    await active('normal')
    await tap('#hard')
    await active('hard')
    for (const [boss, opening, button, mode] of [
      ['Ilyra', 'Counterpoint', '#change-rift', 'clockrose'],
      ['Mirelle', 'Pendulum Waltz', '#other-rift', 'sayo'],
      ['Sayo', 'Scarlet Knot', '#folio-rift', 'nemi'],
      ['Nemi', 'Star Post'],
    ]) {
      assert.deepEqual(errors, [])
      assert.equal(await p.textContent('#playbill h1'), boss)
      await active('hard')
      await tap('#enter-rift')
      await p.waitForSelector('[data-play=intro]')
      await tap('#skip-rift')
      await p.waitForSelector('[data-play=duel]')
      await p.waitForSelector('#instruction.active b')
      assert.equal(await p.textContent('#instruction b'), opening)
      assert.match(await p.textContent('#movement small'), /^HARD/)
      const kits = new Set()
      for (let i = 0; i < 6; i++) {
        await tap('#swap')
        await p.waitForTimeout(150)
        kits.add(await p.textContent('#swap b'))
      }
      assert.equal(kits.size, 6)
      await tap('#pause')
      await p.waitForSelector('.menu:visible')
      await tap('#reset')
      await active('hard')
      assert.deepEqual(errors, [])
      console.log(boss, opening, touch ? 'touch' : 'mouse', kits.size, 'styles, reset OK')
      if (button) {
        await tap(button)
        await p.waitForURL((url) => url.searchParams.get('mode') === mode)
        await ready()
      }
    }
    await tap('#normal')
    await active('normal')
    assert.equal(new URL(p.url()).searchParams.has('difficulty'), false)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}
