import fs from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const dir = 'work/record/clockrose/arms/' + (process.argv[2] || 'after') + '/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 648 } })
  p.on('pageerror', (e) => console.error(e.stack))
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 1000))
  })
  await p.goto('http://127.0.0.1:5177/?mode=clockrose')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(() => {
    qa.freeze()
    document.querySelector('#hud').hidden = true
  })
  for (const arg of process.argv.length > 3
    ? process.argv.slice(3)
    : [
        'ready_1_F',
        'ready_1_L',
        'ready_1_R',
        'ready_1_s',
        'idle_1_F',
        'intro_2.48_v',
        'intro_2.94_v',
        'intro_3.42_v',
        'intro_3.65_v',
        'intro_4.16_v',
        'intro_4.70_F',
        'intro_5.6_F',
        'intro_6.21_F',
        'flock_1.17_F',
        'briar_1.43_F',
        'lunge_1.11_F',
      ]) {
    const shot = await p.evaluate((arg) => {
      let [key, time, view] = arg.split('_')
      const { state, scene, frame, pipe, camera } = qa
      state.reset()
      const g = qa.g,
        f = g.field
      const model = scene.getObjectByName('Mirelle')
      if (key === 'intro') f.enter(g)
      if (!['ready', 'intro'].includes(key)) {
        f.begin(g)
        f.idle = 100
        g.z = 7
        f.oz = 0
        f.resolve(g)
        if (key !== 'idle') f.conduct(g, key)
      }
      for (let i = 0; i < Math.round(60 * time); i++) frame(1 / 60, false)
      frame(0, false)
      if (view !== 'v') {
        const face = view === 'F' || view === 's' || view === 'B'
        const a =
          view === 's' ? 1.32 : view === 'B' ? 3.14 : view === 'R' ? -0.6 : view === 'L' ? 0.37 : 0
        const obj = model.getObjectByName(face ? 'Spine' : (view === 'R' ? 'Right' : 'Left') + 'Hand')
        let pt = obj.getWorldPosition(model.position.clone())
        if (face) pt.y += 0.031
        else
          pt.lerp(
            model
              .getObjectByName((view === 'R' ? 'Right' : 'Left') + 'HandMiddle1')
              .getWorldPosition(model.position.clone()),
            0.56,
          )
        const d = face ? 2.78 : 0.81
        camera.position.copy(pt)
        camera.position.x += d * Math.sin(a)
        camera.position.z += d * Math.cos(a)
        camera.position.y += 0.09
        camera.fov = 30
        camera.lookAt(pt)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        qa.effects.visible = false
      } else qa.effects.visible = true
      pipe.draw(0, g)
      return document.querySelector('#game').toDataURL('image/jpeg', 0.95).split(',')[1]
    }, arg)
    assert(shot.length > 4000)
    fs.writeFileSync(dir + arg + '.jpg', Buffer.from(shot, 'base64'))
  }
} finally {
  await browser.close()
}
