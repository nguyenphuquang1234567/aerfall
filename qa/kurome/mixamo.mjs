// Render and compare both skins using the embedded animation tracks in Chrome.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const dir = 'work/record/akame/' + (process.env.MOTION ? 'motion/' : '')
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/original.glb', (route) =>
    route.fulfill({
      path: resolve(process.argv[2] || '../Meshy_AI_Anime_Girl_Rigged_20261218_animate.glb'),
      contentType: 'model/gltf-binary',
    }),
  )
  await page.goto('http://127.0.0.1:5177/robots.txt')
  console.log(
    await page.evaluate(async (motion) => {
      const T = await import('/node_modules/three/build/three.module.js')
      const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
      const loader = new GLTFLoader()
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      renderer.setClearColor(0x413d4c)
      const scene = new T.Scene()
      const key = new T.DirectionalLight(0xfff3ec, 2.0)
      key.position.set(-3, 5, 4)
      scene.add(new T.HemisphereLight(0xfffaff, 0xf1e0e6, 1.9), key)
      const rim = new T.DirectionalLight(0xc7cfff, 2.5)
      rim.position.set(1, 3, -4)
      scene.add(rim)
      const models = await Promise.all(
        ['/original.glb', motion ? '/Akame-Mixamo-Motion.glb' : '/assets/akame-ritual.glb'].map(
          async (url) => {
            const { scene: root, animations } = await loader.loadAsync(url)
            scene.add(root)
            const mixer = new T.AnimationMixer(root)
            root.updateMatrixWorld(true)
            let mesh
            root.traverse((n) => {
              if (n.isSkinnedMesh) {
                n.frustumCulled = false
                mesh = n
              }
            })
            const pos = new T.Vector3(),
              pivot = root.getObjectByName('mixamorigHips')
            const pbr = mesh.material,
              color = new T.MeshBasicMaterial({ map: pbr.map, side: T.DoubleSide })
            const bones = mesh.skeleton.bones
            const saved = bones.map((n) => ({
              quat: n.quaternion.clone(),
              pos: n.position.clone(),
              world: n.getWorldQuaternion(new T.Quaternion()),
              parent: n.parent.getWorldQuaternion(new T.Quaternion()),
            }))
            const delta = new T.Quaternion()
            const move = (i, x, y, z) => {
              const r = saved[i]
              delta.setFromEuler(new T.Euler(x, y, z, 'YXZ'))
              bones[i].quaternion.copy(r.parent).invert().multiply(delta).multiply(r.world)
            }
            return {
              root,
              clips: animations.map((a) => [a.name, a.duration]),
              draw: (mode, t, basic) => {
                mixer.stopAllAction()
                bones.forEach((n, i) => {
                  n.quaternion.copy(saved[i].quat)
                  n.position.copy(saved[i].pos)
                })
                mesh.material = basic ? color : pbr
                if (mode < 2) {
                  const selected = motion && url != '/original.glb' ? mode + 2 : mode
                  mixer.clipAction(animations[selected]).play()
                  mixer.setTime(t * animations[mode].duration)
                }
                if (mode === 2) {
                  const k = (1 - Math.cos(2 * Math.PI * t)) * 0.5
                  move(5, 0.22 * k, 0.48 * k, 0.05 * k)
                  move(2, 0.23 * k, 0, 0)
                  for (const s of [-1, 1]) {
                    const arm = s > 0 ? 9 : 13,
                      leg = s > 0 ? 16 : 20
                    move(arm, 0, -s * 0.82 * k, -s * 0.96 * k)
                    move(arm + 1, 0, -s * 1.56 * k, s * 0.28 * k)
                    move(arm + 2, 0, s * 0.42 * k, s * 0.22 * k)
                    move(leg, -1.0 * k, 0, s * 0.19 * k)
                    move(leg + 1, 1.72 * k, 0, 0)
                    move(leg + 2, -0.94 * k, 0, 0)
                  }
                }
                pivot.getWorldPosition(pos)
                return pos
              },
            }
          },
        ),
      )
      const canvas = document.createElement('canvas')
      canvas.width = 1440
      canvas.height = 900
      const ctx = canvas.getContext('2d')
      renderer.setSize(720, 900)
      window.capture = ([mode, t, angle, detail = 0, basic = false, video = false]) => {
        for (let i = 0; i < 2; i++) {
          const v = models[i].draw(mode, t, basic)
          models[i].root.visible = true
          models[1 - i].root.visible = false
          const h = [mode === 0 ? 2.22 : 2.0, 0.4, 0.95, 1.2][detail],
            w = h * 0.8,
            y = v.y + [-0.192, 0.516, 0.248, -0.51][detail]
          const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 15)
          const centerZ = v.z - (mode === 0 ? 0.18 : 0)
          cam.position.set(v.x + 4 * Math.sin(angle), y, centerZ + 4 * Math.cos(angle))
          cam.lookAt(v.x, y, centerZ)
          renderer.render(scene, cam)
          ctx.drawImage(renderer.domElement, 720 * i, 0)
          ctx.fillStyle = '#eee8f2'
          ctx.font = '600 21px system-ui'
          ctx.fillText(
            i
              ? motion && mode < 2
                ? 'AKAME   /   TAILORED MOTION'
                : 'AKAME   /   RITUAL'
              : 'MESHY   /   BEFORE',
            720 * i + 25,
            37,
          )
        }
        ctx.fillStyle = '#d9b397'
        ctx.font = '18px system-ui'
        ctx.fillText(['Running', 'Walking', 'Joint test', 'Bind pose'][mode], 25, 875)
        ctx.fillStyle = '#ffffff18'
        ctx.fillRect(719, 0, 2, 900)
        return canvas.toDataURL(video ? 'image/jpeg' : 'image/png', 0.95).split(',')[1]
      }
      return models[1].clips
    }, !!process.env.MOTION),
  )
  const shot = async (name, options) =>
    writeFileSync(
      dir + name,
      Buffer.from(await page.evaluate((p) => window.capture(p), options), 'base64'),
    )
  if (process.env.VIDEO) {
    let frame = 0
    for (const [mode, count, period, angle, drift, detail] of [
      [3, 65, 65, -0.55, 1.12, 1],
      [1, 124, 62, 0.05, 3.15, 0],
      [0, 152, 38, 3.5, 3.35, 0],
      [2, 100, 100, 0, 1.4, 0],
      [2, 100, 100, 0.45, -0.72, 2],
    ]) {
      for (let f = 0; f < count; f++)
        await shot('v' + String(frame++).padStart(4, '0') + '.jpg', [
          mode,
          (f % period) / period,
          angle + (drift * f) / count,
          detail,
          false,
          true,
        ])
    }
  } else {
    for (const [name, ...opt] of [
      ['rest', 3, 0, 0.35],
      ['face', 3, 0, 0, 1],
      ['angle', 3, 0, 0.65, 1],
      ['reverse', 3, 0, -0.67, 1],
      ['faceAlbedo', 3, 0, 0, 1, true],
      ['run', 0, 0.21, 0.8],
      ['sprint', 0, 0.429, -1.28],
      ['sprint2', 0, 0.56, 2.34],
      ['sprint3', 0, 0.76, 1.525],
      ['walk2', 1, 0.62, -1.456],
      ['side', 0, 0.34, 1.55],
      ['back', 0, 0.06, 3.1],
      ['walk', 1, 0.25, 0],
      ['flex', 2, 0.47, 0.34],
      ['bend', 2, 0.5, 1.57],
      ['elbows', 2, 0.52, -0.58, 2],
    ])
      await shot(name + '.png', opt)
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
