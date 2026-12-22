// Measure the rendered weapon against the moving hand, independent of the
// choreography curves. Repeat at different headings and simulation rates.
import { create } from './setup.mjs'
import assert from 'node:assert/strict'

for (const touch of [false, true]) {
  const { b, p, errors } = await create(touch)
  try {
    const rows = await p.evaluate(() => {
      const { state, scene, frame } = qa
      const boss = scene.getObjectByName('Princess')
      const hand = boss.getObjectByName('RightHand')
      const sword = scene.getObjectByName('Gambit sword')
      const digits = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].map((name) =>
        boss.getObjectByName('Right' + name + '3'),
      )
      const v = hand.position.clone(),
        dir = v.clone(),
        gripPoint = v.clone(),
        grip = v.clone()
      const reference = hand.quaternion.clone(),
        rotation = reference.clone()
      const wrist = reference.clone()
      const rows = []
      for (const hz of [30, 60, 120]) {
        for (const yaw of [0, -2.21]) {
          state.reset()
          const g = qa.g,
            f = g.field
          f.begin(g)
          f.ox = f.oz = 0
          f.yaw = yaw
          g.x = 7 * Math.sin(yaw)
          g.z = 7 * Math.cos(yaw)
          f.resolve(g)
          f.idle = 100
          frame(1 / hz, false)
          f.conduct(g, 'foil')
          const a = f.cast
          const samples = []
          let slide = 0,
            roll = 0,
            step = 0,
            aim = 0
          wrist.copy(hand.quaternion)
          for (let j = 0; j < 6 * hz && f.cast; j++) {
            const fired = a.fired
            frame(1 / hz, false)
            step = Math.max(step, wrist.angleTo(hand.quaternion))
            wrist.copy(hand.quaternion)
            if (a.t < 0.34 || a.t > 3.97) continue
            if (!sword.visible) throw Error('Missing sword')
            // Cylindrical handle centre and local orientation must not drift
            // when the player changes sides or hitstop holds the same pose.
            sword.localToWorld(v.set(0, 6.17, 0))
            dir.subVectors(sword.position, v)
            // Each last knuckle should sit just outside the handle. A
            // stationary but open hand would pass the drift checks alone.
            for (const digit of digits) {
              const point = digit.getWorldPosition(gripPoint)
              sword.worldToLocal(point)
              const radius = Math.hypot(point.x * sword.scale.x, point.z * sword.scale.z)
              if (radius < 0.019 || radius > 0.04 || Math.abs(point.y - 6.17) > 0.18)
                throw Error(digit.name + ' lost the grip at ' + a.t)
            }
            hand.worldToLocal(v)
            hand.getWorldQuaternion(rotation).invert().multiply(sword.quaternion)
            if (!samples.length) {
              grip.copy(v)
              reference.copy(rotation)
            }
            slide = Math.max(slide, grip.distanceTo(v))
            roll = Math.max(roll, reference.angleTo(rotation))
            if (fired < 2 && fired !== a.fired) {
              const { c, s } = a.spots[fired]
              aim = Math.max(aim, Math.abs(sword.position.x * c - sword.position.z * s))
            }
            const c = Math.cos(f.yaw),
              s = Math.sin(f.yaw)
            const angle = (Math.atan2(dir.x * c - dir.z * s, dir.x * s + dir.z * c) * 180) / Math.PI
            const across = sword.position.x * c - sword.position.z * s
            samples.push({ t: a.t - a.beats[2], angle, across, height: sword.position.y })
          }
          const cut = samples.filter((r) => r.t >= -0.12)
          function cross(key, value) {
            const i = cut.findIndex((r) => r[key] >= value)
            const l = cut[i - 1],
              r = cut[i]
            return l.t + ((r.t - l.t) * (value - l[key])) / (r[key] - l[key])
          }
          const sweepMs = 1000 * (cross('angle', 70) - cross('angle', -70))
          const contactMs = 1000 * cross('across', 0)
          const finish = cut.filter((r) => r.t >= 0.12)
          if (sword.visible || f.cast || a.fired !== 3) throw Error('Incomplete recovery')
          if (!finish.length || finish.some((r) => r.angle < 98 || r.height < 0.15 || r.height > 0.96))
            throw Error('Lost the low follow-through')
          rows.push({ hz, yaw, slide, roll, wristStep: (step * 180) / Math.PI, aim, sweepMs, contactMs })
        }
      }
      return rows
    })
    console.log(touch ? 'touch' : 'desktop')
    console.table(rows)
    for (const r of rows) {
      assert.ok(r.slide < 1e-6 && r.roll < 1e-6)
      assert.ok(r.wristStep * r.hz < 300)
      assert.ok(r.aim < 0.31)
      assert.ok(r.sweepMs > 80 && r.sweepMs < 125)
      assert.ok(Math.abs(r.contactMs) < 10)
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
