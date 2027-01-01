// Verify the interpolants against the fitted skinned actor in the live build.
import { create, url } from '../setup.mjs'
import { tornadoSteps, solsticeSteps } from '../../../src/ice/polar.js'
import { evade } from '../controller.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p, errors } = await create(false, 1280, 720, url + '&difficulty=hard')
try {
  await p.evaluate('window.evade=' + evade.toString())
  const result = await p.evaluate(
    ({ tornadoSteps, solsticeSteps }) => {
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
      const report = { bones: list.length, plantedMM: [], freeBootBelowMM: 0 }
      const body = root.getObjectByName('Body')
      const skin = body.geometry.attributes.skinIndex
      const indices = { Left: [], Right: [] }
      for (let i = 0; i < skin.count; i++) {
        const part = body.skeleton.bones[skin.getX(i)].name.match(/(Left|Right)(Foot|ToeBase)$/)
        if (part) indices[part[1]].push(i)
      }
      const vertex = root.position.clone()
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
          soleMM = 0,
          at = [],
          lift = 0,
          feet = 1,
          knees = 1,
          drift = 0
        const cloth = { count: strips.length, hair: 0, sleeve: 0, cuff: 0, world: 0, spread: -Infinity }
        const frames = a.length * 60
        // Inspect the interpolated soles between baked keys. Keep the rotation
        // limits and contact frame counts in their original 60 Hz units.
        for (let sample = 0; sample < frames * 4; sample++) {
          const i = sample / 4
          const baked = sample % 4 === 0
          const { x, z, stop } = evade(g),
            d = Math.hypot(x, z)
          qa.input.read = () => (d > stop ? [x / d, z / d, false] : [0, 0, false])
          frame(sample ? 1 / 240 : 0, false)
          if (!f.cast || f.life !== 18640) throw Error('Lost cast ' + id + ' ' + a.t)
          if (baked && i && i < frames - 1)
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
          const plants = id === 'solstice' ? solsticeSteps : tornadoSteps
          plants.forEach(([foot, start, end], index) => {
            const j = id === 'solstice' ? index + tornadoSteps.length : index
            if (a.t < (id === 'palace' ? start : Math.max(0.22, start)) || a.t > end) return
            let sole = Infinity
            for (const k of indices[foot])
              sole = Math.min(sole, body.getVertexPosition(k, vertex).applyMatrix4(body.matrixWorld).y)
            soleMM = Math.max(soleMM, Math.abs(sole) * 1000)
            if (id === 'palace') {
              for (const k of indices[foot === 'Left' ? 'Right' : 'Left']) {
                const y = body.getVertexPosition(k, vertex).applyMatrix4(body.matrixWorld).y
                report.freeBootBelowMM = Math.max(report.freeBootBelowMM, -1000 * y)
              }
              // Front tread points on the fitted Body mesh. The toe joint
              // itself swings around the point in contact with the lake.
              const tip = foot === 'Left' ? 14202 : 9270
              body.getVertexPosition(tip, vertex).applyMatrix4(body.matrixWorld)
              if (Math.abs(vertex.y) > 0.004) throw Error('Boot pivot left the ground at ' + a.t)
            } else vertex.setFromMatrixPosition(joint(foot + 'ToeBase').matrixWorld)
            const x = f.ox + vertex.x,
              z = f.oz + vertex.z
            boots[j] ??= [x, z]
            report.plantedMM[j] = Math.max(
              report.plantedMM[j] || 0,
              1000 * Math.hypot(x - boots[j][0], z - boots[j][1]),
            )
          })
          if (!baked) continue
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
        report[id] = { frames, peak, soleMM, at, lift, feet, knees, cloth, driftMM: drift * 1000 }
      }
      return report
    },
    { tornadoSteps, solsticeSteps },
  )
  console.log(result)
  assert.deepEqual(errors, [])
  assert.equal(result.bones, 14)
  assert.ok(result.freeBootBelowMM < 1)
  assert.equal(result.plantedMM.length, solsticeSteps.length + tornadoSteps.length)
  for (const d of result.plantedMM) assert.ok(d < 1)
  fs.mkdirSync('work/record/ice-hard', { recursive: true })
  fs.writeFileSync('work/record/ice-hard/pose.json', JSON.stringify(result, null, 2))
  for (const id of ['palace', 'solstice']) {
    const r = result[id]
    assert.equal(r.cloth.count, 45)
    assert.ok(r.cloth.cuff > 0.5 && r.cloth.cuff < 7)
    assert.ok(r.cloth.hair < 12 && r.cloth.sleeve < 12 && r.cloth.world < 24)
    assert.ok(r.cloth.spread > -0.22)
    assert.ok(r.soleMM < 1)
    assert.ok(r.driftMM < 0.1)
    assert.ok(r.feet > 0.05 && r.knees > 0.09)
    assert.ok(r.lift > 0.3)
    assert.ok(r.peak < 6)
  }
} finally {
  await b.close()
}
