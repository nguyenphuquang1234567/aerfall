import fs from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const ink = process.argv.includes('--ink')
const touch = process.argv.includes('--touch')
const dir = 'work/record/sayo/' + (ink ? (touch ? 'ink-touch' : 'ink') : 'video')
fs.mkdirSync(dir, { recursive: true })
try {
  const page = await b.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 900))
  })
  await page.goto('http://127.0.0.1:5177/?mode=sayo&style=nightbloom' + (ink ? '&opening=ink' : ''))
  await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
  const session = await page.context().newCDPSession(page),
    frames = []
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const name = frames.length + '.jpg'
    frames.push({ ts: metadata.timestamp, name })
    fs.writeFileSync(dir + '/' + name, Buffer.from(data, 'base64'))
  })
  const wait = (t) => page.waitForTimeout(t),
    key = (k) => page.keyboard.press(k)
  await page.evaluate(async () => {
    const sfx = qa.sfx
    await sfx.ctx.resume()
    sfx.unlock()
    const out = sfx.ctx.createMediaStreamDestination()
    sfx.output.connect(out)
    const chunks = [],
      rec = new MediaRecorder(out.stream, {
        mimeType: 'audio/webm;codecs=opus',
        audioBitsPerSecond: 192000,
      })
    window.finish = () =>
      new Promise((r) => {
        rec.onstop = async () => {
          const file = new FileReader()
          file.onload = () => r(file.result.split(',')[1])
          file.readAsDataURL(new Blob(chunks))
        }
        rec.stop()
      })
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.start()
    window.begin = Date.now() / 1000
    window.metrics = {}
    window.cues = []
    const play = sfx.play.bind(sfx)
    sfx.play = (id, ...args) => {
      const a = qa.g.field.cast
      if (a?.id === 'alibi')
        window.cues.push([a.t, id, sfx.ctx.currentTime, Date.now() / 1000 - window.begin])
      return play(id, ...args)
    }
    function sample() {
      const f = qa.g.field
      const stage = f.cast?.id || f.state
      const m = (window.metrics[stage] ??= {
        frames: 0,
        calls: 0,
        fx: 0,
        tris: 0,
        first: Date.now() / 1000 - window.begin,
      })
      m.frames++
      const { calls, fx, tris } = qa.pipe.stats
      m.calls = Math.max(m.calls, calls)
      m.fx = Math.max(m.fx, fx)
      m.tris = Math.max(m.tris, tris)
      requestAnimationFrame(sample)
    }
    sample()
  })
  await session.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 91,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  })
  // No time jumps or HP edits. This controller can see the attack clock,
  // but only has access to movement, dash and attack keys as inputs.
  await wait(1150)
  await key('Enter')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  if (!ink || process.argv.includes('--lock')) await key('Tab')
  if (ink)
    await page.evaluate(() => {
      window.inkPreview = true
    })
  if (touch)
    await page.evaluate(() => {
      qa.cam.reduce(true)
      qa.pipe.reduce(true)
      qa.pipe.bloom.value = 0
    })
  await page.evaluate(() => {
    const held = new Set()
    const send = (code, down) =>
      window.dispatchEvent(
        new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }),
      )
    function tap(k) {
      send(k, true)
      send(k, false)
    }
    const seen = (window.seen = [])
    window.shatter = false
    function ai() {
      const { g, cam } = qa,
        f = g.field,
        a = f.cast
      if (f.state !== 'duel') {
        for (const key of held) send(key, false)
        return
      }
      if (a && !seen.includes(a.id)) seen.push(a.id)

      let x = -g.x,
        z = -g.z,
        stop = 2.28

      const opening = f.phase === 1 && (!seen.includes('dive') || (a?.id === 'dive' && a.t < 3.45))
      if (a?.id === 'murder') {
        const j = a.beats.findIndex((at, i) => a.t < at + (i === 3 ? 0 : 1.09))
        const u = a.side * [-3.25, 3.25, -2.4, 0][j < 0 ? 3 : j],
          v = 1.89
        x = u * Math.cos(a.yaw) + v * Math.sin(a.yaw) - g.x
        z = -u * Math.sin(a.yaw) + v * Math.cos(a.yaw) - g.z
        stop = 0.34
      } else if (a?.id === 'alibi') {
        // Steering only. Give the warning a reaction delay before crossing.
        const pass = a.t < 4.97 ? 0 : a.t < 8.84 ? 1 : 2
        const u = a.side * [4.03, -4.03, 0][pass],
          v = pass === 2 ? 4.81 : 4.54
        x = u * Math.cos(a.yaw) + v * Math.sin(a.yaw) - g.x
        z = -u * Math.sin(a.yaw) + v * Math.cos(a.yaw) - g.z
        stop = 0.42
        if (a.t < 2.61) x = z = 0
        if (a.t > a.beats[2] && !a.wounds) window.shatter = true
      } else if (opening && a?.id === 'sever') {
        const u = a.t < 1.28 ? 2.21 : 0
        x = a.x + u * Math.cos(a.yaw) + 6.81 * Math.sin(a.yaw) - f.x
        z = a.z - u * Math.sin(a.yaw) + 6.81 * Math.cos(a.yaw) - f.z
        stop = 0.32
      } else if (opening && a?.id === 'rake') {
        x = g.x
        z = g.z
        stop = g.distance > 6.2 ? 100 : 0.12
      } else if (opening && a?.id === 'wire') {
        const u = a.t < 2.37 ? 2.43 : 4.06
        x = a.x + u * Math.cos(a.yaw) - f.x
        z = a.z - u * Math.sin(a.yaw) - f.z
        stop = 0.26
      } else if (!f.flightPlan && !f.hpGate) {
        const dt = a?.beats.find((b) => b > a.t) - a?.t
        if (!g.cd.dash && dt >= 0 && dt < 0.145) tap('Space')
        if (!window.inkPreview && !opening && !g.action)
          for (const [key, code] of [
            ['r', 'KeyR'],
            ['q', 'KeyQ'],
            ['e', 'KeyE'],
            ['f', 'KeyF'],
            ['attack', 'KeyJ'],
          ]) {
            if (key === 'r' && a?.ultimate) continue
            if (
              !g.cd[key] &&
              g.distance < (key === 'attack' ? 3 : key === 'r' || key === 'q' ? 8 : 3.7)
            ) {
              tap(code)
              if (g.action) break
            }
          }
      }
      const s = Math.sin(cam.yaw),
        c = Math.cos(cam.yaw)
      const u = x * c - z * s,
        v = z * c + x * s,
        length = Math.hypot(x, z)
      for (const [code, amt] of [
        ['KeyW', -v],
        ['KeyA', -u],
        ['KeyS', v],
        ['KeyD', u],
      ]) {
        const down = length > stop && amt > 0.383 * length
        if (down !== held.has(code)) {
          if (down) held.add(code)
          else held.delete(code)
          send(code, down)
        }
      }
      requestAnimationFrame(ai)
    }
    ai()
  })
  if (ink) await page.waitForFunction(() => window.shatter && !qa.g.field.cast, {}, { timeout: 25000 })
  else
    await page.waitForFunction(() => ['won', 'lost'].includes(qa.g.field.state), null, {
      timeout: 148000,
    })
  await wait(ink ? 1100 : 2950)
  console.log(await page.evaluate(() => [window.seen, window.shatter, qa.g.total]))
  console.log(await page.evaluate(() => [qa.g.field.state, qa.g.field.life, qa.pipe.stats]))
  await session.send('Page.stopScreencast')
  const { begin, total, context } = await page.evaluate(() => ({
    begin: window.begin,
    total: qa.g.total,
    context: qa.sfx.ctx.currentTime,
  }))
  const sound = await page.evaluate(() => window.finish())
  const metrics = await page.evaluate(() => window.metrics)
  fs.writeFileSync(
    ink ? dir + '/metrics.json' : 'work/record/sayo/metrics.json',
    JSON.stringify(metrics, null, 2),
  )
  console.table(metrics)
  if (ink) {
    const stats = await page.evaluate(() => {
      const gl = document.querySelector('#game').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return {
        gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        life: qa.g.field.life,
        gl: gl.getError(),
        reduced: qa.cam.reduced,
        bloom: qa.pipe.bloom.value,
        cues: window.cues,
      }
    })
    fs.writeFileSync(dir + '/play.json', JSON.stringify({ stats, errors }, null, 2))
    console.log(stats)
    assert.equal(stats.gl, 0)
    assert.equal(stats.life, 18640)
    assert.ok(stats.cues.some((c) => c[1] === 's_rend'))
  }
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + '/audio.webm', Buffer.from(sound, 'base64'))
  const duration = frames.at(-1).ts - frames[0].ts
  fs.writeFileSync(
    dir + '/list.txt',
    frames
      .map(
        ({ name, ts }, i) =>
          "file '" +
          name +
          "'\noption framerate 60\nduration " +
          Math.max(0.001, (frames[i + 1]?.ts || ts + 0.02) - ts).toFixed(6),
      )
      .join('\n'),
  )
  fs.writeFileSync(dir + '/offset.txt', String(Math.max(0, frames[0].ts - begin)))
  console.log(
    'frames',
    frames.length,
    'duration',
    duration,
    'fps',
    frames.length / duration,
    'audio offset',
    frames[0].ts - begin,
    'total damage',
    total,
  )
} finally {
  await b.close()
}
