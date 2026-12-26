import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const hz = Number(process.env.HZ || 60)
fs.mkdirSync('work/record/skymeasure', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  p.on('pageerror', console.error)
  await p.goto('http://127.0.0.1:5297/?style=skymeasure&qa&noFX')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const rows = await p.evaluate((hz) => {
    qa.freeze()
    const { frame, hero, state, camera } = qa
    const out = [],
      s = hero.spear
    const mesh = hero.obj.getObjectByProperty('isSkinnedMesh', true)
    const idx = mesh.geometry.attributes.skinIndex
    const boots = [[], []]
    for (let i = 0; i < idx.count; i++) {
      const name = mesh.skeleton.bones[idx.getX(i)].name
      if (/Foot|Toe/.test(name)) boots[name.startsWith('Right') ? 0 : 1].push(i)
    }
    const pt = s.tip.clone()
    function foot(j) {
      let min = 99,
        x,
        z
      for (const i of boots[j]) {
        mesh.getVertexPosition(i, pt).applyMatrix4(mesh.matrixWorld)
        if (pt.y < min) {
          min = pt.y
          x = pt.x
          z = pt.z
        }
      }
      return [min, Math.hypot(x - s.butt.x, z - s.butt.z)]
    }
    for (const id of ['q', 'e', 'f', 'r', 'a', 'b', 'c']) {
      state.reset()
      frame(1 / hz, false)
      const g = qa.g
      // The second and third basic normally begin at the previous hit's reach.
      if (id === 'b' || id === 'c') {
        g.x = 0
        g.z = id === 'b' ? 1.76 : 1.53
        g.yaw = Math.PI
        for (let i = 0; i < hz / 3; i++) frame(1 / hz, false)
      }
      g.press(id)
      const prev = {}
      while (g.action) {
        g.stop = 0
        frame(1 / hz, false)
        if (!g.action) break
        const a = g.action,
          n = Math.round(a.t * 600) / 10
        const focus = ['Head', 'RightHand', 'RightFoot', 'LeftFoot', 'Hips', 'LeftHand']
        const xy = focus.map((k) =>
          hero.nodes[k].getWorldPosition(pt).project(camera).toArray().slice(0, 2),
        )
        const t = s.tip.clone().project(camera),
          b = s.butt.clone().project(camera)
        const grip = hero.twin.right.socket.getWorldPosition(pt).distanceTo(s.grip)
        hero.twin.left.socket.getWorldPosition(pt).sub(s.grip)
        const left = pt.addScaledVector(s.axis, -pt.dot(s.axis)).length()
        const joints = {}
        for (const k of s.actions.bones) {
          if (/Hand\w/.test(k)) continue
          const q = hero.nodes[k].quaternion
          if (prev[k]) joints[k] = (q.angleTo(prev[k]) * 180) / Math.PI
          prev[k] = q.clone()
        }
        const orient = pt.set(0, 1, 0)
        const local = [
          s.tip,
          s.butt,
          hero.nodes.RightFoot.getWorldPosition(pt.clone()),
          hero.nodes.LeftFoot.getWorldPosition(pt.clone()),
        ].map((p) => p.clone().applyAxisAngle(orient, -g.yaw).toArray())
        out.push({
          id,
          n,
          xy,
          local,
          t: [t.x, t.y],
          b: [b.x, b.y],
          tip: s.tip.toArray(),
          butt: s.butt.toArray(),
          hold: s.hold,
          hand: s.hand,
          grip,
          left,
          feet: [foot(0), foot(1)],
          joints,
        })
      }
    }
    return out
  }, hz)
  fs.writeFileSync(
    'work/record/skymeasure/metrics' + (hz === 60 ? '' : hz) + '.json',
    JSON.stringify(rows),
  )
  const max = (fn) => Math.max(...rows.map(fn))
  const drifts = {}
  for (const [id, from, to] of [
    ['q', 14, 36],
    ['r', 43, 167],
  ]) {
    const pinned = rows.filter((r) => r.id === id && r.n >= from && r.n <= to)
    const [x, y, z] = pinned[0].tip
    drifts[id] = Math.max(...pinned.map((r) => Math.hypot(r.tip[0] - x, r.tip[1] - y, r.tip[2] - z)))
    assert.ok(drifts[id] < 0.0001, id + ' planted tip moved')
  }
  const bounds = {
    hz,
    samples: rows.length,
    rightGrip: max((r) => (r.hold > 0.999 ? r.grip : 0)),
    leftGrip: max((r) => (r.hand > 0.999 ? r.left : 0)),
    body: max((r) => Math.max(...r.xy.flat().map(Math.abs))),
    ends: max((r) =>
      r.id === 'r' && r.n >= 80 && r.n <= 185 ? 0 : Math.max(...r.t.map(Math.abs), ...r.b.map(Math.abs)),
    ),
    floorPenetration: max((r) => Math.max(0, -r.feet[0][0], -r.feet[1][0])),
    perchGap: max((r) =>
      r.id === 'r' && r.n >= 119 && r.n <= 164 ? Math.abs(r.feet[0][0] - r.butt[1]) : 0,
    ),
    maxLocalStepDeg: max((r) => Math.max(...Object.values(r.joints), 0)),
    stakeDrift: drifts,
  }
  console.log(bounds)
  fs.writeFileSync('work/record/skymeasure/bounds-' + hz + '.json', JSON.stringify(bounds, null, 2))
  assert.ok(bounds.rightGrip < 0.001 && bounds.leftGrip < 0.01)
  assert.ok(bounds.floorPenetration < 0.0005 && bounds.perchGap < 0.006)
  assert.ok(bounds.body < 0.95)
  if (hz === 60) {
    const kick = rows.find((d) => d.id === 'c' && d.n === 19).local[2]
    assert.ok(Math.hypot(kick[0], kick[2]) < 0.48, 'spinning heel kick fell short of the target')
  }
} finally {
  await browser.close()
}
