import { castLine, haul, tideKit, ease } from '../../src/undertow/moves.js'
const routes = {}
for (const [id, move] of Object.entries(tideKit)) {
  const g = { distance: 4.2, x: 0, z: -4.2, yaw: 0 }
  const a = { dir: 0, from: 0, id }
  castLine(g, a)
  const frames = (routes[id] = [])
  for (let i = 0; i <= Math.round(60 * move.length); i++) {
    a.t = i / 60
    if (id === 'dash') g.z = -4.2 + 3.48 * ease(0.025, 0.35, a.t)
    else haul(g, a)
    frames.push([g.x, -g.z, g.yaw])
  }
}
console.log(JSON.stringify(routes))
