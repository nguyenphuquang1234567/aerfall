// Run against the dev server. Render the footprint directly overhead and
// compare it with the combat rules, independent of bloom, actors and camera.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  for (const touch of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: 904, height: 550 },
      hasTouch: touch,
      isMobile: touch,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-550))
    })
    await p.goto('http://127.0.0.1:5177/?mode=clockrose&difficulty=hard')
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    const result = await p.evaluate(async () => {
      qa.freeze()
      const { threat } = await import('/src/rift/hard/score.js')
      const { rim } = await import('/src/rift/duel.js')
      const T = await import('/node_modules/three/build/three.module.js')
      const gpu = new T.WebGLRenderer()
      const size = 360
      const target = new T.WebGLRenderTarget(size, size)
      gpu.setRenderTarget(target)
      gpu.setClearAlpha(0)
      const camera = new T.OrthographicCamera(-rim, rim, rim, -rim, 0.1, 80)
      camera.rotation.x = -Math.PI / 2
      const pixels = new Uint8Array(4 * size * size)
      const rows = []
      const { frame } = qa
      const layer = (name) => qa.effects.getObjectByName('RiftFX.Clockrose.' + name)
      for (const edge of [false, true]) {
        qa.state.reset()
        const g = qa.g,
          f = g.field
        f.begin(g)
        f.ox = edge ? 4 : 0
        f.oz = edge ? -3 : 0
        g.x = edge ? -3 : 0
        g.z = edge ? 10 : 7
        f.idle = 120
        f.resolve(g)
        f.conduct(g, 'pendulum')
        const a = f.cast
        for (const [i, beat] of a.beats.entries()) {
          // Step sideways after each lock to catch a retargeted imprint.
          g.x += i ? -2 : 3
          g.z += i ? 1 : 1.7
          for (let n = 0; n < 200 && a.t < beat + 0.001; n++)
            frame(Math.min(1 / 60, beat + 0.002 - a.t), false)
          frame(0)
          const impact = qa.scene.getObjectByName('Waltz · impact')
          if (!impact.visible || a.fired !== i + 1)
            throw Error('Missing beat ' + [i, edge, a.t, a.fired, impact.visible, f.state])
          const bob = layer('Rose watch'),
            m = a.marks[i]
          const mat = bob.instanceMatrix.array
          if (!bob.visible || Math.hypot(mat[12] + f.ox - m.x, mat[14] + f.oz - m.z) > 0.06)
            throw Error('Weight missed the mark')
          camera.position.set(-f.ox, 30, -f.oz)
          gpu.render(impact.clone(), camera)
          gpu.readRenderTargetPixels(target, 0, 0, size, size, pixels)
          let misses = 0,
            spill = 0,
            total = 0
          for (let j = 0; j < size * size; j++) {
            const x = ((((j % size) + 0.5) * 2) / size - 1) * rim,
              z = (1 - ((Math.floor(j / size) + 0.5) * 2) / size) * rim
            if (Math.hypot(x, z) > rim - 0.05) continue
            const covered = pixels[4 * j + 3] > 100
            const hit = threat(a, i, x, z) <= 0
            if (hit) total++
            if (hit && !covered) misses++
            if (!hit && covered) spill++
          }
          rows.push({ touch: matchMedia('(pointer:coarse)').matches, edge, i, total, misses, spill })
          for (let j = 0; j < 8; j++) frame(1 / 60, false)
          frame(0)
          const leaves = layer('Gilded leaves')
          if (!leaves.visible) throw Error('Missing impact fragments')
          for (let n = 0; n < leaves.count; n++) {
            const m = leaves.instanceMatrix.array
            const x = m[16 * n + 12] + f.ox,
              z = m[16 * n + 14] + f.oz
            if (Math.hypot(x, z) > rim || threat(a, i, x, z) > 0) throw Error('Fragment outside lane')
          }
        }
      }
      qa.state.reset()
      frame(0)
      if (layer('Rose watch').visible || qa.scene.getObjectByName('Waltz · impact').visible)
        throw Error('Waltz survived reset')
      target.dispose()
      gpu.dispose()
      return rows
    })
    console.table(result)
    assert.deepEqual(errors, [])
    for (const r of result) {
      assert.ok(r.total > 0)
      assert.equal(r.misses + r.spill, 0, JSON.stringify(r))
    }
    await p.close()
  }
} finally {
  await browser.close()
}
