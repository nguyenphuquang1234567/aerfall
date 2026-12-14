import fs from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const creatures = process.argv.includes('--creatures')
const falls = process.argv.includes('--falls')
const dir = falls ? 'work/record/defeat' : creatures ? 'work/record/monsters' : 'work/record/expedition'
fs.mkdirSync(dir, { recursive: true })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=expeditions')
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
  const move = async (x, z, pan = 0) => {
    await done()
    await page.evaluate(
      ([x, z, pan]) => {
        const { g, cam } = qa
        g.field.travel(g, { x, z })
        cam.orbit(pan, 23)
      },
      [x, z, pan],
    )
    await wait(250)
  }
  if (falls) {
    const { recordFalls } = await import('./falls.mjs')
    await recordFalls(page)
  } else if (creatures) {
    const { recordCreatures } = await import('./encounters.mjs')
    await recordCreatures(page)
  } else {
    await wait(620)
    await walk('w', 1640)
    await key('q')
    await wait(280)
    await done()
    await key('e')
    await wait(300)
    await done()
    await key('f')
    await wait(300)
    await done()
    await key('g')
    await wait(1300)
    await key('g')
    await move(-9, 65)
    await wait(680)
    await key('x')
    await wait(4980)
    await move(-73, 46)
    await key('v')
    await wait(540)
    await key('e')
    await wait(400)
    await done()
    await move(-47, -79, -54)
    await key('v')
    await wait(960)
    await key('q')
    await wait(370)
    await done()
    await move(111, 23, 60)
    await key('v')
    await wait(790)
    await key('q')
    await wait(450)
    await done()
    await move(48, -89)
    await key('t')
    await wait(3020)
    await walk('d', 390)
    await key('Space')
    await wait(900)
    await key('Tab')
    await walk('w', 670)
    await key('e')
    await wait(480)
    await done()
    await key('r')
    await wait(840)
    await done()
    await wait(1100)
    console.log(
      await page.evaluate(() => ({
        kills: qa.g.field.kills,
        boss: qa.g.field.boss?.hp,
        life: qa.g.field.life,
        total: qa.g.total,
      })),
    )
  }
  await session.send('Page.stopScreencast')
  const { begin, total, context } = await page.evaluate(() => ({
    begin: window.begin,
    total: qa.g.total,
    context: qa.sfx.ctx.currentTime,
  }))
  const sound = await page.evaluate(() => window.finish())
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
