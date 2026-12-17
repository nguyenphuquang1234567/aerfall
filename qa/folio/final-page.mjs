// Run with the dev build on port 5177. The only setup shortcut is to start
// at the Chapter III gate. Use normal keyboard movement during the whole cast.
import { chromium } from 'playwright'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const root = 'work/record/finalpage'
async function run(id) {
  const capture = id === 'desktop',
    touch = id.startsWith('touch'),
    raw = id.includes('raw')
  const dir = root + '/' + id
  fs.mkdirSync(dir, { recursive: true })
  const p = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch && raw ? 'reduce' : 'no-preference',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 480))
  })
  await p.goto('http://127.0.0.1:5177/?mode=nemi&style=viridia' + (raw ? '' : '&difficulty=hard'))
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(async (raw) => {
    qa.freeze()
    qa.state.reset()
    const { sfx, pipe, g, frame } = qa,
      f = g.field
    await sfx.ready
    await sfx.ctx.resume()
    sfx.unlock()
    if (raw) pipe.bloom.value = 0
    f.begin(g)
    f.move(g, 0, 0)
    g.x = 0
    g.z = 6
    f.resolve(g)
    f.phase = 2
    f.encore = true
    f.idle = 0.81
    g.hp = g.gateHP
    frame(0.016)
  }, raw)
  const frames = []
  const cdp = await p.context().newCDPSession(p)
  if (capture) {
    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
      const name = frames.length + '.jpg'
      frames.push({ ts: metadata.timestamp, name })
      fs.writeFileSync(dir + '/' + name, Buffer.from(data, 'base64'))
    })
    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 92,
      maxWidth: 1280,
      maxHeight: 720,
      everyNthFrame: 1,
    })
  }
  await p.evaluate((capture) => {
    const { sfx, g, pipe, cam } = qa,
      f = g.field
    if (capture) {
      const out = sfx.ctx.createMediaStreamDestination()
      sfx.output.connect(out)
      const chunks = []
      const rec = new MediaRecorder(out.stream, {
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
    }
    const start = Date.now() / 1000
    const report = (window.report = {
      start,
      baseline: { ...pipe.stats },
      peaks: {},
      hits: [],
      reduced: cam.reduced,
      drift: 0,
    })
    const key = (code, down) =>
      window.dispatchEvent(
        new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }),
      )
    const steps = [
      [3.78, 4.94],
      [5.94, -0.1],
      [8.08, 3.65],
      [10.24, 0],
      [13.4, 1.4],
      [15.96, -7.18],
    ]
    let next = 0,
      held = '',
      seen = false
    function track() {
      const a = f.cast
      if (a?.id === 'final') {
        if (!seen) {
          seen = true
          report.first = performance.now()
          report.camera = cam.yaw
        }
        const t = a.t
        if (next < steps.length && t > steps[next][0]) {
          const d = steps[next][1] - f.x
          if (!held) {
            held = d < 0 ? 'KeyA' : 'KeyD'
            key(held, true)
          }
          if (d * (held === 'KeyA' ? -1 : 1) < 0.39) {
            key(held, false)
            held = ''
            next++
          }
        }
        const label =
          t < 3.48
            ? 'release'
            : t < 7.98
              ? 'ink'
              : t < 11.9
                ? 'stars'
                : t < 15.8
                  ? 'wings'
                  : t < 18.32
                    ? 'prism'
                    : 'dawn'
        const stat = (report.peaks[label] ??= { frames: 0, calls: 0, fx: 0, tris: 0 })
        stat.frames++
        for (const k of ['calls', 'fx', 'tris']) stat[k] = Math.max(stat[k], pipe.stats[k])
        if (sfx.story)
          report.drift = Math.max(report.drift, Math.abs(sfx.ctx.currentTime - sfx.story.started - t))
        if (report.hits.length < a.fired) report.hits.push({ t, x: f.x, z: f.z, hp: f.life })
      } else if (seen) {
        report.elapsed = (performance.now() - report.first) / 1000
        report.done = true
        return
      }
      requestAnimationFrame(track)
    }
    qa.play()
    requestAnimationFrame(track)
  }, capture)
  if (!capture) {
    for (const phase of [
      1.32, 5.22, 9.55, 12.84, 14.61, 14.88, 15.12, 15.63, 16.71, 17.33, 17.54, 17.81, 18.11, 18.64,
    ]) {
      await p.waitForFunction((t) => qa.g.field.cast?.t >= t, phase)
      await p.screenshot({ path: dir + '/' + phase + '.jpg', quality: 94, type: 'jpeg' })
    }
  }
  await p.waitForFunction(() => report.done, null, { timeout: 48000 })
  await p.waitForTimeout(660)
  if (capture) await cdp.send('Page.stopScreencast')
  const report = await p.evaluate(() => ({
    ...window.report,
    after: { ...qa.pipe.stats },
    story: !!qa.sfx.story,
    hp: qa.g.field.life,
  }))
  fs.writeFileSync(dir + '/stats.json', JSON.stringify(report, null, 2))
  console.log(id, report, errors)
  if (capture) {
    fs.writeFileSync(dir + '/audio.webm', Buffer.from(await p.evaluate(() => finish()), 'base64'))
    const clip = frames.filter((f) => f.ts >= report.start)
    assert.ok(clip.length > 120)
    fs.writeFileSync(
      dir + '/list.txt',
      clip
        .map(
          ({ ts, name }, i) =>
            "file '" +
            name +
            "'\noption framerate 60\nduration " +
            Math.max(0.001, (clip[i + 1]?.ts ?? ts + 0.0167) - ts).toFixed(6),
        )
        .join('\n'),
    )
    fs.writeFileSync(dir + '/frames.json', JSON.stringify(clip))
    console.log('Frames', clip.length, 'offset', clip[0].ts - report.start)
    execFileSync('ffmpeg', [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      dir + '/list.txt',
      '-ss',
      String(clip[0].ts - report.start),
      '-i',
      dir + '/audio.webm',
      '-vf',
      'fps=60,format=yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '4',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      '-shortest',
      'Aerfall-The-Final-Page.mp4',
    ])
  }
  // Immediately repeat the opening to catch leaks after pause and reset.
  await p.evaluate(() => {
    const { g } = qa
    g.field.conduct(g, 'final')
    qa.input.pause(true)
  })
  await p.waitForTimeout(290)
  assert.equal(await p.evaluate(() => qa.g.field.cast.t), 0)
  await p.evaluate(() => qa.input.pause(false))
  await p.waitForFunction(() => qa.g.field.cast.t > 0.21)
  const leftovers = await p.evaluate(() => {
    qa.state.reset()
    qa.frame(1 / 60)
    return [!!qa.sfx.story, qa.g.field.cast, qa.pipe.stats.fx]
  })
  console.log('Reset', leftovers)
  await p.close()
  assert.deepEqual(errors, [])
  assert.equal(report.hits.length, 6)
  assert.equal(report.story, false)
  assert.equal(report.hp, 18640)
  assert.equal(leftovers[0], false)
  assert.equal(leftovers[1], null)
}
try {
  for (const mode of process.argv.length > 2
    ? process.argv.slice(2)
    : ['desktop', 'raw', 'touch', 'touch-raw'])
    await run(mode)
} finally {
  await browser.close()
}
