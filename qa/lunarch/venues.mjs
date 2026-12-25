import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'work/record/lunarch/venues/'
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
    await p.goto('http://127.0.0.1:5286/?style=lunarch&mode=' + mode)
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    assert.equal(await p.getAttribute('[data-weapon=lunarch]', 'aria-pressed'), 'true')
    await p.keyboard.press('Enter')
    await p.waitForTimeout(180)
    await p.keyboard.press('Space')
    await p.waitForFunction(() => qa.g.field.state === 'duel')
    await p.evaluate(() => {
      qa.freeze()
      qa.g.press('r')
    })
    const data = []
    for (const t of [2.78, 6.8, 7.65, 9.21, 10.39, 11.59, 13.16]) {
      data.push(
        await p.evaluate((t) => {
          const { g, hero, frame, camera } = qa
          let limit = 980
          while (g.action && g.action.t < t && --limit) frame(1 / 60, false)
          frame(0, true)
          const point = hero.moon.halves[0].tip.clone()
          hero.nodes.Hips.getWorldPosition(point)
          point.project(camera)
          return { id: g.action?.id, t: g.action?.t, x: point.x, y: point.y, hits: g.total }
        }, t),
      )
      await p.screenshot({ path: out + mode + '-' + t + '.jpg', quality: 92 })
    }
    console.log(
      mode,
      data.map((q) => [q.x.toFixed(2), q.y.toFixed(2)].join(',')),
      data.at(-1).hits,
    )
    assert.ok(data.slice(0, -1).every((d) => d.id === 'r' && Number.isFinite(d.x)))
    assert.equal(data.at(-1).id, undefined)
    await p.close()
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.deepEqual(errors, [])
}
