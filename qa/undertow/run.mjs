// Check the rendered boots and loaded arm, including the frames between
// the keys of Run. A straight stride and a change of support stress
// different parts of the rig. Never average the two together.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const { BASE = 'http://127.0.0.1:5358/', RECORD = 'running' } = process.env
const out = 'work/record/undertow/stride'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(BASE + '?style=undertow&qa&noFX')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const rows = await page.evaluate(() => {
    qa.freeze()
    const { hero, state } = qa
    const { nodes, undertow } = hero
    const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true)
    const verts = skin.geometry.attributes.position
    const v = undertow.tip.clone()
    const legs = ['Right', 'Left'].map((side, i) => {
      const boot = []
      for (let k = 0; k < verts.count; k++)
        if (verts.getY(k) < 0.092 && +(verts.getX(k) > 0) === i) boot.push(k)
      return {
        side,
        boot,
        hip: nodes[side + 'UpLeg'],
        knee: nodes[side + 'Leg'],
        foot: nodes[side + 'Foot'],
      }
    })
    const world = (n) => n.getWorldPosition(v.clone())
    const all = {}
    for (const hz of [30, 60, 120, 144]) {
      const takes = (all[hz] = {})
      for (const test of [
        'straight',
        'corner',
        'turn',
        'strike',
        ...Array.from({ length: 8 }, (_, i) => 'brake' + i),
      ]) {
        const frames = (takes[test] = [])
        state.reset()
        const { g } = qa
        Object.assign(g, { x: -3, z: -5, yaw: 0 })
        hero.update(g, 0.12)
        for (const leg of legs) leg.prior = null
        const stop = test.startsWith('brake')
          ? 0.73 + 0.08 * +test.slice(-1)
          : test === 'straight'
            ? 2.17
            : 1.52
        let event
        const emit = g.emit
        g.emit = (type, e) => {
          if (type === 'step') event = e
          emit(type, e)
        }
        for (let n = 0; n < Math.round((stop + 0.43) * hz); n++) {
          const t = n / hz
          const corner = t >= 0.82 && test === 'corner'
          const turn = t >= 0.82 && test === 'turn'
          if (n === Math.round(0.82 * hz) && test === 'strike') g.press('attack')
          event = null
          const dt = g.tick(1 / hz, +(t < stop && corner), t >= stop || corner ? 0 : turn ? -1 : 1, false)
          hero.update(g, dt)
          const c = Math.cos(g.yaw),
            s = Math.sin(g.yaw)
          const row = {
            t,
            phase: g.gait.phase,
            yaw: g.yaw,
            speed: g.gait.speed,
            event,
            action: g.action?.id,
            y: nodes.Hips.position.y,
            tip: undertow.tip.y,
            separation: Infinity,
            legs: [],
          }
          const dir = v.clone().subVectors(undertow.tip, undertow.grip)
          const point = v.clone()
          for (const leg of legs) {
            const hip = world(leg.hip),
              knee = world(leg.knee),
              ankle = world(leg.foot)
            const a = knee.clone().sub(hip),
              b = ankle.clone().sub(knee)
            for (const p of [
              hip,
              knee,
              ankle,
              hip.clone().lerp(knee, 0.5),
              knee.clone().lerp(ankle, 0.5),
            ]) {
              const u = Math.min(
                1,
                Math.max(0, point.subVectors(p, undertow.grip).dot(dir) / dir.lengthSq()),
              )
              row.separation = Math.min(
                row.separation,
                point.copy(undertow.grip).addScaledVector(dir, u).distanceTo(p),
              )
            }
            let y = Infinity,
              idx
            for (const k of leg.boot) {
              skin.getVertexPosition(k, v).applyMatrix4(skin.matrixWorld)
              if (v.y < y) {
                y = v.y
                idx = k
              }
            }
            let slide = 0
            const prev = leg.prior
            if (prev && y < 0.017 && prev.y < 0.017) {
              skin.getVertexPosition(prev.idx, v).applyMatrix4(skin.matrixWorld)
              slide = Math.hypot(v.x - prev.x, v.z - prev.z)
            }
            skin.getVertexPosition(idx, v).applyMatrix4(skin.matrixWorld)
            const x = c * (knee.x - g.x) - s * (knee.z - g.z)
            const bend = (a.angleTo(b) * 180) / Math.PI
            const spin = prev ? (prev.rot.angleTo(leg.knee.quaternion) * 180) / Math.PI : 0
            row.legs.push({
              x,
              y,
              slide,
              bend,
              spin,
              side: leg.side,
              lateral: prev ? Math.abs(x - prev.k) : 0,
            })
            leg.prior = { k: x, x: v.x, z: v.z, y, idx, rot: leg.knee.quaternion.clone() }
          }
          frames.push(row)
        }
      }
    }
    return all
  })
  writeFileSync(out + '/' + RECORD + '.json', JSON.stringify(rows))
  for (const [hz, takes] of Object.entries(rows)) {
    const straight = takes.straight.filter((r) => r.t > 0.31 && r.t < 2.16)
    const steps = straight.filter((r) => r.event)
    const legs = straight.flatMap((r) => r.legs)
    const trans = Object.values(takes)
      .flat()
      .flatMap((r) => r.legs)
    const stepY = steps.map((r) => r.legs[+(r.event === 'left')].y)
    const stats = {
      steps: steps.length,
      atStepMm: 1000 * Math.max(...stepY),
      peakDriftMm: 1000 * Math.max(...legs.map((v) => v.slide)),
      lateralCm: ((100 * hz) / 60) * Math.max(...legs.map((v) => v.lateral)),
      kneeDeg: (hz / 60) * Math.max(...legs.map((v) => v.spin)),
      minKneeGapCm: 100 * Math.min(...straight.map((r) => r.legs[1].x - r.legs[0].x)),
      bladeCm: 100 * Math.min(...straight.map((r) => r.separation)),
      transitionDeg: (hz / 60) * Math.max(...trans.map((v) => v.spin)),
      transitionSlideMm: 1000 * Math.max(...trans.map((v) => v.slide)),
    }
    assert.equal(stats.steps, 6)
    assert.ok(
      steps.every((r, i) => !i || steps[i - 1].event !== r.event),
      'Duplicate footstep',
    )
    assert.ok(stats.atStepMm < 8, 'Footstep fired off the floor')
    assert.ok(stats.peakDriftMm < 3 && stats.transitionSlideMm < 10, 'Boot skating during support')
    assert.ok(stats.minKneeGapCm > 9 && stats.lateralCm < 3, 'Knees crossing or jumping sideways')
    assert.ok(stats.kneeDeg < 24 && stats.transitionDeg < 42, 'Knee snapped')
    assert.ok(stats.bladeCm > 20 && straight.every((r) => r.tip > 0.2), 'Blade near legs or floor')
    for (const [name, take] of Object.entries(takes)) {
      if (!name.startsWith('brake')) continue
      const stop = 0.73 + 0.08 * +name.slice(-1)
      for (const frame of take) {
        if (frame.t > stop + 0.12)
          assert.ok(
            frame.legs.some((l) => l.y < 0.017),
            name + ' lost support',
          )
      }
      assert.ok(
        take.at(-1).legs.every((l) => l.y < 0.017),
        name + ' failed to settle',
      )
    }
    console.log(hz, Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, +v.toFixed(2)])))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
