// The spider punctures two scalloped webs, then knots the silk to a third
// footprint. The final hit covers their convex hull plus the silk's width.
// Keep point and line casts playable even if all three records coincide.
const { sin, cos, abs, hypot, min, max, atan2 } = Math
function cross(a, b, x, z) {
  return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x)
}
function thread(a, b, x, z) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const t = max(0, min(1, ((x - a.x) * dx + (z - a.z) * dz) / max(0.000001, dx * dx + dz * dz)))
  return hypot(x - a.x - t * dx, z - a.z - t * dz)
}
export function woven(p, x, z) {
  const [a, b, c] = p.nodes
  const u = cross(a, b, x, z),
    v = cross(b, c, x, z),
    w = cross(c, a, x, z)
  return (
    min(u, v, w) > 0 ||
    max(u, v, w) < 0 ||
    min(thread(a, b, x, z), thread(b, c, x, z), thread(c, a, x, z)) <= p.r
  )
}
export function bite(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z,
    C = cos(p.yaw),
    S = sin(p.yaw)
  const u = dx * C - dz * S,
    v = (dx * S + dz * C) * 0.82
  const a = (atan2(v, u) * 6) / Math.PI
  const scallop = a - Math.floor(a)
  return hypot(u, v) <= p.r * (1 - 0.7 * scallop * (1 - scallop))
}
export function stitch(p, a, f) {
  const prev = a.marks[p.index - 1]
  if (p.kind !== 'shroud') {
    p.r = p.index ? 3.41 : 3.63
    if (prev && hypot(p.x - prev.x, p.z - prev.z) > 0.05) p.yaw = atan2(p.x - prev.x, p.z - prev.z)
    return
  }
  p.r = 1.67
  p.nodes.push(a.marks[0], prev, { x: p.x, z: p.z })
  p.x = (p.x + prev.x + p.nodes[0].x) / 3
  p.z = (p.z + prev.z + p.nodes[0].z) / 3
  p.trap = woven(p, f.ox, f.oz)
  if (p.trap) p.hint = 'Kurome inside · get out!'
}
