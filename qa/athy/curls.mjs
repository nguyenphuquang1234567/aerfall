// Check the handoff and the actual guide uniforms on the loaded actor.
// A hanging sheet can have a moving tip while its attachments ignore roll.
import assert from 'node:assert/strict'
import { create } from './setup.mjs'
import { cut, landing, bounce } from '../../src/athy/lastPage.js'

const { b, p, errors } = await create()
try {
  const runs = await p.evaluate(
    ({ cut, landing, bounce }) => {
      const { state, frame, scene } = qa
      const root = scene.getObjectByName('Princess')
      const mesh = root.getObjectByProperty('isSkinnedMesh', true)
      const head = root.getObjectByName('Athanasia • head')
      const face = head.children[0]
      const { position, releaseOffset, lockBind, ringlet } = face.geometry.attributes
      const { locks, sections, ends } = face.material.uniforms
      const { COLS: cols, ROWS: rows } = face.material.defines
      const point = root.position.clone(),
        expected = point.clone(),
        delta = point.clone()
      const inv = root.quaternion.clone()
      const local = (i) =>
        point
          .fromArray(locks.value, 3 * i)
          .sub(head.position)
          .applyQuaternion(inv)
      const tip = cols * (rows - 1) + (cols - 1) / 2
      const count = rows * cols
      const a = point.clone(),
        b = point.clone()
      const length = (i) =>
        a.fromArray(locks.value, 3 * i).distanceTo(b.fromArray(locks.value, 3 * (i - cols)))
      const groups = new Set(ringlet.array)
      if (groups.size !== 17 || ends.value.length !== 16 || sections.value.length !== count)
        throw Error('Missing separated ends or curl frames')
      // At release all guide orientations are identity. Reconstruct the
      // actual four-way vertex binding as well as the rigid face transform.
      function guide(id) {
        const x = (lockBind.getX(id) + 1) * 0.5 * (cols - 1)
        const y = Math.min(1, (0.67 - position.getY(id)) / 0.63) * (rows - 1)
        const c = Math.min(cols - 2, Math.floor(x)),
          r = Math.min(rows - 2, Math.floor(y))
        const k = 3 * (c + r * cols)
        a.fromArray(locks.value, k).lerp(delta.fromArray(locks.value, k + 3), x - c)
        b.fromArray(locks.value, k + 3 * cols).lerp(delta.fromArray(locks.value, k + 3 * cols + 3), x - c)
        delta.set(lockBind.getY(id), lockBind.getZ(id), lockBind.getW(id))
        return a.lerp(b, y - r).addScaledVector(delta, 1 / 3)
      }
      return [30, 60, 120].map((hz, run) => {
        state.reset()
        const g = qa.g,
          f = g.field
        f.begin(g)
        f.phase = 3
        f.idle = 99
        f.yaw = [0, -1.39, 2.26][run]
        g.x = 3 * Math.sin(f.yaw)
        g.z = 3 * Math.cos(f.yaw)
        f.resolve(g)
        for (let i = 0; i < hz; i++) frame(1 / hz, false)
        g.damage(g.hp + 1)
        while (f.result < cut - 1 / hz) frame(1 / hz, false)
        frame(cut - f.result, false)
        if (!head.visible || Math.abs(f.result - cut) > 1e-8) throw Error('Missed release')
        const world = root.matrixWorld.clone().invert()
        const body = world.clone().multiply(mesh.matrixWorld)
        const free = world.clone().multiply(face.matrixWorld)
        let gap = 0
        for (const id of new Set(face.geometry.index.array)) {
          mesh.getVertexPosition(id, expected).applyMatrix4(body)
          point.fromBufferAttribute(position, id).applyMatrix4(free)
          point.add(delta.fromBufferAttribute(releaseOffset, id))
          gap = Math.max(gap, point.distanceTo(expected))
          if (position.getY(id) < 0.67) gap = Math.max(gap, guide(id).distanceTo(expected))
        }
        inv.copy(head.quaternion).invert()
        const pinned = Array.from({ length: cols }, (_, i) => local(i).clone())
        const end = local(tip).clone()
        const rest = Array.from({ length: count - cols }, (_, j) => length(j + cols))
        const contact = Array(cols).fill(null)
        const bend = ends.value.map(() => 0)
        const prev = locks.value.slice()
        const samples = []
        let rootError = 0,
          lag = 0,
          sweep = 0,
          stretch = 0,
          twist = 0,
          lateSpeed = 0,
          turns = 0
        for (let i = 0; i <= 3.5 * hz; i++) {
          if (i) frame(1 / hz, false)
          inv.copy(head.quaternion).invert()
          for (let j = 0; j < cols; j++) rootError = Math.max(rootError, local(j).distanceTo(pinned[j]))
          if (
            !locks.value.every(Number.isFinite) ||
            !sections.value.every((q) => Math.abs(q.lengthSq() - 1) < 1e-5) ||
            !ends.value.every((v) => v.w > 0 && Number.isFinite(v.lengthSq()))
          )
            throw Error('Invalid curl transform')
          if (f.result < landing) lag = Math.max(lag, local(tip).distanceTo(end))
          if (f.result > cut + 0.35 && f.result < landing)
            sweep = Math.max(sweep, head.position.x - locks.value[3 * tip])
          if (f.result > bounce) turns = Math.max(turns, Math.abs(head.rotation.z))
          for (let j = cols; j < count; j++) {
            stretch = Math.max(stretch, length(j) / rest[j - cols])
            const q = sections.value[j]
            twist = Math.max(twist, q.angleTo(sections.value[j - cols]))
            if (j % cols) twist = Math.max(twist, q.angleTo(sections.value[j - 1]))
            if (j >= count - cols && locks.value[j * 3 + 1] <= 0.023) contact[j % cols] ??= f.result
            if (f.result > 3.9)
              lateSpeed = Math.max(
                lateSpeed,
                hz * a.fromArray(prev, j * 3).distanceTo(b.fromArray(locks.value, j * 3)),
              )
          }
          prev.set(locks.value)
          ends.value.forEach(({ x, y, z, w }, j) => {
            bend[j] = Math.max(bend[j], Math.hypot(x, y, z) / w)
          })
          if (i % (hz / 30) === 0) {
            samples.push(...locks.value)
            for (const q of sections.value) samples.push(q.x, q.y, q.z, q.w)
            for (const e of ends.value) samples.push(e.x, e.y, e.z)
          }
        }
        return {
          hz,
          gap,
          rootError,
          lag,
          sweep,
          turns,
          stretch,
          twist,
          lateSpeed,
          contact,
          minBend: Math.min(...bend),
          maxBend: Math.max(...bend),
          samples,
        }
      })
    },
    { cut, landing, bounce },
  )
  for (const { samples, ...r } of runs) {
    let drift = 0
    for (let i = 0; i < samples.length; i++)
      drift = Math.max(drift, Math.abs(samples[i] - runs[0].samples[i]))
    console.log({ ...r, drift })
    assert.ok(r.gap < 0.00004 && r.rootError < 0.00001)
    assert.ok(r.lag > 0.15 && r.sweep > 0.4 && r.turns > 2 * Math.PI)
    assert.ok(r.stretch < 1.17 && r.twist < Math.PI - 0.25)
    assert.ok(r.minBend > 0.06 && r.maxBend < 0.37)
    assert.ok(r.contact.every((t) => t !== null && t > landing))
    assert.ok(Math.max(...r.contact) - Math.min(...r.contact) > 0.08)
    assert.ok(r.lateSpeed < 0.05)
    assert.ok(drift < 1e-5)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
