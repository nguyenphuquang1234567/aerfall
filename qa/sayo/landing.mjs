import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await b.newPage()
  await p.goto('http://127.0.0.1:5177/?mode=sayo')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const rows = await p.evaluate(() => {
    qa.freeze()
    const f = qa.g.field
    f.begin(qa.g)
    f.end(qa.g, true)
    const boss = qa.scene.getObjectByName('Sayo'),
      skin = boss.getObjectByProperty('isSkinnedMesh', true),
      v = boss.position.clone()
    const vals = []
    for (let i = 0; i < 180; i++) {
      qa.frame(1 / 60, false)
      if (i % 30 !== 29) continue
      const row = [(i + 1) / 60]
      for (const side of ['Left', 'Right']) {
        const joints = ['UpLeg', 'Leg', 'Foot'].map((k) => boss.getObjectByName(side + k))
        const fp = joints[2].getWorldPosition(v.clone()),
          kp = joints[1].getWorldPosition(v.clone())
        let sole = 3,
          knee = 3
        for (let j = 0; j < skin.geometry.attributes.position.count; j++) {
          v.fromBufferAttribute(skin.geometry.attributes.position, j)
          if (v.x * (side === 'Left' ? 1 : -1) < 0 || v.y > 0.88) continue
          skin.applyBoneTransform(j, v)
          v.applyMatrix4(skin.matrixWorld)
          if (v.distanceTo(fp) < 0.27) sole = Math.min(sole, v.y)
          if (v.distanceTo(kp) < 0.11) knee = Math.min(knee, v.y)
        }
        row.push(...[kp.y, knee, sole].map((n) => Math.round(n * 1000)))
      }
      vals.push(row)
    }
    return vals
  })
  // Distances in mm from skinned boot and knee vertices to the rooftop.
  console.table(rows)
  for (const [time, , , leftSole, , rightKnee, rightSole] of rows) {
    assert.ok(Math.abs(leftSole) < 4)
    assert.ok(rightSole >= -3)
    if (time >= 1.5) {
      assert.ok(Math.abs(rightSole) < 6)
      assert.ok(rightKnee >= -3 && rightKnee < 8)
    }
  }
} finally {
  await b.close()
}
