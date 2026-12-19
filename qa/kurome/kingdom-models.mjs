import { chromium } from 'playwright'
import sharp from 'sharp'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } })
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:5177/?mode=kurome')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(() => {
    qa.freeze()
    const { g, frame } = qa,
      f = g.field
    document.querySelector('#hud').style.display = 'none'
    f.begin(g)
    f.move(g, 0, 0)
    f.view = 0
    f.yaw = 0
    g.z = f.z = 5
    f.x = g.x = 0
    f.life = 100000
    f.conduct(g, 'kingdom')
  })
  const shots = []
  for (const [id, t, i, rot, dist, off] of [
    ['The sword levy • assault', 3.22, 2, 0.59, 8.5, 1.8],
    ['The blind archers • assault', 4.3, 2, -0.49, 6.87, 1.61],
    ['The iron bearers • assault', 5.93, 0, 0.41, 12.4, 2.12],
    ['The Forgotten Colossus', 8.78, 0, -0.28, 30, 0],
  ]) {
    const result = await page.evaluate(
      async ([id, t, i, rot, dist, off]) => {
        const { g, frame, scene, effects, camera, pipe } = qa,
          f = g.field
        while (f.cast.t < t) frame(1 / 60, false)
        frame(0, false)
        const m = scene.getObjectByName(id),
          M = m.matrix.clone()
        if (m.isInstancedMesh) {
          m.getMatrixAt(i, M)
          m.setMatrixAt(0, M)
          m.count = 1
          m.instanceMatrix.needsUpdate = true
        } else M.makeTranslation(0, 8.34, -11.79)
        const focus = camera.position.clone().setFromMatrixPosition(M)
        focus.y += off
        const a = rot + Math.atan2(M.elements[8], M.elements[10])
        for (const o of scene.children) o.visible = false
        scene.add(m)
        m.visible = true
        scene.background =
          m.parent.children
            .find((o) => o.isLight)
            ?.color.clone()
            .set(0x241d28) ?? null
        effects.visible = false
        camera.position.copy(focus)
        camera.position.x += dist * Math.sin(a)
        camera.position.z += dist * Math.cos(a)
        camera.lookAt(focus)
        camera.fov = 33
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.heroView.value.set(100, 100, -1)
        pipe.draw(0, g)
        return [m.name, m.geometry.index?.count / 3 || m.geometry.attributes.position.count / 3]
      },
      [id, t, i, rot, dist, off],
    )
    console.log(result)
    const buf = await page.screenshot()
    shots.push({
      input: await sharp(buf).resize(600).toBuffer(),
      top: Math.floor(shots.length / 2) * 602,
      left: (shots.length % 2) * 602,
    })
  }
  await sharp({ create: { width: 1202, height: 1202, channels: 3, background: '#1d1317' } })
    .composite(shots)
    .jpeg({ quality: 96 })
    .toFile('qa/kurome/kingdom-models.jpg')
} finally {
  await browser.close()
}
