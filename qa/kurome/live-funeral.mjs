import { strikes, music } from '../../src/kurome/moth.js'
// Capture real RAF + the Web Audio master bus. Never pause, step, or splice a cast.
// Run with Vite on 5189. Pass "moth", "moth-hit", "moth-touch", "duet", "touch", "tailor", "trace" or "athy".
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const tag = process.argv[2] || 'duet',
  moth = tag.startsWith('moth'),
  touch = tag === 'touch' || tag === 'moth-touch',
  athy = tag === 'athy'
const dir = 'work/record/funeral/live-' + tag
const file = {
  moth: 'Kurome-Deaths-Head-Silk',
  'moth-hit': 'Kurome-Deaths-Head-Silk-Hit',
  'moth-touch': 'Kurome-Deaths-Head-Silk-Touch',
  athy: 'Athanasia-Liquid',
  duet: 'Kurome-Funeral',
  touch: 'Kurome-Funeral-Touch',
  tailor: 'Kurome-Ivory-Centipede',
  trace: 'Kurome-Room-for-One',
}[tag]
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const frames = [],
  errors = []
try {
  const page = await browser.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error' || e.text().includes('GL_INVALID')) errors.push(e.text().slice(0, 750))
  })
  page.on('response', (r) => {
    if (!r.ok()) errors.push(r.url())
  })
  await page.goto(
    'http://127.0.0.1:5189/?mode=' +
      (athy ? 'athanasia' : 'kurome') +
      '&style=nightbloom&difficulty=hard',
  )
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const session = await page.context().newCDPSession(page)
  session.on('Page.screencastFrame', ({ sessionId, metadata, data }) => {
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const name = frames.length + '.jpg'
    frames.push({ ts: metadata.timestamp, name })
    fs.writeFileSync(dir + '/' + name, Buffer.from(data, 'base64'))
  })
  const press = (s) => (touch ? page.tap(s) : page.click(s))
  await press('#enter-rift')
  await page.evaluate(
    async ([touch, tag, moth]) => {
      const { sfx, g, pipe, cam } = qa,
        f = g.field
      if (touch) {
        pipe.bloom.value = 0
        pipe.reduce(true)
        cam.reduce(true)
      }
      await sfx.ready
      await sfx.ctx.resume()
      const { pilot } = await import('/qa/kurome/pilot.mjs')
      const series = moth ? [] : tag === 'duet' || touch ? ['tailor', 'trace'] : [tag]
      const play = g.tick.bind(g),
        audio = sfx.play.bind(sfx)
      const cues = [],
        samples = [],
        spans = {}
      sfx.play = (k, ...args) => {
        const src = audio(k, ...args)
        if (k.startsWith('kn_mh_') || k.startsWith('kn_fw_') || k === 'at_spray')
          cues.push([k, f.cast?.t ?? f.result, sfx.ctx.currentTime, !!src])
        return src
      }
      let armed = false,
        active = false,
        start = 0,
        last = 0
      g.tick = (dt, ...args) => {
        if (!armed || f.state === 'intro') return play(dt, ...args)
        if (moth && f.cast?.moth) active = true
        if (!moth && f.state === 'duel' && !active) {
          if (!start) {
            start = performance.now()
            f.idle = 20
          }
          if (performance.now() - start > 420) {
            active = true
            if (tag === 'athy') {
              f.phase = 3
              g.damage(g.hp + 1)
            } else f.conduct(g, series.shift())
          }
        }
        if (active && tag !== 'athy' && !f.cast) {
          if (!last) last = performance.now()
          if (!series.length) window.complete = true
          else if (performance.now() - last > 305) {
            f.conduct(g, series.shift())
            last = 0
          }
          f.idle = 1
        }
        if (tag === 'athy' && f.result > 4.56) window.complete = true
        const p = f.current
        let step = [0, 0]
        if (moth && p && tag !== 'moth-hit' && f.cast.t - p.start > 0.2) {
          if (!touch && p.kind === 'pinned') {
            if (p.time - f.cast.t < 0.082 && !g.action) g.press('attack')
          } else step = pilot(g, false)
        } else if (!moth && active && f.cast && (tag === 'duet' || touch)) step = pilot(g, false)
        const elapsed = play(dt, ...step)
        const id = f.cast?.id || f.state
        const now = performance.now()
        const m = (spans[id] ??= { first: now, frames: 0, calls: 0, fx: 0, tris: 0 })
        m.last = now
        m.frames++
        for (const k of ['calls', 'fx', 'tris']) m[k] = Math.max(m[k], pipe.stats[k])
        samples.push([now, id, f.cast?.t ?? f.result, f.x, f.z, f.life, f.cast?.fired, pipe.stats.fx])
        return elapsed
      }
      const dest = sfx.ctx.createMediaStreamDestination()
      const gl = document.querySelector('canvas').getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const device = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
      sfx.output.connect(dest)
      const rec = new MediaRecorder(dest.stream, {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: 192000,
        }),
        chunks = []
      rec.ondataavailable = (e) => chunks.push(e.data)
      window.stopRecord = () =>
        new Promise((resolve) => {
          rec.onstop = async () => {
            const reader = new FileReader()
            reader.onload = () =>
              resolve({
                sound: reader.result.split(',')[1],
                spans,
                cues,
                samples,
                life: f.life,
                parry: f.parry,
                quiet: sfx.quiet,
                device,
                state: f.state,
                begin: window.begin,
              })
            reader.readAsDataURL(new Blob(chunks))
          }
          rec.stop()
        })
      window.startRecord = () => {
        window.begin = Date.now() / 1000
        rec.start()
        armed = true
      }
    },
    [touch, tag, moth],
  )
  await session.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 93,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  })
  await page.evaluate(() => window.startRecord())
  await press('#skip-rift')
  await page.waitForFunction(() => window.complete, null, { timeout: 26000 })
  await page.waitForTimeout(130)
  await session.send('Page.stopScreencast')
  const { sound, begin, ...report } = await page.evaluate(() => window.stopRecord())
  assert.deepEqual(errors, [])
  assert.ok(report.cues.length && report.cues.every((c) => c[3]), JSON.stringify(report.cues))
  if (tag === 'duet' || touch || tag === 'moth') assert.equal(report.life, 18640)
  if (moth) {
    if (tag === 'moth-hit') assert.equal(report.life, 18640 - 1.3 * (2200 + 2510 + 3850))
    if (tag === 'moth') assert.ok(report.parry > 0)
    assert.ok(!report.quiet)
    for (const [at, clip] of [...music, ...strikes.map((row) => [row[0], row[4]])]) {
      const match = report.cues.filter(([k, t]) => k === 'kn_' + clip && t >= at - 1e-6 && t < at + 0.051)
      assert.equal(match.length, 1, JSON.stringify([clip, at, report.cues]))
    }
  }
  assert.ok(athy ? report.state === 'won' : report.state === 'duel')
  fs.writeFileSync(dir + '/audio.webm', Buffer.from(sound, 'base64'))
  fs.writeFileSync(
    dir + '/list.txt',
    frames
      .map(
        ({ ts, name }, i) =>
          "file '" +
          name +
          "'\noption framerate 60\nduration " +
          Math.max(0.001, (frames[i + 1]?.ts ?? ts + 0.017) - ts).toFixed(6),
      )
      .join('\n'),
  )
  const elapsed = frames.at(-1).ts - frames[0].ts,
    offset = frames[0].ts - begin
  Object.assign(report, { elapsed, offset, images: frames.length })
  console.log(tag, report.life, report.spans, elapsed, frames.length, offset)
  fs.writeFileSync(dir + '/report.json', JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
const { offset } = JSON.parse(fs.readFileSync(dir + '/report.json'))
execFileSync('ffmpeg', [
  '-nostdin',
  '-loglevel',
  'error',
  '-y',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  dir + '/list.txt',
  '-itsoffset',
  String(-offset),
  '-i',
  dir + '/audio.webm',
  '-vf',
  'fps=60,format=yuv420p',
  '-c:v',
  'libx264',
  '-threads',
  '5',
  '-crf',
  '16',
  '-preset',
  'veryfast',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-shortest',
  '-movflags',
  '+faststart',
  'Aerfall-' + file + '.mp4',
])
