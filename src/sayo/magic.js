import { night } from './night'
import { scarletKnot } from './knot'
import { omens } from './omens'
import * as T from 'three'
import { TAU, rng } from '../mesh'
import { smooth } from '../combat'
import { holdTime } from './duel'
import { stencil } from './telegraph'
import { ink } from './ink'
const { sin, cos, PI, exp, abs, max, min, hypot, atan2 } = Math
const ember = [2.21, 0.066, 0.039],
  ruby = [0.86, 0.016, 0.064],
  indigo = [0.079, 0.093, 0.231],
  ice = [0.64, 1.34, 2.27],
  pearl = [1.66, 1.89, 2.16],
  copper = [2.12, 0.59, 0.19]
const signs = [-1, 1]
const envelope = (t, start, peak, leave, end) => smooth(start, peak, t) * (1 - smooth(leave, end, t))
export function magic(scene, effects, pipe) {
  const mobile = matchMedia('(pointer:coarse)').matches,
    mark = stencil(scene),
    pool = ink(effects, pipe, mobile)
  const { bird, plume, arc, silk, chip, crest, moon, haze, coil } = pool
  const random = rng(1541),
    seeds = Float32Array.from({ length: 512 }, random)
  const light = mobile ? null : new T.PointLight(0xff5521, 0, 8, 2)
  if (light) scene.add(light)
  const { wings, fall, seam, flash } = omens(pool, pipe, mobile, seeds)
  const { prison, eave, procession } = night(pool, seeds, mobile, pulse)
  const knot = scarletKnot(pool, seeds, mobile, pulse)
  function pulse(x, y, z, t, strength, cold = false) {
    if (t < 0 || t > 0.46) return
    const power = strength * exp(-7 * t)
    pipe.focusImpact(x, y, z, t, power, false)
    if (light && light.intensity < power * 19) {
      light.position.set(x, y + 0.88, z)
      light.color.setHex(cold ? 0x86bdff : 0xff4c2b)
      light.intensity = power * 19
    }
  }
  function breakage(x, y, z, t, scale, color, stone = false) {
    if (t < 0 || t > 1.2) return
    pulse(x, y, z, t, min(1.24, scale * 0.87), color === ice)
    const k = smooth(0, 0.31, t),
      fade = 1 - smooth(0.02, 0.42, t)
    for (let i = 0; i < (mobile ? 16 : 34); i++) {
      const a = i * 2.39,
        r = seeds[i],
        s = seeds[i + 76]
      const flight = t / (0.62 + 0.56 * r),
        l = scale * (0.89 + s * 2.51) * flight ** 0.76
      const h = y + 0.01 + scale * (flight * (1 - flight) * (1.37 + 5.3 * r))
      if (h < 0 || flight >= 1) continue
      const size = scale * (0.12 + 0.41 * r)
      const body = stone && i % 3 === 0
      chip(
        x + l * sin(a),
        h,
        z + l * cos(a),
        size * (body ? 1.6 : 0.4),
        size * (body ? 0.61 : 1.23),
        size,
        a,
        1 + flight * 3.1,
        4.6 * flight,
        body ? indigo : i % 5 ? color : pearl,
        1 - smooth(0.39, 1, flight),
      )
    }
    for (let i = 0; i < 6; i++) {
      const r = scale * (0.48 + k) * (0.48 + seeds[i])
      haze(
        x + r * cos(i),
        y - 0.13,
        z + r * sin(i),
        r * 0.86,
        r,
        r * 0.77,
        i + k,
        0,
        0,
        stone ? indigo : ruby,
        fade * 0.76,
      )
    }
    const r = scale * (0.3 + k * 1.84)
    crest(x, 0.03, z, r, 0.43 * scale * fade, r, t * 0.34, 0, 0, color, fade)
  }
  function cut(x, y, z, yaw, t, r, bank, color) {
    const life = envelope(t, -0.26, -0.022, 0.051, 0.46)
    if (!life) return
    const angle = yaw + 1.83 * (smooth(-0.28, 0.13, t) - 0.73) * Math.sign(bank)
    if (r > 2.12) flash(x + sin(yaw) * r * 0.69, y, z + cos(yaw) * r * 0.69, t, yaw, r * 0.74, color)
    const size = r * (0.31 + 0.69 * smooth(-0.29, 0, t) + 0.12 * smooth(0, 0.41, t))
    arc(x, y, z, size, 1.12 * life, size, angle, 0, bank, color, 0.98 * life)
    arc(
      x,
      y + 0.24,
      z,
      0.96 * size,
      0.37,
      0.96 * size,
      angle - 0.27,
      0.021,
      bank * 0.67,
      indigo,
      life * 0.81,
    )
    arc(
      x,
      y - 0.11,
      z,
      size * 1.04,
      0.16,
      size * 1.04,
      angle + 0.32,
      -0.031,
      bank * 1.08,
      pearl,
      life * 0.48,
    )
    for (let i = 0; i < (mobile ? 11 : 23); i++) {
      const a = angle + (seeds[i] - 0.5) * 3.6,
        l = size * (0.91 + seeds[i + 33] * 0.21)
      plume(
        x + sin(a) * l,
        y + 0.24 + seeds[i + 136] + bank * sin(a - angle) * l,
        z + cos(a) * l,
        0.31,
        0.34,
        0.46,
        a,
        0.22 + t,
        1.1 + seeds[i],
        i % 3 ? ruby : ice,
        life,
      )
    }
  }
  function flock(t, n, r, h, alpha, wind = 0) {
    if (alpha <= 0.002) return
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + t * (0.64 + 0.39 * seeds[i]),
        l = r * (0.49 + 0.66 * seeds[i + 18])
      const s = (0.17 + seeds[i + 33] * 0.37) * (1 + wind)
      bird(
        l * sin(a),
        h + 0.64 * sin(4 * a + t) + seeds[i] * 2.5,
        l * cos(a),
        s,
        s,
        s,
        a + PI / 2,
        0.15 * sin(a),
        0.49 + 0.17 * sin(4 * t + i),
        i % 4 ? ruby : ice,
        alpha,
      )
    }
  }
  return (g, boss, cam) => {
    const f = g.field,
      a = f.cast?.extra ? null : f.cast,
      time = f.clock,
      t = a?.t ?? f.intro
    pool.begin(time, f)
    mark(f)
    if (light) light.intensity = 0
    if (f.state === 'ready' || f.state === 'intro') {
      const close = f.state === 'intro' ? envelope(t, 1.91, 2.34, 4.66, 5.11) : 0
      flock(time, mobile ? 8 : 17, 11, 3.36, 0.94 - 0.77 * close)
      for (let i = 0; i < 23; i++) {
        const u = (time * 0.19 + seeds[i]) % 1,
          x = seeds[67 + i] * 13 - 6.5 + 2.6 * u,
          z = -1.76 - seeds[i + 130] * 6
        plume(
          x,
          6 * (1 - u),
          z,
          0.16,
          0.24,
          0.23,
          i + 2 * u,
          6 * u,
          i * 0.69 + 3 * u,
          i % 4 ? ruby : indigo,
          0.88 * sin(u * PI),
        )
      }
      if (f.state === 'intro') {
        wings(t, 0, 1.53, envelope(t, 4.99, 5.46, 5.69, 6.23), 0.33, 0.33)
        cut(0, 1.48, 0, 0.1, t - 5.62, 2.09, 0.24, ember)
        breakage(0, 0.08, 0, t - 6.71, 1.14, ice, true)
        const p = boss.right
        const swell = envelope(t, 2.39, 2.67, 2.96, 3.36)
        if (swell) coil(p.x, p.y - 0.57, p.z, 0.71, 1.1, 0.71, t * 6, 0, 0.27, ruby, swell * 0.87)
      }
    }
    if (f.flightPlan) {
      const p = f.flightPlan,
        v = p.t
      const w = envelope(v, 0.06, 0.21, 0.5, 0.8),
        r = hypot(p.dx, p.dz)
      const theta = atan2(p.dx, p.dz)
      for (let i = 0; i < 6; i++)
        silk(
          0,
          1.11 + 0.14 * sin(i),
          0,
          0.8,
          0.72,
          -min(r, 6) * w,
          theta + 0.025 * i,
          0,
          i,
          i % 2 ? ruby : indigo,
          0.63 * w,
        )
      breakage(0, 0.09, 0, v - 0.59, 0.57, ice)
    }
    if (f.cast?.id === 'knot' && !cam.reverseAngle && g.action?.id !== 'r')
      knot(f, boss, cam.reduced)
    if (!a || cam.reverseAngle) {
      pool.end()
      return
    }
    const yaw = a.yaw,
      s = sin(yaw),
      c = cos(yaw),
      x = a.x - f.ox,
      z = a.z - f.oz
    const X = (u, v) => x + c * u + s * v,
      Z = (u, v) => z - s * u + c * v
    const d = t - a.beats[0],
      e = t - a.beats[1]
    // Accent at the glove before release. No lingering light on recovery.
    let charge = 0
    for (const b of a.beats) charge = max(charge, envelope(t - b, -0.63, -0.14, -0.04, 0.19))
    if (charge > 0) {
      const p = boss.tip
      coil(p.x, p.y - 0.22, p.z, 0.44, 0.59, 0.44, -time * 9, 0, 0.12, ember, charge)
      for (let j = 0; j < 8; j++) {
        const u = 2.4 * j + time * 5,
          r = 0.07 + 0.26 * (1 - charge)
        chip(
          p.x + sin(u) * r,
          p.y + cos(2 * u) * r,
          p.z + cos(u) * r,
          0.07,
          0.12,
          0.06,
          u,
          2 * u,
          0.71,
          pearl,
          charge,
        )
      }
    }
    if (a.id === 'sever') {
      const k = envelope(d, -0.38, -0.14, 0.09, 0.52)
      const span = a.reach + 1.11
      seam(x, z, yaw, span, d)
      for (let i = 0; i < 3; i++) {
        const u = seeds[i] - 0.5
        silk(
          X(u, 0),
          0.29 + seeds[i + 14],
          Z(u, 0),
          1.66,
          1.34,
          span,
          yaw,
          0,
          i,
          i % 3 ? ruby : pearl,
          0.91 * k,
        )
      }
      cut(0, 1.11, 0, yaw, d, 2.47, 0.27, ember)
      breakage(0, 0.48, 0, d, 0.74, ruby)
      for (const sign of signs) {
        const u = 2.96 * sign,
          w = envelope(e, -0.59, -0.12, 0.04, 0.53)
        const v = span * smooth(-0.12, 0.07, e)
        seam(X(u, span), Z(u, span), yaw + PI, span, e, 0.73)
        moon(
          X(u, span - v),
          0.76,
          Z(u, span - v),
          0.82 * w,
          1.04 * w,
          0.69,
          yaw - PI / 2,
          0,
          sign * 0.46,
          ice,
          w,
        )
        arc(
          X(u, span / 2),
          0.41,
          Z(u, span / 2),
          span * 0.53,
          2.4,
          1.11,
          yaw + (sign * PI) / 2,
          0.08,
          0,
          ember,
          w,
        )
        breakage(X(u, 1), 0.26, Z(u, 1), e, 0.68, ember)
      }
    } else if (a.id === 'rake') {
      cut(x, 0.98, z, yaw, d, 4.3, 0.17, ember)
      cut(x, 1.23, z, yaw + PI, e, 5.1, -0.19, ice)
      breakage(0, 0.42, 0, d, 0.89, ember)
      breakage(0, 0.13, 0, e, 1.21, ice, true)
    } else if (a.id === 'wire') {
      prison(a, f)
    } else if (a.id === 'dive') {
      eave(a, f, boss, cam.reduced)
    } else if (a.id === 'murder') {
      procession(a, f, boss, cam.reduced)
    } else if (a.id === 'silence') {
      for (let i = 0; i < 2; i++) {
        const p = a.marks[i]
        if (!p) continue
        const age = t - a.beats[i]
        if (age > 1.41) continue
        const px = p.x - f.ox,
          pz = p.z - f.oz
        const k = envelope(age, -3.17, -1.42, 0.06, 0.53),
          frozen = envelope(age, -holdTime - 0.16, -holdTime, 0.02, 0.22)
        const drop = smooth(-0.31, 0, age),
          twist = 2.39 * min(age + holdTime, 0) + i * 0.64
        fall(px, pz, age, yaw, !!i)
        for (const sign of signs) {
          const r = 3.21 - (0.46 + 0.86 * frozen) * smooth(-1.21, 0, age)
          coil(px, 0.11, pz, r, 5.24, r, sign * PI * 0.5 + twist, 0, 0, sign > 0 ? ruby : ice, 0.76 * k)
        }
        for (let j = 0; j < (mobile ? 32 : 79); j++) {
          const a = seeds[j] * TAU + twist,
            r = 3.18 + seeds[j + 74] * 1.41
          const y = seeds[j + 126] * 5.28 + 0.3
          chip(
            px + r * sin(a),
            y * (1 - drop),
            pz + r * cos(a),
            0.36,
            0.24 + 0.38 * seeds[j + 21],
            0.32,
            a,
            0.18,
            twist + 0.29,
            j % 4 ? ice : ruby,
            k,
          )
        }
        cut(px, 1.62, pz, yaw, age, 3.3, i ? 0.71 : -0.68, ember)
        breakage(px, 0.13, pz, age, 2.09, ice, true)
        if (age >= 0) {
          const radius = 2.87 + 8.91 * smooth(0, 0.91, age)
          crest(px, 0.035, pz, radius, 0.61, radius, yaw, 0, 0, ruby, 0.67 * (1 - smooth(0, 0.74, age)))
        }
      }
    }
    pool.end()
  }
}
