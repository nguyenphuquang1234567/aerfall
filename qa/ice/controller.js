// React only to the floor tells currently visible to the player.
export function evade(g) {
  const f = g.field,
    a = f.cast
  if (!a || f.cueing) return { x: 0, z: 0, stop: 0.24 }
  const markers = a.spots.filter((m) => m.i === a.fired)
  function danger(x, z) {
    const margin = 0.43
    return markers.some((m) => {
      if (m.count) {
        const r = Math.hypot(x - m.x, z - m.z)
        const phase = (Math.atan2(x - m.x, z - m.z) - m.yaw - m.twist * r) * m.count
        return (
          (Math.abs(Math.atan2(Math.sin(phase), Math.cos(phase))) / m.count - m.half) * r <
          Math.min(0.45, 0.18 * r)
        )
      }
      const y = (x - m.x) * m.s + (z - m.z) * m.c
      const u = ((x - m.x) * m.c - (z - m.z) * m.s) / (m.w + margin)
      const v = y / (m.h + margin)
      return m.box ? Math.max(Math.abs(u), Math.abs(v)) <= 1 : u * u + v * v <= 1
    })
  }
  if (!danger(f.x, f.z)) return { x: 0, z: 0, stop: 0.19 }
  let best = Infinity,
    X = 0,
    Z = 0
  for (let j = 0; j < 32; j++) {
    const s = Math.sin((j * Math.PI) / 16),
      c = Math.cos((j * Math.PI) / 16)
    for (let d = 0.25; d <= 10.6; d += 0.25) {
      const x = f.x + d * s,
        z = f.z + d * c
      const range = Math.hypot(x - f.ox, z - f.oz)
      if (range < 1.34 || Math.hypot(x, z) > 13.28) continue
      if (danger(x, z)) continue
      // Don't plan a straight walk through the boss collider. Sliding around
      // her instead can strand the controller inside the crossing.
      const along = Math.min(d, Math.max(0, -g.x * s - g.z * c))
      const clearance = Math.hypot(g.x + s * along, g.z + c * along)
      const blocked = clearance < 1.256 ? 6 : 0
      const cost =
        blocked +
        d -
        0.058 * (s * g.vx + c * g.vz) +
        0.23 * Math.hypot(x, z) +
        0.23 * Math.abs(range - 4.1) +
        0.055 * Math.abs(x) -
        0.087 * x +
        0.5 * Math.max(0, 1 - z)
      if (cost < best) {
        best = cost
        X = s * d
        Z = c * d
      }
      break
    }
  }
  return { x: X, z: Z, stop: 0.16 }
}
