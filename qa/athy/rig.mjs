import { create, out } from './setup.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { p, b, errors } = await create(false, 1280, 720)
try {
  const results = await p.evaluate(() => {
    const { frame, state, scene, camera, pipe } = qa
    const group = scene.getObjectByName('Princess'),
      m = group.getObjectByProperty('isSkinnedMesh', true)
    const hands = group
      .getObjectsByProperty('isSkinnedMesh', true)
      .find((o) => o.material.name === 'Porcelain')
    const hi = m.geometry.index,
      handHi = hands.geometry.index
    const shoes = [],
      pos = m.geometry.attributes.position,
      v = group.position.clone()
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < -0.946) shoes.push(i)
    const transforms = [],
      q = group.quaternion.clone()
    const shader = { vertexShader: '', fragmentShader: '', uniforms: {} }
    m.material.onBeforeCompile(shader)
    const { sleeveTurn } = shader.uniforms
    function snapshot(id, t) {
      m.skeleton.update()
      transforms.push([
        id,
        t,
        Array.from(m.skeleton.boneMatrices.slice(0, 16 * m.skeleton.bones.length)),
        sleeveTurn.value,
      ])
    }
    state.reset()
    frame(0, false)
    snapshot('menu', 0)
    let worst,
      soleMin = 5,
      soleMax = -5,
      turn = 0
    for (const id of ['foil', 'rose', 'well', 'moth', 'palace', 'verdict', 'waltz', 'swan']) {
      state.reset()
      const g = qa.g,
        f = g.field
      f.begin(g)
      f.oz = 0
      g.z = 7
      f.resolve(g)
      frame(0.02)
      f.conduct(g, id)
      f.life = 100000
      q.copy(group.getObjectByName('LeftHand').quaternion)
      for (let i = 0; i < 1500 && f.cast; i++) {
        frame(1 / 60, false)
        if (!f.cast) break
        const hand = group.getObjectByName('LeftHand').quaternion
        turn = Math.max(turn, (q.angleTo(hand) * 180) / Math.PI)
        q.copy(hand)
        if (i % 4 === 0) {
          let low = 3
          for (const j of shoes) {
            m.applyBoneTransform(j, v.fromBufferAttribute(pos, j))
            low = Math.min(low, v.applyMatrix4(m.matrixWorld).y)
          }
          if (low < soleMin) {
            soleMin = low
            worst = [id, f.cast.t, group.position.y]
          }
          if (group.position.y < 0.001) soleMax = Math.max(soleMax, low)
        }
        if (i % 18 === 0) snapshot(id, f.cast.t)
      }
    }
    state.reset()
    const g = qa.g,
      f = g.field
    f.begin(g)
    g.x = 6
    f.resolve(g)
    frame(0.016)
    const low = m.geometry.index,
      handLow = hands.geometry.index
    const gl = document.querySelector('canvas#game').getContext('webgl2')
    const imgs = [],
      draw = (idx, handIdx) => {
        m.geometry.setIndex(idx)
        hands.geometry.setIndex(handIdx)
        pipe.draw(0, g)
        const arr = new Uint8Array(240 * 240 * 4)
        gl.readPixels(520, 240, 240, 240, gl.RGBA, gl.UNSIGNED_BYTE, arr)
        imgs.push([qa.pipe.stats.tris, gl.getError(), gl.canvas.toDataURL().split(',')[1]])
        return arr
      }
    camera.position.set(0, 1.29, 9)
    camera.lookAt(0, 1.12, 0)
    camera.fov = 43
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const a = draw(hi, handHi),
      d = draw(low, handLow)
    state.reset()
    frame(0.016, false)
    if (m.geometry.index !== hi || hands.geometry.index !== handHi)
      throw Error('The close view did not restore both meshes')
    let sum = 0,
      n = 0,
      peak = 0
    for (let i = 0; i < a.length; i += 4) {
      const diff = Math.max(...[0, 1, 2].map((j) => Math.abs(a[i + j] - d[i + j])))
      sum += diff
      peak = Math.max(diff, peak)
      n += diff > 10
    }
    return {
      imgs,
      transforms,
      turn,
      worst,
      soleMin,
      soleMax,
      hi: hi.count / 3,
      low: low.count / 3,
      handHi: handHi.count / 3,
      handLow: handLow.count / 3,
      n,
      peak,
      mean: sum / (240 * 240),
    }
  })
  const { imgs, transforms, ...summary } = results
  imgs.forEach(([n, err, data], i) => {
    console.log(n, err)
    fs.writeFileSync(out + 'lod' + i + '.png', Buffer.from(data, 'base64'))
  })
  fs.writeFileSync(out + 'pose.json', JSON.stringify(transforms))
  fs.writeFileSync(out + 'rig.json', JSON.stringify(summary, null, 2))
  console.log(summary, errors)
  assert.equal(summary.hi, 299203)
  assert.equal(summary.low, 139999)
  assert.ok(summary.handHi > summary.handLow && summary.handHi <= 10000)
  assert.ok(summary.handLow > 0 && summary.handLow <= 2000)
  assert.ok(summary.turn < 14)
  assert.ok(summary.soleMin > -0.003 && summary.soleMax < 0.004)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
