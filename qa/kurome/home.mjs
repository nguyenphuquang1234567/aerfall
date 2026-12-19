// node qa/kurome/home.mjs with Vite on 5177. The director selects the
// same normal twice. Input, frame times, hitstop and the audio bus stay live.
import { chromium } from 'playwright'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { clips } from '../../src/kurome/home.js'
const touch = !!process.env.TOUCH
const dir = 'work/record/home/' + (touch ? 'touch' : 'play')
const file = 'Aerfall-Kurome-Stay-With-Me' + (touch ? '-Touch' : '') + '.mp4'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1366, height: 768 },
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = [],
    frames = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const c = await page.context().newCDPSession(page)
  c.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    c.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const name = frames.length + '.jpg'
    frames.push({ name, ts: metadata.timestamp })
    fs.writeFileSync(dir + '/' + name, Buffer.from(data, 'base64'))
  })
  await page.goto(
    'http://127.0.0.1:5177/?mode=kurome&style=nightbloom&difficulty=' + (touch ? 'hard' : 'normal'),
  )
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(
    async ([touch, clips]) => {
      await qa.sfx.ready
      for (const key of clips) if (!qa.sfx.buffers['kn_' + key]?.duration) throw Error('Missing ' + key)
      if (touch) {
        qa.cam.reduce(true)
        qa.pipe.reduce(true)
        qa.pipe.bloom.value = 0
      }
    },
    [touch, clips],
  )
  const tap = (s) => (touch ? page.tap(s) : page.click(s))
  await tap('#enter-rift')
  await tap('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  await page.evaluate(() => {
    const { g, sfx, pipe } = qa,
      f = g.field
    f.idle = 30
    if (sfx.ctx.state !== 'running') throw Error(sfx.ctx.state)
    const out = sfx.ctx.createMediaStreamDestination()
    sfx.output.connect(out)
    const data = []
    const rec = new MediaRecorder(out.stream, {
      mimeType: 'audio/webm;codecs=opus',
      audioBitsPerSecond: 192000,
    })
    rec.ondataavailable = (e) => data.push(e.data)
    window.stats = { calls: 0, fx: 0, tris: 0, frames: 0, beats: [], cues: [], runs: [] }
    const play = sfx.play.bind(sfx)
    sfx.play = (id, ...args) => {
      if (id.startsWith('kn_sw_')) stats.cues.push([id, +f.cast.t.toFixed(3)])
      return play(id, ...args)
    }
    function meter() {
      if (f.cast?.id === 'tailor') {
        stats.frames++
        stats.calls = Math.max(stats.calls, pipe.stats.calls)
        stats.fx = Math.max(stats.fx, pipe.stats.fx)
        stats.tris = Math.max(stats.tris, pipe.stats.tris)
        if (f.cast.fired > stats.runs.at(-1).fired) {
          stats.runs.at(-1).fired = f.cast.fired
          stats.beats.push([f.cast.t, f.life, performance.timeOrigin + performance.now()])
        }
      } else stats.idle = { ...pipe.stats }
      requestAnimationFrame(meter)
    }
    meter()
    window.take = () => {
      if (f.cast) throw Error(f.cast.id)
      f.conduct(g, 'tailor')
      window.a = f.cast
      stats.runs.push({ fired: 0, life: f.life, start: Date.now(), kit: g.kit })
    }
    window.finish = () =>
      new Promise((resolve) => {
        rec.onstop = () => {
          const file = new FileReader()
          file.onload = () => resolve({ audio: file.result.split(',')[1], stats })
          file.readAsDataURL(new Blob(data))
        }
        rec.stop()
      })
    rec.start()
    stats.begin = Date.now() / 1000
  })
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 })
  await page.waitForTimeout(410)
  const at = (t) => page.waitForFunction((v) => a.t >= v, t, { timeout: 7500 })
  const stick = await page.locator('.stick').boundingBox()
  async function move(key) {
    if (!touch) return page.keyboard.down(key)
    const x = stick.x + stick.width * 0.5,
      y = stick.y + stick.height * 0.5
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: x + (key === 's' ? 0 : key === 'd' ? 1 : -1) * stick.width * 0.43,
          y: y + (key === 's' ? stick.height * 0.43 : 0),
        },
      ],
    })
  }
  const stop = (key) =>
    touch
      ? c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      : page.keyboard.up(key)
  for (const counter of [false, true]) {
    await page.evaluate(() => take())
    if (counter) {
      await at(0.812)
      await move('s')
      await at(1.278)
      await stop('s')
      await at(2.168)
      const dir = await page.evaluate(() => (a.marks[1].hx > qa.g.field.x ? 'd' : 'a'))
      await move(dir)
      await page.waitForFunction(() => qa.g.field.hint.startsWith('Attack now') || a.t > 2.95)
      await stop(dir)
      if (touch) await page.tap('[data-move="attack"]')
      else await page.keyboard.press('j')
    }
    await page.waitForFunction(() => !qa.g.field.cast, null, { timeout: 9000 })
    const run = await page.evaluate(() => {
      const f = qa.g.field
      f.idle = 30
      return Object.assign(stats.runs.at(-1), {
        lost: stats.runs.at(-1).life - f.life,
        severed: a.severed || 0,
        poise: f.poise,
        end: Date.now(),
      })
    })
    console.log(run)
    assert.equal(run.lost, counter ? 0 : touch ? 9113 : 7010)
    assert.equal(run.severed > 0, counter)
    await page.waitForTimeout(370)
  }
  await c.send('Page.stopScreencast')
  const { audio, stats } = await page.evaluate(() => finish())
  stats.captured = frames.length
  console.log(stats)
  assert.ok(stats.frames > 150 && frames.length > 125)
  assert.ok(
    stats.cues.some(([k]) => k === 'kn_sw_stay') && stats.cues.some(([k]) => k === 'kn_sw_welcome'),
  )
  assert.equal(stats.cues.filter(([k]) => k === 'kn_sw_shut').length, 1)
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + '/audio.webm', Buffer.from(audio, 'base64'))
  fs.writeFileSync(dir + '/stats.json', JSON.stringify(stats, null, 2))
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
  const offset = Math.max(0, frames[0].ts - stats.begin)
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-nostdin',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    dir + '/list.txt',
    '-ss',
    String(offset),
    '-i',
    dir + '/audio.webm',
    '-vf',
    'fps=60',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    '-shortest',
    file,
  ])
  await page.keyboard.press('p')
  await page.waitForFunction(() => qa.state.paused && qa.sfx.ctx.state === 'suspended')
  await tap('#resume')
  await page.keyboard.press('m')
  assert.ok(await page.evaluate(() => qa.sfx.muted))
  await page.keyboard.press('m')
  await page.evaluate(() => take())
  await at(0.91)
  await page.evaluate(() => {
    qa.g.field.poise = 0
  })
  await page.waitForFunction(() => qa.g.field.open > 0)
  assert.ok(
    await page.evaluate(
      () =>
        !qa.scene.getObjectByName('Stay With Me').visible &&
        !qa.effects.getObjectByName('Stay With Me • ink').visible,
    ),
  )
  await page.keyboard.press('p')
  await tap('#reset')
  await page.waitForFunction(() => qa.g.field.state === 'ready')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
