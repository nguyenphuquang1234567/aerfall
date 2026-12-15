import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const phase = process.argv[2] || 'after'
const mode = process.argv[3]
const dir = 'work/record/polish/' + phase
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  for (const name of ['sayo', 'clockrose']) {
    const p = await b.newPage({ viewport: { width: 1200, height: 750 } })
    p.on('pageerror', (e) => errors.push(e.stack))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 2300))
    })
    await p.goto('http://127.0.0.1:5177/?mode=' + name)
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 15000 })
    await p.evaluate(() => qa.freeze())
    const shots = mode === 'fx' ? [] : ['front', 'quarter', 'side', 'blink', 'intro_4.13', 'intro_4.58']
    if (mode !== 'face')
      shots.push(
        ...(name === 'sayo'
          ? [
              'intro_5.66',
              'sever_1.12',
              'sever_1.98',
              'rake_0.98',
              'wire_1.7',
              'wire_3.05',
              'dive_1.22',
              'dive_1.64',
              'dive_2.17',
              'murder_1.4',
              'murder_2.68',
              'murder_7.78',
              'murder_8.2',
              'silence_2.65',
              'silence_3.5',
              'silence_3.73',
              'silence_6.95',
              'silence_7.19',
            ]
          : ['dial_1.73', 'dial_6.48', 'cocoon_4.87', 'cocoon_6.81']),
      )
    for (const key of shots) {
      const data = await p.evaluate(
        ({ key, name, phase }) => {
          const { state, scene, camera, pipe, frame } = qa
          state.reset()
          const g = qa.g,
            f = g.field
          let [move, t] = key.split('_')
          qa.effects.visible = true
          for (const id of ['Waxing', 'Waning']) {
            const prop = scene.getObjectByName(id)
            if (prop) prop.visible = Boolean(t)
          }
          if (move === 'intro' || !t) f.enter(g)
          else {
            f.begin(g)
            f.idle = 100
            f.oz = 0
            g.z = move === 'rake' ? 3 : 7
            f.resolve(g)
            f.conduct(g, move)
          }
          const stamp = t ? +t : move === 'blink' ? (name === 'sayo' ? 3.46 : 2.3) : 4.13
          for (let i = 0; i < Math.round(60 * stamp); i++) frame(1 / 60, false)
          frame(0, false)
          if (!t) {
            const obj = scene.getObjectByName(name === 'sayo' ? 'Sayo' : 'Mirelle')
            const point = obj.getObjectByName('Head').getWorldPosition(obj.position.clone())
            point.y += name === 'sayo' ? 0.102 : 0.078
            const a = move === 'side' ? 1.16 : move === 'quarter' ? -0.62 : 0
            camera.position.copy(point)
            camera.position.x += 0.788 * Math.sin(a)
            camera.position.z += 0.788 * Math.cos(a)
            camera.fov = 23
            camera.lookAt(point)
            camera.updateProjectionMatrix()
            camera.updateMatrixWorld()
            qa.effects.visible = false
          }
          pipe.bloom.value = phase === 'dim' ? 0 : 1
          pipe.draw(0, g)
          return document.querySelector('#game').toDataURL('image/png').split(',')[1]
        },
        { key, name, phase },
      )
      fs.writeFileSync(dir + '/' + name + '-' + key + '.png', Buffer.from(data, 'base64'))
      if (errors.length) throw Error(errors.join('\n').slice(0, 2200))
    }
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
