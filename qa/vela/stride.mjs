import { Quaternion, Vector3 } from 'three'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const tag = process.argv[2] || 'stride'
const dir = 'work/record/vela/' + tag
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const touch = !!process.env.TOUCH
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: touch ? 844 : 624, height: touch ? 390 : 640 },
    isMobile: touch,
    hasTouch: touch,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 350))
  })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=vela')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('m')
  await page.addStyleTag({
    content: 'body>*:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}',
  })
  const info = await page.evaluate(async () => {
    qa.freeze()
    const { hero, camera, pipe } = qa,
      n = hero.nodes
    const p = hero.bow.top.clone(),
      q = n.Hips.quaternion.clone()
    const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true),
      attr = skin.geometry.attributes.position
    const soles = [[], []]
    for (let i = 0; i < attr.count; i++) if (attr.getY(i) < 0.055) soles[+(attr.getX(i) > 0)].push(i)
    const get = (n) => hero.obj.worldToLocal(n.getWorldPosition(p)).toArray()
    const qs = (n) => n.quaternion.toArray()
    const boneNames = [
      'RightArm',
      'RightForeArm',
      'RightHand',
      'LeftArm',
      'LeftForeArm',
      'LeftHand',
      'RightLeg',
      'LeftLeg',
      'RightFoot',
      'LeftFoot',
      'Hips',
      'Head',
    ]
    window.setup = (hz = 60) => {
      qa.state.reset()
      const { g } = qa
      g.x = 4.8
      g.z = 7
      g.yaw = Math.PI
      qa.input.read = () => [0, 0, false]
      for (let i = 0; i < 15; i++) qa.frame(1 / hz, false)
      window.data = []
      window.step = (speed = 5.3, dir = 0) => {
        qa.input.read = () => [(Math.sin(dir) * speed) / 5.3, (-Math.cos(dir) * speed) / 5.3, false]
        qa.frame(1 / hz, false)
        const pts = boneNames.map((k) => get(n[k]))
        const rot = boneNames.map((k) => qs(n[k]))
        const low = soles.map((set) => {
          let y = 1
          for (let i = 0; i < set.length; i += 3) {
            skin.getVertexPosition(set[i], p).applyMatrix4(skin.matrixWorld)
            y = Math.min(y, p.y)
          }
          return y
        })
        const angle = (side) => {
          const arm = hero.bow[side]
          const wrist = arm.socket.parent
          const forward = p
            .set(side === 'left' ? 1 : -1, 0, 0)
            .applyQuaternion(wrist.getWorldQuaternion(q).multiply(wrist.rest.clone().invert()))
          return (
            (180 / Math.PI) *
            forward.angleTo(
              wrist.getWorldPosition(p.clone()).sub(wrist.parent.getWorldPosition(p.clone())),
            )
          )
        }
        const d = {
          pts,
          rot,
          low,
          left: angle('left'),
          right: angle('right'),
          phase: g.gait.phase,
          speed: g.gait.speed,
          yaw: g.yaw,
          x: g.x,
          z: g.z,
          tip: Math.min(hero.bow.top.y, hero.bow.bottom.y),
          id: g.action?.id,
        }
        data.push(d)
      }
      window.snap = (angle) => {
        const a = (angle * Math.PI) / 180
        camera.position.set(g.x + Math.sin(a) * 3.2, 1.23, g.z + Math.cos(a) * 3.2)
        camera.lookAt(g.x, 0.91, g.z)
        camera.fov = 39
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.draw(0, g)
        return document.querySelector('canvas').toDataURL('image/jpeg', 0.92).split(',')[1]
      }
    }
    setup()
    return { boneNames, soles: soles.map((s) => s.length) }
  })
  const take = (name, raw) => fs.writeFileSync(dir + '/' + name + '.jpg', Buffer.from(raw, 'base64'))
  const angles = (process.env.ANGLES || '86,0,155').split(',').map(Number)
  const count = +(process.env.FRAMES || 0)
  if (count > 0) {
    for (let i = 0; i < count; i++) {
      const frame = await page.evaluate(
        ({ i, angles, speed, mode }) => {
          if (mode === 'start' && i === 56) qa.g.press('attack')
          step(mode === 'start' && (i < 8 || i > 94) ? 0 : speed)
          if (mode === 'all' || mode === 'start' || (i >= 20 && i < 56 && (i - 20) % 3 === 0))
            return angles.map((a) => snap(a))
        },
        { i, angles, speed: +(process.env.SPEED || 5.3), mode: process.env.MODE },
      )
      if (frame) frame.forEach((raw, j) => take(angles[j] + '-' + i, raw))
    }
  }
  const runs = await page.evaluate(() => {
    const runs = {}
    for (const hz of [30, 60, 120])
      for (const speed of [5.3, 7.9]) {
        setup(hz)
        for (let i = 0; i < Math.round(1.34 * hz); i++) step(speed)
        runs[hz + '/' + speed] = data
      }
    setup()
    for (let i = 0; i < 147; i++)
      step(i < 9 || i >= 122 ? 0 : 5.3, i < 42 ? 0 : i < 66 ? -Math.PI / 2 : i < 94 ? Math.PI / 2 : 0)
    runs.turn = data
    setup()
    for (let i = 0; i < 123; i++) {
      if (i === 56) qa.g.press('attack')
      step(i < 8 || i > 94 ? 0 : 5.3)
    }
    runs.shot = data
    for (const id of ['attack', 'dash', 'q', 'e', 'f', 'r']) {
      for (let start = 17; start < 50; start += 4) {
        setup()
        for (let i = 0; i < start + 14; i++) {
          if (i === start) qa.g.press(id)
          step(5.3)
        }
        runs[id + start] = data.slice(start - 1)
      }
    }
    setup()
    for (let i = 0; i < 100; i++) {
      if (i === 6) qa.g.press('attack')
      step(0)
    }
    runs.basic = data
    return runs
  })
  fs.writeFileSync(dir + '/skeleton.json', JSON.stringify({ info, runs, errors }))
  assert.deepEqual(errors, [])
  for (const [name, frames] of Object.entries(runs)) {
    assert(
      frames.every((d) => d.low.every((y) => y > -0.005) && d.tip > 0.02),
      name + ' floor',
    )
    assert(
      frames.every((d) => d.left < 15 && d.right < 23),
      name + ' wrist',
    )
  }
  const elbow = info.boneNames.indexOf('RightForeArm')
  for (const speed of [5.3, 7.9]) {
    const frames = runs['60/' + speed].slice(18)
    let step = 0,
      travel = 0
    for (let i = 1; i < frames.length; i++) {
      const [a, b] = frames.slice(i - 1, i + 1)
      const q = (d) => new Quaternion().fromArray(d.rot[elbow]).normalize()
      const point = (d) => new Vector3().fromArray(d.pts[elbow])
      step = Math.max(step, (q(a).angleTo(q(b)) * 180) / Math.PI)
      travel = Math.max(travel, point(a).distanceTo(point(b)))
    }
    console.log({ speed, step, travel })
    assert(
      frames.every((d) => Math.abs(d.speed - speed) < 0.12),
      'running at ' + speed,
    )
    assert(step < 12 && travel < 0.08, 'elbow continuity at ' + speed)
  }
} finally {
  await browser.close()
}
