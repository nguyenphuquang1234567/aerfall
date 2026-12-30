import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const { BASE = 'http://127.0.0.1:5358/', BARE, QUIET } = process.env
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: QUIET ? 'reduce' : 'no-preference',
  })
  await page.goto(BASE + '?style=undertow&qa' + (BARE ? '&noFX' : ''))
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const stats = await page.evaluate(() => {
    const { frame, state, hero, camera } = qa
    qa.freeze()
    const result = {}
    const { blade, gun, tip } = hero.undertow,
      v = tip.clone()
    const minY = (m) => {
      const p = m.geometry.attributes.position,
        c = m.matrixWorld.elements
      let y = Infinity
      for (let i = 0; i < p.count; i++)
        y = Math.min(y, c[1] * p.getX(i) + c[5] * p.getY(i) + c[9] * p.getZ(i) + c[13])
      return y
    }
    for (const key of ['idle', 'dash', 'a', 'b', 'c', 'q', 'e', 'f', 'r']) {
      state.reset()
      frame(0.02, false)
      const g = qa.g
      const c = 'abc'.indexOf(key)
      if (c >= 0) {
        g.chain = c
        g.chainUntil = 1
      }
      if (key !== 'idle') g.press(c >= 0 ? 'attack' : key)
      const track = (result[key] = {})
      const record = (name, value, f, ref = '', min = false) => {
        if (!Number.isFinite(value)) throw Error(key + ' ' + f + ' ' + name)
        if (!track[name] || (min ? value < track[name][0] : value > track[name][0]))
          track[name] = [+value.toFixed(4), +f.toFixed(2), ref]
      }
      let prev = tip.clone()
      for (let n = 0; n < 650; n++) {
        frame(1 / 120, false)
        if (key === 'idle' ? n >= 312 : g.action?.id !== key) break
        const f = 60 * (g.action?.t ?? g.time)
        record('blade', minY(blade), f, '', true)
        record('gun', minY(gun), f, '', true)
        record('step', tip.distanceTo(prev), f)
        prev.copy(tip)
        if (key === 'r' && !g.bare && !qa.cam.reduced && f >= 10 && f < 36) continue
        for (const name of ['Head', 'LeftFoot', 'RightFoot', 'Hips']) {
          hero.nodes[name].getWorldPosition(v).project(camera)
          record('extremes', Math.max(Math.abs(v.x), Math.abs(v.y)), f, name)
          if (name === 'Hips') record('hips', Math.max(Math.abs(v.x), Math.abs(v.y)), f)
        }
      }
    }
    return result
  })
  console.table(
    Object.fromEntries(
      Object.entries(stats).map(([k, v]) => [
        k,
        Object.fromEntries(Object.entries(v).map(([key, val]) => [key, val.join(' ')])),
      ]),
    ),
  )
  for (const [key, checks] of Object.entries(stats)) {
    assert.ok(checks.blade[0] >= 0 && checks.gun[0] >= 0, key + ' weapon below floor')
    assert.ok(checks.hips[0] < 1, key + ' out of frame')
  }
} finally {
  await browser.close()
}
