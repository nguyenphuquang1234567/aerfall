import * as T from 'three'
import { V } from '../mesh.js'
import { ease as s } from './moves.js'
import { strokeMesh } from './surface.js'

const { cos, sin, PI, min, max } = Math

// The original ink, edge and short slipstream share the same brush shader as
// the hit strokes. Each section spans the blade and the normal to its path.
export function cutlassWake(group, pipe) {
  const n = pipe.touch ? 32 : 56
  const sides = pipe.touch ? 10 : 16
  const stride = (n + 1) * sides
  const geometry = new T.BufferGeometry()
  function buffer(name, size) {
    const attr = new T.BufferAttribute(new Float32Array(3 * stride * size), size)
    geometry.setAttribute(name, attr.setUsage(T.DynamicDrawUsage))
    return attr
  }
  const pos = buffer('position', 3),
    pen = buffer('stroke', 4),
    uv = buffer('uv', 2)
  const indices = [],
    wide = [],
    high = []
  for (let i = 0; i < sides; i++) {
    const theta = (2 * PI * i) / sides
    wide.push(-cos(theta))
    high.push(sin(theta))
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let j = 1; j <= n; j++) {
      for (let r = 0; r < sides; r++) {
        const k = layer * stride + j * sides + r
        const next = k + 1 - (r === sides - 1 ? sides : 0)
        indices.push(k - sides, k, next, next, next - sides, k - sides)
      }
    }
  }
  geometry.setIndex(indices)
  const clock = { value: 0 }
  const mesh = strokeMesh(group, pipe, 'Hải Táng • Siren wake', geometry, clock)
  mesh.material.side = T.FrontSide
  const points = Array.from({ length: n + 1 }, () => ({
    tip: new V(),
    axis: new V(),
    normal: new V(),
    tangent: new V(),
  }))
  const eye = new V(),
    side = new V(),
    centre = new V()
  let count = 0
  function sweep(t, alpha, width, dye, mode, seed) {
    if (alpha < 0.004) return
    const start = count++ * stride
    for (let j = 0; j <= n; j++) {
      const { tip, axis, normal, tangent } = points[j]
      const u = j / n
      const envelope = s(0, 0.093, u) * (1 - s(0.83, 1, u))
      const broad = width * (1 - 0.68 * u) * envelope
      const ripple = sin(9.7 * u - 16 * t + seed * 12)
      const thickness = width * (0.42 + 0.073 * ripple) * envelope * (1 - 0.43 * u)
      const lift = thickness * ((mode === 7 ? 0.45 : -0.12) + 0.41 * ripple)
      centre
        .copy(tip)
        .addScaledVector(axis, envelope * (-0.062 - 0.135 * u + 0.023 * sin(5 * u + seed)))
        .addScaledVector(normal, lift)
      // Map the original single brush stroke across the visible span of the
      // section. Fixed UVs would show both lips and an empty middle edge-on.
      side.subVectors(eye, centre).cross(tangent)
      const dy = side.dot(normal) * thickness
      const dx = side.dot(axis) * broad + ripple * 0.67 * dy
      const span = Math.hypot(dx, dy)
      for (let r = 0; r < sides; r++) {
        const k = start + j * sides + r
        const w = broad * wide[r]
        const h = thickness * (high[r] + wide[r] * ripple * 0.67)
        uv.setXY(k, u, span < 1e-8 ? wide[r] : (dx * wide[r] + dy * high[r]) / span)
        pos.setXYZ(
          k,
          centre.x + w * axis.x + h * normal.x,
          centre.y + w * axis.y + h * normal.y,
          centre.z + w * axis.z + h * normal.z,
        )
        pen.setXYZW(k, mode, dye, alpha, seed)
      }
    }
  }
  function sample(edge, hand, t, life) {
    for (let j = 0; j <= n; j++) {
      const { tip, axis } = points[j]
      const at = t - (life * j) / n
      edge.at(at, tip)
      hand.at(at, axis)
      axis.subVectors(tip, axis)
    }
    for (let j = 0; j <= n; j++) {
      const { axis, normal, tangent } = points[j]
      tangent.subVectors(points[min(n, j + 2)].tip, points[max(0, j - 2)].tip)
      normal.crossVectors(tangent, axis)
      if (normal.lengthSq() < 1e-9) {
        if (j) normal.copy(points[j - 1].normal)
        else normal.set(0, 1, 0)
      }
      normal.normalize()
    }
  }
  function blade(edge, hand, t, life, intensity, swept, heavy) {
    clock.value = t
    if (life < 0.006) return
    eye.setFromMatrixPosition(pipe.staffAxes)
    if (intensity >= 0.004) {
      sample(edge, hand, t, life)
      sweep(t, intensity * 0.73, heavy ? 0.75 : 0.58, 0.045, 7, 0.371)
      sweep(t, intensity, heavy ? 0.58 : 0.46, 0.038, 6, 0.242)
    }
    if (swept > 0.01) {
      const slip = min(life, 0.067)
      sample(edge, hand, t, slip)
      sweep(t, swept * 0.67, 0.26, 0.19, 6, 0.728)
    }
  }
  function draw() {
    mesh.visible = count > 0
    geometry.setDrawRange(0, count * n * sides * 6)
    if (count) {
      pos.needsUpdate = pen.needsUpdate = uv.needsUpdate = true
    }
    count = 0
  }
  return { blade, draw }
}
