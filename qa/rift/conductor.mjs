// Companion camera study. Run bow.mjs first for a real Web Audio take.
// A single dolly shot keeps both wrists and the planted foot available for review.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const dir = 'work/record/rift/bow/conductor',
  take = 'work/record/rift/bow/play'
const { cues } = JSON.parse(readFileSync(take + '/report.json'))
const offset = cues.find((c) => c[0] === 'il_section')[2]
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  await p.goto('http://127.0.0.1:5177/?mode=rift&opening=one-last-bow')
  await p.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
  await p.exposeFunction('writeFrame', (j, data) =>
    writeFileSync(dir + '/' + j + '.jpg', Buffer.from(data, 'base64')),
  )
  const result = await p.evaluate(async () => {
    qa.freeze()
    const { g, scene, pipe, camera, frame } = qa,
      f = g.field
    // Place Liora near the back of the auditorium so the low dolly
    // can see both boots even as the pages rise out of Liora’s marks.
    g.z = 16
    f.begin(g)
    while (!f.cast) frame(1 / 60, false)
    const canvas = document.querySelector('#game')
    const bow = scene.getObjectByName('Opera · horsehair'),
      cello = scene.getObjectByName('Opera · cello')
    const sleeve = scene.getObjectByName('Opera · sleeve')
    const m = camera.matrix.clone(),
      v = camera.position.clone(),
      q = v.clone()
    const result = { maxJoint: 0, maxContact: 0, maxSlide: 0, observations: 0 }
    const ilyra = scene.getObjectByName('Ilyra')
    const boots = ['Bone_008', 'RightFoot'].map((k) => ilyra.getObjectByName(k))
    const previous = boots.map((o) => o.getWorldPosition(v.clone()))
    for (let j = 0; j < 610; j++) {
      const t = j / 60
      if (j) frame(1 / 60, false)
      for (const [side, boot] of boots.entries()) {
        boot.getWorldPosition(v)
        const stepping =
          side === 0
            ? (t >= 2.31 && t < 2.8) || (t >= 5.78 && t < 6.26)
            : (t >= 7.42 && t < 7.86) || (t >= 8.8 && t < 9.34)
        if (!stepping && t < 10) result.maxSlide = Math.max(result.maxSlide, v.distanceTo(previous[side]))
        else previous[side].copy(v)
      }
      if (f.cast)
        for (let i = 0; i < 7; i++) {
          // Test the actual submitted instance transforms, not the pose authoring values.
          cello.getMatrixAt(i, m)
          const k = (2.68 - 2.13) / (5.53 - 2.13)
          v.set(0, 2.68, 0.576 + (0.24 - 0.576) * k).applyMatrix4(m)
          bow.getMatrixAt(i, m)
          v.applyMatrix4(m.invert())
          const separation = Math.hypot(v.y, v.z + 0.021, Math.max(0, v.x - 2.69, -2.43 - v.x))
          result.maxContact = Math.max(result.maxContact, separation)
          for (const right of [false, true]) {
            if (right) bow.getMatrixAt(i, m)
            else cello.getMatrixAt(i, m)
            if (right) v.set(-2.29, 0.126, -0.084)
            else v.set(0.26, 5.01, 0.09)
            v.applyMatrix4(m)
            // The bow is held at negative local X, the even sleeve.
            sleeve.getMatrixAt(i * 2 + Number(!right), m)
            q.set(0, 1, 0).applyMatrix4(m)
            result.maxJoint = Math.max(result.maxJoint, q.distanceTo(v))
          }
          result.observations++
        }
      const theta = 0.49 * Math.cos(t * 1.04 - 0.29) - 0.08 * Math.sin(t * 2.05)
      const radius = 4.18 - 0.33 * Math.cos(t * 1.42)
      camera.position.set(
        radius * Math.sin(theta),
        1.01 + 0.34 * Math.sin(t * 1.77 + 0.62),
        radius * Math.cos(theta),
      )
      camera.lookAt(0, 1.21 + 0.11 * Math.sin(t * 1.16), 0)
      camera.fov = 42
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      pipe.draw(1 / 60, g)
      await window.writeFrame(j, canvas.toDataURL('image/jpeg', 0.93).split(',')[1])
    }
    return result
  })
  console.log(result, errors)
  assert.deepEqual(errors, [])
  assert.ok(
    result.observations >= 4200 &&
      result.maxJoint < 0.00001 &&
      result.maxContact < 0.00001 &&
      result.maxSlide < 0.001,
  )
} finally {
  await browser.close()
}
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  '-framerate',
  '60',
  '-i',
  dir + '/%d.jpg',
  '-ss',
  String(offset),
  '-i',
  take + '/mix.webm',
  '-vf',
  'format=yuv420p',
  '-c:v',
  'libx264',
  '-threads',
  '4',
  '-preset',
  'fast',
  '-crf',
  '17',
  '-maxrate',
  '16M',
  '-bufsize',
  '21M',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-movflags',
  '+faststart',
  '-shortest',
  'Aerfall-Ilyra-Conductor.mp4',
])
