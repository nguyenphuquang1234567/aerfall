import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await p.goto('http://127.0.0.1:5177/?mode=clockrose')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const rows = await p.evaluate(
    (phase) => {
      qa.freeze()
      const { state, scene, camera, frame } = qa,
        boss = scene.getObjectByName('Mirelle')
      const bone = (name) => boss.getObjectByName(name)
      const gloves = bone('Mirelle gloves')
      const sides = ['Left', 'Right'].map((side) => {
        const palm = bone(side + 'Hand'),
          dur = palm.quaternion.clone()
        const fingers = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map((f) => {
          const start = bone(side + 'Hand' + f + '1')
          return [
            start,
            start.children[0],
            start.children[0].children[0],
            start.children[0].children[0].children[0],
          ]
        })
        return { palm, dur, fingers }
      })
      const head = bone('Head'),
        key = bone('Wishkeeper')
      const v = boss.position.clone(),
        eye = v.clone()
      const dots = []
      // Sample the actual key surface in the local coordinates of the key.
      const keyPoints = key.geometry.attributes.position
      for (let j = 0; j < keyPoints.count; j += 4) dots.push(v.clone().fromBufferAttribute(keyPoints, j))
      const projection = key.matrixWorld.clone()
      const q = key.quaternion.clone()
      const result = []
      for (const name of [
        'ready',
        'intro',
        'idle',
        'flock',
        'lunge',
        'briar',
        'echo',
        'dial',
        'cocoon',
        'jump',
      ]) {
        state.reset()
        const g = qa.g,
          f = g.field
        if (!['ready', 'intro'].includes(name)) {
          f.begin(g)
          f.idle = 100
          g.z = 7
          f.oz = 0
          f.resolve(g)
        }
        f.clock += phase
        frame(0.04, false)
        if (name === 'intro') f.enter(g)
        else if (name === 'jump') f.leap(g, 'flock')
        else if (!['idle', 'ready'].includes(name)) f.conduct(g, name)
        const len = f.cast?.length ?? (name === 'intro' ? 8.4 : 1.02)
        const values = {}
        function stat(label, value, high = false) {
          if (!values[label] || (high ? value > values[label][0] : value < values[label][0]))
            values[label] = [value, Math.round(i) / 60]
        }
        let i
        for (i = 0; i < len * 60; i++) {
          frame(1 / 60, false)
          projection.copy(key.matrixWorld).invert()
          eye.copy(head.start).add(v.set(0, 0.086, 0.086))
          eye.sub(head.start).applyQuaternion(q.copy(head.bind).invert())
          head.localToWorld(eye)
          const mask = name === 'ready' || (name === 'intro' && f.intro > 2.35 && f.intro < 5.08)
          if (mask) {
            const e = eye.clone().project(camera)
            for (let k = 0; k < gloves.geometry.attributes.position.count; k += 4) {
              gloves.getVertexPosition(k, v)
              v.applyMatrix4(gloves.matrixWorld).project(camera)
              if (v.z < e.z) stat('eyePx', Math.hypot((e.x - v.x) * 640, (e.y - v.y) * 360))
            }
          }
          for (const { palm, dur, fingers } of sides) {
            palm.getWorldQuaternion(q)
            if (i) stat('turn', (dur.angleTo(q) * 180) / Math.PI, true)
            dur.copy(q)
            for (const chain of fingers) {
              for (const joint of chain) {
                joint.getWorldPosition(v)
                stat('face', v.distanceTo(eye) * 1000)
                v.applyMatrix4(projection)
                if (Math.abs(v.x) > 0.39 || Math.abs(v.z) > 0.21 || v.y > 0.46 || v.y < -0.76) continue
                let d = 1
                for (const p of dots) d = Math.min(d, v.distanceToSquared(p))
                stat(palm.name, Math.sqrt(d) * key.scale.x * 1000)
              }
            }
          }
        }
        result.push({
          name,
          ...Object.fromEntries(
            Object.entries(values).map(([k, [x, t]]) => [k, x.toFixed(2) + ' @' + t.toFixed(2)]),
          ),
        })
      }
      return result
    },
    Number(process.argv[2] || 0),
  )
  console.table(rows)
  // Nearest samples are a regression signal, not a triangle intersection test.
  for (const row of rows) {
    const metric = (k) => Number.parseFloat(row[k])
    if (row.eyePx) assert.ok(metric('eyePx') >= 70, row.name + ' hand obscures eyes')
    assert.ok(metric('face') > 145, row.name + ' hand reaches face')
    for (const key of ['LeftHand', 'RightHand'])
      if (row[key]) assert.ok(metric(key) > 17, row.name + ' key grazes ' + key)
    assert.ok(
      metric('turn') < (row.name === 'intro' ? 12 : 27),
      row.name + ' abrupt world-space hand rotation',
    )
  }
} finally {
  await browser.close()
}
