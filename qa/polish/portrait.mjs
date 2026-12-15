// Orbit around the very same intro pose as the comparison sheet.
// A controlled camera test, separate from the two real-time playthroughs.
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const dir = 'work/record/polish/orbit'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
const frames = 300
try {
  for (const mode of ['sayo', 'clockrose']) {
    const page = await browser.newPage({ viewport: { width: 800, height: 900 } })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500))
    })
    await page.goto('http://127.0.0.1:5177/?mode=' + mode)
    await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await page.evaluate((mode) => {
      qa.freeze()
      const { scene, frame, camera, pipe, g } = qa
      g.field.enter(g)
      for (let i = 0; i < 248; i++) frame(1 / 60, false)
      frame(0, false)
      qa.effects.visible = false
      const actor = scene.getObjectByName(mode === 'sayo' ? 'Sayo' : 'Mirelle')
      const p = actor.getObjectByName('Head').getWorldPosition(actor.position.clone())
      p.y += mode === 'sayo' ? 0.102 : 0.078
      // The orbital props cross the test camera on the far side of the face.
      for (const id of ['Waxing', 'Waning']) {
        const prop = scene.getObjectByName(id)
        if (prop) prop.visible = false
      }
      window.orbit = (t) => {
        const a = -1.21 * Math.sin(2 * Math.PI * t)
        camera.position.copy(p)
        camera.position.x += 0.825 * Math.sin(a)
        camera.position.z += 0.825 * Math.cos(a)
        camera.position.y += 0.026 * Math.sin(4 * Math.PI * t)
        camera.fov = 25
        camera.lookAt(p)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.draw(0, g)
        return document.querySelector('#game').toDataURL('image/jpeg', 0.975).split(',')[1]
      }
    }, mode)
    for (let i = 0; i < frames; i++) {
      const data = await page.evaluate((t) => window.orbit(t), i / frames)
      fs.writeFileSync(dir + '/' + mode + i + '.jpg', Buffer.from(data, 'base64'))
      if (errors.length) throw Error(errors[0])
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-framerate',
  '60',
  '-i',
  dir + '/sayo%d.jpg',
  '-framerate',
  '60',
  '-i',
  dir + '/clockrose%d.jpg',
  '-filter_complex',
  '[0:v][1:v]hstack=inputs=2,format=yuv420p',
  '-an',
  '-c:v',
  'libx264',
  '-threads',
  '4',
  '-crf',
  '16',
  '-preset',
  'fast',
  '-movflags',
  '+faststart',
  'qa/polish/Profiles.mp4',
])
