// Track the actual rendered view through an uninterrupted combo, hitstops
// and lock-on recovery. A full orbit ends where it began, so sum the travel.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await p.goto('http://127.0.0.1:5297/?style=skymeasure&qa')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const reports = await p.evaluate(() => {
    qa.freeze()
    const { frame, cam, camera, state, hero } = qa
    const run = (reduced, lock, manual = 0) => {
      state.reset()
      state.lock = lock
      cam.reduce(reduced)
      const g = qa.g,
        v = hero.spear.tip.clone()
      for (let i = 0; i < 60; i++) frame(1 / 60, false)
      const start = cam.yaw
      if (manual) cam.orbit(manual, 0)
      frame(0, false)
      const deg = 180 / Math.PI
      const direction = () => {
        camera.getWorldDirection(v)
        return [Math.atan2(-v.x, -v.z), Math.asin(-v.y)]
      }
      let [yaw, pitch] = direction()
      if (Math.abs(yaw - (start - manual * 0.005)) > 1e-5) throw new Error('Lost manual heading')
      const shots = {},
        prev = camera.position.clone()
      const step = () => {
        frame(1 / 60, false)
        const id = g.action?.id || 'idle'
        const shot = (shots[id] ??= { yaw: 0, pitch: 0, peak: 0, step: 0, body: 0, fov: 0, roll: 0 })
        const [y, p] = direction()
        const delta = Math.abs(Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw))) * deg
        shot.yaw += delta
        shot.pitch += Math.abs(p - pitch) * deg
        shot.peak = Math.max(shot.peak, delta)
        shot.step = Math.max(shot.step, prev.distanceTo(camera.position))
        shot.roll = Math.max(shot.roll, Math.abs(camera.matrixWorld.elements[1]))
        shot.fov = Math.max(shot.fov, Math.abs(camera.fov - 43))
        for (const name of ['Hips', 'Head', 'LeftFoot', 'RightFoot', 'RightHand', 'LeftHand']) {
          hero.nodes[name].getWorldPosition(v).project(camera)
          shot.body = Math.max(shot.body, Math.abs(v.x), Math.abs(v.y))
        }
        prev.copy(camera.position)
        yaw = y
        pitch = p
      }
      for (const [id, end] of Object.entries({ a: 19, b: 24, c: 35, q: 66, e: 86, f: 84, r: 318 })) {
        g.press(id)
        let guard = 500
        while (g.action && (g.action.id !== id || g.action.t * 60 < end) && --guard) step()
        if (!guard || !shots[id]) throw new Error('Missed ' + id)
      }
      for (let i = 0; i < 90; i++) step()
      const list = Object.values(shots)
      return {
        reduced,
        lock,
        manual,
        yaw: list.reduce((s, x) => s + x.yaw, 0),
        pitch: list.reduce((s, x) => s + x.pitch, 0),
        peak: Math.max(...list.map((x) => x.peak)),
        body: Math.max(...list.map((x) => x.body)),
        damage: g.total,
        shots,
      }
    }
    return [run(false, true), run(true, true), run(false, false), run(false, true, -145)]
  })
  const json = JSON.stringify(reports, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v), 2)
  fs.mkdirSync('work/record/skymeasure', { recursive: true })
  fs.writeFileSync('work/record/skymeasure/camera.json', json)
  console.table(JSON.parse(json).map(({ shots, ...rest }) => rest))
  console.table(JSON.parse(json)[0].shots)
  for (const r of reports) {
    assert.equal(r.damage, 23414)
    assert.ok(r.yaw < 0.01 && r.pitch < 0.01, 'Automatic camera rotation during combo')
    for (const shot of Object.values(r.shots)) {
      assert.ok(shot.roll < 1e-6 && shot.fov < 0.01, 'Horizon or lens moved')
      assert.ok(shot.step < 0.32, 'Discontinuous camera move')
    }
    assert.ok(r.body < 0.95, 'Fighter left the safe frame')
  }
} finally {
  await browser.close()
}
