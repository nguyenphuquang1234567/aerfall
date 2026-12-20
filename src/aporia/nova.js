import { V, cos, sin, TAU } from '../mesh.js'
import { smooth, clamp } from '../combat.js'
import { ice, ivory, amber, pink, sky } from './ink.js'

const crimson = [1.65, 0.021, 0.077]
const azure = [0.013, 0.31, 1.82]
const erupt = (t) => 1 - (1 - clamp(t)) ** 3

export function makeNova(ink, folds, rand, small) {
  const { start, knot, star, at, chips } = ink
  const p = new V(),
    edge = new V(),
    ridge = new V()
  // Two poles of each star peel off into arches of hot gas. Their roots
  // stay on the photosphere until the stars are stretched into the bridge.
  function corona(center, side, radius, t, power) {
    if (radius < 0.008) return
    const n = small ? 4 : 7
    for (let i = 0; i < n; i++) {
      const { a, b, c, d, e } = rand[i + (side > 0 ? 7 : 0)]
      const phi = side * (t * 1.63 + (i * TAU) / n + 0.19 * sin(b + t * 3))
      const tone = side > 0 ? (i % 3 ? crimson : amber) : i % 3 ? azure : ice
      const size = radius * (0.16 + 0.51 * c) * (0.77 + 0.22 * sin(6 * t + b) + 0.51 * power)
      folds.begin(tone, 0.87, a, true)
      start(i % 2 ? tone : ivory, 0.79)
      for (let j = 0; j <= 12; j++) {
        const u = j / 12,
          rise = sin(Math.PI * u)
        const r = 0.94 * radius + size * rise
        const angle = phi + u * (0.55 + 0.84 * d) + rise * 0.39
        const x = cos(angle),
          y = sin(angle)
        const z = radius * 0.56 * sin(b + u * 4 + t * 3)
        const w = radius * rise * (0.17 + e * 0.12)
        p.set(center.x + r * x, center.y + r * y, center.z + z)
        edge.set(x * w, y * w, 0)
        ridge.set(0, 0, 0.48 * w)
        folds.section(p, edge, ridge, u)
        knot(p.x + edge.x, p.y + edge.y, p.z, 0.023 * radius * rise, u)
      }
    }
  }
  // After an instant of stillness the magnetic axis tears open. A left and
  // right plume roll away from the collision in opposite directions. Each
  // broad crest has a ragged leading shock and a denser luminous seam.
  function collide(age, dir, aligned) {
    if (age < -0.096 || age > 0.467) return
    const s = sin(dir),
      c = cos(dir)
    const presage = smooth(-0.096, -0.061, age) * (1 - smooth(-0.057, -0.005, age))
    const front = erupt((age + 0.006) / 0.208)
    const power = 1 - smooth(0.122, 0.455, age)
    const view = ink.uniforms.size.value
    const wide = smooth(0.46, 1.73, view.x / Math.max(1, view.y))
    const size = (aligned ? 1.07 : 0.98) * (0.74 + 0.26 * wide)
    if (presage > 0) star(ivory, 0, 1.15, 0, presage * 0.33, 3.82, 0.28)
    if (front < 0.001) return
    const n = small ? 20 : 34
    for (let side = -1; side <= 1; side += 2) {
      const hot = side === 1
      const tone = hot ? crimson : azure
      const spark = hot ? pink : sky
      const gain = front * size
      // The stream curls back towards the arena on its far edge. Offset
      // each stratum in depth to avoid a single flat fan seen from the side.
      for (let i = 0; i < (small ? 4 : 6); i++) {
        const { a, b, d } = rand[i + 12]
        const layer = i === 0 ? 0 : i % 2 === 0 ? i * 0.18 : -i * 0.19
        const length = (5.19 - 0.43 * i) * gain
        const delay = 1 - smooth(0.108 + i * 0.009, 0.369 + 0.013 * i, age)
        folds.begin(i === 0 ? spark : tone, delay, a, true)
        start(i % 2 ? spark : hot ? amber : ice, delay * 0.63, i + 1)
        for (let j = 0; j <= n; j++) {
          const u = j / n,
            h = sin(Math.PI * u)
          const theta = side * (u * 4.3 + age * 6.1 + 1.97 * layer)
          const swirl = h * (0.94 + 0.48 * layer) * gain
          const x =
            side * (length * (u + 0.19 * h) - (0.36 + 1.47 * d) * gain * u ** 5) * (0.78 + 0.22 * wide)
          const y =
            1.15 +
            gain * (u * (hot ? 1.57 : -0.65) + u ** 3 * (hot ? 0.19 : 0.98) + layer * h * 1.67) +
            swirl * sin(theta)
          const z = swirl * (cos(theta) + 1.04 * layer) + u * u * gain * (0.41 + 1.22 * d)
          const w = (i ? 0.24 + 0.38 * d : 0.86) * gain * (0.24 + h) * (1 - 0.86 * u ** 4)
          p.set(-x * c + z * s, y, x * s + z * c)
          edge.set(s * w * sin(theta), w * (0.87 + 0.19 * cos(theta)), c * w * sin(theta))
          ridge.set(-s * 0.44 * w, 0.18 * w, -c * 0.44 * w)
          folds.section(p, edge, ridge, u)
          knot(p.x + edge.x, p.y + edge.y, p.z + edge.z, w * (i ? 0.064 : 0.063), u)
        }
        if (i < 3) star(spark, p.x, p.y, p.z, 0.46 * delay, 1.4, b)
      }
      // Tidal ejecta streaks across the shock front, leaving a split wake.
      for (let i = 0; i < (small ? 15 : 33); i++) {
        const { a, b, c: k, d, e, f } = rand[i + (hot ? 90 : 10)]
        const q = clamp(age / (0.224 + 0.21 * d))
        const dist = erupt(q) * size
        const x = side * (0.91 + 4.01 * k) * dist
        const y = 1.15 + (sin(a) * 1.55 + side * 0.55 + k * 0.66) * dist
        const z = 2.64 * cos(b) * dist
        const w = (0.019 + 0.06 * e) * (1 - q)
        at(
          chips,
          i % 3 ? spark : ivory,
          -x * c + s * z,
          y,
          x * s + z * c,
          w,
          w * (1.17 + 6.72 * f),
          w,
          1.21 + 0.78 * f + q * 3.24,
          b,
        )
      }
    }
    star(ivory, 0, 1.15, 0, 0.94 * power, 3.7, 0.29, 1.15)
  }
  return { corona, collide }
}
