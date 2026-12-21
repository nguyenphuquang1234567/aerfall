import { V, rng } from '../mesh.js'
import { smooth, clamp } from '../combat.js'
import { navy, hot, gold, pearl, amber, white } from './cloth.js'

// The front and rear ridges are two different sections of the wave.
// Each column rises, folds over the hollow and finally falls back
// under gravity. Sample the lip again to detach the spray at its tangent.
const { sin, cos, PI, max } = Math
const indigo = [0.005, 0.019, 0.101],
  wave = [0.011, 0.235, 0.455]
const foam = [0.69, 1.12, 1.26]
export function breakers(swell, brass, small) {
  const nx = small ? 44 : 68,
    ny = small ? 17 : 26
  const edge = Array.from({ length: ny + 1 }, () => new V())
  const p = new V(),
    q = new V(),
    foot = new V(),
    tip = new V(),
    a = new V(),
    b = new V()
  const random = rng(24071)
  const spray = Array.from({ length: small ? 55 : 86 }, () => ({
    near: random(),
    u: random(),
    len: random(),
    speed: random(),
    angle: random(),
    lag: random() * 0.13,
  }))
  let right = 1,
    ahead = 0,
    bank = 0,
    height = 0,
    reach = 0,
    age = 0,
    back = false,
    side = 1
  function place(out, x, y, z) {
    return out.set(right * x + ahead * z, y, right * z - ahead * x)
  }
  // A large rolling lip above a hollow trough, with a second foreshortened
  // ridge running towards the lens. The wave runs along the shooting axis.
  function sample(out, u, v) {
    const peak = sin(PI * (0.16 + 0.84 * u))
    const hook = bank * (1.09 - 0.49 * u)
    const h = height * (0.42 + 0.55 * peak + 0.23 * sin(11 * u + age * 3 + side * 0.37) * u)
    const fin = v * (1.39 + hook * 1.04)
    const x =
      reach * (0.19 + u * 11.25) +
      h * (0.87 - 0.54 * u) * sin(2.41 * v) +
      v * reach * (0.65 - u * 3.46) -
      h * 0.49 * hook * smooth(0.55, 1, v)
    const lip =
      0.044 * sin(u * 31 + 4 * age + side) +
      0.037 * cos(51 * u + side + age * 6) +
      0.034 * sin(109 * u + age * 2.96)
    const y = 0.018 + h * (sin(fin) * 0.86 + v * 0.097 + lip * v * v)
    const z =
      reach * ((back ? -4.48 : 0.97) + u * (back ? 4.44 : 2.84)) +
      0.32 * sin(12 * u + age * 6.7) * reach +
      (back ? 1.37 : 1.61) * v * reach +
      0.6 * sin(u * 8.7 + v * 1.4 + age + side) * v
    return place(out, side * x, y, z)
  }
  function sheet(life) {
    const n = back ? nx : nx >> 1,
      m = back ? ny : ny >> 1
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const fade = life * smooth(0, back ? 0.086 : 0.21, u) * (1 - smooth(0.93, 1, u))
      for (let j = 0; j <= m; j++) {
        const v = j / m
        sample(q, u, v)
        if (i && j)
          swell.quad(edge[j - 1], edge[j], p, q, indigo, wave, fade, fade, (i - 1) / n, (j - 1) / m, u, v)
        if (j) edge[j - 1].copy(p)
        p.copy(q)
      }
      edge[m].copy(q)
    }
  }
  // Strands run over the crest and shed their tips. Their
  // starting points stay welded to the same moving surface as the lip.
  function fingers(life) {
    const count = small ? 18 : 28
    for (let i = 0; i < count; i++) {
      const f = spray[i],
        u = (i + 0.52 + 0.39 * f.near) / count
      const w = life * smooth(0.01, 0.18, age) * sin(PI * u)
      const r = height * (0.018 + 0.029 * f.len)
      const l = height * (0.069 + f.near * 0.122) * bank
      sample(tip, u, 0.914 + f.near * 0.075)
      const color = i % 5 ? foam : pearl
      a.copy(tip)
      const heightBias = 0.44 + 0.16 * f.angle
      const displacement = 0.52 + 0.27 * cos(i * 2.41 + age * 3)
      for (let j = 1; j <= 7; j++) {
        const k = j / 7
        const curl = 2.27 * k
        place(
          b,
          -side * l * displacement * sin(curl * 0.72),
          l * (heightBias * sin(curl) - k * k * 0.84),
          0.31 * k,
        ).add(tip)
        brass.wire(a, b, r * (1.27 - k) * 0.53, r * (1.08 - k) * 0.53, color, w)
        a.copy(b)
      }
    }
  }
  function comb(life) {
    // Tapered forks of foam and detached spray follow the rolling lip.
    for (let i = 0; i < spray.length; i++) {
      const f = spray[i],
        u = 0.044 + 0.89 * f.u
      const k = max(0, age - f.lag)
      const w = life * sin(PI * u) * smooth(0.01, 0.2, k)
      if (w <= 0.01) continue
      const t = (k * (1.13 + f.speed * 0.94) + f.near) % 1
      const flight = sin(PI * t)
      sample(tip, u, 0.885 + 0.115 * f.speed)
      const alpha = w * smooth(0.0, 0.14, t) * (1 - smooth(0.58, 1, t))
      const len = height * (0.075 + 0.22 * f.len)
      const drift = -side * len * (0.33 + f.angle) * t
      const lift = len * (0.43 + f.speed) * flight - len * 0.96 * t * t
      const r = height * 0.012 * (0.37 + f.near) * (1 - t * 0.8)
      place(a, drift, lift, 1.32 * t).add(tip)
      place(b, drift - side * 0.36 * len * (1 - t), lift + r * 2 - 0.25 * len * t, 1.32 * t + r * 2).add(
        tip,
      )
      if (i % 5 === 1) brass.point(a, b, r * 0.58, gold, hot, alpha)
      else brass.point(a, b, r * 0.71, foam, white, alpha)
    }
  }
  // Single tapered tear from the bowstring running into the point of contact.
  function split(t, caught) {
    const pinch = smooth(3.32, 3.57, t)
    const strike = smooth(3.648, 3.67, t)
    const light = pinch * (1 - smooth(3.702, 3.87, t))
    if (light <= 0.001) return
    const length = 0.15 + pinch * 7.8
    foot.set(0, 0.048, 0)
    place(tip, 0, length, -0.48)
    brass.point(foot, tip, (0.021 + 0.115 * strike) * light, amber, white, light)
    const flare = light * (0.083 + 0.91 * strike)
    for (let j = -1; j <= 1; j += 2) {
      place(a, 0, 1.12, 0.1)
      place(b, j * flare * 10.4, 1.12 + j * 0.22 * flare, -0.06)
      brass.wire(a, b, 0.064 * flare, 0.001, hot, light)
      for (let i = 0; i < 7; i++) {
        const f = spray[i + 10]
        const l = light * (0.39 + f.len * 0.64) * (caught ? 1.16 : 1)
        place(a, j * 0.08, 1.15, -0.24)
        place(b, j * (0.4 + f.angle * 7.6) * flare, 1.15 + (0.45 + f.speed * 6) * flare, -1.86 * f.near)
        brass.point(a, b, (0.028 + 0.074 * f.len) * l, i % 2 ? gold : navy, hot, l)
      }
    }
  }
  // Each gilded flying fish folds away from the breach. A raised fin
  // flashes in the backlight, leaving a navy silhouette over the sun.
  const nose = new V(),
    tail = new V(),
    fin = new V(),
    hip = new V(),
    normal = new V(),
    along = new V(),
    mid = new V()
  const wing = new V(),
    fork = new V()
  function shoal(caught) {
    const count = caught ? 23 : 15
    for (let i = 0; i < count; i++) {
      const f = spray[i + 31]
      const u = (age - 0.215 - f.lag * 2.89) / (0.63 + 0.36 * f.near)
      if (u <= 0 || u >= 1) continue
      const direction = i % 2 ? 1 : -1
      const span = 2.82 + f.len * 5.2
      const lift = 1.63 + f.speed * 3.35
      const z = 2.54 * f.near + 0.93 * u
      const x = direction * (0.64 + span * (u - 0.31))
      const y = 1.61 + lift * sin(PI * u) - 1.86 * u * u
      const k = smooth(0.0, 0.19, u) * (1 - smooth(0.72, 0.98, u)) * (1 - smooth(1.07, 1.35, age))
      const size = (0.19 + 0.61 * f.angle) * k
      place(mid, x, y, z)
      const climb = lift * PI * cos(u * PI) - 3.72 * u
      place(along, direction * span, climb, 0.9).normalize()
      place(normal, -direction * climb, span, 0).normalize()
      nose.copy(mid).addScaledVector(along, 0.52 * size)
      tail.copy(mid).addScaledVector(along, -0.54 * size)
      hip.copy(mid).addScaledVector(along, 0.11 * size)
      brass.point(nose, tail, 0.147 * size, navy, gold, k)
      const stroke = sin(14.3 * u + f.angle * 3)
      fork.copy(tail).addScaledVector(along, -0.13 * size)
      place(wing, 0.0, 0, size * (0.23 + 0.072 * stroke))
      for (let sign = -1; sign <= 1; sign += 2) {
        fin
          .copy(hip)
          .addScaledVector(normal, size * (0.23 + 0.12 * stroke) * sign)
          .addScaledVector(along, -size * 0.47)
          .addScaledVector(wing, sign)
        a.copy(hip).addScaledVector(normal, 0.11 * size * sign)
        b.copy(mid).addScaledVector(along, -0.22 * size)
        brass.quad(hip, a, b, fin, navy, sign > 0 ? gold : indigo, k, k)
        brass.wire(nose, a, 0.009 * size, 0.017 * size, hot, k)
        brass.wire(a, fin, 0.017 * size, 0.002, hot, k)
        a.copy(tail)
          .addScaledVector(normal, sign * size * 0.195)
          .addScaledVector(along, -0.28 * size)
        a.addScaledVector(wing, 0.26 * sin(28 * u))
        brass.vertex(tail, navy, k)
        brass.vertex(fork, navy, k)
        brass.vertex(a, gold, k)
        brass.wire(tail, a, 0.059 * size, 0.002, navy, k)
      }
    }
  }
  return (t, angle, caught) => {
    right = cos(angle)
    ahead = sin(angle)
    split(t, caught)
    age = t - 3.66
    if (age <= 0 || age > 1.38) return
    const rise = 1 - (1 - clamp(age / 0.45)) ** 3
    const drop = smooth(0.41, 1.19, age)
    const life = smooth(0, 0.093, age) * (1 - smooth(0.88, 1.36, age))
    const size = 1 - 0.4 * drop
    reach = 0.165 + 0.71 * rise + 0.214 * age
    bank = smooth(0.016, 0.58, age)
    for (side = -1; side <= 1; side += 2) {
      back = true
      height = (6.36 - 0.21 * side) * rise * (1 - 0.92 * drop)
      sheet(life)
      fingers(life)
      comb(life)
      back = false
      height = (1.79 - 0.13 * side) * rise * size * (1 - drop)
      sheet(life * 0.9)
    }
    shoal(caught)
  }
}
