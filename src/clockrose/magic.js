import * as T from 'three'
import { TAU, rng } from '../mesh'
import { clamp, smooth } from '../combat'
import { bearing, travel, handAngle, footprint } from './garden'
import { workshop } from './materials'
import { stencil } from './telegraph'
const { sin, cos, PI, abs, exp, sqrt, max, min } = Math
const rose = [1.41, 0.041, 0.27],
  blush = [1.58, 0.38, 0.55],
  blue = [0.09, 0.75, 1.51],
  teal = [0.054, 1.26, 1.13],
  ink = [0.32, 0.034, 0.37],
  lilac = [0.63, 0.21, 1.53],
  gold = [1.84, 0.88, 0.14],
  white = [1.76, 1.36, 0.83]
export function magic(scene, effects, pipe) {
  const mobile = matchMedia('(pointer:coarse)').matches,
    mark = stencil(scene)
  const shop = workshop(effects, pipe, mobile),
    { wing, flower, thorn, shard, fleck, ribbon, hand, shell, mist, gear } = shop
  const light = new T.PointLight(0xff8888, 0, 10, 1.71)
  if (!mobile) scene.add(light)
  const random = rng(4392)
  const seeds = Array.from({ length: 200 }, () => [random(), random(), random(), random()])
  // Local times are relative to one impact, in seconds.
  function burst(x, y, z, age, tint, r, n) {
    if (age < 0 || age > 1.44) return
    for (let i = 0; i < n; i += mobile ? 2 : 1) {
      const [a, b, c, e] = seeds[i]
      const u = age / (0.56 + 0.88 * e)
      if (u >= 1) continue
      const d = (0.28 + 0.72 * b) * r * (1 - (1 - u) ** 3)
      const h = (1 - u) * (0.14 + 0.32 * c) * (r > 5 ? 1.76 : 1)
      const q = a * TAU,
        py = (0.2 + r * (0.52 + 0.51 * c)) * 4 * u * (1 - u)
      const emit = i % 3 === 0 ? shard : fleck
      emit(
        x + sin(q) * d,
        y * (1 - u) + py,
        z + cos(q) * d,
        h,
        h * 1.32,
        h,
        q + u * 7,
        u * 8 + c * 3,
        5 * u + b * 5,
        i % 5 === 0 ? white : tint,
        1 - u * u,
      )
    }
    for (let i = 0; i < min(16, n / 3); i += mobile ? 2 : 1) {
      const u = age / (0.72 + 0.65 * seeds[i][0]),
        q = i * 2.4
      if (u >= 1) continue
      const s = (0.1 + r * 0.17) * (0.62 + u)
      mist(
        x + sin(q) * u * r,
        0.047 + 0.39 * u,
        z + cos(q) * u * r,
        s * 1.72,
        s,
        s * 1.43,
        q,
        0,
        0,
        tint,
        0.15 * sin(PI * sqrt(u)),
      )
    }
  }
  function bloom(x, z, d, r, tint, petals, offset) {
    const u = smooth(-0.165, 0.17, d),
      fade = 1 - smooth(0.22, 0.86, d),
      p = smooth(-0.47, 0.012, d)
    if (!p || !fade) return
    for (let i = 0; i < petals; i++) {
      const a = (TAU * i) / petals + offset + u * 0.45
      const q = seeds[i][1],
        h = r * (0.66 + 0.31 * q) * (0.66 + 0.34 * p)
      const bend = 0.52 + u * (1.05 + 0.31 * q) + 0.37 * (1 - fade)
      flower(
        x + sin(a) * r * 0.11,
        0.06,
        z + cos(a) * r * 0.11,
        h * 0.88,
        h,
        h * 0.69,
        a,
        bend,
        0.21,
        p > 0.5 && i % 3 ? tint : blush,
        fade * p,
      )
      if (petals > 11)
        flower(x, 0.05, z, h * 0.59, h * 0.99, h * 0.61, a + 0.17, bend * 0.59, 0.19, rose, fade * p)
    }
  }
  function flowerBed(a, x, z) {
    for (let i = 0; i < 2; i++) {
      const d = a.t - a.beats[i],
        p = smooth(-0.71, -0.018, d),
        unfurl = smooth(-0.09, 0.18, d),
        fade = 1 - smooth(0.18, 0.89, d)
      if (!p || !fade) continue
      const n = i ? 15 : 7
      if (i === 0) bloom(x, z, d, 4.1, rose, 16, 0)
      for (let j = 0; j < n; j++) {
        const q = (j * TAU) / n,
          r = i ? 7.38 : 4.35,
          b = seeds[j][3]
        const px = x + r * sin(q),
          pz = z + r * cos(q)
        if (i) bloom(px, pz, d, 2.84, rose, 10, q)
        const y = 0.31 + unfurl * (2.91 + 1.64 * b)
        thorn(px, 0.02, pz, 1.83, y, 1.68, q, 0.16, -0.15, ink, p * fade)
        thorn(px, 0.02, pz, 1.2, y * 0.82, 1.29, q + PI, 0.21, 0.31, rose, p * fade)
        if (!i) bloom(px, pz, d, 0.87, blush, 7, q)
      }
      burst(x, 0.04, z, d, rose, i ? 9 : 4.6, 98)
    }
  }
  function dial(a, x, z) {
    for (let i = 0; i < 4; i++) {
      const d = a.t - a.beats[i],
        u = smooth(i ? -1.19 : -1.83, -0.34, d),
        hit = smooth(-0.171, 0.012, d),
        fade = 1 - smooth(0.065, 0.68, d)
      if (!u || !fade) continue
      const angle = handAngle(a, i),
        final = i === 3
      const n = final ? 16 : 4
      for (let j = 0; j < n; j++) {
        const q = angle + (j * TAU) / n - (1 - u) * PI * 0.27
        const x0 = x + sin(q) * (final ? 5.43 : 0),
          z0 = z + cos(q) * (final ? 5.43 : 0)
        const height = 0.096 + (1 - hit) * (1.58 + 0.41 * cos(a.t * 4 + j))
        const length = final ? 8.24 : 13.68
        // Rim teeth track the four threatening sectors. Leave the gaps
        // between hands and the safe centre of the last strike unobstructed.
        if (!final || j % 2 === 0) {
          const distance = final ? 9.48 : 9.02
          const spread = (final ? 3.09 : 2.48) * u
          const cx = x + sin(q) * distance,
            cz = z + cos(q) * distance
          const lift = 0.21 + 0.43 * height + 1.4 * (1 - fade)
          gear(cx, lift, cz, spread, 1.87, spread, q, 0.2 * (1 - hit), 0.07 * fade, gold, u * fade)
          if (!final) {
            const size = spread * 0.53
            gear(cx, lift + 0.12, cz, size, 1.71, size, q, 0.37 * (1 - hit), -0.17 * fade, rose, u * fade)
          }
        }
        hand(
          x0,
          height,
          z0,
          final ? 1.13 : 1.79,
          2.25,
          length * u,
          q,
          -0.11 * (1 - hit),
          0,
          final ? gold : rose,
          u * fade,
        )
        for (let s = -1; s <= 1; s += 2) {
          const side = q + s * (final ? 0.072 : 0.403),
            k = final ? 0 : 2.1
          ribbon(
            x0 + k * sin(side),
            height,
            z0 + k * cos(side),
            0.28 + hit * 0.29,
            1,
            (length - k) * u,
            side,
            -0.13 * (1 - hit),
            0,
            gold,
            fade * u * 0.67,
          )
        }
        for (let k = 0; k < (final ? 3 : 8); k++) {
          const p = 2.54 + 1.41 * k,
            w = 0.53 + 0.46 * seeds[j * 6 + k][1]
          const h = hit * (2.2 + 3.1 * w) * fade
          const dir = q + 0.21 * sin(k * 8)
          shard(
            x0 + p * sin(dir),
            0.03,
            z0 + p * cos(dir),
            w * 3.8,
            h,
            w * 3.8,
            dir,
            0.25,
            -0.42 * cos(j * k),
            k % 3 ? gold : rose,
            hit * fade,
          )
        }
      }
      burst(x, 0.13, z, d, gold, final ? 12.6 : 8, final ? 144 : 70)
    }
  }
  function wish(a, x, z) {
    const t = a.t,
      d = t - a.beats[0],
      crack = a.broken
    const unfurl = smooth(0.09, 2.34, t),
      swell = smooth(2.13, 5.78, t),
      collapse = crack ? smooth(0, 0.42, d) : smooth(-0.46, 0.049, d)
    const stay = (1 - collapse) * unfurl,
      h = 3.1 + 1.75 * stay
    const q = a.yaw,
      c = cos(q),
      s = sin(q),
      tint = crack ? teal : rose
    const width = stay * (5.36 + 2.6 * swell)
    // The two opposing rims frame the cocoon. The flower follows the
    // actual break timestamp, even if the player interrupts it early.
    for (let j = 0; j < 2; j++) {
      const radius = (j ? 3.72 : 4.88) * stay
      const depth = 2.32 + 0.47 * j
      gear(
        x - depth * s,
        h - 0.49,
        z - depth * c,
        radius,
        2.42,
        radius,
        q,
        PI * 0.5 - 0.16 + 0.21 * j,
        0.15 * sin(2 * t + j * PI),
        j ? tint : gold,
        stay,
      )
    }
    for (let j = 0; j < 18; j++) {
      const angle = (j * TAU) / 18 + t * 0.31
      const span = stay * (2.49 + swell * 1.7 + 0.26 * sin(t * 3 + j))
      flower(
        x + 1.02 * sin(angle),
        0.06,
        z + 1.02 * cos(angle),
        span * 0.62,
        span,
        span * 0.62,
        angle,
        1.24 + 0.21 * cos(j * PI) + 0.11 * sin(2 * t + j),
        0.18,
        j % 2 ? tint : lilac,
        stay * 0.89,
      )
    }
    bloom(x, z, d, crack ? 4.28 : 8.73, tint, mobile ? 14 : 21, q)
    wing(
      x - s * 1.5,
      h,
      z - c * 1.5,
      width,
      width * 0.56,
      width * 0.51,
      q,
      -0.11,
      0.063 * sin(3 * t),
      lilac,
      stay,
    )
    wing(
      x - s * 1.42,
      h,
      z - c * 1.42,
      width * 0.71,
      width * 0.42,
      width * 0.58,
      q,
      0.06,
      -0.07 * sin(4 * t),
      tint,
      stay * 0.74,
    )
    // Cascades of dew trace chains down the trailing edge of each wing.
    for (let j = 0; j < 14; j++) {
      const side = j % 2 ? 1 : -1,
        u = (j >> 1) / 7,
        offset = side * width * (0.28 + 0.53 * u)
      const px = x + offset * c - 1.37 * s,
        pz = z - offset * s - 1.37 * c
      const len = stay * (1.65 + 1.24 * sin(3.14 * u) + 0.26 * cos(t * 2 + j))
      const py = h + width * (0.55 * u - 0.12)
      ribbon(px, py, pz, 0.056, 0.06, len, q, PI / 2, 0.08 * sin(t + j), gold, stay * 0.57)
      shard(px, py - len - 0.43, pz, 0.48, 0.77, 0.48, q, 0.1, 0.17 * cos(t + j), teal, stay)
    }
    shell(x, 0.032, z, 3.17 * stay, 7.12 * stay, 3.17 * stay, t * 0.21, 0, 0, blue, stay)
    for (let j = 0; j < 12; j++) {
      const v = (j * TAU) / 12 + t * 0.58,
        r = (2.36 + 0.62 * sin(t * 3 + j)) * stay
      const size = stay * (0.6 + 0.38 * seeds[j][0])
      const py = h + 2.9 * cos(v * 3 - t * 0.68)
      shard(
        x + r * sin(v),
        py,
        z + r * cos(v),
        size,
        1.73 * size,
        size,
        v,
        0.33,
        0.41 * sin(t * 2),
        j % 2 ? lilac : teal,
        stay,
      )
      const a0 = v + t * 0.46
      wing(
        x + sin(a0) * r * 3,
        py - 0.34,
        z + cos(a0) * r * 3,
        size * 0.54,
        size * 0.5,
        size * 0.37,
        -a0,
        0.26,
        v,
        blush,
        stay,
      )
    }
    if (d < 0) return
    const u = smooth(0, 0.36, d),
      fade = 1 - smooth(0.41, crack ? 1.41 : 1.99, d)
    const r = u * (crack ? 5.9 : 13.5)
    burst(x, h * 0.76, z, d, crack ? teal : lilac, r, 186)
    for (let j = 0; j < 36; j++) {
      const v = (TAU * j) / 36
      const height = 0.38 + u * (1.81 + seeds[j][0] * 3.38) * fade
      const dist = r * (0.52 + 0.46 * seeds[j][1])
      flower(
        x + dist * sin(v),
        0.024,
        z + dist * cos(v),
        3.51,
        height,
        3.7,
        v,
        0.67 + d * 0.39,
        0.24,
        j % 3 ? tint : lilac,
        u * fade,
      )
      shard(
        x + r * sin(v),
        0.04,
        z + r * cos(v),
        1.74,
        height * 0.75,
        1.74,
        v,
        0.42,
        -0.15,
        crack ? teal : gold,
        fade * u,
      )
    }
    bloom(x, z, d, crack ? 3.1 : 5.1, tint, 24, 0)
  }
  function attack(a, f) {
    const t = a.t,
      x = a.x - f.ox,
      z = a.z - f.oz,
      q = a.yaw
    if (a.id === 'briar') flowerBed(a, x, z)
    if (a.id === 'dial') dial(a, x, z)
    if (a.id === 'cocoon') wish(a, x, z)
    if (a.id === 'lunge') {
      const age = t - a.beats[0],
        u = smooth(-0.34, 0.0, age),
        fade = 1 - smooth(0.054, 0.64, age)
      const l = a.reach * u
      hand(x, 1.08, z, 0.63, 1.41, l, q, 0.02, 0, rose, fade * u)
      for (let j = -1; j <= 1; j += 2) {
        ribbon(
          x + j * 0.69 * cos(q),
          0.89,
          z - j * 0.69 * sin(q),
          1.54,
          2.77,
          l,
          q,
          0.026,
          j * 1.21,
          rose,
          u * fade * 0.81,
        )
        for (let i = 0; i < 13; i++) {
          const k = (i + 0.5) / 13,
            d = l * k,
            h = 0.33 + sin(k * PI)
          const w = j * (0.32 + 0.86 * u)
          flower(
            x + d * sin(q) + w * cos(q),
            0.12,
            z + d * cos(q) - w * sin(q),
            0.77,
            h,
            1,
            q,
            0.59,
            -j * 1.17,
            gold,
            fade * u,
          )
        }
      }
      burst(0, 1, 0, age, blush, 3.71, 54)
    }
    if (a.id === 'flock')
      for (let i = 0; i < 2; i++) {
        const age = t - a.beats[i],
          u = smooth(-0.63, -0.11, age),
          fade = 1 - smooth(1.48, 1.68, age)
        if (!u || !fade) continue
        for (let j = -2; j <= 2; j++) {
          const theta = bearing(a, i, j),
            s = sin(theta),
            c = cos(theta)
          const r = max(0.47, travel(age)),
            h = 0.94 + 0.17 * cos(t * 5 + j) + (1 - smooth(-0.27, 0.0, age)) * (1 + 0.48 * sin(j * 2))
          const px = x + s * r,
            pz = z + c * r
          wing(
            px,
            h,
            pz,
            0.92,
            0.71,
            0.86,
            theta,
            0.11,
            0.31 * sin(6 * t + j),
            i ? lilac : rose,
            u * fade,
          )
          const tail = max(0.01, min(3.83, r - 0.32))
          ribbon(
            px - tail * s,
            h,
            pz - tail * c,
            0.58,
            1,
            tail,
            theta,
            0.05,
            0.17 * j,
            i ? blue : blush,
            u * fade * 0.71,
          )
          for (let k = 1; k < 4; k++) {
            const v = theta + 0.31 * sin(k * 1.77 + t) * min(0.5, 1 / r)
            wing(
              x + sin(v) * (r - 0.22 * k),
              h + 0.14 * k,
              z + cos(v) * (r - 0.22 * k),
              0.27,
              0.26,
              0.23,
              theta,
              0.22,
              k * 1.37,
              i ? teal : gold,
              u * fade,
            )
          }
        }
      }
    if (a.id === 'echo')
      for (let i = 0; i < 5; i++) {
        const p = footprint(a, i)
        if (!p) continue
        const px = p.x - f.ox,
          pz = p.z - f.oz,
          d = t - a.beats[i],
          u = smooth(-0.15, 0.054, d),
          fade = 1 - smooth(0.13, 0.52, d)
        for (let j = 0; j < 7; j++) {
          const v = (TAU * j) / 7,
            r = 1.36 + 0.29 * cos(v * 3)
          shard(
            px + sin(v) * r,
            0.05,
            pz + cos(v) * r,
            1.32,
            0.37 + u * (1.77 + 1.26 * seeds[j][2]),
            1.54,
            v,
            0.41,
            0.19,
            lilac,
            fade,
          )
        }
        const h = 0.74 + 0.14 * cos(t * 6 + i) + u * 0.71
        wing(px, h, pz, 0.55 + u, 0.48 + u, 0.4, q, 0, 0.17 * sin(t), teal, fade)
        burst(px, 0.37, pz, d, blue, 2.5, 24)
      }
  }
  return (g, b, cam) => {
    const f = g.field,
      clock = f.clock,
      a = g.action?.id === 'r' || f.cast?.extra ? null : f.cast
    shop.begin(clock)
    light.intensity = 0
    mark(f, a)
    for (let i = 0; i < 64; i++) {
      const [j, k, l, n] = seeds[i],
        u = (n + clock * 0.073) % 1
      const size = 0.05 + 0.118 * l
      fleck(
        (j - 0.5) * 28 + sin(clock + i),
        0.11 + u * 8,
        (k - 0.5) * 28 + 0.62 * cos(clock + j),
        size,
        size,
        size,
        l + clock,
        clock * 0.55 + i,
        clock + l * 6,
        i % 3 ? blush : gold,
        sin(PI * u) * 0.77,
      )
    }
    if (a) {
      attack(a, f)
      let charge = 0
      for (let i = 0; i < a.beats.length; i++) {
        const d = a.t - a.beats[i]
        if (!a.broken) charge = max(charge, smooth(-0.85, -0.16, d) * (1 - smooth(-0.12, 0.018, d)))
        if (d < -0.129 || d > 0.53) continue
        const p = a.id === 'echo' ? footprint(a, i) : null
        const x = p ? p.x - f.ox : 0,
          z = p ? p.z - f.oz : 0
        pipe.focusImpact(x, 0.71, z, d, a.ultimate ? 0.82 : 0.51, false)
        light.position.set(x, 1.66, z)
        light.intensity = (a.ultimate ? 15 : 6) * exp(-abs(d) * 9)
        light.color.set(a.id === 'echo' || a.broken ? 0x79eaff : 0xff5987)
      }
      for (let i = 0; i < 24; i++) {
        const p = i % 3 === 0 ? b.left : i % 3 === 1 ? b.tip : b.jewel
        const u = (clock * 1.79 + seeds[i][0]) % 1,
          r = 0.043 + u * u * 0.86,
          theta = i * 2.39 + 4 * u
        const size = 0.126 + 0.19 * u
        fleck(
          p.x + sin(theta) * r,
          p.y + u * (seeds[i][3] - 0.5),
          p.z + cos(theta) * r,
          size,
          size,
          size,
          theta,
          0.47,
          -1.3,
          i % 3 ? gold : blush,
          charge * (1 - u),
        )
      }
    } else if (f.state === 'intro' || f.state === 'ready') {
      const t = f.intro,
        spin = smooth(4.74, 5.6, t) * (1 - smooth(6.01, 7.4, t))
      for (let i = 0; i < 10; i++) {
        const a0 = (TAU * i) / 10 + 0.38 * clock + spin * 2.42,
          r = 2.03 + seeds[i][1] + 2 * spin
        if (cos(a0) > 0.04 && f.intro < 5.1) continue
        wing(
          r * sin(a0),
          1.42 + sin(a0 * 3 + clock) * 0.89 + spin * 0.7,
          r * cos(a0),
          0.19,
          0.15,
          0.17,
          a0 + 0.84,
          0.28,
          i + clock * 0.49,
          i % 3 ? blush : teal,
          (1 - smooth(6.89, 8, t)) * 0.85,
        )
      }
      if (spin) burst(0, 0.04, 0, t - 5.04, blush, 5, 94)
    } else if (f.flightPlan) {
      burst(
        -f.flightPlan.dx * smooth(0.19, 0.82, f.flightPlan.t),
        0.035,
        -f.flightPlan.dz * smooth(0.19, 0.82, f.flightPlan.t),
        f.flightPlan.t - 0.19,
        rose,
        2.12,
        29,
      )
    } else if (f.state === 'won') burst(0, 1.44, 0, f.result - 0.45, teal, 3.74, 89)
    shop.end()
  }
}
