import { V } from '../mesh.js'
import { smooth } from '../combat.js'
import { ink, indigo, ice, frost, bronze, gold, sun } from './materials.js'
const { sin, cos, PI, max } = Math
// The flared lip, waist and crown are separate radial courses, not a
// single scaled prop. Each flies free on its own ballistic trajectory.
const profile = [
  [0, 3.48],
  [0.041, 3.53],
  [0.072, 3.46],
  [0.112, 3.13],
  [0.151, 3.04],
  [0.191, 2.8],
  [0.23, 2.66],
  [0.32, 2.47],
  [0.46, 2.29],
  [0.63, 2.17],
  [0.717, 2.13],
  [0.747, 2.18],
  [0.779, 2.23],
  [0.81, 2.18],
  [0.849, 2.09],
  [0.902, 1.85],
  [0.959, 1.26],
  [1, 0.47],
]
export function belfry(shell, metal, shine, touch) {
  const p = new V(),
    q = new V(),
    r = new V(),
    s = new V(),
    lo = new V(),
    hi = new V(),
    mid = new V(),
    gem = new V()
  const n = 16,
    slices = touch ? 3 : 5
  let yaw, tilt, dy, split, age, life, center, offset, speed, spin
  function place(o, x, y, z) {
    const h = y - 10.13,
      xx = cos(tilt) * x - sin(tilt) * h
    o.set(
      cos(yaw) * xx + sin(yaw) * z,
      10.13 + dy + h * cos(tilt) + sin(tilt) * x,
      cos(yaw) * z - sin(yaw) * xx,
    )
    return o
  }
  function point(o, i, u, j) {
    const v = profile[j][0],
      radius = profile[j][1]
    const seam = 0.04 * sin(19 * v)
    const angle = (2 * PI * (i + u)) / n + seam
    const local = radius * sin(angle - center),
      far = radius * cos(angle - center)
    const high = (v - 0.5) * 5.04
    const dx = local * cos(spin) - high * sin(spin)
    const h = local * sin(spin) + high * cos(spin)
    const d = far + offset
    return place(
      o,
      dx * cos(center) + sin(center) * d,
      7.58 + h + age * (speed - 6.3 * age),
      d * cos(center) - sin(center) * dx - 1.24,
    )
  }
  function chain(side, time) {
    const alpha = life * (1 - smooth(2.52, 2.83, time))
    if (!alpha) return
    const span = touch ? 6 : 9
    for (let i = 0; i < span; i++) {
      const u = i / span,
        v = (i + 1) / span,
        w = sin(i * 1.7 + time * 7) * 0.071
      const x = side * (1.42 + u * 6.82),
        y = 9.63 + u * 4.51 + u * u * 1.91
      place(p, x, y, -1.24 + w)
      place(q, side * (1.42 + v * 6.82), 9.63 + v * 4.51 + v * v * 1.91, -1.24 + w)
      metal.wire(p, q, 0.121, 0.124, ink, alpha)
      metal.wire(p, q, 0.062, 0.062, gold, alpha)
      mid.lerpVectors(p, q, 0.48)
      r.copy(mid)
      s.copy(mid)
      r.y -= 0.194
      s.y += 0.194
      metal.point(r, s, 0.128, bronze, sun, alpha)
    }
  }
  return function chime(a) {
    const t = a.t
    life = smooth(0.674, 1.07, t) * (1 - smooth(2.716, 3.152, t))
    if (!life) return
    yaw = a.bearing
    const wind = smooth(0.83, 1.374, t)
    const swing = smooth(1.38, 2.56, t)
    tilt =
      0.18 * wind * (2 * swing - 1) +
      0.051 * sin(22 * t) * smooth(1.374, 1.41, t) * (1 - smooth(1.42, 1.87, t))
    dy = 6.32 * (1 - smooth(0.654, 1.334, t)) - 0.24 * sin(PI * smooth(1.32, 1.77, t))
    split = smooth(2.369, 2.556, t) * 0.116
    for (let i = 0; i < n; i++) {
      center = (2 * PI * (i + 0.5)) / n
      for (let section = 0; section < 3; section++) {
        const start = section === 0 ? 0 : section === 1 ? 6 : 11
        const end = section === 0 ? 6 : section === 1 ? 11 : profile.length - 1
        const seed = i * 11.23 + section * 37.57
        age = max(0, t - 2.575 - 0.028 * cos(seed))
        offset = split + age * (10.3 + 3.4 * sin(seed))
        speed = (section - 1) * 6.1 + 3.3 * sin(seed * 3.1)
        spin = sin(seed) * age * 5.6
        for (let u = 0; u < slices; u++) {
          const a0 = u / slices,
            a1 = (u + 1) / slices
          point(p, i, a0, start)
          point(q, i, a1, start)
          for (let j = start; j < end; j++) {
            point(r, i, a0, j + 1)
            point(s, i, a1, j + 1)
            const v = profile[j][0],
              w = profile[j + 1][0]
            shell.vertex(p, indigo, life, i + a0, v)
            shell.vertex(q, indigo, life, i + a1, v)
            shell.vertex(r, indigo, life, i + a0, w)
            shell.vertex(r, indigo, life, i + a0, w)
            shell.vertex(q, indigo, life, i + a1, v)
            shell.vertex(s, indigo, life, i + a1, w)
            p.copy(r)
            q.copy(s)
          }
        }
        point(lo, i, 0, start)
        point(hi, i, 0, end)
        if (age > 0 || split > 0.001) shine.wire(lo, hi, 0.033, 0.009, frost, life)
        if (section === 0) {
          point(lo, i, 0.5, 0)
          hi.copy(lo)
          hi.y -= i % 2 ? 0.43 : 0.91
          metal.point(lo, hi, 0.128, bronze, sun, life)
          gem.lerpVectors(lo, hi, 0.32)
          mid.copy(gem)
          mid.y -= 0.234
          shine.point(gem, mid, 0.089, ice, frost, life)
        }
        if (section === 2) {
          point(lo, i, 0.5, 13)
          point(hi, i, 0.5, 17)
          mid.lerpVectors(lo, hi, 0.71)
          mid.y += 0.34
          metal.point(lo, mid, 0.196, bronze, gold, life)
          metal.point(mid, hi, 0.12, indigo, sun, life)
        }
      }
    }
    const cap = life * (1 - smooth(2.573, 2.93, t))
    place(p, 0, 9.69, -1.24)
    place(q, 0, 11.68 + 4 * age, -1.24)
    metal.point(p, q, 0.74, bronze, sun, cap)
    place(p, 0, 10.55, -1.24)
    place(q, 0, 13.27, -1.24)
    metal.point(p, q, 0.43, ink, ice, cap)
    chain(1, t)
    chain(-1, t)
  }
}
