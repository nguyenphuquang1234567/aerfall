import fs from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const kingdom = !!process.env.KINGDOM
const box = !!process.env.MUSICBOX
const masque = !!process.env.MASQUE
const needles = masque || !!process.env.NEEDLES
const short = kingdom || needles || box || !!process.env.THREADCUT
const touch = short && !!process.env.TOUCH
const revision =
  (kingdom
    ? 'kingdom'
    : masque
      ? 'masque'
      : needles
        ? process.env.BASELINE
          ? 'before-needles'
          : 'needles'
        : box
          ? process.env.BASELINE
            ? 'before-box'
            : 'musicbox'
          : 'carmine') + (touch ? '-mobile' : '')
const dir = 'work/record/kurome/' + (short ? revision + '-take' : 'take')
fs.mkdirSync(dir, { recursive: true })
try {
  const errors = []
  const page = await b.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    hasTouch: touch,
    isMobile: touch,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&style=nightbloom')
  await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
  if (touch)
    await page.evaluate(() => {
      qa.cam.reduce(true)
      qa.pipe.reduce(true)
      qa.pipe.bloom.value = 0
    })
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
  await wait(600)
  if (touch) await page.tap('#enter-rift')
  else await key('Enter')
  if (touch) await page.tap('#skip-rift')
  else if (short) await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  // Showcase each attack in simulation time. Choose the director's next
  // action and a movement input only; leave the animation and SFX clocks live.
  await page.evaluate(
    async ([short, box, kingdom]) => {
      const { pilot } = await import('/qa/kurome/pilot.mjs')
      const { g } = qa,
        f = g.field,
        play = g.tick.bind(g)
      const order = kingdom
        ? ['kingdom']
        : box
          ? ['phantom', 'ball', 'kingdom']
          : short
            ? ['tailor', 'trace', 'kingdom']
            : ['heir', 'tailor', 'trace', 'phantom', 'ball', 'kingdom']
      if (kingdom) {
        f.cast = null
        f.leap = null
        f.phase = 2
        f.move(g, 0, 0)
        g.z = f.z = 4.8
        g.x = f.x = 1.45
      }
      f.idle = 0.23
      g.tick = (dt, ...args) => {
        if (!f.cast && !f.flightPlan && f.idle < 0.12 && f.state === 'duel') {
          const id = order.shift()
          if (!id) {
            window.done = true
            return play(dt, ...args)
          }
          if (short && id === 'kingdom') f.phase = 2
          if (id === 'ball' || id === 'kingdom') {
            g.hp = g.gateHP
            f.idle = 0
          } else f.conduct(g, id)
        }
        // During recording, run across the stage long enough to leave several
        // distinct poses, then step past the final pin before returning.
        if (box && f.cast?.id === 'phantom' && f.cast.t < 1.94) return play(dt, 0, 0)
        if (short && f.cast?.id === 'trace' && f.cast.t < 2.4) {
          const x = f.cast.marks[0]?.x ?? f.x
          return play(dt, x < 0 ? 1 : -1, 0)
        }
        return play(dt, ...pilot(g, false))
      }
    },
    [short, box, kingdom],
  )
  await page.waitForFunction(() => window.done || qa.g.field.result > 0, null, { timeout: 102000 })
  await wait(200)
  console.log(await page.evaluate(() => [qa.g.field.state, qa.g.field.life, qa.pipe.stats]))
  await session.send('Page.stopScreencast')
  const { begin, total, context } = await page.evaluate(() => ({
    begin: window.begin,
    total: qa.g.total,
    context: qa.sfx.ctx.currentTime,
  }))
  const sound = await page.evaluate(() => window.finish())
  const metrics = await page.evaluate(() => window.metrics)
  if (errors.length) throw Error(errors.join('\n'))
  if (!metrics.kingdom || metrics.kingdom.frames < 60) throw Error('Did not reach finale')
  fs.writeFileSync(
    short ? 'qa/kurome/' + revision + '-metrics.json' : 'qa/kurome/metrics.json',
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
