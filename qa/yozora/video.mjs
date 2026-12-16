// Record one continuous training run in Chrome, including the live Web Audio mix.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

import assert from 'node:assert/strict'
const dir = 'work/record/yozora/video'
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const ff = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args])
const name = 'Yozora'
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-550))
  })
  await p.goto('http://127.0.0.1:5177/?mode=training&style=yozora')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const session = await p.context().newCDPSession(p)
  const frames = []
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const path = name + frames.length + '.jpg'
    frames.push({ ts: metadata.timestamp, path })
    writeFileSync(dir + '/' + path, Buffer.from(data, 'base64'))
  })
  await p.evaluate(async () => {
    const { sfx } = qa
    await sfx.ctx.resume()
    sfx.unlock()
    const output = sfx.ctx.createMediaStreamDestination()
    sfx.output.connect(output)
    const rec = new MediaRecorder(output.stream, {
      mimeType: 'audio/webm;codecs=opus',
      audioBitsPerSecond: 192000,
    })
    const chunks = []
    rec.ondataavailable = (e) => chunks.push(e.data)
    window.stopAudio = () =>
      new Promise((resolve) => {
        rec.onstop = async () => {
          const file = new FileReader()
          file.onload = () => resolve(file.result.split(',')[1])
          file.readAsDataURL(new Blob(chunks))
        }
        rec.stop()
      })
    window.startTime = Date.now() / 1000
    rec.start()
    qa.state.reset()
    const { g, cam } = qa
    g.x = 0
    g.z = 2.82
    g.yaw = Math.PI
    cam.reset()
    const queue = ['attack', 'attack', 'attack', 'q', 'e', 'f', 'r']
    let next = g.time + 0.62
    qa.input.read = () => {
      if (g.action) next = g.time + 0.21
      const chain =
        (g.action?.id === 'a' || g.action?.id === 'b') && g.action.t >= g.moves[g.action.id].cancel
      if (chain || (!g.action && g.time >= next)) {
        if (queue.length) g.press(queue.shift())
        else window.done = true
      }
      return [0, 0, false]
    }
  })
  await session.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 96,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  })
  await p.waitForFunction(() => window.done)
  console.log(name, 'totals', await p.evaluate(() => [qa.g.total, qa.g.hits]))
  await p.waitForTimeout(550)
  await session.send('Page.stopScreencast')
  const offset = frames[0].ts - (await p.evaluate(() => window.startTime))
  console.log(name, frames.length, offset, frames.at(-1).ts - frames[0].ts)
  const data = await p.evaluate(() => window.stopAudio())
  writeFileSync(dir + '/' + name + '.webm', Buffer.from(data, 'base64'))
  const list = frames
    .map(
      ({ path, ts }, i) =>
        "file '" +
        path +
        "'\noption framerate 60\nduration " +
        Math.max(0.001, (frames[i + 1]?.ts || ts + 0.017) - ts).toFixed(6),
    )
    .join('\n')
  writeFileSync(dir + '/' + name + '.txt', list)
  assert.deepEqual(errors, [])
  await p.close()
  ff(
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + '/' + name + '.txt',
    '-ss',
    String(Math.max(0, offset)),
    '-i',
    dir + '/' + name + '.webm',
    '-vf',
    'fps=60,format=yuv420p',
    '-c:v',
    'libx264',
    '-threads',
    '4',
    '-preset',
    'veryfast',
    '-crf',
    '17',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-shortest',
    '-movflags',
    '+faststart',
    'Aerfall-Yozora.mp4',
  )
} finally {
  await b.close()
}
