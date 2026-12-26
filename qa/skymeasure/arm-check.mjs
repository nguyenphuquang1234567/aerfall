// Exercise both the standalone scrubber and the game's live crossfades. A
// perfect palm socket can still hide a wrist folded back through its bracer.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'

const file = 'work/skymeasure-viewer/Skymeasure-Anim-Viewer.html'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  function inspect(solo) {
    const viewer = window.__SKY_VIEWER__
    if (!solo) {
      qa.freeze()
      qa.state.reset()
      for (let i = 0; i < 60; i++) qa.frame(1 / 60, false)
    }
    const { nodes, spear } = solo ? viewer : qa.hero
    const skin = solo ? viewer.skin : qa.hero.obj.getObjectByProperty('isSkinnedMesh', true)
    const vec = () => spear.tip.clone()
    const deg = 180 / Math.PI
    const sides = ['Right', 'Left']
    const gripAxis = sides.map((side, i) => {
      const a = 16.43 / deg
      return vec()
        .set((i ? 1 : -1) * Math.sin(a), 0, Math.cos(a))
        .applyQuaternion(nodes[side + 'Hand'].rest.clone().invert())
    })
    const plates = sides.map((side) => {
      const indices = spear.actions.plates[side + 'Guard']
      const position = skin.geometry.getAttribute('position')
      const [first, last] = indices.reduce(
        ([a, b], j) => [
          position.getX(j) < position.getX(a) ? j : a,
          position.getX(j) > position.getX(b) ? j : b,
        ],
        [indices[0], indices[0]],
      )
      const span = vec()
        .fromBufferAttribute(position, first)
        .distanceTo(vec().fromBufferAttribute(position, last))
      return { first, last, span }
    })
    const clips = {}
    const prev = new Map()
    const step = (id, f) => {
      const stat = (clips[id] ??= { samples: 0 })
      stat.samples++
      const sample = (key, x) => {
        if (!Number.isFinite(x)) throw new Error(id + ' ' + key + ' ' + f)
        if (stat[key] === undefined || stat[key] < x) stat[key] = x
      }
      // +Z in the animated rib cage. World forward changes throughout
      // every flip, including when the character is facing away.
      const forward = vec().set(0, 0, 1).transformDirection(nodes.Spine.matrixWorld)
      for (const [i, side] of sides.entries()) {
        const wrist = nodes[side + 'Hand']
        const [shoulder, elbow, palm, middle] = ['Arm', 'ForeArm', 'Hand', 'HandMiddle1'].map((n) =>
          nodes[side + n].getWorldPosition(vec()),
        )
        const upper = elbow.clone().sub(shoulder)
        const forearm = palm.clone().sub(elbow)
        const rear = Math.max(0, upper.angleTo(forward) * deg - 90)
        const depth = palm.clone().sub(shoulder).dot(forward)
        sample(side + 'UpperBack', rear)
        if (i) stat.leftWristFrontMm = Math.min(stat.leftWristFrontMm ?? Infinity, depth * 1000)
        else sample('rightWristBackMm', Math.max(0, -depth) * 1000)
        if (side === 'Left' && spear.hand < 0.001) {
          const length = spear.tip.distanceTo(spear.butt)
          const v = vec()
          const end = nodes.LeftHandMiddle3.getWorldPosition(vec())
          for (const [a, b] of [
            [shoulder, elbow],
            [elbow, palm],
            [palm, end],
          ]) {
            for (let j = 0; j <= 10; j++) {
              v.lerpVectors(a, b, j / 10).sub(spear.butt)
              v.addScaledVector(spear.axis, -Math.max(0, Math.min(length, v.dot(spear.axis))))
              const mm = v.length() * 1000
              if (mm < (stat.freeArmGapMm ?? Infinity)) {
                stat.freeArmGapMm = mm
                stat.closestFrame = f
              }
            }
          }
        }
        sample(side + 'Wrist', forearm.angleTo(middle.sub(palm)) * deg)
        sample('elbow', forearm.angleTo(upper) * deg)
        const { first, last, span } = plates[i]
        // The bind positions are in metres. The character's skinned
        // coordinates are in centimetres until its root scale is applied.
        const worldVertex = (j) => skin.getVertexPosition(j, vec()).applyMatrix4(skin.matrixWorld)
        const width = worldVertex(first).distanceTo(worldVertex(last))
        sample('guardErrorMm', 1000 * Math.abs(width - span))
        if ((i ? spear.hand : spear.hold) > 0.999) {
          const actual = gripAxis[i].clone().transformDirection(wrist.matrixWorld)
          sample('gripAngle', actual.angleTo(spear.axis) * deg)
          if (!i) {
            const socket = solo ? viewer.palm : qa.hero.twin.right.socket
            sample('rightMm', socket.getWorldPosition(vec()).distanceTo(spear.grip) * 1000)
          }
        }
        for (const joint of ['Arm', 'ForeArm', 'Hand']) {
          const n = nodes[side + joint]
          if (prev.has(n)) sample(joint + 'Step', n.quaternion.angleTo(prev.get(n)) * deg)
          prev.set(n, n.quaternion.clone())
        }
      }
    }
    if (solo) {
      for (const id of viewer.getMoves()) {
        viewer.selectMove(id)
        prev.clear()
        const last = spear.actions.clips[id][1]
        for (let k = 0; k <= 2 * last; k++) {
          viewer.seek(k / 120)
          step(id, k / 2)
        }
      }
    } else {
      const g = qa.g
      for (const [id, end] of Object.entries({ a: 19, b: 24, c: 35, q: 66, e: 86, f: 84, r: 318 })) {
        g.press(id)
        let budget = 1000
        while (g.action && (g.action.id !== id || g.action.t * 60 < end) && --budget) {
          qa.frame(1 / 120, false)
          step(g.action?.id || 'idle', (g.action?.t ?? 0) * 60)
        }
        if (!budget || !clips[id]) throw new Error('Combo stopped at ' + id)
      }
      if (g.total !== 23414) throw new Error('Missing combat contact')
    }
    return clips
  }
  await page.goto(pathToFileURL(file).href + '?qa')
  await page.waitForFunction(() => window.__SKY_VIEWER__?.skin)
  const solo = await page.evaluate(inspect, true)
  assert.equal(Object.keys(solo).length, 9)
  await page.goto('http://127.0.0.1:5297/?style=skymeasure&qa&noFX')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const links = await page.evaluate(inspect, false)
  assert.deepEqual(errors, [])
  const report = JSON.stringify(
    { hz: 120, solo, links },
    (_, v) => (typeof v === 'number' ? +v.toFixed(5) : v),
    2,
  )
  for (const [group, rows] of Object.entries({ solo, links })) {
    console.table(JSON.parse(report)[group])
    for (const [name, m] of Object.entries(rows)) {
      const check = (key, cap) => assert.ok(m[key] < cap, group + ' ' + name + ' ' + key + ' ' + m[key])
      check('RightWrist', 24.2)
      check('LeftWrist', 24.2)
      check('LeftUpperBack', 12)
      check('RightUpperBack', 31)
      assert.ok(m.leftWristFrontMm > 35, group + ' ' + name + ' left wrist crossed shoulder')
      assert.ok(m.freeArmGapMm > 63, group + ' ' + name + ' spear too close to arm at ' + m.closestFrame)
      check('rightWristBackMm', 105)
      check('elbow', 124)
      check('ArmStep', 18)
      check('ForeArmStep', 18)
      check('HandStep', 10)
      check('rightMm', 0.001)
      check('gripAngle', 14)
      check('guardErrorMm', 0.01)
    }
  }
  mkdirSync('work/record/skymeasure/arms', { recursive: true })
  writeFileSync('work/record/skymeasure/arms/check.json', report + '\n')
} finally {
  await browser.close()
}
