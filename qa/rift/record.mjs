import fs from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const dir = 'work/record/rift/video'
fs.mkdirSync(dir, { recursive: true })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=rift&style=nightbloom')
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
  const walk = async (k, t) => {
    await page.keyboard.down(k)
    await wait(t)
    await page.keyboard.up(k)
  }
  const done = () => page.waitForFunction(() => !qa.g.action)
  // Staged reel. Lower HP at transitions so a single take shows both ultimates.
  const until = (id, t = 0) =>
    page.waitForFunction(([id, t]) => qa.g.field.cast?.id === id && qa.g.field.cast.t >= t, [id, t], {
      timeout: 30000,
    })
  await wait(1150)
  await key('Enter')
  await until('strings', 0.42)
  await key('Tab')
  await walk('d', 455)
  await walk('w', 374)
  await until('reprise', 0.76)
  await key('Space')
  await wait(530)
  await key('q')
  await until('keys', 0.53)
  await walk('a', 1400)
  await key('v')
  await until('surge', 0.8)
  await wait(550)
  await key('Space')
  await wait(670)
  await page.evaluate(() => {
    qa.g.hp = 74800
    qa.g.field.life = 18640
  })
  await until('cathedral', 0.49)
  await walk('d', 459)
  await until('cathedral', 2.88)
  await walk('a', 473)
  await until('cathedral', 4.12)
  await walk('d', 462)
  await until('cathedral', 6.27)
  await key('v')
  await wait(310)
  await key('e')
  await done()
  await key('r')
  await wait(320)
  await done()
  await page.evaluate(() => {
    qa.g.hp = 37400
    qa.g.field.life = 18640
  })
  await until('eclipse', 0.68)
  await page.evaluate(() => {
    const { g } = qa
    const d = 7 - g.distance
    if (Math.abs(d) > 0.1) {
      const ks = d > 0 ? 'KeyS' : 'KeyW'
      window.dispatchEvent(new KeyboardEvent('keydown', { code: ks }))
      setTimeout(
        () => window.dispatchEvent(new KeyboardEvent('keyup', { code: ks })),
        (1000 * Math.abs(d)) / 5.3,
      )
    }
  })
  await until('eclipse', 6.71)
  await key('v')
  await page.evaluate(() => {
    qa.g.hp = 1650
  })
  await wait(780)
  await key('q')
  await wait(1500)
  await key('e')
  await page.waitForFunction(() => qa.g.field.state === 'won', null, { timeout: 5500 }).catch(() => {})
  await wait(2960)
  console.log(await page.evaluate(() => [qa.g.field.state, qa.g.field.life, qa.pipe.stats]))
  await session.send('Page.stopScreencast')
  const { begin, total, context } = await page.evaluate(() => ({
    begin: window.begin,
    total: qa.g.total,
    context: qa.sfx.ctx.currentTime,
  }))
  const sound = await page.evaluate(() => window.finish())
  const metrics = await page.evaluate(() => window.metrics)
  fs.writeFileSync('work/record/rift/metrics.json', JSON.stringify(metrics, null, 2))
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
