// Record the game's rAF loop and Web Audio bus without pausing or stepping it.
// BASE=http://127.0.0.1:5227/ node qa/skyweaver-thunder.mjs
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { thunder } from '../src/skyweaver/thunder.js'

const {
  BASE = 'http://127.0.0.1:5227/',
  TOUCH,
  NOBLOOM,
  BARE,
  REDUCE,
  TAKE = 'live',
  HD,
  SIDE,
} = process.env
const out = 'work/record/thunder/' + TAKE
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const errors = []
  const page = await browser.newPage({
    viewport: TOUCH
      ? { width: 844, height: 390 }
      : HD
        ? { width: 1920, height: 1080 }
        : { width: 1280, height: 720 },
    hasTouch: !!TOUCH,
    isMobile: !!TOUCH,
    reducedMotion: REDUCE ? 'reduce' : 'no-preference',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 128)))
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID/.test(m.text())) errors.push(m.text().slice(0, 800))
  })
  const file = out + '/live.webm'
  fs.writeFileSync(file, '')
  await page.exposeFunction('saveClip', (b) => fs.appendFileSync(file, Buffer.from(b, 'base64')))
  await page.goto(BASE + '?style=skyweaver' + (BARE ? '&noFX' : ''))
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('i')
  await page.waitForFunction(() => qa.sfx.ctx.state === 'running' && qa.sfx.ctx.currentTime > 0.15)
  if (NOBLOOM) await page.evaluate(() => (qa.pipe.bloom.value = 0))
  if (SIDE)
    await page.evaluate(() => {
      qa.cam.orbit(-116, -13)
      qa.cam.zoom(-165)
    })
  await page.waitForTimeout(360)
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
  await snap('hud')
  await page.evaluate(() => {
    const { g, hero, pipe, sfx } = qa
    const log = (window.log = {
      hits: [],
      cues: [],
      idle: { ...pipe.stats },
      peak: {},
      bad: 0,
      frames: [],
      touch: pipe.touch,
      reduced: pipe.reduced,
      bloom: pipe.bloom.value,
      bare: g.bare,
    })
    const emit = g.emit,
      play = sfx.play.bind(sfx),
      clock = () => sfx.ctx.currentTime - log.start
    g.emit = (e, d) => {
      if (e === 'hit') log.hits.push([+d.a.t.toFixed(4), d.power, clock()])
      emit(e, d)
    }
    sfx.play = (name, ...args) => {
      const voice = play(name, ...args)
      if (name.startsWith('sw_')) {
        log.cues.push([name, +qa.g.action.t.toFixed(4), clock()])
        if (!voice?.buffer || sfx.ctx.state !== 'running') log.bad++
      }
      return voice
    }
    const dst = sfx.ctx.createMediaStreamDestination()
    sfx.output.connect(dst)
    const stream = document.querySelector('#game').captureStream(60)
    stream.addTrack(dst.stream.getAudioTracks()[0])
    const rec = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9,opus',
      videoBitsPerSecond: 24000000,
      audioBitsPerSecond: 192000,
    })
    let chain = Promise.resolve()
    rec.ondataavailable = (e) => {
      chain = chain.then(async () => {
        const a = new Uint8Array(await e.data.arrayBuffer())
        let s = ''
        for (let i = 0; i < a.length; i += 16384) s += String.fromCharCode(...a.subarray(i, i + 16384))
        await window.saveClip(btoa(s))
      })
    }
    window.finish = () =>
      new Promise((resolve) => {
        cancelAnimationFrame(window.monitor)
        log.after = {
          ...pipe.stats,
          weather: pipe.swWeather.x,
          visible: qa.effects.getObjectByName('Thunderweave').visible,
        }
        rec.onstop = () => chain.then(() => resolve(log))
        rec.stop()
      })
    rec.start(800)
    log.start = sfx.ctx.currentTime
    const bones = ['RightHand', 'LeftHand', 'LeftFoot', 'RightFoot', 'Hips']
    function update(time) {
      if (g.action) {
        log.frames.push([time, g.action.t, pipe.stats.fx])
        for (const k of ['calls', 'tris', 'fx', 'textures', 'geo'])
          log.peak[k] = Math.max(pipe.stats[k], log.peak[k] || 0)
        for (const key of bones)
          if (!hero.nodes[key].matrixWorld.elements.every(Number.isFinite)) log.bad++
      }
      window.monitor = requestAnimationFrame(update)
    }
    window.monitor = requestAnimationFrame(update)
  })
  await page.waitForTimeout(370)
  if (TOUCH) await page.tap('.skill.g')
  else await page.keyboard.press('g')
  await page.waitForFunction(() => qa.g.action?.id === 'g')
  await page.waitForFunction(() => !qa.g.action)
  // Include the trailing thunder and a short section of room tone.
  await page.waitForFunction(() => ![...qa.sfx.active].some((src) => src.thunderGain))
  await page.waitForTimeout(340)
  const result = await page.evaluate(() => window.finish())
  result.errors = errors
  const intervals = result.frames
    .slice(1)
    .map(([t], i) => t - result.frames[i][0])
    .sort((a, b) => a - b)
  result.fps = +((1000 * intervals.length) / intervals.reduce((a, b) => a + b, 0)).toFixed(1)
  result.p95 = intervals[Math.floor(intervals.length * 0.95)]
  fs.writeFileSync(out + '/result.json', JSON.stringify(result, null, 2))
  const { frames, ...stats } = result
  console.log(stats)
  assert.deepEqual(errors, [])
  assert.equal(result.bad, 0)
  assert.equal(result.hits.length, thunder.hit.length)
  assert.deepEqual(
    result.cues.map((c) => c[0]),
    thunder.cues.map((c) => c[1]),
  )
  for (let i = 0; i < thunder.hit.length; i++) assert.equal(result.hits[i][0], result.cues[i + 1][1])
  assert.equal(result.after.weather, 0)
  assert.equal(result.after.visible, false)
  assert.equal(result.after.fx, result.idle.fx)
  assert.ok(result.peak.fx - result.idle.fx <= (TOUCH ? 20 : 45))
  if (BARE) assert.equal(result.peak.fx, result.idle.fx)
  // Check the cooldown, pause menu, reset, switch and real keyboard map binding.
  await page.keyboard.press('g')
  assert.equal(await page.evaluate(() => qa.g.action), null)
  await page.keyboard.press('p')
  assert.equal(await page.locator('.panel .row:visible').count(), 5)
  await snap('pause')
  await page.click('#reset')
  await page.keyboard.press('m')
  assert.equal(await page.evaluate(() => qa.sfx.muted), true)
  await page.keyboard.press('m')
  await page.keyboard.press('g')
  await page.waitForFunction(() => qa.g.action?.t > 0.72)
  await page.keyboard.press('Space')
  await page.waitForFunction(() => qa.g.action?.id === 'dash')
  await page.waitForFunction(() => !qa.g.action)
  assert.equal(await page.evaluate(() => qa.g.hits), 1)
  await page.keyboard.press('v')
  await page.waitForSelector('.skill.g', { state: 'hidden' })
  await page.keyboard.press('g')
  assert.equal(await page.evaluate(() => qa.g.action), null)
  if (!TOUCH && !BARE && !REDUCE && !NOBLOOM && !SIDE) {
    await page.goto(BASE + '?mode=expeditions&style=skyweaver')
    await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
    assert.equal(await page.locator('#atlasBtn kbd').textContent(), 'B')
    await page.keyboard.press('b')
    await page.waitForSelector('#atlas:visible')
    await page.keyboard.press('b')
    await page.keyboard.press('g')
    await page.waitForFunction(() => qa.g.action?.id === 'g' && qa.g.action.t > 0.68)
    await snap('field')
    await page.waitForFunction(() => !qa.g.action)
    await page.keyboard.press('v')
    await page.waitForFunction(() => document.querySelector('#atlasBtn kbd').textContent === 'G')
    await page.keyboard.press('g')
    await page.waitForSelector('#atlas:visible')
  }
  assert.deepEqual(errors, [])
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    file,
    '-c:v',
    'libx264',
    '-crf',
    '15',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '224k',
    '-movflags',
    '+faststart',
    out + '/live.mp4',
  ])
} finally {
  await browser.close()
}
