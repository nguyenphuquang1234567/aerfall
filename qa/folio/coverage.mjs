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
    await p.goto('http://127.0.0.1:5177/?mode=nemi&difficulty=hard')
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    const result = await p.evaluate(async () => {
      qa.freeze()
      const { danger } = await import('/src/folio/duel.js')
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
      for (const id of ['whale', 'fold', 'quill', 'keep', 'hare', 'final', 'mosaic', 'starpost']) {
        for (const edge of [false, true]) {
          if (edge && !['whale', 'fold', 'quill'].includes(id)) continue
          qa.state.reset()
          const { g, frame } = qa,
            f = g.field
          f.begin(g)
          f.ox = edge && id !== 'whale' ? 6 : 0
          f.oz = edge && id !== 'whale' ? -4 : 0
          g.x = 0
          g.z = 7
          f.resolve(g)
          f.conduct(g, id)
          if (edge) {
            g.x = 9.4 - f.ox
            g.z = -9 - f.oz
            f.resolve(g)
          }
          const a = f.cast
          for (const [i, beat] of a.beats.entries()) {
            for (let j = 0; j < 600 && a.t < beat + 0.001; j++)
              frame(Math.min(1 / 60, beat + 0.002 - a.t), false)
            if (a.fired !== i + 1) throw Error('Missing beat ' + id + i)
            const m = a.marks[i]
            const mesh = id === 'whale' || id === 'fold'
            const layer = mesh
              ? qa.effects.getObjectByName(
                  id === 'whale' ? 'RiftFX.Nemi.Undertow' : 'RiftFX.Nemi.Gatefold',
                )
              : qa.scene.children.find((o) => o.name === 'Folio · impact' && o.visible)
            if (!layer?.visible) throw Error('Missing layer ' + id + i)
            camera.position.set(-f.ox, 30, -f.oz)
            const copy = layer.clone()
            // Keep the live vertex deformation, isolate its silhouette from soft depth
            // and the player cutout. For decals use the actual fragment discard.
            if (mesh)
              copy.material = new T.ShaderMaterial({
                side: T.DoubleSide,
                defines: layer.material.defines,
                uniforms: layer.material.uniforms,
                vertexShader: layer.material.vertexShader,
                fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
              })
            gpu.render(copy, camera)
            gpu.readRenderTargetPixels(target, 0, 0, size, size, pixels)
            if (mesh) copy.material.dispose()
            let misses = 0,
              spill = 0,
              total = 0
            for (let j = 0; j < size * size; j++) {
              const x = ((((j % size) + 0.5) * 2) / size - 1) * rim,
                z = (1 - ((Math.floor(j / size) + 0.5) * 2) / size) * rim
              if (Math.hypot(x, z) > rim - 0.05) continue
              const covered = pixels[4 * j + 3] > 100
              const hit = a.extra ? threat(a, i, x, z) <= 0 : danger(m, x, z)
              if (hit) total++
              if (hit && !covered) misses++
              if (!hit && covered) spill++
            }
            rows.push({ id, i, edge, total, misses, spill })
          }
        }
      }
      target.dispose()
      gpu.dispose()
      return rows
    })
    console.table(result)
    assert.deepEqual(errors, [])
    for (const r of result) {
      assert.ok(r.total > 0)
      // Allow only subpixel antialiasing at the borders of the printed shapes.
      assert.ok((r.misses + r.spill) / r.total < 0.005, JSON.stringify(r))
    }
    await p.close()
  }
} finally {
  await browser.close()
}
