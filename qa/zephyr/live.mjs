// Real rAF and user input, the game canvas plus the actual output bus. Never
// freeze a frame or advance the simulation from the capture harness.
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { contacts } from '../../src/zephyr/moves.js'
const {
  TAKE = 'live',
  TOUCH,
  QUIET,
  NOBLOOM,
  BARE,
  NOFILM,
  MODE = 'training',
  BASE = 'http://127.0.0.1:5367/',
  SOLO,
  LINK,
  CALLDOWN,
  HD,
} = process.env
const out = 'work/record/zephyr/' + TAKE
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-precise-memory-info'],
})
try {
  const errors = []
  const page = await browser.newPage({
    viewport: TOUCH
      ? { width: 844, height: 390 }
      : HD
        ? { width: 1920, height: 1080 }
        : { width: 1440, height: 810 },
    isMobile: !!TOUCH,
    hasTouch: !!TOUCH,
    reducedMotion: QUIET ? 'reduce' : 'no-preference',
  })
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 500))
  })
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  const file = out + '/capture.webm'
  if (!NOFILM) fs.writeFileSync(file, '')
  await page.exposeFunction('writeVideo', (b) => fs.appendFileSync(file, Buffer.from(b, 'base64')))
  await page.goto(BASE + '?style=zephyr&qa&mode=' + MODE + (BARE ? '&noFX' : ''))
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const snap = (tag) => page.screenshot({ path: out + '/' + tag + '.jpg', quality: 92 })
  if (MODE !== 'training' && MODE !== 'expeditions') {
    await snap('menu')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(240)
    await page.keyboard.press('Space')
    await page.waitForFunction(() => qa.g.field.state === 'duel')
  }
  await page.keyboard.press('Tab')
  await page.waitForFunction(() => qa.sfx.ctx.state === 'running' && qa.sfx.ctx.currentTime > 0.2)
  if (NOBLOOM) await page.evaluate(() => (qa.pipe.bloom.value = 0))
  await page.waitForTimeout(435)
  await snap('idle')
  await page.evaluate((film) => {
    const { pipe, sfx, g, hero, camera } = qa
    const result = (window.result = {
      kit: g.kit,
      phone: pipe.touch,
      reduced: pipe.reduced,
      bloom: pipe.bloom.value,
      bare: g.bare,
      phases: {},
      hits: [],
      starts: [],
      cues: [],
      bad: 0,
      frameTimes: [],
      idle: { ...pipe.stats },
      at: performance.now(),
      gripError: 0,
      maxBody: 0,
    })
    const emit = g.emit,
      play = sfx.play.bind(sfx)
    g.emit = (ev, d) => {
      if (ev === 'start') result.starts.push([d.id, g.time, performance.now() - result.at])
      if (ev === 'hit')
        result.hits.push([d.a.id, d.i, +d.a.t.toFixed(4), d.power, performance.now() - result.at])
      emit(ev, d)
    }
    sfx.play = (name, ...args) => {
      const voice = play(name, ...args)
      if (name.startsWith('zk_')) {
        result.cues.push([name, g.action?.t, sfx.ctx.currentTime, g.action?.id])
        if (!voice?.buffer || sfx.ctx.state !== 'running') result.bad++
      }
      return voice
    }
    if (film) {
      const dst = sfx.ctx.createMediaStreamDestination()
      sfx.output.connect(dst)
      const stream = document.querySelector('#game').captureStream(60)
      stream.addTrack(dst.stream.getAudioTracks()[0])
      const recorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9,opus',
        videoBitsPerSecond: 21000000,
        audioBitsPerSecond: 192000,
      })
      let chain = Promise.resolve()
      recorder.ondataavailable = (e) => {
        chain = chain.then(async () => {
          const bytes = new Uint8Array(await e.data.arrayBuffer())
          let s = ''
          for (let i = 0; i < bytes.length; i += 16384)
            s += String.fromCharCode(...bytes.subarray(i, i + 16384))
          await window.writeVideo(btoa(s))
        })
      }
      window.stopFilm = () =>
        new Promise((resolve) => {
          recorder.onstop = () => chain.then(resolve)
          recorder.stop()
        })
      recorder.start(700)
    }
    let before = 0
    const v = hero.glass.grip.clone()
    function sample(t) {
      if (before) result.frameTimes.push(t - before)
      before = t
      const key = g.action?.id ?? 'rest'
      const peak = (result.phases[key] ??= {})
      for (const name of ['calls', 'fx', 'geo', 'textures', 'tris'])
        peak[name] = Math.max(peak[name] || 0, pipe.stats[name])
      if (g.action) {
        if (hero.glass.blade.visible) {
          hero.twin.right.socket.getWorldPosition(v)
          result.gripError = Math.max(result.gripError, v.distanceTo(hero.glass.grip))
        }
        for (const name of ['Head', 'LeftFoot', 'RightFoot', 'Hips']) {
          hero.nodes[name].getWorldPosition(v).project(camera)
          if (!Number.isFinite(v.x + v.y)) result.bad++
          const closeup =
            key === 'r' && !pipe.reduced && !g.bare && g.action.t * 60 >= 12 && g.action.t * 60 < 116
          if (!closeup && Math.max(Math.abs(v.x), Math.abs(v.y)) > result.maxBody) {
            result.maxBody = Math.max(Math.abs(v.x), Math.abs(v.y))
            result.worst = [key, g.action.t, name, v.x, v.y]
          }
        }
      }
      window.raf = requestAnimationFrame(sample)
    }
    window.raf = requestAnimationFrame(sample)
  }, !NOFILM)
  const wait = (n) => page.waitForTimeout(n)
  const until = (id, t = 0) =>
    page.waitForFunction(
      ([id, t]) => (id ? qa.g.action?.id === id && qa.g.action.t >= t : !qa.g.action),
      [id, t],
      { timeout: 12000 },
    )
  const fire = (k) => (TOUCH ? page.tap('.skill.' + k) : page.keyboard.press(k))
  await wait(460)
  if (!SOLO) {
    if (!TOUCH) {
      await page.keyboard.down('j')
      await until('c', LINK ? 0.84 : 0.58)
      await page.keyboard.up('j')
      if (!LINK) await until(null)
    }
    await fire('q')
    await until('q', LINK ? 0.89 : 1.16)
    await fire('e')
    if (CALLDOWN) {
      await until('e', 1)
      await fire('e')
      await page.waitForFunction(() => qa.g.action?.called, null, { timeout: 600 })
    }
    await until('e', LINK ? 1.92 : 2.24)
    await fire('f')
    await until('f', LINK ? 4.08 : 4.31)
    if (!LINK) {
      await until(null)
      await wait(255)
    }
  }
  await fire('r')
  await until('r', 4.1)
  await until(null)
  // Include idle frames to catch any water that survives the handoff.
  await wait(2070)
  const report = await page.evaluate(async () => {
    cancelAnimationFrame(raf)
    result.final = { ...qa.pipe.stats, damage: qa.g.total }
    result.duration = performance.now() - result.at
    await window.stopFilm?.()
    return result
  })
  const frames = report.frameTimes.sort((a, b) => a - b)
  report.fps = (1000 * frames.length) / frames.reduce((s, x) => s + x, 0)
  report.p95 = frames[Math.floor(0.95 * frames.length)]
  report.errors = errors
  fs.writeFileSync(out + '/report.json', JSON.stringify(report, null, 2))
  console.log(
    TAKE,
    report.starts.map((x) => x[0]),
    report.hits.length,
    report.cues.length,
    report.bad,
    report.fps,
    report.worst,
    report.gripError,
    report.phases.r,
    report.final,
    errors.slice(0, 2),
  )
  if (!NOFILM)
    execFileSync(process.env.FFMPEG || 'ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-i',
      file,
      '-c:v',
      'libx264',
      '-threads',
      '5',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-fps_mode',
      'vfr',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      out + '/live.mp4',
    ])
  assert.equal(report.kit, 'zephyr')
  assert.ok(report.gripError < 0.001)
  assert.equal(report.bad, 0)
  assert.equal(errors.length, 0)
  assert.ok(report.cues.some((c) => c[0] === 'zk_thunder'))
  // The wing fold uses its own zk_sea_guard. Check the E trigger on its action.
  if (CALLDOWN)
    assert.equal(report.cues.filter(([key, , , id]) => key === 'zk_guard' && id === 'e').length, 1)
  assert.ok(report.starts.some((c) => c[0] === 'r'))
  if (MODE === 'training') {
    assert.equal(report.hits.length, SOLO ? 3 : TOUCH ? 23 : 29)
    // Check what reached Sound.play, including any extra impact layered
    // by the main hit handler outside the move table.
    const impacts = new Set(
      Object.values(contacts)
        .flat()
        .map(([key]) => key),
    )
    assert.deepEqual(
      report.cues.filter(([key]) => impacts.has(key)).map(([key, , , id]) => [id, key]),
      report.hits.map(([id, i]) => [id, contacts[id][i][0]]),
    )
    assert.equal(report.final.fx, 0)
    if (SOLO && !BARE) assert.equal(report.phases.rest.fx, 0, 'water persisted after R')
    if (QUIET || BARE) assert.ok(report.maxBody < 1)
    const peak = Math.max(...Object.values(report.phases).map((phase) => phase.fx))
    if (BARE) assert.equal(peak, 0)
    else assert.ok(peak > 0 && peak <= (TOUCH ? 20 : 45))
  }
} finally {
  await browser.close()
}
