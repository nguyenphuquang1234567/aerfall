import { create } from './setup.mjs'
import assert from 'node:assert/strict'
const { p, b, errors } = await create()
try {
  await p.click('#enter-rift')
  await p.evaluate(() => {
    const { g, frame } = qa
    g.field.begin(g)
    for (let i = 0; i < 2600 && !g.field.result; i++) frame(1 / 30, false)
    for (let i = 0; i < 68; i++) frame(1 / 30, false)
    frame(0.01)
  })
  await p.waitForSelector('#retry:visible')
  assert.equal(await p.evaluate(() => qa.g.field.state), 'lost')
  await p.click('#retry')
  const stats = await p.evaluate(() => {
    const { g, frame, pipe, scene, sfx, input, state } = qa
    frame(0.023)
    const life = g.field.life
    g.field.conduct(g, 'palace')
    for (let i = 0; i < 1080 && g.field.cast.t < 15.12; i++) frame(1 / 60, false)
    const age = g.field.cast.t
    input.pause(true)
    frame(1 / 30)
    const pausedAge = g.field.cast.t
    input.pause(false)
    const muted = sfx.quiet
    state.reset()
    frame(0.025)
    const lit = []
    scene.traverse((x) => {
      if (x.isPointLight && x.intensity > 0) lit.push(x.name)
    })
    return { life, age, pausedAge, muted, after: sfx.quiet, story: !!sfx.story, lit, stats: pipe.stats }
  })
  console.log(stats)
  assert.equal(stats.life, 18640)
  assert.equal(stats.age, stats.pausedAge)
  assert.equal(stats.muted, true)
  assert.equal(stats.after, false)
  assert.equal(stats.story, false)
  assert.deepEqual(stats.lit, [])
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
