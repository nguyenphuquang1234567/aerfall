import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const label = process.argv[2] || 'after'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1512, height: 945 }, deviceScaleFactor: 2 })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 90)))
  await page.goto('http://127.0.0.1:5177/?mode=training')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(() => qa.sample('', 0))
  await page.keyboard.down('w')
  const results = await page.evaluate(() => {
    const { hero, g, sfx } = qa,
      mesh = hero.obj.getObjectByProperty('isSkinnedMesh', true),
      pos = mesh.geometry.attributes.position
    const p = mesh.position.clone(),
      feet = [[], []],
      rows = [],
      sounds = []
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i)
      if (p.y < 0.09) feet[p.x > 0 ? 0 : 1].push(i)
    }
    const original = sfx.play.bind(sfx)
    sfx.play = (key, ...args) => {
      if (key === 'step' || key === 'stepR') sounds.push([rows.length, args[2]])
      else return original(key, ...args)
    }
    const hips = hero.nodes.Hips
    const vec = (name) => p.setFromMatrixPosition(hero.nodes[name].matrixWorld)
    const loc = (name) => {
      vec(name)
      return [p.x - g.x, p.y, p.z - g.z].map((n) => Math.round(n * 1000))
    }
    for (let f = 1; f <= 225; f++) {
      qa.frame(1 / 60, false)
      const sole = feet.map((ids) => {
        let y = 100
        for (let i of ids) {
          mesh.getVertexPosition(i, p)
          p.applyMatrix4(mesh.matrixWorld)
          y = Math.min(y, p.y)
        }
        return Math.round(y * 1000)
      })
      rows.push({
        f,
        t: g.time,
        x: g.x,
        z: g.z,
        hip: loc('Hips'),
        left: loc('LeftFoot'),
        right: loc('RightFoot'),
        wrist: loc('RightHand'),
        sole,
        cycle: g.gait?.phase,
      })
    }
    return { rows, sounds }
  })
  await page.keyboard.up('w')
  fs.writeFileSync('qa/gait-' + label + '.json', JSON.stringify(results))
  const { rows, sounds } = results
  const active = rows.filter((r) => r.f > 20 && r.f < 164)
  console.log('sounds', JSON.stringify(sounds))
  for (const key of ['hip', 'left', 'right', 'wrist']) {
    const dist = active
      .slice(1)
      .map((r, i) => [r.f, Math.round(Math.hypot(...r[key].map((v, j) => v - active[i][key][j])))])
    console.log(key, dist.sort((a, b) => b[1] - a[1]).slice(0, 9), 'mm/frame')
  }
  console.log(
    [
      'frame  hips    feet Y[mm] L/R    dist from planted ankle[mm] L/R   phase',
      ...rows
        .slice(23, 70)
        .map((r, i) =>
          [
            r.f,
            r.hip.join('/'),
            r.sole.join('/'),
            [r.left[2], r.right[2]].join('/'),
            r.cycle?.toFixed(3),
            sounds.some((s) => s[0] === r.f - 1) ? '*' : '',
          ].join(' '),
        ),
    ].join('\n'),
  )
  if (label !== 'before') {
    const heights = sounds.map(([i, pan]) => rows[i].sole[pan < 0 ? 0 : 1])
    console.log('boot height at each sound trigger, mm', heights)
    assert.ok(
      sounds.length === 10 && sounds.every(([i, p], n) => i < 170 && (n % 2 === 0 ? p < 0 : p > 0)),
    )
    assert.ok(heights.every((y) => Math.abs(y) <= 9))
    for (const key of ['left', 'right', 'wrist']) {
      for (let i = 1; i < active.length; i++)
        assert.ok(
          Math.hypot(...active[i][key].map((v, j) => v - active[i - 1][key][j])) < 170,
          'pose discontinuity in ' + key,
        )
    }
  }
  if (!process.argv.includes('--quick')) {
    await page.goto(pathToFileURL('Aerfall.html').href + '?mode=training')
    await page.waitForFunction(() => !document.querySelector('#load'))
    await page.waitForTimeout(400)
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      window.stats = { size: [gl.drawingBufferWidth, gl.drawingBufferHeight], times: [], steps: [] }
      const orig = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.duration < 0.2) stats.steps.push(performance.now())
        return orig.apply(this, args)
      }
      let last
      function loop(now) {
        if (last) stats.times.push(now - last)
        last = now
        requestAnimationFrame(loop)
      }
      requestAnimationFrame(loop)
    })
    await page.keyboard.down('w')
    await page.waitForTimeout(3450)
    await page.keyboard.up('w')
    await page.waitForTimeout(320)
    const live = await page.evaluate(() => stats)
    fs.writeFileSync('qa/runlive-' + label + '.json', JSON.stringify(live))
    if (label !== 'before') assert.equal(live.steps.length, 10)
    const d = live.times.slice().sort((a, b) => a - b)
    console.log(
      'offline run',
      live.size,
      'fps',
      (1000 * d.length) / d.reduce((a, b) => a + b),
      'p95',
      d[Math.floor(0.95 * d.length)],
      'max',
      d.at(-1),
      'frames >25ms',
      d.filter((x) => x > 25).length,
      'steps',
      live.steps.length,
      live.steps.map((n) => Math.round(n - live.steps[0])),
    )
  }
} finally {
  await browser.close()
  console.log({ errors })
}
