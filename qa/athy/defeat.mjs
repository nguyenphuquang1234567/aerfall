// Exercise the actual render path, including the shared mesh, camera and retry.
import { create } from './setup.mjs'
import { cut, landing, bounce, shoulderDrop, curtain } from '../../src/athy/lastPage.js'
import assert from 'node:assert/strict'

for (const screen of ['desktop', 'landscape', 'portrait', 'reduced']) {
  const touch = screen !== 'desktop'
  const { p, b, capture, errors } = await create(touch)
  try {
    if (screen === 'portrait' || screen === 'reduced')
      await p.setViewportSize({ width: 390, height: 844 })
    if (touch) await p.click('#hard')
    await p.click('#enter-rift')
    await p.evaluate(
      ({ reduced, yaw }) => {
        const { g, frame, cam, pipe } = qa,
          f = g.field
        cam.reduce(reduced)
        pipe.reduce(reduced)
        f.begin(g)
        f.phase = 3
        f.idle = 99
        f.ox = 2
        f.oz = -1
        f.yaw = yaw
        g.z = 2.6 * Math.cos(yaw)
        g.x = 2.6 * Math.sin(yaw)
        f.resolve(g)
        for (let i = 0; i < 60; i++) frame(1 / 60, false)
        g.damage(g.hp + 1)
        frame(1 / 60)
      },
      { reduced: screen === 'reduced', yaw: touch ? 2.26 : -0.81 },
    )

    const sample = async (time) =>
      p.evaluate((time) => {
        const { g, frame, scene, camera, pipe } = qa,
          f = g.field
        if (f.state !== 'won') throw Error('Missing victory at ' + time)
        while (f.result < time - 1 / 60) frame(1 / 60, false)
        frame(Math.max(0, time - f.result))
        const root = scene.getObjectByName('Princess')
        const body = root.getObjectByProperty('isSkinnedMesh', true)
        const find = (key) => root.getObjectByName('Athanasia • ' + key)
        const head = find('head'),
          neck = find('collar'),
          [face] = head.children
        const grid = face.material.uniforms.locks.value
        const center = grid.length - 3 * Math.ceil(face.material.defines.COLS / 2)
        const tip = Array.from(grid.slice(center, center + 3))
        const ndc = head.getWorldPosition(head.position.clone()).project(camera)
        return {
          t: f.result,
          visible: head.visible && neck.visible && find('blood').visible,
          count: body.geometry.index.count / 3,
          top: face.geometry.index.count / 3,
          tip,
          head: head.position.toArray(),
          neck: neck.matrixWorld.elements[13],
          screen: ndc.toArray(),
          marks: find('marble stains').count,
          spray: find('spray').count,
          streams: find('jets').visible,
          retry: !!document.querySelector('#endscreen.result'),
          camera: camera.matrixWorld.toArray(),
          calls: pipe.stats.calls,
          gl: document.querySelector('#game').getContext('webgl2').getError(),
        }
      }, time)

    const before = await sample(cut - 0.01)
    assert.equal(before.visible, false)
    const release = await sample(cut + 0.3)
    assert.ok(release.visible && release.streams && release.spray > 0)
    assert.equal(release.count + release.top, before.count)
    assert.equal(release.top, 94999)
    assert.ok(release.tip[1] > 0.7 && release.tip[1] < release.head[1] - 0.3)
    // The detached surface must include the long curls below both sleeves.
    const curls = await p.evaluate(() => {
      const mesh = qa.scene.getObjectByName('Athanasia • head').children[0]
      const { position } = mesh.geometry.attributes
      const n = [0, 0]
      for (const id of mesh.geometry.index.array) {
        if (position.getY(id) < 0.3) n[Number(position.getX(id) > 0)]++
      }
      return n
    })
    assert.ok(
      curls.every((n) => n > 15000),
      JSON.stringify(curls),
    )
    await capture('defeat-' + screen + '-release')
    const hit = await sample(landing)
    assert.ok(hit.head[1] < 0.23 && hit.neck > 1.5)
    const hop = await sample(landing + 0.135)
    assert.ok(hop.head[1] > hit.head[1] + 0.05)
    await capture('defeat-' + screen + '-bounce')
    const rolling = await sample(bounce + 0.05)
    assert.ok(rolling.head[1] < 0.22 && rolling.head[0] > hit.head[0] + 0.2)
    await p.keyboard.press('Enter')
    const down = await sample(shoulderDrop + 0.02)
    assert.ok(down.neck < 0.095 && down.marks > 20 && down.head[0] > rolling.head[0] + 0.4)
    assert.ok(!down.retry)
    const still = await sample(curtain - 0.05)
    assert.ok(!still.streams && !still.spray && !still.retry)
    assert.ok(still.tip[1] < 0.11 && still.tip[0] < still.head[0] - 0.45)
    await capture('defeat-' + screen + '-settled')
    const end = await sample(curtain + 0.3)
    assert.ok(end.retry)
    for (const pose of [release, hit, hop, rolling, down, still, end]) {
      assert.equal(pose.gl, 0)
      assert.ok(pose.visible && pose.screen.every(Number.isFinite))
      assert.ok(Math.max(...pose.screen.slice(0, 2).map(Math.abs)) < 0.84, JSON.stringify(pose))
      if (screen === 'reduced') assert.deepEqual(pose.camera, before.camera)
    }
    await p.click('#retry')
    const after = await p.evaluate(() => {
      const { g, scene, frame } = qa
      frame(1 / 60)
      const root = scene.getObjectByName('Princess')
      return [
        g.field.state,
        g.hp === g.maxLife,
        ...['head', 'collar', 'blood'].map((name) => root.getObjectByName('Athanasia • ' + name).visible),
        root.getObjectByProperty('isSkinnedMesh', true).geometry.index.count / 3,
      ]
    })
    assert.deepEqual(after.slice(0, 5), ['duel', true, false, false, false])
    assert.ok([301852, 140000].includes(after[5]))
    assert.deepEqual(errors, [])
    console.log(screen, { curls, marks: still.marks, draws: release.calls, retry: after[0] })
  } finally {
    await b.close()
  }
}
