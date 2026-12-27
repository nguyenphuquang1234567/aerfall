import { hardIce } from '../../src/ice/polar.js'
import { IceQueen, iceMoves } from '../../src/ice/duel.js'
import { evade } from './controller.js'
const run = (id, tactic, lag = 0, initial = 9) => {
  const g = new IceQueen(() => {}, 'skyweaver'),
    f = g.field
  g.setHard(!!hardIce[id])
  f.begin(g)
  g.z = initial
  f.resolve(g)
  f.conduct(g, id)
  let steer = { x: 0, z: 0, stop: 0 },
    last = 0,
    hits = 0
  for (let i = 0; i < Math.ceil((iceMoves[id] || hardIce[id]).length * 60) + 4 && f.cast; i++) {
    const a = f.cast,
      p = a.spots.at(-1)
    if (p !== last) {
      last = p
      if (process.env.TRACE === id && tactic === 'read' && !lag)
        console.log(
          'tell',
          a.t.toFixed(2),
          f.x.toFixed(2),
          f.z.toFixed(2),
          a.spots
            .filter((m) => m.i === a.fired)
            .map((m) => [m.x, m.z, m.w, m.h, m.yaw].map((v) => v.toFixed(1))),
        )
    }
    if (tactic === 'read' && p && a.t - p.start >= lag) steer = evade(g)
    const d = Math.hypot(steer.x, steer.z)
    let x = d > steer.stop ? steer.x / d : 0,
      z = d > steer.stop ? steer.z / d : 0
    if (tactic === 'strafe') {
      x = 1
      z = 0
    }
    if (tactic === 'circle') {
      x = g.z / g.distance
      z = -g.x / g.distance
    }
    if (tactic === 'dash') g.press('dash')
    const hp = f.life
    g.tick(1 / 60, x, z)
    if (hp > f.life) {
      hits++
      if (process.env.TRACE === id && tactic === 'read' && !lag) console.log('HIT', a.t, f.x, f.z)
    }
  }
  return hits
}
for (const id in { ...iceMoves, ...hardIce }) {
  console.log(
    id,
    ...['still', 'dash', 'strafe', 'circle', 'read'].map((k) => k + '=' + run(id, k)),
    ...[0.15, 0.25, 0.35].map((lag) => lag + 's=' + run(id, 'read', lag)),
  )
}
