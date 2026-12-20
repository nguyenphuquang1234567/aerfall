import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const mobile = process.argv.includes('touch'),
  record = process.argv.includes('record'),
  raw = process.argv.includes('raw')
const dir = 'work/record/port/' + (mobile ? 'touch' : raw ? 'raw' : record ? 'movie' : 'live') + '/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-webgl'],
})
const page = await browser.newPage({
  viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
  hasTouch: mobile,
  isMobile: mobile,
  deviceScaleFactor: 1,
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error' && errors.length < 8) errors.push(m.text().slice(-1000))
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url().substring(0, 160))
})
const key = (k) => page.keyboard.press(k)
const wait = (n) => page.waitForTimeout(n)
const snap = (id) => page.screenshot({ path: dir + id + '.jpg', quality: 91 })
const frames = []
const session = await page.context().newCDPSession(page)
session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  const name = frames.length + '.jpg'
  frames.push({ at: metadata.timestamp, name })
  fs.writeFileSync(dir + name, Buffer.from(data, 'base64'))
})
try {
  await page.goto(process.env.PORTURL || 'http://127.0.0.1:5189/?mode=sandbox&qa')
  await page.waitForFunction(() => window.port?.city.time > 0.45, null, { timeout: 25000 })
  await page.evaluate((raw) => {
    port.pipe.bloom.enabled = !raw
  }, raw)
  await page.mouse.click(14, 14, { button: 'right' })
  await page.waitForFunction(() => port.audio.ctx.state === 'running')
  await page.evaluate((record) => {
    const g = window.port
    const ctx = g.audio.ctx
    if (record) {
      const out = ctx.createMediaStreamDestination()
      g.audio.output.connect(out)
      const chunks = [],
        rec = new MediaRecorder(out.stream, {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: 192000,
        })
      rec.ondataavailable = (e) => chunks.push(e.data)
      window.stopAudio = () =>
        new Promise((resolve) => {
          rec.onstop = () => {
            const f = new FileReader()
            f.onload = () => resolve(f.result.split(',')[1])
            f.readAsDataURL(new Blob(chunks))
          }
          rec.stop()
        })
      rec.start()
    }
    window.start = Date.now() / 1000
    window.metrics = {}
    const gl = g.pipe.renderer.getContext()
    window.gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    let last = performance.now()
    function measure() {
      const now = performance.now(),
        interval = now - last
      last = now
      if (!g.paused) {
        const stage = g.magic.active?.id || (g.city.broken ? 'aftermath' : 'idle')
        const m = (metrics[stage] ??= {
          start: Date.now() / 1000 - start,
          frames: [],
          calls: 0,
          fx: 0,
          tris: 0,
        })
        m.frames.push(interval)
        m.calls = Math.max(m.calls, g.pipe.stats.calls)
        m.fx = Math.max(m.fx, g.pipe.stats.fx)
        m.tris = Math.max(m.tris, g.pipe.stats.triangles)
      }
      requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
  }, record)
  if (record)
    await session.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 92,
      maxWidth: 1280,
      maxHeight: 720,
      everyNthFrame: 1,
    })
  await wait(record ? 1340 : 780)
  const hold = async (k, n) => {
    await page.keyboard.down(k)
    await wait(n)
    await page.keyboard.up(k)
  }
  const aim = async (yaw, pitch) => {
    const [u, v] = await page.evaluate(() => [port.yaw, port.pitch])
    const n = Math.ceil(Math.max(Math.abs(yaw - u) / 0.9, Math.abs(pitch - v) / 0.55, 1))
    for (let i = 0; i < n; i++) {
      const x = mobile ? 360 : 580,
        y = mobile ? 178 : 300
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + (yaw - u) / 0.004 / n, y + (pitch - v) / 0.0038 / n, {
        steps: record ? 16 : 5,
      })
      await page.mouse.up()
    }
  }
  if (mobile) {
    await page.tap('#rise')
    await wait(300)
    await snap('jump')
    await page.tap('#fly')
    const c = await page.context().newCDPSession(page)
    const touch = async (type, points) =>
      c.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await touch('touchStart', [{ x: 66, y: 301 }])
    await touch('touchMove', [{ x: 66, y: 257 }])
    await wait(640)
    await touch('touchEnd', [])
  } else {
    await page.keyboard.down('w')
    await wait(460)
    await page.keyboard.down('Shift')
    await wait(480)
    await key('Space')
    await wait(328)
    if (!record) await snap('jump')
    await page.keyboard.up('Shift')
    await page.keyboard.up('w')
    await wait(670)
  }
  const cast = async (id, spell) => {
    if (mobile)
      await page
        .locator('.folioPort button')
        .nth(id - 1)
        .tap()
    else await key(String(id))
    await page.waitForFunction((spell) => port.magic.active?.id === spell, spell, { timeout: 3200 })
    if (!record) {
      await page.waitForFunction(() => port.magic.active?.t > port.magic.active?.hit * 0.6)
      await snap(spell + '-wind')
      await page.waitForFunction(
        () => !port.magic.active || port.magic.active.t > port.magic.active.hit + 0.08,
      )
      await snap(spell + '-hit')
    }
    await page.waitForFunction(() => !port.magic.active, null, { timeout: 20000 })
    await wait(150)
    console.log(
      spell,
      await page.evaluate(() => [
        port.city.time,
        port.city.broken,
        port.city.fractures,
        port.city.chain,
        port.city.found,
        port.city.held.length,
      ]),
    )
  }
  await aim(0.95, 0.05)
  await cast(1, 'shear')
  if (!mobile) {
    await key('q')
    await wait(340)
    await snap('held')
    await aim(-0.78, 0.055)
    await wait(390)
    await key('q')
    await wait(670)
    await snap('rush')
    await aim(0.96, 0.083)
  }
  await cast(2, 'gather')
  await aim(-0.86, 0.025)
  await cast(2, 'volley')
  await wait(530)
  await cast(3, 'stitch')
  await wait(record ? 2190 : 250)
  if (!mobile) {
    await key('f')
    await hold('Space', 1380)
  }
  await aim(0.62, 0.42)
  await cast(5, 'vault')
  await wait(830)
  await aim(-0.68, 0.34)
  await cast(6, 'moon')
  await wait(620)
  await aim(0, 0.18)
  await cast(4, 'roost')
  await wait(1130)
  if (record) {
    await hold('Space', 1130)
    await aim(0, 0.1)
    await key('v')
    await page.waitForFunction(() => port.city.watch.warning)
    const [a, b] = await page.evaluate(() => {
      const v = port.city.watch.guards[0].pos.clone().sub(port.city.feet)
      const d = Math.hypot(v.x, v.z)
      return [Math.atan2(v.x, -v.z) - Math.asin(0.79 / d), Math.atan2(1.47 - v.y, d)]
    })
    await aim(a, b)
    await key('2')
    await wait(1580)
    await aim(0.83, 0.66)
    await key('2')
    await wait(2400)
  }
  await snap('rubble')
  if (record) {
    await session.send('Page.stopScreencast')
    const start = await page.evaluate(() => window.start)
    const audio = await page.evaluate(() => stopAudio())
    fs.writeFileSync(dir + 'audio.webm', Buffer.from(audio, 'base64'))
    fs.writeFileSync(
      dir + 'list.txt',
      frames
        .map((f, i) => "file '" + f.name + "'\nduration " + ((frames[i + 1]?.at ?? f.at + 1 / 30) - f.at))
        .join('\n'),
    )
    fs.writeFileSync(dir + 'offset.txt', String(Math.max(0, frames[0].at - start)))
  }
  const result = await page.evaluate(() => {
    const snapshot = structuredClone(metrics)
    for (const m of Object.values(snapshot)) {
      const list = m.frames.sort((a, b) => a - b)
      m.fps = Number(((1000 * list.length) / list.reduce((s, x) => s + x, 0)).toFixed(1))
      m.p95 = Number(list[Math.floor(list.length * 0.95)].toFixed(2))
      m.frames = list.length
    }
    const c = port.city
    return {
      gpu,
      metrics: snapshot,
      stats: port.pipe.stats,
      parts: c.pieces.length,
      residents: {
        blood: port.blood.stats,
        models: port.people.stats.models,
        dodges: c.residents.dodges,
        visits: c.residents.vigils,
        dead: c.residents.dead,
        revived: c.residents.restored,
        deaths: c.residents.losses,
        alarms: c.residents.alarms,
        lines: c.residents.said,
        causes: c.locals.filter((n) => n.dead).map((n) => n.cause),
      },
      watch: { kills: c.watch.kills, shots: c.watch.shots, wave: c.watch.wave },
      chainRecord: c.bestChain,
      road: c.paved,
      explosions: c.selfDestructs,
      salvos: c.castsOfRain,
      cables: c.cables,
      broken: c.broken,
      chain: c.chain,
      fractures: c.fractures,
      fallen: c.fallen,
      active: c.moving.size,
      rebuilt: c.rebuilt,
      found: c.found,
      casts: port.magic.casts,
      counts: port.audio.counts,
      decode: port.audio.errors,
      feet: c.feet.toArray(),
      mobs: c.locals.length,
      traffic: c.traffic.length,
    }
  })
  await page.click('#menuPort')
  await wait(135)
  const t = await page.evaluate(() => port.city.time)
  await wait(236)
  assert.equal(await page.evaluate(() => port.city.time), t)
  await snap('menu')
  await page.click('#motionPort')
  await page.click('#resumePort')
  await page.click('#mutePort')
  await wait(165)
  assert.ok(await page.evaluate(() => port.audio.master.gain.value < 0.025))
  await page.click('#mutePort')
  await page.waitForFunction((t) => port.city.time > t, t)
  console.log(JSON.stringify(result))
  assert.deepEqual(result.decode, [])
  assert.ok(result.casts.every((v) => v >= 1))
  assert.ok(result.chain > 0)
  assert.equal(result.mobs, 108)
  assert.equal(result.residents.blood.bursts, result.residents.deaths)
  assert.ok(result.residents.blood.landed > 0)
  assert.ok(result.residents.deaths > 0 && result.residents.alarms > 0)
  assert.ok(Object.keys(result.counts).some((k) => /^(atsushi|nana|fuuka)/.test(k)))
  if (!mobile) assert.ok(result.salvos > 0)
  assert.ok(result.rebuilt > 0)
  fs.writeFileSync(dir + 'results.json', JSON.stringify({ ...result, errors }, null, 2))
  assert.deepEqual(errors, [])
} finally {
  console.log(errors.slice(0, 2))
  await browser.close()
}
