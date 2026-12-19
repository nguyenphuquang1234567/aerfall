// Supplement to home.mjs. Re-stage its two Nightbloom casts at fixed
// steps for a close study of the animation, with the captured game mix.
import { chromium } from 'playwright'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const dir = 'work/record/home/'
const stats = JSON.parse(fs.readFileSync(dir + 'play/stats.json'))
const starts = stats.runs.map((run) => Math.round(60 * (run.start / 1000 - stats.begin)))
const src = 'Aerfall-Kurome-Stay-With-Me.mp4'
const frames = Number(
  execFileSync('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=nb_frames',
    '-of',
    'csv=p=0',
    src,
  ]),
)
fs.mkdirSync(dir + 'camera', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&style=nightbloom')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate((starts) => {
    qa.freeze()
    const { g, frame, input, camera, pipe } = qa,
      f = g.field
    f.enter(g)
    f.begin(g)
    f.idle = 30
    let cast,
      pressed = false
    const smooth = (lo, hi, t) => {
      const u = Math.min(1, Math.max(0, (t - lo) / (hi - lo)))
      return u * u * (3 - 2 * u)
    }
    input.read = () => {
      if (f.cast?.sign === -1) {
        const t = cast.t
        if (t > 0.81 && t < 1.28) return [0, 1]
        if (t > 2.168 && !pressed) {
          if (f.hint.startsWith('Attack now')) {
            g.press('attack')
            pressed = true
          } else return [cast.marks[1].side, 0]
        }
      }
      return [0, 0]
    }
    const canvas = document.querySelector('canvas')
    window.capture = (i) => {
      if (!f.cast) f.idle = 30
      if (starts.includes(i)) {
        if (f.cast) throw Error('overlap')
        f.conduct(g, 'tailor')
        cast = f.cast
      }
      frame(1 / 60, false)
      const second = i >= starts[1],
        t = cast?.t || 0,
        s = second ? -1 : 1
      function lens(x, y, z, az, h, r, fov) {
        camera.position.set(x + r * Math.sin(az), h, z + r * Math.cos(az))
        camera.lookAt(x, y, z)
        camera.fov = fov
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
      }
      if (t < 1.255) {
        const w = smooth(0.03, 0.94, t)
        lens(
          s * 1.22 * w,
          1.03 + 0.58 * w,
          0.16,
          -s * (0.71 - 0.43 * w),
          1.23 + 0.4 * w,
          3.71 + 2.23 * w,
          35 + 4 * w,
        )
      } else if (t < 2.071) {
        const p = cast.marks[0],
          w = smooth(1.27, 1.77, t)
        lens(
          p.x - f.ox + s * (1 - w) * 0.81,
          1.81 - 0.99 * w,
          p.z - f.oz - (1 - w) * 1.33,
          s * (1.23 + 0.23 * w),
          2.02 + 1.21 * w,
          6.02,
          45,
        )
      } else if (t < 3.391) {
        const p = cast.marks[1],
          w = smooth(2.51, 3.43, t)
        lens(
          p.x - f.ox + s * 0.55,
          1.21,
          p.z - f.oz - 0.89,
          -s * (0.4 - 0.27 * w),
          4.65 - 2.87 * w,
          8.02 - 0.51 * w,
          45,
        )
      } else {
        const w = smooth(3.39, 4.66, t)
        lens(
          s * (0.74 - 0.44 * w),
          1.033 + 0.106 * w,
          0.44,
          second ? 0.42 - 0.19 * w : -1.08 + 0.19 * w,
          1.39 + 0.17 * w,
          3.96 - 0.96 * w,
          36 - 2 * w,
        )
      }
      pipe.draw(1 / 60, g)
      return canvas.toDataURL('image/jpeg', 0.962).split(',')[1]
    }
  }, starts)
  for (let i = 0; i < frames; i++) {
    const pic = await page.evaluate((i) => window.capture(i), i)
    fs.writeFileSync(dir + 'camera/' + i + '.jpg', Buffer.from(pic, 'base64'))
  }
  assert.deepEqual(errors, [])
  assert.equal(await page.evaluate(() => qa.g.field.life), 11630)
} finally {
  await browser.close()
}
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-framerate',
  '60',
  '-i',
  dir + 'camera/%d.jpg',
  '-i',
  src,
  '-map',
  '0:v',
  '-map',
  '1:a',
  '-c:a',
  'copy',
  '-c:v',
  'libx264',
  '-preset',
  'fast',
  '-crf',
  '17',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  '+faststart',
  '-shortest',
  'Aerfall-Kurome-Stay-With-Me-Close.mp4',
])
