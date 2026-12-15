import { TAU } from '../mesh'
import { smooth } from '../combat'
import { rim } from '../rift/duel'
import { gap, front, wave } from './duel'

const { PI, sin, cos, abs, hypot, min, max, sqrt } = Math
const sides = [-1, 1]
const red = [1.67, 0.02, 0.051],
  ivory = [2.11, 1.52, 0.96],
  ice = [0.61, 1.16, 2.18],
  black = [0.077, 0.049, 0.15]
const span = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))

export function night(pool, seeds, mobile, pulse) {
  const { wake, print, braid, breaker, tile, vane, talon, bird, plume, lance } = pool
  const data = [0, 0, 0]
  function paint(a, b, c) {
    data[0] = a
    data[1] = b
    data[2] = c
    return data
  }

  // Project the centre of the arena onto the locked attack axes. At lateral
  // offset u the chord runs from v0 - half to v0 + half. The shader trims
  // the curved end caps, including when the boss stands against a railing.
  function prison(a, f) {
    const yaw = a.yaw,
      c = cos(yaw),
      s = sin(yaw),
      x = a.x - f.ox,
      z = a.z - f.oz
    const u0 = -a.x * c + a.z * s,
      v0 = -a.x * s - a.z * c
    for (let i = 0; i < 2; i++) {
      const age = a.t - a.beats[i],
        width = i ? 2.95 : 0.68
      const power = i ? span(age, -0.65, -0.31, 0.01, 0.27) : span(age, -1.13, -0.57, 0.88, 0.96)
      const flash = span(age, -0.093, -0.002, 0.04, 0.26)
      const hold = i ? span(age, -0.084, -0.005, 0.09, 0.42) : span(age, -0.12, 0, 0.89, 0.96)
      const pull = smooth(-0.29, -0.019, age)
      if (power + hold <= 0) continue
      for (let row = i ? 0 : -1; row <= (i ? 0 : 1); row++) {
        const u = 4.2 * row,
          nearest = max(0, abs(u - u0) - width)
        if (nearest >= rim) continue
        const half = sqrt(rim * rim - nearest * nearest)
        const px = x + c * u + s * v0,
          pz = z - s * u + c * v0
        print(px, 0.047, pz, width, 0.1 + 0.24 * flash, half, yaw, 0, 0, paint(i, age, 0), hold * 0.91)
        const rise = i ? smooth(-0.65, -0.35, age) : smooth(-1.09, -0.23, age)
        const cut = i ? smooth(-0.14, 0.021, age) : 0
        // Pin two pleats at each edge. They scissor shut at the second snap.
        for (const side of sides) {
          const shift = i ? side * (2.38 - 2.22 * cut) : 0
          const w = i ? 0.56 : 0.68
          for (let j = 0; j < 2; j++) {
            const phase = (side > 0 ? PI : 0) + j * 1.48 + row * 0.41
            const tension = i ? 0.08 + 0.72 * pull : 0.61 * flash
            braid(
              px + shift * c,
              0.06,
              pz - shift * s,
              w,
              (0.19 + rise * (1.13 + j * 0.32)) * (1 - 0.63 * cut),
              half,
              yaw,
              0,
              0,
              paint(phase, tension, flash),
              power * (j ? 0.43 : 0.91),
            )
          }
        }
        if (i && hold > 0) {
          for (let j = -2; j <= 2; j++) {
            const shift = j * 1.07
            braid(
              px + shift * c,
              0.04,
              pz - shift * s,
              0.72,
              (0.83 + 0.51 * cos(j)) * hold,
              half,
              yaw,
              0,
              0,
              paint(1.7 * j, 0.22, flash),
              hold,
            )
          }
        }
        if (hold <= 0) continue
        const spacing = i ? 1.32 : 1.94
        for (let j = -9; j <= 9; j++) {
          const v = j * spacing
          if (abs(v) > half - 0.46) continue
          const k = seeds[111 + j + row * 21],
            h = hold * (0.57 + 0.44 * k)
          for (const side of sides) {
            const pos = side * (i ? 1.61 : 0.27)
            const tx = px + c * pos + s * v,
              tz = pz - s * pos + c * v
            const tilt = -0.34 - 0.39 * flash
            vane(
              tx,
              0.036,
              tz,
              i ? 0.61 : 0.225,
              h,
              (i ? 2.11 : 1.32) * h,
              yaw + (j % 2 ? PI : 0),
              tilt - 0.26,
              0,
              paint(side * 0.58, 0, flash),
              hold * 0.91,
            )
          }
        }
      }
      pulse(x, 0.61, z, age, i ? 0.91 : 0.54)
    }
  }

  function eave(a, f, boss, reduced) {
    const age = a.t - a.beats[0],
      yaw = a.yaw,
      x = a.endX - f.ox,
      z = a.endZ - f.oz
    const leap = span(age, -1.07, -0.61, -0.23, 0.026)
    const drop = smooth(-0.37, 0.014, age)
    const burst = span(age, -0.042, 0.006, 0.12, 0.51)
    const heat = 1 - smooth(0, 0.21, age)
    const height = boss.root.position.y
    // The extended primaries travel with the spinning body and tuck before
    // contact. The tip of each falling stroke converges at the landing.
    if (leap > 0) {
      for (const side of sides) {
        for (let j = 0; j < 10; j++) {
          const q = j / 9,
            l = (1.16 + 1.89 * (1 - q)) * (1 - 0.48 * drop)
          vane(
            0,
            height + 1.23,
            0,
            side * 0.34,
            0.77,
            l,
            yaw + side * (1.15 + q * 1.58) + a.t * 3.17 - 0.71,
            -0.42 + 0.82 * q - 0.7 * drop,
            side * 0.5,
            paint(side, 0.97, 0.91),
            leap,
          )
        }
      }
    }
    const streaks = span(age, -0.66, -0.27, -0.044, 0.14)
    if (streaks > 0)
      for (let j = 0; j < 6; j++) {
        const angle = yaw + (TAU * j) / 6 + 2.6 * drop
        const r = (j % 2 ? 1.91 : 3.05) * (0.51 + 0.49 * drop)
        talon(
          x,
          0.09,
          z,
          r,
          (j % 2 ? 5.1 : 7.3) * (1 - 0.84 * smooth(-0.09, 0.14, age)),
          r,
          angle,
          0,
          0,
          paint(1.92, 0, 0),
          streaks,
        )
      }
    if (age < -0.12) return
    pulse(x, 0.33, z, age, 0.88, true)
    const spread = 1 - (1 - smooth(-0.06, 0.091, age)) ** 3
    const imprint = span(age, -0.058, 0, 0.21, 0.48)
    breaker(x, 0.048, z, 1, 0.82 * burst, 1, yaw, 0, 0, paint(0, 3.2, heat), imprint)
    for (let j = 0; j < 10 && burst > 0; j++) {
      const angle = yaw + (TAU * j) / 10 + 0.35 * spread
      const r = (2.63 + 0.54 * seeds[j]) * spread
      const h = (j % 2 ? 1.69 : 3.23) * (0.31 + 0.69 * spread) * (1 - 0.86 * smooth(0.092, 0.48, age))
      talon(x, 0.06, z, r, h, r, angle, 0, 0, paint(-1.06, 0, 0), burst * 0.96)
    }
    for (let j = 0; j < 72 && age >= 0; j += mobile || reduced ? 2 : 1) {
      const theta = j * 2.4,
        p = seeds[j],
        v = seeds[j + 144],
        l = seeds[j + 268]
      const t = min(1, age / (0.41 + 0.51 * p))
      const radius = (1.11 + v * 1.92) * (1 - (1 - t) ** 4)
      const h = 0.064 + 4 * t * (1 - t) * (0.58 + 2.34 * l)
      const size = 0.12 + 0.32 * p
      const px = x + sin(theta) * radius,
        pz = z + cos(theta) * radius
      const fade = 1 - smooth(0.53, 0.94, t)
      if (j % 3 !== 1)
        tile(px, h, pz, size, size, size * 2.27, theta + t * 2, t * 7 + v, t * 4, ice, fade)
      else lance(px, h, pz, 0.031, (0.39 + p) * burst, 0.06, theta, 1.03, 0.21, ivory, fade)
    }
    // Lift staggered courses of broken slate from the crater. The rear
    // course tips up first, the front follows then falls back under gravity.
    for (let j = 0; j < 19; j++) {
      const angle = (TAU * j) / 19 + yaw,
        k = seeds[j + 39]
      const lift = span(age - 0.048 * k, -0.024, 0.14, 0.22, 0.63)
      const r = 1.64 + 0.96 * k
      tile(
        x + r * sin(angle),
        0.025 + (0.28 + 0.51 * k) * lift,
        z + r * cos(angle),
        0.46 * lift,
        0.32 * lift,
        1.44 * lift,
        angle,
        -(0.63 + 0.63 * k) * lift,
        0.22 * sin(j),
        ice,
        lift,
      )
    }
    if (age < 0.29) return
    const r = wave(max(0.39, age)),
      live = smooth(0.29, 0.39, age)
    const count = mobile ? 64 : 110
    breaker(x, 0.051, z, 1, 1.43, 1, yaw, 0, 0, paint(r - 0.64, r + 0.64, 0), live)
    for (let j = 0; j < count; j++) {
      const theta = (j * TAU) / count,
        px = x + r * sin(theta),
        pz = z + r * cos(theta)
      if (hypot(px + f.ox, pz + f.oz) > rim + 0.31) continue
      const k = seeds[j],
        q = sin(j * 2.41 + age * 8)
      const w = min(0.51, (2.62 * r) / count)
      vane(
        px,
        0.081,
        pz,
        w,
        0.34,
        0.69 + 0.85 * k + 0.23 * q,
        theta + 1.74,
        -0.39 - 0.44 * k,
        0,
        paint(0.23, 1, 0.42),
        live * 0.95,
      )
      if (j % 2 === 0) tile(px, 0.44 + 0.33 * q, pz, 0.14, 0.19, 0.36, theta, age * 7, j, ice, live)
    }
  }

  function procession(a, f, boss, reduced) {
    const yaw = a.yaw,
      c = cos(yaw),
      s = sin(yaw),
      x = a.x - f.ox,
      z = a.z - f.oz,
      t = a.t
    const u0 = -a.x * c + a.z * s,
      v0 = -a.x * s - a.z * c
    const last = t - a.beats[3]
    const reveal = span(t, 0.27, 1.34, 1.61, 2.24)
    const cloud = span(t, 0.52, 1.49, 7.62, 8.32)
    const n = mobile || reduced ? 18 : 36
    for (let j = 0; j < n && cloud > 0; j++) {
      const q = j * 2.4 + t * (0.67 + 0.47 * seeds[j]),
        r = 9.6 + seeds[85 + j] * 3.38
      const l = 0.21 + 0.33 * seeds[45 + j]
      bird(
        r * sin(q) - f.ox,
        2.18 + 2 * sin(j + t * 2) + 3.15 * seeds[j + 136],
        r * cos(q) - f.oz,
        l,
        l,
        l,
        q + PI / 2,
        0.18,
        0.6 * sin(t * 4 + j),
        red,
        cloud * 0.86,
      )
    }
    if (reveal > 0)
      for (const side of sides) {
        for (let j = 0; j < 32; j++) {
          const q = (j % 16) / 15,
            layer = j >> 4
          const lift = 0.52 + 1.34 * cos(q * 1.91) - 0.39 * layer
          const shoulder = side * (0.22 + 2.12 * (1 - q)) * reveal
          const spread = smooth(0.32 + 0.24 * q, 1.33 + 0.14 * q, t)
          const size = (5.5 - 2.3 * q - 1.69 * layer) * spread * reveal
          vane(
            x + c * shoulder,
            1.09 + boss.root.position.y + lift * reveal,
            z - s * shoulder,
            side * 0.63,
            1.01,
            size,
            yaw + side * (1.66 + 0.77 * q),
            -0.85 + q * 1.92 - 0.45 * (1 - spread),
            side * 1.21,
            paint(-side, 0.06, -1.14),
            reveal,
          )
        }
      }
    for (let i = 0; i < 3; i++) {
      const age = t - a.beats[i]
      if (age < 0 || age > 1.5) continue
      const v = front(age),
        safe = gap(a, i)
      const live = span(age, 0, 0.116, 1.37, 1.5)
      const spanCount = mobile ? 14 : 20
      for (const side of sides) {
        const edge = safe + side * 2.18
        const length = rim + side * (u0 - edge)
        if (length <= 0) continue
        const centre = edge + side * length * 0.5
        print(
          x + c * centre + s * v,
          0.058,
          z - s * centre + c * v,
          1.04,
          0.41,
          length * 0.5,
          yaw - PI / 2,
          0,
          0,
          paint(2, age, 0),
          0.98,
        )
        for (let layer = 0; layer < 2; layer++) {
          wake(
            x + c * edge + s * v,
            0.13,
            z - s * edge + c * v,
            side * length,
            2.16 + layer * 0.98,
            -1.89 - layer * 1.09,
            yaw,
            0,
            0,
            paint(age * 4 + i * 2 + layer * 1.54, 0, 0),
            live * 0.89,
          )
        }
        // Swept wing: a forward knuckle, long trailing primaries and
        // short coverts. Each pass banks and bends on a different beat.
        for (let j = 0; j < spanCount; j++) {
          const q = j / (spanCount - 1),
            u = edge + side * (0.23 + q * (length - 0.24))
          const b = seeds[j + 64 * i]
          const arc = sin(q * 3.14159)
          const beat = sin(age * 6 + q * 3 + i * 1.91)
          const px = x + c * u + s * v,
            pz = z - s * u + c * v
          const depth = 1 - smooth(rim - 0.42, rim + 1.2, hypot(px + f.ox, pz + f.oz))
          if (depth <= 0) continue
          const size = (1.22 + 4.14 * arc + 1.23 * b) * (0.9 + 0.18 * beat)
          const sweep = yaw + side * (2.98 - 1.04 * q - 0.19 * beat + 0.19 * (b - 0.5))
          const tilt = -0.37 - 0.27 * beat - 0.18 * q
          const alpha = depth * live
          const w = (1.11 * length) / spanCount
          vane(
            px,
            0.21,
            pz,
            side * w,
            1.1,
            size,
            sweep,
            tilt,
            0.28 * side,
            paint(side * (0.92 + b * 0.25), 0.03, 0.64),
            alpha,
          )
          vane(
            px,
            0.26,
            pz,
            side * w,
            0.88,
            size * 0.56,
            sweep - 0.21 * side,
            tilt - 0.38,
            0.25 * side,
            paint(side, 0.12, 0.37),
            alpha,
          )
          if (j % 2 === 0) {
            const l = 0.31 + 0.49 * b
            bird(
              px,
              0.76 + 1.84 * arc + 0.54 * beat + 0.87 * b,
              pz,
              l,
              l,
              l,
              yaw + 0.42 * side,
              -0.26,
              side * 0.49,
              ivory,
              alpha,
            )
          }
          if (!mobile || j % 2 === 0)
            plume(
              px,
              1.16 + 1.69 * b,
              pz,
              0.41,
              0.85,
              0.7,
              yaw,
              -1.23 + beat,
              0.54 * j,
              j % 3 ? black : red,
              alpha,
            )
        }
      }
    }
    // Scatter coverts after the downbeat. The silver refuge stays clear.
    if (last > 0)
      for (let j = 0; j < 96; j += mobile || reduced ? 2 : 1) {
        const side = (mobile || reduced ? j >> 1 : j) % 2 ? 1 : -1
        const k = seeds[j + 321],
          t = min(1, last / (0.58 + 0.6 * k)),
          p = seeds[j + 201]
        if (rim + side * u0 <= 3.43) continue
        const u = side * (3.43 + (rim + side * u0 - 3.43) * p * (0.25 + 0.75 * (1 - (1 - t) ** 3)))
        const v = v0 + (seeds[j + 92] - 0.5) * 26 + 1.73 * t
        const px = x + c * u + s * v,
          pz = z - s * u + c * v
        if (hypot(px + f.ox, pz + f.oz) > rim || t >= 1) continue
        const h = 0.13 + (1.3 + 4.21 * k) * t * (1 - t) * 4
        const size = 0.37 + 0.51 * p
        plume(
          px,
          h,
          pz,
          size,
          size * 1.37,
          size,
          yaw + side * t * 5,
          p * 7 + t * 6,
          j + t * 3,
          j % 5 === 1 ? red : j % 5 === 2 ? ivory : black,
          1 - smooth(0.39, 1, t),
        )
      }
    if (last < -0.99) return
    const wind = span(last, -0.99, -0.41, 0.06, 0.59)
    const slam = smooth(-0.28, 0.01, last)
    const flare = span(last, -0.073, 0.009, 0.14, 0.61)
    const after = span(last, -0.043, 0, 0.12, 0.57)
    for (const side of sides) {
      const width = rim + side * u0 - 2.89
      if (width <= 0) continue
      const mid = side * (2.89 + width * 0.5)
      print(
        x + c * mid + s * v0,
        0.051,
        z - s * mid + c * v0,
        -side * width * 0.5,
        0.32,
        rim,
        yaw,
        0,
        0,
        paint(3, last, 0),
        after,
      )
      const edge = side * (2.89 + 0.23 + width * 0.71 * (1 - smooth(-0.94, -0.13, last)))
      const dist = edge - u0,
        half = sqrt(max(0, rim * rim - dist * dist))
      if (half < 0.01) continue
      const px = x + c * edge + s * v0,
        pz = z - s * edge + c * v0
      pulse(px, 0.87, pz, last, 0.91)
      // Two great wings rise from the perimeter and fold outward on the gong.
      // Trim the shafts to the circular stage at each longitudinal station.
      for (let layer = 0; layer < 2; layer++)
        wake(
          px - s * half,
          0.16,
          pz - c * half,
          half * 2,
          3.54 + layer * 2.22,
          -side * width * (0.5 + layer * 0.4) * slam,
          yaw - PI / 2,
          0,
          0,
          paint(last * 5 + layer * 2, 0, 0),
          wind * 0.95,
        )
      const count = mobile ? 17 : 26
      for (let j = 0; j < count; j++) {
        const q = (j + 0.5) / count,
          v = half * (q * 2 - 1)
        const length = sqrt(max(0, rim * rim - v * v)) - side * dist
        if (length <= 0) continue
        const b = seeds[j + 195],
          rise = sin(q * PI)
        const tilt = -1.29 + 1.11 * slam + 0.14 * cos(11 * q + last * 6) - 0.31 * smooth(0.11, 0.46, last)
        const size = min(4.9 + 5.22 * rise, length / max(0.14, cos(tilt))) * (0.74 + 0.26 * b)
        const turn = yaw + side * (PI * 0.5 + 0.83 * (q - 0.5) + 0.11 * cos(q * 14 + last * 4))
        const tx = px + s * v,
          tz = pz + c * v,
          w = (1.89 * half) / count
        vane(tx, 0.14, tz, side * w, 1.5, size, turn, tilt, 0, paint(side, 0, flare + wind * 0.36), wind)
        vane(
          tx,
          0.26,
          tz,
          side * w * 1.13,
          1.17,
          size * 0.61,
          turn + 0.13 * side,
          tilt - 0.28,
          -side * 0.17,
          paint(side, 0.09, 0.39 * wind),
          wind,
        )
        if (j % 5 === 1)
          lance(tx, 0.24, tz, 0.11, size * 1.26, 0.09, turn, PI * 0.5 + tilt, 0, ivory, flare)
        const lift = smooth(0, 0.72, last)
        const h = 0.61 + lift * (1.46 + b * 4.27)
        const pos = side * (0.56 + lift * length * b)
        if (j % 2 === 1)
          bird(tx + c * pos, h, tz - s * pos, 0.74, 0.73, 0.74, turn, -0.23, side * 0.47, red, after)
        plume(
          tx + c * pos,
          h * 0.71,
          tz - s * pos,
          0.61,
          1.14,
          0.63,
          turn,
          b * 6 + last * 8,
          j,
          black,
          after,
        )
      }
    }
  }
  return { prison, eave, procession }
}
