import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await b.newPage()
  await p.goto('http://127.0.0.1:5177/?mode=training')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  console.log(
    await p.evaluate(async () => {
      const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
      const asset = await new GLTFLoader().loadAsync('/assets/rig.glb')
      const model = asset.scene,
        clip = asset.animations.find((c) => c.name === 'Run')
      if (!clip) return 'none'
      const tracks = clip.tracks.map((track) => {
        const [node, key] = track.name.split('.')
        const it = track.createInterpolant()
        return (t) => model.getObjectByName(node)[key].fromArray(it.evaluate(t))
      })
      const mesh = model.getObjectByProperty('isSkinnedMesh', true),
        attr = mesh.geometry.attributes.position,
        p = mesh.position.clone()
      let L = [],
        R = []
      for (let i = 0; i < attr.count; i++) {
        p.fromBufferAttribute(attr, i)
        if (p.y < 0.09) (p.x > 0 ? L : R).push(i)
      }
      const log = ['seconds/lower sole height/Z (m)']
      for (let i = 0; i <= 76; i++) {
        const t = i / 120 + 1 / 30
        for (let f of tracks) f(t)
        model.updateWorldMatrix(true, true)
        const data = [L, R].map((ids) => {
          let low = 5,
            z = 0
          for (let i of ids) {
            mesh.getVertexPosition(i, p)
            p.applyMatrix4(mesh.matrixWorld)
            if (p.y < low) {
              low = p.y
              z = p.z
            }
          }
          return [low, z].map((v) => v.toFixed(3)).join(' ')
        })
        log.push([(i / 76).toFixed(3), t.toFixed(3), ...data].join('   '))
      }
      return log.join('\n')
    }),
  )
} finally {
  await b.close()
}
