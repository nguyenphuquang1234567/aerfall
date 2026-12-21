import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir = 'work/record/fulmen/verify'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 240))
  })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5197/') + '?style=fulmen')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('q')
  await page.waitForFunction(() => qa.g.post && qa.sfx.ctx.state === 'running')
  await page.keyboard.press('p')
  await page.waitForFunction(() => qa.sfx.ctx.state === 'suspended')
  const t = await page.evaluate(() => qa.g.time)
  await page.waitForTimeout(284)
  await page.screenshot({ path: dir + '/pause.jpg' })
  assert.equal(await page.evaluate(() => qa.g.time), t)
  await page.click('#reset')
  await page.waitForFunction(
    () =>
      !qa.state.paused &&
      !qa.g.post &&
      !qa.g.action &&
      qa.sfx.ctx.state === 'running' &&
      !qa.sfx.active.size,
  )
  await page.keyboard.press('m')
  assert(await page.evaluate(() => qa.sfx.muted))
  await page.keyboard.press('m')
  assert(await page.evaluate(() => !qa.sfx.muted))
  const { records: report, stride } = await page.evaluate(() => {
    qa.freeze()
    const { hero, frame, camera } = qa
    const mesh = hero.hammer.mesh,
      attr = mesh.geometry.attributes.position
    const spine = mesh.position.clone(),
      fx = qa.effects.getObjectByName('Fulmen').children
    // With free look, the throw, remote strikes and recall may translate
    // with the player but must never change the angle or zoom on impact.
    qa.state.reset()
    const game = qa.g
    for (let i = 0; i < 30; i++) frame(1 / 60, false)
    const facing = camera.quaternion.clone(),
      lens = camera.fov
    for (const key of ['q', 'attack', 'attack', 'q']) {
      game.press(key)
      if (!game.action || (key === 'attack' && !game.action.remote)) throw Error('Expected remote combo')
      for (let i = 0; game.action && i < 120; i++) {
        frame(1 / 60, false)
        if (camera.fov !== lens || facing.angleTo(camera.quaternion) > 1e-6)
          throw Error('Hammer moved free camera during ' + key + ' at frame ' + i)
      }
    }
    // Follow a complete stride, a turn, a reversal and a stop. Measure
    // the actual rig after the run clip and the hand solver have both run.
    qa.state.reset()
    const runner = qa.g
    const h = hero.hammer
    const pos = (name) => hero.nodes[name].getWorldPosition(h.head.clone())
    const stride = { frames: 0, minFlex: 180, maxFlex: 0, minY: Infinity, gap: 0 }
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [0, -1],
      [0, 0],
    ]) {
      for (let j = 0; j < 54; j++) {
        const dt = runner.tick(1 / 60, dx, dz, false)
        hero.update(runner, dt)
        if (j >= 20 && (dx || dz)) {
          const elbow = pos('RightForeArm')
          const flex =
            (elbow.clone().sub(pos('RightArm')).angleTo(pos('RightHand').sub(elbow)) * 180) / Math.PI
          stride.minFlex = Math.min(stride.minFlex, flex)
          stride.maxFlex = Math.max(stride.maxFlex, flex)
        }
        stride.frames++
        stride.gap = Math.max(stride.gap, h.grip.distanceTo(h.palm))
        const m = mesh.matrixWorld.elements
        for (let i = 0; i < attr.count; i++) {
          const y = m[1] * attr.getX(i) + m[5] * attr.getY(i) + m[9] * attr.getZ(i) + m[13]
          stride.minY = Math.min(stride.minY, y)
        }
      }
    }
    if (!(stride.minY > 0 && stride.minFlex > 40 && stride.maxFlex < 120 && stride.gap < 1e-6))
      throw Error('Invalid carry ' + JSON.stringify(stride))
    const records = []
    const orientation = mesh.quaternion.clone()
    for (const hz of [30, 60, 120]) {
      const result = {
        hz,
        frames: 0,
        minY: 100,
        worstGrip: 0,
        maxRecoveryDegrees: 0,
        lowest: {},
        handOffs: 0,
        screen: 0,
        peak: 0,
        capacity: {},
        offscreen: 0,
      }
      for (const series of [
        [
          ['attack', 0.29],
          ['attack', 0.313],
          ['attack', 0.368],
          ['e', 0.491],
          ['f'],
          ['q'],
          ['attack'],
          ['attack'],
          ['attack'],
          ['q'],
          ['r'],
        ],
        [['q'], ['e'], ['dash'], ['f', 0.548], ['dash'], ['r']],
        [['q'], ['r']],
      ]) {
        qa.state.reset()
        const { g } = qa
        for (let i = 0; i < hz / 2; i++) frame(1 / hz, false)
        let wasOut = false
        for (const [key, duration] of series) {
          g.press(key)
          if (!g.action || (key !== 'attack' && key !== g.action.id))
            throw new Error('Cannot link ' + key + ' from ' + g.action?.id)
          for (let j = 0; j < 7 * hz && g.action && (!duration || g.action.t < duration); j++) {
            const a = g.action
            const label = (a.remote ? 'remote-' : a.recall ? 'recall-' : '') + a.id
            const caught = a.id === 'r' && a.t >= a.move.catch
            if (caught) orientation.copy(mesh.quaternion)
            frame(1 / hz, false)
            if (caught) {
              const delta = (orientation.angleTo(mesh.quaternion) * 180) / Math.PI
              result.maxRecoveryDegrees = Math.max(result.maxRecoveryDegrees, delta)
            }
            result.frames++
            const h = hero.hammer
            const at = +a.t.toFixed(4)
            if (!h.detached) {
              if (wasOut) result.handOffs++
              result.worstGrip = Math.max(result.worstGrip, h.grip.distanceTo(h.palm))
            }
            wasOut = h.detached
            const e = mesh.matrixWorld.elements
            let floor = Infinity
            for (let i = 0; i < attr.count; i++)
              floor = Math.min(
                floor,
                attr.getX(i) * e[1] + attr.getY(i) * e[5] + attr.getZ(i) * e[9] + e[13],
              )
            if (!Number.isFinite(floor + g.loft + camera.fov)) throw new Error('Nonfinite ' + label)
            if (floor < (result.lowest[label]?.[0] ?? 1e9)) result.lowest[label] = [floor, at]
            result.minY = Math.min(floor, result.minY)
            result.peak = Math.max(result.peak, g.loft)
            hero.nodes.Spine02.getWorldPosition(spine)
            if (a.id !== 'r') {
              spine.project(camera)
              const edge = Math.max(Math.abs(spine.x), Math.abs(spine.y))
              if (edge > 1) result.offscreen++
              if (edge > result.screen) {
                result.screen = edge
                result.edge = [label, at]
              }
            }
            for (const m of fx) {
              if (!m.visible) continue
              const geo = m.geometry,
                n = geo.drawRange.count,
                v = geo.attributes.position
              result.capacity[m.name] = Math.max(result.capacity[m.name] || 0, n / v.count)
              if (n > v.count) throw new Error(m.name + ' overflow ' + label + ' at ' + a.t)
              for (let i = 0; i < n * 3; i++)
                if (!Number.isFinite(v.array[i])) throw new Error('Nonfinite ' + m.name)
            }
          }
        }
      }
      records.push(result)
    }
    return { records, stride }
  })
  const replay = await page.evaluate(() => {
    const { hero, frame, effects, pipe } = qa
    const root = effects.getObjectByName('Fulmen')
    const runs = []
    for (let i = 0; i < 2; i++) {
      qa.state.reset()
      for (let j = 0; j < 35; j++) frame(1 / 60, false)
      const { g } = qa
      const hashes = []
      g.press('r')
      let mask = 0
      for (const time of [1.404, 2.51, 2.79, 3.227, 3.91, 3.99, 4.03, 4.13, 4.265, 4.51, 4.72]) {
        while (g.action.t < time) {
          if (!g.action.caught && g.action.t > 2.054) g.press('attack')
          frame(1 / 60, false)
        }
        frame(0)
        if (time === 3.99 || time === 4.03) {
          if (!g.action.caught || g.hits !== 3) throw Error('Expected a timed final hit')
          const { mesh, head } = hero.hammer
          if (Math.abs(mesh.scale.x - 5.06) > 0.001 || Math.abs(head.y - 1.304) > 0.002)
            throw Error('Final strike moved during impact')
          for (const name of ['Return stroke', 'Broken floor'])
            if (!root.getObjectByName('Fulmen • ' + name)?.visible) throw Error('Missing ' + name)
        }
        let hash = 17767
        for (const m of root.children) {
          if (!m.visible) continue
          mask |= 1 << root.children.indexOf(m)
          const { attributes, drawRange } = m.geometry
          for (const attr of Object.values(attributes)) {
            if (drawRange.count > attr.count) throw Error('Timed R overflow in ' + m.name)
            for (let j = 0; j < drawRange.count * attr.itemSize; j++)
              if (!Number.isFinite(attr.array[j])) throw Error('Nonfinite data in ' + m.name)
          }
          const v = attributes.position.array
          for (let n = 0; n < m.geometry.drawRange.count * 3; n++) {
            hash = Math.imul(hash ^ Math.round(v[n] * 10000), 16777619)
          }
        }
        hashes.push(hash)
      }
      while (g.action) frame(1 / 60, false)
      frame(0)
      runs.push({
        hashes,
        mask,
        active: root.children.filter((m) => m.visible).length,
        fx: pipe.stats.fx,
        geo: pipe.stats.geo,
        textures: pipe.stats.textures,
      })
    }
    qa.g.press('swap')
    frame(1 / 60)
    if (root.visible || hero.hammer.mesh.visible) throw Error('Fulmen visible after swap')
    return runs
  })
  console.log(stride)
  fs.writeFileSync(dir + '/report.json', JSON.stringify({ report, stride, replay, errors }, null, 2))
  assert.deepEqual(replay[0], replay[1])
  assert.equal(replay[0].mask, 0xff)
  assert.equal(replay[0].active + replay[0].fx, 0)
  for (const r of report)
    console.log(
      r.hz,
      r.frames,
      'hand',
      r.handOffs,
      r.worstGrip,
      'mesh',
      r.minY,
      'screen',
      r.offscreen,
      r.screen,
      r.edge,
      'max fill',
      Math.max(...Object.values(r.capacity)),
    )
  console.log(report.at(-1).lowest)
  assert.deepEqual(errors, [])
  for (const r of report) {
    assert(r.worstGrip < 0.00001 && r.handOffs >= 7)
    // Catch follow-through should take several frames even at 30 Hz.
    assert(r.maxRecoveryDegrees > 0 && r.maxRecoveryDegrees * r.hz < 1200)
    assert(r.peak >= 4.84)
    assert.equal(r.offscreen, 0)
    assert(r.minY >= -0.01)
  }
} finally {
  await browser.close()
}
