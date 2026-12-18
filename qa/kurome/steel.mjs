import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = [],
  views = []
try {
  const p = await browser.newPage({ viewport: { width: 1500, height: 480 } })
  p.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 350))
      errors.push(m.text())
    }
  })
  await p.goto('http://127.0.0.1:5177/?mode=kurome')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(() => {
    qa.freeze()
    const { g } = qa
    g.field.begin(g)
    g.field.move(g, 0, 0)
    g.field.conduct(g, 'ninth')
    document.querySelectorAll('body>*:not(canvas)').forEach((el) => {
      if (!el.querySelector('canvas')) el.style.display = 'none'
    })
  })
  // Inspect the actual runtime sword, isolated from the giant hand. The
  // grip, stage and controller are checked separately in the orbit pass.
  for (const view of [
    [0.72, 1.12, 2.65],
    [0.21, -0.13, 1.08],
    [-0.31, 1.97, 1.77],
  ]) {
    const count = await p.evaluate(([angle, center, distance]) => {
      const { g, frame, camera: c, pipe, scene } = qa
      while (g.field.cast.t < 20.89) {
        g.field.life = 18640
        frame(1 / 120, false)
      }
      frame(0, false)
      scene.updateMatrixWorld()
      const sword = scene.getObjectByName('Execution')
      scene.traverse((m) => {
        if (m.isMesh && m !== sword) m.visible = false
      })
      qa.effects.visible = false
      const target = sword.localToWorld(sword.position.clone().set(0, center, 0))
      const x = Math.cos(angle),
        z = Math.sin(angle)
      c.up.set(x, 0, z).applyQuaternion(sword.getWorldQuaternion(c.quaternion.clone()))
      c.position.copy(sword.localToWorld(sword.position.clone().set(z * distance, center, -x * distance)))
      c.lookAt(target)
      c.fov = 32
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      pipe.draw(0, g)
      return sword.geometry.index.count / 3
    }, view)
    console.log(view, count)
    views.push(await p.screenshot())
  }
  await sharp({ create: { width: 1500, height: 1440, channels: 3, background: '#0a0611' } })
    .composite(views.map((input, i) => ({ input, left: 0, top: i * 480 })))
    .jpeg({ quality: 96 })
    .toFile('qa/kurome/steel.jpg')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
