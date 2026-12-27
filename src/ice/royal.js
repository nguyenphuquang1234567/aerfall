import { mirrorblade } from './ballet'
import { wyrm } from './wyrm'
export function royalActs(ctx) {
  const dance = mirrorblade(ctx)
  const summon = wyrm(ctx)
  return (f, a, reduced, budget) => {
    const t = a?.t || 0
    dance(a, budget)
    summon(a, t, f, budget)
    if (!a?.ultimate || reduced) return
    for (const m of a.spots) {
      const age = t - m.time
      if (age < -0.096 || age > 0.62 || m.i < a.clearedBeats) continue
      const x = m.x - f.ox,
        z = m.z - f.oz
      ctx.pipe.focusImpact(x, 0.72, z, age, a.forces[m.i] * Math.exp(-6 * Math.max(0, age)), false)
      break
    }
  }
}
