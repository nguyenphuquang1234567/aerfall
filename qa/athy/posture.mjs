// Measure the posed rig in model space. A camera angle or a turn in the
// arena must not change the measured width of a stance.
import { create, out } from './setup.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const { b, p, errors } = await create()
try {
  const { rows, poses } = await p.evaluate(() => {
    const { frame, state, scene } = qa
    const body = scene.getObjectByName('Princess')
    const mesh = body.getObjectByProperty('isSkinnedMesh', true)
    const legs = ['Left', 'Right'].map((side) =>
      ['UpLeg', 'Leg', 'Foot'].map((name) => body.getObjectByName(side + name)),
    )
    const shader = { vertexShader: '', fragmentShader: '', uniforms: {} }
    mesh.material.onBeforeCompile(shader)
    const { trainWind, skirtReach, pageAge, trainFrame } = shader.uniforms
    const inv = mesh.matrixWorld.clone(),
      bone = inv.clone()
    const point = (joint) =>
      body.position.clone().setFromMatrixPosition(joint.matrixWorld).applyMatrix4(inv)
    const degrees = 180 / Math.PI
    const bind = legs.map(([, knee, foot]) => ({
      upper: knee.position.length(),
      lower: foot.position.length(),
      hinge: knee.position.clone().cross(foot.position).normalize(),
      axis: knee.position.clone().add(foot.position).normalize(),
    }))
    function flex([hip, knee, foot], i) {
      const u = knee.clone().sub(hip),
        v = foot.clone().sub(knee)
      // Measure the *signed* bend about the transported hinge in pelvis space.
      const h = bind[i].hinge.clone().applyQuaternion(legs[i][0].quaternion)
      return degrees * Math.atan2(h.dot(u.clone().cross(v)), u.dot(v))
    }
    // Outward thigh angle from the fore-aft plane through its own socket.
    // A long fencing step can separate the boots without flaring the knees.
    const abduction = ([hip, knee], i) =>
      (180 / Math.PI) * Math.asin(((i ? -1 : 1) * (knee.x - hip.x)) / hip.distanceTo(knee))
    const rows = [],
      poses = []
    const cases = [
      'intro',
      'pivot',
      'left',
      'right',
      'foil',
      'interrupt',
      'rose',
      'moth',
      'well',
      'palace',
      'verdict',
      'swan',
      'waltz',
      'won',
    ]
    for (const hz of [30, 60, 120]) {
      for (const id of cases) {
        state.reset()
        const g = qa.g,
          f = g.field
        f.idle = 100
        f.life = 100000
        f.ox = f.oz = g.x = f.yaw = 0
        g.z = 7
        f.resolve(g)
        const approach = id === 'left' || id === 'right'
        if (id === 'intro') f.enter(g)
        else {
          f.begin(g)
          frame(1 / hz, false)
          if (approach) {
            g.z = 11
            f.serial = Number(id === 'left')
            f.resolve(g)
            f.approach(g, 'rose')
          } else if (id === 'pivot') {
            g.x = 2
            g.z = -6
            f.resolve(g)
          } else if (id === 'won') f.end(g, true)
          else f.conduct(g, id === 'interrupt' ? 'foil' : id)
        }
        const length =
          f.cast?.length ?? f.flightPlan?.span ?? (id === 'intro' ? 8.4 : id === 'won' ? 4.45 : 2)
        const contacts = []
        let bend = 0,
          minBend = Infinity,
          lengthError = 0,
          offAxis = 0,
          twist = 0,
          ankleTwist = 0,
          outward = 0,
          width = 0,
          airWidth = 0,
          apex = 0,
          step = 0,
          interrupted = false,
          prev
        for (let i = 0; i < (length + 0.4) * hz; i++) {
          if (id === 'interrupt' && f.cast?.t >= 1) f.poise = 0
          frame(1 / hz, false)
          if (id === 'interrupt' && f.open > 0) {
            interrupted = true
            f.idle = 100
          }
          inv.copy(mesh.matrixWorld).invert()
          const pair = legs.map((leg) => leg.map(point))
          for (const [i, [hip, knee, foot]] of pair.entries()) {
            const { upper, lower, hinge, axis } = bind[i]
            const [femur, shin, boot] = legs[i]
            const vector = (q) => hip.clone().set(q.x, q.y, q.z)
            lengthError = Math.max(
              lengthError,
              Math.abs(hip.distanceTo(knee) - upper),
              Math.abs(knee.distanceTo(foot) - lower),
            )
            const q = femur.quaternion
            twist = Math.max(
              twist,
              2 * degrees * Math.atan2(Math.abs(vector(q).dot(axis)), Math.abs(q.w)),
            )
            offAxis = Math.max(
              offAxis,
              2 * degrees * Math.asin(vector(shin.quaternion).cross(hinge).length()),
            )
            const ankle = boot.quaternion
            ankleTwist = Math.max(
              ankleTwist,
              2 * degrees * Math.atan2(Math.abs(ankle.y), Math.abs(ankle.w)),
            )
          }
          const gap = pair[0][1].x - pair[1][1].x
          const spread = pair[0][2].x - pair[1][2].x
          if (!(gap > 0.09 && spread > 0.05)) throw Error(id + ' crossed legs at ' + i / hz)
          width = Math.max(width, gap)
          const angles = pair.map(flex)
          minBend = Math.min(minBend, ...angles)
          bend = Math.max(bend, ...angles)
          outward = Math.max(outward, ...pair.map(abduction))
          if (id === 'foil' && f.cast && f.cast.fired > contacts.length) {
            const [back, front] = pair.map((leg) => leg[2])
            const depth = front.z - back.z
            if (Math.max(Math.abs(front.y + 0.791), Math.abs(back.y + 0.791)) > 0.0001)
              throw Error('Unplanted strike at ' + f.cast.t)
            contacts.push({ spread, depth, rear: angles[0], lead: angles[1] })
          }
          if (body.position.y > 0.05) airWidth = Math.max(airWidth, spread)
          apex = Math.max(apex, body.position.y)
          if (prev) for (const j of [0, 1]) step = Math.max(step, pair[j][2].distanceTo(prev[j][2]))
          prev = pair
          // Export local skin matrices and both shader controls for the
          // triangle check. Sample the short lunges and pivots more often.
          const interval =
            id === 'foil' ? 1 : id === 'interrupt' || id === 'pivot' || approach || id === 'won' ? 3 : 18
          if (hz !== 60 || i % interval) continue
          const skin = mesh.skeleton.bones.map((joint, j) =>
            bone
              .multiplyMatrices(mesh.bindMatrixInverse, joint.matrixWorld)
              .multiply(mesh.skeleton.boneInverses[j])
              .multiply(mesh.bindMatrix)
              .toArray(),
          )
          const data = [id, f.clock, trainWind.value.toArray(), skirtReach.value.toArray(), skin]
          if (id === 'won') data.push(pageAge.value, trainFrame.value.toArray())
          poses.push(data)
        }
        if (id === 'interrupt' && (!interrupted || f.open || f.cast)) throw Error('Incomplete recovery')
        if (approach && !(apex > 0.8 && f.cast?.id === 'rose')) throw Error('Missing leap')
        if (id === 'foil' && apex < 0.1) throw Error('Missing lunge')
        rows.push({
          hz,
          id,
          minBend,
          bend,
          lengthError,
          offAxis,
          twist,
          ankleTwist,
          outward,
          width,
          airWidth,
          apex,
          step,
          contacts,
        })
      }
    }
    return { rows, poses }
  })
  console.table(rows.filter((r) => r.hz === 60))
  fs.writeFileSync(out + 'posture.json', JSON.stringify(rows, null, 2))
  fs.writeFileSync(out + 'drape.json', JSON.stringify(poses))
  for (const r of rows) {
    const gambit = r.id === 'foil' || r.id === 'interrupt'
    assert.ok(r.minBend > 0 && r.lengthError < 1e-6 && r.offAxis < 1e-5, JSON.stringify(r))
    // During the collapse the knees buckle and the feet slide apart.
    if (r.id === 'won') assert.ok(r.bend > 45 && r.bend < 80 && r.width < 0.32, JSON.stringify(r))
    else assert.ok(r.bend < 35 && r.width < (gambit ? 0.27 : 0.2), JSON.stringify(r))
    assert.ok(r.airWidth < (gambit ? 0.35 : 0.13), JSON.stringify(r))
    if (gambit) assert.ok(r.outward < 11 && r.twist < 10, JSON.stringify(r))
    if (r.id === 'foil') {
      assert.ok(r.bend < 23 && r.ankleTwist < 20, JSON.stringify(r))
      assert.equal(r.contacts.length, 3)
      for (const hit of r.contacts.slice(0, 2)) {
        assert.ok(hit.spread > 0.33 && hit.depth > 0.52, JSON.stringify(hit))
        assert.ok(
          hit.rear > 6 && hit.rear < 15 && hit.lead > hit.rear && hit.lead < 22,
          JSON.stringify(hit),
        )
      }
      const sweep = r.contacts[2]
      assert.ok(sweep.spread > 0.28 && sweep.depth > 0.38, JSON.stringify(sweep))
    }
    assert.ok(r.step < 0.09, JSON.stringify(r))
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
