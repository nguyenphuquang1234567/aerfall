import { orchard } from './orchard'
import { wyrm } from './wyrm'
export function royalActs(ctx) {
  const summon = wyrm(ctx)
  const blossom = orchard(ctx)
  return (f, a, reduced, budget) => {
    const t = a?.t || 0
    summon(a, t, f, budget)
    blossom(a, t, f, budget)
    if (!a?.ultimate || reduced) return
    for (const m of a.spots) {
      const age = t - m.time
      if (age < -0.096 || age > 0.62 || m.i < a.clearedBeats) continue
      const theta = m.yaw + (m.twist || 0) * (m.radius || 0)
      const x = m.x - f.ox + (m.radius || 0) * Math.sin(theta),
        z = m.z - f.oz + (m.radius || 0) * Math.cos(theta)
      ctx.pipe.focusImpact(x, 0.72, z, age, a.forces[m.i] * Math.exp(-6 * Math.max(0, age)), false)
      break
    }
  }
}
