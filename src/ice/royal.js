import { cathedral } from './cathedral'
import { wyrm } from './wyrm'
export function royalActs(ctx, kit, spray) {
  const choir = cathedral(ctx, kit)
  const summon = wyrm(ctx, spray)
  return (f, a, reduced, budget) => {
    const t = a?.t || 0
    choir(a, f, budget)
    summon(a, t, f, budget)
    if (!(a?.ultimate || a?.hardOnly) || reduced) return
    for (const m of a.spots) {
      const age = t - m.time
      if (age < -0.096 || age > 0.62 || m.i < a.clearedBeats) continue
      let x = m.x - f.ox,
        z = m.z - f.oz
      if (m.launch !== undefined) {
        x += m.h * m.s
        z += m.h * m.c
      } else if (m.side) {
        // A wall spans the lake. Focus the nearest pane, never the middle
        // of a red half-plane on the opposite side of the arena.
        const across = f.x * m.c - f.z * m.s
        const side = across < m.center ? -1 : 1
        const delta = m.center + side * (m.half + 0.31) - across
        x = f.x - f.ox + delta * m.c
        z = f.z - f.oz - delta * m.s
      }
      ctx.pipe.focusImpact(x, 0.72, z, age, a.forces[m.i] * Math.exp(-6 * Math.max(0, age)), false)
      break
    }
  }
}
