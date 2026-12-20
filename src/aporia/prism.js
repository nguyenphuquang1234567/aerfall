import { V, sin, cos } from '../mesh.js'
import { smooth, clamp } from '../combat.js'
import { amber, ivory, sky, ice, indigo } from './ink.js'

const blue = [0.021, 0.18, 1.39]
const violet = [0.52, 0.067, 1.46]
const launch = (t) => 1 - (1 - clamp(t)) ** 3

// The same frame as the beam, including the slope from the moving tip.
// The prisms draw in, turn their points forward, then break on the far side.
export function makePrism(ink, folds, tip, axis, lateral, normal, small) {
  const { start, knot, star } = ink
  const p = new V(),
    edge = new V(),
    ridge = new V(),
    forward = new V()
  const radial = new V(),
    across = new V()
  function turn(theta) {
    const x = cos(theta),
      y = sin(theta)
    radial.copy(lateral).multiplyScalar(x).addScaledVector(normal, y)
    across.copy(normal).multiplyScalar(x).addScaledVector(lateral, -y)
  }
  function gate(k, i, theta, f, r, charge, pulse, age, aligned) {
    const power = charge * (1 - smooth(0.046, 0.2, age))
    if (power < 0.001) return
    turn(theta)
    const lock = smooth(-0.145, -0.06, age)
    const reach = Math.min(1, axis.length() * 0.28)
    const length = reach * (0.51 + 0.44 * lock + 0.24 * pulse) * power * (k ? 0.72 : 1)
    const color = aligned ? (i % 2 ? amber : ice) : i % 2 ? blue : indigo
    const twist = 0.55 + 0.77 * sin(theta * 2 + 0.4 + k * 1.77) + lock * 0.82
    forward.copy(axis).normalize()
    folds.begin(color, power, i + k * 0.65)
    start(i % 2 ? ice : ivory, power * 0.94)
    for (let j = 0; j <= 9; j++) {
      const u = j / 9
      const s = Math.min(1, u / 0.31, (1 - u) / 0.69)
      const width = (0.224 - 0.052 * k) * power * s * (1.36 - u)
      p.copy(tip)
        .addScaledVector(axis, f)
        .addScaledVector(forward, (u - 0.5) * length)
        .addScaledVector(radial, r + length * (1 - u) * (0.45 - 0.38 * lock) + 0.052 * s)
      edge
        .copy(across)
        .multiplyScalar(cos(twist) * width)
        .addScaledVector(radial, sin(twist) * width)
      ridge
        .copy(radial)
        .multiplyScalar(cos(twist) * width * 0.86)
        .addScaledVector(across, -sin(twist) * width * 0.86)
      folds.section(p, edge, ridge, u)
      knot(p.x + ridge.x, p.y + ridge.y, p.z + ridge.z, power * 0.02 * s, u)
    }
    star(i % 2 ? ice : ivory, p.x, p.y, p.z, power * 0.159, 1.3, theta)
    // Connect neighbouring points with a cut pane. The centre of the
    // aperture stays open. Both banks fold back when the beam passes.
    folds.begin(color, power * 0.77, i * 0.79)
    for (let j = 0; j <= 10; j++) {
      const u = j / 10
      const h = sin(Math.PI * u)
      turn(theta + u * Math.PI * 0.5)
      const tilt = (k ? -1 : 1) * (0.27 + 0.68 * lock)
      p.copy(tip)
        .addScaledVector(axis, f)
        .addScaledVector(radial, r * (1 - 0.26 * h))
        .addScaledVector(forward, h * tilt * 0.37)
      edge
        .copy(radial)
        .multiplyScalar(h * 0.104 * power)
        .addScaledVector(forward, h * tilt * 0.19)
      ridge.copy(forward).multiplyScalar(h * 0.072)
      folds.section(p, edge, ridge, u)
      if (j === 5) star(ice, p.x, p.y, p.z, power * 0.114, 1.3, theta)
    }
  }

  // Each normal stroke writes a separate fork of the comet. The last
  // stroke closes both paths through one larger spearhead.
  function dart(id, head, pulse, age) {
    if (pulse < 0.002) return
    const third = id === 'c'
    const reach = third ? 1.27 : 1.06
    const branches = third ? 4 : 2
    for (let i = 0; i < branches; i++) {
      const theta = (id === 'b' ? 2.49 : 0.76) + (i * 2 * Math.PI) / branches
      turn(theta)
      const power = pulse * (i === 0 || third ? 1 : 0.66)
      const color = third ? (i % 2 ? amber : sky) : id === 'b' ? amber : ice
      const fade = launch(age / 0.18)
      folds.begin(color, power, i + 2, true)
      start(i % 2 ? sky : ivory, power, 0.29 + i)
      for (let j = 0; j <= 16; j++) {
        const u = j / 16
        const s = sin(u * Math.PI)
        const along = (0.035 + 0.965 * u) * head
        const r = reach * (s * (1 - 0.81 * u) + u * fade)
        p.copy(tip)
          .addScaledVector(axis, along)
          .addScaledVector(radial, r)
          .addScaledVector(across, 0.28 * s * sin(2.35 * u + head))
        const w = (third ? 0.214 : 0.181) * power * s
        edge.copy(radial).multiplyScalar(w)
        ridge.copy(across).multiplyScalar(0.77 * w)
        folds.section(p, edge, ridge, u)
        knot(p.x + edge.x, p.y + edge.y, p.z + edge.z, 0.017 * s * power, u)
      }
      star(color, p.x, p.y, p.z, (third ? 0.31 : 0.19) * power, 1.26, theta)
    }
  }

  function release(head, pulse, age, aligned, landed) {
    if (pulse < 0.002) return
    forward.copy(axis).normalize()
    const go = landed ? launch((age + 0.014) / 0.194) : 0
    const length = aligned ? 3.35 : 2.46
    const count = aligned ? 4 : 2
    const n = small ? 15 : 26
    for (let i = 0; i < count; i++) {
      const theta = (aligned ? 0.24 : 1.14) + (Math.PI * 2 * i) / count
      const color = i % 2 ? amber : i ? violet : sky
      folds.begin(color, pulse, i * 0.41, true)
      start(i % 2 ? ivory : ice, pulse, i + 2)
      for (let j = 0; j <= n; j++) {
        const u = j / n
        const h = sin(u * Math.PI)
        turn(theta + (0.5 - u) * (aligned ? 1.64 : 0.53))
        const r = pulse * (0.19 + 0.077 * cos(4 * u + age * 13) + h * (aligned ? 0.65 : 0.36))
        p.copy(tip)
          .addScaledVector(axis, u * head)
          .addScaledVector(radial, r * h)
        const w = h * (aligned ? 0.169 : 0.144) * pulse
        edge.copy(radial).multiplyScalar(w)
        ridge.copy(across).multiplyScalar(0.47 * w)
        folds.section(p, edge, ridge, u)
        knot(p.x + edge.x, p.y + edge.y, p.z + edge.z, 0.016 * pulse * h, u)
      }
      if (!go) continue
      // A splayed spear and the two smaller glass splinters beside it.
      for (let tooth = -1; tooth <= 1; tooth++) {
        turn(theta + tooth * 0.38)
        const reach = go * length * (tooth === 0 ? 1 : 0.61 - 0.18 * tooth)
        folds.begin(tooth ? (i % 2 ? amber : blue) : color, pulse, i + 0.3 * tooth, !tooth)
        start(i % 2 ? ivory : sky, pulse * 0.89, i + 2)
        for (let j = 0; j <= 9; j++) {
          const u = j / 9
          const spread = (tooth ? 0.88 : 0.38) * reach
          p.copy(tip)
            .add(axis)
            .addScaledVector(forward, reach * u)
            .addScaledVector(radial, spread * u * (1.27 - 0.27 * u))
          const w = go * pulse * (tooth ? 0.164 : 0.32) * (1 - u) * (0.7 + 0.69 * sin(Math.PI * u))
          edge.copy(radial).multiplyScalar(w)
          ridge.copy(across).multiplyScalar(w * 0.79)
          folds.section(p, edge, ridge, u)
          knot(p.x + edge.x, p.y + edge.y, p.z + edge.z, 0.022 * (1 - u) * pulse, u)
        }
        star(tooth ? color : ivory, p.x, p.y, p.z, pulse * (tooth ? 0.137 : 0.33), 1.37, theta)
      }
    }
  }
  return { gate, dart, release }
}
