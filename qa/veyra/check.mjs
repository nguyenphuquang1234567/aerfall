import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
const root = 'work/record/veyra/'
fs.mkdirSync(root, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await b.newPage({ viewport: { width: 1104, height: 648 } })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.log(m.text().slice(0, 1600))
  }
})
page.on('pageerror', (e) => {
  errors.push(e)
  console.log(e)
})
try {
  await page.goto('http://127.0.0.1:5177/?mode=veyra')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 18000,
  })
  await page.evaluate(() => {
    qa.freeze()
    qa.frame(0)
  })
  await page.screenshot({ path: root + 'ready.jpg' })
  let mode = process.argv[2] || 'action'
  await page.evaluate((mode) => {
    if (mode === 'raw') qa.pipe.bloom.value = 0
    window.setup = (id) => {
      const { frame, state, scene } = qa
      state.reset()
      const g = qa.g,
        f = g.field
      if (id === 'intro') f.enter(g)
      else f.begin(g)
      f.idle = 50
      f.oz = 0
      g.x = 0
      g.z = 6
      f.resolve(g)
      frame(0.001, false)
      if (id === 'jump') f.approach(g, 'maw')
      else if (id === 'defeat') f.end(g, true)
      else if (id === 'broken') f.open = 2.75
      else if (id !== 'intro' && id !== 'idle') f.conduct(g, id)
      window.tm = 0
    }
    window.advance = (t, angle) => {
      const { scene, frame, pipe, camera } = qa
      const g = qa.g
      while (tm + 0.016666667 < t) {
        frame(1 / 60, false)
        tm += 1 / 60
      }
      frame(t - tm)
      tm = t
      if (mode === 'actor') {
        const boss = scene.getObjectByName('Veyra')
        boss.traverse((o) => o.layers.enable(12))
        camera.layers.set(12)
        const bg = scene.background
        scene.background = window.bg
        qa.effects.visible = false
        camera.position.set(3.8 * Math.sin(angle), 1.33 + boss.position.y, 3.8 * Math.cos(angle))
        camera.lookAt(0, 1 + boss.position.y, 0)
        camera.fov = 34
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.draw(0, g)
        scene.background = bg
        camera.layers.set(0)
      }
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.93)
    }
  }, mode)
  const sets =
    mode === 'actor'
      ? {
          idle: [0.3],
          intro: [1.8, 3.6, 5.26, 7.19],
          jump: [0.52, 0.94],
          hex: [0.84, 1.14, 2.03],
          seam: [0.95, 2.17, 2.97],
          flockfall: [1, 1.45],
          maw: [0.55, 1.26, 2.52],
          vesperal: [1.45, 2.46, 4.25, 5.55],
          witness: [1.15, 3.8, 5.27, 6.3],
          broken: [1.28],
          defeat: [0.45, 0.95],
        }
      : {
          intro: [1.01, 1.96, 3.46, 5.5],
          hex: [0.79, 1.24, 2.14],
          flockfall: [1, 1.43],
          seam: [0.98, 2.99, 3.29],
          maw: [1.34, 2.04, 2.53],
          vesperal: [1.84, 2.5, 4.02, 5.52],
          witness: [2.02, 4.84, 5.31, 5.65, 6.11],
          defeat: [1.23],
        }
  const out = []
  if (mode === 'actor') {
    await page.evaluate(async () => {
      const { Color } = await import('/node_modules/three/build/three.module.js')
      window.bg = new Color(0x917984)
    })
    await page.addStyleTag({ content: '#hud{display:none!important}' })
  }
  for (const [id, times] of Object.entries(sets)) {
    if (process.argv.length > 3 && !process.argv.slice(3).includes(id)) continue
    await page.evaluate((id) => setup(id), id)
    for (const t of times)
      for (const angle of mode === 'actor' ? [0, 1.571, 3.14] : [0]) {
        const d = await page.evaluate(([t, a]) => advance(t, a), [t, angle])
        const src = Buffer.from(d.split(',')[1], 'base64')
        const name = mode + '-' + id + '-' + t + '-' + angle + '.jpg'
        fs.writeFileSync(root + name, src)
        const actor = mode === 'actor'
        out.push(
          await sharp(src)
            .resize(actor ? 264 : 448, actor ? 264 : 263)
            .jpeg({ quality: 92 })
            .toBuffer(),
        )
      }
    console.log(id, await page.evaluate(() => qa.pipe.stats))
  }
  const w = mode === 'actor' ? 264 : 448,
    h = mode === 'actor' ? 264 : 263,
    cols = mode === 'actor' ? 6 : 3
  for (let i = 0; i < out.length; i += cols * 5) {
    const list = out.slice(i, i + cols * 5)
    await sharp({
      create: {
        width: w * cols,
        height: h * Math.ceil(list.length / cols),
        channels: 3,
        background: 'black',
      },
    })
      .composite(list.map((input, k) => ({ input, left: (k % cols) * w, top: Math.floor(k / cols) * h })))
      .jpeg({ quality: 92 })
      .toFile(root + mode + i / (cols * 5) + '.jpg')
  }
  if (errors.length) throw Error('Console errors')
} finally {
  await b.close()
}
