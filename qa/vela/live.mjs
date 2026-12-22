import fs from 'node:fs'
import assert from 'node:assert/strict'

export async function play(page, dir, touch) {
  const wait = (ms) => page.waitForTimeout(ms)
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 7000 })
  const idle = () => until(() => !qa.g.action)
  const key = (k) => (touch ? page.tap('.skill.' + k) : page.keyboard.press(k === 'dash' ? 'Space' : k))
  await page.evaluate(() => {
    const report = (window.bowRun = {
      idle: { ...qa.pipe.stats },
      viewport: [innerWidth, innerHeight],
      gpu: (() => {
        const gl = document.getElementById('game').getContext('webgl2')
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
      })(),
      hits: [],
      cues: [],
      bad: 0,
      starts: [],
      phases: {},
      frames: 0,
    })
    const { sfx, pipe, g } = qa,
      emit = g.emit,
      play = sfx.play.bind(sfx)
    g.emit = (event, data) => {
      if (event === 'hit')
        report.hits.push([
          data.a.id,
          data.i,
          +data.a.t.toFixed(3),
          data.power,
          !!data.a.crest,
          !!data.a.returning,
        ])
      if (event === 'start') report.starts.push([data.id, +g.time.toFixed(3)])
      emit(event, data)
    }
    sfx.play = (id, ...args) => {
      const voice = play(id, ...args)
      if (id.startsWith('vl_')) {
        if (!voice?.buffer.duration || voice.context.state !== 'running') report.bad++
        report.cues.push([id, g.action?.t, sfx.ctx.currentTime])
      }
      return voice
    }
    function measure() {
      const move = g.action?.id || 'idle'
      const peak = (report.phases[move] ??= { calls: 0, tris: 0, fx: 0, geo: 0, textures: 0 })
      for (const key of Object.keys(peak)) peak[key] = Math.max(peak[key], pipe.stats[key])
      report.frames++
      requestAnimationFrame(measure)
    }
    measure()
  })
  await wait(590)
  if (touch) {
    for (const id of 'abc') {
      await key('attack')
      await until((id) => qa.g.action?.id === id && qa.g.action.confirmed, id)
    }
  } else {
    await page.keyboard.down('d')
    await wait(172)
    await page.keyboard.down('j')
    await until(() => qa.g.action?.id === 'c' && qa.g.action.t > 0.15)
    await page.keyboard.up('j')
    await page.keyboard.up('d')
  }
  await idle()
  await key('q')
  await until(() => qa.g.action?.id === 'q' && qa.g.action.t > 0.534)
  await key('e')
  await until(() => qa.g.action?.id === 'e' && qa.g.action.t > 0.334)
  await key('f')
  await until(() => qa.g.action?.id === 'f' && qa.g.action.confirmed && qa.g.action.t > 0.48)
  await key('f')
  await until(() => qa.g.action?.returning)
  await idle()
  await wait(263)
  await key('r')
  await until(() => qa.g.action?.id === 'r')
  await until(() => qa.g.action?.t > 2.04)
  if (!touch) await page.keyboard.down('a')
  else {
    // Steer after the cut, when the regular HUD is hidden.
    const box = await page.locator('.stick').boundingBox()
    const fingers = await page.context().newCDPSession(page)
    await fingers.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width * 0.83, y: box.y + box.height * 0.5 }],
    })
    await until(() => qa.g.action?.helm > 0.6)
    await fingers.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await fingers.detach()
  }
  await until(() => qa.g.action?.t > 2.78)
  if (touch) {
    const { width, height } = page.viewportSize()
    await page.touchscreen.tap(width / 2, height / 2)
  } else await page.keyboard.press('j')
  await until(() => qa.g.action?.caught)
  await until(() => qa.g.action?.t > 3.22)
  if (!touch) await page.keyboard.up('a')
  await idle()
  assert(await page.evaluate(() => qa.g.pin?.caught))
  await wait(244)
  await key('f')
  await until(() => qa.g.action?.id === 'f' && qa.g.action.confirmed && qa.g.action.t > 0.5)
  await key('f')
  await until(() => qa.g.action?.returning)
  await idle()
  await wait(270)
  await key('e')
  await until(() => qa.g.action?.id === 'e')
  await idle()
  await wait(630)
  const run = await page.evaluate(() => ({ ...bowRun, final: { ...qa.pipe.stats }, damage: qa.g.total }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(run, null, 2))
  console.log(run.phases, run.hits, run.damage, run.bad)
  assert.equal(run.bad, 0)
  assert.equal(new Set(run.cues.map((c) => c[0])).size, 16)
  assert.equal(run.hits.map((h) => h[0]).join(''), 'abcqeffrrffee')
  assert(run.hits[5][4] && run.hits[6][5] && run.hits[9][4] && run.hits[10][5])
  assert(Math.max(...Object.values(run.phases).map((m) => m.fx)) <= (touch ? 20 : 45))
}

