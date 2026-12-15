// A cast showcase. Place the boss at centre, request each move from the
// encounter director, record Chrome and Web Audio at their original speed.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { hardMoves } from '../../src/rift/hard/score.js'
import assert from 'node:assert/strict'
const dir = 'work/record/hard/video'
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const ff = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args])
const modes = ['rift', 'clockrose', 'sayo', 'nemi']
try {
  for (const [k, name] of modes.entries()) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-550))
    })
    await p.goto('http://127.0.0.1:5177/?mode=' + name + '&difficulty=hard')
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
      const { steer } = await import('/qa/hard/evade.mjs')
      // Record real movement to the refuge, allowing the warning to read first.
      qa.input.read = () => {
        const a = qa.g.field.cast
        if (!a?.extra || a.t - (a.beats[a.fired - 1] || 0) < (a.ultimate && a.fired === 0 ? 0.92 : 0.23))
          return [0, 0, false]
        return steer(qa.g) || [0, 0, false]
      }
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
      window.playMove = ({ id, ultimate }) => {
        qa.state.reset()
        const { g } = qa,
          f = g.field
        f.begin(g)
        f.ox = f.oz = 0
        g.x = 0.1
        g.z = 6.7
        f.resolve(g)
        if (ultimate) {
          f.phase = 2
          g.hp = g.gateHP
        }
        f.idle = 15
        f.conduct(g, id)
        window.log = []
        function sample() {
          if (!f.cast) return
          window.log.push([f.cast.t, qa.pipe.stats.fx, qa.pipe.stats.calls])
          requestAnimationFrame(sample)
        }
        sample()
      }
    })
    await session.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 93,
      maxWidth: 1280,
      maxHeight: 720,
      everyNthFrame: 1,
    })
    await p.waitForTimeout(1350)
    for (const id of Object.keys(hardMoves).slice(k * 2, k * 2 + 2)) {
      await p.evaluate((params) => window.playMove(params), { id, ultimate: !!hardMoves[id].ultimate })
      await p.waitForFunction(() => !qa.g.field.cast)
      const { log, life } = await p.evaluate(() => ({ log: window.log, life: qa.g.field.life }))
      assert.ok(log.at(-1)[0] > hardMoves[id].length - 0.12, id)
      console.log(
        id,
        life,
        log.length,
        Math.max(...log.map((r) => r[1])),
        Math.max(...log.map((r) => r[2])),
      )
    }
    await p.waitForTimeout(220)
    await session.send('Page.stopScreencast')
    const offset = frames[0].ts - (await p.evaluate(() => window.startTime))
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
      dir + '/' + name + '.mp4',
    )
  }
  writeFileSync(dir + '/list.txt', modes.map((s) => "file '" + s + ".mp4'").join('\n'))
  ff(
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + '/list.txt',
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    'qa/hard/Boss-Rift-Hard.mp4',
  )
} finally {
  await b.close()
}
