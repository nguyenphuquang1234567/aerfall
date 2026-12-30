// Used by the cross-weapon encounter suites. A solitary R has no damage
// marker. Connect a cut, then check the actual recast against that enemy.
import assert from 'node:assert/strict'

export function castInEncounter(g, key, run, extra) {
  g.press(key)
  if (!g.lunar || key !== 'r') {
    run(g, g.moves[key].length + extra)
    return
  }
  assert.equal(g.action.id, 'wake')
  run(g, 0.25)
  g.press('attack')
  run(g, 0.32)
  assert.equal(g.moon.rush.cuts, 1)
  g.press('r')
  const second = g.action
  assert.equal(second.id, 'moonfall')
  run(g, g.moves.moonfall.length + extra)
  assert.equal(second.confirmed, 1)
}
