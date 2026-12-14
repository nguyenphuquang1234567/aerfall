// Silent close-up of the in-game poses. Drive the field at a fixed simulation
// rate and track the actor on the court so the feet stay visible throughout.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { arrange } from './falls.mjs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => console.error(e))
  await page.goto('http://127.0.0.1:5177/?mode=expeditions')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(() => {
    qa.freeze()
    qa.input.release()
  })
  const video = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      '60',
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '4',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-movflags',
      '+faststart',
      'Aerfall-Motion.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const status = once(video, 'exit')
  try {
    for (const type of ['briarhog', 'iceclaw', 'liora']) {
      await page.evaluate(arrange, [type === 'liora' ? 'briarhog' : type, 48, -94, 9, 5])
      await page.evaluate((type) => {
        const { g, hero, camera } = qa,
          f = g.field,
          crab = type === 'iceclaw',
          human = type === 'liora'
        const actor = qa.scene.getObjectByName('Wild.' + subject.type)
        const canvas = document.querySelector('#game')
        const scarf = [-1, 1].map((i) => qa.scene.getObjectByName('ScarfTail' + i))
        hero.obj.visible = human
        if (human) {
          delete f.ai
          f.enemies = []
          g.yaw = Math.PI
        } else {
          const start = f.clock
          f.ai = (e, dt) => {
            const t = f.clock - start
            e.pace = 0
            const speed = t < 1.84 ? 1.21 : e.speed
            if (t < 3.12) f.walk(e, 48, -92, dt, speed)
            else if (t < 5.72) f.walk(e, 56, -96.2, dt, crab ? 2.38 : speed, crab ? 0 : null)
          }
        }
        window.shot = (i) => {
          const t = i / 60
          if (human && i === 28)
            f.strike(g, { owner: { hp: 1, x: 48, z: -102 }, r: 4, x: f.x, z: f.z, inner: 0, damage: 2e4 })
          qa.frame(1 / 60, false)
          const p = (human ? hero.obj : actor).getWorldPosition(camera.position.clone())
          camera.fov = 40
          camera.updateProjectionMatrix()
          if (human) {
            const u = Math.min(1, Math.max(0, (t - 0.7) / 1.22))
            const k = u * u * (3 - 2 * u)
            const focus = p.y + 0.9 - 0.73 * k
            camera.position.set(p.x + 3.46 - 0.91 * k, p.y + 1.22 + 0.46 * k, p.z - 1.23 + t * 0.58)
            camera.lookAt(p.x, focus, p.z + 0.39 * k)
          } else {
            for (const tail of scarf) tail.visible = false
            const y = hero.obj.getWorldPosition(camera.position.clone()).y
            const angle = crab ? -1.86 + t * 0.302 : 1.36 + t * 0.27
            const d = crab ? 3.51 : 3.38
            camera.position.set(
              p.x + d * Math.sin(angle),
              y + (crab ? 1.47 : 1.02) + 0.27 * Math.sin(t * 0.98),
              p.z + d * Math.cos(angle),
            )
            camera.lookAt(p.x, y + (crab ? 0.59 : 0.72), p.z)
          }
          camera.updateMatrixWorld()
          qa.pipe.draw(1 / 60, g)
          return canvas.toDataURL('image/jpeg', 0.951).split(',')[1]
        }
      }, type)
      for (let i = 0; i < (type === 'liora' ? 187 : 382); i++) {
        const jpg = await page.evaluate((i) => window.shot(i), i)
        if (!video.stdin.write(Buffer.from(jpg, 'base64'))) await once(video.stdin, 'drain')
      }
      console.log(type)
    }
  } finally {
    video.stdin.end()
  }
  const [code] = await status
  if (code) throw Error('Video encoding failed')
} finally {
  await browser.close()
}
