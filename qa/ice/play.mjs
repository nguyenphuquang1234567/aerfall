import { create, out, url } from './setup.mjs'
import fs from 'node:fs'
import { hardIce } from '../../src/ice/polar.js'
import { evade } from './controller.js'
import assert from 'node:assert/strict'
const capture = !!process.env.VIDEO
const showcase = !!process.env.SHOWCASE
const hard = showcase || !!process.env.POLAR
const target = url + (hard ? '&difficulty=hard' : '')
const { p, b, errors } = await create(!!process.env.TOUCH, 1280, 720, target)
const dir = capture
  ? process.env.ICE_TAKE || (hard ? 'work/record/ice-hard/live' : 'work/record/ice')
  : out + 'benchmark'
fs.mkdirSync(dir, { recursive: true })
try {
  const cdp = await p.context().newCDPSession(p),
    frames = []
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const name = frames.length + '.jpg'
    frames.push({ ts: metadata.timestamp, name })
    fs.writeFileSync(dir + '/' + name, Buffer.from(data, 'base64'))
  })

  await p.click('[data-weapon=nightbloom]')
  await p.evaluate(async (capture) => {
    qa.sfx.unlock()
    if (capture) {
      const sink = qa.sfx.ctx.createMediaStreamDestination()
      qa.sfx.output.connect(sink)
      const chunks = [],
        rec = new MediaRecorder(sink.stream, {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: 192000,
        })
      rec.ondataavailable = (e) => chunks.push(e.data)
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
    }
    window.started = Date.now() / 1000
    const sfx = qa.sfx,
      play = sfx.play.bind(sfx)
    window.cues = []
    sfx.play = (k, ...args) => {
      const a = qa.g.field.cast
      if (k.startsWith('iq_')) cues.push([a?.id, a?.t, k, Date.now() / 1000 - started])
      return play(k, ...args)
    }
    qa.play()
  }, capture)
  if (capture)
    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 94,
      maxWidth: 1280,
      maxHeight: 720,
      everyNthFrame: 1,
    })
  await p.waitForTimeout(780)
  await p.keyboard.press('Enter')
  if (!capture || showcase) await p.keyboard.press('Space')
  await p.waitForFunction(() => qa.g.field.state === 'duel')
  if (!showcase) await p.keyboard.press('Tab')
  await p.evaluate('window.evade=' + evade.toString())
  await p.evaluate((showcase) => {
    const held = new Set()
    const send = (code, down) =>
      window.dispatchEvent(
        new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }),
      )
    const tap = (k) => {
      send(k, true)
      send(k, false)
    }
    const seen = new Set(),
      metrics = (window.metrics = {}),
      log = (window.log = [])
    let last = performance.now(),
      prev = null
    function ai(now) {
      const { g, cam } = qa,
        f = g.field,
        a = f.cast
      if (f.state !== 'duel') {
        for (const key of held) send(key, false)
        return
      }
      // Show the opener and the existing last-gate practice entry back to
      // back. Only splice between attacks, preserving all input, HP and audio
      // during each attack. The normal POLAR run fights the full duel.
      if (showcase && prev && !a) {
        for (const key of held) send(key, false)
        held.clear()
        log.push([Date.now() / 1000 - started, 'end', f.life, g.hp])
        if (prev.id === 'solstice') {
          window.complete = true
          qa.freeze()
          return
        }
        qa.state.reset()
        qa.g.field.startWithSolstice = true
        qa.g.field.begin(qa.g)
        prev = null
        requestAnimationFrame(ai)
        return
      }
      const id = a?.id || 'idle'
      if (prev !== a) {
        log.push([
          Date.now() / 1000 - started,
          id,
          f.life,
          g.hp,
          prev?.saved,
          prev?.broken,
          prev?.deflected,
        ])
        prev = a
      }
      const m = (metrics[id] ??= { dt: [], calls: 0, fx: 0, tris: 0 })
      m.dt.push(now - last)
      last = now
      for (const k of ['calls', 'fx', 'tris']) m[k] = Math.max(m[k], qa.pipe.stats[k])
      if (a) seen.add(id)
      let x = -g.x,
        z = -g.z,
        stop = 1.74
      // Let the fourth spell settle during the first rotation.
      let fight =
        seen.size >= (g.hard ? 5 : 4) && !(a?.id === 'calve' && g.hp === g.maxLife && a.t < 3.28)
      if (a && (a.fired < a.beats.length || f.freezing)) {
        const steer = window.evade(g)
        x = steer.x
        z = steer.z
        stop = steer.stop
        fight = false
      } else if (!fight) stop = 5.9
      if (
        fight &&
        !f.flightPlan &&
        !f.hpGate &&
        !g.action &&
        g.distance < 3.95 &&
        (!a?.ultimate || a.t > a.beats.at(-1) + 1.64)
      ) {
        for (const [k, code] of [
          ['r', 'KeyR'],
          ['q', 'KeyQ'],
          ['e', 'KeyE'],
          ['f', 'KeyF'],
          ['attack', 'KeyJ'],
        ]) {
          if (g.cd[k] || (k === 'r' && a?.ultimate) || (k === 'attack' && g.distance > 2.78)) continue
          tap(code)
          if (g.action) break
        }
      }
      if (showcase && (!a || (a.fired === a.beats.length && !f.freezing))) x = z = 0
      const c = Math.cos(cam.yaw),
        s = Math.sin(cam.yaw),
        u = x * c - z * s,
        v = x * s + z * c,
        d = Math.hypot(x, z)
      for (const [k, m] of [
        ['KeyW', -v],
        ['KeyA', -u],
        ['KeyD', u],
        ['KeyS', v],
      ]) {
        const down = d > stop && m > d * 0.383
        if (held.has(k) !== down) {
          send(k, down)
          if (down) held.add(k)
          else held.delete(k)
        }
      }
      requestAnimationFrame(ai)
    }
    requestAnimationFrame(ai)
  }, showcase)
  if (showcase)
    await p.waitForFunction(() => window.complete || qa.g.field.state === 'lost', null, {
      timeout: 82000,
    })
  else
    for (let i = 0; i < (hard ? 105 : 58); i++) {
      await p.waitForTimeout(5000)
      const status = await p.evaluate(() => [
        qa.g.field.state,
        qa.g.field.life,
        qa.g.hp,
        qa.g.field.cast?.id,
        qa.g.field.cast?.t,
        window.log?.length,
      ])
      console.log(status)
      if (status[0] !== 'duel') break
    }
  if (capture) {
    if (!showcase) await p.waitForTimeout(2300)
    await cdp.send('Page.stopScreencast')
    fs.writeFileSync(dir + '/audio.webm', Buffer.from(await p.evaluate(() => window.finish()), 'base64'))
    fs.writeFileSync(
      dir + '/offset.txt',
      String(Math.max(0, frames[0].ts - (await p.evaluate(() => window.started)))),
    )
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
    console.log('capture', frames.length, frames.at(-1).ts - frames[0].ts)
  }
  const data = await p.evaluate(() => {
    const gl = document.querySelector('#game').getContext('webgl2')
    return {
      metrics,
      log,
      cues,
      state: qa.g.field.state,
      life: qa.g.field.life,
      damage: qa.g.total,
      gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      gl: gl.getError(),
      stats: qa.pipe.stats,
    }
  })
  fs.writeFileSync(dir + '/report.json', JSON.stringify({ ...data, errors }, null, 2))
  console.log(data.state, data.damage, data.life, data.gpu, data.gl, errors)
  for (const [id, m] of Object.entries(data.metrics)) {
    const dt = m.dt.sort((a, b) => a - b)
    console.log(
      id,
      'fps',
      ((1000 * dt.length) / dt.reduce((u, v) => u + v)).toFixed(2),
      'p95',
      dt[Math.floor(0.95 * dt.length)].toFixed(1),
      m.calls,
      m.fx,
      m.tris,
    )
  }
  assert.deepEqual(errors, [])
  if (showcase) {
    assert.equal(data.state, 'duel')
    assert.deepEqual(
      data.log.map((line) => line[1]),
      ['palace', 'end', 'solstice', 'end'],
    )
    assert.equal(data.gl, 0)
    for (const id of ['palace', 'solstice'])
      assert.ok(
        data.cues.filter(([key]) => key === id).length >=
          1 + hardIce[id].sounds.length + hardIce[id].beats.length,
      )
  } else {
    assert.equal(data.state, 'won')
    if (hard) for (const id of ['palace', 'solstice']) assert.ok(data.metrics[id], id)
    for (const id of ['needles', 'maw', 'bloom', 'calve', 'ballet', 'wyrm'])
      assert.ok(data.metrics[id], id)
  }
} finally {
  await b.close()
}
