import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'work/record/beauty'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 400))
    })
    await page.goto('http://127.0.0.1:5177/?mode=rift')
    await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
    const metrics = await page.evaluate(() => {
      const { state, scene, frame, pipe } = qa
      const gl = document.querySelector('#game').getContext('webgl2')
      const lights = []
      scene.traverse((o) => {
        if (o.isPointLight) lights.push(o)
      })
      qa.freeze()
      const result = {}
      for (const move of ['idle', 'reprise', 'strings', 'keys', 'surge', 'cathedral', 'eclipse']) {
        state.reset()
        const g = qa.g,
          f = g.field
        f.begin(g)
        f.idle = 120
        f.oz = 0
        g.z = move === 'reprise' ? 3 : 7
        f.resolve(g)
        if (move !== 'idle') f.conduct(g, move)
        const summary = { calls: 0, fx: 0, tris: 0, lit: 0 }
        const length = Math.ceil(60 * (f.cast?.length ?? 0.25))
        for (let j = 0; j < length; j++) {
          const draw = j % 5 === 0
          frame(1 / 60, draw)
          if (!draw) continue
          for (const key of ['calls', 'tris', 'fx'])
            summary[key] = Math.max(summary[key], pipe.stats[key])
          summary.lit = Math.max(summary.lit, lights.filter((l) => l.intensity > 0.001).length)
        }
        result[move] = summary
      }
      state.reset()
      frame(0)
      return {
        result,
        lights: lights.length,
        excess: lights.some((l) => l.intensity > 0.001),
        hdr: pipe.stats.hdr,
        depth: pipe.stats.depth,
        coarse: matchMedia('(pointer:coarse)').matches,
        gl: gl.getError(),
      }
    })
    const { result, ...status } = metrics
    console.log(status, errors)
    console.table(result)
    assert.equal(status.gl, 0)
    assert.equal(status.coarse, touch)
    assert.equal(status.excess, false)
    assert.ok(status.lights <= (touch ? 1 : 3))
    assert.ok(Math.max(...Object.values(result).map((m) => m.fx)) + 1 <= (touch ? 20 : 45))
    assert.deepEqual(errors, [])
    fs.writeFileSync(out + (touch ? '/touch.json' : '/desktop.json'), JSON.stringify(metrics, null, 2))
    await page.close()
  }
} finally {
  await browser.close()
}
