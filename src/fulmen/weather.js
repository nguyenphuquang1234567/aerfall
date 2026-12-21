import { V } from '../mesh.js'
import { smooth } from '../combat.js'
import { ink, indigo, blue, ice, frost, white, bronze, gold, sun } from './materials.js'
const { sin, cos, PI, max, min, floor } = Math
const rand = (n) => {
  const x = sin(n * 37.01 + 1.86) * 3871.766
  return x - floor(x)
}
// Build a two-scale leader with a hot return stroke on its windward edge.
// A branch inherits the exact point where it split, including displacement.
export function discharge(flash, wind, pipe) {
  const p = new V(),
    q = new V(),
    axis = new V(),
    side = new V(),
    up = new V(),
    cross = new V(),
    end = new V()
  const a = new V(),
    b = new V(),
    c = new V(),
    d = new V(),
    tip = new V(),
    last = new V(),
    fork = new V()
  const lift = new V(0, 1, 0)
  const touch = pipe.touch
  return function arc(from, to, time, seed, size, life = 1, detail = true, warm = false) {
    if (life < 0.01 || size < 0.0001) return
    const dist = axis.subVectors(to, from).length()
    if (dist < 0.01) return
    axis.multiplyScalar(1 / dist)
    side.crossVectors(axis, lift)
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0)
    side.normalize()
    up.crossVectors(axis, side)
    const key = seed + floor(time * (pipe.reduced ? 9 : 21)) * 19
    const n = detail ? (touch ? 18 : 26) : 10
    const range = min(1.33, dist * 0.094)
    const color = warm ? gold : ice,
      glow = warm ? sun : white
    cross.setFromMatrixColumn(pipe.staffAxes, 0)
    if (Math.abs(cross.dot(axis)) > 0.77) cross.setFromMatrixColumn(pipe.staffAxes, 1)
    p.copy(from)
    for (let i = 1; i <= n; i++) {
      const u = i / n,
        env = sin(PI * u) * range
      q.lerpVectors(from, to, u)
        .addScaledVector(side, env * (0.63 * sin(12 * u + key) + 0.99 * (rand(i + key) - 0.5)))
        .addScaledVector(up, env * (0.58 * cos(16 * u + key * 0.72) + 0.92 * (rand(i * 3 + key) - 0.5)))
      const w = size * (0.94 + 0.38 * rand(i + key)) * (1 - 0.43 * u)
      flash.wire(p, q, w * 1.79, w * 1.65, indigo, 0.82 * life)
      flash.wire(p, q, w, w * 0.97, color, life)
      flash.wire(p, q, w * 0.42, w * 0.31, glow, life)
      if (detail) {
        a.copy(p).addScaledVector(cross, -w * 7)
        b.copy(p).addScaledVector(cross, w * 7)
        c.copy(q).addScaledVector(cross, -w * 7)
        d.copy(q).addScaledVector(cross, w * 7)
        wind.quad(a, b, c, d, color, glow, 0.35 * life, 0.41 * life, (i - 1) / n, 0, u, 1)
        if (i % 5 === 2 && i < n - 2) {
          end
            .copy(q)
            .addScaledVector(side, range * (i % 2 ? 1 : -1) * (1.08 + rand(key + i)))
            .addScaledVector(up, range * 0.67)
            .addScaledVector(axis, dist * (0.13 + 0.17 * rand(i + 2)))
          last.copy(q)
          for (let j = 1; j <= 6; j++) {
            const v = j / 6
            fork.lerpVectors(q, end, v).addScaledVector(up, (rand(key + j + i) - 0.5) * 0.67 * range)
            tip
              .lerpVectors(last, fork, 0.44)
              .addScaledVector(side, range * (0.31 * rand(j * 7 + i) - 0.155))
            const h = w * 0.41 * (1 - 0.91 * v)
            flash.wire(last, tip, h, h * 0.71, color, life)
            flash.wire(tip, fork, h * 0.71, h * 0.56, glow, life)
            last.copy(fork)
          }
        }
      }
      p.copy(q)
    }
  }
}
export function history(pipe, wind, glint) {
  const n = 40,
    path = Array.from({ length: n }, () => ({ at: -10, p: new V(), a: new V(), b: new V() }))
  const p = new V(),
    q = new V(),
    u = new V(),
    v = new V(),
    axis = new V(),
    a = new V(),
    b = new V(),
    d = new V(),
    e = new V()
  let cursor = 0,
    prev = -1
  return {
    reset() {
      prev = -1
      for (const sample of path) sample.at = -10
    },
    trace(g, rig, origin) {
      const t = g.time,
        act = g.action
      // Only integrate attack samples. Running and turning also exceed
      // the wake threshold, especially at the outer face of the hammer.
      if (!act) {
        if (prev >= 0) this.reset()
        return
      }
      if (prev > t || t - prev > 0.14) this.reset()
      if (t > prev) {
        const sample = path[(cursor = (cursor + 1) % n)]
        sample.at = prev = t
        sample.p.copy(rig.head).add(origin)
        sample.a.copy(rig.cap).add(origin)
        sample.b.copy(rig.other).add(origin)
      }
      const goldTrail = act?.recall || act?.caught || g.chimes
      const length = act?.id === 'r' ? 0.227 : act?.remote ? 0.141 : 0.164
      axis.setFromMatrixColumn(pipe.staffAxes, 1)
      for (let i = 1; i < n; i++) {
        const current = path[(cursor - i + 1 + n) % n],
          prior = path[(cursor - i + n) % n]
        const age = (t - prior.at) / length
        if (age > 1) break
        p.subVectors(current.p, origin)
        q.subVectors(prior.p, origin)
        const speed = p.distanceTo(q) / max(0.001, current.at - prior.at)
        const alpha = smooth(1.82, 6.8, speed) * (1 - age * age)
        if (alpha < 0.003 || speed > 249) continue
        const width = min(0.53, 0.123 + speed * 0.014) * (1 - age * 0.8)
        u.lerpVectors(current.a, current.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, width * 0.69)
        v.lerpVectors(current.b, current.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, -width * 0.69)
        a.lerpVectors(prior.a, prior.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, width * 0.66)
        b.lerpVectors(prior.b, prior.p, 0.61)
          .sub(origin)
          .addScaledVector(axis, -width * 0.66)
        wind.quad(
          u,
          v,
          a,
          b,
          blue,
          ice,
          alpha,
          0.95 * alpha,
          1 - (t - current.at) / length,
          0,
          1 - age,
          1,
        )
        glint.wire(p, q, width * 0.089, width * 0.065, goldTrail ? sun : frost, alpha)
        d.subVectors(current.a, origin)
        e.subVectors(prior.a, origin)
        glint.wire(d, e, 0.016 * (1 - age), 0.009 * (1 - age), gold, alpha)
        d.subVectors(current.b, origin)
        e.subVectors(prior.b, origin)
        glint.wire(d, e, 0.01, 0.007, ice, alpha * 0.81)
      }
    },
  }
}
// Broken floor courses first rise against gravity, then tumble out on
// the pressure front. All offsets are relative to a contact, never the eye.
export function rupture(stone, flash, wind, touch) {
  const p = new V(),
    q = new V(),
    r = new V(),
    s = new V(),
    u = new V(),
    v = new V(),
    f = new V(),
    tip = new V()
  return function burst(at, age, power, large = false) {
    if (age < -0.83 || age > 1.18) return
    const scale = power * (large ? 1.56 : 1)
    const lift = smooth(-0.83, -0.1, age)
    const life = lift * (1 - smooth(0.199, 1.07, age))
    const n = large ? (touch ? 29 : 54) : 17
    const hit = max(0, age)
    const spread = 1 - Math.exp(-hit * 9)
    for (let i = 0; i < n; i++) {
      const theta = i * 2.39996,
        dx = cos(theta),
        dz = sin(theta)
      const seed = rand(i),
        speed = 1.36 + 4.31 * seed
      const distance = (0.46 + seed + hit * speed) * scale
      const y =
        scale *
        max(
          0.01,
          (age < 0 ? 0.91 * lift * lift : 0.91) + hit * (1.42 + 3.27 * rand(i + 7)) - 8.81 * hit * hit,
        )
      const w = (0.025 + 0.069 * rand(i - 14)) * scale * life
      const rot = theta + age * speed
      p.set(at.x + dx * distance, at.y + y * seed, at.z + dz * distance)
      q.copy(p)
      q.x += w * cos(rot) * 2.37
      q.y += w * sin(rot) * 2.37
      q.z += w
      if (i % 3) stone.point(p, q, w, ink, indigo, life)
      else flash.point(p, q, w * 0.49, bronze, sun, life)
      if (age < 0 || i >= (large ? 16 : 8)) continue
      const len = (1.1 + 1.42 * rand(i + 4)) * scale * spread
      p.copy(at)
      p.y += 0.046
      for (let j = 1; j <= 7; j++) {
        const l = (len * j) / 7,
          o = len * 0.16 * (rand(j + i * 7) - 0.5)
        q.set(at.x + dx * l + dz * o, at.y + 0.031, at.z + dz * l - dx * o)
        flash.wire(p, q, scale * 0.023 * (1 - j * 0.093), scale * 0.017 * (1 - j * 0.13), ink, life)
        flash.wire(
          p,
          q,
          scale * 0.008 * (1 - j * 0.1),
          scale * 0.004 * (1 - j * 0.119),
          i % 2 ? gold : ice,
          life,
        )
        p.copy(q)
      }
      if (age > 0.53) continue
      const k = 1 - smooth(0.044, 0.49, hit)
      const high = (0.51 + seed * 1.15) * scale * k
      f.set(at.x + dx * len * 0.22, at.y + 0.13, at.z + dz * len * 0.22)
      tip.set(at.x + dx * len, at.y + high, at.z + dz * len)
      for (let j = 0; j < 7; j++) {
        const x = j / 7,
          y = (j + 1) / 7
        p.lerpVectors(f, tip, x)
        q.lerpVectors(f, tip, y)
        p.y += sin(PI * x) * high * 0.63
        q.y += sin(PI * y) * high * 0.63
        u.copy(p)
        u.y -= high * 0.88
        v.copy(q)
        v.y -= high * 0.88
        r.copy(p)
        r.y += high * 0.58
        s.copy(q)
        s.y += high * 0.58
        wind.quad(
          u,
          r,
          v,
          s,
          large ? gold : blue,
          large ? sun : ice,
          k * 0.74,
          k * 0.89,
          1 - x,
          0,
          1 - y,
          1,
        )
      }
    }
  }
}
