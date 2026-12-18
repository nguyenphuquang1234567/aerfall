import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = [],
  views = []
try {
  const p = await browser.newPage({ viewport: { width: 928, height: 550 } })
  p.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 350))
      errors.push(m.text())
    }
  })
  await p.goto('http://127.0.0.1:5177/?mode=kurome')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(() => {
    qa.freeze()
    const { g } = qa
    g.field.begin(g)
    g.field.move(g, 0, 0)
    g.field.conduct(g, 'ninth')
    document.querySelectorAll('body>*:not(canvas)').forEach((el) => {
      if (!el.querySelector('canvas')) el.style.display = 'none'
    })
  })
  for (const t of [19.72, 21.34, 21.65]) {
    for (const side of [
      [0.24, 0.04, 1],
      [-0.2, 0.09, -1],
      [0.91, -0.58, 0.16],
    ]) {
      const measure = await p.evaluate(
        ([t, side]) => {
          const { g, scene, frame, camera: c, pipe } = qa
          while (g.field.cast.t < t) {
            g.field.life = 18640
            frame(1 / 120, false)
          }
          frame(0, false)
          scene.updateMatrixWorld()
          const hand = scene.getObjectByName('SwordHand'),
            sword = scene.getObjectByName('Execution')
          const v = hand.position.clone(),
            i = sword.position.clone()
          const target = sword.localToWorld(v.clone().set(0, -0.407, 0))
          const aim = hand.worldToLocal(target.clone())
          // In blade space the guard is at y=0 and the pommel at y=-.835.
          // A reverse grip can still be perfectly centred along the handle.
          const fingers = scene.getObjectByName('Digits')
          const joint = fingers.matrix.clone()
          const along = []
          for (let k = 5; k < 10; k++) {
            fingers.getMatrixAt(k, joint)
            const point = fingers.localToWorld(v.setFromMatrixPosition(joint))
            along.push(sword.worldToLocal(point).y)
          }
          if (!along.every((y, k) => y < 0 && y > -0.835 && (!k || y < along[k - 1])))
            throw Error(
              'Thumb must be nearest guard and little finger nearest pommel: ' + along.join(', '),
            )
          c.position
            .copy(hand.localToWorld(i.set(...side).multiplyScalar(3)))
            .add(target)
            .sub(hand.getWorldPosition(v.clone()))
          c.lookAt(target)
          c.fov = 35
          c.updateProjectionMatrix()
          c.updateMatrixWorld()
          // The inspection camera sits behind the wings. Only isolate
          // these closeups. The orbit test and the recording keep all VFX.
          qa.effects.getObjectByName('Pinions').visible = false
          pipe.draw(0, g)
          return [aim.x, aim.y, aim.z]
        },
        [t, side],
      )
      console.log(t, measure)
      assert.ok(
        Math.hypot(measure[0], measure[1] + 0.17, measure[2] + 0.225) < 0.001,
        'Mid-grip slipped out of the palm',
      )
      views.push(
        await sharp(await p.screenshot())
          .resize(524)
          .toBuffer(),
      )
    }
  }
  await sharp({ create: { width: 1572, height: 933, channels: 3, background: '#0a0611' } })
    .composite(views.map((input, i) => ({ input, left: (i % 3) * 524, top: Math.floor(i / 3) * 311 })))
    .jpeg({ quality: 95 })
    .toFile('qa/kurome/grip.jpg')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
