// React only to the floor tells currently visible to the player.
export function evade(g) {
  const f = g.field,
    a = f.cast
  if (!a || f.cueing) return { x: 0, z: 0, stop: 0.24 }
  const beat = f.freezing ? a.fired - 1 : a.fired
  const markers = a.spots.filter((m) => m.i === beat)
  // The longer sweeps can make a path toward the boss attractive even
  // when that end of the mark is too far away to reach on foot.
  const reach =
    a.hardOnly || ['wyrm', 'maw', 'bloom', 'ballet'].includes(a.id)
      ? Math.max(0, (a.beats[beat] + (f.freezing ? a.finalHold : 0) - a.t) * 5.3)
      : Infinity
  function danger(x, z) {
    const margin = 0.43
    return markers.some((m) => {
      const y = (x - m.x) * m.s + (z - m.z) * m.c
      const u = ((x - m.x) * m.c - (z - m.z) * m.s - (m.bend || 0) * y * y) / (m.w + margin)
      const v = y / (m.h + margin)
      if (m.launch !== undefined)
        return (
          ((x - m.x) * m.c - (z - m.z) * m.s) ** 2 + Math.max(0, Math.abs(y) - m.h) ** 2 <=
          (m.w + margin) ** 2
        )
      if (m.refuge)
        return (Math.abs(u) * (m.w + margin)) / m.w + (Math.abs(v) * (m.h + margin)) / m.h > 0.44
      return m.box ? Math.max(Math.abs(u), Math.abs(v)) <= 1 : u * u + v * v <= 1
    })
  }
  if (markers[0]?.brand === 2 && danger(f.x, f.z)) {
    const home = a.spots.find((m) => m.brand === 1)
    return { x: home.x - f.x, z: home.z - f.z, stop: 0.21 }
  }
  if (markers[0]?.refuge) {
    const m = markers[0]
    return { x: m.x - f.x, z: m.z - f.z, stop: 0.26 }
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
      if ((!f.airborne && range < 1.34) || Math.hypot(x, z) > 13.28) continue
      if (danger(x, z)) continue
      // Don't plan a straight walk through the boss collider. Sliding around
      // her instead can strand the controller inside the crossing.
      const along = Math.min(d, Math.max(0, -g.x * s - g.z * c))
      const clearance = Math.hypot(g.x + s * along, g.z + c * along)
      const blocked = !f.airborne && clearance < 1.256 ? 6 : 0
      const cost =
        2 * Math.max(0, d - reach) +
        blocked +
        (a.hardOnly ? 2.8 : 1) * d -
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
