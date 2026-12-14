import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, TAU, sin, cos, surface, rng } from './mesh'
import { stream } from './stream'
import { lerp, clamp, smooth } from './combat'
import { makeBasilisk } from './basilisk'
export const venom = [0x13092e, 0x43b021, 0xeaff65]
const jade = [0x0b1632, 0x00ae82, 0xb5ff56],
  orchid = [0x230738, 0xc00a65, 0xffb8db]
const pi = Math.PI,
  sine = (x) => Math.max(0, sin(pi * clamp(x))),
  ease = (x) => 1 - (1 - clamp(x)) ** 3
const env = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))

// The main stem and its staggered hooked spurs grow as a single draw.
function tendril() {
  const center = (u) => [
    0.253 * sin(u * 5.23) * u,
    0.92 * u + 0.103 * sin(u * 3.65),
    0.27 * sin(4.98 * u + 0.59) * u,
  ]
  const parts = [
    surface(45, 12, (u, v) => {
      const [x, y, z] = center(u)
      const a = TAU * v + 3.1 * u,
        w = 0.094 * (1 - u) ** 0.544 * (1 + 0.117 * cos(a * 5 - 11 * u))
      return [x + w * cos(a), y, z + w * sin(a)]
    }),
  ]
  for (let i = 0; i < 11; i++) {
    const l = 0.08 + i * 0.079,
      az = i * 2.4
    const [x, y, z] = center(l)
    parts.push(
      surface(9, 8, (u, v) => {
        const a = TAU * v,
          r = (0.056 + 0.112 * u) * (1 - 0.49 * l),
          w = 0.052 * (1 - u) ** 0.71 * (1 - 0.47 * l)
        return [
          x + r * cos(az) + w * cos(a),
          y + 0.089 * u * u + w * sin(a),
          z + r * sin(az) + w * cos(a) * sin(az),
        ]
      }),
    )
  }
  return mergeGeometries(parts)
}

