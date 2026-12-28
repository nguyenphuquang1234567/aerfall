// Verify the interpolants against the fitted skinned actor in the live build.
import { create, url } from '../setup.mjs'
import {
  palaceSteps,
  solsticeSteps,
  mirrorSteps,
  mirrorYaw,
  mirrorX,
  mirrorZ,
  toeDepth,
  fistDepth,
} from '../../../src/ice/polar.js'
import { evade } from '../controller.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p, errors } = await create(false, 1280, 720, url + '&difficulty=hard')
try {
  await p.evaluate('window.evade=' + evade.toString())
  const result = await p.evaluate(
    ({ palaceSteps, solsticeSteps, mirrorSteps, mirrorYaw, mirrorX, mirrorZ, toeDepth, fistDepth }) => {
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
      // A pinned toe alone can hide a sliding heel. Check the ankle and the
      // actual skinned sole as well as the weight shift into the wall.
      const body = root.getObjectByName('Body')
      const skin = body.geometry.attributes.skinIndex
      const indices = { Left: [], Right: [] }
      const gloves = { Left: [], Right: [] }
      report.punches = {}
      for (let i = 0; i < skin.count; i++) {
        const name = body.skeleton.bones[skin.getX(i)].name
        const part = name.match(/(Left|Right)(Foot|ToeBase)$/)
        if (part) indices[part[1]].push(i)
        const digit = name.match(/(Left|Right)Hand/)
        if (digit) gloves[digit[1]].push(i)
      }
      const world = () => root.position.clone()
      const vertex = world(),
        hip = world(),
        ankle = world(),
        thigh = world(),
        calf = world()
      const approach = {}
      const contact = {}
      report.pushes = {}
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
          swing = 0,
          wrist = 0,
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
          if (id === 'palace') {
            for (const m of mirrorSteps) {
              const boot = m.joint.endsWith('ToeBase')
              const time = a.t - m.at
              const side = m.joint.startsWith('Left') ? 'Left' : 'Right'
              // Speed is the distance along the pane normal over the
              // last 1/30 s. A long reach without a late drive fails here.
              if (!boot && baked && Math.abs(time + 2 / 60) < 1e-6) {
                const wrist = joint(m.joint).getWorldPosition(world())
                approach[side] = wrist.add(world().set(f.ox, 0, f.oz))
              }
              // The bake pins complete frames, including the approach sample
              // when a contact falls between keys.
              if (a.t < Math.floor(60 * m.at) / 60 - 1e-7 || time > m.hold + 1e-7) continue
              if (baked) report.contactFrames[m.joint] = (report.contactFrames[m.joint] || 0) + 1
              const pane = world().set(
                a.x + m.side * mirrorX * a.c + mirrorZ * a.s - f.ox,
                m.height,
                a.z - m.side * mirrorX * a.s + mirrorZ * a.c - f.oz,
              )
              const yaw = a.yaw - m.side * mirrorYaw
              const normal = world().set(Math.sin(yaw), 0, Math.cos(yaw))
              let gap = Infinity
              for (const j of (boot ? indices : gloves)[side]) {
                body.getVertexPosition(j, vertex).applyMatrix4(body.matrixWorld)
                gap = Math.min(gap, vertex.sub(pane).dot(normal))
              }
              if (!boot && approach[side]?.isVector3) {
                const hand = joint(m.joint).getWorldPosition(world())
                const motion = approach[side].sub(hand).sub(world().set(f.ox, 0, f.oz))
                approach[side] = motion.dot(normal) * 30
              }
              const pivot = joint(side + (boot ? 'UpLeg' : 'Arm')).getWorldPosition(thigh)
              const depth = (boot ? joint('Hips').getWorldPosition(hip) : hip.copy(pivot))
                .sub(pane)
                .dot(normal)
              joint(side + (boot ? 'Foot' : 'Hand')).getWorldPosition(ankle)
              joint(side + (boot ? 'Leg' : 'ForeArm')).getWorldPosition(calf)
              thigh.sub(calf)
              calf.sub(ankle)
              const bend = (thigh.angleTo(calf) * 180) / Math.PI
              ankle.sub(pane)
              contact[m.joint] ??= ankle.clone()
              const stats = boot ? report.pushes : report.punches
              const push = (stats[side] ??= {
                driftMM: 0,
                minGapMM: Infinity,
                maxGapMM: -Infinity,
                entry: depth,
                impactSpeed: boot ? undefined : approach[side],
                travel: 0,
                bend: 0,
                entryAngle: bend,
                exitAngle: bend,
              })
              push.travel = Math.max(push.travel, push.entry - depth)
              push.bend = Math.max(push.bend, bend)
              push.exitAngle = bend
              push.driftMM = Math.max(push.driftMM, ankle.distanceTo(contact[m.joint]) * 1000)
              push.minGapMM = Math.min(push.minGapMM, gap * 1000)
              push.maxGapMM = Math.max(push.maxGapMM, gap * 1000)
              const clearance = boot ? toeDepth : fistDepth
              const lateral = m.side * (mirrorX - clearance * Math.sin(mirrorYaw))
              const front = mirrorZ + clearance * Math.cos(mirrorYaw)
              const point = joint(m.joint).matrixWorld.elements
              report.contactsMM[m.joint] = Math.max(
                report.contactsMM[m.joint] || 0,
                Math.hypot(
                  f.ox + point[12] - (a.x + lateral * a.c + front * a.s),
                  point[13] - m.height,
                  f.oz + point[14] - (a.z - lateral * a.s + front * a.c),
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
          if (!baked) continue
          if (a.height(a.t) > 0.42) {
            feet = Math.min(feet, axis(left, right))
            knees = Math.min(knees, axis(L, R))
            lift = Math.max(lift, Math.abs(axis(left, right, 4)))
          }
          list.forEach((o, j) => {
            const turn = (o.quaternion.angleTo(before[j]) * 180) / Math.PI
            // Only the punching arm can exceed the dance turn limit, and
            // only between chamber and follow-through.
            const striking =
              id === 'palace' &&
              mirrorSteps.some(
                (m) =>
                  m.joint.includes('Hand') &&
                  a.t > m.at - 0.5 &&
                  a.t < m.at + m.hold + 0.5 &&
                  o.name.startsWith('mixamorig' + m.joint.split('Hand')[0]) &&
                  /(Arm|Hand)$/.test(o.name),
              )
            if (striking && o.name.endsWith('Hand')) wrist = Math.max(wrist, turn)
            else if (striking) swing = Math.max(swing, turn)
            else if (i && turn > peak) {
              peak = turn
              at = [o.name, i / 60]
            }
            drift = Math.max(drift, Math.abs(length(o) - reference[j]))
            before[j].copy(o.quaternion)
          })
        }
        report[id] = { frames, peak, swing, wrist, at, lift, feet, knees, cloth, driftMM: drift * 1000 }
      }
      return report
    },
    { palaceSteps, solsticeSteps, mirrorSteps, mirrorYaw, mirrorX, mirrorZ, toeDepth, fistDepth },
  )
  console.log(result)
  assert.deepEqual(errors, [])
  assert.equal(result.bones, 14)
  assert.equal(Object.keys(result.pushes).length, 2)
  for (const p of Object.values(result.pushes)) {
    assert.ok(p.driftMM < 1 && p.minGapMM >= 0 && p.maxGapMM < 1)
    assert.ok(p.travel > 0.15 && p.bend > 72)
  }
  assert.equal(Object.keys(result.punches).length, 2)
  for (const p of Object.values(result.punches)) {
    assert.ok(p.minGapMM >= 0 && p.maxGapMM < 1 && p.driftMM < 1)
    assert.ok(p.entryAngle < 16 && p.bend > 75 && p.exitAngle < 21)
    assert.ok(p.travel > 0.15 && p.impactSpeed > 18)
  }
  assert.ok(result.palace.swing < 36 && result.palace.wrist < 11)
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
