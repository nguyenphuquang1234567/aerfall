import { sin, cos, rng, TAU } from '../mesh'
import { clamp, smooth, lerp } from '../combat'
import { rim } from '../rift/duel'
import { lastIllustration } from './celestial'
import { pitch, spine, prints } from './ending'
const { PI, abs, atan } = Math
const gold = [2.1, 1.16, 0.38],
  teal = [0.28, 1.51, 1.73],
  pearl = [1.29, 1.18, 0.98]
const sides = [-1, 1]
const arc = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
export function storybook(pipe, mobile, pool) {
  const {
    sun,
    fan,
    songbird,
    flock,
    atlas,
    setting,
    moon,
    castles,
    nib,
    plumage,
    fall,
    ray,
    star,
    page,
  } = pool
  const rnd = rng(246081),
    seed = Float32Array.from({ length: 384 }, rnd)
  const data = new Float32Array(3)
  function params(x, y, z) {
    data[0] = x
    data[1] = y
    data[2] = z
    return data
  }
  function bird(x, y, z, yaw, pitch, roll, w, phase, bend, draw = songbird, aura = 0) {
    if (w < 0.003) return
    draw(x, y, z, yaw, pitch, roll, w, w, w, params(phase, bend, 1 + aura))
  }
  // A quill-stroke bridges the two real sockets. Gold flecks follow its
  // tangent, then the painted hatchling flies out of the surface of Lapin.
  function write(boss, t, ink) {
    const b = boss.book,
      q = boss.right
    const u = arc(t, 0, 0.48, 1.49, 2.17) + arc(t, 15.31, 16.57, 17.38, 17.52)
    if (u <= 0) return
    for (let i = 0; i <= 32; i++) {
      const k = i / 32
      const s = u * (0.003 + 0.005 * cos(5 * k + 6 * t) ** 2) * smooth(-0.02, 0.21, k)
      star(
        lerp(q.x, b.x, k),
        lerp(q.y, b.y, k) + -0.119 * sin(k * PI),
        lerp(q.z, b.z, k) + 0.127 * sin(TAU * k + 3 * t) * sin(k * PI),
        ink,
        0,
        t * 2,
        s,
        s * 1.27,
        s,
        gold,
      )
    }
    const w = 0.059 * u * (1 + 0.27 * sin(t * 7))
    setting(b.x, b.y + 0.12, b.z, ink, t * 0.36, 0.25, w, w * 1.24, w, pearl)
  }
  // The horizon is a physical open book. The leather boards and deckle
  // edges lift first. Its paper fans back through the spine on the last beat.
  function world(f, t, az, opacity) {
    const u = smooth(1.84, 3.19, t) * (1 - smooth(18.67, 20.19, t)) * opacity
    if (u < 0.002) return
    const s = sin(az),
      c = cos(az),
      x = -f.ox - 23 * s,
      z = -f.oz - 23 * c
    const snap = smooth(16.69, 17.52, t)
    const reopen = smooth(17.79, 18.43, t)
    const fold = (1 - u) * 1.21 + 0.19 + 1.31 * snap - 1.44 * reopen
    // On the snap the book folds into the point of light. It must
    // clear the central silhouette before the long rays rise.
    const bind = arc(t, 17.33, 17.62, 17.93, 18.31)
    const pageSize = u * (1 - 0.99 * bind)
    const h = -3.14 + 4.09 * u + 0.32 * sin(t * 1.47) - 5.6 * bind
    const turn = smooth(7.51, 8.77, t) + smooth(11.59, 13.21, t)
    for (const side of sides) {
      for (let i = 0; i < 4; i++) {
        const scale = side * (18.6 - (i ? 0.53 : 0)) * pageSize
        atlas(
          x,
          h + i * 0.22,
          z,
          az,
          0.33,
          0,
          scale,
          16 * pageSize,
          (14.72 - (i ? 0.61 : 0)) * pageSize,
          params(fold + i * 0.016, 0.083, i === 0 ? -1 : 0.3),
        )
      }
      for (let i = 0; i < 3; i++) {
        const time = t - 0.115 * i
        const flip = smooth(1.6, 3.13, time) + smooth(7.58, 8.77, time) + smooth(11.67, 13.24, time)
        const base = fold + (0.061 + 0.016 * i + 0.014 * (1 + sin(t * 1.27 + i))) * (1 - snap)
        const angle = base + (PI - 2 * base) * (1 - abs(1 - (flip % 2)))
        atlas(
          x,
          h + 0.78,
          z,
          az,
          0.33,
          0,
          side * 17.88 * pageSize,
          16 * pageSize,
          13.86 * pageSize,
          params(angle, (0.086 + 0.053 * sin(t + i)) * (1 - snap), 1),
        )
      }
    }
    // A mobile of golden type is suspended beyond the pop-up kingdoms.
    const lift = u * (1 - 0.79 * snap + 0.7 * reopen) * (1 - 0.84 * arc(t, 13.45, 14.77, 17.78, 18.65))
    const w = (6.44 + 0.25 * sin(t * 1.63)) * lift * (1 - smooth(12.71, 13.81, t))
    const off = 2.14 - 15.41 * smooth(6.74, 12.2, t)
    moon(
      x - 7.16 * s + off * c,
      h + 11.91 + 1.19 * turn,
      z - 7.16 * c - off * s,
      az,
      0,
      -0.36 + 0.12 * cos(t * 0.63),
      w,
      w,
      w,
      pearl,
    )
    for (let i = 0; i < 12; i++) {
      const angle = (TAU * (i + 0.5)) / 12
      const r = 35 + 7 * seed[18 + i],
        k = (1.74 + 1.84 * seed[i]) * lift
      const height = -4.7 + 6.61 * seed[38 + i] + 0.78 * sin(t + 4 * i)
      castles(-f.ox + r * sin(angle), height, -f.oz + r * cos(angle), i + 0.075 * t, 0, 0, k, k, k, pearl)
    }
    for (let i = 0; i < 19; i++) {
      const b = (i - 9) * 0.139,
        size = (0.095 + 0.38 * seed[i]) * lift
      const a = az + b + 0.021 * sin(t + i * 2.84),
        dist = 24 + 12 * seed[i + 57]
      const y = h + 6.44 + 7.36 * seed[i + 37] + 0.52 * cos(t * 1.73 + i)
      setting(
        -f.ox - sin(a) * dist,
        y,
        -f.oz - cos(a) * dist,
        az,
        0.28 * sin(i + t),
        0.22 * cos(t + i),
        size,
        size * 1.46,
        size,
        pearl,
      )
    }
  }
  function pass(m, i, t, f) {
    const s = sin(m.yaw),
      c = cos(m.yaw)
    const speed = i === 0 ? 1 : -1
    const p = clamp((t + 1.15) / 1.81)
    const v = speed * (32 * p - 16)
    const u = spine(m, v)
    const slope = 1.043 * m.side * cos(0.33 * (v - m.inner))
    const k = arc(t, -1.18, -0.68, 0.32, 0.64)
    const x = u * c + v * s - f.ox,
      z = v * c - u * s - f.oz
    const h = 1.12 + 6.91 * (1 - smooth(-1.23, -0.04, t)) + 6.11 * smooth(0.016, 0.62, t)
    bird(
      x,
      h,
      z,
      m.yaw + (i === 0 ? 0 : PI) + atan(slope),
      0.38 - 0.78 * p,
      0.41 * slope,
      k * 0.63,
      t * 5.7 + 0.37,
      0.05,
    )
    // A short chain of fading striations describes the dive, never the next lane.
    for (let j = 0; j < 18; j++) {
      const a = v - speed * 0.39 * j,
        b = spine(m, a)
      if (abs(a) > 14) continue
      const w = k * 0.074 * (1 - j / 18)
      star(
        b * c + a * s - f.ox,
        h + 0.26 * sin(j * 1.41) + 0.046 * j,
        a * c - b * s - f.oz,
        m.yaw,
        0,
        j + t * 3,
        w,
        w * 1.74,
        w,
        gold,
      )
    }
  }
  function rain(m, t, f) {
    const c = cos(m.yaw),
      s = sin(m.yaw)
    const start = m.inner
    const fallTime = smooth(-0.88, 0, t)
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const u = start + pitch * i,
          v = start + pitch * j
        if (u * u + v * v > (rim + m.w) ** 2) continue
        const x = u * c + v * s - f.ox,
          z = v * c - u * s - f.oz
        const idx = 5 * i + j + 29
        const k = arc(t, -1.6, -1.13, 0.034, 0.41)
        const size = k * (0.37 + 0.22 * fallTime + 0.81 * smooth(-0.13, 0.04, t))
        const y = 0.16 + (1 - fallTime * fallTime) * (5.28 + 2.37 * seed[idx] + 0.33 * cos(t * 5 + i + j))
        setting(
          x,
          y,
          z,
          m.yaw,
          -1.57 * fallTime,
          0.67 * (1 - fallTime) * sin(t * 3 + i),
          size,
          size,
          size,
          pearl,
        )
        if (t > -0.73) {
          const h = arc(t, -0.73, -0.32, 0.08, 0.44)
          fall(x, y, z, m.yaw, 0, 0, 0.87, h * 7.33, 0.87, teal, h)
        }
        if (t > 0 && t < 0.66) {
          for (let k = 0; k < 4; k++) {
            const angle = k * PI * 0.5 + m.yaw
            const dist = 3.19 * (1 - (1 - t / 0.66) ** 3)
            const l = sin((PI * t) / 0.66)
            if ((x + f.ox + sin(angle) * dist) ** 2 + (z + f.oz + cos(angle) * dist) ** 2 > rim * rim)
              continue
            star(
              x + sin(angle) * dist,
              0.16 + 1.72 * l,
              z + cos(angle) * dist,
              angle,
              t * 4,
              k,
              0.112 * l,
              0.41 * l,
              0.1,
              gold,
            )
          }
        }
      }
  }
  const celestial = lastIllustration(pool, mobile)
  function print(m, i, t, f, cam) {
    if (t < m.start - m.at || t > 1.28) return
    if (t > -0.09 && t < 0.63)
      pipe.focusImpact(-f.ox, 0.67, -f.oz, t, i === 5 ? 1.17 : i === 4 ? 0.83 : 0.38, false)
    if (m.shape === prints.constellation) {
      rain(m, t, f)
      return
    }
    if (m.shape !== prints.quill) {
      celestial(m, t, f, cam)
      return
    }
    pass(m, i, t, f)
    for (const side of sides) {
      const mode = side * (i === 0 ? 1 : 0.5)
      const d = params(t, m.inner, mode)
      if (t < 0.07) nib(-f.ox, 0, -f.oz, m.yaw, 0, 0, 1, 1, 1, d, arc(t, -1.68, -1.27, -0.18, 0.07))
      if (t > -0.04) plumage(-f.ox, 0, -f.oz, m.yaw, 0, 0, 1, 1, 1, d, arc(t, -0.04, 0.01, 0.29, 0.84))
    }
    if (t > 0) {
      const count = mobile ? 20 : 34
      for (let j = 0; j < count; j++) {
        const age = t - seed[j] * 0.13
        if (age <= 0 || age > 0.83) continue
        const v = 24 * seed[64 + j] - 12
        const side = j % 2 ? 1 : -1
        const u = spine(m, v) + side * (m.w * seed[j] + age * 2)
        if (u * u + v * v > rim * rim) continue
        const x = u * cos(m.yaw) + v * sin(m.yaw) - f.ox,
          z = v * cos(m.yaw) - u * sin(m.yaw) - f.oz
        const h = sin((age * PI) / 0.83),
          w = 0.18 * h
        page(
          x,
          0.12 + h * 2.07 * (0.36 + seed[j + 9]),
          z,
          m.yaw + j,
          age * 5.11,
          j + age * 4,
          w,
          w,
          w * 0.62,
          j % 3 ? pearl : gold,
        )
      }
    }
  }
  function culmination(a, f, t, az, reduce) {
    const u = arc(t, 11.49, 12.62, 16.21, 16.97)
    if (u <= 0) return
    const s = sin(az),
      c = cos(az),
      flare = smooth(12.03, 12.88, t)
    const dive = smooth(14.55, 14.86, t) * (1 - smooth(15.03, 15.86, t))
    const close = smooth(15.75, 16.86, t)
    const dist = 18.4 - 6.3 * flare - 3.14 * dive - 11.88 * close
    const x = -f.ox - dist * s,
      z = -f.oz - dist * c
    const y =
      7.68 + 0.47 * sin(t * 3.05) - 2.15 * dive - 1.4 * arc(t, 13.51, 14.39, 16.95, 17.32) - 0.73 * close
    const size = u * (2.19 + 1.26 * flare + 0.65 * dive)
    const bend = -0.11 + 0.64 * close - 0.29 * dive
    // Hold the wrist at the top of the stroke for 80 ms, then sweep down.
    const flutter =
      4.76 + (t - 12.64) * (reduce ? 1.91 : 3.41) + (reduce ? TAU * smooth(14.51, 15.72, t) : 0)
    const sync = arc(t, 13.77, 14.47, 15.74, 16.63)
    const phase = lerp(
      flutter,
      9.01 + 3.29 * smooth(14.55, 14.91, t) + 2.51 * smooth(15.04, 15.91, t),
      sync,
    )
    bird(
      x,
      y,
      z,
      az,
      -0.16 - 0.15 * flare + 0.48 * dive,
      0.042 * cos(t * 2.14),
      size,
      phase,
      bend,
      songbird,
      arc(t, 14.48, 14.88, 15.41, 16.19) - smooth(16.19, 16.8, t),
    )
    if (t >= 14.51) return
    for (const side of sides)
      for (let j = 0; j < 2; j++) {
        const h = u * (0.62 + seed[j] * 0.74)
        ray(
          x + side * 2.4 * c,
          y,
          z - side * 2.4 * s,
          az,
          0,
          side * (0.17 * j - 0.27 + 0.55 * close - 0.46 * dive),
          side * (12 + 2 * j) * h,
          1.82 * h,
          4 * h,
          params(0.62 * t + j * 0.9, j, 0),
          0.39 * u * (1 - smooth(13.57, 14.51, t)),
        )
      }
  }
  function dawn(t, f, az) {
    if (t < 0 || t > 2.66) return
    const k = arc(t, 0, 0.24, 0.53, 1.64)
    const c = cos(az),
      s = sin(az)
    // The last stroke releases the little birds hidden in the illuminated initials.
    const unfurl = 1 - (1 - clamp(t / 0.71)) ** 4
    const settle = 1 - smooth(1.42, 2.46, t)
    const w = (7.9 + 0.63 * unfurl) * unfurl * settle
    if (w > 0.001) {
      sun(
        -f.ox - 27.5 * s,
        1.08 + 9.6 * smooth(0, 1.35, t),
        -f.oz - 27.5 * c,
        az,
        0,
        -0.32 * (1 - unfurl),
        w,
        w,
        w,
        pearl,
      )
      const n = mobile ? 8 : 12
      for (const side of sides)
        for (let j = 0; j < n; j++) {
          const index = j / (n - 1)
          const open = 1 - (1 - clamp((t - index * 0.12) / 0.73)) ** 4
          const u = open * settle
          const length = (17.3 + 6 * sin(PI * index) + 3 * index) * u
          const angle = side * (1.24 - (1.31 - 0.9 * index) * open + 0.041 * sin(t * 3 + j * 0.59))
          fan(
            -f.ox - 14.71 * s + side * 2 * c,
            0.38,
            -f.oz - 14.71 * c - side * 2 * s,
            az,
            -0.23,
            angle,
            side * length,
            (mobile ? 2.42 : 1.91) * u,
            3.44 * u,
            params(t, index, 0),
            settle,
          )
        }
    }
    const n = mobile ? 4 : 7
    for (let j = 0; j < n; j++) {
      const age = clamp((t - 0.17 * seed[92 + j]) / 2.35)
      const u = (j % 2 ? -1 : 1) * (4.3 + seed[j] * 15.21) * age + 1.61 * sin(age * 5 + j * 1.67)
      const v = -7.82 + age * (9.6 + seed[48 + j] * 13.46)
      const w = sin(PI * age) * (0.2 + 0.32 * seed[24 + j])
      bird(
        u * c + v * s - f.ox,
        3 + age * (7.3 + 9.9 * seed[20 + j]),
        v * c - u * s - f.oz,
        az + 0.036 * u,
        -0.59,
        0.38 * sin(j + 0.91 * t),
        w,
        t * 8 + j,
        0.02,
        flock,
      )
    }
    for (const side of sides)
      for (let j = 0; j < 3; j++) {
        const a = 0.37 * j + 0.1
        const w = (0.61 + 0.59 * seed[j]) * (0.41 + smooth(0, 0.59, t))
        ray(
          -f.ox - 6 * s,
          1.13,
          -f.oz - 6 * c,
          az,
          0,
          side * a,
          side * 17 * w,
          2.6 * w,
          5.34 * w,
          params(1.36 * t + j, j, 0),
          k * (0.21 + 0.14 * seed[81 + j]),
        )
      }
  }
  return (a, f, boss, cam) => {
    const t = a.t,
      tail = a.landingAt,
      end = tail ? 1 - smooth(tail + 0.19, a.length, t) : 1
    const az = cam.yaw
    world(f, t, az, end)
    if (!tail) write(boss, t, a.yaw)
    if (t >= 0.71 && t < 4.14) {
      const l = smooth(1.47, 3.46, t)
      const u = arc(t, 0.71, 1.35, 3.06, 4.14)
      const w = (0.058 + 0.79 * l) * u,
        b = boss.book
      const x = b.x + 0.083 * cos(az) + (3.7 * sin(l * 4.6) * cos(az) - 6.17 * sin(az)) * l
      const z = b.z + (-3.7 * sin(l * 4.6) * sin(az) - 6.17 * cos(az)) * l
      bird(
        x,
        b.y + 0.128 + 0.068 * u + 4.11 * l,
        z,
        az + 0.3 + 2.76 * l,
        -0.32,
        0.16 + 0.31 * sin(6 * l),
        w,
        t * 6.74,
        0.12,
      )
    }
    for (let i = 0; i < a.marks.length; i++) {
      if (tail && i !== a.fired - 1) continue
      const m = a.marks[i]
      print(m, i, t - m.at, f, cam)
    }
    if (!tail || a.fired >= 5) culmination(a, f, t, az, cam.reduced)
    dawn(t - a.beats[5] - 0.36, f, az)
  }
}
