// Capture the three live rigs through the same HDR renderer. Use the same
// camera and animation frames for comparisons even if the gameplay shot moves.
import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
const out = 'work/record/kurome/court/' + (process.argv[2] || 'latest')
fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&style=nightbloom&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('Enter')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  await page.evaluate(() => {
    qa.freeze()
    const { g } = qa,
      f = g.field
    f.move(g, 0, 0)
    g.x = f.x = 0
    g.z = f.z = 3.25
    f.conduct(g, 'retainers')
  })
  for (const t of [0.47, 1.43, 1.78, 1.81, 2.2, 2.55, 2.65, 3.06, 3.36, 3.46, 4.36]) {
    await page.evaluate((t) => {
      while (qa.g.field.cast.t < t) qa.frame(1 / 60, false)
      qa.frame(0)
    }, t)
    await page.screenshot({ path: out + '/fight' + t + '.jpg', quality: 96 })
  }
  await page.setViewportSize({ width: 640, height: 864 })
  console.log(
    await page.evaluate(() => {
      const { g, scene, effects, frame } = qa,
        f = g.field
      document.querySelector('#hud').style.display = 'none'
      f.move(g, 0, 0)
      f.x = g.x = 0
      f.z = g.z = 5
      f.life = 100000
      f.conduct(g, 'retainers')
      frame(1 / 60, false)
      const root = scene.getObjectByName('Three Before Me')
      scene.background = null
      effects.visible = false
      return root.children.slice(0, 3).map((o) => [o.name, o.geometry.index.count / 3])
    }),
  )
  for (const [view, angle] of [
    ['front', 0.28],
    ['side', -1.06],
    ['back', 2.6],
  ]) {
    const tiles = []
    for (const [i, time] of [1.33, 1.86, 2.46].entries()) {
      await page.evaluate(
        ([i, time, angle]) => {
          const { g, scene, camera, pipe, frame } = qa,
            f = g.field
          if (f.cast.t > time) f.conduct(g, 'retainers')
          while (f.cast.t < time) frame(1 / 60, false)
          frame(0, false)
          const root = scene.getObjectByName('Three Before Me')
          for (const [j, o] of root.children.entries()) o.visible = i === j
          const m = root.children[i]
          m.rotation.y = angle
          m.position.set(0, 0, 0)
          const h = [0.99, 1.04, 1.22][i]
          camera.position.set(0, h + 0.3, 5 * h)
          camera.lookAt(0, h, 0)
          camera.fov = 29
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
          for (const item of scene.children) item.visible = item === root.parent
          for (const item of root.parent.children) item.visible = item === root
          g.x = 20
          pipe.draw(0, g)
          g.x = f.x
        },
        [i, time, angle],
      )
      tiles.push({ input: await page.screenshot(), left: 640 * i, top: 0 })
    }
    await sharp({ create: { width: 1920, height: 864, channels: 3, background: 'black' } })
      .composite(tiles)
      .png()
      .toFile(out + '/' + view + '.png')
  }
  // One uncropped group portrait from the live skeletal poses.
  await page.setViewportSize({ width: 2048, height: 1056 })
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const { g, scene, camera, pipe, frame } = qa,
      f = g.field
    const root = scene.getObjectByName('Three Before Me')
    const backdrop = scene.getObjectByProperty('isLight', true).color.clone()
    f.conduct(g, 'retainers')
    const saved = [1.33, 1.86, 2.46].map((time, i) => {
      while (f.cast.t < time) frame(1 / 60, false)
      return root.children[i].material.uniforms.bones.value.map((m) => m.clone())
    })
    root.children.forEach((m, i) => {
      m.visible = i < 3
      if (!m.visible) return
      m.material.uniforms.bones.value = saved[i]
      m.material.uniforms.decay.value = 0
      m.rotation.y = [0.485, -0.14, 0.17][i]
      m.position.set([-2.39, -0.3, 2.16][i], 0, 0)
    })
    for (const item of scene.children) item.visible = item === root.parent
    for (const item of root.parent.children) item.visible = item === root
    scene.background = backdrop.set(0x211a29)
    g.x = 20
    camera.position.set(0, 5.36, 14.5)
    camera.lookAt(0, 1.31, 0)
    camera.fov = 14.26
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    pipe.draw(0, g)
  })
  await page.screenshot({ path: out + '/lineup.png' })
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await b.close()
}
