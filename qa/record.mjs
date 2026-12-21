import { clear as fulmenClear } from './fulmen/clear.mjs'
import { play as fulmenPlay } from './fulmen/live.mjs'
import { play as velaPlay, duel as velaDuel, expedition as velaField, clearRift } from './vela/live.mjs'
import { play as kasanePlay, duel } from './kasane/live.mjs'
import { play as aporiaPlay } from './aporia/live.mjs'
import fs from 'node:fs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const stormClear = process.argv.includes('--fulmen-clear')
const stormDuel = stormClear || process.argv.includes('--fulmen-duel')
const stormFinal = process.argv.includes('--fulmen-finale')
const stormRun = process.argv.includes('--fulmen-run')
const hammer = stormRun || stormDuel || stormFinal || process.argv.includes('--fulmen')
const fullRift = process.argv.includes('--vela-clear')
const bowFight = fullRift || process.argv.includes('--vela-duel')
const bowRun = process.argv.includes('--vela-run')
const bowField = bowRun || process.argv.includes('--vela-field')
const finale = process.argv.includes('--vela-finale')
const bow = finale || bowField || bowFight || process.argv.includes('--vela')
const fight = process.argv.includes('--kasane-duel')
const twin = fight || process.argv.includes('--kasane')
const cinder = process.argv.includes('--cindermaw')
const staffVfx = process.argv.includes('--aporia-vfx')
const staff = staffVfx || process.argv.includes('--aporia')
const portrait = (hammer || bow || staffVfx) && process.argv.includes('--portrait')
const touch = portrait || ((hammer || staff || twin || bow) && process.argv.includes('--touch'))
const dir = hammer
  ? 'work/record/fulmen/' +
    (stormRun ? 'stride' : stormClear ? 'clear' : stormDuel ? 'duel' : stormFinal ? 'finale' : 'film') +
    (portrait ? '-portrait' : touch ? '-touch' : process.env.NOBLOOM ? '-ink' : '')
  : bowField
    ? 'work/record/vela/' + (bowRun ? 'running' : 'field-film')
    : bowFight
      ? 'work/record/vela/' + (fullRift ? 'clear' : 'duel')
      : bow
        ? 'work/record/vela/' +
          (finale
            ? 'finale' + (portrait ? '-portrait' : touch ? '-touch' : process.env.NOBLOOM ? '-ink' : '')
            : portrait
              ? 'portrait-film'
              : touch
                ? 'mobile-film'
                : 'film')
        : twin
          ? 'work/record/kasane/' + (fight ? 'duel' : touch ? 'mobile-film' : 'film')
          : staff
            ? 'work/record/aporia/' +
              (staffVfx ? 'vfx/' : '') +
              (portrait ? 'portrait-film' : touch ? 'mobile-film' : 'film')
            : cinder
              ? 'work/record/cinder/film'
              : 'work/record'
