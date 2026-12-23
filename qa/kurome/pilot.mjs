import { danger } from '../../src/kurome/duel.js'
// Read the revealed mark only. No input may depend on a future target.
export function pilot(g, strike = true) {
  const f = g.field,
    a = f.cast,
    p = f.current,
    d = p ? p.time - a.t : 100
  const { hypot, cos, sin } = Math
  function go(x, z) {
    const dx = x - f.x,
      dz = z - f.z,
      h = hypot(dx, dz)
    return h > 0.29 ? [dx / h, dz / h] : [0, 0]
  }
  if (a?.id === 'retainers' && !p && a.fired < 4) return [0, 0]
  if (p && !p.canceled) {
    if (p.kingdom) {
      // Walk to the nearest clear position, with a margin for braking.
      let best = Infinity,
        X = f.x,
        Z = f.z
      const inside = (x, z) =>
        danger(p, x, z) ||
        danger(p, x + 0.47, z) ||
        danger(p, x - 0.47, z) ||
        danger(p, x, z - 0.47) ||
        danger(p, x, z + 0.47)
      if (!inside(X, Z)) return [0, 0]
      for (let i = 0; i < 32; i++) {
        const angle = (i * Math.PI) / 16
        for (let l = 0.55; l < 8; l += 0.25) {
          const x = f.x + sin(angle) * l,
            z = f.z + cos(angle) * l,
            r = hypot(x, z)
          if (r > 13.35 || inside(x, z)) continue
          const cost = l + 0.13 * r
          if (cost < best) {
            best = cost
            X = x
            Z = z
          }
          break
        }
      }
      return go(X, Z)
    }
    if (p.funeral) {
      if (!p.exit) {
        let best = Infinity
        for (let j = 0; j < 64; j++) {
          const x = sin((j * Math.PI) / 32),
            z = cos((j * Math.PI) / 32)
          for (let r = 0.55; r < 5.6; r += 0.14) {
            const X = f.x + x * r,
              Z = f.z + z * r
            if (
              hypot(X, Z) > 13.38 ||
              danger(p, X, Z) ||
              danger(p, X + 0.32, Z) ||
              danger(p, X - 0.32, Z) ||
              danger(p, X, Z + 0.32) ||
              danger(p, X, Z - 0.32)
            )
              continue
            const score = r + 0.09 * hypot(X, Z)
            if (score < best) {
              p.exit = { x: X, z: Z }
              best = score
            }
            break
          }
        }
      }
      return p.exit ? go(p.exit.x, p.exit.z) : [0, 0]
    }
    if (a.id === 'retainers') {
      if (!p.exit) {
        let best = Infinity
        const centre = Math.atan2(f.x - f.ox, f.z - f.oz)
        for (let i = 0; i < 72; i++) {
          const angle = centre + (i * Math.PI) / 36
          const X = sin(angle),
            Z = cos(angle)
          for (let step = 0.75; step <= 5.15; step += 0.25) {
            const x = f.x + step * X,
              z = f.z + step * Z
            if (hypot(x, z) > 13.22) continue
            const dx = f.x - f.ox,
              dz = f.z - f.oz
            const foot = Math.max(0, Math.min(step, -dx * X - dz * Z))
            if (hypot(dx + foot * X, dz + foot * Z) < 1.255) continue
            if (
              danger(p, x, z) ||
              danger(p, x + 0.36, z) ||
              danger(p, x - 0.36, z) ||
              danger(p, x, z + 0.36) ||
              danger(p, x, z - 0.36)
            )
              continue
            const gap = hypot(x - f.ox, z - f.oz)
            const score = step + 0.16 * gap
            if (score < best) {
              p.exit = { x, z }
              best = score
            }
          }
        }
      }
      if (strike && d < 0.15 && danger(p, f.x, f.z) && !g.cd.dash) g.press('dash')
      if (p.exit) return go(p.exit.x, p.exit.z)
    }
    if (a.id === 'sisters') {
      if (p.knot && !p.locked) return go(p.knot.x, p.knot.z)
      if (p.petals) {
        const k = p.side ? p.side * 7 : f.x * sin(p.yaw) + f.z * cos(p.yaw) > 0 ? 7 : -7
        return go(k * sin(p.yaw), k * cos(p.yaw))
      }
      // Select the nearest clear patch with half a step of clearance.
      if (!p.exit) {
        let best = 1e3
        for (let x = -13; x <= 13; x += 0.5)
          for (let z = -13; z <= 13; z += 0.5) {
            if (hypot(x, z) > (p.rim || 14) - 0.6) continue
            if (
              p.nodes.some((q) => Math.abs((x - q.x) * cos(q.yaw) - (z - q.z) * sin(q.yaw)) < q.r + 0.68)
            )
              continue
            const score = hypot(f.x - x, f.z - z) + hypot(x, z) * 0.17
            if (score < best) {
              best = score
              p.exit = { x, z }
            }
          }
      }
      return go(p.exit.x, p.exit.z)
    }
    if (p.phantom || (p.sweet && !strike)) {
      if (!p.exit) {
        const side = p.x * p.c - p.z * p.s > 0 ? -1 : 1
        const k = side * (p.r + 0.69)
        p.exit = { x: p.x + p.c * k, z: p.z - p.s * k }
      }
      if (d < 0.13 && danger(p, f.x, f.z) && !g.cd.dash) g.press('dash')
      return go(p.exit.x, p.exit.z)
    }
    if (p.kind === 'partner' || p.kind === 'chandelier') return go(p.x, p.z)
  }
  if (p && danger(p, f.x, f.z) && d < 0.2 && !g.cd.dash) g.press('dash')
  else if (strike && !g.action && (g.distance < 4 || !g.cd.r) && f.canHit() && !a?.ultimate) {
    const key = ['r', 'q', 'f', 'e', 'attack'].find((k) => !g.cd[k])
    if (key) g.press(key)
  }
  if (!strike || a?.ultimate) return [0, 0]
  return g.distance > 1.9 ? go(f.ox, f.oz) : [0, 0]
}
