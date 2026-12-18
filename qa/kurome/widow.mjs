import assert from 'node:assert/strict'
import { chromium } from 'playwright'

// A stationary player collapses the triangle to a single point. Recast
// after recovery, then interrupt the second pounce to catch ghost meshes.
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await page.keyboard.press('Enter')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  const summary = await page.evaluate(async () => {
    qa.freeze()
    const { g, scene, effects, sfx, frame } = qa
    const f = g.field
    await sfx.ready
    for (const name of ['scuttle', 'silkcast', 'fang', 'bite', 'windweb', 'drawtight'])
      if (!sfx.buffers['kn_' + name]?.duration) throw Error('Missing ' + name)
    f.conduct(g, 'widow')
    frame(0)
    const rig = scene.getObjectByName('Widow’s Stitch')
    const silk = effects.getObjectByName('Widow • silk')
    const shell = rig.getObjectByName('Widow • hourglass')
    const boots = rig.getObjectByName('Widow • boots')
    const pins = rig.getObjectByName('Widow • knots')
    const binding = silk.getObjectByName('Widow • binding')
    const u = silk.getObjectByName('Widow • footprint').material.uniforms
    const health = f.life
    function seek(t) {
      for (let j = 0; j < 400 && f.cast && f.cast.t < t; j++) frame(1 / 60, false)
      frame(0)
      if (!qa.camera.matrixWorld.elements.every(Number.isFinite)) throw Error('Lost camera')
      rig.traverseVisible((obj) => {
        if (!obj.matrixWorld.elements.every(Number.isFinite)) throw Error('Lost ' + obj.name)
        if (
          obj.isInstancedMesh &&
          (obj.count > obj.instanceMatrix.count ||
            !obj.instanceMatrix.array.subarray(0, 16 * obj.count).every(Number.isFinite))
        )
          throw Error('Invalid ' + obj.name)
      })
    }
    seek(0.76)
    if (!rig.visible || !silk.visible || boots.count !== 8 || !u.depthMap.value)
      throw Error('Missing puppet or depth')
    const a = f.cast
    for (const [i, t] of [1.62, 2.96, 4.56].entries()) {
      seek(t - 0.045)
      if (a.fired !== i || binding.visible) throw Error('Premature hit or knot')
      const p = a.marks[i]
      if (u.radius.value !== p.r) throw Error('Visual width is off')
      const nodes = p.kind === 'shroud' ? p.nodes : [p, p, p]
      for (const [j, v] of [u.A.value, u.B.value, u.C.value].entries())
        if (v.x !== nodes[j].x || v.y !== nodes[j].z) throw Error('Misplaced web')
      seek(t + 0.025)
      if (a.fired !== i + 1 || pins.count !== i + 1) throw Error('Pin timing')
      if (i < 2 && Math.hypot(shell.position.x - p.x, shell.position.z - p.z) > 0.001)
        throw Error('Pounce drift')
    }
    if (!binding.visible || !a.caught || a.tangled) throw Error('Missing player binding')
    const lost = health - f.life
    seek(5.54)
    if (f.cast || rig.visible || silk.visible) throw Error('Debris after recovery')
    f.conduct(g, 'widow')
    seek(2.17)
    if (!rig.visible || !silk.visible || pins.count !== 1 || binding.visible) throw Error('Recast leak')
    f.poise = 0
    frame(1 / 60)
    if (f.cast || !f.open || rig.visible || silk.visible) throw Error('Debris on break')
    return { lost, legs: boots.count, impacts: a.fired }
  })
  assert.deepEqual(summary, { lost: 10816, legs: 8, impacts: 3 })
  assert.deepEqual(errors, [])
  console.log(summary)
} finally {
  await browser.close()
}
