import { castLine, haul, tideKit, ease } from '../../src/undertow/moves.js'
import { sirenCant } from '../../src/undertow/rig.js'
import { corsairStride } from '../../src/gait.js'
import { sampleCycle } from './run.mjs'

const { frames, distance } = corsairStride
const routes = {
  sirenCant,
  run: Array.from({ length: frames + 1 }, (_, i) => [0, 4.2 - (distance * i) / frames, 0]),
  source: await sampleCycle(frames),
}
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
