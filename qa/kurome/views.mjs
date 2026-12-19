import { chromium } from 'playwright'
import sharp from 'sharp'
const hem = !!process.env.HEM
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await b.newPage({ viewport: { width: 512, height: 512 } })
try {
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:5177/?mode=kurome')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(() => {
    qa.freeze()
    document.querySelector('#hud').style.display = 'none'
  })
  const images = []
  for (const [id, t, angle] of [
    ['ready', 0, 0],
    ['ready', 0, 1.57],
    ['ready', 0, 3.14],
    ['ready', 0, -1.5],
    ['intro', 2.5, -0.5],
    ['intro', 2.65, 0],
    ['intro', 2.8, 0.5],
    ['heir', 1.14, 0.42],
    ['tailor', 1.56, -0.7],
    ['trace', 2.56, 0.82],
    ['phantom', 1.82, 1.2],
    ['ball', 1.34, 0.0],
    ['ball', 3.27, -1.25],
    ['kingdom', 1.56, 0.7],
    ['kingdom', 12.38, -0.72],
    ['kingdom', 14.42, -0.34],
  ]) {
    await page.evaluate(
      ([id, t, angle, hem]) => {
        const { g, frame, scene, camera, pipe } = qa,
          f = g.field,
          obj = scene.getObjectByName('Kurome')
        if (id === 'intro') {
          f.enter(g)
          while (f.intro < t) frame(1 / 60, false)
        } else if (id !== 'ready') {
          if (f.state !== 'duel') f.begin(g)
          f.life = 100000
          if (f.cast?.id !== id) {
            f.move(g, 0, 0)
            f.x = g.x = 0
            f.z = g.z = 6
            f.conduct(g, id)
          }
          while (f.cast && f.cast.t < t) frame(1 / 60, false)
        }
        frame(0, false)
        for (const m of scene.children) if (m !== obj && !m.isLight) m.visible = false
        qa.effects.visible = false
        scene.background = null
        let h = id === 'intro' ? 1.618 : hem ? 0.9 : 0.94,
          r = id === 'intro' ? 0.78 : hem ? 1.24 : 3.46
        h += obj.position.y
        camera.position.set(r * Math.sin(angle), h, r * Math.cos(angle))
        camera.lookAt(0, h, 0)
        camera.fov = 35
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.draw(0, g)
      },
      [id, t, angle, hem],
    )
    images.push(
      await sharp(await page.screenshot())
        .resize(334)
        .toBuffer(),
    )
  }
  await sharp({ create: { width: 1336, height: 1336, channels: 3, background: 'black' } })
    .composite(images.map((input, i) => ({ input, top: 334 * Math.floor(i / 4), left: (i % 4) * 334 })))
    .jpeg({ quality: 94 })
    .toFile(hem ? 'qa/kurome/hem.jpg' : 'qa/kurome/views.jpg')
} finally {
  await b.close()
}
