import { seaSpell } from './tide'
import { rim } from '../rift/duel'
import { TAU, sin, cos, rng, V } from '../mesh'
import { smooth, clamp, lerp } from '../combat'
import { marks } from './marks'
import { inks } from './paint'
const { PI, abs, exp, max, atan2, sqrt } = Math
const gold = [2.02, 0.964, 0.261],
  foam = [0.57, 1.39, 1.86],
  mint = [0.12, 2.08, 1.31],
  ink = [0.076, 0.032, 0.24],
  coral = [2.42, 0.156, 0.089],
  white = [1.32, 1.24, 1.15],
  violet = [0.45, 0.19, 1.94],
  velvet = [0.32, 0.19, 0.617]
const signs = [-1, 1]
const windowed = (t, start, on, off, end) => smooth(start, on, t) * (1 - smooth(off, end, t))

export function magic(scene, effects, pipe, mobile) {
  const print = marks(scene),
    pool = inks(scene, effects, pipe, mobile)
  const { rabbit, whale, tower, quill, star, crest, page, globe, trail, beacon, slash, sun } = pool
  const random = rng(1545),
    seed = Float32Array.from({ length: 512 }, random)
  const origin = new V()
  let sourceMark
  // A fan of torn leaves and flecks of gold leaf with different drag.
  function scatter(x, y, z, t, size, color) {
    if (t < 0 || t > 0.81) return
    const count = mobile ? 17 : 32
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        r = seed[i],
        s = seed[64 + i],
        u = t * (1.26 + 0.8 * s)
      if (u >= 1) continue
      const radius = size * (0.12 + 0.92 * r) * (1 - (1 - u) ** 3)
      const h = (1.61 + 2.47 * s) * size * u * (1 - u)
      const scale = size * (0.043 + 0.083 * s) * (1 - smooth(0.32, 1, u))
      const X = x + radius * sin(a),
        Z = z + radius * cos(a)
      if (i % 3 === 0)
        page(
          X,
          y + h,
          Z,
          a + 3 * u,
          6 * u,
          a - u * 5,
          scale * 1.47,
          scale,
          scale * 0.9,
          i % 2 ? white : color,
        )
      else star(X, y + h, Z, 3 * r, a * 0.13, 3 * u, scale * 0.39, scale * (1.37 - u), scale, color)
    }
  }
  function crush(x, z, t, w, h, c, force) {
    if (t < -0.1 || t > 0.75) return
    pipe.focusImpact(x, 0.67, z, t, force, c === coral || c === gold)
    if (t < 0) return
    const k = 1 - (1 - clamp(t * 2.08)) ** 3,
      fade = 1 - smooth(0.16, 0.63, t)
    const r = w * (0.31 + 0.72 * k)
    crest(x, -0.051, z, 1.5 * t, 0, 0, r, h * (0.12 + 0.88 * sin(PI * sqrt(k))), r, c, fade * 0.91)
    for (const s of signs)
      trail(
        x,
        0.017,
        z,
        s * 1.6 + 4 * t,
        0,
        0,
        r * 1.19,
        h * (0.27 + 0.42 * k),
        r * 1.19,
        s > 0 ? c : gold,
        fade,
      )
    scatter(x, 0.07, z, t, w * 0.85, c)
  }
  function leap(m, i, a, f) {
    const t = a.t - m.at,
      u = clamp(1 + t / a.lead),
      x = m.x - f.ox,
      z = m.z - f.oz
    const k = smooth(0, 0.17, u) * (1 - smooth(0.08, 0.36, t))
    const yaw = atan2(x, z)
    if (k > 0) {
      const v = smooth(0, 0.84, u)
      const X = lerp(origin.x, x, v) + 0.74 * sin(PI * u) * (i % 2 ? 1 : -1),
        Z = lerp(origin.z, z, v)
      const Y = origin.y * (1 - u) + 3.31 * sin(PI * u)
      const scale = (0.33 + 0.69 * v) * k,
        squash = exp(-t * t * 376)
      rabbit(
        X,
        Y,
        Z,
        yaw,
        -0.455 * sin(u * TAU) + 0.21 * sin(2 * u * PI),
        sin(u * TAU) * 0.23,
        scale * (1 + 0.31 * squash),
        scale * (1 - 0.49 * squash),
        scale * (1 + 0.27 * squash),
        white,
      )
      trail(X, Y, Z, 5 * u, 0, 0.41 * sin(u * TAU), scale * 1.15, 1.42 * scale, scale * 1.15, gold, 0.85)
    }
    crush(x, z, t, m.w, 1.78, coral, 0.679)
  }
  function stroke(m, i, a, f) {
    const t = a.t - m.at,
      s = sin(m.yaw),
      c = cos(m.yaw),
      x = m.x - f.ox,
      z = m.z - f.oz
    const axis = m.x * c - m.z * s,
      span = sqrt(max(0, rim * rim - axis * axis))
    const draw = smooth(-0.337, 0, t)
    const centerX = axis * c - f.ox,
      centerZ = -axis * s - f.oz
    const along = span * (2 * draw - 1)
    const show = windowed(t, -0.92, -0.52, -0.09, 0.031)
    const length = 1.263 * show,
      v = 1 - smooth(-0.68, -0.237, t)
    const X = centerX + s * along + v * 3 * c,
      Z = centerZ + c * along - v * 3 * s
    quill(
      X,
      0.15 + 1.73 * v,
      Z,
      m.yaw,
      0.35 - 0.91 * draw,
      (i ? -1 : 1) * (0.71 - 0.58 * draw),
      length,
      length,
      length,
      white,
    )
    const opacity = windowed(t, -0.337, -0.14, 0.033, 0.28)
    const d = (draw - 1) * span
    slash(centerX + d * s, 0.19, centerZ + d * c, m.yaw, 0, 0, m.w, 0.55, 2 * span * draw, ink, opacity)
    for (const sign of signs) {
      const offset = sign * m.w * 0.71
      slash(
        centerX + d * s + c * offset,
        0.446 + draw * 0.16,
        centerZ + d * c - s * offset,
        m.yaw,
        0.031 * sign,
        sign * 0.24,
        0.32,
        0.71,
        2 * span * draw,
        sign > 0 ? violet : gold,
        opacity,
      )
    }
    if (t > -0.1 && t < 0.51) pipe.focusImpact(x, 0.4, z, t, 0.72, false)
    if (t > -0.18 && t < 0.61) {
      for (let j = 0; j < 28; j++) {
        const u = clamp((t + 0.337 - seed[j] * 0.337) * 2.42),
          q = (smooth(0, 1, seed[j]) - 0.5) * span * 2
        if (!u || u >= 1) continue
        const h = sin(u * PI) * seed[85 + j],
          o = (j % 2 ? 1 : -1) * (0.11 + u * (m.w - 0.11))
        star(
          centerX + s * q + c * o,
          h * 2.39,
          centerZ + c * q - s * o,
          m.yaw,
          0,
          1.3 * u,
          0.071,
          h * 0.37,
          0.3,
          j % 2 ? gold : velvet,
        )
      }
    }
  }
  const leafData = new Float32Array(3)
  function fold(m, i, a, f) {
    const t = a.t - m.at,
      c = cos(m.yaw),
      s = sin(m.yaw)
    const axis = m.x * c - m.z * s
    const fade = windowed(t, i ? -1.03 : -1.18, -0.65, 0.05, 0.31)
    const land = smooth(-0.36, 0, t),
      rebound = 0.16 * sin(PI * clamp(t / 0.29))
    for (const side of signs) {
      const hinge = axis + side * m.w
      const end = i ? axis : side * rim
      if (!i && side * hinge >= rim) continue
      const roll = side * (i ? -1 : 1) * ((i ? 1.49 : 1.01) * (1 - land) + rebound)
      leafData[0] = hinge
      leafData[1] = end
      leafData[2] = (i ? 1 : -1) * (2 - land + rebound)
      pool.leaf(
        c * hinge - f.ox,
        0.107,
        -s * hinge - f.oz,
        m.yaw,
        0,
        roll,
        1,
        1,
        1,
        leafData,
        fade * (0.42 + 0.46 * land),
      )
      if (t >= 0 && t < 0.4) {
        const u = lerp(hinge, end, 0.16)
        const dist = sqrt(max(0, rim * rim - u * u))
        for (let j = 0; j < 12; j++) {
          const v = (seed[j] * 2 - 1) * dist
          const h = sin((PI * t) / 0.4)
          star(
            c * u + s * v - f.ox,
            0.11 + h * (0.65 + seed[30 + j]),
            c * v - s * u - f.oz,
            m.yaw,
            0,
            t * side * 5,
            h * 0.086,
            h * 0.25,
            0.12,
            gold,
          )
        }
      }
    }
    if (t > -0.1 && t < 0.46) pipe.focusImpact(m.x - f.ox, 0.4, m.z - f.oz, t, 0.75, true)
  }
  function keep(m, i, a, f, cam) {
    const t = a.t - m.at,
      x = m.x - f.ox,
      z = m.z - f.oz
    const count = i ? 6 : 18,
      radius = i ? m.w * 0.5 : (m.inner + m.w) * 0.5
    const u = smooth(-0.109, 0.092, t)
    for (let k = 0; k < count; k++) {
      const b = (k * TAU) / count + m.yaw + 0.34 * (1 - u)
      const fade = windowed(t, -0.76 + k * 0.018, -0.17, 0.134, 0.42 + 0.17 * seed[k])
      const h = fade * (0.057 + u * (0.492 + 0.52 * seed[k])) * (1 + 0.21 * exp(-110 * (t - 0.119) ** 2))
      // The foreground is a low parapet. Preserve the second tell through
      // the wall and raise the towers behind Nemi to retain the silhouette.
      const foreground = smooth(-0.21, 0.74, cos(b - cam.yaw))
      tower(
        x + radius * sin(b),
        -0.027,
        z + radius * cos(b),
        b,
        0,
        (1 - u) * 0.25,
        1.09 * fade,
        h * (1 - 0.836 * foreground),
        1.26 * fade,
        white,
      )
    }
    if (i) crush(x, z, t, m.w, 2.54, coral, 0.87)
    else if (t > -0.1 && t < 0.53) pipe.focusImpact(x, 0.4, z, t, 0.73, true)
  }
  const sea = seaSpell(pool, pipe, mobile, white)
  function last(a, f, g) {
    const t = a.t - a.beats[0],
      time = f.clock,
      k = windowed(t, -5.96, -4.34, -0.044, 0.48)
    const pivot = 5.86 - 5.51 * smooth(-0.59, 0.021, t) + 0.22 * sin(time * 3.62)
    const bloom = smooth(-1.61, 0, t),
      crack = smooth(0, 0.56, t)
    for (const sign of signs) {
      const tilt =
        sign * (0.37 + 0.139 * sin(time * 3) + 1.1 * (1 - smooth(-5.64, -4.06, t)) - 0.37 * bloom)
      page(0, pivot, 0, a.yaw, 0, tilt, sign * 5.62 * k, 2.57, 3.83, white, k * 0.91)
      page(0, pivot - 0.31, 0, a.yaw, 0, tilt, sign * 5.86 * k, 2.57, 3.94, ink, k * 0.91)
      trail(
        0,
        pivot - 3.56,
        0,
        time * 2.03 + sign * PI * 0.5,
        0,
        0,
        7.55 - 3 * bloom,
        6.75,
        7.55 - 3 * bloom,
        gold,
        k * 0.51,
      )
    }
    const size = (2.14 + bloom * 1.86 + crack * 3.13) * k
    sun(
      0,
      pivot + 2.67 * (1 - bloom),
      0,
      a.yaw + time * 1.22,
      0.91,
      time * 0.86,
      size,
      size,
      size * 1.54,
      gold,
    )
    globe(0, pivot, 0, time, 0.45, 0, size * 1.52, size * 1.52, size * 1.52, violet, 0.71 * k)
    for (let j = 0; j < (mobile ? 27 : 59); j++) {
      const u = (seed[j] + time * 0.229) % 1,
        angle = j * 2.3999 + time * 0.57 + 2.3 * u + 2 * bloom
      const r = 2.31 + (1 - u) * 11.31 + crack * 12.11
      const h = 0.41 + u * pivot + 1.52 * seed[88 + j]
      const w = (0.38 + 0.87 * seed[j]) * sin(PI * u)
      page(
        sin(angle) * r,
        h,
        cos(angle) * r,
        angle + 0.81,
        u * 5,
        u * 6,
        w,
        w * 0.71,
        w * 0.64,
        j % 4 ? white : velvet,
        k * 0.83,
      )
    }
    if (t < 0 && !a.saved) {
      for (const spot of a.spots) {
        const x = spot.x - f.ox,
          z = spot.z - f.oz
        const u = smooth(0.34, 0.62, a.t)
        beacon(
          x,
          0.69 + 0.22 * sin(time * 4),
          z,
          atan2(g.x - x, g.z - z),
          0.075,
          0.09 * sin(time * 3),
          u,
          u * 1.32,
          u,
          [0.9, 1.48, 1.27],
        )
        trail(x, 0.07, z, time * 3, 0, 0, 1.53, 2.09, 1.53, mint, u)
        crest(x, 0, z, time, 0, 0, 1.54, 1.57, 1.54, mint, u * 0.45)
      }
    }
    if (a.saved) {
      const elapsed = a.t - a.savedAt,
        fade = 1 - smooth(0.41, 1.43, t),
        r = 1.29 + 0.32 * exp(-elapsed * 6) + 0.43 * exp(-abs(t) * 7)
      globe(g.x, 0.95, g.z, time, 0, 0, r, 1.58, r, mint, fade)
      trail(g.x, 0.018, g.z, -time * 3, 0, 0, r * 1.17, 2.43, r * 1.17, mint, fade)
      scatter(g.x, 1, g.z, elapsed, 1.41, mint)
    }
    if (t > 0) {
      const radius = smooth(-0.13, 0.41, t) * 14.08
      crest(0, -0.37, 0, time, 0, 0, radius, 4.59, radius, gold, 0.77 * (1 - smooth(0.21, 0.94, t)))
      for (let j = 0; j < 9; j++) {
        const a = (TAU * j) / 9
        slash(
          sin(a) * 6,
          0.31 + t * 0.91,
          cos(a) * 6,
          a,
          -0.07,
          0,
          0.56,
          1.47,
          16,
          gold,
          1 - smooth(0.14, 0.81, t),
        )
      }
    }
    crush(0, 0, t, 9.35, 6.39, gold, 1.37)
  }
  const attacks = { hare: leap, quill: stroke, fold, keep, whale: sea }
  return (g, boss, cam) => {
    const f = g.field,
      a = f.cast?.extra ? null : f.cast,
      t = f.clock,
      p = boss.book
    pool.begin(t)
    print(f)
    let charge = f.state === 'intro' ? windowed(f.intro, 4.51, 5.16, 5.89, 6.46) * 0.63 : 0
    if (a && a.fired < a.beats.length)
      charge = windowed(a.t - a.beats[a.fired], -a.lead - 0.36, -0.39, -0.13, 0.231)
    if (!cam.reverseAngle && f.state !== 'won') {
      const size = 0.197 + 0.217 * charge
      trail(
        p.x,
        p.y,
        p.z,
        t * 3.1,
        0,
        0.14,
        size,
        0.23 + 0.377 * charge,
        size,
        gold,
        0.24 + 0.44 * charge,
      )
      for (let i = 0; i < 9; i++) {
        const u = (seed[i] + t * 0.54) % 1,
          d = TAU * (seed[i + 10] - 0.36 * u),
          r = size * (0.8 + 0.41 * u)
        const w = 0.037 * sin(u * PI) * (1 + charge)
        star(
          p.x + r * sin(d),
          p.y + u * (0.54 + 0.66 * charge),
          p.z + r * cos(d),
          f.yaw,
          0,
          0.35 * sin(t + i),
          w,
          w * 1.69,
          w,
          i % 3 ? gold : foam,
        )
      }
      if (charge > 0.041) {
        const q = boss.right
        globe(q.x, q.y, q.z, t, 0, 0, 0.236, 0.236, 0.236, foam, charge * 0.59)
        trail(q.x, q.y - 0.15, q.z, -t * 5, 0, 0.36, 0.22, 0.356, 0.21, foam, charge * 0.58)
      }
    }
    if (f.state === 'intro') {
      const t = f.intro
      const u = windowed(t, 1.74, 2.14, 2.86, 3.17)
      rabbit(
        p.x,
        p.y + 0.121 + 0.12 * sin(6 * t),
        p.z,
        -0.39 + 0.42 * sin(t * 5),
        0,
        0.15 * sin(t * 6),
        0.34 * u,
        0.34 * u,
        0.34 * u,
        white,
      )
      scatter(p.x, p.y, p.z, t - 1.84, 0.73, gold)
      // A small illustration swims behind the silhouette before the title
      // fades. Its adult counterpart crosses the whole stage in chapter II.
      if (t > 4.58 && t < 6.96) {
        const v = (t - 4.58) / 2.38,
          hull = sin(PI * v) ** 0.69
        const w = 0.397 * hull,
          x = -4.89 + v * 9.76,
          y = 1.11 + 2.05 * hull
        whale(x, y, -2.73, 1.42, -0.49 * cos(PI * v), 0.24 * sin(TAU * v), w, w, w, white)
        trail(x - 1.67, y - 0.02, -2.77, 1.49, 1.52, 0, 0.53, 1.81, 0.51, foam, 0.58 * hull)
      }
      if (t > 6.36) crush(0, 0, t - 6.48, 2.37, 1.6, gold, 0.57)
    }
    if (f.flightPlan) {
      const u = f.flightPlan.t
      for (let i = 0; i < 9; i++) {
        const t = u - 0.17 - 0.062 * i
        if (t < 0 || t > 0.59) continue
        const v = smooth(0.168, 0.86, u - t) - smooth(0.168, 0.86, u),
          k = 0.283 * (1 - smooth(0.09, 0.57, t))
        page(
          f.flightPlan.dx * v,
          t * 1.5 + 0.21,
          f.flightPlan.dz * v,
          t * 9,
          t * 4,
          i,
          k,
          k,
          k * 0.71,
          white,
        )
      }
    }
    if (a) {
      if (a.id === 'final') last(a, f, g)
      else
        for (let i = 0; i < a.marks.length; i++) {
          const m = a.marks[i]
          if (a.t > m.at + 0.88) continue
          if (a.id === 'hare' && sourceMark !== m && m === a.marks.at(-1)) {
            sourceMark = m
            origin.copy(p)
          }
          attacks[a.id](m, i, a, f, cam)
        }
    }
    pool.end()
  }
}
