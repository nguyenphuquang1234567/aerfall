// Run after npm run offline. Play the exported duel using only on-screen
// prompts, normal direction keys, attack and the weapon switcher.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { kits } from '../../src/combat.js'

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.context().setOffline(true)
  await page.goto(pathToFileURL('Aerfall-Kurome-Stay-With-Me.html').href)
  await page.waitForURL(/mode=kurome&opening=stay-with-me/)
  await page.waitForSelector('#load', { state: 'detached' })
  const wait = (text) =>
    page.waitForFunction(
      (s) => document.querySelector('#instruction.active span')?.textContent.startsWith(s),
      text,
      { timeout: 5400 },
    )
  const weapons = new Set()
  for (let i = 0; i < kits.length; i++) {
    await page.click(i % 2 ? '#hard' : '#normal')
    await page.click('#enter-rift')
    await page.click('#skip-rift')
    await page.waitForSelector('[data-play=duel]')
    if (i) await page.keyboard.press('v')
    await wait('Leave the jaws')
    const kit = (await page.locator('#swap b').textContent()).trim().toLowerCase()
    assert.equal(await page.locator('#instruction b').textContent(), 'Stay With Me')
    weapons.add(kit)
    await page.waitForTimeout(795)
    await page.keyboard.down('s')
    await page.waitForTimeout(445)
    await page.keyboard.up('s')
    await wait('Escape or strike')
    await page.waitForTimeout(110)
    await page.keyboard.down('d')
    await wait('Attack now')
    await page.keyboard.up('d')
    await page.keyboard.press('j')
    await wait('Heart broken · strike now')
    await page.waitForFunction(
      () => document.querySelector('#instruction.active b')?.textContent !== 'Stay With Me',
    )
    const hp = await page.locator('.points').first().textContent()
    console.log(kit, i % 2 ? 'Hard' : 'Normal', hp)
    assert.equal(hp, '18,640 / 18,640')
    await page.keyboard.press('p')
    await page.click('#reset')
    await page.waitForSelector('#enter-rift:visible')
  }
  assert.deepEqual(weapons, new Set(kits))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
