import { castLine, haul, tideKit, ease } from '../../src/undertow/moves.js'
import { cycleDistance } from '../../src/gait.js'
const routes = { run: Array.from({ length: 39 }, (_, i) => [0, 4.2 - cycleDistance * i / 38, 0]) }
for (const [id, move] of Object.entries(tideKit)) {
  const g = { distance: 4.2, x: 0, z: -4.2, yaw: 0 }
  const a = { dir: 0, from: 0, id }
  castLine(g, a)
  const frames = (routes[id] = [])
  for (let i = 0; i <= Math.round(60 * move.length); i++) {
    a.t = i / 60
    if (id === 'dash') g.z = -4.2 + move.move[2] * ease(move.move[0], move.move[1], a.t)
    else haul(g, a)
    frames.push([g.x, -g.z, g.yaw])
  }
}
console.log(JSON.stringify(routes))
