import { rim } from '../rift/duel.js'

// Project the arena centre onto a line parallel to the long side of the
// warning. Each shoulder has its own intersections on off-centre strikes.
export function clipLane(m, offset, out) {
  const normal = m.x * m.c - m.z * m.s + offset
  const mid = -m.x * m.s - m.z * m.c
  const radius = rim * rim - normal * normal
  if (radius <= 0) return false
  const half = Math.sqrt(radius)
  out.start = Math.max(-m.h, mid - half)
  out.end = Math.min(m.h, mid + half)
  return out.end > out.start
}

// The middle row reaches both ends. Even on touch only the sampling
// density changes. The length and the number of warning lanes do not.
export function ridgeCells(span, touch) {
  return Math.ceil((span.end - span.start) / (touch ? 1.13 : 0.87))
}
