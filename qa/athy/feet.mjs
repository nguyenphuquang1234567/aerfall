import { create, out } from './setup.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { b, p, errors, capture } = await create(false, 1280, 720)
try {
  const pose = await p.evaluate(() => {
    const root = qa.scene.getObjectByName('Princess')
    const m = root.getObjectByProperty('isSkinnedMesh', true)
    const { position: pos, skinIndex: ids } = m.geometry.attributes
    const v = root.position.clone(),
      w = v.clone()
    const shoes = []
    for (let j = 0; j < pos.count; j++) {
      if (ids.getX(j) >= 16 && ids.getX(j) <= 23) shoes.push(j)
    }
    let distance = 0
    for (let i = 0; i < 241; i++) {
      if (i) qa.frame(1 / 60, false)
      if (i % 12) continue
      for (const j of shoes) {
        v.fromBufferAttribute(pos, j)
        m.applyBoneTransform(j, w.copy(v))
        distance = Math.max(distance, v.distanceTo(w))
      }
    }
    qa.frame(0)
    return { vertices: shoes.length, distance }
  })
  console.log('portrait', pose)
  await capture('bind')
  assert.ok(pose.vertices > 3000 && pose.distance < 0.00001)
  const report = await p.evaluate(() => {
    const { frame, state, scene } = qa
    const root = scene.getObjectByName('Princess')
    const m = root.getObjectByProperty('isSkinnedMesh', true)
    const boots = ['Left', 'Right'].map((s) => root.getObjectByName(s + 'Foot'))
    const feet = boots.map(() => root.position.clone()),
      prev = feet.map((v) => v.clone())
    const pos = m.geometry.attributes.position,
      toe = [-1, -1],
      v = root.position.clone(),
      w = v.clone()
    for (let j = 0; j < pos.count; j++) {
      const k = pos.getX(j) > 0 ? 0 : 1
      if (pos.getY(j) < -0.92 && (toe[k] === -1 || pos.getZ(j) > pos.getZ(toe[k]))) toe[k] = j
    }
    const result = []
    for (const hz of [30, 60, 120]) {
      state.reset()
      const g = qa.g,
        f = g.field
      f.begin(g)
      f.idle = 60
      f.ox = f.oz = 0
      let peak = 0,
        frames = 0,
        stance = 0,
        fastest = 0,
        prior = 0
      for (let i = 0; i < hz * 5; i++) {
        const t = i / hz,
          heading = t < 0.6 ? 0 : t < 1.7 ? Math.PI * 0.92 : t < 3 ? -1.05 : 0.81
        g.x = 5 * Math.sin(heading)
        g.z = 5 * Math.cos(heading)
        f.resolve(g)
        frame(1 / hz, false)
        fastest = Math.max(fastest, Math.abs(f.yaw - prior) * hz)
        prior = f.yaw
        for (let k = 0; k < 2; k++) {
          prev[k].copy(feet[k])
          m.applyBoneTransform(toe[k], v.fromBufferAttribute(pos, toe[k]))
          feet[k].copy(v).applyMatrix4(m.matrixWorld)
          feet[k].x += f.ox
          feet[k].z += f.oz
        }
        if (i > 0) {
          const d = Math.min(prev[0].distanceTo(feet[0]), prev[1].distanceTo(feet[1]))
          peak = Math.max(peak, d)
          if (d < 0.0001) stance++
          frames++
        }
      }
      let idleError = 0
      for (let j = 0; j < pos.count; j++) {
        const idx = m.geometry.attributes.skinIndex.getX(j)
        if (idx < 16 || idx > 23) continue
        v.fromBufferAttribute(pos, j)
        m.applyBoneTransform(j, w.copy(v))
        idleError = Math.max(idleError, w.distanceTo(v))
      }
      result.push({ hz, peak, stance, frames, fastest, idleError })
    }
    return result
  })
  console.table(report)
  fs.writeFileSync(out + 'feet.json', JSON.stringify({ pose, report }))
  for (const r of report) {
    assert.ok(r.idleError < 0.00001)
    assert.ok(r.peak < 0.0001)
    assert.ok(r.fastest <= 5.901)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
