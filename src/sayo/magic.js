import { omens } from './omens'
import * as T from 'three'
import { TAU, rng } from '../mesh'
import { smooth } from '../combat'
import { gap, front, wave, holdTime } from './duel'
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
    pool.begin(time)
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
      const rise = envelope(t, 0.49, 1.39, 2.32, 2.71)
      for (const u of [-4.2, 0, 4.2]) {
        const hook = envelope(d, -0.39, -0.036, 0.41, 1.11)
        for (let j = -3; j <= 3; j++) {
          const v = j * 4.2
          for (const side of signs) {
            pool.veil(
              X(u, v),
              1.35 * hook,
              Z(u, v),
              side * 1.04,
              side * 1.71 * hook,
              4.21,
              yaw,
              0,
              0.42 * side,
              side > 0 ? ruby : ice,
              hook * 0.93,
            )
            pool.feather(
              X(u, v),
              0.04,
              Z(u, v),
              side * 0.44,
              hook * (2.12 + 0.46 * cos(v + time)),
              0.37,
              yaw,
              side * 0.17,
              side * 0.39,
              side > 0 ? ember : ice,
              hook,
            )
          }
        }
        for (let j = 0; j < 2; j++) {
          const q = u + 0.29 * cos(j * 2.4 + time * 4)
          silk(
            X(q, -26),
            0.13 + rise * (0.19 + 0.28 * j),
            Z(q, -26),
            1.68,
            1.19,
            52,
            yaw,
            0,
            j * 0.21,
            j === 1 ? ice : ember,
            rise,
          )
        }
        for (let j = -3; j <= 3; j++) {
          const v = j * 3.7
          const h = rise * (1.59 + 0.41 * cos(j + t * 5))
          chip(X(u, v), 0, Z(u, v), 0.89, h, 0.81, yaw, t * 0.14, 0, indigo, rise)
          moon(X(u, v), h, Z(u, v), 0.224, 0.32, 0.29, yaw, 0, j + t * 4, ember, rise)
        }
      }
      const k = envelope(e, -0.54, -0.09, 0.032, 0.33)
      for (const sign of signs) {
        const u = sign * (3.03 - 2.96 * smooth(-0.16, 0.01, e))
        for (let j = 0; j < 7; j++)
          silk(
            X(u, -26),
            j * 0.27 + 0.1,
            Z(u, -26),
            2.91,
            1.28,
            52,
            yaw,
            0.006 * sin(j),
            0,
            j % 4 ? ruby : pearl,
            k,
          )
      }
      breakage(x, 0.19, z, d, 0.83, ruby)
      breakage(x, 0.06, z, e, 1.74, ember, true)
      for (let i = -2; i <= 2; i++)
        flash(X(0, i * 4.21), 1.26, Z(0, i * 4.21), e - 0.01 * abs(i), yaw, 2.41, ember)
    } else if (a.id === 'dive') {
      const px = a.endX - f.ox,
        pz = a.endZ - f.oz
      const lift = envelope(t, 0.34, 0.81, 1.42, 1.93)
      for (const sign of signs) {
        coil(
          0,
          boss.root.position.y - 0.21,
          0,
          1.59,
          2.42,
          1.59,
          t * 9 + (sign * PI) / 2,
          0,
          0.36 * sign,
          sign > 0 ? ruby : ice,
          lift,
        )
        moon(
          px,
          0.04 + max(0, -d) * 3.17,
          pz,
          1.59,
          2.4,
          1.8,
          yaw + PI / 2,
          0.31,
          sign * 1.34,
          ice,
          lift * 0.78,
        )
      }
      const descent = envelope(d, -0.71, -0.28, -0.064, 0.038)
      for (let i = 0; i < 3; i++) {
        const height = 0.4 + (1 - smooth(-0.43, 0.03, d)) * (0.47 + 0.83 * i)
        const radius = 2.95 - 0.67 * i
        pool.halo(
          px,
          height,
          pz,
          radius,
          1.29,
          radius,
          yaw + 1.87 * i + 7 * d,
          0.28,
          0.2,
          i === 1 ? indigo : ice,
          descent,
        )
      }
      const burst = envelope(d, -0.09, 0.059, 0.26, 0.78)
      for (let i = 0; i < (mobile ? 15 : 25); i++) {
        const theta = i * 2.4,
          r = (1.51 + seeds[i] * 1.15) * smooth(-0.054, 0.26, d)
        pool.flame(
          px + sin(theta) * r,
          0.03,
          pz + cos(theta) * r,
          0.34,
          burst * (1.99 + seeds[i + 53] * 2.53),
          0.51,
          theta,
          0.27 + 0.68 * seeds[i],
          0.16 * sin(theta),
          i % 5 ? indigo : ice,
          burst,
        )
      }
      flash(px, 0.53, pz, d, yaw, 4.2, ice)
      breakage(px, 0.02, pz, d, 1.72, ice, true)
      if (d > 0.21) {
        const r = wave(max(0.39, d)),
          q = smooth(0.21, 0.4, d)
        crest(px, 0.027, pz, r, 1.29 * q, r, time * 0.54, 0, 0, ice, q)
        crest(px, 0.027, pz, r - 0.62, 0.79 * q, r - 0.62, -time, 0, 0, pearl, q * 0.71)
        for (let i = 0; i < (mobile ? 14 : 25); i++) {
          const a = i * 2.4,
            s = seeds[i + 171]
          pool.flame(
            px + r * sin(a),
            0.04,
            pz + r * cos(a),
            0.21 + s * 0.32,
            q * (0.56 + 1.86 * s),
            0.35,
            a,
            -0.39 - 0.29 * s,
            0.36 * cos(i + d * 3),
            ice,
            0.91 * q,
          )
        }
        for (let j = 0; j < 39; j++) {
          const angle = j * 2.4,
            h = 0.11 + seeds[j]
          chip(
            px + r * sin(angle),
            h,
            pz + r * cos(angle),
            0.18,
            0.37,
            0.34,
            angle,
            0.87 + d,
            0,
            pearl,
            q,
          )
        }
      }
    } else if (a.id === 'murder') {
      const finale = t - 8.16,
        k = envelope(t, 0.27, 1.42, 7.81, 8.57)
      flock(time, mobile ? 12 : 24, 6.85, 3.33, k * 0.96, 0.22)
      for (const sign of signs) {
        const size = 3.5 + sin(time)
        coil(
          0,
          0.17,
          0,
          size,
          5.72,
          size,
          time * 2.8 + (sign * PI) / 2,
          0,
          0.13,
          sign > 0 ? ruby : indigo,
          0.81 * k,
        )
      }
      const reveal = envelope(t, 0.33, 1.32, 1.83, 2.67)
      const final = envelope(t, 6.43, 7.41, 7.87, 8.26)
      wings(
        t,
        yaw,
        1.27 + boss.root.position.y,
        reveal + final,
        -0.77 + 0.71 * smooth(0.62, 1.37, t) - 0.82 * smooth(1.75, 2.26, t) + 1.54 * final,
        1.01 + 0.32 * final,
      )
      for (const side of signs) {
        const climb = envelope(t, 0.29, 1.24, 1.82, 2.59)
        const l = side * (3.12 + 0.48 * sin(t * 3))
        pool.veil(
          X(l, 0),
          0.11,
          Z(l, 0),
          1.23,
          1.86,
          climb * 7.13,
          yaw,
          -1.53,
          -side * 0.27,
          ember,
          climb,
        )
        flash(X(side * 3.34, 0), 1.22, Z(side * 3.34, 0), finale, yaw, 4.44, ember)
      }
      for (let i = 0; i < 3; i++) {
        const age = t - a.beats[i],
          clear = gap(a, i)
        if (age < -0.42 || age > 1.6) continue
        const v = front(max(0, age)),
          w = envelope(age, -0.42, 0, 1.35, 1.61)
        for (const sign of signs) {
          const edge = clear + sign * 2.18
          const height = 0.52 + 0.57 * sin(age * 4)
          for (let j = 0; j < 3; j++) {
            const theta = yaw + sign * PI * 0.5
            pool.veil(
              X(edge, v - 0.2 - j * 0.43),
              height + j * 0.63,
              Z(edge, v - 0.2 - j * 0.43),
              1.31,
              2.91,
              14.8,
              theta,
              -0.03,
              sign * (-0.52 + 0.28 * j),
              j === 0 ? ember : j === 1 ? indigo : ruby,
              w * 0.92,
            )
          }
          for (let j = 0; j < 18; j++) {
            const u = edge + sign * (0.68 + j * 0.75 + 0.24 * sin(7 * age + j))
            const size = 0.33 + seeds[j] * 0.38
            pool.feather(
              X(u, v + 0.44 * cos(time * 4 + j)),
              0.17,
              Z(u, v + 0.44 * cos(time * 4 + j)),
              sign * size,
              1.17 + seeds[j] * 3.62,
              size,
              yaw,
              -0.89 - 0.51 * seeds[j] + 0.28 * sin(j + t * 7),
              sign * (0.23 + 0.42 * sin(j * 2.31)),
              j % 4 ? indigo : ember,
              w,
            )
          }
          const n = mobile ? 12 : 23
          for (let j = 0; j < n; j++) {
            const u = edge + sign * (0.55 + (j / n) * 13.9),
              h = 0.37 + seeds[j] * 2.54
            const l = 0.48 + 0.84 * seeds[j + 107],
              q = v + 1.6 * seeds[j + 49] - 0.89
            bird(
              X(u, q),
              h,
              Z(u, q),
              l,
              l,
              l,
              yaw,
              0.18 * sin(time * 8 + j),
              0.56 * cos(j + time * 5),
              j % 3 ? ember : ice,
              w,
            )
            plume(X(u, q - 1.14), h, Z(u, q - 1.14), 0.48, 0.82, 0.54, yaw, -1.2, 3 * j, indigo, w)
          }
          for (let j = 0; j < 6; j++) {
            const u = edge + sign * (1.3 + 2.42 * j)
            haze(X(u, v), 0.02, Z(u, v), 1.53, 3.64, 1.3, yaw, 0, 0, indigo, w * 0.98)
          }
          moon(X(edge, v), 1.23, Z(edge, v), 0.63, 1.29, 0.78, yaw, 0, sign > 0 ? 0 : PI, ice, w)
        }
      }
      const close = envelope(finale, -0.99, -0.39, 0.09, 0.67)
      for (const sign of signs) {
        const u = sign * (13.61 - 10.72 * smooth(-0.68, 0, finale))
        for (let j = 0; j < 24; j++) {
          const v = seeds[j + 82] * 26 - 13
          bird(
            X(u + sign * seeds[j], v),
            0.59 + seeds[j + 12] * 2.75,
            Z(u + sign * seeds[j], v),
            0.76,
            0.84,
            0.76,
            yaw - (sign * PI) / 2,
            -0.31,
            j * 0.37,
            ember,
            close,
          )
        }
        for (let j = -2; j <= 2; j++) {
          const v = j * 4.25
          coil(X(u, v), 0.16, Z(u, v), 2.28, 4.27, 2.28, sign * time * 5, 0.17, 0, ruby, close)
          breakage(X(sign * 3.39, v), 0.08, Z(sign * 3.39, v), finale, 0.88, ember, true)
        }
      }
      const up = envelope(finale, -0.02, 0.073, 0.22, 0.86)
      for (const sign of signs)
        for (let j = 0; j < 17; j++) {
          const v = -12 + j * 1.52,
            u = sign * (3.21 + 0.98 * seeds[j])
          pool.flame(
            X(u, v),
            0.1,
            Z(u, v),
            0.62,
            up * (2.3 + seeds[j + 21] * 4.8),
            0.52,
            yaw,
            0.18,
            -sign * (0.43 + seeds[j]),
            j % 4 ? ruby : ice,
            up,
          )
        }
      breakage(0, 0.06, 0, finale, 1.76, ice)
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
