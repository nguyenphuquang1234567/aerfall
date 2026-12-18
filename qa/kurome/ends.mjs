import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await b.newPage({ viewport: { width: 1104, height: 648 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 300))
})
try {
  await page.goto('http://127.0.0.1:5177/?mode=kurome&style=viridia')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  for (const win of [true, false]) {
    const result = await page.evaluate(async (win) => {
      qa.freeze()
      if (!win) qa.state.reset()
      const { pilot } = await import('/qa/kurome/pilot.mjs')
      const { g, input, frame } = qa,
        f = g.field
      f.enter(g)
      f.begin(g)
      input.read = () => (win ? pilot(g) : [0, 0])
      for (let j = 0; j < 60 * 240 && f.state === 'duel'; j++) frame(1 / 60, j % 45 === 0)
      for (let j = 0; j < 95; j++) frame(1 / 60, j % 30 === 0)
      frame(0)
      return [f.state, f.fightTime, g.hp, f.life]
    }, win)
    console.log(result)
    await page.screenshot({ path: 'work/record/kurome/' + (win ? 'won' : 'lost') + '.jpg' })
    assert.equal(result[0], win ? 'won' : 'lost')
  }
  console.log(errors)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
