import fs from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const dir = 'work/record/nemi/video'
fs.mkdirSync(dir, { recursive: true })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=nemi&style=cindermaw')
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
  await key('Tab')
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
    window.pages = 0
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

      const opening = f.phase === 1 && (!seen.includes('fold') || a?.id === 'fold')
      if (a?.id === 'final') {
        window.pages = a.fired
        const m = a.marks[a.fired]
        x = z = 0
        if (m) {
          const u = [4.3, -4.3, 3.36, 0, 1.2, -7.1][a.fired]
          const v = [m.inner, m.inner, 5, 6, 5, 5][a.fired]
          x = u * Math.cos(m.yaw) + v * Math.sin(m.yaw) - f.x
          z = -u * Math.sin(m.yaw) + v * Math.cos(m.yaw) - f.z
          stop = 0.16
        }
      } else if (a?.id === 'whale') {
        const m = a.marks[a.fired]
        x = z = 0
        if (m) {
          const tx = Math.cos(m.yaw),
            tz = -Math.sin(m.yaw)
          const sign = tx * m.x + tz * m.z > 0 ? -1 : 1
          x = m.x + tx * sign * 4.39 - f.x
          z = m.z + tz * sign * 4.39 - f.z
          stop = 0.41
        }
      } else if (opening) {
        stop = 0.39
        if (a?.id === 'hare' || a?.id === 'quill') {
          x = g.z - 0.31 * g.x
          z = -g.x - 0.31 * g.z
        } else if (a?.id === 'keep' && a.fired) {
          x = g.x
          z = g.z
          stop = g.distance > 4.79 ? 100 : 0.12
        } else if (a?.id === 'fold') {
          const u = a.fired ? 4.36 : 0,
            d = 5.79
          x = u * Math.cos(a.yaw) + d * Math.sin(a.yaw) - g.x
          z = -u * Math.sin(a.yaw) + d * Math.cos(a.yaw) - g.z
        } else stop = 1.89
      } else if (!f.flightPlan && !f.hpGate) {
        const dt = a?.beats.find((b) => b > a.t) - a?.t
        if (!a?.ultimate && !g.cd.dash && dt >= 0 && dt < 0.126) tap('Space')
        if (!g.action)
          for (const [key, code] of [
            ['r', 'KeyR'],
            ['q', 'KeyQ'],
            ['e', 'KeyE'],
            ['f', 'KeyF'],
            ['attack', 'KeyJ'],
          ]) {
            if (a?.ultimate && key === 'r') continue
            if (
              !g.cd[key] &&
              g.distance < (key === 'attack' ? 2.98 : key === 'r' || key === 'q' ? 7.27 : 3.72)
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
  await page.waitForFunction(() => ['won', 'lost'].includes(qa.g.field.state), null, { timeout: 148000 })
  await wait(2950)
  console.log(await page.evaluate(() => [window.seen, window.pages, qa.g.total]))
  console.log(await page.evaluate(() => [qa.g.field.state, qa.g.field.life, qa.pipe.stats]))
  await session.send('Page.stopScreencast')
  const { begin, total, context } = await page.evaluate(() => ({
    begin: window.begin,
    total: qa.g.total,
    context: qa.sfx.ctx.currentTime,
  }))
  const sound = await page.evaluate(() => window.finish())
  const metrics = await page.evaluate(() => window.metrics)
  fs.writeFileSync('work/record/nemi/metrics.json', JSON.stringify(metrics, null, 2))
  console.table(metrics)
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
