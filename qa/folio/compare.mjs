// Load the original pre-rig Meshy files. Same physical height, camera and
// unlit material, with no expressions, texture replacement or game lighting.
import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
const dir = 'work/record/nemi/triangle/'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const parts = []
try {
  const p = await b.newPage({ viewport: { width: 576, height: 456 } })
  p.on('pageerror', (e) => console.log(e.message))
  await p.goto('http://127.0.0.1:5177/?mode=nemi')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(async () => {
    qa.freeze()
    const { scene, camera, effects, pipe, g } = qa
    const dep = (s) => performance.getEntriesByType('resource').find((r) => r.name.includes(s)).name
    const T = await import(dep('/deps/three.js?'))
    const { GLTFLoader } = await import(dep('GLTFLoader'))
    for (const o of scene.children) o.visible = false
    scene.background = new T.Color(0x20232e)
    effects.visible = false
    window.take = async (name) => {
      const base = (await new GLTFLoader().loadAsync('/work/meshy/' + name + '/nemi-base.glb')).scene
      const box = new T.Box3().setFromObject(base),
        s = 1.98 / (box.max.y - box.min.y)
      base.scale.multiplyScalar(s)
      base.position.y -= box.min.y * s
      base.traverse((o) => {
        if (o.isMesh) {
          o.material = new T.MeshBasicMaterial({ map: o.material.map, side: T.DoubleSide })
          o.material.map.anisotropy = 4
        }
      })
      scene.add(base)
      const images = []
      for (const [az, y, h] of [
        [0, 1.61, 0.46],
        [0.49, 1.61, 0.46],
        [0, 0.99, 2.13],
      ]) {
        camera.position.set(3 * Math.sin(az), y, 3 * Math.cos(az))
        camera.lookAt(0, y, 0)
        camera.fov = (2 * Math.atan(h / 6) * 180) / Math.PI
        camera.aspect = 576 / 456
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.draw(0, g)
        images.push(document.querySelector('#game').toDataURL().split(',')[1])
      }
      scene.remove(base)
      return images
    }
  })
  const names = ['t25', 't3', 't3-triangle'],
    labels = ['T2.5   /   N1   2K', 'T3   /   Quad   4K', 'T3   /   Triangle   4K']
  for (const [k, name] of names.entries()) {
    if (!fs.existsSync('work/meshy/' + name + '/nemi-base.glb')) continue
    const imgs = await p.evaluate((name) => window.take(name), name)
    const label =
      '<svg width="576" height="60"><text x="288" y="40" text-anchor="middle" font-family="sans-serif" font-size="23" fill="#fff">' +
      labels[k] +
      '</text></svg>'
    parts.push({ input: Buffer.from(label), left: 576 * k, top: 0 })
    imgs.forEach((v, i) => {
      const img = Buffer.from(v, 'base64')
      fs.writeFileSync(dir + name + i + '.png', img)
      if (i < 2) parts.push({ input: img, left: 576 * k, top: 60 + i * 456 })
    })
  }
  await sharp({ create: { width: 1728, height: 972, background: '#12141b', channels: 3 } })
    .composite(parts)
    .png()
    .toFile(dir + 'models.png')
} finally {
  await b.close()
}
