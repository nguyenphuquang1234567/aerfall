import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
mkdirSync('work/record/kurome/sis', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage()
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:5177/robots.txt')
  await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
    const scene = new T.Scene(),
      renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setClearColor(0x534958)
    const model = (await new GLTFLoader().loadAsync('/assets/akame.glb')).scene
    scene.add(model)
    window.look = (angle, close, closed) => {
      const h = close ? 0.425 : 1.79,
        w = close ? 0.392 : 1.468,
        y = close ? 1.55 : 0.847
      const c = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 12)
      c.position.set(4 * Math.sin(angle), y, 4 * Math.cos(angle))
      c.lookAt(0, y, 0)
      renderer.setSize(close ? 600 : 754, close ? 650 : 920)
      model.getObjectByName('Eyes').scale.setScalar(closed ? 0 : 1)
      model.getObjectByName('Lids').scale.setScalar(closed ? 1 : 0)
      renderer.render(scene, c)
      return renderer.domElement.toDataURL()
    }
  })
  for (const [name, a, c, d] of [
    ['face', 0, 1, 0],
    ['angle', 0.82, 1, 1],
    ['side', 1.57, 1, 0],
    ['front', 0, 0, 0],
    ['back', Math.PI, 0, 0],
    ['three', 0.68, 0, 1],
  ]) {
    const r = await page.evaluate(([a, c, d]) => window.look(a, c, d), [a, c, d])
    writeFileSync('work/record/kurome/sis/' + name + '.png', Buffer.from(r.split(',')[1], 'base64'))
  }
} finally {
  await b.close()
}
