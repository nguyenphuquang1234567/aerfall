// Exercise real UI events and inspect Web Audio at the output of the game.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto('http://127.0.0.1:5196/?mode=veyra&opening=tempest')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const buffer = await p.evaluate(async () => {
    const s = qa.sfx
    await s.ready
    window.themes = () => Array.from(s.active).filter((x) => x.buffer === s.buffers.v_vt_music)
    const theme = s.buffers.v_vt_music
    return [theme.duration, theme.numberOfChannels, themes().length]
  })
  assert.ok(Math.abs(buffer[0] - 17.4) < 0.001)
  assert.deepEqual(buffer.slice(1), [2, 0])
  for (let attempt = 0; attempt < 2; attempt++) {
    await p.click('#enter-rift')
    await p.waitForFunction(() => qa.g.field.cast?.t > 0.55)
    assert.equal(await p.evaluate(() => themes().length), 1)
    await p.keyboard.press('m')
    await p.waitForFunction(() => qa.sfx.muted && qa.sfx.mix.gain.value < 0.003)
    await p.keyboard.press('m')
    await p.waitForFunction(() => !qa.sfx.muted && qa.sfx.mix.gain.value > 0.71)
    await p.keyboard.press('p')
    await p.waitForFunction(() => qa.sfx.ctx.state === 'suspended')
    const clocks = () => p.evaluate(() => [qa.sfx.ctx.currentTime, qa.g.field.cast.t])
    const frozen = await clocks()
    await p.waitForTimeout(230)
    assert.deepEqual(await clocks(), frozen)
    await p.click('#resume')
    await p.waitForFunction((t) => qa.g.field.cast.t > t + 0.23, frozen[1])
    const [voices, drift] = await p.evaluate(() => [
      themes().length,
      qa.sfx.ctx.currentTime - qa.sfx.story.started - qa.g.field.cast.t,
    ])
    assert.equal(voices, 1)
    assert.ok(Math.abs(drift) < 0.115)
    await p.click('#pause')
    await p.click('#reset')
    await p.waitForFunction(() => !qa.sfx.story && !themes().length)
    console.log({ attempt, buffer, voices, drift, afterReset: await p.evaluate(() => themes().length) })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
