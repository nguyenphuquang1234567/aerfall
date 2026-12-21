import { Quaternion, Vector3 } from 'three'
import { bowMoves } from '../../src/vela/moves.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'work/record/vela/' + (process.argv[2] || 'draw')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 760, height: 640 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 280))
  })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5192/') + '?style=vela')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('m')
  await page.evaluate(() => {
    qa.freeze()
    const { hero, camera, pipe } = qa,
      n = hero.nodes,
      bow = hero.bow
    const p = bow.top.clone(),
      q = n.Hips.quaternion.clone()
    window.setup = (id, run) => {
      qa.state.reset()
      const { g } = qa
      g.x = 0
      g.z = 7
      g.yaw = Math.PI
      qa.input.read = () => [0, 0, false]
      for (let i = 0; i < 32; i++) qa.frame(1 / 60, false)
      if (run) {
        qa.input.read = () => [0, -1, false]
        for (let i = 0; i < 25; i++) qa.frame(1 / 60, false)
      }
      window.advance = (index, hz) => {
        if (index === 0) g.press(id === 'chain' ? 'attack' : id)
        if (id === 'chain' && (index === Math.round(0.296 * hz) || index === Math.round(0.62 * hz)))
          g.press('attack')
        qa.frame(1 / hz, false)
        const d = { id: g.action?.id, t: g.action?.t, hook: bow.hook, flex: bow.flex }
        const get = (v) => hero.obj.worldToLocal(v).toArray()
        for (const name of [
          'RightArm',
          'RightForeArm',
          'RightHand',
          'LeftArm',
          'LeftForeArm',
          'LeftHand',
          'Head',
        ]) {
          const h = n[name]
          d[name] = get(h.getWorldPosition(p))
          d[name + 'Q'] = h.quaternion.toArray()
          if (name.endsWith('Hand')) {
            const axis = p
              .set(name[0] === 'L' ? 1 : -1, 0, 0)
              .applyQuaternion(h.getWorldQuaternion(q).multiply(h.rest.clone().invert()))
            d[name + 'Angle'] =
              (axis.angleTo(h.getWorldPosition(p.clone()).sub(h.parent.getWorldPosition(p.clone()))) *
                180) /
              Math.PI
          }
        }
        for (const v of ['grip', 'rest', 'nock', 'pinch', 'top', 'bottom']) d[v] = get(p.copy(bow[v]))
        return d
      }
      window.snap = (angle) => {
        const a = (angle * Math.PI) / 180,
          y = n.Hips.getWorldPosition(p).y + 0.19
        camera.position.set(g.x + Math.sin(a) * 2.7, y + 0.12, g.z + Math.cos(a) * 2.7)
        camera.lookAt(g.x, y, g.z)
        camera.fov = 33
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        pipe.draw(0, g)
        return document.querySelector('canvas').toDataURL('image/jpeg', 0.94).split(',')[1]
      }
    }
  })
  const angles = (process.env.ANGLES || '108,-45').split(',').map(Number)
  const skip = +(process.env.SKIP || 0)
  const runs = {}
  for (const [id, duration] of Object.entries({
    chain: 1.55,
    q: 0.82,
    f: 0.86,
    r: 5.2,
    e: 1,
    dash: 0.47,
    run: 0.58,
  })) {
    const hz = +(process.env.HZ || 60)
    const shots = skip && (process.env.IDS || 'chain').split(',').includes(id)
    runs[id] = await page.evaluate(
      ([id, duration, hz, shots]) => {
        setup(id === 'run' ? 'attack' : id, id === 'run')
        if (!shots) return Array.from({ length: Math.round(duration * hz) }, (_, i) => advance(i, hz))
        return []
      },
      [id, duration, hz, shots],
    )
    if (!shots) continue
    for (let i = 0; i < Math.round(duration * hz); i++) {
      const [data, ...images] = await page.evaluate(
        ([i, hz, angles]) => [advance(i, hz), ...angles.map((a) => snap(a))],
        [i, hz, i % skip ? [] : angles],
      )
      runs[id].push(data)
      images.forEach((data, j) =>
        fs.writeFileSync(
          dir + '/' + id + '-' + angles[j] + '-' + i + '.jpg',
          Buffer.from(data, 'base64'),
        ),
      )
    }
  }
  fs.writeFileSync(dir + '/draw.json', JSON.stringify(runs))
  assert.deepEqual(errors, [])
  const hz = +(process.env.HZ || 60)
  // Measure the last drawn pose just before the string is released.
  for (const [id, t] of [
    ['a', bowMoves.a.release],
    ['b', bowMoves.b.release],
    ['c', bowMoves.c.release],
    ['q', bowMoves.q.release],
    ['f', 0.15],
    ['r', 1.19],
    ['r', 3.2],
    ['run', bowMoves.a.release],
  ]) {
    const seq = runs[id] || runs.chain
    const action = id === 'run' ? 'a' : id
    const i = seq.findLastIndex((d) => d.id === action && d.t <= t)
    const d = seq[i]
    assert(d && d.t > t - 1.1 / hz && d.hook > 0.97, id + ' full draw')
    const point = (k) => new Vector3().fromArray(d[k])
    const arm = point('RightHand').sub(point('RightForeArm'))
    const shaft = point('rest').sub(point('pinch'))
    const error = (arm.angleTo(shaft) * 180) / Math.PI
    console.log(id, t, 'alignment', error.toFixed(1))
    assert(error < 13 && point('pinch').distanceTo(point('Head')) < 0.16, id + ' jaw anchor')
    assert(point('pinch').distanceTo(point('nock')) < 0.001, id + ' nocking point')
    const after = seq.find((e) => e.id === action && e.t >= t + 0.04)
    assert(after && after.hook < 0.01, id + ' string release')
  }
  for (const [name, frames] of Object.entries(runs)) {
    assert(
      frames.every((d) => d.LeftHandAngle < 15 && d.RightHandAngle < 23),
      name + ' wrist',
    )
    if (hz === 60 && (name === 'chain' || name === 'run')) {
      for (const key of ['RightArmQ', 'RightForeArmQ', 'RightHandQ']) {
        const qs = frames.map((d) => new Quaternion().fromArray(d[key]).normalize())
        for (let i = 1; i < qs.length; i++)
          assert(qs[i].angleTo(qs[i - 1]) < 0.72, name + ' ' + key + ' ' + i)
      }
    }
  }
} finally {
  await browser.close()
}
