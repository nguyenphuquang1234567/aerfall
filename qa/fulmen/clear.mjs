import assert from 'node:assert/strict'
import fs from 'node:fs'

// The only way this driver affects the fight is page.keyboard.press. Wait on
// the live movement and tell clocks so hitstop cannot advance the next input.
export function choose(g = qa.g) {
  const a = g.action,
    f = g.field,
    c = f.cast
  if (f.state !== 'duel') return 'finish'
  if (a?.id === 'r') return !a.caught && a.t > 2.04 && a.t < 2.42 && 'j'
  if (
    a?.id === 'e' &&
    a.vault &&
    g.loft >= 1.75 &&
    !a.stolen &&
    c?.beats.some((b) => b - c.t > 0 && b - c.t < 0.09)
  )
    return false
  if (
    c &&
    !g.cd.dash &&
    (c.id !== 'lastBow' || c.t < c.beats[1]) &&
    c.beats.some((b) => b - c.t > 0.046 && b - c.t < 0.161)
  )
    return (!a || a.t > 0.164) && 'Space'
  if (f.flightPlan || f.hpGate || f.cueing) return false
  if (a?.move?.window && !a.caught && a.t >= a.move.window + 0.052 && a.t < a.move.catch) return 'j'
  if (!g.canLink()) return false
  if (!g.cd.r && !c?.ultimate && g.hp - g.gateHP > 8400 && (g.chimes || f.open)) return 'r'
  if (a?.id === 'e' && a.t < 0.79) {
    if (!g.cd.f) return 'f'
    if (!g.cd.q) return 'q'
    return false
  }
  if (g.post && a?.id !== 'a' && a?.id !== 'b' && g.distance < 14.5) return 'j'
  if (!g.cd.q) return 'q'
  if (!g.cd.e) return 'e'
  if (!g.cd.f) return 'f'
  return 'j'
}
export async function clear(page, dir) {
  await page.keyboard.press('Tab')
  await page.evaluate(() => {
    const g = qa.g,
      emit = g.emit
    window.bellTrace = []
    g.emit = (ev, d) => {
      if (['hit', 'miss', 'broken', 'wound', 'start', 'finish'].includes(ev)) {
        const a = d?.a ?? d
        window.bellTrace.push([
          +g.time.toFixed(3),
          ev,
          a?.id,
          g.field.phase,
          g.field.life,
          g.total,
          a?.caught || false,
          a?.load || 0,
        ])
      }
      emit(ev, d)
    }
  })
  // Playwright serializes the predicate into the page once per wait.
  for (let i = 0; i < 285; i++) {
    const answer = await page.waitForFunction(choose, undefined, { timeout: 14000 })
    const key = await answer.jsonValue()
    await answer.dispose()
    if (key === 'finish') break
    await page.keyboard.press(key)
    await page.waitForTimeout(41)
  }
  await page.waitForSelector('#endscreen.result', { timeout: 9000 })
  await page.waitForTimeout(1100)
  const result = await page.evaluate(() => ({
    outcome: qa.g.field.state,
    life: qa.g.field.life,
    damage: qa.g.total,
    seconds: qa.g.field.fightTime,
    post: qa.g.post,
    chimes: qa.g.chimes,
    trace: window.bellTrace,
  }))
  fs.writeFileSync(dir + '/run.json', JSON.stringify(result, null, 2))
  const { trace, ...summary } = result
  console.log(
    summary,
    trace
      .filter((e) => e[1] === 'hit')
      .map((e) => e[2])
      .join(''),
  )
  assert.equal(result.outcome, 'won')
  assert.equal(result.damage, 110000)
  assert(!result.post && !result.chimes)
  assert.deepEqual([...new Set(trace.map((e) => e[3]))], [1, 2, 3])
}
