// Run against the dev server. Render the footprint directly overhead and
// compare it with the combat rules, independent of bloom, actors and camera.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const mode = process.argv.includes('--sayo') ? 'sayo' : 'rift'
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
    await p.goto('http://127.0.0.1:5177/?mode=' + mode + '&difficulty=hard')
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    const result = await p.evaluate(async ({ mode, warnings }) => {
      qa.freeze()
      const { danger } = await import('/src/' + mode + '/duel.js')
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
      for (const id of mode === 'sayo'
        ? ['knot', 'wire', 'dive', 'murder']
        : ['surge', 'cathedral', 'strings', 'reprise', 'keys', 'lastBow', 'cadence', 'requiem']) {
        for (const edge of [false, true]) {
          if (edge && id === 'cathedral') continue
          qa.state.reset()
          const { g, frame } = qa,
            f = g.field
          f.begin(g)
          f.ox = edge && id !== 'lastBow' ? 6 : 0
          f.oz = edge && id !== 'lastBow' ? -4 : 0
          g.x = edge ? (id === 'lastBow' ? -9.9 : 2.4) : 0
          g.z = edge ? 7.37 : 7
          f.resolve(g)
          f.conduct(g, id)
          const a = f.cast
          const surfaces = {
            wire: 'RiftFX.Sayo.Nightfall print',
            murder: 'RiftFX.Sayo.Nightfall print',
            dive: 'RiftFX.Sayo.Eave fracture',
            knot: 'RiftFX.Sayo.Knot imprint',
            surge: 'RiftFX.Tidal footprint',
            strings: 'RiftFX.Stave',
            reprise: 'RiftFX.Peony print',
          }
          const times =
            id === 'dive'
              ? [1.56, 2.17, 2.65]
              : id === 'murder'
                ? a.beats.map((b, i) => (i < 3 ? b + 0.71 : b))
                : id === 'surge'
                  ? [1.22, 1.52, 1.89, 2.25, ...(edge ? [2.75] : [])]
                  : a.beats
          for (const [i, beat] of times.entries()) {
            // Separate Liora's two marks and rotate both stroking axes.
            if (id === 'lastBow' && edge && i === 1) {
              g.x += 2.4
              f.resolve(g)
            }
            if (id === 'requiem' && edge && i === 2) a.chord = true
            for (let j = 0; j < 700 && a.t < beat + 0.001; j++)
              frame(Math.min(1 / 60, beat + 0.002 - a.t), false)
            if (a.t < beat) throw Error('Missing beat ' + id + i)
            const surface = id === 'cadence' ? 'RiftFX.Hard.' + (i ? 'innerFan' : 'fan') : surfaces[id]
            // With --warnings, isolate Ilyra’s markings instead of the impact mesh.
            const mesh = !!surface && !(warnings && mode === 'rift' && !a.extra)
            const layer = mesh
              ? qa.effects.getObjectByName(surface)
              : qa.scene.getObjectByName(a.extra ? 'Ilyra · impact' : 'Rift • stage markings')
            if (!layer?.visible) throw Error('Missing layer ' + id + i)
            camera.position.set(-f.ox, 30, -f.oz)
            const copy = layer.clone()
            // Isolate the displaced surface. For simultaneous
            // warnings read just this beat's signed distance before decoration.
            if (mesh) {
              copy.material = new T.ShaderMaterial({
                side: T.DoubleSide,
                defines: layer.material.defines,
                uniforms: layer.material.uniforms,
                vertexShader: layer.material.vertexShader,
                fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
              })
            } else if (!a.extra) {
              // Riptide moves its one band over time. Every sample reads beat zero.
              copy.material = layer.material.clone()
              copy.material.fragmentShader = copy.material.fragmentShader.replace(
                'float u=clamp(1.-left/duration,0.,1.);',
                `
              if(i==${id === 'surge' ? 0 : i}){gl_FragColor=vec4(vec3(1.),sd<0.?1.:0.);return;}
              float u=0.;continue;`,
              )
            }
            gpu.render(copy, camera)
            gpu.readRenderTargetPixels(target, 0, 0, size, size, pixels)
            if (mesh || !a.extra) copy.material.dispose()
            let misses = 0,
              spill = 0,
              total = 0
            for (let j = 0; j < size * size; j++) {
              const x = ((((j % size) + 0.5) * 2) / size - 1) * rim,
                z = (1 - ((Math.floor(j / size) + 0.5) * 2) / size) * rim
              if (Math.hypot(x, z) > rim - 0.05) continue
              const covered = pixels[4 * j + 3] > 100
              const hit = a.extra ? threat(a, i, x, z) <= 0 : danger(a, i, x, z)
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
    }, { mode, warnings: process.argv.includes('--warnings') })
    console.table(result)
    assert.deepEqual(errors, [])
    for (const r of result) {
      if (!r.total) {
        assert.equal(r.id, 'requiem')
        assert.equal(r.spill, 0)
        continue
      }
      // Allow only subpixel antialiasing at the borders of the printed shapes.
      assert.ok((r.misses + r.spill) / r.total < 0.005, JSON.stringify(r))
    }
    await p.close()
  }
} finally {
  await browser.close()
}
