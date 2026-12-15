import { chromium } from 'playwright'
import { hardMoves } from '../../src/rift/hard/score.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.stack))
  for (const [k, mode] of ['rift', 'clockrose', 'sayo', 'nemi'].entries()) {
    await p.goto('http://127.0.0.1:5177/?mode=' + mode + '&difficulty=hard')
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    const result = await p.evaluate(
      ({ ids, k }) => {
        qa.freeze()
        const root = qa.scene.getObjectByName(['Ilyra', 'Mirelle', 'Sayo', 'Nemi'][k])
        const hands = ['Left', 'Right'].map((s) => root.getObjectByName(s + 'Hand'))
        const feet = ['Left', 'Right'].map((s) => root.getObjectByName(s + 'Foot'))
        const last = hands.map((o) => o.quaternion.clone())
        const pts = feet.map((o) => o.position.clone())
        const v = root.position.clone(),
          q = root.quaternion.clone()
        const out = []
        for (const id of ids) {
          qa.state.reset()
          const { g, frame } = qa,
            f = g.field
          f.begin(g)
          f.oz = 0
          g.z = 6
          f.resolve(g)
          f.idle = 80
          frame(0.01, false)
          f.conduct(g, id)
          let turn = 0,
            step = 0,
            prev = false,
            at = 0
          for (let j = 0; f.cast && j < 700; j++) {
            frame(1 / 60, false)
            const ground = root.position.y < 0.0001
            for (let i = 0; i < 2; i++) {
              hands[i].getWorldQuaternion(q)
              const angle = (q.angleTo(last[i]) * 180) / Math.PI
              if (j && angle > turn) {
                turn = angle
                at = j / 60
              }
              last[i].copy(q)
              feet[i].getWorldPosition(v)
              if (prev && ground) step = Math.max(step, Math.hypot(pts[i].x - v.x, pts[i].z - v.z))
              pts[i].copy(v)
              if (!Number.isFinite(v.y + q.w)) throw Error(id + ' bad joint')
            }
            prev = ground
          }
          out.push({ id, turn, at, mm: step * 1000 })
        }
        return out
      },
      { k, ids: Object.keys(hardMoves).slice(k * 2, k * 2 + 2) },
    )
    console.table(result)
    for (const { id, turn, mm } of result) {
      assert.ok(turn < 27, id + ' hand rotation at 60 Hz')
      assert.ok(mm < 2, id + ' grounded ankle displacement in fixed-facing cast')
    }
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
