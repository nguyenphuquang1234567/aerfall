import { V, sin, cos, TAU } from '../mesh.js'
import { smooth } from '../combat.js'
import { amber, ivory, indigo, ice } from './ink.js'

const face = [0.041, 0.12, 0.49]
const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']

// Stationary enamel plates, inlaid minute marks, and two independent hands.
// Hours swing into their detents in reverse order, then break away by sector.
export function makeDial(ink, folds, axes) {
  const { start, knot, star } = ink
  const p = new V(),
    right = new V(),
    back = new V(),
    edge = new V(),
    ridge = new V()
  let radius, power
  function point(theta, r, offset, z) {
    const x = sin(theta) * r + cos(theta) * offset
    const y = cos(theta) * r - sin(theta) * offset
    p.copy(back).multiplyScalar(z).addScaledVector(right, x)
    p.y = 1.54 + y
  }
  function stroke(theta, r, x1, y1, x2, y2, z) {
    start(ivory, power)
    point(theta, r + y1, x1, z)
    knot(p.x, p.y, p.z, 0.018, 0)
    point(theta, r + y2, x2, z)
    knot(p.x, p.y, p.z, 0.018, 1)
  }
  function hour(theta, i, z, open) {
    const rune = numerals[i]
    const a = TAU / 12
    folds.begin(face, power, -i - 0.51)
    const outer = radius + 0.279
    for (let j = 0; j <= 10; j++) {
      const u = j / 10
      const phi = theta + (u - 0.5) * a * 0.972 * open
      const width = 0.253 * (1 - 0.32 * Math.abs(2 * u - 1) ** 6)
      point(phi, radius, 0, z)
      edge.copy(right).multiplyScalar(sin(phi) * width)
      edge.y = cos(phi) * width
      ridge.copy(back).multiplyScalar(-0.119)
      folds.section(p, edge, ridge, u)
    }
    for (let j = -2; j <= 2; j++) {
      const phi = theta + j * a * 0.2 * open
      start(j === 0 ? ivory : ice, power)
      point(phi, outer - 0.067, 0, z)
      knot(p.x, p.y, p.z, j === 0 ? 0.06 : 0.019, 0)
      point(phi, outer + (j === 0 ? 0.26 : 0.048), 0, z)
      knot(p.x, p.y, p.z, 0.003, 1)
      if (j === 0) star(amber, p.x, p.y, p.z, 0.154 * power, 1.26)
    }
    for (let j = 0; j < rune.length; j++) {
      const x = (j - 0.5 * (rune.length - 1)) * 0.108
      if (rune[j] === 'I') stroke(theta, radius, x, -0.136, x, 0.136, z - 0.13)
      else {
        const v = rune[j] === 'V' ? 0 : 0.05
        stroke(theta, radius, x - v, -0.136, x + 0.05, 0.136, z - 0.13)
        stroke(theta, radius, x + v, -0.136, x - 0.05, 0.136, z - 0.13)
      }
    }
  }
  function hand(theta, length, tone) {
    folds.begin(tone, power, theta)
    start(ivory, power)
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      const width = 0.033 + 0.111 * (1 - smooth(0.0, 0.192, Math.abs(u - 0.82)))
      point(theta, (u - 0.13) * length, 0, 1.03)
      edge.copy(right).multiplyScalar(cos(theta) * width)
      edge.y = -sin(theta) * width
      ridge.copy(back).multiplyScalar(-width)
      folds.section(p, edge, ridge, u)
      knot(p.x, p.y, p.z, 0.021, u)
    }
    star(ivory, p.x, p.y, p.z, 0.21 * power, 1.33)
  }
  return (t, age, end, aligned) => {
    const open = smooth(0.09, 0.47, t)
    const release = smooth(-0.081, 0.0, end)
    const fly = smooth(0.0, 0.204, end)
    power = open * (1 - smooth(0.0, 0.183, end))
    if (power < 0.001) return
    right.setFromMatrixColumn(axes, 0)
    right.y = 0
    right.normalize()
    back.set(right.z, 0, -right.x)
    const lock = smooth(-0.117, -0.048, age) * (1 - smooth(0.0, 0.17, age))
    const size = 2.34 * (0.73 + 0.27 * open - 0.071 * lock - 0.09 * release + 0.38 * fly)
    for (let i = 0; i < 12; i++) {
      const phase = (i * TAU) / 12
      radius = size + 0.48 * fly * sin(5.2 * i)
      hour(
        phase + 0.19 * (1 - open) + fly * 0.14 * sin(phase * 3),
        i,
        1.21 + 0.2 * cos(2 * phase) + fly * sin(i),
        open,
      )
    }
    const reverse = smooth(0.29, 1.19, t)
    const spin = smooth(0.0, 0.396, age)
    hand(0.62 - 3.4 * reverse - 3.5 * spin, 2.67 * open, ice)
    hand(-2.21 - 0.81 * reverse + 3.02 * spin, 2.12 * open, aligned ? amber : indigo)
  }
}
