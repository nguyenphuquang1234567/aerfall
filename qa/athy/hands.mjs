import { create, out } from './setup.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const { p, b, errors, capture } = await create(false, 820, 560)
const tag = process.argv[2] || 'after'
try {
  await p.evaluate(() => {
    let { state, frame } = qa
    for (let i = 0; i < 60; i++) frame(1 / 60, false)
    frame(0.01)
    document.querySelector('#hud').style.visibility = 'hidden'
  })
  let parts = []
  for (let side of [1, -1])
    for (let j of [1, -1]) {
      await p.evaluate(
        ({ side, j }) => {
          const { g, scene, pipe, camera: c } = qa
          const mesh = scene.getObjectByName('Princess').getObjectByProperty('isSkinnedMesh', true)
          const bone = scene.getObjectByName(side === 1 ? 'LeftHand' : 'RightHand')
          const pt = (x, y, z) =>
            c.position
              .clone()
              .set(side * x, y, z)
              .applyMatrix4(bone.matrixWorld)
          c.position.copy(pt(0.158, 0.338 * j, 0.116))
          c.up.copy(pt(0, 0, -j).sub(pt(0, 0, 0))).normalize()
          c.lookAt(pt(0.096, -0.021, 0.012))
          c.fov = 30
          c.updateProjectionMatrix()
          c.updateMatrixWorld()
          pipe.draw(0, g)
        },
        { side, j },
      )
      const img = await p.screenshot({ type: 'jpeg', quality: 96 })
      parts.push({ input: img, left: j === 1 ? 0 : 820, top: side === 1 ? 0 : 560 })
    }
  await sharp({ create: { width: 1640, height: 1120, channels: 3, background: '#111' } })
    .composite(parts)
    .jpeg({ quality: 94 })
    .toFile(out + tag + '-hands.jpg')
  console.log(tag, errors)
} finally {
  await b.close()
}
