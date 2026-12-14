import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { arrange } from './falls.mjs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 350))
  })
  await page.goto('http://127.0.0.1:5177/?mode=expeditions')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.evaluate(async () => {
    qa.freeze()
    qa.input.release()
    window.floorAt = (await import('/src/expedition/atlas.js')).height
    window.t0 = 0
  })
  const clips = {}
  for (const [move, hz] of [
    [-2, 60],
    [-1, 60],
    [0, 60],
    [1, 60],
    [2, 60],
    [0, 30],
    [0, 120],
  ]) {
    await page.evaluate(arrange, ['tempest', 48, -89, move === -2 ? 22 : 11, 36])
    const result = await page.evaluate(
      ([move, hz]) => {
        const { g } = qa,
          f = g.field,
          e = subject,
          obj = qa.scene.getObjectByName('Wild.tempest')
        const skin = obj.getObjectByProperty('isSkinnedMesh', true),
          bones = skin.skeleton.bones,
          tmp = skin.position.clone()
        const { skinIndex, position } = skin.geometry.attributes
        const columns = bones.map((o) =>
          /^Paw/.test(o.name)
            ? +o.name.slice(3)
            : /Wing|Elbow|Fan|Feather|Pinion/.test(o.name)
              ? 4
              : /Tail|Curl|Plume/.test(o.name)
                ? 5
                : 6,
        )
        const vertices = Array.from({ length: position.count }, (_, i) => columns[skinIndex.getX(i)])
        const prev = bones.map((b) => b.quaternion.clone()),
          lo = Array(7).fill(100),
          hi = Array(7).fill(-100),
          slip = [0, 0, 0, 0],
          start = []
        const trace = [],
          plant = [],
          initial = f.clock
        let peak = 0,
          when,
          which,
          travel = 0
        // Match the idle breathing phase for rate comparisons even across actor instances.
        e.id = (t0 - initial) / 0.87
        e.phase = 3
        e.attack = move
        if (move >= 0) f.attack(e)
        e.ready = Infinity
        for (let j = 0; j <= hz * (move === 1 ? 5 : 4); j++) {
          qa.frame(j ? 1 / hz : 0, false)
          obj.parent.updateWorldMatrix(true, false)
          obj.updateMatrixWorld(true)
          const t = j / hz
          for (let i = 0; i < bones.length; i++) {
            const b = bones[i],
              delta = b.quaternion.angleTo(prev[i])
            if (!Number.isFinite(delta)) throw Error('Invalid pose ' + b.name)
            if (j && delta > peak) {
              peak = delta
              which = b.name
              when = t
            }
            prev[i].copy(b.quaternion)
            if (!(j % (hz / 10))) trace.push(...b.quaternion.toArray())
            if (/^Paw/.test(b.name)) {
              const index = +b.name.slice(3)
              tmp.setFromMatrixPosition(b.matrixWorld)
              const x = tmp.x + f.ox,
                z = tmp.z + f.oz
              const [x0, z0] = (start[index] ??= [x, z])
              slip[index] = Math.max(slip[index], Math.hypot(x - x0, z - z0))
            }
          }
          if (j % (hz / 10) || hz !== 60) continue
          const contact = Array(7).fill(100)
          for (let k = 0; k < vertices.length; k++) {
            skin.getVertexPosition(k, tmp).applyMatrix4(skin.matrixWorld)
            const c = vertices[k]
            contact[c] = Math.min(contact[c], tmp.y + f.oy - floorAt(tmp.x + f.ox, tmp.z + f.oz))
          }
          for (let k = 0; k < 7; k++) {
            lo[k] = Math.min(lo[k], contact[k])
            hi[k] = Math.max(hi[k], contact[k])
          }
          if (j % 30 === 0) plant.push(contact.slice(0, 4).map((c) => Math.round(c * 100)))
        }
        return { peak, which, when, lo, hi, slip, trace, plant, travel: e.stride }
      },
      [move, hz],
    )
    const { trace, plant, ...m } = result
    if (move === 0) clips[hz] = trace
    assert.ok(m.peak * hz < (move === -2 ? 17 : 9), 'bone step ' + m.which)
    if (hz === 60) {
      assert.ok(Math.min(...m.lo) > -0.04, 'skin below court ' + move + JSON.stringify(m.lo))
      if (move !== -2) assert.ok(Math.max(...m.slip.slice(2)) < 0.001, 'hind paws sliding')
      else assert.ok(m.travel > 7 && m.hi.slice(0, 4).every((c) => c > 0.12), 'walking clearance')
      if (move === 0) assert.ok(m.hi[0] > 0.62 && m.hi[1] > 0.43, 'missing windup')
    } else {
      delete m.lo
      delete m.hi
    }
    console.log(
      move,
      hz,
      JSON.stringify(m, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v)),
    )
    if (move === -2 || (move === 0 && hz === 60)) console.log('contact cm', JSON.stringify(plant))
  }
  for (const rate of [30, 120]) {
    const diffs = clips[60].map((q, i) => Math.abs(clips[rate][i] - q))
    assert.ok(Math.max(...diffs) < 0.0001)
    console.log('max quaternion component difference', rate, Math.max(...diffs))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
