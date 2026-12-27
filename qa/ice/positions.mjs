import { IceQueen } from '../../src/ice/duel.js'
import { evade } from './controller.js'
import assert from 'node:assert/strict'
for (const id of ['maw', 'bloom', 'ballet', 'wyrm', 'palace', 'solstice']) {
  let total = 0
  for (const z of [1.27, 4, 6, 9, 12, 13.49])
    for (let j = 0; j < 8; j++)
      for (const ox of [0, 1.79])
        for (const serial of [0, 1]) {
          const g = new IceQueen(() => {}, 'nightbloom'),
            f = g.field
          g.setHard(['palace', 'solstice'].includes(id))
          f.begin(g)
          f.move(g, ox, 0)
          f.serial = serial
          g.x = Math.sin(j) * z - ox
          g.z = Math.cos(j) * z
          f.resolve(g)
          f.conduct(g, id)
          const a = f.cast
          while (f.cast) {
            const { x, z: Z, stop } = evade(g),
              d = Math.hypot(x, Z)
            const life = f.life
            g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? Z / d : 0)
            assert.equal(f.life, life, JSON.stringify({ id, z, j, ox, serial, beat: a.fired }))
          }
          total++
        }
  console.log(id, total, 'positions cleared')
}
