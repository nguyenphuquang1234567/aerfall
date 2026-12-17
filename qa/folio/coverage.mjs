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
          if (edge && !['whale', 'fold', 'quill', 'keep', 'final'].includes(id)) continue
          qa.state.reset()
          const { g, frame } = qa,
            f = g.field
          f.begin(g)
          f.ox = edge && id !== 'whale' && id !== 'final' ? 6 : 0
          f.oz = edge && id !== 'whale' && id !== 'final' ? -4 : 0
          g.x = 0
          g.z = 7
          f.resolve(g)
          if (edge && id === 'final') {
            g.x = -7
            g.z = 9
            f.resolve(g)
          }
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
            // The folded star rises above the print. Check both, independently.
            for (const raised of id === 'final' && i === 5 ? [false, true] : [false]) {
              const mesh = raised || id === 'whale' || id === 'fold'
              const layer = mesh
                ? qa.effects.getObjectByName(
                    raised
                      ? 'RiftFX.Nemi.Folded compass'
                      : id === 'whale'
                        ? 'RiftFX.Nemi.Undertow'
                        : 'RiftFX.Nemi.Gatefold',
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
              rows.push({ id: raised ? 'polaris' : id, i, edge, total, misses, spill })
            }
            if (id === 'keep' || id === 'quill') {
              for (let j = 0; j < 7; j++) frame(1 / 60, false)
              frame(0)
              const parts =
                id === 'keep'
                  ? ['Keep', 'Gatefold crest', 'Pennants']
                  : ['Wet brush', 'Ink barbs', 'Ink drops']
              for (const part of parts) {
                const key = 'RiftFX.Nemi.' + part
                const o = qa.effects.getObjectByName(key) ?? qa.scene.getObjectByName(key)
                if (
                  !o?.visible ||
                  !o.count ||
                  !o.instanceMatrix.array.subarray(0, 16 * o.count).every(Number.isFinite)
                )
                  throw Error('Missing print layer ' + part)
                const matrices = o.instanceMatrix.array
                if (part === 'Keep' || part === 'Ink barbs') {
                  for (let n = 0; n < o.count; n++) {
                    const x = matrices[16 * n + 12] + f.ox
                    const z = matrices[16 * n + 14] + f.oz
                    if (Math.hypot(x, z) > rim + 0.001 || !danger(m, x, z))
                      throw Error('Detached print ' + part)
                  }
                }
              }
              if (qa.effects.getObjectByName('RiftFX.Nemi.Surf').visible)
                throw Error('Unexpected surf on ' + id)
            }
          }
        }
      }
      // Keep the impact which ended the fight, never the next warning.
      const layer = (id) => qa.effects.getObjectByName('RiftFX.Nemi.' + id)
      const solid = (id) => qa.scene.getObjectByName('RiftFX.Nemi.' + id)
      for (const lethal of [false, true]) {
        qa.state.reset()
        const { g, frame } = qa
        const f = g.field
        f.begin(g)
        f.oz = 0
        if (lethal) f.life = 1
        g.z = 7
        f.resolve(g)
        f.conduct(g, 'final')
        const samples = [
          [1.26, 'Star swallow'],
          [2.83, 'Skybound pages'],
          [5.32, 'Wing strokes'],
          [7.57, 'Wing strokes'],
          [9.49, 'Star silk'],
          [11.58, 'Star silk'],
          [12.86, 'Star swallow'],
          [14.22, 'Twin crescents'],
          [14.98, 'Star chart'],
          [15.17, 'Silver pinions'],
          [15.28, 'Star pins'],
          [17.16, 'Polaris'],
          [17.67, 'Folded compass'],
          [17.79, 'Daybreak prism'],
          [18.06, 'Gilded remiges'],
          [18.4, 'First light'],
        ]
        let time = 0
        for (const [at, name] of samples) {
          while (time < at) {
            frame(1 / 60, false)
            time += 1 / 60
          }
          frame(0)
          if (at > 12 && (layer('Wing strokes').visible || layer('Wet edge').visible))
            throw Error('Ink stroke reused on ' + name)
          const obj = solid(name) ?? layer(name)
          if (
            !obj?.visible ||
            !obj.count ||
            !obj.instanceMatrix.array.subarray(0, 16 * obj.count).every(Number.isFinite)
          )
            throw Error('Lost illustration ' + name + ' at ' + at)
          if (at === 15.17 && obj.count !== (matchMedia('(pointer: coarse)').matches ? 12 : 16))
            throw Error('Incomplete moon wings')
          if (at === 17.79 && obj.count !== 8) throw Error('Incomplete prism')
          if (at === 17.16 && (solid('Star swallow').visible || layer('Silver pinions').visible))
            throw Error('Wingbeat overlaps Polaris')
          if (at === 18.4 && (layer('Daybreak prism').visible || solid('Polaris').visible))
            throw Error('Prism overlaps sunrise')
          if (lethal && at > 5.2) {
            if (f.state !== 'lost' || f.cast) throw Error('Death did not stop cast')
            for (let j = 0; j < 90; j++) frame(1 / 60, false)
            frame(0)
            if (layer('Wing strokes').visible || solid('Skybound pages').visible)
              throw Error('stale last stroke')
            break
          }
        }
        qa.state.reset()
        frame(0)
        for (const [, name] of samples)
          if ((solid(name) ?? layer(name)).visible) throw Error(name + ' survived restart')
      }
      for (const lethal of [false, true]) {
        qa.state.reset()
        const { g, frame } = qa,
          f = g.field
        f.begin(g)
        f.ox = 4
        f.oz = -3
        g.x = -3
        g.z = 9
        f.resolve(g)
        if (lethal) f.life = 1000
        f.conduct(g, 'hare')
        const a = f.cast
        let elapsed = 0
        for (const beat of a.beats) {
          while (elapsed < beat - 0.25) {
            frame(1 / 60, false)
            elapsed += 1 / 60
          }
          frame(0)
          const stream = layer('Comet ink')
          if (
            !stream.visible ||
            stream.count !== 1 ||
            !stream.geometry.attributes.position.array.every(Number.isFinite)
          )
            throw Error('Missing hare flight')
          // At +50 ms the next hare can launch. Check the gap, then the splash.
          while (elapsed < beat + 0.018) {
            frame(1 / 60, false)
            elapsed += 1 / 60
          }
          frame(0)
          if (stream.visible) throw Error('Hare trail outlived landing')
          while (elapsed < beat + 0.16) {
            frame(1 / 60, false)
            elapsed += 1 / 60
          }
          frame(0)
          const paw = layer('Quill splash')
          const mark = a.marks[a.fired - 1]
          if (!paw.visible || !layer('Ink drops').visible || !layer('Paper scraps').visible)
            throw Error('Incomplete paw impact')
          const matrices = paw.instanceMatrix.array
          for (let i = 0; i < paw.count; i++) {
            const x = matrices[16 * i + 12] + f.ox - mark.x
            const z = matrices[16 * i + 14] + f.oz - mark.z
            if (!(Math.hypot(x, z) < mark.w)) throw Error('Splash detached from the mark')
          }
          if (lethal) {
            if (f.cast || f.state !== 'lost') throw Error('Lethal paw failed to end duel')
            break
          }
        }
        for (let i = 0; i < 34; i++) frame(1 / 60, false)
        frame(0)
        if (layer('Quill splash').visible || layer('Ink drops').visible || layer('Paper scraps').visible)
          throw Error('Stale paw impact')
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
