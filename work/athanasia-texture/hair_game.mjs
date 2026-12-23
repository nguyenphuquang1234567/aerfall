import { create } from '../../qa/athy/setup.mjs'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const out = path.resolve(process.env.TEXTURE_RUN || 'work/record/athanasia/nb3', 'game')
fs.mkdirSync(out, { recursive: true })
const { p, b, errors } = await create(
  false,
  1500,
  1080,
  process.argv[2] || 'http://127.0.0.1:5257/?mode=athanasia',
)
try {
  const shot = (name) => p.screenshot({ path: path.join(out, name + '.png') })
  await p.evaluate(() => {
    const mesh = qa.scene.getObjectByName('Princess').getObjectByProperty('isSkinnedMesh', true)
    window.detailIndex = mesh.geometry.index
  })
  await p.click('#enter-rift')
  await p.evaluate(() => {
    const { state, frame } = qa
    state.reset()
    const { g } = qa
    const f = g.field
    f.begin(g)
    f.oz = f.ox = 0
    g.x = 0
    g.z = 5
    f.resolve(g)
    f.idle = 100
    for (let i = 0; i < 90; i++) frame(1 / 60, false)
    frame(0)
  })
  await shot('play')
  await p.evaluate(() => {
    document.querySelectorAll('body>:not(canvas)').forEach((e) => (e.style.visibility = 'hidden'))
    if (qa.hero.obj.parent !== qa.scene) qa.hero.obj.parent.visible = false
  })
  for (const [name, yaw, pitch, y, distance, angle, age] of [
    ['far', 8, 1, 1.66, 2.07, 32, 0],
    ['front', 8, 1, 1.66, 2.07, 32, 0],
    ['temple', -61, 6, 1.737, 1.89, 32, 0],
    ['rear', 180, 5, 1.483, 2.38, 35, 0],
    ['top', 38, 61, 1.697, 2.1, 29, 0],
    ['turn', 132, 1, 1.49, 2.54, 33, 0],
    ['foil', -17, 2, 1.33, 2.9, 42, 0.71],
    ['swing', 129, 3, 1.38, 3.25, 40, 1.09],
  ]) {
    const result = await p.evaluate(
      ([yaw, pitch, y, r, angle, t, hi]) => {
        const { g, scene, frame, camera: c, pipe } = qa,
          f = g.field
        if (t) {
          if (!f.cast) f.conduct(g, 'foil')
          for (let i = 0; i < 155 && f.cast?.t < t - 1e-4; i++) frame(1 / 60, false)
          frame(0)
        }
        const mesh = scene.getObjectByName('Princess').getObjectByProperty('isSkinnedMesh', true)
        const a = (yaw * Math.PI) / 180,
          h = (pitch * Math.PI) / 180
        const root = mesh.skeleton.bones.find((b) => b.name === 'Head')
        const head = root.getWorldPosition(c.position.clone())
        const x = t ? head.x : f.ox,
          z = t ? head.z : f.oz
        if (t) y = head.y - 0.43
        if (hi) mesh.geometry.setIndex(window.detailIndex)
        c.position.set(
          x + r * Math.cos(h) * Math.sin(a),
          y + r * Math.sin(h),
          z + r * Math.cos(h) * Math.cos(a),
        )
        c.lookAt(x, y, z)
        c.fov = angle
        c.updateProjectionMatrix()
        c.updateMatrixWorld()
        pipe.draw(0, g)
        return [
          mesh.material.map.image.width,
          mesh.geometry.index.count,
          mesh.skeleton.bones.length,
          f.cast?.t || 0,
        ]
      },
      [yaw, pitch, y, distance, angle, age, name !== 'far'],
    )
    console.log(name, result)
    assert.equal(result[0], 4096)
    await shot(name)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
