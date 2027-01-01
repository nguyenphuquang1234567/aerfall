// Play the distributable shortcuts without a Vite server or a window.qa hook.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync } from 'node:fs'
import { zephyr, sounds } from '../../src/zephyr/moves.js'
// Walk the package index from the last chunk backwards. New styles are
// appended so an audio edit doesn't force all earlier packs to change.
const required = new Set([
  'assets/zephyr.glb',
  'assets/zephyr.wake.glb',
  'assets/zephyr.bin',
  ...sounds.map((k) => 'sfx/' + k + '.wav'),
])
const html = readFileSync('Aerfall.html', 'utf8')
for (const [, name] of Array.from(html.matchAll(/src="\.\/(Aerfall\.assets-\d+\.js)"/g)).reverse()) {
  const chunk = readFileSync(name, 'utf8')
  const files = JSON.parse(chunk.slice(chunk.indexOf(',{') + 1, chunk.lastIndexOf('}') + 1))
  for (const path of required) {
    const item = files['./' + path]
    if (!item) continue
    assert.ok(Buffer.from(item.base64, 'base64').equals(readFileSync('public/' + path)), path)
    required.delete(path)
  }
  if (!required.size) break
}
assert.deepEqual([...required], [])
console.log('Verified packed sword, VFX meshes, Blender poses and', sounds.length, 'stereo samples')
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const out = 'work/record/zephyr/offline'
mkdirSync(out, { recursive: true })
try {
  for (const suffix of ['', '-NoFX']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.context().setOffline(true)
    await page.goto(pathToFileURL('Aerfall-Thien-Kinh' + suffix + '.html').href)
    await page.waitForSelector('#load', { state: 'detached', timeout: 16000 })
    await page.waitForSelector('#hud.zephyr')
    assert.equal(new URL(page.url()).searchParams.has('noFX'), Boolean(suffix))
    assert.equal(await page.locator('#swap b').textContent(), 'Thiên Kính')
    let recovery = 0,
      damage = 0,
      hits = 0
    for (const key of ['q', 'e', 'f', 'r']) {
      const m = zephyr[key]
      assert.equal(await page.locator('.skill.' + key).getAttribute('aria-label'), m.name)
      await page.keyboard.press(key)
      await page.waitForSelector('.skill.' + key + '.used', { state: 'attached', timeout: 2400 })
      if (key === 'r') {
        await page.waitForSelector('#hud.cinematic', { state: 'attached' })
        await page.waitForTimeout(2300)
        await page.screenshot({ path: out + '/ascension' + suffix + '.jpg', quality: 93 })
      }
      await page.waitForSelector('.skill.used', { state: 'detached', timeout: 7000 })
      const contacts = m.clock ? m.hit.map(m.clock.elapsed) : m.hit
      for (const [i, at] of contacts.entries()) {
        if ((i ? at - contacts[i - 1] : recovery + at) > 3) hits = 0
        damage += Math.round(m.power * (m.mult?.[i] ?? 1) * (1 + 0.015 * Math.min(12, hits)))
        hits++
      }
      recovery = (m.clock ? m.clock.elapsed(m.length) : m.length) - contacts.at(-1)
    }
    await page.keyboard.press('Escape')
    await page.waitForSelector('.menu:visible')
    const overall = async () =>
      Number((await page.locator('.stats strong').textContent()).replace(/\D/g, ''))
    assert.equal(await overall(), damage)
    await page.click('#reset')
    await page.waitForSelector('.skill.cool', { state: 'detached' })
    await page.keyboard.press('Escape')
    await page.waitForSelector('.menu:visible')
    assert.equal(await overall(), 0)
    assert.deepEqual(errors, [])
    console.log('Offline', suffix || 'FX', damage, 'DMG, clean reset', errors)
    await page.close()
  }
} finally {
  await browser.close()
}
