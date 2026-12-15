import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { hardMoves } from '../../src/rift/hard/score.js'
const mobile = process.argv.includes('--mobile'),
  dir = 'work/record/hard/' + (mobile ? 'small' : 'wide')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const failures = []
try {
  for (const [k, mode] of ['rift', 'clockrose', 'sayo', 'nemi'].entries()) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    p.on('pageerror', (e) => {
      if (!failures.length) console.error(e.stack)
      failures.push(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        if (!failures.length) console.error(m.text().slice(-1500))
        failures.push(m.text())
      }
    })
    await p.goto('http://127.0.0.1:5177/?mode=' + mode)
    await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await p.evaluate(() => qa.freeze())
    if (!k && !mobile) {
      const comparisons = await p.evaluate(async () => (await import('/qa/hard/marks.mjs')).probe())
      console.log('Floor vs damage samples', comparisons)
      assert.ok(comparisons > 100000)
    }
    for (const id of ['hard', 'normal', 'hard']) {
      await p.click('#' + id)
      assert.equal(await p.evaluate(() => qa.g.hp), id === 'hard' ? 165000 : 110000)
    }
    await p.screenshot({ path: dir + '/' + mode + '.png' })
    await p.click('#enter-rift')
    await p.evaluate(() => qa.frame(0.02))
    await p.click('#skip-rift')
    for (const id of Object.keys(hardMoves).slice(k * 2, k * 2 + 2)) {
      const spec = hardMoves[id]
      const stats = await p.evaluate((id) => {
        qa.state.reset()
        const { g, frame } = qa,
          f = g.field
        f.begin(g)
        if (!g.hard || !qa.sfx.buffers['h_' + id + '_hit'] || !qa.sfx.buffers['h_' + id + '_rise'])
          throw Error('missing hard cues')
        f.oz = 0
        g.z = 6.5
        f.resolve(g)
        f.idle = 99
        frame(0.03)
        f.conduct(g, id)
        return { ...qa.pipe.stats }
      }, id)
      const shots = spec.ultimate
        ? [
            0.94,
            spec.beats[0] - 0.2,
            spec.beats[0] + 0.08,
            spec.beats[1] - 0.16,
            spec.beats.at(-1) - 0.37,
            spec.beats.at(-1) + 0.09,
            spec.length - 0.15,
          ]
        : [
            0.75,
            1.17,
            spec.beats[0] + 0.04,
            spec.beats[1] - 0.19,
            spec.beats[1] + 0.11,
            spec.length - 0.08,
          ]
      let j = 0,
        peak = 0,
        draws = 0
      for (const t of shots) {
        const row = await p.evaluate(
          ({ t, mobile }) => {
            const { frame, pipe, g } = qa
            pipe.bloom.value = mobile ? 0 : 1
            qa.cam.reduce(mobile)
            if (qa.cam.reduced !== mobile) throw Error('Camera preference lost')
            for (let n = 0; n < 650 && g.field.cast && g.field.cast.t < t; n++) frame(1 / 60, false)
            frame(0)
            const { cast } = g.field
            if (!cast || !Number.isFinite(qa.camera.position.x)) throw Error('invalid frame ' + t)
            let active = 0
            qa.effects.traverse((o) => {
              if (
                o.visible &&
                (o.name.startsWith('RiftFX.Hard.') ||
                  (cast.id === 'knot' && o.name.startsWith('RiftFX.Sayo.')))
              ) {
                active++
                if (!o.instanceMatrix.array.every(Number.isFinite)) throw Error('bad transform ' + o.name)
              }
            })
            return { ...pipe.stats, active }
          },
          { t, mobile },
        )
        peak = Math.max(row.fx, peak)
        draws = Math.max(draws, row.active)
        await p.screenshot({ path: dir + '/' + id + j++ + '.jpg', quality: 90 })
      }
      console.log(mode, id, { idle: stats.fx, peak, draws })
      assert.ok(draws > 0 && draws <= 20)
      assert.equal(failures.length, 0)
    }
    await p.close()
  }
} finally {
  await browser.close()
}
