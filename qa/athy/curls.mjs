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
      const { position, releaseOffset } = face.geometry.attributes
      const { locks, sections } = face.material.uniforms
      const point = root.position.clone(),
        expected = point.clone(),
        delta = point.clone()
      const inv = root.quaternion.clone()
      const local = (i) =>
        point
          .fromArray(locks.value, 3 * i)
          .sub(head.position)
          .applyQuaternion(inv)
      const cols = locks.value.length / (sections.value.length * 3)
      const tip = cols * (sections.value.length - 1) + (cols - 1) / 2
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
        }
        inv.copy(head.quaternion).invert()
        const pinned = Array.from({ length: cols }, (_, i) => local(i).clone())
        const end = local(tip).clone()
        const samples = []
        let rootError = 0,
          lag = 0,
          sweep = 0,
          turns = 0
        for (let i = 0; i <= 3.5 * hz; i++) {
          if (i) frame(1 / hz, false)
          inv.copy(head.quaternion).invert()
          for (let j = 0; j < cols; j++) rootError = Math.max(rootError, local(j).distanceTo(pinned[j]))
          if (
            !locks.value.every(Number.isFinite) ||
            !sections.value.every((q) => Math.abs(q.lengthSq() - 1) < 1e-5)
          )
            throw Error('Invalid curl transform')
          if (f.result < landing) lag = Math.max(lag, local(tip).distanceTo(end))
          if (f.result > cut + 0.35 && f.result < landing)
            sweep = Math.max(sweep, head.position.x - locks.value[3 * tip])
          if (f.result > bounce) turns = Math.max(turns, Math.abs(head.rotation.z))
          if (i % (hz / 30) === 0) samples.push(...locks.value)
        }
        return { hz, gap, rootError, lag, sweep, turns, samples }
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
    assert.ok(drift < 1e-5)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
