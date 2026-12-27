// Verify the interpolants against the fitted skinned actor in the live build.
import { create, url } from '../setup.mjs'
import {
  palaceSteps,
  solsticeSteps,
  mirrorSteps,
  mirrorYaw,
  mirrorX,
  mirrorZ,
} from '../../../src/ice/polar.js'
import { evade } from '../controller.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p, errors } = await create(false, 1280, 720, url + '&difficulty=hard')
try {
  await p.evaluate('window.evade=' + evade.toString())
  const result = await p.evaluate(
    ({ palaceSteps, solsticeSteps, mirrorSteps, mirrorYaw, mirrorX, mirrorZ }) => {
      const root = qa.scene.getObjectByName('Ice Queen')
      const list = []
      root.traverse((o) => {
        if (o.isBone && /mixamorig(Left|Right)(Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase)$/.test(o.name))
          list.push(o)
      })
      const joint = (name) => root.getObjectByName('mixamorig' + name)
      const axis = (a, b, j = 0) => {
        const A = a.matrixWorld.elements,
          B = b.matrixWorld.elements,
          X = root.matrixWorld.elements
        return (A[12] - B[12]) * X[j] + (A[13] - B[13]) * X[j + 1] + (A[14] - B[14]) * X[j + 2]
      }
      const left = joint('LeftFoot'),
        right = joint('RightFoot')
      const L = joint('LeftLeg'),
        R = joint('RightLeg')
      const length = (o) => {
        const a = o.matrixWorld.elements,
          b = o.parent.matrixWorld.elements
        return Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14])
      }
      const reference = list.map(length),
        before = list.map((o) => o.quaternion.clone())
      const report = { bones: list.length, contactsMM: {}, contactFrames: {}, plantedMM: [] }
      const strips = []
      root.traverse((o) => {
        if (o.isBone && /^(Hair[0-6][1-5]|(Left|Right)(Drape1|Sleeve[1-4]))$/.test(o.name)) strips.push(o)
      })
      const local = strips.map((o) => o.quaternion.clone())
      const global = strips.map((o) => o.quaternion.clone())
      const q = global[0].clone()
      const dir = root.position.clone()
      const boots = []
      for (const id of ['palace', 'solstice']) {
        qa.state.reset()
        const { g, frame } = qa,
          f = g.field
        f.begin(g)
        f.move(g, 0, 0)
        f.resolve(g)
        f.conduct(g, id)
        const a = f.cast
        let peak = 0,
          at = [],
          lift = 0,
          feet = 1,
          knees = 1,
          drift = 0
        const cloth = { count: strips.length, hair: 0, sleeve: 0, cuff: 0, world: 0, spread: -Infinity }
        const frames = a.length * 60
        for (let i = 0; i < frames; i++) {
          const { x, z, stop } = evade(g),
            d = Math.hypot(x, z)
          qa.input.read = () => (d > stop ? [x / d, z / d, false] : [0, 0, false])
          frame(i ? 1 / 60 : 0, false)
          if (!f.cast || f.life !== 18640) throw Error('Lost cast ' + id + ' ' + a.t)
          if (i && i < frames - 1)
            strips.forEach((o, j) => {
              const angle = (o.quaternion.angleTo(local[j]) * 180) / Math.PI
              const key = o.name.includes('Drape')
                ? 'cuff'
                : o.name.includes('Sleeve')
                  ? 'sleeve'
                  : 'hair'
              if (i > 1) {
                cloth[key] = Math.max(cloth[key], angle)
                o.getWorldQuaternion(q)
                cloth.world = Math.max(cloth.world, (q.angleTo(global[j]) * 180) / Math.PI)
              }
              local[j].copy(o.quaternion)
              o.getWorldQuaternion(global[j])
              if (o.name === 'Hair35') {
                dir.setFromMatrixPosition(o.matrixWorld)
                cloth.spread = Math.max(
                  cloth.spread,
                  dir.y - root.getObjectByName('Hair31').matrixWorld.elements[13],
                )
              }
            })
          if (id === 'palace') {
            for (const m of mirrorSteps) {
              if (a.t < m.at - 1 / 60 || a.t > m.at + m.hold) continue
              report.contactFrames[m.joint] = (report.contactFrames[m.joint] || 0) + 1
              const clearance = m.joint.endsWith('ToeBase') ? 0.09 : 0.068
              const side = m.side * (mirrorX - clearance * Math.sin(mirrorYaw))
              const front = mirrorZ + clearance * Math.cos(mirrorYaw)
              const point = joint(m.joint).matrixWorld.elements
              report.contactsMM[m.joint] = Math.max(
                report.contactsMM[m.joint] || 0,
                Math.hypot(
                  f.ox + point[12] - (a.x + side * a.c + front * a.s),
                  point[13] - m.height,
                  f.oz + point[14] - (a.z - side * a.s + front * a.c),
                ) * 1000,
              )
            }
          }
          const plants = id === 'solstice' ? solsticeSteps : palaceSteps
          plants.forEach(([foot, start, end], index) => {
            const j = id === 'solstice' ? index + palaceSteps.length : index
            if (a.t < Math.max(0.22, start) || a.t > end) return
            const m = joint(foot + 'ToeBase').matrixWorld.elements
            const x = f.ox + m[12],
              z = f.oz + m[14]
            boots[j] ??= [x, z]
            report.plantedMM[j] = Math.max(
              report.plantedMM[j] || 0,
              1000 * Math.hypot(x - boots[j][0], z - boots[j][1]),
            )
          })
          if (a.height(a.t) > 0.42) {
            feet = Math.min(feet, axis(left, right))
            knees = Math.min(knees, axis(L, R))
            lift = Math.max(lift, Math.abs(axis(left, right, 4)))
          }
          list.forEach((o, j) => {
            const turn = (o.quaternion.angleTo(before[j]) * 180) / Math.PI
            if (i && turn > peak) {
              peak = turn
              at = [o.name, i / 60]
            }
            drift = Math.max(drift, Math.abs(length(o) - reference[j]))
            before[j].copy(o.quaternion)
          })
        }
        report[id] = { frames, peak, at, lift, feet, knees, cloth, driftMM: drift * 1000 }
      }
      return report
    },
    { palaceSteps, solsticeSteps, mirrorSteps, mirrorYaw, mirrorX, mirrorZ },
  )
  console.log(result)
  assert.deepEqual(errors, [])
  assert.equal(result.bones, 14)
  assert.equal(Object.keys(result.contactsMM).length, 4)
  for (const d of Object.values(result.contactsMM)) assert.ok(d < 5)
  assert.equal(result.plantedMM.length, solsticeSteps.length + palaceSteps.length)
  for (const frames of Object.values(result.contactFrames)) assert.ok(frames >= 7)
  for (const d of result.plantedMM) assert.ok(d < 1)
  fs.mkdirSync('work/record/ice-hard', { recursive: true })
  fs.writeFileSync('work/record/ice-hard/pose.json', JSON.stringify(result, null, 2))
  for (const id of ['palace', 'solstice']) {
    const r = result[id]
    assert.equal(r.cloth.count, 45)
    assert.ok(r.cloth.cuff > 0.5 && r.cloth.cuff < 7)
    assert.ok(r.cloth.hair < 12 && r.cloth.sleeve < 12 && r.cloth.world < 24)
    assert.ok(r.cloth.spread > -0.22)
    assert.ok(r.driftMM < 0.1)
    assert.ok(r.feet > 0.05 && r.knees > 0.09)
    assert.ok(r.lift > 0.3)
    assert.ok(r.peak < 6)
  }
} finally {
  await b.close()
}
