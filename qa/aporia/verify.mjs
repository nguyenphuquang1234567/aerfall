import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'

const base = process.env.BASE || 'http://127.0.0.1:5177/'
const dir = 'work/record/aporia/verify'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 500))
  })
  const load = async (mode) => {
    await page.goto(base + '?style=aporia&mode=' + mode)
    await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  }
  await load('training')
  const key = (k) => page.keyboard.press(k)
  await key('q')
  await page.waitForFunction(() => qa.g.action?.id === 'q' && qa.sfx.ctx.state === 'running')
  await key('p')
  const t = await page.evaluate(() => qa.g.action.t)
  await page.waitForTimeout(310)
  assert.equal(await page.evaluate(() => qa.g.action.t), t)
  await page.click('#reset')
  await page.waitForFunction(
    () => !qa.state.paused && !qa.g.action && document.querySelector('.alignment').hidden,
  )
  await key('m')
  assert(await page.evaluate(() => qa.sfx.muted))
  await key('m')
  assert(!(await page.evaluate(() => qa.sfx.muted)))
  await page.evaluate(() => qa.freeze())
  await page.keyboard.down('d')
  const step = await page.evaluate(() => {
    const x = qa.g.x
    for (let i = 0; i < 42; i++) qa.frame(1 / 60, false)
    return { dx: qa.g.x - x, visible: qa.hero.staff.root.visible }
  })
  assert(step.visible && Math.abs(step.dx) > 0.3)
  await page.keyboard.up('d')
  const report = await page.evaluate(() => {
    const { hero, frame, state, effects } = qa
    const { root, tip } = hero.staff
    const p = tip.clone(),
      q = tip.clone(),
      base = tip.clone()
    const out = { drift: 0, frames: 0, low: {}, leaks: [], vertices: {} }
    const folds = effects.getObjectByName('Aporia.Folds')
    const glass = effects.getObjectByName('Aporia.Hourglass')
    const geometry = folds.geometry
    for (const id of ['a', 'b', 'c', 'dash', 'q', 'e', 'f', 'r']) {
      state.reset()
      frame(0.016, false)
      qa.g.press(id)
      if (qa.g.action?.id !== id) throw Error('Cannot start ' + id)
      for (let i = 0; i < 440 && qa.g.action; i++) {
        frame(1 / 60, false)
        out.frames++
        if (folds.visible) {
          if (folds.geometry !== geometry) throw Error('Replaced Aporia geometry')
          const pos = geometry.attributes.position
          const n = pos.updateRanges[0].count
          if (!n || n % 9 || n > pos.array.length) throw Error(id + ' section count')
          if (!pos.array.subarray(0, n).every(Number.isFinite)) throw Error(id + ' vertex')
          out.vertices[id] = Math.max(out.vertices[id] || 0, n / 3)
        }
        if (!root.visible || hero.blade.sword.visible || !tip.toArray().every(Number.isFinite))
          throw Error(id + ' mesh')
        const d = hero.nodes.RightHand.getWorldPosition(p).distanceTo(root.getWorldPosition(q))
        out.drift = Math.max(out.drift, Math.abs(d - hero.blade.center.length()))
        base.set(0, -0.843, 0).applyMatrix4(root.matrixWorld)
        out.low[id] = Math.min(out.low[id] ?? Infinity, base.y, tip.y)
      }
      if (folds.visible || glass.visible) out.leaks.push(id)
    }
    // The fragmented shell outlives its brass frame but must yield to a dash.
    qa.sample('e', 1.96)
    if (!glass.visible || glass.material.uniforms.fracture.value <= 0) throw Error('Missing glass')
    qa.g.press('dash')
    frame(1 / 60, true)
    if (qa.g.action?.id !== 'dash' || glass.visible || folds.visible) throw Error('E cancel')
    // Re-enter the same instant after a different cast. Only the written
    // part of the shared buffer is meaningful, the rest is reused storage.
    qa.sample('r', 3.32)
    const pos = geometry.attributes.position
    const wings = pos.array.slice(0, geometry.index.array[geometry.drawRange.count - 1] * 3 + 3)
    qa.sample('f', 2.02)
    qa.sample('r', 3.32)
    if (!folds.visible || !wings.every((x, i) => x === pos.array[i])) throw Error('Unstable wings')
    out.framing = 0
    for (const distance of [2.2, 4.4, 6.7, 9, 10.9]) {
      state.reset()
      const g = qa.g
      g.x = 0
      g.z = distance
      frame(0, false)
      g.press('r')
      for (let i = 0; i < 215; i++) {
        frame(1 / 60, false)
        if (g.action.t < 1.13) continue
        hero.nodes.Hips.getWorldPosition(p).project(qa.camera)
        out.framing = Math.max(out.framing, Math.abs(p.x), Math.abs(p.y))
      }
    }
    qa.sample('r', 3.3)
    state.reset()
    frame(0.016, true)
    out.resetFx = qa.pipe.stats.fx
    qa.g.press('swap')
    frame(0.016, true)
    out.kit = qa.g.kit
    if (root.visible) out.leaks.push(root.name)
    effects.traverse((o) => {
      if (o.visible && o.name.startsWith('Aporia.')) out.leaks.push(o.name)
    })
    return out
  })
  console.log(report)
  assert(report.drift < 1e-4 && report.frames > 700)
  assert.deepEqual(Object.keys(report.vertices), ['a', 'b', 'c', 'q', 'e', 'f', 'r'])
  assert(Object.values(report.low).every((y) => y > 0))
  assert(report.framing < 0.86)
  assert.equal(report.resetFx, 1)
  assert.deepEqual(report.leaks, [])
  assert.equal(report.kit, 'cindermaw')
  await load('expeditions')
  await page.evaluate(() => {
    qa.freeze()
    const { g } = qa,
      f = g.field
    f.enemies = []
    const owner = f.spawn('hydra', f.x, f.z - 4.6)
    owner.stagger = 100
    f.locked = owner
    g.press('e')
    for (let i = 0; i < 42; i++) qa.frame(1 / 60, false)
    g.press('e')
    const life = f.life
    f.strike(g, { x: f.x, z: f.z, inner: 0, r: 4, owner, damage: 977 })
    if (g.action.captured !== 977 || f.life !== life) throw Error('Lost the ward')
    for (let i = 0; i < 18; i++) qa.frame(1 / 60, false)
    qa.frame(0, true)
  })
  await page.waitForSelector('.alignment.aligned:not([hidden])')
  await page.screenshot({ path: dir + '/caught.jpg', quality: 93 })
  const returned = await page.evaluate(() => {
    const { field: f } = qa.g
    for (let i = 0; i < 60; i++) qa.frame(1 / 60, false)
    return f.enemies[0].max - f.enemies[0].hp
  })
  console.log({ step, returned, errors })
  assert.equal(returned, Math.round(1380 * 0.72) + Math.round(1380 * 1.28 * 1.015) + 977)

  // Let the boss attack in real time, with no manual clock or injected damage.
  await load('rift')
  await page.click('#enter-rift')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.cast?.id === 'strings' && qa.g.field.cast.t >= 0.32, null, {
    timeout: 5500,
  })
  await key('e')
  await page.waitForFunction(() => !!document.querySelector('.alignment.ready'), null, { timeout: 2500 })
  await key('e')
  await page.waitForFunction(() => qa.g.action?.captured === 2180, null, { timeout: 2200 })
  await page.screenshot({ path: dir + '/ilyra.jpg', quality: 94 })
  await page.waitForFunction(() => qa.g.hits === 2, null, { timeout: 1700 })
  const ward = await page.evaluate(() => ({ hp: qa.g.field.life, damage: qa.g.total }))
  assert.deepEqual(ward, {
    hp: 18640,
    damage: Math.round(1380 * 0.72) + Math.round(1380 * 1.28 * 1.015) + 2180,
  })
  console.log('Crossed Strings', ward)
  assert.deepEqual(errors, [])
  fs.writeFileSync(
    dir + '/result.json',
    JSON.stringify({ report, step, returned, ward, errors }, null, 2),
  )
} finally {
  await browser.close()
}
