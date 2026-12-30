import { chromium } from 'playwright'
import fs from 'node:fs'
import { grip } from '../../src/lunarch/blade.js'
import assert from 'node:assert/strict'
const {
  TAKE = 'live',
  TOUCH,
  QUIET,
  NOBLOOM,
  MODE = 'training',
  NOFILM,
  ORBIT,
  RUSH,
  BOSS,
  FRONTAL,
} = process.env
const out = 'work/record/lunarch/' + TAKE
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-precise-memory-info'],
})
try {
  const errors = []
  const viewport = TOUCH ? { width: 844, height: 390 } : { width: 1440, height: 810 }
  const page = await browser.newPage({
    viewport,
    hasTouch: !!TOUCH,
    isMobile: !!TOUCH,
    reducedMotion: QUIET ? 'reduce' : 'no-preference',
  })
  page.on('pageerror', (e) => {
    console.error(e.message, e.stack)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) {
      console.error(m.text().slice(0, 420))
      errors.push(m.text().slice(0, 410))
    }
  })
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  const path = out + '/capture.webm'
  if (!NOFILM) fs.writeFileSync(path, '')
  await page.exposeFunction('writeVideo', (data) => fs.appendFileSync(path, Buffer.from(data, 'base64')))
  const city = MODE === 'sandbox'
  await page.goto((process.env.BASE || 'http://127.0.0.1:5286/') + '?style=lunarch&mode=' + MODE + '&qa')
  await page.waitForFunction(
    city
      ? () => window.port && !document.querySelector('#load')
      : () => window.qa && !document.querySelector('#load'),
    null,
    { timeout: 32000 },
  )
  const wait = (n) => page.waitForTimeout(n)
  const snap = (tag) => page.screenshot({ path: out + '/' + tag + '.jpg', quality: 93 })
  if (!city && MODE !== 'training' && MODE !== 'expeditions') {
    await snap('menu')
    await page.keyboard.press('Enter')
    await wait(240)
    await page.keyboard.press('Space')
    await page.waitForFunction(() => qa.g.field.state === 'duel')
  }
  await page.keyboard.press('Tab').catch(() => {})
  if (city) await page.keyboard.press('Tab')
  // Wait for the audio device to actually start before arming MediaRecorder.
  await page.waitForFunction(
    (city) => {
      const ctx = (city ? port.audio : qa.sfx).ctx
      return ctx.state === 'running' && ctx.currentTime > 0.16
    },
    city,
    { timeout: 10000 },
  )
  // Set the initial view before filming so the setup drag isn't part of the shot.
  if (city && process.env.TURN) {
    const dx = Number(process.env.TURN)
    const from = (viewport.width - dx) / 2
    await page.mouse.move(from, viewport.height / 2)
    await page.mouse.down()
    await page.mouse.move(from + dx, viewport.height / 2, { steps: 15 })
    await page.mouse.up()
  }
  await wait(185)
  await page.evaluate(
    ({ film, off, city, grip }) => {
      const { pipe } = city ? port : qa,
        sfx = city ? port.audio : qa.sfx
      const g = city ? port.luna.g : qa.g
      if (off) pipe.bloom.value = 0
      const mid = (city ? port.luna.rig : qa.hero.moon).halves[0].tip.clone(),
        palm = mid.clone()
      const report = (window.result = {
        kit: g.kit,
        gripError: 0,
        gripped: 0,
        frames: 0,
        vision: [innerWidth, innerHeight],
        phone: matchMedia('(pointer:coarse)').matches,
        bloom: off ? 0 : pipe.bloom?.value,
        reduced: city ? port.reduced : qa.cam.reduced,
        life: [],
        outside: 0,
        cuts: [],
        starts: [],
        hits: [],
        cues: [],
        frameTimes: [],
        phases: {},
        idle: { ...pipe.stats },
        minY: Infinity,
        maxY: 0,
        bad: 0,
        heap: [],
        at: performance.now(),
      })
      const orig = g.emit,
        play = sfx.play.bind(sfx)
      g.emit = (ev, d) => {
        if (ev === 'wound') report.life.push([+g.time.toFixed(3), d, g.moon.rush?.cuts])
        if (ev === 'start') report.starts.push([d.id, +g.time.toFixed(3), performance.now() - report.at])
        if (ev === 'hit') report.hits.push([d.a.id, d.i, +d.a.t.toFixed(4), d.power])
        orig(ev, d)
      }
      sfx.play = (name, ...args) => {
        const voice = play(name, ...args)
        if (name.startsWith('ln_')) {
          report.cues.push([name, g.action?.t, sfx.ctx.currentTime])
          if (!voice?.buffer || sfx.ctx.state !== 'running') report.bad++
        }
        return voice
      }
      if (film) {
        const dest = sfx.ctx.createMediaStreamDestination()
        sfx.output.connect(dest)
        const stream = document.querySelector('#game').captureStream(60)
        stream.addTrack(dest.stream.getAudioTracks()[0])
        const recorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp9,opus',
          videoBitsPerSecond: 14000000,
          audioBitsPerSecond: 192000,
        })
        let written = Promise.resolve()
        recorder.ondataavailable = (e) => {
          written = written.then(async () => {
            const bytes = new Uint8Array(await e.data.arrayBuffer())
            let str = ''
            for (let i = 0; i < bytes.length; i += 16384)
              str += String.fromCharCode(...bytes.subarray(i, i + 16384))
            await window.writeVideo(btoa(str))
          })
        }
        window.stopFilm = () =>
          new Promise((resolve) => {
            recorder.onstop = () => written.then(resolve)
            recorder.stop()
          })
        recorder.start(800)
      }
      let prev = 0
      function sample(t) {
        const key = g.action?.id ?? (g.moon.flight ? 'ride' : 'idle')
        if (g.moon.rush || g.moon.release) {
          if (!city) {
            qa.hero.nodes.Hips.getWorldPosition(mid).project(qa.camera)
            if (mid.z > 1 || Math.abs(mid.x) > 1 || Math.abs(mid.y) > 1) report.outside++
          }
          if(city && report.frames % 14 === 0) {
            const p=port.city.feet, e=g.field.enemies[0]
            ;(report.flight??=[]).push([key,+g.time.toFixed(2),+g.loft.toFixed(2),+e.airY.toFixed(2),+Math.hypot(p.x-e.x,p.z-e.z).toFixed(2),e.hp])
          }
          const amount = g.moon.rush?.cuts ?? g.moon.release.cuts
          if (report.cuts.at(-1)?.[1] !== amount) report.cuts.push([+g.time.toFixed(3), amount])
        }
        const peak = (report.phases[key] ??= {})
        for (const name of ['calls', 'fx', 'geo', 'textures', 'tris', 'triangles'])
          if (Number.isFinite(pipe.stats[name])) peak[name] = Math.max(peak[name] || 0, pipe.stats[name])
        if (prev) report.frameTimes.push(t - prev)
        prev = t
        if (report.frameTimes.length % 60 === 0) report.heap.push(performance.memory.usedJSHeapSize)
        report.maxY = Math.max(g.loft, report.maxY)
        report.minY = Math.min(g.loft, report.minY)
        const rig = city ? port.luna.rig : qa.hero.moon
        report.frames++
        const a = g.action
        // Check settled, single-hand grips after crossfade. Exclude all open-hand intervals.
        if (
          !city &&
          !g.moon.disc &&
          !g.moon.flight &&
          a &&
          [
            'a',
            'b',
            'rise',
            'helix',
            'shear',
            'talon',
            'fang',
            'rake',
            'reel',
            'sunder',
            'bloodstep',
            'riposte',
            'moonfall',
          ].includes(a.id) &&
          a.t > 0.165
        ) {
          for (let i = 0; i < 2; i++) {
            const hand = i ^ g.moon.swapped ? qa.hero.twin.left : qa.hero.twin.right
            hand.socket.getWorldPosition(palm)
            mid.set(0, grip, 0).applyMatrix4(rig.halves[i].mesh.matrixWorld)
            report.gripError = Math.max(report.gripError, palm.distanceTo(mid))
            report.gripped++
          }
        }
        if (rig.halves.some((b) => !b.edge.toArray().every(Number.isFinite))) report.bad++
        window.raf = requestAnimationFrame(sample)
      }
      window.raf = requestAnimationFrame(sample)
    },
    { film: !NOFILM, off: !!NOBLOOM, city, grip },
  )
  const press = (k) =>
    TOUCH ? page.tap('.skill.' + k) : page.keyboard.press({ dash: 'Space', attack: 'j' }[k] || k)
  const until = (id, t = 0) =>
    page.waitForFunction(
      ([id, t]) => {
        const a = (window.qa?.g || window.port?.luna.g)?.action
        return id ? a?.id === id && a.t >= t : !a
      },
      [id, t],
      { timeout: 22000 },
    )
  await snap('idle')
  if (RUSH) {
    if (city) {
      await page.keyboard.press('v')
      await wait(1190)
      await page.keyboard.press('c')
    }
    await wait(320)
  } else if (ORBIT) {
    await wait(390)
    await press('e')
    await until('e', 0.15)
    await until(null)
    await wait(560)
  } else if (MODE === 'training' && !TOUCH) {
    await page.keyboard.down('j')
    await until('shear', 0.385)
    await page.keyboard.up('j')
    await press('e')
    await until('e', 0.35)
    await page.keyboard.down('a')
    await until('e', 0.91)
    await page.keyboard.up('a')
    await until('e', 1.56)
    await press('f')
    await until('f', 0.38)
    await page.keyboard.down('x')
    await page.keyboard.down('d')
    await wait(457)
    await page.keyboard.up('x')
    await page.keyboard.down('j')
    await wait(682)
    await page.keyboard.up('j')
    await press('dash')
    await until('dash', 0.21)
    await page.keyboard.up('d')
    await wait(380)
    await snap('ride')
    await press('f')
    await until('dive', 0.602)
    await wait(369)
    await page.keyboard.down('x')
    await press('q')
    await wait(104)
    await page.keyboard.up('x')
    await wait(413)
    await press('q')
    await until('pursuit', 0.59)
    await wait(260)
  } else if (city) {
    await page.keyboard.press('v')
    await wait(620)
    await press('q')
    await wait(386)
    await press('q')
    await wait(978)
    await press('e')
    await wait(2150)
    await press('f')
    if (process.env.CLIMB) {
      await page.keyboard.down('x')
      await wait(870)
      await page.keyboard.up('x')
    } else await wait(870)
    await snap('ride')
    await page.keyboard.down('j')
    await wait(720)
    await page.keyboard.up('j')
    if (process.env.CLIMB) await page.keyboard.down('d')
    await press('dash')
    await wait(620)
    if (process.env.CLIMB) await page.keyboard.up('d')
    await press('f')
    await wait(1100)
  } else {
    await press('attack')
    await wait(392)
    await press('q')
    await wait(393)
    await press('q')
    await wait(780)
    await press('e')
    await wait(1980)
    await press('f')
    await until('f', 0.39)
    await wait(245)
    if (TOUCH) {
      const cdp = await page.context().newCDPSession(page)
      for (const [key, sign] of [
        ['KeyX', 1],
        ['KeyZ', -1],
      ]) {
        const button = page.locator('[data-altitude=' + key + ']')
        const rect = await button.boundingBox()
        const x = rect.x + rect.width * 0.5,
          y = rect.y + rect.height * 0.5
        assert.equal(
          await page.evaluate(([x, y]) => document.elementFromPoint(x, y).dataset.altitude, [x, y]),
          key,
        )
        const start = await page.evaluate(() => qa.g.loft)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
        await wait(488)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        const gain = (await page.evaluate(() => qa.g.loft)) - start
        console.log(key, gain)
        assert.ok(gain * sign > 0.5)
      }
    }
    await snap('ride')
    await press('attack')
    await wait(457)
    await press('dash')
    await wait(606)
    await press('f')
    await wait(935)
  }
  if (!ORBIT) {
    await press('r')
    await until('wake', 0.061)
    if (city) {
      if (RUSH) {
        await press('q')
        await wait(925)
        await press('q')
        await wait(835)
      }
      await page.keyboard.down('j')
      await wait(RUSH?605:1340)
      await page.keyboard.up('j')
      await snap('rush')
      if (await page.evaluate(() => port.luna.g.moon.rush?.cuts)) {
        await press('r')
        await until('moonfall', 0.32)
        await snap('close')
      } else await wait(7800)
    } else if (BOSS || FRONTAL) {
      await page.keyboard.down('j')
      await wait(1430)
      await snap('approach')
      if (BOSS) {
        await wait(730)
        await press('dash')
        await wait(1240)
      }
      await page.waitForFunction(() => qa.g.moon.rush?.cuts >= 12 || qa.g.time - qa.g.moon.rush?.at > 6)
      await page.keyboard.up('j')
      await snap('rush')
      await press('r')
      await until('moonfall', 0.27)
      await snap('close')
      await until('moonfall', 0.568)
      await snap('impact')
    } else if (TOUCH) {
      await press('attack')
      await until('fang', 0.18)
      await press('dash')
      await until('bloodstep', 0.21)
      await press('attack')
      await until('riposte', 0.22)
      await press('e')
      await until('e', 0.97)
      await snap('rush')
      await press('r')
      await until('moonfall', 0.28)
      await snap('close')
    } else {
      await page.keyboard.down('j')
      await until('rake', 0.12)
      await page.keyboard.down('d')
      await until('sunder', 0.21)
      await page.keyboard.up('d')
      await press('dash')
      await until('bloodstep', 0.15)
      await until('riposte', 0.232)
      await page.keyboard.up('j')
      await press('e')
      await until('e', 0.73)
      await page.keyboard.down('a')
      await until('e', 1.39)
      await page.keyboard.up('a')
      await snap('rush')
      await page.keyboard.down('j')
      await until('rake', 0.146)
      await page.keyboard.up('j')
      await press('r')
      await until('moonfall', 0.279)
      await snap('close')
      await until('moonfall', 0.579)
      await snap('impact')
    }
    await until(null)
    await wait(1700)
  }
  const report = await page.evaluate(async (city) => {
    cancelAnimationFrame(raf)
    const g = city ? port.luna.g : qa.g
    result.final = {
      ...(city ? port : qa).pipe.stats,
      damage: g.total,
      momentum: g.moon.momentum,
      energy: g.moon.energy,
    }
    result.duration = performance.now() - result.at
    await window.stopFilm?.()
    return result
  }, city)
  const ft = report.frameTimes.sort((a, b) => a - b)
  report.fps = (1000 * ft.length) / ft.reduce((s, x) => s + x, 0)
  report.p95 = ft[Math.floor(0.95 * ft.length)]
  report.peakHeap = Math.max(...report.heap)
  report.p99 = ft[Math.floor(0.99 * ft.length)]
  report.maxFrame = ft.at(-1)
  report.errors = errors
  fs.writeFileSync(out + '/report.json', JSON.stringify(report, null, 2))
  console.log(
    TAKE,
    report.starts.map((x) => x[0]),
    report.final,
    report.fps,
    report.p95,
    report.peakHeap,
    report.bad,
    report.hits.length,
    report.cues.length,
    errors.length,
  )
  assert.equal(report.kit, 'lunarch')
  assert.ok(report.gripError < 0.0001)
  if (ORBIT) {
    assert.equal(MODE, 'training')
    assert.equal(report.final.damage, 2808)
    assert.deepEqual(
      report.hits.map(([id, i]) => [id, i]),
      [0, 1, 2, 3, 4].map((i) => ['e', i]),
    )
    assert.equal(report.final.fx, report.idle.fx)
    assert.equal(report.phases.e.fx, 2)
    const latch = report.cues.find(([name]) => name === 'ln_latch')
    assert.ok(latch && report.hits[3][2] < latch[1] && latch[1] < report.hits[4][2])
  } else {
    assert.ok(report.starts.find((e) => e[0] === 'wake'))
    assert.ok(report.cues.some((e) => e[0] === 'ln_draw'))
    if (MODE === 'training') {
      const hit = report.hits.find(([id, i]) => id === 'moonfall' && i === 0)
      const cue = report.cues.find(([name]) => name === 'ln_thunder')
      assert.ok(hit && cue && Math.abs(hit[2] - cue[1]) < 0.001)
      assert.equal(report.final.fx, report.idle.fx)
      assert.ok(Math.max(...Object.values(report.phases).map((p) => p.fx)) <= (TOUCH ? 20 : 45))
    }
    if (MODE === 'training' && !TOUCH && !RUSH)
      assert.ok(report.hits.filter((h) => h[0] === 'shot').length >= 2)
  }
  assert.equal(report.bad, 0)
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
