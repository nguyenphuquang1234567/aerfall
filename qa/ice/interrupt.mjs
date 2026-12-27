// Reproduce an R cut into the first wall and back into the second warning.
import { create, out } from './setup.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { b, p, errors, capture } = await create()
try {
  await p.click('[data-weapon=nightbloom]')
  await p.evaluate(() => {
    const { g, frame, scene } = qa,
      f = g.field
    f.begin(g)
    f.move(g, 0, 0)
    g.x = 0
    g.z = 3
    f.resolve(g)
    f.conduct(g, 'calve')
    for (let j = 0; j < 86; j++) frame(1 / 60, false)
    frame(0)
    window.peaks = () => {
      let count = 0
      for (const group of [scene, qa.effects])
        group.traverse((o) => {
          if (o.name.startsWith('Polar night') && o.visible) count += o.count ?? 1
        })
      return count
    }
    window.initial = { cast: f.cast.t, count: peaks(), fired: f.cast.fired }
    g.press('r')
  })
  const result = await p.evaluate(() => {
    const { g, frame } = qa
    let peak = 0
    for (let i = 0; i < 95; i++) {
      frame(1 / 60, false)
      peak = Math.max(peak, window.peaks())
    }
    frame(0)
    return { initial: window.initial, peak, held: g.field.cast.t, action: g.action?.id }
  })
  await capture('counter-ult')
  assert.equal(result.action, 'r')
  assert.ok(result.initial.count > 0)
  assert.equal(result.peak, 0)
  assert.equal(result.initial.cast, result.held)
  result.returned = await p.evaluate(() => {
    const { g, frame } = qa
    for (let i = 0; i < 570 && g.action; i++) frame(1 / 60, false)
    for (let j = 0; j < 8; j++) frame(1 / 60, false)
    frame(0)
    const a = g.field.cast
    return {
      cast: a?.id,
      spent: a?.clearedBeats,
      fired: a?.fired,
      left: a ? a.beats[1] - a.t : 0,
      warned: qa.scene
        .getObjectByName('Mirror Sea')
        .children.some((o) => o.material?.uniforms?.bounds?.value?.filter((b) => b.z > 0).length === 2),
      peaks: peaks(),
    }
  })
  await capture('counter-return')
  console.log(result)
  assert.equal(result.returned.cast, 'calve')
  assert.equal(result.returned.spent, 1)
  assert.ok(result.returned.left > 0.55 && result.returned.peaks === 0 && result.returned.warned)
  assert.deepEqual(errors, [])
  writeFileSync(out + 'interrupt.json', JSON.stringify(result, null, 2))
} finally {
  await b.close()
}
