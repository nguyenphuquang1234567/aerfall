import * as T from 'three'
import { V, surface, TAU, sin, cos } from './mesh'
import { lerp, clamp } from './combat'
const sine = (u) => Math.max(0, sin(Math.PI * clamp(u)))

// Closed, varying cross sections along a time-parametrized centreline.
// The same path drives the wake and the articulated spine of each koi.
export function stream(make, colors, order, quality = 48, mode = 10) {
  const sides = 10,
    geo = surface(quality, sides, () => [0, 0, 0])
  const pos = geo.attributes.position,
    norm = geo.attributes.normal
  pos.setUsage(T.DynamicDrawUsage)
  norm.setUsage(T.DynamicDrawUsage)
  const obj = make(geo, mode, colors, 0, order)
  obj.material.side = T.FrontSide
  const pts = Array.from({ length: quality + 1 }, () => new V())
  const cross = new V(),
    vertical = new V(),
    dir = new V(),
    normal = new V()
  return (path, start, end, radius, opacity, heat, phase = 0) => {
    if (opacity < 0.008 || radius < 0.0001 || end - start < 0.00001) return
    for (let i = 0; i <= quality; i++) path(lerp(start, end, i / quality), pts[i])
    cross.set(1, 0, 0)
    for (let i = 0; i <= quality; i++) {
      const p = pts[i],
        u = i / quality
      dir.subVectors(pts[Math.min(i + 1, quality)], pts[Math.max(0, i - 1)]).normalize()
      if (dir.lengthSq() < 0.1) dir.set(0, 0, 1)
      if (Math.abs(cross.dot(dir)) > 0.97)
        cross.set(0, Math.abs(dir.y) < 0.93 ? 1 : 0, Math.abs(dir.y) < 0.93 ? 0 : 1)
      vertical.crossVectors(dir, cross).normalize()
      cross.crossVectors(vertical, dir)
      const w = radius * (0.29 + 0.97 * u) * Math.pow(sine(u), 0.42)
      for (let j = 0; j <= sides; j++) {
        const a = (TAU * j) / sides,
          k = i * (sides + 1) + j
        const r = w * (1 + 0.132 * cos(3 * a + u * 9 - end * 13) + 0.066 * sin(21 * u - 4 * a + end * 11))
        normal.copy(cross).multiplyScalar(cos(a)).addScaledVector(vertical, sin(a))
        norm.setXYZ(k, normal.x, normal.y, normal.z)
        pos.setXYZ(k, p.x + r * normal.x, p.y + r * normal.y, p.z + r * normal.z)
      }
    }
    pos.needsUpdate = norm.needsUpdate = true
    obj.on(opacity, phase, heat)
  }
}
