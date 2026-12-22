// Diagnostic camera. Keep the game clock, rig, cast, effects and Web Audio running.
import { create, out } from './setup.mjs'
import { evade } from './controller.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const { b, p, errors } = await create()
const dir = out + 'footage/'
fs.mkdirSync(dir, { recursive: true })
try {
  await p.click('#enter-rift')
  await p.evaluate('window.evade=' + evade.toString())
  const cdp = await p.context().newCDPSession(p),
    frames = []
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const name = frames.length + '.jpg'
    fs.writeFileSync(dir + name, Buffer.from(data, 'base64'))
    frames.push({ ts: metadata.timestamp, name })
  })
  await p.evaluate(async () => {
    qa.state.reset()
    const { g, frame, sfx, input, pipe, camera: c } = qa,
      f = g.field
    f.begin(g)
    f.idle = 100
    f.ox = f.oz = 0
    g.x = 0
    g.z = 5
    f.resolve(g)
    const draw = pipe.draw.bind(pipe),
      player = qa.hero.obj.parent,
      start = f.clock
    if (player === qa.scene) throw new Error('Missing player layer')
    let launched = false
    input.read = () => {
      const t = f.clock - start
      if (!launched) {
        if (t >= 4.71) {
          f.conduct(g, 'foil')
          launched = true
        } else {
          const yaw = t < 1.02 ? 0 : t < 2.27 ? -2.34 : t < 3.38 ? 0.43 : 1.45
          g.x = 4.16 * Math.sin(yaw)
          g.z = 4.16 * Math.cos(yaw)
          f.resolve(g)
        }
      } else if (f.cast) {
        const { x, z, stop } = window.evade(g),
          d = Math.hypot(x, z)
        if (d > stop) return [x / d, z / d, false]
      }
      return [0, 0, false]
    }
    pipe.draw = (dt, g) => {
      const t = f.clock - start
      const wide = Math.max(0, Math.min(1, (t - 4.03) / 0.8))
      c.position.set(-0.44 + Math.sin(t * 0.62) * 0.236, 1.21 + 0.25 * wide, 4.24 + wide * 0.91)
      c.lookAt(0, 1.087, 0)
      c.fov = 34
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      // Keep the moving test target from passing between the boots and this camera.
      player.visible = false
      draw(dt, g)
      if (t >= 10.21) window.done = true
    }
    document.querySelectorAll('body>:not(canvas)').forEach((node) => (node.style.visibility = 'hidden'))
    frame(0)
    await sfx.ctx.resume()
    const sink = sfx.ctx.createMediaStreamDestination()
    sfx.output.connect(sink)
    const chunks = [],
      rec = new MediaRecorder(sink.stream, {
        mimeType: 'audio/webm;codecs=opus',
        audioBitsPerSecond: 192000,
      })
    rec.ondataavailable = (e) => chunks.push(e.data)
    window.finish = () =>
      new Promise((resolve) => {
        rec.onstop = () => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(chunks))
        }
        rec.stop()
      })
    rec.start()
    window.started = Date.now() / 1000
  })
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 95,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  })
  await p.evaluate(() => qa.play())
  await p.waitForFunction(() => window.done, null, { timeout: 17000 })
  await cdp.send('Page.stopScreencast')
  fs.writeFileSync(dir + 'sound.webm', Buffer.from(await p.evaluate(() => window.finish()), 'base64'))
  const offset = Math.max(0, frames[0].ts - (await p.evaluate(() => window.started)))
  fs.writeFileSync(
    dir + 'list.txt',
    frames
      .map(
        ({ name, ts }, i) =>
          "file '" +
          name +
          "'\noption framerate 60\nduration " +
          Math.max(0.001, (frames[i + 1]?.ts || ts + 0.017) - ts).toFixed(6),
      )
      .join('\n'),
  )
  console.log(frames.length, frames.at(-1).ts - frames[0].ts, offset, errors)
  assert.deepEqual(errors, [])
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + 'list.txt',
    '-ss',
    String(offset),
    '-i',
    dir + 'sound.webm',
    '-vf',
    'fps=60,format=yuv420p',
    '-c:v',
    'libx264',
    '-threads',
    '4',
    '-crf',
    '17',
    '-preset',
    'veryfast',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    '-shortest',
    'Aerfall-Athanasia-Footwork.mp4',
  ])
} finally {
  await b.close()
}
