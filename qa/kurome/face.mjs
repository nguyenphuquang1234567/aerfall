import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const before = !!process.env.BEFORE
const clip = !!process.env.CLIP
const dir = clip ? 'work/record/kface/clip' : before ? 'work/record/kface/original' : 'qa/kurome/face'
const backup = 'work/backup/kurome-face-93e1430/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const errors = []
  const size = 1080
  const page = await browser.newPage({
    viewport: clip ? { width: 1600, height: 900 } : { width: size, height: size },
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  if (before) {
    await page.route('**/assets/kurome.glb', (r) =>
      r.fulfill({ path: backup + 'kurome.glb', contentType: 'model/gltf-binary' }),
    )
    // Use the original runtime shading too, retaining Vite's resolved module imports.
    await page.route(/\/src\/kurome\/actor(?:\.js)?(?:\?.*)?$/, async (route) => {
      const response = await route.fetch()
      const transformed = await response.text(),
        original = fs.readFileSync(backup + 'actor.js', 'utf8')
      const marker = 'export function puppeteer('
      assert(transformed.includes(marker) && original.includes(marker))
      await route.fulfill({
        response,
        body:
          transformed.slice(0, transformed.indexOf(marker)) + original.slice(original.indexOf(marker)),
      })
    })
  }
  await page.goto('http://127.0.0.1:5177/?mode=kurome&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  if (clip) {
    await page.evaluate(() => {
      qa.freeze()
      qa.g.field.enter(qa.g)
      while (qa.g.field.intro < 1.4) qa.frame(1 / 60, false)
    })
    for (let i = 0; i < 66; i++) {
      await page.evaluate(() => {
        qa.frame(1 / 60, false)
        qa.frame(1 / 60, false)
        qa.frame(0, true)
      })
      await page.screenshot({ path: dir + '/' + i + '.png' })
    }
  } else {
    await page.evaluate(() => {
      qa.freeze()
      const { scene, frame, g, pipe, camera: c } = qa
      const f = g.field
      f.enter(g)
      while (f.intro < 2.52) frame(1 / 60, false)
      frame(0, false)
      document.querySelector('#hud').style.display = 'none'
      const obj = scene.getObjectByName('Kurome')
      for (const o of scene.children) if (o !== obj && !o.isLight) o.visible = false
      qa.effects.visible = false
      const body = obj.getObjectByProperty('isSkinnedMesh', true)
      scene.background = body.material.color.clone().set(0x4b414f)
      const bone = body.skeleton.bones.findIndex((b) => b.name === 'Head')
      const head = body.skeleton.bones[bone]
      window.rotate = (angle, tilt = 0) => {
        scene.updateMatrixWorld(true)
        const matrix = body.matrixWorld
          .clone()
          .multiply(body.bindMatrixInverse)
          .multiply(head.matrixWorld)
          .multiply(body.skeleton.boneInverses[bone])
          .multiply(body.bindMatrix)
        const centre = c.position.clone().set(0, 0.899, 0.032).applyMatrix4(matrix)
        const a = (angle * Math.PI) / 180,
          h = (tilt * Math.PI) / 180
        c.up.set(0, 1, 0).transformDirection(matrix)
        c.position
          .set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h))
          .transformDirection(matrix)
          .multiplyScalar(0.84)
          .add(centre)
        c.lookAt(centre)
        c.fov = 29.4
        c.updateProjectionMatrix()
        c.updateMatrixWorld()
        pipe.draw(0, g)
      }
    })
    const angles = before ? [0, 45, 90] : [0, 45, 90, -45, -90]
    for (const a of angles) {
      await page.evaluate((a) => window.rotate(a), a)
      await page.screenshot({ path: dir + '/' + a + '.png' })
    }
    if (!before && fs.existsSync('work/record/kface/original/90.png')) {
      const tiles = []
      for (const [row, src] of ['work/record/kface/original', dir].entries())
        for (const [col, a] of [0, 45, 90].entries()) {
          const input = await sharp(src + '/' + a + '.png')
            .resize(540)
            .png()
            .toBuffer()
          tiles.push({ input, left: col * 542, top: row * 542 })
        }
      await sharp({ create: { width: 1624, height: 1082, channels: 3, background: '#1a1520' } })
        .composite(tiles)
        .jpeg({ quality: 96, chromaSubsampling: '4:4:4' })
        .toFile(dir + '/comparison.jpg')
    }
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