// Ordinary combat inputs only. The boss is free to move and interrupt the route.
export async function duel(page, dir) {
  const wait = (ms) => page.waitForTimeout(ms)
  const key = (k) => page.keyboard.press(k)
  const until = (id, t) =>
    page.waitForFunction(([id, t]) => qa.g.action?.id === id && qa.g.action.t > t, [id, t], {
      timeout: 3200,
    })
  await page.evaluate(() => {
    const { g } = qa,
      emit = g.emit
    window.journal = []
    g.emit = (event, d) => {
      if (['hit', 'start', 'miss', 'wound'].includes(event))
        journal.push([+g.time.toFixed(3), event, d?.a?.id ?? d?.id ?? '', g.field.life, g.total])
      emit(event, d)
    }
  })
  await wait(220)
  await key('Tab')
  await key('q')
  await until('q', 0.53)
  await key('e')
  await until('e', 0.346)
  await key('f')
  await until('f', 0.53)
  await key('f')
  await wait(970)
  await page.keyboard.down('d')
  await key('Space')
  await wait(270)
  await page.keyboard.down('j')
  await wait(580)
  await page.keyboard.up('d')
  await wait(492)
  await page.keyboard.up('j')
  await key('q')
  await wait(678)
  await key('r')
  await until('r', 2.08)
  await page.keyboard.down('a')
  await until('r', 2.75)
  await key('j')
  await until('r', 3.32)
  await page.keyboard.up('a')
  await until('r', 5.03)
  await key('f')
  await until('f', 0.54)
  await key('f')
  await wait(820)
  await key('e')
  await wait(989)
  await page.keyboard.down('j')
  await wait(850)
  await page.keyboard.up('j')
  await wait(664)
  const report = await page.evaluate(() => ({
    damage: qa.g.total,
    life: qa.g.field.life,
    events: journal,
  }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(report, null, 2))
  console.log(report.damage, report.life, report.events.map((e) => e[1] + ' ' + e[2]).join(' '))
  for (const k of 'qefr') assert(report.events.some((e) => e[1] === 'hit' && e[2] === k))
}

// Add one encounter near the waystone. Once placed, the pack runs its usual AI.
export async function expedition(page, dir) {
  const key = (k) => page.keyboard.press(k)
  const wait = (t) => page.waitForTimeout(t)
  const until = (id, t) =>
    page.waitForFunction(([id, t]) => qa.g.action?.id === id && qa.g.action.t > t, [id, t], {
      timeout: 2700,
    })
  await page.evaluate(() => {
    const g = qa.g,
      f = g.field
    const pack = (window.pack = [
      f.spawn('hydra', 0.06, 104.8),
      f.spawn('iceclaw', -0.04, 108.7),
      f.spawn('puffcap', 0.11, 101.2),
      f.spawn('briarhog', 4.36, 105.26),
    ])
    f.locked = pack[0]
    const emit = g.emit,
      send = f.send
    const log = (window.route = [])
    g.emit = (evt, d) => {
      if (['hit', 'start', 'miss', 'wound'].includes(evt))
        log.push([+g.time.toFixed(3), evt, d?.a?.id ?? d?.id ?? '', g.total])
      emit(evt, d)
    }
    f.send = (evt, d) => {
      if (evt === 'splash') log.push([+g.time.toFixed(3), evt, g.action?.id, d.e.type, d.value])
      send(evt, d)
    }
  })
  await wait(195)
  await key('q')
  await until('q', 0.454)
  await key('f')
  await until('f', 0.604)
  await page.keyboard.down('a')
  await key('e')
  await until('e', 0.81)
  await page.keyboard.up('a')
  await page.keyboard.down('j')
  await wait(1190)
  await page.keyboard.up('j')
  await wait(123)
  await key('r')
  await until('r', 2.3)
  await page.keyboard.down('d')
  await until('r', 2.77)
  await key('j')
  await until('r', 3.21)
  await page.keyboard.up('d')
  await until('r', 5.024)
  await key('f')
  await until('f', 0.52)
  if (await page.evaluate(() => qa.g.pin?.returnUntil > qa.g.time && !!qa.g.field.target?.hp)) {
    await key('f')
    await wait(920)
  }
  if (await page.evaluate(() => pack.some((e) => e.hp > 0))) {
    await page.keyboard.down('j')
    await wait(970)
    await page.keyboard.up('j')
  }
  await wait(1230)
  const result = await page.evaluate(() => ({
    damage: qa.g.total,
    life: qa.g.field.life,
    defeated: qa.g.field.kills,
    survivors: pack.filter((e) => e.hp).map((e) => [e.type, e.hp]),
    route,
  }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(result, null, 2))
  console.log(result)
  assert(result.damage > 0)
  assert(result.route.some((e) => e[1] === 'splash' && e[2] === 'f'))
  assert(result.route.some((e) => e[1] === 'hit' && e[2] === 'r'))
}

// Full normal Ilyra encounter. Read the live tells to choose the next key.
// No fixed-step clock, invulnerability, repositioning or cooldown overrides.
export async function clearRift(page, dir) {
  const press = (k) => page.keyboard.press(k)
  await press('Tab')
  await page.evaluate(() => {
    const { g } = qa,
      emit = g.emit
    const trace = (window.trace = [])
    g.emit = (event, d) => {
      if (['start', 'hit', 'miss', 'wound', 'finish', 'broken'].includes(event)) {
        trace.push([
          +g.time.toFixed(3),
          event,
          d?.a?.id ?? d?.id ?? '',
          g.field.phase,
          g.field.life,
          g.total,
        ])
      }
      emit(event, d)
    }
  })
  for (let i = 0; i < 240; i++) {
    const input = await page.waitForFunction(
      () => {
        const { g } = qa,
          a = g.action,
          f = g.field,
          c = f.cast
        if (f.state !== 'duel') return 'finish'
        if (a?.id === 'r') return !a.tried && a.t > 2.74 && a.t < 3.1 && 'j'
        if (
          c &&
          (c.id !== 'lastBow' || c.t < c.beats[1]) &&
          !g.cd.dash &&
          c.beats.some((t) => t - c.t > 0.05 && t - c.t < 0.185)
        ) {
          return (!a || a.t > 0.16) && 'Space'
        }
        if (f.flightPlan || f.hpGate || f.cueing) return false
        if (a?.id === 'e' && a.confirmed && a.t > 0.365 && !g.cd.f) return 'f'
        if (!g.canLink()) return false
        if (!g.cd.f && (g.pin?.returnUntil > g.time || g.pin?.caught)) return 'f'
        if (!g.cd.q) return 'q'
        if (!g.cd.e && !g.cd.f) return 'e'
        if (!g.cd.r && !c?.ultimate && g.hp - g.gateHP > 7650) return 'r'
        if (!g.cd.f && !g.pin) return 'f'
        return !g.cd.e ? 'e' : 'j'
      },
      null,
      { timeout: 12000 },
    )
    const next = await input.jsonValue()
    await input.dispose()
    if (next === 'finish') break
    await press(next)
    await page.waitForTimeout(33)
  }
  await page.waitForSelector('#endscreen.result')
  await page.waitForTimeout(1090)
  const result = await page.evaluate(() => ({
    state: qa.g.field.state,
    remainingLife: qa.g.field.life,
    damage: qa.g.total,
    time: qa.g.field.fightTime,
    pin: qa.g.pin,
    trace,
  }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(result, null, 2))
  const { trace, ...summary } = result
  console.log(
    summary,
    trace
      .filter((e) => e[1] === 'hit')
      .map((e) => e[2])
      .join(''),
  )
  assert.equal(result.state, 'won')
  assert.equal(result.damage, 110000)
  assert.equal(result.pin, null)
  assert.deepEqual([...new Set(trace.map((e) => e[3]))], [1, 2, 3])
}
