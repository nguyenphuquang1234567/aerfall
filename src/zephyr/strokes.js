// The reflection continues the sword's stroke past the reach of its tip.
// A sweep cuts through a bowed sheet of water, turning towards the camera
// at one end and away at the other. Both banks have a finite thickness.
import { V } from '../mesh.js'
import { s } from './moves.js'

const { sin, cos, max, min, PI } = Math
// Frame, tilt, direction, half span, bow, thickness, tint, centre height,
// depth, lifetime. Tilt is in the plane of the strike, in radians.
const moves = {
  a: [[13, 0.33, 1, 2.73, 1.11, 0.22, 0.02, 1.19, 0.31, 15]],
  b: [
    [12, -0.58, -1, 2.43, -1.19, 0.29, 0.14, 1.31, 0.11, 20],
    [26, 0.77, 1, 2.58, 1.18, 0.31, 0.01, 1.52, 0.37, 15],
  ],
  c: [[39, -1.05, 1, 3.15, -1.23, 0.32, 0.69, 1.34, 0.32, 16]],
  q: [[40, 0.34, -1, 3.87, 2.19, 0.36, 0.04, 1.29, 0.17, 17]],
  e: [
    [17, 1.01, 1, 3.07, -1.22, 0.32, 0.04, 1.57, 0.2, 17],
    [17, -0.86, -1, 2.82, 0.28, 0.113, 0.89, 1.82, 0.22, 18],
    [42, -0.19, -1, 3.32, -2.29, 0.42, 0.79, 2.07, 0.27, 17],
    [59, 0.37, 1, 3.87, 2.19, 0.42, 0.25, 2.22, 0.15, 20],
  ],
  f: [
    [32, -0.39, -1, 3.21, -1.91, 0.38, 0.78, 1.2, 0.13, 19],
    [59, 0.13, 1, 2.61, 2.01, 0.151, 0.57, 2.23, 0.41, 15],
  ],
}

export function strokes(broad, wire, rig, camera, up, target, base, strand, star) {
  const across = new V(),
    out = new V(),
    tangent = new V(),
    normal = new V()
  const origin = new V(),
    flare = new V(),
    contact = new V(),
    fin = new V()
  const axes = Array.from({ length: broad.n + 1 }, () => new V())
  // Freeze the opening bearing once per action. Individual cuts don't
  // track the eye during a drag. Reflections remain fixed in the world.
  function open() {
    camera.getWorldDirection(out).setY(0).normalize().negate()
    if (out.lengthSq() < 0.01) out.set(0, 0, 1)
    across.crossVectors(up, out)
  }

  function stroke(a, f, data) {
    const [mark, tilt, sign, span, bow, width, dye, height, depth, spanFrames] = data
    const d = f - mark
    if (d < -7 || d >= spanFrames) return
    const strength = s(-7, -1, d) * (1 - s(spanFrames * 0.36, spanFrames, d))
    const head = 0.015 + 0.985 * s(-8, 4, d)
    const tail = 0.74 * s(3, spanFrames + 3, d)
    const bank = 0.23 * sign + 0.11 * bow
    const twist = 0.47 * s(-4, spanFrames, d)
    const near = a.id === 'a' || a.id === 'b' || a.id === 'e' || a.id === 'c'
    const gap = base.distanceToSquared(target)
    // A whiff still draws a short arc in front of the hand.
    origin.copy(target).setY(height)
    if (near) {
      origin.lerp(base, 0.19).setY(height)
      origin.lerp(rig.gem, s(10, 23, gap))
    }
    tangent.copy(across).multiplyScalar(cos(tilt)).addScaledVector(up, sin(tilt))
    normal.copy(up).multiplyScalar(cos(tilt)).addScaledVector(across, -sin(tilt))
    for (let j = 0; j <= broad.n; j++) {
      const u = j / broad.n,
        k = tail + (head - tail) * u
      const angle = 1.56 * (k * 2 - 1)
      const x = sin(angle),
        y = cos(angle)
      const b = bank * (x + 0.17) * span
      const point = broad.points[j]
      point
        .copy(origin)
        .addScaledVector(tangent, span * sign * x)
        .addScaledVector(normal, bow * (y - 0.86) + 0.29 * twist * sign)
        .addScaledVector(out, depth + b - (1 - y) * 2.19)
      axes[j].copy(normal).addScaledVector(out, 0.13 + twist - 0.55 * x)
      // Mass travels with the leading third, tapering into a hairline tail.
      const taper = max(0, 4 * u * (1 - u))
      broad.width[j] = width * (0.22 + 1.13 * u) * taper * (0.36 + 0.61 * strength)
    }
    broad.finish(1, dye, strength, mark * 0.23, normal, 0.26, 0, axes)
    // One cut peels away from the main edge on the backswing.
    for (let j = 0; j <= wire.n; j++) {
      const u = j / wire.n
      const k = u * broad.n,
        i = min(Math.floor(k), broad.n - 1)
      wire.points[j]
        .lerpVectors(broad.points[i], broad.points[i + 1], k - i)
        .addScaledVector(normal, sign * width * (2.53 - 2.27 * u) * sin(PI * u))
        .addScaledVector(out, 0.21 * sin(u * PI))
      wire.width[j] = 0.008 * sin(PI * u)
    }
    wire.finish(0, dye > 0.5 ? 0.18 : 1.75, strength * 0.68, mark, normal, 0.81)
    flare.copy(broad.points[Math.round(0.83 * broad.n)])
    star(flare, width * 0.67, dye > 0.5 ? 1.94 : 0.21, strength * 0.9, tilt)
  }

  function update(a, f) {
    const marks = moves[a.id]
    if (marks) for (const data of marks) stroke(a, f, data)
    // The source reflected in the glass is directly opposite the contact
    // point. Place the glint on its near bevel, not inside the target.
    for (let i = 0; i < a.move.hit.length; i++) {
      const d = f - a.move.hit[i] * 60
      if (!(a.confirmed & (1 << i)) || d < 0 || d > 16 || a.id === 'r') continue
      const pen = 1 - s(1, 15, d)
      const size = a.move.mult[i] < 0.8 ? 0.68 : a.move.mult[i] > 1.4 ? 1.3 : 1
      contact
        .copy(target)
        .addScaledVector(out, 0.71)
        .addScaledVector(across, (i % 2 ? -0.16 : 0.16) * size)
      contact.y += 0.13 * (1 - (i % 3))
      star(contact, size * (0.69 + 0.33 * s(0, 3, d)), 1.67, pen, 0.06)
      if (d < 10) {
        for (let j = 0; j < 4; j++) {
          const angle = PI * 0.5 * j + 0.04
          fin
            .copy(contact)
            .addScaledVector(across, cos(angle) * size)
            .addScaledVector(up, sin(angle) * size)
          strand(contact, fin, 0.012 * size, j % 2 ? 0.13 : 1.64, pen * 0.75)
        }
      }
    }
  }
  return { open, update, across, out }
}
