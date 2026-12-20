import fs from 'node:fs'
import assert from 'node:assert/strict'

export async function play(page, dir, touch) {
  const press = (key) => (touch ? page.tap('.skill.' + key) : page.keyboard.press(key))
  const idle = () => page.waitForFunction(() => !qa.g.action)
  const wait = (t) => page.waitForTimeout(t)
  await page.evaluate(() => {
    const report = (window.staffRun = {
      hits: [],
      cues: [],
      frames: 0,
      fx: 0,
      calls: 0,
      tris: 0,
      geo: 0,
      textures: 0,
      invalid: 0,
      phases: {},
      idle: { ...qa.pipe.stats },
    })
    const emit = qa.g.emit
    qa.g.emit = (event, data) => {
      if (event === 'hit') report.hits.push([data.a.id, data.i, data.a.t, data.power, !!data.a.aligned])
      emit(event, data)
    }
    const play = qa.sfx.play.bind(qa.sfx)
    qa.sfx.play = (id, ...args) => {
      const voice = play(id, ...args)
      if (id.startsWith('ap_')) {
        if (!voice?.buffer?.duration || voice.context.state !== 'running') report.invalid++
        report.cues.push([id, qa.g.action?.t, qa.sfx.ctx.currentTime])
      }
      return voice
    }
    const measure = () => {
      const { pipe, g, hero } = qa
      const id = g.action?.id ?? 'idle'
      const stat = (report.phases[id] ??= { fx: 0, calls: 0, tris: 0 })
      for (const k of ['fx', 'calls', 'tris', 'geo', 'textures']) {
        report[k] = Math.max(report[k], pipe.stats[k])
        stat[k] = Math.max(stat[k] ?? 0, pipe.stats[k])
      }
      if (!hero.staff.tip.toArray().every(Number.isFinite) || !hero.staff.root.visible) report.invalid++
      report.frames++
      requestAnimationFrame(measure)
    }
    measure()
  })
  await wait(620)
  if (touch) {
    const btn = await page.locator('.skill.attack').boundingBox()
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: btn.x + btn.width / 2, y: btn.y + btn.height / 2 }],
    })
    await page.waitForFunction(() => qa.g.action?.id === 'c')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.keyboard.down('j')
    await page.waitForFunction(() => qa.g.action?.id === 'c')
    await page.keyboard.up('j')
  }
  await idle()
  const cast = async (id) => {
    await wait(320)
    await press(id)
    await page.waitForFunction((id) => qa.g.action?.id === id, id, { timeout: 2300 })
    if (id !== 'r') {
      await page.waitForFunction(() => !!document.querySelector('.alignment.ready'), null, {
        timeout: 2500,
      })
      await wait(63)
      await press(id)
      await page.waitForFunction(() => qa.g.action?.aligned, null, { timeout: 1400 })
    }
    await idle()
  }
  for (const id of ['q', 'e', 'f', 'r']) await cast(id)
  await page.waitForSelector('.foresight:visible', { timeout: 1700 })
  await wait(850)
  await press('q')
  await page.waitForFunction(() => qa.g.action?.foreseen, null, { timeout: 1200 })
  await idle()
  await wait(660)
  const run = await page.evaluate(() => ({
    ...staffRun,
    final: { ...qa.pipe.stats },
    damage: qa.g.total,
    renderer: qa.sfx.ctx.sampleRate,
  }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(run, null, 2))
  console.log(run.phases, run.hits)
  assert.equal(run.hits.map((h) => h[0]).join(''), 'abcqeeffrrrq')
  assert.equal(run.hits.at(-1)[4], true)
  assert.equal(run.invalid, 0)
  assert.equal(new Set(run.cues.map((x) => x[0])).size, 14)
  assert.equal(run.final.fx, run.idle.fx)
  assert(run.fx <= (touch ? 20 : 45))
}
