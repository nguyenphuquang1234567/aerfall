import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import fs from 'node:fs'
import { tideKit } from '../../src/undertow/moves.js'
import { strict as assert } from 'node:assert'
const {
  VIEW = 'work/undertow-viewer/Undertow-Anim-Viewer.html',
  DIR = 'frames',
  ANGLE = 'fixed',
  MOVES = 'a,b,c,dash,q,e,f,r',
  STEP = '4',
  WIDTH = '800',
  FRAMES,
} = process.env
const root = 'work/record/undertow/step/' + DIR
fs.mkdirSync(root, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({
    viewport: { width: +WIDTH, height: Math.round((+WIDTH * 9) / 16) },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL(resolve(VIEW)).href)
  await page.waitForFunction(() => window.__UNDERTOW_VIEWER__)
  await page.evaluate(() => {
    for (const e of document.querySelectorAll('#top,#bar,#side')) e.style.display = 'none'
  })
  for (const id of MOVES.split(',')) {
    await page.evaluate(
      ([key, angle]) => {
        const v = window.__UNDERTOW_VIEWER__
        v.selectMove(key)
        v.seek(0)
        v.setCamera(angle)
      },
      [id, ANGLE],
    )
    const n = id === 'run' ? 38 : Math.round(60 * (tideKit[id]?.length ?? 2.6))
    const list = FRAMES
      ? FRAMES.split(',').map(Number)
      : Array.from({ length: Math.floor(n / +STEP) + 1 }, (_, i) => i * +STEP)
    for (const i of list) {
      const pixels = await page.evaluate(async (f) => {
        window.__UNDERTOW_VIEWER__.seek(f / 60)
        await new Promise(requestAnimationFrame)
        return document.getElementById('c').toDataURL('image/jpeg', 0.96).split(',')[1]
      }, i)
      const img = Buffer.from(pixels, 'base64')
      assert.ok(img.length > +WIDTH * 10, 'WebGL buffer is empty')
      fs.writeFileSync(root + '/' + id + String(Math.round(i / +STEP)).padStart(3, '0') + '.jpg', img)
    }
    console.log(id, list.length)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
