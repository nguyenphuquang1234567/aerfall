import { threat } from '../../src/rift/hard/score.js'
const targets = new WeakMap()
// Find a nearby safe point with room for braking. For the last organ chord
// a player who missed both notes must dash instead.
export function steer(g) {
  const f = g.field,
    a = f.cast
  if (!a?.extra || a.fired >= a.beats.length) return false
  if (a.id === 'requiem' && a.fired === 2) {
    const dt = a.beats[2] - a.t
    if (!a.chord && !g.cd.dash && dt > 0 && dt < 0.14) g.press('dash')
    return [0, 0]
  }
  let goal = targets.get(a)
  if (goal?.beat !== a.fired) {
    let best = Infinity
    for (let x = -13; x <= 13; x += 0.5)
      for (let z = -13; z <= 13; z += 0.5) {
        if (Math.hypot(x, z) > 13 || Math.hypot(x - f.ox, z - f.oz) < 1.94) continue
        if (threat(a, a.fired, x, z) < 0.56) continue
        const r = Math.hypot(x - f.x, z - f.z)
        if (r < best) {
          best = r
          goal = { x, z, beat: a.fired }
        }
      }
    if (goal?.beat !== a.fired) throw Error(a.id + ' no refuge on beat ' + a.fired)
    targets.set(a, goal)
  }
  const dx = goal.x - f.x,
    dz = goal.z - f.z,
    d = Math.hypot(dx, dz)
  return [d > 0.17 ? dx / d : 0, d > 0.17 ? dz / d : 0]
}
export function evade(g) {
  const input = steer(g)
  if (!input) return false
  g.tick(1 / 60, ...input)
  return true
}