export function makeViridiaFX({ make, put, hero, world, glow, wave, waveGeo, gem }) {
  const basilisk = makeBasilisk(world)
  const mobile = matchMedia('(pointer:coarse)').matches
  const rand = rng(1495)
  const seeds = Array.from({ length: 180 }, () => [rand(), rand(), rand(), rand(), rand()])
  const dew = surface(15, 14, (u, v) => {
    const a = TAU * v,
      r = sine(u) ** 0.625 * (1.37 - 0.87 * u) * (1 + 0.063 * sin(a * 3 + 8 * u))
    return [r * cos(a) + 0.097 * u * u, u - 0.417, r * sin(a)]
  })
  const leaf = surface(19, 8, (u, v) => {
    const s = 2 * v - 1,
      w = sine(u) ** 0.687 * (0.607 + 0.721 * u) * (1 + 0.108 * sin(25 * u))
    return [
      s * w + 0.284 * u * u,
      u,
      0.32 * s * s * w + 0.211 * (1 - Math.abs(s)) * w - 0.47 * u ** 3 + 0.11 * sin(8 * u) * s,
    ]
  })
  const pool = make(
    surface(144, 23, (u, v) => {
      const a = u * TAU,
        r = v * (1 + 0.055 * sin(7 * a + 0.56 * v) + 0.021 * cos(16 * a - 2 * v))
      return [cos(a) * r, 0.025 + 0.025 * (1 + sin(6 * a - 3 * v)) * v * v, sin(a) * r]
    }),
    21,
    jade,
    0,
    1,
  )
  const cloud = surface(26, 7, (u, v) => {
    const d = (v - 0.5) * sine(u) ** 0.72,
      a = 3.48 * u + 0.65 * d
    return [
      (0.32 + 0.71 * u + 0.35 * d) * cos(a),
      u + 0.061 * sin(7 * u) + d * 0.37,
      (0.23 + 0.41 * u + d * 0.49) * sin(a),
    ]
  })
  const flare = make(
    surface(256, 22, (u, v) => {
      const a = TAU * u,
        stem = 0.5 + 0.5 * sin(a * 13 + sin(5 * a) + v * 1.417)
      const jet = stem ** 3 * (0.67 + 0.34 * cos(7 * a))
      const r = 0.29 + 0.6 * v + 0.097 * sin(16 * a + 0.7 * v) + 0.18 * v * v * jet
      return [r * cos(a), 0.016 + v * v * (0.21 + 0.79 * jet + 0.08 * sin(31 * a)), r * sin(a)]
    }),
    25,
    venom,
    0,
    6,
  )
  const coil = make(tendril(), 22, [0x23092b, 0x68376f, 0xbaff3f], mobile ? 11 : 16, 5)
  const leaves = make(leaf, 23, orchid, mobile ? 44 : 82, 9)
  const haze = make(cloud, 24, jade, mobile ? 9 : 17, 4)
  const motes = make(gem, 3, venom, mobile ? 67 : 140, 12)
  const drops = make(dew, 19, venom, mobile ? 32 : 66, 11)
  const pods = make(dew, 19, venom, 5, 10)
  const bud = make(leaf, 23, orchid, 22, 8)
  const waves = [0, 1, 2].map(() => make(waveGeo, 4, jade, 0, 3))
  const jets = [venom, orchid, jade, venom].map((pal, i) => stream(make, pal, 6 + i, 54, 20))
  const origin = hero.viridia.point
  const anchors = Array.from({ length: 4 }, () => new V())
  const here = new V(),
    delta = new V(),
    old = new V()
  let previous = null,
    previousTime = 0
  function garden(t, r, h, alpha, phase) {
    pool.scale.set(r, 1, r)
    pool.rotation.y = 0.22 * t
    pool.on(0.95 * alpha, phase, 0.76)
    for (let i = 0; i < haze.count; i++) {
      const [a, b, c] = seeds[i],
        theta = i * 2.4 + t * 0.42,
        breathe = 0.58 + 0.41 * cos(3 * t + a * 9.37)
      const x = r * (0.165 + 0.641 * b)
      put(
        haze,
        i,
        x * cos(theta),
        0.04,
        x * sin(theta),
        0.17 * cos(theta),
        1,
        0.17 * sin(theta),
        r * (0.24 + 0.24 * b),
        h * (0.38 + 0.92 * breathe + 0.62 * c),
        r * 0.38,
        theta + 2 * a + t * 0.71,
      )
    }
    haze.on(alpha * 0.84, t, 0.61)
  }
  function thicket(t, alpha, r, h, lift) {
    for (let i = 0; i < coil.count; i++) {
      const [a, b, c] = seeds[i],
        theta = i * 2.4 + t * 0.176,
        rad = r * (0.589 + 0.41 * b)
      const rise = lift(a, b, i)
      const length = rise * (0.69 + 0.43 * c)
      const sw = 0.31 * sin(2.41 * t + a * 7.23)
      const angle = theta + sw
      put(
        coil,
        i,
        rad * cos(theta),
        -0.16,
        rad * sin(theta),
        -0.328 * cos(angle),
        1,
        -0.328 * sin(angle),
        length * h * 0.55,
        length * h,
        length * h * 0.55,
        theta + sw * 1.82,
      )
    }
    coil.on(alpha, t)
  }
  function petals(t, alpha, radius, h, spin, center, scale) {
    for (let i = 0; i < leaves.count; i++) {
      const [a, b, c, d, e] = seeds[i],
        f = (a + t * (0.42 + 0.26 * e)) % 1,
        az = TAU * b + spin * (t * 0.86 + 1.63 * f)
      const r = radius * (0.39 + 0.72 * c) * (0.591 + 0.52 * f)
      const w = scale * (0.49 + 0.46 * d) * sine(f) ** 0.54
      put(
        leaves,
        i,
        center.x + cos(az) * r,
        center.y + h * f + sin(t * 4 + 7 * a) * 0.153,
        center.z + sin(az) * r,
        -sin(az),
        0.74 * sin(e * 12 + 6 * t),
        cos(az),
        0.113 * w,
        0.368 * w,
        0.157 * w,
        12 * e + t * 7.4,
      )
    }
    leaves.on(alpha, t)
  }
  function fly(t, alpha, from, radius, h, n, pulse = 0) {
    for (let i = 0; i < n.count; i++) {
      const [a, b, c, d, e] = seeds[i + 29],
        u = (b + t * (0.846 + 0.46 * d)) % 1,
        az = a * TAU + 0.5 * u + t * 0.8
      const r = radius * (0.676 + 0.474 * c) * (0.81 + 0.218 * sin(4 * u + a * 12))
      const w = (n === motes ? 0.014 : 0.049) * (0.32 + 0.93 * e) * sine(u) ** 0.461 * (1 + pulse)
      put(
        n,
        i,
        from.x + cos(az) * r,
        from.y + u * h + 0.113 * sin(8 * t + a * 7),
        from.z + sin(az) * r,
        -0.594 * sin(az),
        1,
        0.594 * cos(az),
        w,
        w * (n === motes ? 3.48 : 2.62),
        w,
        i,
      )
    }
    n.on(alpha, t, 1.12)
  }
  function splash(age, duration, radius, h, palette) {
    const f = age / duration
    if (f <= 0 || f >= 1) return
    const r = radius * (0.19 + 0.81 * ease(f))
    flare.scale.set(r, h * sine(f ** 0.616), r)
    flare.rotation.y = 1.057 * f
    flare.palette(palette)
    flare.on(env(f, 0, 0.1, 0.53, 1), f)
  }
  function burst(age, duration, r, h) {
    const f = age / duration
    if (f <= 0 || f >= 1) return
    for (const batch of [leaves, drops, motes]) {
      const isLeaf = batch === leaves,
        spark = batch === motes
      for (let i = 0; i < batch.count; i++) {
        const [a, b, c, d, e] = seeds[i + (isLeaf ? 0 : spark ? 23 : 72)]
        const u = clamp((f - a * 0.111) * (1.03 + 0.511 * b)),
          angle = c * TAU + 0.47 * u
        const radius = r * (0.288 + 0.84 * e) * ease(u)
        const y = h * (0.19 + 0.981 * d) * 4 * u * (1 - u) + 0.526 - 1.02 * u
        const w = (spark ? 0.032 : isLeaf ? 0.182 : 0.133) * (0.51 + 0.61 * b) * sine(u) ** 0.31
        put(
          batch,
          i,
          radius * cos(angle),
          y,
          radius * sin(angle),
          cos(angle),
          1.7 - 3.4 * u,
          sin(angle),
          w,
          w * (spark ? 6.87 : isLeaf ? 3.45 : 2.86),
          w,
          i + u * 12,
        )
      }
      batch.on(1 - smooth(0.69, 1, f), f, 1.32)
    }
  }
  const ground = new V(0, 0.08, 0)
  return (g) => {
    const a = g.action?.viridia && g.action.id !== 'dash' ? g.action : null
    const id = a?.id,
      t = a?.t || 0,
      time = g.time,
      v = g.venom
    const ult = id === 'r',
      e = id === 'e',
      f = id === 'f',
      q = id === 'q'
    basilisk(ult ? t : 0, a?.dir)
    const pulse = 1 - smooth(0.013, 0.387, time - v.lastPulse)
    const well = smooth(0, 0.547, v.wellUntil - time)
    if (v.stacks && (!ult || t > 1.063)) {
      const strength = 0.42 + (0.58 * v.stacks) / 6
      fly(time, 0.82 * strength, ground, 0.671 + 0.141 * pulse, 1.674, drops, 0.45 * pulse)
      if (pulse > 0.006) wave(waves[2], time - v.lastPulse, 0.381, 1.05 + 0.136 * v.stacks, 0.32, jade)
      if (well && !e && !ult) garden(time, 2.19, 0.991, well * 0.78, pulse)
    }
    if (a !== previous || t < previousTime) {
      previousTime = 0
      previous = a
      old.copy(origin)
    }
    if (!a) return
    const m = g.moves[id],
      D = a.dir,
      fx = sin(D),
      fz = cos(D)
    const power = env(t, 0.02, 0.176, m.cancel - 0.14, m.length)
    glow.position.copy(origin)
    glow.color.set(0xc0ff44)
    glow.intensity = power * (ult ? 1.37 : 1.02)
    if (!ult || t < 1.066) fly(time, power * 0.67, origin, 0.326, 0.394, motes, ult ? -0.54 : -0.23)
    // Sample the jewel socket at release, even if a display frame straddles
    // the cue. Projectiles remain independent of later movement or a spin.
    let count = 0
    for (let i = 0; i < m.launch.length; i++) {
      const start = m.launch[i],
        end = m.hit[i],
        source = anchors[i]
      if (t >= start && previousTime < start)
        source.lerpVectors(old, origin, clamp((start - previousTime) / (t - previousTime)))
      const vis = env(t, start, start + 0.045, end, end + 0.22)
      if (vis < 0.005) continue
      const side = id === 'b' || i % 2 ? -1 : 1
      const u = clamp((t - start) / (end - start))
      const path = (s, p) => {
        const bend = sine(s),
          theta = (f ? 2.17 : q ? 1.26 : 0.63) * pi * s + 0.51 * i
        const x = bend * side * (q ? 1.23 + 0.884 * cos(theta) : f ? 2.161 * cos(theta) : 0.677)
        const y =
          bend *
          (q ? 0.588 + 0.846 * sin(theta) : f ? 1.07 * sin(theta) + 0.37 : id === 'c' ? 1.39 : 0.491)
        return p.set(
          (1 - s) * source.x + fz * x,
          (1 - s) * source.y + 1.19 * s + y,
          (1 - s) * source.z - fx * x,
        )
      }
      const wide = (f && i === 3) || id === 'c'
      const w = vis * (wide ? 0.308 : q ? 0.208 : f ? 0.153 : 0.121)
      jets[i](path, clamp((t - end) / 0.232), u, w, vis, 1, side * t)
      path(u, here)
      path(Math.max(0, u - 0.057), delta).sub(here)
      put(pods, count++, here.x, here.y, here.z, delta.x, delta.y, delta.z, w, w * 2.911, w, t * 8 + i)
    }
    pods.count = count
    if (count) pods.on(1, t)
    if (q || id === 'c') {
      const fin = m.hit.at(-1)
      splash(t - fin, 0.447, 1.536, 1.167, venom)
      wave(waves[0], t - fin, 0.49, 2.216, 0.331, venom)
    }
    if (e) {
      const strength = env(t, 0.083, 0.481, 1.519, 1.862)
      garden(
        time,
        2.22 * ease((t - 0.081) / 0.465),
        1.01 + strength * 1.61,
        env(t, 0.087, 0.415, 1.511, 1.895) * 0.22 + 0.78 * well,
        ((t + 0.053) * 2.53) % 1,
      )
      thicket(time, strength, 2.729, 3.431, (a, b, i) =>
        env(t, 0.191 + 0.234 * a + 0.214 * (i % 3), 0.518 + 0.343 * (i % 3), 1.334 + a * 0.17, 1.812),
      )
      petals(t, strength, 2.34, 3.124, 1, ground, 1)
      m.hit.forEach((at, i) =>
        wave(waves[i], t - at, 0.506, 2.77 + 0.389 * i, 0.426 + 0.177 * i, i === 1 ? orchid : jade),
      )
      splash(t - 1.23, 0.574, 3.528, 1.874, jade)
    }
    if (f) {
      const w = env(t, 0.103, 0.398, 1.247, 1.739)
      here.set(g.x, 0.017 + (g.field?.elevation ?? 0), g.z)
      petals(t, w, 1.417, 3.21, -1, here, 0.866)
      bud.count = 22
      for (let i = 0; i < bud.count; i++) {
        const [a, b, c] = seeds[i],
          az = i * 2.4 - 6.7 * t,
          x = cos(az),
          z = sin(az)
        const s = w * (0.67 + 0.51 * b)
        put(
          bud,
          i,
          g.x + 0.21 * x,
          origin.y - 0.162 + a * 0.187,
          g.z + 0.21 * z,
          x,
          0.258 + 0.446 * sin(t * 7 + c * 3),
          z,
          s * 0.197,
          s * 1.527,
          s * 0.435,
          t * 2.7 + i,
        )
      }
      bud.on(w * 0.947, t)
      wave(waves[0], t - 1.407, 0.637, 4.17, 0.762, orchid)
      splash(t - 1.394, 0.583, 3.547, 2.567, orchid)
      burst(t - 1.412, 0.682, 4.684, 2.751)
    }
    if (ult) {
      if (t < 1.063) {
        // Tight crown keeps the actor's eyes clear in the reverse shot.
        fly(time, 0.67 * env(t, 0.15, 0.379, 0.857, 1.063), origin, 0.313, 0.317, drops, -0.796)
      } else {
        const w = env(t, 1.067, 1.53, 3.417, 4.915),
          draw = smooth(2.686, 3.408, t)
        garden(time, 3.75 + 1.71 * smooth(3.41, 4.11, t), 2.16, w, ((t - 1.063) * 1.411) % 1)
        if (t < 3.503) {
          thicket(time, w * 0.91, 3.29, 1.97, (a, b, i) =>
            env(t, 1.066 + 0.26 * b, 1.461 + 0.331 * a, 1.996 + a * 0.34, 2.874),
          )
          fly(time, w, ground, 2.79 + 0.619 * draw, 6.361, motes, 0.61)
          petals(t, w, 3.08 - 0.74 * draw, 5.827, 1, ground, 1.066)
          for (let i = 0; i < 3; i++) {
            const spin = (i * TAU) / 3
            jets[i](
              (s, p) => {
                const a = spin + s * 4.327 + time * 1.637
                const r = (2.6 + 0.72 * sin(2 * s + spin)) * (1 - 0.403 * draw)
                return p.set(r * cos(a), 0.089 + 3.37 * s + s * 0.61 * sin(2 * a - t), r * sin(a))
              },
              0,
              1,
              0.093 + draw * 0.048,
              w * 0.703,
              0.77,
              spin + t,
            )
          }
        }
        wave(waves[0], t - 1.365, 0.91, 4.076, 0.785, jade)
        wave(waves[1], t - 2.13, 0.87, 4.856, 1.325, orchid)
        const impact = t - 3.474,
          force = 1 + (a.spent || 0) * 0.039
        wave(waves[0], impact, 1.32, 6.84 * force, 1.211, venom)
        wave(waves[1], impact - 0.136, 1.13, 5.33, 1.673, orchid)
        splash(impact, 1.079, 5.711 * force, 4.96 * force, jade)
        burst(impact, 1.628, 6.35 * force, 5.111 * force)
        if (impact > 0) {
          // One branching burst per spent stack, emanating from the centre.
          if (a.spent) {
            const u = clamp(impact / 1.062)
            bud.count = a.spent * 3
            for (let i = 0; i < bud.count; i++) {
              const az = (TAU * (i % a.spent)) / a.spent + u * 0.64,
                tier = Math.floor(i / a.spent)
              const x = cos(az),
                z = sin(az),
                l = (0.43 + 0.124 * tier) * sine(u ** 0.52)
              put(
                bud,
                i,
                x * (0.22 + 4.1 * u),
                0.12 + u,
                z * (0.22 + 4.1 * u),
                x,
                0.19 + 0.76 * tier - u,
                z,
                0.58 * l,
                5.97 * l,
                1.965 * l,
                az * 0.77 + u * 2.3,
              )
            }
            bud.on(env(u, 0, 0.147, 0.638, 1) * 0.86, u)
          }
          thicket(t, env(impact, 0.0, 0.153, 0.559, 1.36), 4.36, 4.87, (a, b) =>
            env(impact, 0.102 * b, 0.276 + 0.215 * a, 0.533 + 0.31 * a, 1.403),
          )
        }
      }
    }
    previousTime = t
    old.copy(origin)
  }
}
