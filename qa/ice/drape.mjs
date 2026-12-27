// Inspect the actual rig after the encounter has posed it. Include the
// transition into the cast and back to idle, plus zero-delta redraws.
import { create, out } from './setup.mjs'
import { stepTimes, elevation } from '../../src/ice/ascent.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const { p, b, errors } = await create()
try {
  const report = await p.evaluate(
    (ledges) => {
      const { g, frame, scene } = qa
      const f = g.field,
        actor = scene.getObjectByName('Ice Queen')
      const body = actor.getObjectByName('Body'),
        bones = body.skeleton.bones
      const get = (name) => actor.getObjectByName('mixamorig' + name) || actor.getObjectByName(name)
      const groups = {
        back: /^Hair\d5$/,
        front: /Lock3$/,
        train: /Skirt\d\d5$/,
        cuffs: /Sleeve4$/,
        torso: /mixamorig(Spine|Spine1|Spine2|Neck|Head)$/,
      }
      const tips = Object.entries(groups).flatMap(([group, pattern]) =>
        bones
          .filter((o) => pattern.test(o.name))
          .map((bone) => ({
            group,
            bone,
            start: bone.quaternion.clone(),
            prev: bone.quaternion.clone(),
            arc: 0,
            step: 0,
          })),
      )
      const ids = body.geometry.attributes.skinIndex,
        boots = []
      for (let j = 0; j < ids.count; j++)
        if (/(ToeBase|Foot)$/.test(bones[ids.getX(j)].name)) boots.push(j)
      const pos = actor.position.clone(),
        leftToe = get('LeftToeBase'),
        pivot = actor.position.clone()
      // Measure a narrow section in the plane bisecting the bent leg.
      // Skin after applying the corrective, including the stocking.
      const knees = []
      const world = (o) => o.getWorldPosition(actor.position.clone())
      function section(side, t) {
        const origin = world(get(side + 'Leg'))
        const upper = world(get(side + 'UpLeg'))
          .sub(origin)
          .normalize()
        const lower = world(get(side + 'Foot'))
          .sub(origin)
          .normalize()
        const up = upper.clone().sub(lower).normalize()
        const forward = upper.add(lower).normalize().negate()
        const across = up.clone().cross(forward)
        let low = Infinity,
          high = -Infinity,
          samples = 0
        for (let i = 0; i < ids.count; i++) {
          const name = bones[ids.getX(i)].name
          if (!name.endsWith(side + 'Leg') && !name.endsWith(side + 'UpLeg')) continue
          body.getVertexPosition(i, pos).applyMatrix4(body.matrixWorld).sub(origin)
          if (Math.abs(pos.dot(up)) > 0.017 || Math.abs(pos.dot(across)) > 0.024) continue
          low = Math.min(low, forward.dot(pos))
          high = Math.max(high, forward.dot(pos))
          samples++
        }
        knees.push({ side, t, samples, depthMM: (high - low) * 1000 })
      }
      const palm = get('RightHand'),
        index = get('RightHandIndex1'),
        pinky = get('RightHandPinky1')
      let maxTwist = 0,
        minPalmUp = 1
      const locks = Array.from({ length: 7 }, (_, i) => get('Hair' + i + '5'))
      const gaps = locks.slice(1).map(() => [Infinity, -Infinity])
      const angles = 180 / Math.PI,
        landings = []
      let planted = false,
        drift = 0,
        still = 0,
        frames = 0
      f.begin(g)
      f.move(g, 0, 0)
      f.idle = 100
      f.yaw = 0
      f.life = 18640
      f.conduct(g, 'ballet')
      frame(0, false)
      while (f.cast && frames < 1000) {
        frame(1 / 60, false)
        frames++
        const t = f.cast?.t || 0
        for (const k of tips) {
          const q = k.bone.quaternion
          if (frames > 1) k.step = Math.max(k.step, q.angleTo(k.prev) * angles)
          k.arc = Math.max(k.arc, q.angleTo(k.start) * angles)
          k.prev.copy(q)
        }
        if (frames === 64 || frames === 857) section('Right', t)
        if (frames === 369 || frames === 449) section('Left', t)
        if (t >= 14.45 && t <= 16.45) {
          const { y, w } = palm.quaternion
          maxTwist = Math.max(maxTwist, 2 * Math.atan2(Math.abs(y), Math.abs(w)) * angles)
          if (t >= 15.46 && t <= 15.84) {
            const base = world(palm)
            const normal = world(index).sub(base).cross(world(pinky).sub(base)).normalize()
            minPalmUp = Math.min(minPalmUp, normal.y)
          }
        }
        for (let j = 1; j < locks.length; j++) {
          const distance = world(locks[j]).distanceTo(world(locks[j - 1]))
          const gap = gaps[j - 1]
          gap[0] = Math.min(gap[0], distance)
          gap[1] = Math.max(gap[1], distance)
        }
        if (frames % 17 === 0) {
          const matrix = bones.map((o) => o.matrixWorld.clone())
          frame(0, false)
          for (const [j, o] of bones.entries())
            for (let i = 0; i < 16; i++)
              still = Math.max(still, Math.abs(matrix[j].elements[i] - o.matrixWorld.elements[i]))
        }
        if (t >= 14.73 && t <= 16.02) {
          leftToe.getWorldPosition(pos)
          if (!planted) {
            planted = true
            pivot.copy(pos)
          }
          drift = Math.max(drift, Math.hypot(pos.x - pivot.x, pos.z - pivot.z))
        }
        for (const [time, y] of ledges) {
          if (Math.abs(t - time) > 0.5 / 60) continue
          let height = Infinity
          for (const i of boots) {
            body.getVertexPosition(i, pos).applyMatrix4(body.matrixWorld)
            height = Math.min(height, pos.y)
          }
          landings.push({ time, soleGapMM: (height - y) * 1000 })
        }
      }
      const movement = {}
      for (const name of Object.keys(groups)) {
        const checks = tips.filter((k) => k.group === name)
        movement[name] = {
          joints: checks.length,
          minArc: Math.min(...checks.map((k) => k.arc)),
          maxStep: Math.max(...checks.map((k) => k.step)),
        }
      }
      return {
        frames,
        movement,
        landings,
        driftMM: drift * 1000,
        still,
        knees,
        maxTwist,
        minPalmUp,
        lockSpacingChangeMM: gaps.map(([lo, hi]) => (hi - lo) * 1000),
      }
    },
    stepTimes.map((t) => [t, elevation(t) - 0.025]),
  )
  console.log(report)
  assert.deepEqual(errors, [])
  assert.equal(report.frames, 993)
  assert.equal(report.knees.length, 4)
  for (const k of report.knees)
    assert.ok(k.samples > 1 && k.depthMM > 105 && k.depthMM < 165, JSON.stringify(k))
  assert.ok(report.maxTwist < 14)
  assert.ok(report.minPalmUp > 0.86)
  for (const travel of report.lockSpacingChangeMM) assert.ok(travel > 32)
  assert.equal(report.landings.length, stepTimes.length)
  for (const k of report.landings) assert.ok(Math.abs(k.soleGapMM) < 8, JSON.stringify(k))
  assert.ok(report.driftMM < 1)
  assert.ok(report.still < 1e-6)
  assert.deepEqual(
    Object.values(report.movement).map((o) => o.joints),
    [7, 2, 9, 2, 5],
  )
  for (const k of Object.values(report.movement))
    assert.ok(k.maxStep < 10 && k.minArc > 5, JSON.stringify(k))
  writeFileSync(out + 'drape.json', JSON.stringify(report, null, 2) + '\n')
} finally {
  await b.close()
}
