// Live, unpaused run from the practice link. No scripted HP, clock or camera edits.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
const flag = (k) => process.argv.includes('--' + k)
const portrait = flag('portrait'),
  touch = flag('touch') || portrait,
  hard = flag('hard'),
  offline = flag('offline')
const hit = touch || offline || flag('hit'),
  reduced = flag('reduced')
const take = offline ? 'offline' : portrait ? 'portrait' : touch ? 'touch' : hit ? 'hit' : 'play'
const dir = 'work/record/rift/bow/' + take
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const viewport = portrait
    ? { width: 390, height: 844 }
    : touch
      ? { width: 844, height: 390 }
      : { width: 1280, height: 720 }
  const page = await browser.newPage({
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    hasTouch: touch,
    isMobile: touch,
    viewport,
    deviceScaleFactor: 1,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  if (offline) await page.context().setOffline(true)
  const url = offline
    ? pathToFileURL('Aerfall-Ilyra.html').href
    : 'http://127.0.0.1:5177/?mode=rift&opening=one-last-bow'
  await page.goto(url)
  await page.waitForSelector('#enter-rift')
  await page.waitForSelector('#load', { state: 'detached' })
  if (hard) await page.click('#hard')
  await page.waitForFunction(() => document.querySelector('#risk')?.textContent.includes('One Last Bow'))
  const life = hit ? (hard ? 5484 : 8520) : 18640
  const expected = life.toLocaleString('en-US') + ' / 18,640'
  if (offline) {
    assert.equal(await page.evaluate(() => !!window.qa), false)
    await page.locator('#enter-rift')[touch ? 'tap' : 'click']()
    await page.waitForSelector('[data-play=duel]')
    await page.waitForFunction(
      () => document.querySelector('#instruction.active b')?.textContent === 'One Last Bow',
    )
    await page.waitForTimeout(1480)
    await page.screenshot({ path: dir + '/' + (touch ? 'touch' : 'desktop') + '.png' })
    await page.waitForFunction((s) => document.querySelector('.points').textContent === s, expected)
    await page.waitForFunction(
      () =>
        !document.querySelector('#hud.salute') &&
        document.querySelector('#instruction b').textContent === 'Interlude',
    )
    console.log(page.url(), viewport, expected, errors)
  } else {
    const frames = [],
      session = await page.context().newCDPSession(page)
    session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
      const name = frames.length + '.jpg'
      frames.push({ ts: metadata.timestamp, name })
      writeFileSync(dir + '/' + name, Buffer.from(data, 'base64'))
    })
    await page.mouse.click(8, Math.round(viewport.height * 0.7))
    await page.evaluate(async (reduced) => {
      const { sfx, pipe } = qa
      if (reduced) pipe.bloom.value = 0
      await sfx.ctx.resume()
      sfx.unlock()
      const dest = sfx.ctx.createMediaStreamDestination()
      sfx.output.connect(dest)
      const chunks = [],
        rec = new MediaRecorder(dest.stream, {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: 192000,
        })
      rec.ondataavailable = (e) => chunks.push(e.data)
      const log = { cues: [], shots: {}, hp: [], peak: { calls: 0, fx: 0, tris: 0 }, frames: 0, skip: 0 }
      window.report = log
      const play = sfx.play.bind(sfx)
      sfx.play = (k, ...args) => {
        const src = play(k, ...args)
        if (k.startsWith('il_'))
          log.cues.push([
            k,
            qa.g.field.cast?.t,
            Date.now() / 1000 - log.begin,
            src?.buffer?.numberOfChannels,
            args[4] || 0,
          ])
        return src
      }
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
      log.begin = Date.now() / 1000
      let prev = 0
      function sample() {
        const f = qa.g.field,
          a = f.cast
        if (a?.id === 'lastBow') {
          const t = Date.now() / 1000 - log.begin
          const shot =
            !qa.cam.reduced && f.cueing
              ? 'pickup'
              : !qa.cam.reduced && f.curtainCall
                ? 'bow'
                : a.t >= 9.19
                  ? 'release'
                  : 'fight'
          log.shots[shot] ??= t
          if (log.hp.at(-1)?.[1] !== f.life) log.hp.push([a.t, f.life])
          if (prev) log.skip = Math.max(log.skip, t - prev)
          log.frames++
          prev = t
          for (const key in log.peak) log.peak[key] = Math.max(log.peak[key], pipe.stats[key])
        }
        requestAnimationFrame(sample)
      }
      sample()
    }, reduced)
    await session.send('Page.startScreencast', { format: 'jpeg', quality: 93, everyNthFrame: 1 })
    if (touch) await page.tap('#enter-rift')
    else await page.keyboard.press('Enter')
    const until = (t) =>
      page.waitForFunction((t) => qa.g.field.cast?.id === 'lastBow' && qa.g.field.cast.t >= t, t)
    await until(0.1)
    if (!hit) {
      for (const [k, start, end] of [
        ['d', 2.73, 3.36],
        ['a', 4.24, 4.9],
        ['a', 5.89, 7.14],
      ]) {
        await until(start)
        await page.keyboard.down(k)
        await until(end)
        await page.keyboard.up(k)
      }
    }
    await until(9.8)
    await page.waitForFunction(() => !qa.g.field.cast)
    await page.waitForTimeout(410)
    await session.send('Page.stopScreencast')
    const report = await page.evaluate(() => ({
      ...window.report,
      life: qa.g.field.life,
      phase: qa.g.field.phase,
      touched: qa.pipe.touch,
      reduced: qa.cam.reduced,
      story: !!qa.sfx.story,
      gl: document.querySelector('#game').getContext('webgl2').getError(),
    }))
    writeFileSync(dir + '/mix.webm', Buffer.from(await page.evaluate(() => window.finish()), 'base64'))
    const offset = frames[0].ts - report.begin
    Object.assign(report, {
      offset,
      videoFrames: frames.length,
      duration: frames.at(-1).ts - frames[0].ts,
      errors,
    })
    console.log(report)
    writeFileSync(dir + '/report.json', JSON.stringify(report, null, 2))
    writeFileSync(
      dir + '/list.txt',
      frames
        .map(
          ({ name, ts }, i) =>
            "file '" +
            name +
            "'\noption framerate 60\nduration " +
            Math.max(0.001, (frames[i + 1]?.ts || ts + 0.01667) - ts).toFixed(6),
        )
        .join('\n'),
    )
    const out = hit ? dir + '/capture.mp4' : 'Aerfall-Ilyra-One-Last-Bow.mp4'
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
      String(Math.max(0, offset)),
      '-i',
      dir + '/mix.webm',
      '-vf',
      'fps=60,format=yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '4',
      '-preset',
      'fast',
      '-crf',
      '17',
      '-maxrate',
      '15M',
      '-bufsize',
      '21M',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      '-shortest',
      out,
    ])
    assert.equal(report.phase, 3)
    assert.equal(report.touched, touch)
    assert.equal(report.reduced, reduced)
    assert.equal(report.gl, 0)
    assert.ok(!report.story)
    if (reduced) assert.ok(!report.shots.bow && !report.shots.pickup)
    else assert.ok(report.shots.bow > report.shots.fight)
    assert.ok(report.cues.every((c) => c[3] === 2))
    assert.equal(report.cues.filter((c) => !c[4]).length, 13)
    assert.equal(report.life, life)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
