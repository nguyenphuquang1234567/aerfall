import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'work/record/lunarch/' + (process.env.TAKE || 'venues') + '/'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
const modes = ['rift', 'clockrose', 'sayo', 'nemi', 'veyra', 'kurome', 'athanasia']
try {
  for (const mode of modes) {
    const p = await browser.newPage({ viewport: { width: 1056, height: 594 } })
    p.on('pageerror', (err) => {
      console.error(mode, err.message)
      errors.push(err.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('GL_INVALID'))
        errors.push(mode + ' ' + m.text().slice(0, 320))
    })
    await p.goto((process.env.BASE || 'http://127.0.0.1:5286/') + '?style=lunarch&mode=' + mode)
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    assert.equal(await p.getAttribute('[data-weapon=lunarch]', 'aria-pressed'), 'true')
    await p.keyboard.press('Enter')
    await p.waitForTimeout(180)
    await p.keyboard.press('Space')
    await p.waitForFunction(() => qa.g.field.state === 'duel')
    await p.evaluate(() => {
      qa.freeze()
      qa.g.press('r')
      window.start = qa.g.time
      window.before = qa.g.field.clock
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }))
    })
    const data = []
    for (const t of [0.18, 1.22, 2.19, 3.92, 4.25, 4.64, 6]) {
      data.push(
        await p.evaluate((t) => {
          const { g, hero, frame, camera } = qa
          let limit = 980
          while (g.time - start < t && --limit) {
            if (!window.committed && g.time - start > 3.92 && g.moon.rush?.cuts) {
              window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ' }))
              g.press('r')
              window.committed = true
            }
            frame(1 / 60, false)
          }
          if (!limit) throw Error('Combat did not advance')
          frame(0, true)
          const point = hero.moon.halves[0].tip.clone()
          hero.nodes.Hips.getWorldPosition(point)
          point.project(camera)
          return {
            clock: g.field.clock - before,
            id: g.action?.id,
            t: g.action?.t,
            x: point.x,
            y: point.y,
            hits: g.total,
          }
        }, t),
      )
      await p.screenshot({ path: out + mode + '-' + t + '.jpg', quality: 92 })
    }
    console.log(
      mode,
      data.map((q) => [q.x.toFixed(2), q.y.toFixed(2)].join(',')),
      data.at(-1).hits,
    )
    assert.equal(data[0].id, 'wake')
    assert.ok(data.every((d) => Number.isFinite(d.x) && d.id !== 'r'))
    assert.ok(data.at(-1).clock > 4 && data.at(-1).hits > 0)
    await p.close()
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.deepEqual(errors, [])
}
