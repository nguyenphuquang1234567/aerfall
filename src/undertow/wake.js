import * as T from 'three'
import { V } from '../mesh.js'
import { ease as s, tidePath } from './moves.js'
import { strokeMesh } from './surface.js'

const { cos, sin, PI, max } = Math
const rad = PI / 180

// The apex is in metres from the stance at contact (right/up/forward).
// Tilt sets the cutting direction across the target. Bank lifts or drops
// the ends of the crescent. All angles below are in degrees.
function cut(frame, apex, tilt, bank, start, end, radius = 1.86) {
  const slope = tilt * rad,
    pitch = bank * rad
  return {
    frame,
    apex: new V(...apex),
    across: new V(cos(slope), sin(slope), 0),
    reach: new V(-sin(slope) * sin(pitch), cos(slope) * sin(pitch), cos(pitch)),
    start: start * rad,
    span: (end - start) * rad,
    radius,
  }
}
const cuts = {
  a: [cut(12, [0.19, 1, 2], 17, -10, -127, 76, 2.22)],
  b: [
    cut(13, [-0.2, 0.72, 1.82], 202, 33, -107, 90, 1.78),
    cut(32, [-0.08, 1.2, 1.99], -28, -18, -92, 76, 1.98),
  ],
  c: [cut(35, [0, 1.27, 1.94], -50, -12, -103, 66, 1.89)],
  q: [cut(33, [-0.1, 0.89, 1.96], -8, -13, -117, 88)],
  e: [
    cut(54, [-0.12, 0.76, 1.93], 6, -19, -116, 91),
    cut(116, [0.28, 2.51, 1.92], -4, -6, -123, 97, 1.77),
    cut(126, [0, 1.32, 1.92], -2, -22, -132, 75, 1.8),
    cut(142, [0.35, 0.61, 1.94], -50, -13, -106, 22, 2.09),
  ],
  f: [cut(14, [0.21, 1, 1.96], 22, -14, -116, 80, 2.14), cut(72, [0.48, 0.71, 1.92], -26, -14, -89, 68)],
  r: [
    cut(131, [-0.45, 6.55, 1.77], -95, 12, -102, 21, 1.72),
    cut(181, [0.19, 0.77, 2.03], -17, -9, -104, 76),
  ],
  dash: [],
}

// The two airborne E cuts can overlap. Each gets its own ink and edge
// sections in the same draw, with no strip joining consecutive swings.
export function cutlassWake(group, pipe) {
  const n = pipe.touch ? 32 : 56
  const sides = pipe.touch ? 10 : 16
  const stride = (n + 1) * sides
  const layers = 4
  const geometry = new T.BufferGeometry()
  function buffer(name, size) {
    const attr = new T.BufferAttribute(new Float32Array(layers * stride * size), size)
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
  for (let layer = 0; layer < layers; layer++) {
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
    spine: new V(),
    axis: new V(),
    tangent: new V(),
    mask: 0,
  }))
  const stance = {},
    apex = new V(),
    across = new V(),
    reach = new V(),
    normal = new V(),
    up = new V(0, 1, 0)
  const eye = new V(),
    side = new V(),
    centre = new V()
  let count = 0
  function sweep(alpha, width, dye, mode, seed) {
    if (alpha < 0.004) return
    const start = count++ * stride
    for (let j = 0; j <= n; j++) {
      const { spine, axis, tangent, mask } = points[j]
      const u = j / n
      const envelope = s(0, 0.27, u) * (1 - s(0.57, 1, u))
      const broad = width * (1 - 0.47 * u) * envelope * mask
      const ripple = sin(6.4 * u + seed * 12)
      const thickness = broad * (0.32 + 0.034 * ripple)
      const lift = thickness * ((mode === 7 ? 0.41 : -0.12) + 0.2 * ripple)
      centre
        .copy(spine)
        .addScaledVector(axis, -broad * (mode === 7 ? 0.43 : 0.21))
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
        pen.setXYZW(k, mode, dye, alpha * mask, seed)
      }
    }
  }
  function direction(a, frame, out) {
    const list = cuts[a.id]
    for (let i = 0; i < list.length; i++) {
      const arc = list[i]
      if (arc.frame !== Math.round(frame)) continue
      tidePath(a, arc.frame, stance)
      return out.copy(arc.across).applyAxisAngle(up, stance.yaw)
    }
    return out.set(0, 0, 0)
  }
  function sample(a, origin, arc, age) {
    tidePath(a, arc.frame, stance)
    across.copy(arc.across).applyAxisAngle(up, stance.yaw)
    reach.copy(arc.reach).applyAxisAngle(up, stance.yaw)
    normal.crossVectors(reach, across)
    // Undo the current route displacement and place the whole arc at the
    // cut. This also honours field rebases, short steps and airborne dodges.
    apex.copy(arc.apex).applyAxisAngle(up, stance.yaw).add(origin)
    const dx = stance.x - a.prevX,
      dz = stance.z - a.prevZ
    apex.x += cos(a.dir) * dx + sin(a.dir) * dz
    apex.z += cos(a.dir) * dz - sin(a.dir) * dx
    // Uncover and erode a fixed brush stroke. Each section keeps its
    // position and texture coordinates along the cut as the wrist returns.
    const frontFade = 0.16,
      backFade = 0.24
    const head = (1 + frontFade) * s(-5.5, 3.6, age)
    const tail = (1 + backFade) * s(0, 10, age)
    for (let j = 0; j <= n; j++) {
      const section = points[j]
      const { spine, axis, tangent } = section
      const progress = 1 - j / n
      const theta = arc.start + arc.span * progress
      section.mask = s(0, frontFade, head - progress) * (1 - s(0, backFade, tail - progress))
      const x = sin(theta),
        z = cos(theta)
      axis.copy(reach).multiplyScalar(z).addScaledVector(across, x)
      tangent.copy(reach).multiplyScalar(x).addScaledVector(across, -z)
      spine.copy(apex).addScaledVector(reach, -arc.radius).addScaledVector(axis, arc.radius)
    }
  }
  function draw(a, origin) {
    clock.value = a.t
    eye.setFromMatrixPosition(pipe.staffAxes)
    const list = cuts[a.id]
    const heavy = a.id === 'e' || a.id === 'r'
    let glint = 0
    count = 0
    for (let i = 0; i < list.length; i++) {
      const arc = list[i],
        age = a.t * 60 - arc.frame
      glint = max(glint, s(-8, -3, age) * (1 - s(0, 3, age)))
      const alpha = s(-5.5, -1, age) * (1 - s(2, 10, age))
      if (alpha < 0.004) continue
      sample(a, origin, arc, age)
      const width = heavy ? 1.24 : 1
      sweep(alpha * 0.73, width * 0.77, 0.045, 7, 0.371)
      sweep(alpha, width * 0.61, 0.038, 6, 0.242)
    }
    mesh.visible = count > 0
    geometry.setDrawRange(0, count * n * sides * 6)
    if (count) {
      pos.needsUpdate = pen.needsUpdate = uv.needsUpdate = true
    }
    return glint
  }
  return { draw, direction }
}
