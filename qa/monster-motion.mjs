import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { stage, lineup } from './encounters.mjs'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const mobile = process.argv.includes('--touch'),
  dark = process.argv.includes('--no-bloom')
const dir = 'work/record/motion/' + (mobile ? 'touch/' : dark ? 'plain/' : '')
fs.mkdirSync(dir, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1400))
  })
  await page.goto('http://127.0.0.1:5177/?mode=expeditions')
  await page.waitForFunction(() => !!window.qa && !document.querySelector('#load'))
  await page.keyboard.press('m')
  await page.evaluate((disable) => {
    qa.freeze()
    qa.input.release()
    qa.pipe.bloom.value = disable ? 0 : 1
  }, dark)
  console.log('idle', await page.evaluate(() => qa.pipe.stats))
  const secondary = [
    ['briarhog', 1, 0, 107, 2.1, -62, [0.56, 0.83, 1.34]],
    ['puffcap', 1, 0, 107, 4.1, 48, [0.52, 1.16]],
    ['hydra', 1, -105, 13, 6.85, 28, [1.87, 3.77, 4.56]],
    ['warden', 1, -73, -90, 6.23, 40, [0.93, 1.22, 2.27]],
    ['tempest', 2, 48, -88, 10, 14, [1.19, 1.75, 2.65]],
  ]
  for (const row of [...lineup, ...secondary]) {
    const [type, n, , , , , times] = row
    await page.evaluate(stage, row)
    let frame = 0
    for (const [i, t] of times.entries()) {
      const info = await page.evaluate(
        (frames) => {
          for (let i = 0; i < frames; i++) qa.frame(1 / 60, false)
          qa.frame(0)
          const actor = qa.scene.getObjectByName('Wild.' + pert.type)
          let joints = 0,
            active = 0,
            invalid = [],
            fx = {}
          actor.traverse((o) => {
            if (o.isBone) {
              joints++
              active += Number(o.quaternion.w !== 1)
            }
            if (!o.matrixWorld.elements.every(Number.isFinite)) invalid.push(o.name)
          })
          qa.effects.traverseVisible((o) => {
            if (o.name.startsWith('WildFX.') && o.isInstancedMesh) {
              fx[o.name.slice(7)] = o.count
              if (!o.instanceMatrix.array.slice(0, o.count * 16).every(Number.isFinite))
                invalid.push(o.name)
            }
          })
          return { joints, active, invalid, fx, stats: qa.pipe.stats }
        },
        Math.round(t * 60) - frame,
      )
      frame = Math.round(t * 60)
      console.log(type, n, t, JSON.stringify(info))
      assert.ok(info.joints >= 7 && info.active >= 4)
      assert.deepEqual(info.invalid, [])
      assert.ok(info.stats.depth)
      assert.ok(info.stats.fx <= (mobile ? 20 : 45))
      const expected = {
        briarhog0: 'SHALE',
        iceclaw0: 'SURGE',
        puffcap2: 'PAPILLON',
        cinderfin0: 'SURGE',
        warden0: 'ARCH',
        hydra2: 'FANG',
        tempest0: 'ICE',
      }
      const layer = expected[type + n]
      if (layer && i === (type === 'hydra' ? 2 : 1)) assert.ok(info.fx[layer] > 0, layer)
      await page.screenshot({ path: dir + type + n + '-' + i + '.jpg', quality: 94 })
    }
  }
} finally {
  await browser.close()
  console.log({ errors })
  assert.equal(errors.length, 0)
}
