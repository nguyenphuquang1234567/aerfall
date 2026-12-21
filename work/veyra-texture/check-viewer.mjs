import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { run, viewer } from './paths.mjs'
import { pathToFileURL } from 'node:url'
const dir = path.join(run, 'viewer')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--mute-audio'] })
const page = await browser.newPage({ viewport: { width: 1120, height: 888 }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(-220))
  if (m.type() === 'error' || m.text().includes('No target node')) errors.push(m.text())
})
try {
  await page.goto(pathToFileURL(viewer).href)
  await page.waitForSelector('body[data-ready=true]', { timeout: 15000 })
  const shot = async (name) => {
    const buf = await page.screenshot({ path: path.join(dir, name + '.png') })
    return createHash('sha256').update(buf).digest('hex')
  }
  const click = (id) => page.locator('#' + id).click()
  await shot('portrait')
  await click('face')
  const face = await shot('face')
  await page.keyboard.press('a')
  assert.equal(await page.locator('#old').getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('a')
  assert.equal(await page.locator('#new').getAttribute('aria-pressed'), 'true')
  await click('old')
  assert.notEqual(await shot('old'), face)
  await click('new')
  await click('hat')
  await shot('nohat')
  await click('hair')
  await shot('skin')
  await click('hair')
  await click('rear')
  await shot('rear')
  await click('hat')
  await click('tips')
  await shot('tips')
  await click('body')
  await click('spin')
  const first = await shot('spin1')
  await page.waitForTimeout(500)
  assert.notEqual(await shot('spin2'), first)
  await click('spin')
  await click('body')
  const motion = page.locator('#motion')
  assert.equal(await motion.locator('option').count(), 13)
  const seen = new Set()
  for (let i = 0; i < 12; i++) {
    await motion.selectOption(String(i))
    await page.waitForTimeout(365)
    await click('pause')
    seen.add(await shot('clip' + i))
  }
  assert.ok(seen.size > 8)
  await motion.selectOption('')
  await page.setViewportSize({ width: 390, height: 844 })
  await click('portrait')
  await shot('mobile')
  assert.deepEqual(errors, [])
  console.log('Viewer OK, mobile, toggles and 12 clips. Unique frames', seen.size)
} finally {
  await browser.close()
}
