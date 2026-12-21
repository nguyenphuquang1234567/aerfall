import { V } from '../mesh'
import { smooth } from '../combat'
import { surface, solid } from './paint.js'
const { sin, cos, PI } = Math

// Folded flights emerge from the wrists. Each triangle is a distinct paper
// plane, so the gold undersides become visible at the top of the wingbeat.
export function cranes(root, pipe, pair) {
  const birds = surface(root, pipe, pair.dawn, 'red-crowned cranes', 6 * 84, solid, 7)
  const a = new V(),
    b = new V(),
    c = new V(),
    d = new V(),
    e = new V(),
    p = new V(),
    q = new V()
  const f = new V(),
    r = new V(),
    u = new V(0, 1, 0),
    o = new V(),
    wing = new V(),
    knee = new V()
  function triangle(v, w, x, R, G, B) {
    birds.vertex(v, 0, 0, R, G, B)
    birds.vertex(w, 0, 0, R, G, B)
    birds.vertex(x, 0, 0, R, G, B)
  }
  function bird(x, y, z, heading, bank, beat, size, white) {
    if (size < 0.001) return
    o.set(x, y, z)
    f.set(sin(heading), 0, cos(heading)).multiplyScalar(size)
    r.set(cos(heading) * cos(bank), sin(bank), -sin(heading) * cos(bank)).multiplyScalar(size)
    a.copy(o).addScaledVector(f, 0.37)
    b.copy(o)
      .addScaledVector(f, -0.46)
      .addScaledVector(u, 0.29 * size)
    c.copy(o).addScaledVector(u, -0.21 * size)
    d.copy(o)
      .addScaledVector(f, 0.74)
      .addScaledVector(u, 0.54 * size)
    e.copy(o)
      .addScaledVector(f, 1.048)
      .addScaledVector(u, 0.365 * size)
    for (let i = -1; i <= 1; i += 2) {
      p.copy(o).addScaledVector(r, 0.136 * i)
      q.copy(d)
        .addScaledVector(r, 0.075 * i)
        .addScaledVector(u, -0.128 * size)
      triangle(a, c, p, 0.81, 0.11, 0.014)
      triangle(c, b, p, 0.42, 0.045, 0.008)
      triangle(a, b, p, 1.12, 0.54, 0.071)
      triangle(p, a, d, 1.21, 0.76, 0.31)
      triangle(q, a, d, 1.53, 1.26, 0.68)
      triangle(e, q, d, 0.89, 0.034, 0.007)
      const t = beat + i * 0.06
      knee
        .copy(p)
        .addScaledVector(r, 0.46 * i)
        .addScaledVector(u, size * (0.14 + 0.35 * t))
      wing
        .copy(p)
        .addScaledVector(r, (1.26 - 0.39 * t * t) * i)
        .addScaledVector(f, -0.64)
        .addScaledVector(u, size * (0.22 + 0.86 * t))
      triangle(a, p, knee, 1.37, 0.63, 0.09)
      triangle(a, knee, wing, white ? 1.68 : 1.12, white ? 1.44 : 0.076, white ? 1.06 : 0.008)
      triangle(p, b, knee, 0.15, 0.014, 0.019)
      triangle(b, knee, wing, white ? 0.92 : 0.53, white ? 0.57 : 0.027, white ? 0.18 : 0.018)
      q.copy(wing)
        .addScaledVector(f, 0.21)
        .addScaledVector(r, -i * 0.039)
      triangle(a, q, wing, 2.49, 1.4, 0.32)
    }
  }
  function update(g, ult) {
    birds.begin()
    const a = g.action,
      t = a.t
    if (ult) {
      birds.obj.rotation.y = a.bearing
      for (let i = 0; i < 6; i++) {
        const s = i % 2 ? -1 : 1,
          age = t - 3.15 - 0.046 * i
        const v = smooth(0, 0.89, age),
          k = smooth(0, 0.165, age) * (1 - smooth(0.46, 0.84, age))
        bird(
          s * (2.15 + i * 0.244 - 2.32 * v),
          1.88 + 0.32 * i + v * (i % 3 === 0 ? -2.3 : 2.37),
          -1.86 + 8 * v,
          -0.43 * s,
          s * 0.34 + v * s * 1.09,
          sin(13 * age + i),
          k * (0.41 + 0.065 * i),
          i % 3 !== 1,
        )
      }
    } else {
      birds.obj.rotation.y = 0
      for (let i = 0; i < 2; i++) {
        const blade = i ? pair.left : pair.right,
          s = i ? 1 : -1,
          age = t - i * 0.107
        const v = smooth(0.03, 0.255, age),
          fly = smooth(0.24, 0.661, age)
        const scale = smooth(0.015, 0.157, age) * (1 - smooth(0.41, 0.716, age))
        const ang = a.dir + s * (1.86 - 2.16 * fly)
        bird(
          blade.heel.x * (1 - v) + v * sin(ang) * 2.06,
          blade.heel.y * (1 - v) + v * (0.71 + 1.54 * fly),
          blade.heel.z * (1 - v) + v * cos(ang) * 2.06,
          a.dir + s * (1.16 - fly * 1.82),
          s * (0.78 + fly * 0.83),
          sin(14 * age + 0.69),
          scale * 0.72,
          !!i,
        )
      }
    }
    birds.end()
  }
  return { birds, update }
}
