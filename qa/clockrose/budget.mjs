import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'work/record/clockrose'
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
    await page.goto('http://127.0.0.1:5177/?mode=clockrose')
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
      const layer = (name) => qa.effects.getObjectByName('RiftFX.Clockrose.' + name)
      // Invalid instance values can turn emissive glass black without a GL error.
      function checkInstances() {
        for (const mesh of qa.effects.children) {
          if (!mesh.visible || !mesh.name.startsWith('RiftFX.Clockrose.')) continue
          const paint = mesh.geometry.attributes.paint.array.subarray(0, 4 * mesh.count)
          const matrix = mesh.instanceMatrix.array.subarray(0, 16 * mesh.count)
          if (!paint.every(Number.isFinite) || !matrix.every(Number.isFinite))
            throw Error('Non-finite instance data in ' + mesh.name)
        }
      }
      for (const move of ['idle', 'briar', 'flock', 'echo', 'lunge', 'dial', 'cocoon']) {
        state.reset()
        const g = qa.g,
          f = g.field
        f.begin(g)
        f.idle = 120
        f.oz = 0
        g.z = move === 'briar' ? 3 : 7
        f.resolve(g)
        if (move !== 'idle') f.conduct(g, move)
        const summary = { calls: 0, fx: 0, tris: 0, lit: 0 }
        const length = Math.ceil(60 * (f.cast?.length ?? 0.25))
        for (let j = 0; j < length; j++) {
          const draw = j % 5 === 0
          frame(1 / 60, draw)
          if (!draw) continue
          checkInstances()
          if (move === 'lunge' && j === 40 && layer('Winding bow').count !== 2)
            throw Error('Missing wind-up bow')
          if (move === 'lunge' && j === 75) {
            const lane = layer('Kiss imprint'),
              a = f.cast
            if (lane.count !== 1 || layer('Love knot').count !== 2 || layer('Lovebird').count !== 16)
              throw Error('Incomplete Wind-up Kiss impact')
            const m = lane.instanceMatrix.array
            if (
              Math.hypot(m[12] + f.ox - a.x, m[14] + f.oz - a.z) > 0.001 ||
              Math.abs(lane.geometry.attributes.paint.getX(0) - a.reach) > 0.001 ||
              Math.hypot(m[8] - Math.sin(a.yaw), m[10] - Math.cos(a.yaw)) > 0.001
            )
              throw Error('Kiss imprint moved away from the original telegraph')
          }
          if (move === 'echo' && j === 120 && layer('Heart locket').count !== 2)
            throw Error('Stationary marks must share one intact heart')
          if (move === 'cocoon' && j === 240 && layer('Rose lantern').count !== 24)
            throw Error('Incomplete cocoon')
          if (move === 'cocoon' && j === 425 && layer('Empress').count !== 2)
            throw Error('Expected both wings at full detonation')
          for (const key of ['calls', 'tris', 'fx'])
            summary[key] = Math.max(summary[key], pipe.stats[key])
          summary.lit = Math.max(summary.lit, lights.filter((l) => l.intensity > 0.001).length)
        }
        result[move] = summary
      }
      for (const broken of [false, true]) {
        state.reset()
        const g = qa.g,
          f = g.field
        f.begin(g)
        f.life = 1000
        f.oz = 0
        f.resolve(g)
        f.conduct(g, 'cocoon')
        for (let j = 0; j < (broken ? 188 : 425); j++) {
          if (broken && j === 168) g.damage(18000, { id: 'q' })
          frame(1 / 60, j % 6 === 0)
        }
        frame(0)
        checkInstances()
        if (broken) {
          if (layer('Rose lantern').geometry.attributes.paint.getZ(0) !== 1)
            throw Error('Cocoon did not respond to seal damage')
          if (
            !f.cast?.broken ||
            f.life !== 1000 ||
            layer('Empress').visible ||
            !layer('Blast front').visible
          )
            throw Error('Broken seal should vent without a damaging butterfly')
        } else if (f.state !== 'lost' || f.cast || !layer('Empress').visible)
          throw Error('Lethal blast was cut short')
      }
      state.reset()
      frame(0)
      if (
        layer('Rose lantern').visible ||
        layer('Rose glass').visible ||
        layer('Blast front').visible ||
        layer('Empress').visible
      )
        throw Error('Wish effects survived reset')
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
