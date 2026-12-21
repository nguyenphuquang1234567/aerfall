import fs from 'node:fs'
import assert from 'node:assert/strict'

// Exercise the public input paths in real time. Read, never write, combat state.
export async function play(page, dir, touch, finale, duel) {
  const wait = (ms) => page.waitForTimeout(ms)
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 6400 })
  const key = (k) =>
    touch
      ? page.tap('.skill.' + k)
      : page.keyboard.press(k === 'attack' ? 'j' : k === 'dash' ? 'Space' : k)
  const move = (id, t) => until(([id, t]) => qa.g.action?.id === id && qa.g.action.t >= t, [id, t])
  const idle = () => until(() => !qa.g.action)
  await page.evaluate((off) => {
    if (off) qa.pipe.bloom.value = 0
    const { g, sfx, pipe, effects } = qa
    const record = (window.toll = {
      viewport: [innerWidth, innerHeight],
      idle: { ...pipe.stats },
      hits: [],
      inputs: [],
      sounds: [],
      peak: {},
      bad: 0,
      frames: 0,
      glove: 0,
    })
    const emit = g.emit,
      play = sfx.play.bind(sfx)
    g.emit = (ev, d) => {
      if (ev === 'hit')
        record.hits.push([d.a.id, d.i, +d.a.t.toFixed(3), d.power, !!d.a.caught, d.a.load, !!d.a.remote])
      if (ev === 'start') record.inputs.push([d.id, +g.time.toFixed(3), d.startHeight])
      if (ev === 'wound') record.inputs.push(['wound', g.time, d])
      emit(ev, d)
    }
    sfx.play = (name, ...args) => {
      const output = play(name, ...args)
      if (name.startsWith('fu_')) {
        if (!output?.buffer.duration || sfx.ctx.state !== 'running') record.bad++
        record.sounds.push([name, g.action?.t, sfx.ctx.currentTime])
      }
      return output
    }
    function frame() {
      if (g.action?.stolen && !record.stolen)
        record.stolen = {
          skill: g.action.id,
          t: g.action.t,
          altitude: g.loft,
          chimes: g.chimes,
          hp: g.field.life,
        }
      const { hammer: h } = qa.hero
      const peak = (record.peak[g.action?.id || 'idle'] ??= {
        calls: 0,
        tris: 0,
        fx: 0,
        geo: 0,
        textures: 0,
      })
      for (const k of Object.keys(peak)) peak[k] = Math.max(pipe.stats[k], peak[k])
      if (!h.detached) record.glove = Math.max(record.glove, h.palm.distanceTo(h.grip))
      for (const m of effects.getObjectByName('Fulmen').children)
        if (m.visible && m.geometry.drawRange.count > m.geometry.attributes.position.count) record.bad++
      record.frames++
      requestAnimationFrame(frame)
    }
    frame()
  }, !!process.env.NOBLOOM)
  await wait(470)
  if (duel) await key('Tab')
  if (!finale) {
    if (!duel) {
      if (!touch) await page.keyboard.down('j')
      else {
        for (const id of 'abc') {
          await key('attack')
          await move(id, id === 'c' ? 0.32 : 0.19)
        }
      }
      if (!touch) {
        await move('c', 0.25)
        await page.keyboard.up('j')
      }
      await idle()
      if (!touch) {
        await page.keyboard.down('s')
        await wait(64)
      }
      await key('dash')
      await wait(219)
      if (!touch) await page.keyboard.up('s')
      await idle()
    }
    await key('q')
    await move('q', 0.388)
    if (duel) {
      // Intercept the centre lane of Ilyra's first Crossed Strings with E.
      await key('q')
      await until(() => qa.g.action?.recall && qa.g.action.t > 0.213)
      await key('attack')
      await until(() => qa.g.field.cast?.id === 'strings' && qa.g.field.cast.t >= 0.668)
      await key('e')
      await move('e', 0.566)
    } else {
      if (!touch) await page.keyboard.down('d')
      await key('attack')
      await move('a', 0.19)
      await key('attack')
      await move('b', 0.21)
      if (!touch) await page.keyboard.up('d')
      await key('q')
      await until(() => qa.g.action?.recall && qa.g.action.t > 0.213)
      await key('attack')
      await move('c', 0.361)
      await key('e')
      await move('e', 0.487)
    }
    await key('f')
    await move('f', 0.875)
    await key('attack')
    await idle()
    await wait(120)
  }
  await key('r')
  await move('r', 2.093)
  if (touch) {
    const box = page.viewportSize()
    await page.touchscreen.tap(box.width * 0.5, box.height * 0.5)
  } else await key('attack')
  await until(() => qa.g.action?.caught)
  await idle()
  if (!finale) {
    await key('q')
    await move('q', 0.461)
    await key('e')
    await idle()
  }
  await wait(875)
  const data = await page.evaluate(() => ({
    ...toll,
    damage: qa.g.total,
    final: { ...qa.pipe.stats },
    life: qa.g.field?.life,
  }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(data, null, 2))
  console.log(data.hits, data.peak, data.damage, data.glove, data.bad)
  assert.equal(data.bad, 0)
  assert(data.glove < 0.00001)
  assert(Math.max(...Object.values(data.peak).map((p) => p.fx)) <= (touch ? 20 : 45) + (duel ? 20 : 0))
  if (duel) {
    assert.equal(data.stolen?.chimes, 2)
    assert(data.hits.some((h) => h[0] === 'f' && h[5] === 2))
  } else {
    assert.equal(data.hits.filter((h) => h[0] === 'r').length, 3)
    assert(data.hits.some((h) => h[0] === 'r' && h[4]))
    if (!finale) {
      assert(data.hits.some((h) => h[6]))
      assert(data.hits.some((h) => h[0] === 'f' && h[5]))
      assert.equal(new Set(data.sounds.map((c) => c[0])).size, 17)
    }
  }
}
