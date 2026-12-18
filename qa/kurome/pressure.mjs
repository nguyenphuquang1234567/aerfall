import { BossRift } from '../../src/rift/duel.js'
import { Clockrose } from '../../src/clockrose/garden.js'
import { Eaves } from '../../src/sayo/duel.js'
import { Folio } from '../../src/folio/duel.js'
import { Veil } from '../../src/veil/duel.js'
import { Kurome } from '../../src/kurome/duel.js'
import { kits } from '../../src/combat.js'
// Absolute time to loss under identical inputs, no manually scripted casts or HP.
for (const B of [BossRift, Clockrose, Eaves, Folio, Veil, Kurome]) {
  const results = []
  for (const action of ['rest', 'circle', 'dps']) {
    let avg = 0,
      wins = 0
    for (const kit of kits) {
      const g = new B(() => {}, kit),
        f = g.field
      f.enter(g)
      f.begin(g)
      for (let j = 0; j < 60 * 120 && f.state === 'duel'; j++) {
        if (action === 'dps' && !g.action) {
          const key = ['q', 'e', 'f', 'r', 'attack'].find(
            (k) => !g.cd[k] && (k !== 'r' || !f.cast?.ultimate),
          )
          g.press(key)
        }
        const ang = Math.atan2(g.x, g.z) + (g.distance > 6 ? 0.54 : 0)
        g.tick(1 / 60, action === 'circle' ? Math.cos(ang) : 0, action === 'circle' ? -Math.sin(ang) : 0)
      }
      avg += f.fightTime
      wins += f.state === 'won'
    }
    results.push(action + ' ' + (avg / kits.length).toFixed(1) + 's ' + wins + ' wins')
  }
  console.log(B.name, ...results)
}
