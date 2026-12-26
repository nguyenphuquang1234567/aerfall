// Animation inspection reel. Every output frame is drawn by the game at a
// separate simulation time. The two real-time videos are made by live.mjs.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const dir = 'work/record/skymeasure/study'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const ff = spawn(
  'ffmpeg',
  [
    '-hide_banner',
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
    'pipe:0',
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '5',
    '-preset',
    'veryfast',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    dir + '/study.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
const exit = once(ff, 'close')
try {
  const p = await browser.newPage({ viewport: { width: 1600, height: 900 } })
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  await p.goto((process.env.BASE || 'http://127.0.0.1:5297/') + '?style=skymeasure&qa&noFX')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(() => {
    qa.freeze()
    const canvas = document.querySelector('#game')
    window.poseStep = () => {
      const { g } = qa
      const a = g.action
      if (window.take === 'attack' && a && (a.id === 'a' || a.id === 'b') && a.t >= a.move.cancel)
        g.press('attack')
      qa.frame(1 / 120, true)
      if (qa.pipe.stats.fx) throw Error('Unexpected attack effects')
      return [canvas.toDataURL('image/jpeg', 0.966).split(',')[1], g.action?.id || null, g.total]
    }
  })
  const cuts = {}
  let frames = 0
  async function draw() {
    const [jpg, id, total] = await p.evaluate(() => window.poseStep())
    if (!ff.stdin.write(Buffer.from(jpg, 'base64'))) await once(ff.stdin, 'drain')
    frames++
    return { id, total }
  }
  // Keep exactly the same viewpoint across all five takes.
  for (const key of ['attack', 'q', 'e', 'f', 'r']) {
    await p.evaluate((key) => {
      qa.state.reset()
      qa.input.release()
      window.take = key
      for (let i = 0; i < 35; i++) qa.frame(1 / 120, false)
    }, key)
    cuts[key] = frames
    for (let n = 0; n < (frames ? 13 : 32); n++) await draw()
    await p.evaluate((k) => qa.g.press(k), key)
    const poses = new Set()
    for (let i = 0; i < 750; i++) {
      const { id, total } = await draw()
      if (!id) {
        assert.ok(total > 0)
        break
      }
      poses.add(id)
    }
    assert.deepEqual([...poses], key === 'attack' ? ['a', 'b', 'c'] : [key])
    for (let n = 0; n < (key === 'r' ? 48 : 19); n++) await draw()
    console.log(key, cuts[key], frames)
  }
  assert.deepEqual(errors, [])
  writeFileSync(dir + '/report.json', JSON.stringify({ cuts, frames, errors }, null, 2))
} finally {
  ff.stdin.end()
  await browser.close()
  assert.equal((await exit)[0], 0)
}
