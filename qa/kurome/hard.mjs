import fs from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const touch = !!process.env.TOUCH
const full = !!process.env.FULL
const sweet = !!process.env.SWEET
const run = sweet && !touch && !!process.env.RUN
const phantom = !!process.env.PHANTOM
const retainers = !!process.env.RETAINERS
const allHits = retainers && !touch && !!process.env.ALL_HITS
const receive = retainers && !touch && !!process.env.CONTACT
const dir =
  'work/record/kurome/' +
  (sweet
    ? run
      ? 'sweet-run'
      : touch
        ? 'sweet-touch'
        : 'sweet-live'
    : phantom
      ? touch
        ? 'phantom-touch'
        : 'phantom-live'
      : retainers
        ? allHits
          ? 'retainers-all'
          : receive
            ? 'retainers-contact'
            : touch
              ? 'retainers-touch'
              : 'retainers-live'
        : full
          ? 'hard-duel'
          : touch
            ? 'hard-touch'
            : 'hard-live')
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
  const mode = (phantom || sweet) && !touch && !run ? 'normal' : 'hard'
  await page.goto('http://127.0.0.1:5177/?mode=kurome&style=nightbloom&difficulty=' + mode)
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
    quality: full ? 84 : 91,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: full ? 2 : 1,
  })
  await wait(600)
  if (touch) await page.tap('#enter-rift')
  else await key('Enter')
  if (touch) await page.tap('#skip-rift')
  else await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  // Showcase each attack in simulation time. Choose the director's next
  // action and a movement input only; leave the animation and SFX clocks live.
  await page.evaluate(
    async ([touch, full, retainers, receive, phantom, sweet, run, allHits]) => {
      const { pilot } = await import('/qa/kurome/pilot.mjs')
      const { g } = qa,
        f = g.field,
        play = g.tick.bind(g)
      const order = sweet
        ? ['heir']
        : phantom
          ? ['phantom']
          : retainers
            ? ['retainers']
            : ['retainers', 'sisters']
      if (g.hard !== (!(phantom || sweet) || touch || run)) throw Error('Incorrect difficulty')
      if (sweet || phantom || (retainers && !touch)) {
        f.ox = 0
        f.oz = 0
        g.x = f.x = 0
        g.z = f.z = 3.25
      }
      if (full) {
        g.tick = (dt) => play(dt, ...pilot(g, true))
        return
      }
      f.idle = 0.23
      g.tick = (dt, ...args) => {
        if (!f.cast && !f.flightPlan && f.idle < 0.12 && f.state === 'duel') {
          const id = order.shift()
          if (!id) {
            window.done = true
            if (allHits && f.life !== 18640 - 11050) throw Error('Incomplete Three Before Me')
            if (retainers && !touch && !allHits && f.clock - f.parry > 1.9) throw Error('Missed parry')
            return play(dt, ...args)
          }
          if (id === 'sisters') {
            f.phase = 2
            f.encore = true
            g.hp = g.gateHP
            f.idle = 0
          } else f.conduct(g, id)
        }
        if (run) return play(dt, f.cast?.id === 'heir' && f.cast.t >= 1.9 && f.cast.t < 5.68 ? 1 : 0, 0)
        if (allHits || ((sweet || phantom) && !touch)) return play(dt, 0, 0)
        if (retainers && !touch && f.current?.kind === 'execute') {
          if (f.current.time - f.cast.t < 0.073 && !g.action) g.press('attack')
          return play(dt, 0, 0)
        }
        // Show the bound ending in the reduced-motion capture.
        if (touch && f.current?.kind === 'filament' && f.current.index === 5) return play(dt, 0, 0)
        if (receive) return play(dt, 0, 0)
        return play(dt, ...pilot(g, false))
      }
    },
    [touch, full, retainers, receive, phantom, sweet, run, allHits],
  )
  await page.waitForFunction(() => window.done || qa.g.field.result > 0, null, {
    timeout: full ? 360000 : 102000,
  })
  await wait(full ? 2600 : retainers ? 470 : 200)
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
  if (full && !(await page.evaluate(() => qa.g.field.state === 'won'))) throw Error('Duel failed')
  if (
    sweet ? !metrics.heir : phantom ? !metrics.phantom : retainers ? !metrics.retainers : !metrics.sisters
  )
    throw Error('Missing cast')
  fs.writeFileSync(dir + '.json', JSON.stringify(metrics, null, 2))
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
