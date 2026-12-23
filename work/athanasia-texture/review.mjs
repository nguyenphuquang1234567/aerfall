import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const out = path.resolve(process.env.TEXTURE_RUN || '../record/athanasia/nb3', 'viewer')
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--mute-audio'] })
const page = await browser.newPage({ viewport: { width: 1320, height: 940 }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
  if (m.type() !== 'debug') console.log(m.text().slice(0, 130))
})
try {
  await page.goto(pathToFileURL(path.resolve('result/Athanasia-3D.html')).href + '?qa')
  await page.waitForSelector('body[data-ready=true]', { timeout: 20000 })
  const shot = async (name) => page.screenshot({ path: path.join(out, name + '.png') })
  const click = async (id) => {
    await page.locator('#' + id).click()
    await page.waitForTimeout(160)
  }
  const ui = async () => {
    await shot('landing')
    for (const id of ['face', 'compare', 'compare', 'light', 'clay', 'clay', 'back', 'body']) {
      await click(id)
      await shot(id + (await page.locator('#' + id).getAttribute('aria-pressed')))
    }
    await click('spin')
    const first = await shot('start')
    await page.waitForTimeout(550)
    assert(!(await shot('later')).equals(first))
    await click('spin')
    await click('face')
    const f = await shot('f')
    await page.mouse.move(650, 400)
    await page.mouse.down()
    await page.mouse.move(450, 435, { steps: 10 })
    await page.mouse.up()
    assert(!(await shot('drag')).equals(f))
    await click('reset')
    await click('plus')
    assert(!(await shot('near')).equals(f))
    await click('minus')
    await page.setViewportSize({ width: 390, height: 844 })
    await click('bust')
    await shot('mobile')
    await click('compare')
    await shot('mobileBoth')
    await click('compare')
    await page.setViewportSize({ width: 1320, height: 940 })
    await click('face')
  }
  if (!process.argv.includes('plates')) await ui()
  if (!process.argv.includes('ui')) {
    const poses = {
      mane: [180, 0, 0.47, -0.04, 0.987],
      tips: [154, -8, 0.27, -0.09, 0.6],
      summit: [-12, 82, 0.751, 0.045, 0.56],
      locks: [0, 0, 0.471, -0.02, 0.99],
      twist: [-62, 4, 0.74, 0.069, 0.44],
      wave: [125, 3, 0.47, -0.04, 1.0],
      face: [0, 0, 0.731, 0.079, 0.49],
      right: [40, 0, 0.731, 0.079, 0.49],
      left: [-52, 3, 0.731, 0.079, 0.49],
      profile: [-86, 0, 0.728, 0.05, 0.52],
      braid: [145, 13, 0.724, 0.024, 0.54],
      high: [28, 44, 0.721, 0.03, 0.6],
      front: [0, 0, 0, 0, 2.0],
      three: [43, 0, 0, 0, 2.0],
      side: [90, 0, 0, 0, 2.0],
      turn: [-122, 0, 0, 0, 2.0],
      rear: [180, 0, 0, 0, 2.0],
      shoulder: [-16, -4, 0.465, 0.06, 0.6],
      skirt: [38, 0, -0.402, 0, 1.23],
      feet: [-38, 0, -0.81, 0.105, 0.36],
      hair: [-147, -4, 0.375, -0.02, 0.79],
      lit: [29, 0, 0.728, 0.07, 0.5],
      dress: [-24, 6, 0, 0, 2.02],
      clay: [0, 0, 0, 0, 2.0],
      beauty: [9, 0, 0.589, 0.06, 0.797],
    }
    for (const s of [-1, 1]) {
      if (process.argv.includes('before')) break
      for (const [id, yaw, pitch, mode] of [
        ['view', 47, 0, 0],
        ['front', 0, 0, 0],
        ['side', 83, 3, 0],
        ['light', 36, 5, 1],
        ['clay', 51, 0, 2],
      ]) {
        const data = Buffer.from(
          await page.evaluate(
            (v) => window.capture3D(v),
            [yaw * s, pitch, 0.637, 0.117, 0.112, 960, 1280, mode, s * 0.081],
          ),
          'base64',
        )
        await sharp(data)
          .flatten({ background: '#382b39' })
          .resize(600)
          .toFile(path.join(out, 'ear-' + s + '-' + id + '.png'))
      }
    }
    const bg = { r: 50, g: 39, b: 55 }
    for (const [name, pose] of Object.entries(poses)) {
      if (
        process.argv.includes('before') &&
        !['mane', 'tips', 'summit', 'locks', 'twist', 'wave', 'face', 'right'].includes(name)
      )
        continue
      const raw = Buffer.from(
        await page.evaluate(
          (v) => window.capture3D(v),
          [...pose, 1920, 1920, name === 'clay' ? 2 : ['lit', 'dress'].includes(name) ? 1 : 0],
        ),
        'base64',
      )
      const file = path.join(out, 'render-' + name)
      await sharp(raw)
        .png()
        .toFile(file + '-alpha.png')
      await sharp(raw)
        .flatten({ background: bg })
        .resize(830)
        .png()
        .toFile(file + '.png')
      console.log(name)
    }
  }
  assert.deepEqual(errors, [])
  console.log('Verified orbit, cameras and GLB')
} finally {
  console.log(errors)
  await browser.close()
}
