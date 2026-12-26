import assert from 'node:assert/strict'
import sharp from 'sharp'
import { create } from './setup.mjs'
import { writeFileSync } from 'node:fs'
const { b, p, errors } = await create(false, 960, 960)
try {
  const frames = await p.evaluate(() => {
    const { g, scene, effects, camera: c, pipe, frame } = qa,
      f = g.field,
      boss = scene.getObjectByName('Ice Queen')
    const head = boss.getObjectByName('Head')
    const draw = pipe.draw
    f.state = 'duel'
    f.idle = 100
    for (let i = 0; i < 100; i++) frame(1 / 60, false)
    f.clock = 0
    f.yaw = 0
    const take = (h, span) => {
      pipe.draw = (...args) => {
        head.morphTargetInfluences.fill(0)
        for (const o of scene.children) o.visible = o === boss
        scene.background = head.material.color.clone().setRGB(0.029, 0.049, 0.086)
        effects.visible = false
        c.position.set(0, h * 1.32, 5.2)
        c.lookAt(0, h * 1.32, 0)
        c.updateMatrixWorld()
        const r = (span * 1.32) / 2
        c.projectionMatrix.makeOrthographic(-r, r, r, -r, 0.06, 180)
        c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
        draw.apply(pipe, args)
      }
      frame(0)
      return document.querySelector('#game').toDataURL('image/png').split(',')[1]
    }
    return [take(1.508, 0.409), take(0.85, 1.79)]
  })
  for (let i = 0; i < 2; i++)
    writeFileSync(
      'work/record/ice-face/game-' + ['head', 'full'][i] + '.png',
      Buffer.from(frames[i], 'base64'),
    )
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}

// Compare only the character. Erode the Blender silhouette two pixels
// to avoid measuring differences in background and edge antialiasing.
async function pixels(path) {
  return sharp('work/record/ice-face/' + path + '.png')
    .removeAlpha()
    .raw()
    .toBuffer()
}

for (const name of ['head', 'full']) {
  const ref = await pixels('blender-shaded-' + name)
  const game = await pixels('game-' + name)
  assert.equal(game.length, 960 * 960 * 3)
  assert.equal(ref.length, game.length)
  const mask = new Uint8Array(960 * 960)
  for (let i = 0; i < mask.length; i++)
    for (let c = 0; c < 3; c++) if (Math.abs(ref[3 * i + c] - ref[c]) > 7) mask[i] = 1
  const delta = [0, -1, 1, -960, 960]
  let count = 0,
    err = 0
  for (let i = 1922; i < mask.length - 1922; i++) {
    if (!mask[i] || !delta.every((a) => delta.every((b) => mask[i + a + b]))) continue
    count++
    for (let c = 0; c < 3; c++) err += Math.abs(ref[i * 3 + c] - game[i * 3 + c])
  }
  const mae = err / (3 * count)
  console.log(name, count, mae.toFixed(3))
  assert.ok(count > 190000 && mae < 6)
}
