import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('Enter')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  const summary = await page.evaluate(async () => {
    qa.freeze()
    const { g, scene, effects, sfx, frame } = qa
    const f = g.field
    await sfx.ready
    const ok = (condition, msg) => {
      if (!condition) throw Error(msg)
    }
    const boss = scene.getObjectByName('Kurome'),
      sword = scene.getObjectByName('Yatsufusa')
    const fx = effects.getObjectByName('Phantom Requiem')
    const ghost = fx.children.filter((o) => o.name.includes('negative'))
    const stream = fx.getObjectByName('Requiem • folded steel').geometry
    const u = fx.getObjectByName('Requiem • warning').material.uniforms
    // Rigid fittings are stored after the actual skeleton in the captured palette.
    const rigid = []
    boss.traverse((o) => {
      if (o.isMesh && !o.isSkinnedMesh) rigid.push(o)
    })
    const track = ghost[0].material.uniforms.bones.value.length - rigid.length + rigid.indexOf(sword)
    const reports = []
    let maxIndex = 0,
      peak = 0
    for (const hz of [30, 60, 120]) {
      f.begin(g)
      f.life = 18640
      f.poise = 10300
      f.open = 0
      f.move(g, 0, 0)
      g.x = f.x = 0
      g.z = f.z = 3.25
      f.conduct(g, 'phantom')
      const a = f.cast
      for (const k of [...a.music.map((r) => r[1]), ...a.orders.map((r) => r[4])])
        ok(sfx.buffers['kn_' + k]?.duration, 'Sound ' + k)
      const copies = new Map(),
        shots = [],
        minTip = [10, 10, 10, 10, 10],
        distance = [10, 10, 10, 10, 10]
      let last = 0,
        floor = 10
      for (let j = 0; j < 5 * hz && f.cast; j++) {
        frame(1 / hz, false)
        if (!f.cast) break
        const t = a.t,
          m = qa.camera.matrixWorld.elements
        if (t > 1) {
          ok(Math.cos(Math.atan2(m[8], m[10]) - qa.cam.yaw) > 0.9999, 'pan')
          ok(Math.abs(qa.camera.fov - 55) < 0.01, 'zoom')
        }
        ok(boss.visible !== a.vanished, 'Lost stance')
        if (f.current) {
          const p = f.current,
            b = u.shape.value[0],
            o = u.target.value[0]
          ok(
            b.x === p.from &&
              b.y === p.to &&
              b.z === p.r &&
              o.x === p.x &&
              o.y === p.z &&
              o.z === p.s &&
              o.w === p.c,
            'Warning',
          )
        }
        const n = stream.drawRange.count
        if (n) {
          const index = stream.index.array.subarray(0, n)
          const end = Math.max(...index)
          maxIndex = Math.max(maxIndex, end)
          ok(n <= stream.index.count && end < stream.attributes.position.count, 'overflow')
          ok(stream.attributes.position.array.subarray(0, 3 * end + 3).every(Number.isFinite), 'geometry')
        }
        peak = Math.max(peak, ghost.filter((o) => o.visible).length)
        for (const q of ghost)
          if (q.visible)
            ok(
              q.material.uniforms.bones.value.every((b) => b.elements.every(Number.isFinite)),
              'matrix',
            )
        for (const q of ghost)
          if (q.visible) {
            const b = q.material.uniforms.bones.value[track].elements
            if (copies.has(q))
              ok(
                b.every((v, i) => copies.get(q)[i] === v),
                'Moving snapshot',
              )
            else copies.set(q, b.slice())
          }
        const start = sword.getWorldPosition(qa.camera.position.clone()),
          tip = sword.localToWorld(start.clone().set(0.07, 1.027, 0))
        if (!a.vanished) floor = Math.min(floor, tip.y)
        for (const p of a.marks)
          if (Math.abs(p.time - t) < 0.049) {
            const local = (q) => [
              (q.x + f.ox - p.x) * p.c - (q.z + f.oz - p.z) * p.s,
              q.y,
              (q.x + f.ox - p.x) * p.s + (q.z + f.oz - p.z) * p.c,
            ]
            const x = local(start),
              y = local(tip)
            const dx = y[0] - x[0],
              dz = y[2] - x[2]
            const r = Math.min(1, Math.max(0, -(dx * x[0] + dz * x[2]) / (dx * dx + dz * dz)))
            const miss = Math.hypot(x[0] + r * dx, x[2] + r * dz)
            distance[p.index] = Math.min(miss, distance[p.index])
            minTip[p.index] = Math.min(minTip[p.index], tip.y)
            if (a.fired > last) {
              ok(miss < 0.105, 'Blade missed at ' + hz + ' Hz, hit ' + p.index + ' by ' + miss)
              shots.push([p.index, t, ...x, ...y, miss].map((z) => +z.toFixed(3)))
              last = a.fired
              frame(0)
            }
          }
        if (t > 2.18 && t < 2.32) {
          ok(ghost.filter((o) => o.visible).length === 4, 'Missing negatives')
          ok(!boss.visible, 'Silence')
        }
      }
      ok(shots.length === 5 && floor > 0 && copies.size === 5, 'Missing keys or floor penetration')
      ok(new Set([...copies.values()].map((b) => b.join(','))).size === 5, 'Repeated stance')
      reports.push({ hz, shots, distance, minTip, floor })
      ok(!fx.visible && boss.visible, 'Stale cast')
    }
    for (const end of ['stagger', 'lost']) {
      f.begin(g)
      f.life = 18640
      f.poise = 10300
      f.open = 0
      f.conduct(g, 'phantom')
      for (let j = 0; j < 136; j++) frame(1 / 60, false)
      ok(fx.visible && ghost.some((o) => o.visible), 'Missing poses on repeat')
      if (end === 'stagger') f.poise = 0
      else f.end(g, false)
      frame(1 / 60)
      ok(
        !fx.visible && boss.visible && !stream.drawRange.count && ghost.every((q) => !q.visible),
        'Stale ' + end,
      )
    }
    return { reports, maxIndex, peak }
  })
  console.log(JSON.stringify(summary))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
