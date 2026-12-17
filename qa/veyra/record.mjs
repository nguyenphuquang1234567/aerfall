import fs from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const vespers = process.argv.includes('--vespers')
const hard = vespers || process.argv.includes('--hard')
const dir = vespers
  ? 'work/record/veyra/cathedral/take'
  : hard
    ? 'work/record/veyra/totality/duel'
    : 'work/record/veyra/video'
fs.mkdirSync(dir, { recursive: true })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=veyra&style=nightbloom' + (hard ? '&difficulty=hard' : ''))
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
  if (vespers) {
    // Isolate the second HP gate for a real-time, sound-on take.
    await page.evaluate(async () => {
      const { g, sfx } = qa,
        f = g.field
      await sfx.ready
      for (const key of ['nave', 'knell', 'panes', 'descend', 'pillar', 'vault', 'ruin', 'finalbell']) {
        if (!sfx.buffers['v_' + key]) throw Error('Undecoded ' + key)
      }
      f.begin(g)
      f.oz = 0
      f.idle = 0.76
      g.z = 8
      g.x = 0
      f.resolve(g)
      f.phase = 2
      g.hp = g.gateHP
      const play = g.tick.bind(g)
      g.tick = (dt, ...input) => {
        const a = f.cast
        if (a?.id !== 'vespers') return play(dt, ...input)
        const theta = a.yaw + Math.PI / 6 + 0.82 * Math.max(0, Math.min(a.beats[3], a.t) - a.beats[0])
        const r = a.fired === 4 ? 4.35 : a.fired >= 5 ? 9.64 : 8.1
        const x = r * Math.sin(theta) - f.x,
          z = r * Math.cos(theta) - f.z
        const len = Math.hypot(x, z)
        return len > 0.19 ? play(dt, x / len, z / len) : play(dt, 0, 0)
      }
    })
    await page.waitForFunction(() => qa.g.field.cast?.id === 'vespers')
    await page.waitForFunction(() => !qa.g.field.cast)
    await wait(710)
    if ((await page.evaluate(() => qa.g.field.life)) !== 18640) throw Error('Unexpected damage')
  } else {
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
      window.shield = false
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

        const opening = f.phase === 1 && (!seen.includes('seam') || a?.id === 'seam')
        if (f.shelter) window.shield = true
        if (a?.id === 'seam' && a.fired < 2 && !a.reflected) {
          const p = a.marks[0][0]
          const shift = a.fired ? 0.56 * -a.bank : 2.69
          x = p.x + p.c * shift - f.x
          z = p.z - p.s * shift - f.z
          stop = 0.18
        } else if (a?.ultimate && a.fired < a.beats.length) {
          const p = a.marks[a.fired][0]
          if (a.id === 'dirge') {
            const sign = a.t < 1.94 || a.t >= 5.04 ? 0 : 4.3
            x = p.x + sign * p.c - f.x
            z = p.z - sign * p.s - f.z
          } else if (a.id === 'vespers') {
            const theta = a.yaw + Math.PI / 6 + 0.82 * Math.max(0, Math.min(a.beats[3], a.t) - a.beats[0])
            const radius = a.fired === 4 ? 4.35 : a.fired === 5 ? 9.64 : 8.1
            x = radius * Math.sin(theta) - f.x
            z = radius * Math.cos(theta) - f.z
          } else if (a.id === 'witness') {
            x = p.s * 7 - f.x
            z = p.c * 7 - f.z
          } else {
            const u = a.fired < 2 ? Math.sign(p.x * p.c - p.z * p.s) * 2.52 : 0
            x = p.c * u + 3.9 * p.s - f.x
            z = -p.s * u + 3.9 * p.c - f.z
          }
          stop = 0.34
        } else if (a?.id === 'trace' && a.t < 2.6) {
          if (a.t < 1.51) {
            x = g.z - 0.42 * g.x
            z = -g.x - 0.42 * g.z
          } else {
            x = -g.x
            z = -g.z
            if (g.distance < 2.29) {
              x = g.z
              z = -g.x
            }
          }
          stop = 0
          if (a.t > 2.36 && !g.cd.dash) tap('Space')
        } else if (opening) {
          const waitForHit = a?.beats[a.fired] - a?.t
          if (!g.cd.dash && waitForHit > 0 && waitForHit < 0.147) tap('Space')
          if (a?.id === 'maw' && !a.fired) {
            x = g.x
            z = g.z
            stop = g.distance < 5.32 ? 0.1 : 100
          } else if (a?.id === 'hex' || a?.id === 'flockfall') {
            x = g.z - 0.33 * g.x
            z = -g.x - 0.33 * g.z
            stop = 0
          } else stop = 5.13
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
    await page.waitForFunction(() => ['won', 'lost'].includes(qa.g.field.state), null, {
      timeout: hard ? 245000 : 148000,
    })
    await wait(2950)
    console.log(await page.evaluate(() => [window.seen, window.shield, qa.g.total]))
  }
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
    hard ? dir + '/metrics.json' : 'work/record/veyra/metrics.json',
    JSON.stringify(metrics, null, 2),
  )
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
