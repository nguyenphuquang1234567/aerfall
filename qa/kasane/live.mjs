import fs from 'node:fs'
import assert from 'node:assert/strict'

export async function play(page, dir, touch) {
  const wait = (ms) => page.waitForTimeout(ms)
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 7000 })
  const idle = () => until(() => !qa.g.action)
  const key = (k) => (touch ? page.tap('.skill.' + k) : page.keyboard.press(k === 'dash' ? 'Space' : k))
  await page.evaluate(() => {
    const report = (window.twinRun = {
      idle: { ...qa.pipe.stats },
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
        report.hits.push([data.a.id, data.i, +data.a.t.toFixed(3), data.power, data.a.closed === data.i])
      if (event === 'start') report.starts.push([data.id, +g.time.toFixed(3)])
      emit(event, data)
    }
    sfx.play = (id, ...args) => {
      const voice = play(id, ...args)
      if (id.startsWith('ks_')) {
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
  await wait(620)
  if (touch) {
    for (let i = 0; i < 3; i++) {
      await key('attack')
      await until((i) => qa.g.action?.id === 'abc'[i] && qa.g.action.confirmed, i)
    }
  } else {
    await page.keyboard.down('d')
    await wait(247)
    await page.keyboard.down('j')
    await until(() => qa.g.action?.id === 'c' && qa.g.action.t > 0.165)
    await page.keyboard.up('j')
    await page.keyboard.up('d')
  }
  await idle()
  if (!touch) await page.keyboard.down('s')
  await wait(108)
  await key('dash')
  await wait(146)
  if (!touch) await page.keyboard.up('s')
  await idle()
  await wait(320)
  for (const [k, hits] of [
    ['q', 3],
    ['e', 4],
    ['f', 3],
  ]) {
    await key(k)
    await until(([k, h]) => qa.g.action?.id === k && qa.g.action.t >= qa.g.moves[k].hit[h - 1], [k, hits])
    await wait(83)
  }
  await idle()
  await wait(410)
  await key('r')
  await until(() => qa.g.action?.id === 'r')
  await idle()
  await wait(920)
  const run = await page.evaluate(() => ({ ...twinRun, final: { ...qa.pipe.stats }, damage: qa.g.total }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(run, null, 2))
  console.log(run.phases, run.hits, run.damage)
  assert.equal(run.bad, 0)
  assert.equal(new Set(run.cues.map((c) => c[0])).size, 14)
  assert(
    run.hits
      .map((h) => h[0])
      .join('')
      .endsWith('qqqeeeefffrrrrrrr'),
  )
  assert.equal(run.final.fx, run.idle.fx)
  assert(Math.max(...Object.values(run.phases).map((m) => m.fx)) <= (touch ? 20 : 45))
}

// Live duel, using the same inputs as a player. No pause, health edits,
// teleports, seeded actors or direct combat calls during recording.
export async function duel(page, dir) {
  const wait = (t) => page.waitForTimeout(t)
  const press = (k) => page.keyboard.press(k)
  const until = (key, t) =>
    page.waitForFunction(([key, t]) => qa.g.action?.id === key && qa.g.action.t >= t, [key, t], {
      timeout: 3500,
    })
  const hold = (k, on) => (on ? page.keyboard.down(k) : page.keyboard.up(k))
  await page.evaluate(() => {
    const { g } = qa,
      emit = g.emit
    window.logTwin = []
    g.emit = (k, d) => {
      if (k === 'start' || k === 'hit' || k === 'wound')
        logTwin.push([
          +g.time.toFixed(3),
          k,
          d.a?.id || d.id || d,
          d.i ?? null,
          g.field.life,
          g.total,
          g.x,
          g.z,
        ])
      emit(k, d)
    }
  })
  await wait(260)
  await press('Tab')
  await hold('d', true)
  await wait(260)
  await press('q')
  await until('q', 0.472)
  await press('e')
  await until('e', 0.34)
  await hold('d', false)
  await hold('a', true)
  await until('e', 0.71)
  await hold('a', false)
  await press('f')
  await until('f', 0.87)
  await hold('d', true)
  await wait(70)
  await press('Space')
  await hold('j', true)
  await wait(620)
  await hold('d', false)
  await hold('a', true)
  await wait(985)
  await hold('a', false)
  await hold('j', false)
  await press('q')
  await wait(720)
  await press('r')
  await wait(530)
  if (!(await page.evaluate(() => qa.g.action?.id === 'r'))) await press('r')
  await wait(4380)
  await hold('d', true)
  await press('e')
  await wait(530)
  await hold('d', false)
  await press('f')
  await wait(1190)
  await hold('j', true)
  await wait(900)
  await hold('j', false)
  await wait(560)
  const report = await page.evaluate(() => ({
    damage: qa.g.total,
    life: qa.g.field.life,
    events: logTwin,
  }))
  console.log(
    report.damage,
    report.life,
    report.events.filter((e) => e[1] === 'start').map((e) => e[2]),
  )
  fs.writeFileSync(dir + '/run.json', JSON.stringify(report, null, 2))
  assert(report.damage > 0)
}
