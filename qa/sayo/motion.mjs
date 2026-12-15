import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 940, height: 744 } })
  await page.goto('http://127.0.0.1:5177/?mode=sayo')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const res = await page.evaluate(() => {
    const { state, scene, frame } = qa
    qa.freeze()
    const boss = scene.getObjectByName('Sayo')
    const skin = boss.getObjectByProperty('isSkinnedMesh', true)
    const p = skin.geometry.attributes.position
    const feet = [[], []],
      v = skin.position.clone()
    const hands = ['LeftHand', 'RightHand'].map((name) => boss.getObjectByName(name))
    const joints = new Set(skin.skeleton.bones.map((b) => b.name))
    let count = 0
    for (const side of ['Left', 'Right'])
      for (const finger of ['Thumb', 'Pinky', 'Index', 'Ring', 'Middle'])
        for (const joint of [1, 2, 3]) {
          const name = side + 'Hand' + finger + joint
          if (!joints.has(name)) throw new Error('Missing finger joint ' + name)
          count++
        }
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05) feet[p.getX(i) < 0 ? 0 : 1].push(i)
    const rows = []
    for (const name of ['intro', 'idle', 'wire', 'sever', 'rake', 'dive', 'murder', 'silence', 'jump']) {
      state.reset()
      const g = qa.g,
        f = g.field
      if (name === 'intro') f.enter(g)
      else f.begin(g)
      f.idle = 50
      g.z = 7
      f.oz = 0
      f.resolve(g)
      frame(0.05, false)
      if (name === 'jump') f.leap(g, 'sever')
      else if (name !== 'idle' && name !== 'intro') f.conduct(g, name)
      const bound = name === 'intro' ? 8.3 : f.cast?.length || 1.02
      const last = hands.map((n) => n.quaternion.clone())
      let time = 0,
        phase = 0
      let minHeight = 1,
        maxHeight = -1,
        maxTurn = 0,
        slide = 0
      const ankle = ['LeftFoot', 'RightFoot'].map((name) => boss.getObjectByName(name))
      const ref = ankle.map((n) => n.getWorldPosition(v.clone()))
      for (let j = 0; j < bound * 60; j++) {
        frame(1 / 60, false)
        if (boss.position.y > 0.01) phase = 1
        else if (phase === 1) {
          phase = 2
          for (let l = 0; l < 2; l++) ankle[l].getWorldPosition(ref[l])
        }
        for (let k = 0; k < 2; k++) {
          const q = hands[k].quaternion
          const delta = (last[k].angleTo(q) * 180) / Math.PI
          if (delta > maxTurn) {
            time = j
            maxTurn = delta
          }
          last[k].copy(q)
          if (boss.position.y > 0.01) continue
          ankle[k].getWorldPosition(v)
          slide = Math.max(slide, Math.hypot(ref[k].x - v.x, ref[k].z - v.z))
          if (j % 2) continue
          let h = 3
          for (const i of feet[k]) {
            v.fromBufferAttribute(p, i)
            skin.applyBoneTransform(i, v)
            v.applyMatrix4(skin.matrixWorld)
            h = Math.min(h, v.y)
          }
          minHeight = Math.min(minHeight, h)
          maxHeight = Math.max(maxHeight, h)
        }
      }
      rows.push({
        name,
        minHeight: minHeight * 1000,
        maxHeight: maxHeight * 1000,
        maxTurn,
        time,
        slide: slide * 1000,
      })
    }
    return { count, rows }
  })
  console.log(res.count)
  for (const row of res.rows)
    console.log(
      row.name,
      ...Object.values(row)
        .slice(1)
        .map((v) => v.toFixed(2)),
    )
  assert.equal(res.count, 30)
  for (const row of res.rows) {
    assert.ok(row.minHeight > -3 && row.maxHeight < 11, row.name + ' sole clearance')
    assert.ok(row.slide < 2, row.name + ' planted foot drift')
    assert.ok(row.maxTurn < 12, row.name + ' abrupt wrist turn')
  }
} finally {
  await b.close()
}
