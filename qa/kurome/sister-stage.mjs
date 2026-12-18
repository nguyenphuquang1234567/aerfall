import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
const bound = !!process.env.BOUND
const dir = 'work/record/kurome/' + (bound ? 'sis-bound' : 'sis')
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 450))
  })
  await page.goto('http://127.0.0.1:5177/?mode=kurome&difficulty=hard')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 8000 })
  await page.keyboard.press('Enter')
  await page.click('#skip-rift')
  await page.waitForFunction(() => qa.g.field.state === 'duel')
  await page.evaluate(async (bound) => {
    qa.freeze()
    const { pilot } = await import('/qa/kurome/pilot.mjs')
    const { g } = qa,
      f = g.field
    f.phase = 2
    f.encore = true
    f.move(g, 4, -5)
    f.flightPlan = { id: 'sisters', x: 4, z: -5, start: f.yaw, t: 0 }
    for (let i = 0; i < 60 && !f.cast; i++) qa.frame(1 / 60, false)
    if (f.cast?.t !== 0) throw Error('Missing first landing frame')
    if (bound) {
      qa.cam.orbit(-625, 0)
      qa.cam.reduce(true)
      qa.pipe.reduce(true)
      qa.pipe.bloom.value = 0
    }
    const play = g.tick.bind(g)
    g.tick = (dt) => play(dt, ...(bound && f.current?.index === 5 ? [0, 0] : pilot(g, false)))
  }, bound)
  for (const time of [
    0.54, 1.05, 1.47, 2.26, 4.6, 5.69, 5.8, 6.11, 7.34, 7.49, 8.9, 9.56, 11.7, 13.67, 13.83, 15.24, 15.56,
    19.31, 20.93, 21.29, 24.38, 25.14, 26.74, 27.97, 28.41, 28.6, 28.66, 28.78, 29.24, 30.45, 31.91,
    32.12, 32.25, 32.48, 32.78, 33.05, 33.31, 33.83, 34.76, 35.15, 35.41, 35.56, 35.89, 36.32,
  ]) {
    const out = await page.evaluate(async (t) => {
      const f = qa.g.field
      for (let i = 0; i < 1200 && f.cast.t < t; i++) qa.frame(1 / 60, false)
      qa.frame(0)
      if (!qa.camera.matrixWorld.elements.every(Number.isFinite)) throw Error('Non-finite camera')
      qa.scene.traverseVisible((o) => {
        if (
          o.isSkinnedMesh &&
          o.skeleton.bones.some((b) => !b.matrixWorld.elements.every(Number.isFinite))
        )
          throw Error('Lost rig ' + o.name)
      })
      const fx = qa.effects.getObjectByName('Sisters • corvids')
      const get = (name) => qa.effects.getObjectByName(name)
      const count = (name) => get(name)?.count || 0
      const pair = get('Sister roses'),
        carpet = get('Velvet garden')
      const vault = get('The vaulted floor'),
        apse = get('The choir window'),
        scatter = get('Scattered petals')
      const props = [carpet, pair, scatter, apse, vault]
      if (props.some((o) => !o)) throw Error('Missing scene geometry')
      for (const o of [apse, vault]) {
        if (o.visible && !o.material.uniforms.basis.value.toArray().every(Number.isFinite))
          throw Error('Invalid glass basis')
      }
      for (const m of [...fx.children, carpet, pair, scatter]) {
        if (!m.visible) continue
        if (
          m.count > m.instanceMatrix.count ||
          !m.instanceMatrix.array.subarray(0, 16 * m.count).every(Number.isFinite) ||
          !m.instanceColor.array.subarray(0, 3 * m.count).every(Number.isFinite)
        )
          throw Error('Invalid flight at ' + t)
      }
      if (t === 33.31 || t === 33.83) {
        const model = qa.scene.getObjectByName('The elder sister')
        let bottom = Infinity
        const v = model.position.clone()
        model.traverse((o) => {
          if (!o.isSkinnedMesh) return
          for (let i = 0; i < o.geometry.attributes.position.count; i++) {
            o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)
            bottom = Math.min(bottom, v.y)
          }
        })
        if (!(bottom >= -0.004 && bottom < 0.012)) throw Error('Lost the ground on landing: ' + bottom)
      }
      if (t === 5.8 || t === 7.49 || t === 9.56) {
        const raven = fx.getObjectByName('raven')
        if (count('raven') !== (t === 9.56 ? 2 : 1) || raven.instanceColor.getX(0) !== +(t === 7.49))
          throw Error('Raven missing or assigned to wrong sister')
      }
      if (t === 15.56 || t === 21.29) {
        const mark = f.cast.marks[t === 15.56 ? 4 : 6]
        if (!carpet.visible || carpet.count < 10 || !mark.rim) throw Error('Missing rose bank')
        for (let i = 0; i < carpet.count; i++) {
          const a = carpet.instanceMatrix.array,
            j = 16 * i
          if (Math.hypot(a[j + 12], a[j + 14]) < mark.rim) throw Error('Rose centre inside safe rim')
        }
      }
      if (t === 27.97 || t === 28.66) {
        if (pair.count !== 2 || count('mantle') !== 1 || !apse.visible)
          throw Error('Missing suspended roses')
        const { bound } = await import('/src/kurome/bond.js')
        const { roseSeat } = await import('/src/kurome/briar.js')
        const mark = f.cast.marks[8]
        for (let i = 0; i < 2; i++) {
          const [x, y, z] = pair.instanceMatrix.array.subarray(16 * i + 12, 16 * i + 15)
          const root = roseSeat(mark, i, {}, f.cast.choice)
          if (!bound(mark, x, z) || Math.hypot(x - root.x, z - root.z) > 0.001)
            throw Error('Misplaced rose')
          if (t === 28.66 ? y > 0.08 : y < 1) throw Error('Rose missed its cue')
        }
      }
      if (t === 28.78 && !scatter.visible) throw Error('Missing windblown petals')
      if (
        (t === 31.91 || t === 32.25 || t === 32.48) &&
        (!vault.visible || !apse.visible || pair.visible)
      )
        throw Error('Wrong window or floor cue')
      if (t === 32.48 && (count('mantle') !== 2 || count('raven') !== 2 || !count('flock')))
        throw Error('Missing paired wings or familiars')
      if (t >= 33.83 && props.some((o) => o.visible)) throw Error('Stage not cleared for the reunion')
      if (
        t === 35.41 &&
        (count('raven') !== 1 ||
          fx.getObjectByName('raven').instanceColor.getX(0) !== +(f.cast.freed === 3))
      )
        throw Error('Wrong parting')
      if (t >= 36.32 && fx.children.some((m) => m.visible)) throw Error('Lingering flight')
      if (t >= 33.83 && t < 36 && !qa.scene.getObjectByName('The unspoken vow')?.visible)
        throw Error('Missing reunion')
      if (t > 36.25 && qa.scene.getObjectByName('The unspoken vow')?.visible)
        throw Error('Chapel left on stage')
      return [f.cast.t, qa.pipe.stats.tris]
    }, time)
    console.log(time, out)
    await page.screenshot({ path: dir + '/t' + time + '.png' })
  }
  const result = await page.evaluate(() => {
    const f = qa.g.field,
      freed = f.cast.freed
    for (let i = 0; i < 60 && f.cast; i++) qa.frame(1 / 60, false)
    qa.frame(0)
    if (
      f.cast ||
      document.querySelector('.ferry.reunion') ||
      qa.effects.getObjectByName('Sisters • corvids')?.visible
    )
      throw Error('Failed to return control')
    return { freed, open: f.open }
  })
  if (result.freed !== (bound ? 2 : 3) || result.open > 0 === bound) throw Error(JSON.stringify(result))
  console.log(result)
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await b.close()
}
