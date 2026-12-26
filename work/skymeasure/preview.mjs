// Blender preview on an empty training floor. Runtime re-evaluates the same
// route against the actual target distance, direction input and collisions.
import { beginSpear, moveSpear, spearMoves } from '../../src/skymeasure/moves.js'
const routes = {}
for (const [id, m] of Object.entries(spearMoves)) {
  const g = { x: 0, z: -4.2, yaw: 0, distance: 4.2, moves: spearMoves }
  const a = { dir: 0, from: 0, id }
  beginSpear(g, a)
  const steps = Math.round(60 * m.length)
  const track = (routes[id] = [])
  for (let f = 0; f <= steps; f++) {
    a.t = f / 60
    if (id === 'dash') {
      const u = Math.max(0, Math.min(1, (a.t - m.move[0]) / (m.move[1] - m.move[0])))
      g.z = -4.2 + m.move[2] * u * u * (3 - 2 * u)
    } else moveSpear(g, a)
    track.push([g.x, -(g.z + 4.2), g.yaw])
  }
}
console.log(JSON.stringify(routes))
