import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1060, height: 574 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message.slice(-200))
})
try {
  await page.goto(process.env.PORTURL || 'http://127.0.0.1:5189/?mode=sandbox&qa')
  await page.waitForFunction(() => window.port?.city.time > 0.3, null, { timeout: 12000 })
  await page.mouse.click(12, 12, { button: 'right' })
  await page.waitForFunction(() => port.audio.ctx.state === 'running')
  // Pose three residents on the same street and use the in-game camera.
  await page.evaluate(() => {
    port.freeze(true)
    document.querySelector('.port').style.display = 'none'
    const c = port.city
    c.warp(c.feet.clone().set(0, 0, 23))
    window.castMembers = ['nana', 'atsushi', 'fuuka'].map((key, i) => {
      const p = c.locals.filter((p) => p.actor === key)[i]
      p.pos.set((i - 1) * 0.9, 0, 18)
      p.yaw = 0.23 * (1 - i)
      p.floorY = 0.11
      p.threat.set(0, 1, 20)
      p.panicMode = ['shield', 'freeze', 'flee'][i]
      p.pause = 0
      p.phase = 0
      p.speed = 0
      return p
    })
    window.closeup = () => {
      port.draw(0)
      port.camera.position.set(0, 2.14, 19.86)
      port.camera.lookAt(0, 2.05, 18)
      port.camera.updateMatrixWorld()
      port.pipe.draw(c, port.magic, false)
    }
    closeup()
  })
  if (process.argv.includes('--reel')) {
    const { reel } = await import('./voice-reel.mjs')
    await reel(page)
  } else {
    const snap = async (name) =>
      page.screenshot({ path: 'work/record/port/' + name + '.jpg', quality: 94 })
    await snap('portraits')
    for (let i = 0; i < 3; i++) {
      const level = await page.evaluate(async (i) => {
        const p = castMembers[i],
          c = port.city
        c.time += 2.1
        p.fear = 5
        c.residents.voice(p, ['run', 'wall', 'loss'][i])
        const line = p.speech
        if (!line) throw Error('voice was not triggered')
        const t = performance.now()
        while (performance.now() - t < 2400) {
          await new Promise(requestAnimationFrame)
          const pos = Math.floor((port.audio.ctx.currentTime - line.start) * line.rate * 60)
          if (line.levels[pos] > 0.55) {
            closeup()
            const rig = port.people.rigs[p.id]
            const [weights, index] = rig.channels.get('Fcl_MTH_A')[0]
            if (weights[index] < 0.3) throw Error('Audio active without a matching mouth movement')
            return line.levels[pos]
          }
        }
        return 0
      }, i)
      console.log('envelope', i, level)
      assert.ok(level > 0.55)
      await snap('cry' + i)
      await page.waitForFunction((i) => !castMembers[i].speech, i, { timeout: 4000 })
      await page.waitForTimeout(490)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
