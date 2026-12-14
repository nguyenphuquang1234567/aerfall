import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await b.newPage()
  await p.goto('http://127.0.0.1:5177/src/expedition/field.js')
  const result = await p.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
    const L = new GLTFLoader(),
      R = new T.WebGLRenderer({ antialias: true }),
      S = new T.Scene(),
      C = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 9)
    R.setSize(320, 320)
    S.background = new T.Color(0x202b3c)
    S.add(new T.HemisphereLight(0xffffff, 0xddeeff, 1.85))
    const sun = new T.DirectionalLight(0xffffff, 2)
    sun.position.set(1, 2, 3)
    S.add(sun)
    const out = document.createElement('canvas')
    out.width = 960
    out.height = 320 * 7
    const c = out.getContext('2d'),
      report = []
    let y = 0
    for (const n of ['briarhog', 'iceclaw', 'puffcap', 'cinderfin', 'warden', 'hydra', 'tempest']) {
      const { scene } = await L.loadAsync('/assets/' + n + '.glb')
      S.add(scene)
      scene.updateMatrixWorld()
      scene.traverse((o) => {
        if (o.isMesh)
          report.push([
            n,
            o.geometry.attributes.position.count,
            !!o.isSkinnedMesh,
            o.matrixWorld.elements,
          ])
      })
      for (const [i, v] of [
        [0, [0, 0, 2]],
        [1, [-2, 0, 0]],
        [2, [0, 2, 0]],
      ]) {
        C.position.set(...v)
        C.lookAt(0, 0, 0)
        R.render(S, C)
        c.drawImage(R.domElement, i * 320, y)
        for (let j = 1; j < 10; j++) {
          c.fillStyle = j === 5 ? '#ffffff92' : '#ffffff36'
          c.fillRect(i * 320 + j * 32, y, 1, 320)
          c.fillRect(i * 320, y + j * 32, 320, 1)
        }
      }
      c.fillStyle = '#ffe495'
      c.fillText(n, 3, y + 11)
      S.remove(scene)
      y += 320
    }
    return [report, out.toDataURL('image/jpeg', 0.91).split(',')[1]]
  })
  console.log(result[0])
  fs.writeFileSync('work/record/motion/ortho.jpg', Buffer.from(result[1], 'base64'))
} finally {
  await b.close()
}
