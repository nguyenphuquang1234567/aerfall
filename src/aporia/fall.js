import { V, sin, cos, TAU } from '../mesh.js'
import { smooth, clamp } from '../combat.js'
import { amber, ivory, sky, indigo, ice } from './ink.js'

const launch = (x) => 1 - (1 - clamp(x)) ** 4
const basalt = [0.022, 0.029, 0.152]
const cobalt = [0.027, 0.19, 1.08]
const flame = [1.67, 0.26, 0.032]

// One descending lance opens along its seams. At the foot of the lance the
// same dark enamel from the wings shears off in a fan of rising splinters.
export function makeFall(ink, folds, rand, small) {
  const { start, knot, star, at, chips } = ink
  const p = new V(),
    edge = new V(),
    ridge = new V()
  function lance(age, ux, uz) {
    const drop = smooth(-0.057, 0.001, age)
    const expand = launch(age / 0.47)
    const burn = drop * (1 - smooth(0.117, 0.548, age))
    if (burn < 0.001) return
    const count = small ? 7 : 11
    for (let i = 0; i < count; i++) {
      const sign = i % 2 ? 1 : -1
      const k = i === 0 ? 0 : Math.ceil(i / 2)
      const { a, b, d, e } = rand[k]
      const steel = k === 1 || k === 4
      const color = !k ? ivory : steel ? cobalt : k === 2 ? flame : k === 3 ? sky : amber
      folds.begin(color, burn * (k === 1 ? 0.96 : 1), a, !steel)
      start(k === 4 ? sky : ivory, burn * 0.76, k)
      const steps = small ? 16 : 29
      for (let j = 0; j <= steps; j++) {
        const u = j / steps
        const y = (1 - drop) * 6 + u * 12
        const flare = 1.24 * Math.exp(-y * 1.89) + u * u * 2.04
        const twist = sin(4.42 * u + a + expand * 3.63)
        const x =
          sign *
          drop *
          (k
            ? (0.089 + 0.15 * k + flare * (0.58 + d) + 0.21 * twist + expand * (0.62 + e)) *
              Math.min(1, 0.33 + y * 1.9)
            : 0)
        const z = k ? 0.27 + 0.77 * cos(b + u * 4.12 + expand * 2) - 0.33 * expand : -0.1
        const w = drop * ((k ? 0.16 + 0.19 * d : 0.61) + flare * (k ? 0.21 : 0.94)) * (1 - 0.57 * expand)
        p.set(x * ux - z * uz, y, x * uz + z * ux)
        edge.set(ux * w, 0, uz * w)
        ridge.set(uz * w * 0.67, 0, -ux * w * 0.67)
        folds.section(p, edge, ridge, u)
        knot(p.x + edge.x * sign, y, p.z + edge.z * sign, burn * (k ? 0.024 : 0.084), u)
      }
    }
  }

  function splinters(age, ux, uz) {
    const strength = 1 - smooth(0.31, 0.99, age)
    if (strength < 0.001) return
    const count = small ? 6 : 10
    for (let i = 0; i < count * 2; i++) {
      const side = i % 2 ? 1 : -1
      const { a, b, c, d, e, f } = rand[i + 21]
      const s = (Math.floor(i / 2) + 0.5) / count
      const emerge = launch((age + 0.018 - 0.074 * c) / (0.21 + 0.23 * e))
      if (emerge < 0.001) continue
      const sink = smooth(0.29 + f * 0.24, 0.97, age)
      const h = (0.84 + 3.46 * (1 - s) + 1.34 * e) * emerge * (1 - sink)
      const foot = (0.33 + 3.79 * s + 0.43 * c) * emerge
      const reach = (1.33 + s * 2.71) * (0.66 + 0.65 * d)
      const depth = 0.15 + 1.72 * sin(b) + 0.82 * e
      const w = (0.116 + 0.373 * c) * emerge * (1 - sink)
      const color = i % 3 === 1 ? cobalt : basalt
      folds.begin(color, strength, a)
      start(i % 3 === 0 ? ice : amber, strength)
      for (let j = 0; j <= 6; j++) {
        const u = j / 6
        const x = side * (foot + u * reach * emerge)
        const z = depth + 0.58 * u * cos(a)
        const width = w * (1 - u) * (j === 0 ? 0.79 : 1.49)
        const y = u * (h + 0.11) - 0.09
        p.set(ux * x - uz * z, y, uz * x + ux * z)
        edge.set(ux * width, -side * width * 0.63, uz * width)
        ridge.set(uz * width * 0.77, 0, -ux * width * 0.77)
        folds.section(p, edge, ridge, u)
        knot(p.x - side * edge.x, p.y - side * edge.y, p.z - side * edge.z, strength * 0.043 * (1 - u), u)
      }
      star(i % 2 ? amber : ice, p.x, p.y, p.z, 0.23 * strength, 1.42, b)
    }
    // A second, much quicker front of broken stone. Do not throw a wall of
    // opaque fragments into the foreground in front of the player's feet.
    for (let i = 0; i < (small ? 31 : 69); i++) {
      const { a, b, c, d, e, f } = rand[i + 65]
      const v = clamp((age - 0.034 * d) / (0.66 + 0.48 * f))
      const fly = launch(v * 1.37)
      const x = (0.69 + 6.37 * c) * cos(a) * fly
      const z = (1.24 + 3.22 * e) * sin(a) * fly
      const h = Math.max(0.02, v * (5 + 10 * d) - 14 * v * v)
      const w = (0.034 + 0.137 * e) * strength * smooth(0, 0.07, v)
      at(
        chips,
        i % 4 ? basalt : indigo,
        ux * x - uz * z,
        h,
        uz * x + ux * z,
        w,
        w * (1.25 + 1.65 * c),
        w * 0.84,
        a + v * 6,
        b,
      )
    }
  }
  function faults(age) {
    const cool = 1 - smooth(0.34, 1.29, age)
    if (cool < 0.001) return
    const n = small ? 11 : 19
    for (let i = 0; i < n; i++) {
      const { a, b, c, d, e } = rand[i]
      const angle = (TAU * i) / n + 0.11 * sin(a)
      const x = cos(angle),
        z = sin(angle)
      const length = (3.6 + c * 5.48) * launch(age / (0.36 + d * 0.24))
      folds.begin(i % 3 === 1 ? cobalt : flame, cool, a, true)
      for (let j = 0; j <= 18; j++) {
        const u = j / 18
        const r = length * (u + 0.035)
        const skew = (sin(u * 26 + b) + 0.53 * cos(u * 47 + a)) * 0.17 * u
        const w = (0.42 + 0.66 * e) * (1 - u) * cool
        p.set(x * r + skew * z, 0.038, z * r - skew * x)
        edge.set(z * w, 0, -x * w)
        ridge.set(0, 0.041 * cool, 0)
        folds.section(p, edge, ridge, u)
      }
    }
  }
  return (age, right) => {
    if (age < -0.058 || age >= 1.29) return
    const k = 1 / Math.max(0.001, Math.hypot(right.x, right.z))
    lance(age, right.x * k, right.z * k)
    if (age <= 0) return
    faults(age)
    splinters(age, right.x * k, right.z * k)
  }
}
