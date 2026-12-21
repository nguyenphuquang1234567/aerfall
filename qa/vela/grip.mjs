import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'work/record/vela/' + (process.argv[2] || 'grip')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 650, height: 580 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 280))
  })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=vela')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('m')
  const result = await page.evaluate(() => {
    qa.freeze()
    const { hero, camera, pipe } = qa,
      n = hero.nodes,
      bow = hero.bow,
      mesh = bow.body
    const p = bow.top.clone(),
      q = n.Hips.quaternion.clone()
    window.setup = (key, time) => {
      qa.state.reset()
      const { g } = qa
      g.x = 0
      g.z = 6
      g.yaw = Math.PI
      qa.input.read = () => [0, 0, false]
      for (let i = 0; i < 32; i++) qa.frame(1 / 60, false)
      if (key === 'run') qa.input.read = () => [0, -1, false]
      else if (key !== 'idle') g.press(key)
      for (let i = 0; i < Math.round(time * 120); i++) qa.frame(1 / 120, false)
      const ang = (side) => {
        const h = n[side + 'Hand'],
          v = h.getWorldPosition(p.clone()).sub(h.parent.getWorldPosition(p.clone()))
        const hand = p
          .set(side === 'Left' ? 1 : -1, 0, 0)
          .applyQuaternion(h.getWorldQuaternion(q).multiply(h.rest.clone().invert()))
        return Math.round((hand.angleTo(v) * 180) / Math.PI)
      }
      const fore = n.LeftHand.getWorldPosition(p.clone())
        .sub(n.LeftForeArm.getWorldPosition(p.clone()))
        .normalize()
        .applyQuaternion(mesh.getWorldQuaternion(q).invert())
      return [
        ang('Left'),
        ang('Right'),
        ...fore.toArray().map((x) => +x.toFixed(2)),
        +Math.min(bow.top.y, bow.bottom.y).toFixed(2),
      ]
    }
    window.snap = (xyz, local) => {
      const a = bow.grip.clone()
      if (!local) a.lerp(n.LeftForeArm.getWorldPosition(p), 0.32)
      camera.position
        .fromArray(xyz)
        .applyQuaternion(local ? mesh.getWorldQuaternion(q) : hero.obj.getWorldQuaternion(q))
        .add(a)
      camera.up.set(0, 1, 0)
      if (local) camera.up.applyQuaternion(q)
      camera.lookAt(a)
      camera.fov = 35
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      pipe.draw(0, qa.g)
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.94).split(',')[1]
    }
    setup('idle', 0)
    const pts = {}
    for (const k of Object.keys(n))
      if (k.startsWith('LeftHand') || k === 'LeftForeArm')
        pts[k] = mesh
          .worldToLocal(n[k].getWorldPosition(p))
          .toArray()
          .map((x) => Math.round(x * 1000))
    const handle = []
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i, p)
      if (Math.abs(p.y) < 0.075) handle.push(p.toArray().map((x) => Math.round(x * 1000)))
    }
    const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true),
      attr = skin.geometry.attributes
    const hand = {}
    const m = mesh.matrixWorld.clone().invert().multiply(skin.matrixWorld)
    for (let i = 0; i < attr.position.count; i++) {
      if (attr.position.getX(i) < 0.59) continue
      const bone = skin.skeleton.bones[attr.skinIndex.getX(i)].name
      skin.getVertexPosition(i, p).applyMatrix4(m)
      ;(hand[bone] ??= []).push(p.toArray().map((x) => +(x * 1000).toFixed(2)))
    }
    return { pts, handle, hand }
  })
  const { pts, handle } = result
  assert(handle.length > 0)
  const angles = {}
  for (const [id, t] of [
    ['idle', 0],
    ['run', 0.4],
    ['run', 0.68],
    ['q', 0.21],
    ['attack', 0.15],
    ['r', 0.966],
    ['e', 0.193],
    ['f', 0.14],
    ['r', 3.1],
  ]) {
    const k = id + Math.round(t * 1000)
    angles[k] = await page.evaluate(([id, t]) => setup(id, t), [id, t])
    const views = [
      [0.83, 0.2, 0.36],
      [0.73, 0.15, -0.57],
      [-0.47, 0.23, 0.85],
    ]
    if (id === 'idle')
      views.push([0.39, 0.1, 0.05], [-0.32, 0.04, 0.29], [0, 0.095, 0.39], [0.1, 0.35, -0.24])
    for (let i = 0; i < views.length; i++) {
      const raw = await page.evaluate(([v, local]) => snap(v, local), [views[i], i >= 3])
      fs.writeFileSync(dir + '/' + k + '-' + i + '.jpg', Buffer.from(raw, 'base64'))
    }
  }
  // Check the deformed glove in the bow's own frame. The leather
  // winding is about 16 mm in radius and oval in cross section.
  for (const digit of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
    const points = result.hand['LeftHand' + digit + '3']
    const nearest = Math.min(...points.map(([x, , z]) => Math.hypot(x, z)))
    assert(nearest > 13 && nearest < 19, digit + ' contact at ' + nearest + ' mm')
  }
  for (const [id, [left, right]] of Object.entries(angles))
    assert(left <= 14 && right <= 15, id + ' wrist')
  console.log(angles, errors)
  fs.writeFileSync(dir + '/data.json', JSON.stringify({ ...result, angles }))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
