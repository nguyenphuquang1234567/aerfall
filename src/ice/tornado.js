import { Vector3 } from 'three'
import { TAU } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { shatterAt, travel, touchdown, passes } from './gale'
import { stormGlass } from './stormGlass'
import { vortex } from './vortex'

const { PI, cos, sin, max, min, exp, sqrt, atan2, hypot } = Math

export function tornadoFx(ctx, kit, mist) {
  const plume = new Vector3()
  const { spark, noise, gem, boss, pipe } = ctx
  const air = vortex(ctx),
    ice = stormGlass(ctx, air.cloud)
  const N = air.segments
  // Two continuous threads first wind up from the planted foot, gathering
  // at the moving wrists. The upward gust then starts at each palm.
  function cast(f, t) {
    const coil = gate(t, 0.22, 0.77, 1.8, 2.38),
      lift = gate(t, 1.79, 2.24, 2.62, 3.38)
    if (coil + lift <= 0) return
    for (let j = 0; j < 2; j++) {
      const hand = j ? boss.left : boss.right
      const theta = atan2(hand.x, hand.z)
      const reach = hypot(hand.x, hand.z)
      if (coil > 0)
        for (let i = 0; i <= N; i++) {
          const u = i / N,
            tail = 1 - u
          const angle = theta - tail * (3.22 + 3.83 * s(0.38, 1.53, t))
          const r = reach + sin(PI * u) * (0.54 + 0.16 * sin(7 * u - t * 3)) + 0.19 * tail
          const x = f.ox + r * sin(angle),
            y = 0.059 * tail + hand.y * u,
            z = f.oz + r * cos(angle)
          const w = 0.127 * coil * (0.33 + sin(PI * u))
          air.point(
            i,
            u,
            x,
            y,
            z,
            w * 0.42 * sin(angle),
            w,
            -w * 0.39 * cos(angle),
            coil * s(0, 0.27, u),
            -j - 0.12,
          )
          const k = 3020 + i * 4 + j * 541
          const fleck = coil * (0.23 + 0.77 * sin(PI * u)) * (0.41 + 0.59 * cos(t * 9 + i) ** 4)
          spark(
            x + 0.13 * (noise[k] - 0.5),
            y + 0.24 * (noise[k + 1] - 0.5),
            z + 0.12 * (noise[k + 2] - 0.5),
            0.009 + 0.026 * noise[k + 3],
            2,
            0,
            fleck,
            angle,
          )
        }
      if (lift > 0)
        for (let i = 0; i <= N; i++) {
          const u = i / N,
            a = theta + u * u * (1.2 + 4.33 * lift)
          const r = reach + u * (1.11 + 1.33 * u)
          const w = (0.22 + 0.95 * u) * lift
          air.point(
            i,
            u,
            f.ox + r * sin(a),
            hand.y + u * (2 + 5.37 * lift),
            f.oz + r * cos(a),
            w * sin(a + 0.37),
            w * u,
            w * cos(a + 0.37),
            lift * (1 - s(0.36, 1, u)),
            -j - 0.39,
          )
        }
      spark(f.ox + hand.x, hand.y, f.oz + hand.z, 0.16 + 0.17 * lift, 2, 0, coil * 0.28 + lift * 0.45)
      spark(f.ox + hand.x, hand.y, f.oz + hand.z, 0.53, 1, 0.08, 0.58 * lift, t)
    }
  }

  // Lift scalloped sheets out of the moving front. The near edge rises
  // faster than the roots and the loose tips overtake the frozen lip.
  function wisps(f, turn, dx, dz, grow, scale, life) {
    const count = pipe.touch ? 10 : 18
    for (let j = 0; j < count; j++) {
      const k = 80 * j,
        low = j % 4 === 0
      const age = (noise[k] + turn * (0.34 + noise[k + 1] * 0.15)) % 1
      const power = life * gate(age, 0, 0.19, 0.69, 1)
      const phase = 0.25 * j + 0.14 * noise[k + 2] + 0.295 * turn
      const bank = 0.21 + 0.24 * noise[k + 4]
      for (let i = 0; i <= N; i++) {
        const u = i / N
        const h = low ? 0.007 + 0.045 * u * u + 0.012 * age : 0.04 + 0.87 * age + bank * (u - 0.55)
        const coil = low ? u * 0.58 + 0.31 * age : (7.26 * h - 1.57 * h * h) * 0.25 + 0.36 * age
        const a = TAU * (phase + coil)
        const loose = sin(PI * u)
        const swell = 0.24 * sin(3 * a + 6 * age) + 0.19 * cos(4 * a - 4 * age)
        const lift = low ? (1 - u) * (1.56 + 1.17 * noise[k + 8]) : 0.46 + 1.45 * noise[k + 8] * u * u
        const r = scale * (1.99 + 0.66 * exp(-14 * max(0, h)) + 1.19 * h + 2.83 * h ** 3 + lift + swell)
        const height = h * (2.51 + 10.69 * grow)
        const y = height + (0.058 + 0.29 * h) * sin(1.4 * a + u * 8)
        const w =
          (0.44 + 0.57 * noise[k + 11]) * (0.33 + 0.74 * loose) * (1 + 0.18 * sin(16 * u + age * 7))
        const b = w * (low ? 0.95 : 0.24 + 0.37 * sin(a + age * 4))
        const alpha = power * loose * gate(h, -0.006, 0.036, 0.72, 0.98) * (0.79 + 0.38 * noise[k + 2])
        const tilt = h * (0.54 + 0.46 * h)
        air.point(
          i,
          u,
          f.ox + dx * tilt + r * sin(a),
          y,
          f.oz + dz * tilt + r * cos(a),
          b * sin(a),
          w * (low ? 0.24 : 1),
          b * cos(a),
          alpha,
          j * 0.69,
        )
      }
    }
  }

  // Lift the powder at the outer edge of the ice, then entrain it.
  // The plume underneath the airborne queen casts a moving footprint.
  function powder(f, t, turn, life, budget, burst) {
    for (let j = 0; j < 62 * budget; j++) {
      const k = 4050 + 7 * j
      const u = (noise[k] + turn * (0.54 + 0.47 * noise[k + 1])) % 1
      const angle = TAU * (noise[k + 3] + 0.47 * turn + 0.19 * u)
      const radius = 2.12 + (1 - u) * (1.08 + noise[k + 4] * 1.84) + burst * 4
      const w = life * sin(PI * u)
      plume.set(
        f.ox + radius * sin(angle),
        0.075 + 0.79 * u * u + 0.21 * noise[k + 5] + burst * 1.4,
        f.oz + radius * cos(angle),
      )
      mist.shed(
        plume,
        0.72 + 0.98 * noise[k + 2],
        u + 0.33 * t,
        w * (0.065 + 0.14 * noise[k + 6]),
        0.14 * sin(angle),
        noise[k + 1],
      )
    }
  }
  // At fracture, the same strip buffer trails the chips flying out
  // of the shell. Sample the parabola backwards from each moving head.
  function splinters(f, age, budget) {
    const count = pipe.touch ? 10 : 20
    for (let j = 0; j < count; j++) {
      const k = 5550 + j * 9
      const flight = age - 0.089 * noise[k]
      const life = gate(flight, 0, 0.072, 0.31, 0.63 + 0.43 * noise[k + 1])
      if (life <= 0) continue
      const a = (TAU * (j + 0.64 * noise[k + 2])) / count
      const v = 9.1 + 12.2 * noise[k + 3],
        vy = -6.83 + 20.1 * noise[k + 4]
      const sx = sin(a),
        cz = cos(a),
        side = 1.72 + 3.1 * noise[k + 5]
      const wind = 0.18 + 0.26 * noise[k + 6]
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          dt = max(0, flight - wind * (1 - u))
        const r = 0.46 + dt * v
        const x = f.ox + sx * r + cz * dt * side,
          z = f.oz + cz * r - sx * dt * side
        const y = 5.84 + dt * (vy - 6.3 * dt)
        const w = (0.095 + 0.38 * noise[k + 7]) * (1.22 - 0.79 * u)
        const weight = life * s(0, 0.13, dt) * s(0.1, 1, y)
        air.point(i, u, x, y, z, cz * w, 0.78 * w, -sx * w, weight * u * 0.83, -j - 0.57)
        if (i === N && weight > 0) {
          const size = (0.052 + 0.117 * noise[k + 8]) * sqrt(weight)
          gem(x, y, z, size, size * 2.25, size * 0.74, a + 4 * flight, a, flight * 9, 0xb7eaff)
          spark(x, y, z, size * 3.2, 2, 0, weight * 0.77, a)
          plume.set(x, y, z)
          mist.shed(plume, 0.64 + 1.49 * flight, flight, weight * 0.22 * budget, a, noise[k])
        }
      }
    }
  }

  // Ice dust has angular momentum. Sample every trajectory at the instant
  // the wall breaks, then release along the tangent with gravity.
  function snow(f, t, turn, dx, dz, life, scale, budget) {
    const age = max(0, t - shatterAt)
    const n = Math.floor(590 * budget)
    for (let j = 0; j < n; j++) {
      const k = 1000 + j * 8
      const h = (noise[k] + (0.16 + 0.23 * noise[k + 1]) * turn) % 1
      const a = TAU * (noise[k + 2] + turn * (0.72 + 0.34 * noise[k + 3]) + 0.13 * h)
      const w = sin(PI * h) * life * (1 - s(0.47, 1.25 + noise[k + 2], age))
      const r = scale * (1.42 + 1.73 * h + 2.93 * h ** 4 + 0.22 * sin(2 * a) + noise[k + 4] * 1.26)
      const push = age * (2.33 + noise[k + 5] * 6.41),
        drift = age * (1.05 + 3.62 * noise[k + 3])
      const x = f.ox + dx * h + sin(a) * (r + push) + cos(a) * drift
      const z = f.oz + dz * h + cos(a) * (r + push) - sin(a) * drift
      const y = 0.083 + h * 10.4 + age * (2.38 + noise[k + 4] * 4.23 - 6.8 * age)
      if (y < 0 || w < 0.001) continue
      const size = (0.012 + (0.05 + 0.064 * s(0, 0.31, age)) * noise[k + 6] ** 4) * sqrt(w)
      if (j % 3 === 0 || age > 0) {
        const length = size * (1.72 + noise[k + 7] * 2.43)
        gem(
          x,
          y,
          z,
          size,
          length,
          0.53 * size,
          a + age * 6,
          a,
          1.21 + noise[k + 5] + age * 8,
          j % 4 ? 0xa6edff : 0x407dca,
        )
      }
      if (j % 3 !== 0)
        spark(
          x,
          y,
          z,
          size * (j % 7 ? 1.47 : 3.1),
          j % 7 ? 2 : 1,
          0.04,
          w * (0.28 + 0.48 * sin(t * 9 + j) ** 4),
          a,
        )
    }
  }

  function tracks(a, t) {
    // The wake stays on the lake, even if she has already turned back.
    for (let j = 0; j < a.spots.length; j++) {
      const m = a.spots[j]
      if (m.launch === undefined || t < m.launch || t > m.time + 1.28) continue
      const l = travel(m, t)
      const n = pipe.touch ? 11 : 19
      for (let i = 0; i < n; i++) {
        const u = i / n
        const d = travel(m, m.launch + u * (m.time - m.launch))
        if (d >= l) break
        const age = t - m.launch - u * (m.time - m.launch)
        const life = gate(age, 0, 0.14, 0.27, 0.96)
        const k = 200 + j * 91 + 4 * i
        const side = (i % 2 ? 1 : -1) * (m.w - 0.53 + 0.65 * noise[k])
        const x = m.fromX + m.s * d + side * m.c,
          z = m.fromZ + m.c * d - side * m.s
        if (hypot(x, z) > 13.5) continue
        spark(x, 0.21, z, 1.32, 0, 0, 0.18 * life, m.yaw + i)
        if (life > 0 && i % 3 !== 0)
          kit.rime(
            x,
            z,
            (0.24 + 0.87 * noise[k + 2]) * min(1, m.h * 0.5),
            m.yaw + side,
            noise[k + 1],
            life,
            0.31,
            6,
          )
      }
      const stop = t - m.time
      if (stop >= 0 && m.i >= (a.clearedBeats || 0))
        ctx.shatter(m.x + m.h * m.s, 0.17, m.z + m.h * m.c, stop, 1.48, 0, 760 + j * 350, true)
    }
  }

  function armour(a, f, t, turn, budget) {
    if (t < 10.13 || t > shatterAt + a.finalHold + 0.58) return
    const age = max(0, t - shatterAt)
    const start = (a.run?.yaw ?? f.yaw) + PI / 6
    const spin = 4.7 * (1 - s(10.13, 11.42, t))
    // Six pairs turn out of the wall, aligning with the actual red axes.
    for (let i = 0; i < 12; i++) {
      const high = i >= 6,
        theta = start + (i * PI) / 3 - spin * (high ? 0.83 : 1)
      const u = s(10.18 + (i % 3) * 0.07, 10.91 + (high ? 0.12 : 0), t)
      const life = u * (1 - s(0.28, 0.91, age))
      const radius = (high ? 6.01 : 4.74) * u + age * (high ? 11.1 : 8.46)
      const y =
        (high ? 7.72 : 5.01) + 0.66 * cos(theta * 2 + turn) - age * (high ? 1 : 6.62) - 8 * age ** 2
      const pitch = (high ? 0.27 : 0.12) - age * 1.64
      if (life > 0 && y > 0)
        kit.blade(
          f.ox + sin(theta) * radius,
          y,
          f.oz + cos(theta) * radius,
          sin(theta),
          pitch,
          cos(theta),
          u * (high ? 3.61 : 2.83),
          0.85,
          theta + t,
          life,
          0.64,
          noise[i + 373],
        )
    }
    const line = a.spots[passes]
    if (line) kit.burst(a, line, t - shatterAt, budget)
  }

  function update(a, f, budget, reduced) {
    air.reset()
    if (a?.id !== 'palace') return ice(null, f)
    const t = a.t,
      run = a.run
    const age = t - shatterAt
    const grow = s(2.02, 3.09, t)
    const life = gate(t, 2.06, 2.83, 11.53, 11.94)
    const turn = (reduced ? 0.39 : 0.68) * (min(t, shatterAt) - 0.67 * s(10.09, 11.53, t))
    const lag = run ? max(-4.9, travel(run, t - 0.14) - travel(run, t)) : 0
    const dx = run ? lag * run.s : 0,
      dz = run ? lag * run.c : 0
    const burst = s(-0.04, 0.42, age)
    const coil = gate(t, 11.09, 11.43, 11.5, 11.65)
    const scale = (0.47 + 0.53 * grow) * (1 - 0.17 * coil + 0.06 * sin(t * 3.4) * (1 - s(10, 10.8, t)))
    const freeze = s(10.18, 10.96, t)
    air.draw(f.ox, f.oz, turn, dx, dz, grow, scale, life * (0.99 - 0.41 * freeze), burst)
    cast(f, t)
    if (life > 0) {
      if (age < 0)
        wisps(f, turn, dx, dz, grow, scale, life * (1 - 0.32 * freeze) * (1 - s(-0.17, 0, age)))
      powder(f, t, turn, life, budget, burst)
      ctx.wake(f.ox, 0.68, f.oz, life * (0.33 + max(0, -lag) * 0.09))
    }
    // Low dust rolls up off the ice. Larger faceted flakes turn through
    // the air at a slower speed than the driving sheets of powder.
    if (t > 2.18 && t < 13.2) {
      for (let i = 0; i < 8; i++) {
        const k = 300 + i * 48
        const u = (noise[k] + (0.21 + 0.12 * noise[k + 1]) * turn) % 1
        const h = 0.17 + 0.61 * u
        const phase = TAU * (noise[k + 2] + turn * 0.57)
        const fade = gate(t, 2.48, 3.41, 10.18, 10.46) + gate(t, 11.58, 11.93, 12.63, 13.18)
        const dt = max(0, age)
        const r = 2.36 + 3.04 * h * h + 4.36 * dt
        const x = f.ox + dx * h + r * sin(phase),
          z = f.oz + dz * h + r * cos(phase)
        const y = h * 10.81 + dt * (1.23 - 3.79 * dt)
        const w = fade * s(0, 0.12, u) * (1 - s(0.84, 1, u))
        if (w > 0.001 && y > 0)
          kit.flake(
            x,
            y,
            z,
            phase,
            1.3 * t + i,
            0.32 * sin(t + i),
            (0.45 + 0.47 * noise[k + 7]) * w,
            1,
            0.88,
          )
      }
    }
    if (t > 2.05 && t < 13.88) snow(f, t, turn, dx, dz, s(2.05, 3.02, t), scale, budget)
    ice(a, f, turn)
    if (age > -0.095 && age < 0.33 && !reduced && (a.clearedBeats || 0) < 5)
      pipe.focusImpact(0, 5.47, 0, age, 0.91, false)
    tracks(a, t)
    armour(a, f, t, turn, budget)
    if (age >= 0 && age < 1.31) {
      splinters(f, age, budget)
      const strength = (reduced ? 0.38 : 1) * exp(-6.5 * age)
      spark(f.ox, 5.92, f.oz, 4.74, 2, 0, 0.93 * strength)
      spark(f.ox, 5.92, f.oz, 9.1, 3, 0, 0.91 * strength, 0.05)
      ctx.shatter(f.ox, 5.36, f.oz, age, 3.36, 0, 2866)
    }
    const land = t - touchdown
    if (land >= 0) ctx.shatter(f.ox, 0.04, f.oz, land, 1.21, 0, 1091, true)
    const seal = gate(t, 13.51, 13.99, 14.62, 14.98)
    if (seal > 0) {
      const x = f.ox - sin(f.yaw) * 1.41,
        z = f.oz - cos(f.yaw) * 1.41
      spark(x, 1.91, z, 3.41, 2, 0, 0.17 * seal)
    }
    air.flush()
  }
  update.dispose = air.dispose
  return update
}
