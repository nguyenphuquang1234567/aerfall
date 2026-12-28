// A walking route that reads only the visible warning. No use of the next
// mark, dash invulnerability, kit actions or access to future movement.
export function dodge(f) {
  const a = f.cast,
    i = a.fired,
    list = a.marks[i]
  if (!list?.length) return [0, 0]
  const p = list[0],
    x = f.x,
    z = f.z
  if (a.id === 'orrery') {
    if (a.invert[i]) return [p.x - x, p.z - z]
    // Leave along the shortest side of the two joined moon shadows.
    const side = x * p.c - z * p.s < 0 ? -1 : 1
    return [(p.x + list[1].x) / 2 + 5 * side * p.c - x, (p.z + list[1].z) / 2 - 5 * side * p.s - z]
  }
  if (a.invert[i]) {
    // Nearest point on the line joining the two spent craters.
    const along = Math.max(-p.d, Math.min(p.d, (x - p.x) * p.s + (z - p.z) * p.c))
    return [p.x + along * p.s - x, p.z + along * p.c - z]
  }
  function clear(X, Z, margin) {
    return list.every((p) => {
      const u = (X - p.x) * p.c - (Z - p.z) * p.s
      const v = (X - p.x) * p.s + (Z - p.z) * p.c
      return Math.hypot(u, Math.max(0, Math.abs(v) - p.d)) > p.w + margin
    })
  }
  if (clear(x, z, 0.33)) return [0, 0]
  let best = Infinity,
    dx = 0,
    dz = 0
  for (let j = 0; j < 32; j++) {
    const s = Math.sin((j * Math.PI) / 16),
      c = Math.cos((j * Math.PI) / 16)
    for (let dist = 0.25; dist < Math.min(10, best + 0.2); dist += 0.25) {
      const X = x + s * dist,
        Z = z + c * dist
      const r = Math.hypot(X, Z)
      if (r > 13.47 || !clear(X, Z, 0.69)) continue
      const cost = dist + 0.095 * r - 0.14 * s + 0.13 * c
      if (cost < best) {
        best = cost
        dx = s * dist
        dz = c * dist
      }
      break
    }
  }
  return [dx, dz]
}