fs.mkdirSync(dir, { recursive: true })
try {
  const page = await b.newPage({
    viewport: portrait
      ? { width: 390, height: 844 }
      : touch
        ? { width: 844, height: 390 }
        : { width: 1280, height: 720 },
    reducedMotion: process.env.QUIET ? 'reduce' : 'no-preference',
    deviceScaleFactor: 1,
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  if (hammer || staff || twin || bow) {
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().includes('GL_INVALID')) errors.push(msg.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(r.url()))
  }
  page.on('pageerror', (e) => console.error(e))
  const viridia = process.argv.includes('--viridia')
  const vesper = process.argv.includes('--vesper')
  const tide = process.argv.includes('--tide')
  await page.goto(
    (process.env.BASE || 'http://127.0.0.1:5177/') +
      (hammer
        ? stormDuel
          ? '?style=fulmen&mode=rift'
          : '?style=fulmen'
        : bowField
          ? '?mode=expeditions&style=vela'
          : bowFight
            ? '?mode=rift&style=vela'
            : bow
              ? '?style=vela'
              : twin
                ? fight
                  ? '?mode=rift&style=kasane'
                  : '?style=kasane'
                : staff
                  ? '?style=aporia'
                  : cinder
                    ? '?style=cindermaw'
                    : viridia
                      ? '?style=viridia'
                      : vesper
                        ? '?style=vesper'
                        : tide
                          ? '?style=tideglass'
                          : '?style=nightbloom'),
  )
  await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
  if (fight || bowFight || stormDuel) {
    await page.click('#enter-rift')
    await page.click('#skip-rift')
    await page.waitForSelector('[data-play=duel]')
  }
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
  const blade = process.argv.includes('--sword')
  if (
    !hammer &&
    !bow &&
    !twin &&
    !staff &&
    !cinder &&
    !viridia &&
    !vesper &&
    !tide &&
    !blade &&
    !process.argv.includes('--running')
  )
    await key('v')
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
    maxHeight: portrait ? 844 : 720,
    everyNthFrame: 1,
  })
  if (stormClear) await fulmenClear(page, dir)
  else if (stormRun) {
    await wait(700)
    for (const [keys, ms] of [['d', 1030], ['ds', 440], ['s', 510], ['', 620], ['a', 1520], ['aw', 510], ['w', 1010], ['', 700], ['d', 610]]) {
      for (const k of keys) await page.keyboard.down(k)
      await wait(ms)
      for (const k of keys) await page.keyboard.up(k)
    }
    await key('j')
    await wait(1100)
  }
  else if (hammer) await fulmenPlay(page, dir, touch, stormFinal, stormDuel)
  else if (finale) {
    await page.evaluate((ink) => {
      if (ink) qa.pipe.bloom.value = 0
      const report = (window.fin = {
        idle: { ...qa.pipe.stats },
        peak: {},
        samples: [],
        sounds: [],
        bad: 0,
      })
      const { sfx } = qa,
        play = sfx.play.bind(sfx)
      sfx.play = (id, ...args) => {
        const voice = play(id, ...args)
        if (id.startsWith('vl_')) {
          if (!voice?.buffer.duration || sfx.ctx.state !== 'running') report.bad++
          report.sounds.push([id, qa.g.action?.t])
        }
        return voice
      }
      function sample() {
        const a = qa.g.action
        if (a?.id === 'r') {
          for (const key of ['fx', 'tris', 'calls', 'geo', 'textures'])
            report.peak[key] = Math.max(report.peak[key] || 0, qa.pipe.stats[key])
          const water = qa.effects.getObjectByName('Vela • Daybreak')
          if (water.visible && water.geometry.drawRange.count > water.geometry.attributes.position.count)
            report.bad++
          report.samples.push([a.t, qa.pipe.stats.fx, water.visible])
        }
        requestAnimationFrame(sample)
      }
      sample()
    }, !!process.env.NOBLOOM)
    await wait(420)
    if (touch) await page.tap('.skill.r')
    else await key('r')
    await page.waitForFunction(() => qa.g.action?.t > 2.83)
    if (touch) {
      const { width, height } = page.viewportSize()
      await page.touchscreen.tap(width * 0.5, height * 0.5)
    } else await key('j')
    await page.waitForFunction(() => qa.g.action?.caught)
    await page.waitForFunction(() => !qa.g.action)
    await wait(560)
    const result = await page.evaluate(() => ({
      ...fin,
      final: { ...qa.pipe.stats },
      hits: qa.g.hits,
      caught: !!qa.g.pin?.caught,
      water: qa.effects.getObjectByName('Vela • Daybreak').visible,
    }))
    fs.writeFileSync(dir + '/run.json', JSON.stringify(result, null, 2))
    if (
      result.hits !== 2 ||
      !result.caught ||
      result.water ||
      result.bad ||
      result.peak.fx > (touch ? 20 : 45)
    )
      throw Error('Vela finale failed')
    console.log(result.idle, result.peak, result.final)
  } else if (bowRun) {
    await wait(390)
    await page.keyboard.down('d')
    await wait(1620)
    await page.keyboard.down('w')
    await wait(520)
    await page.keyboard.up('d')
    await wait(1290)
    await page.keyboard.up('w')
    await wait(440)
    await page.keyboard.down('a')
    await wait(1390)
    await page.keyboard.down('w')
    await wait(780)
    await page.keyboard.up('a')
    await wait(570)
    await page.keyboard.down('j')
    await wait(900)
    await page.keyboard.up('j')
    await wait(1320)
    await page.keyboard.up('w')
    await wait(720)
  } else if (bowField) await velaField(page, dir)
  else if (fullRift) await clearRift(page, dir)
  else if (bowFight) await velaDuel(page, dir)
  else if (fight) await duel(page, dir)
  else if (bow) await velaPlay(page, dir, touch)
  else if (twin) await kasanePlay(page, dir, touch)
  else if (staff) await aporiaPlay(page, dir, touch)
  else if (process.argv.includes('--running')) {
    await wait(380)
    await page.keyboard.down('d')
    await wait(1900)
    await page.keyboard.up('d')
    await wait(490)
    await page.keyboard.down('a')
    await wait(2770)
    await page.keyboard.up('a')
    await wait(450)
    await page.keyboard.down('w')
    await wait(1840)
    await page.keyboard.up('w')
    await wait(530)
  } else if (cinder) {
    const done = () => page.waitForFunction(() => !qa.g.action)
    const cast = async (k) => {
      await key(k)
      await page.waitForFunction((id) => qa.g.action?.id === id, k, { timeout: 1700 })
      await done()
    }
    await wait(780)
    await cast('q')
    await page.keyboard.down('j')
    await page.waitForFunction(() => qa.g.action?.id === 'c')
    await page.keyboard.up('j')
    await done()
    await page.keyboard.down('s')
    await wait(70)
    await key('Space')
    await wait(190)
    await page.keyboard.up('s')
    await done()
    for (const k of ['e', 'f', 'r']) {
      await wait(260)
      await cast(k)
    }
    await wait(1100)
  } else {
    if (blade) {
      await wait(620)
      await key('v')
      await wait(605)
      await key('v')
      await wait(605)
      await key('v')
      await wait(605)
      await key('v')
      await wait(605)
      await key('v')
      await wait(880)
    } else await wait(1150)
    await page.keyboard.down('w')
    await wait(viridia || tide || vesper ? 214 : 300)
    await page.keyboard.up('w')
    await page.mouse.move(605, 397)
    await page.mouse.down()
    await wait(blade ? 1390 : 1280)
    await page.mouse.up()
    const done = () => page.waitForFunction(() => !qa.g.action)
    await done()
    await page.keyboard.down(viridia || tide || vesper ? 'a' : 's')
    await wait(150)
    await key('Space')
    await wait(270)
    await page.keyboard.up(viridia || tide || vesper ? 'a' : 's')
    await done()
    await wait(160)
    for (let k of ['q', 'e', 'f', 'r']) {
      await key(k)
      await wait(100)
      await done()
      await wait(k === 'r' ? 1800 : viridia || tide || vesper ? 525 : blade ? 520 : 250)
      if (blade && k === 'q') {
        await page.keyboard.down('s')
        await wait(407)
        await page.keyboard.up('s')
        await wait(245)
      }
    }
  }
  await session.send('Page.stopScreencast')
  if (errors.length) throw Error(errors.join('\n'))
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
