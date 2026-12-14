import { stream } from './stream'
import * as T from 'three'
import { V, TAU, sin, cos, surface, rng } from './mesh'
import { clamp, lerp, smooth } from './combat'
import { koiGeometry, makeKoi } from './koi'

export const ocean = [0x072058, 0x009cce, 0x9fffee]
const jade = [0x062477, 0x02c7b4, 0xdcfff7],
  amber = [0xcd3613, 0xfc9222, 0xfff6a1]
const pi = Math.PI,
  rise = (u) => 1 - (1 - clamp(u)) ** 3
const env = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const sine = (u) => Math.max(0, sin(pi * clamp(u)))

export function makeTideFX({ make, put, world, hero, wave, waveGeo, gem, gold, glow }) {
  const mobile = matchMedia('(pointer: coarse)').matches
  const rand = rng(72861)
  const seeds = Array.from({ length: 235 }, () => [rand(), rand(), rand(), rand(), rand()])
  const origin = hero.tide.point
  const pool = make(
    surface(112, 21, (u, v) => {
      const a = TAU * u,
        r = v * (1 + 0.035 * sin(13 * a) + 0.042 * cos(7 * a))
      return [r * cos(a), 0.026 + 0.021 * v * sin(11 * a + v * 6), r * sin(a)]
    }),
    12,
    ocean,
    0,
    1,
  )
  // A crown of scalloped, rolling tongues of spray with torn tips.
  const foamGeo = surface(240, 20, (u, v) => {
    const a = TAU * u,
      b = 12 * a
    const rim = 0.5 + 0.5 * cos(b + 0.5 * sin(5 * a))
    const jet = rim ** 3,
      teeth = 0.17 * sin(7 * a) + 0.103 * cos(19 * a) + 0.052 * sin(51 * a)
    const theta = a - 0.25 * v + 0.08 * v * sin(b)
    const r = 0.095 + 0.82 * v + 0.26 * jet * v ** 3 + teeth * v * 0.39
    const h = v * (1.19 - 0.98 * v + 0.43 * jet + teeth + 0.22 * sin(11 * a - 1.86 * v))
    return [r * cos(theta), h, r * sin(theta)]
  })
  const splash = make(foamGeo, 11, ocean, 0, 5)
  const coilGeo = surface(97, 16, (u, v) => {
    const a = 3.92 * v + 1.96 * u,
      r = 0.74 - 0.64 * v + 0.13 * sin(3.9 * u)
    const bend = 0.084 * sin(17 * u + v * 6) + 0.044 * sin(33 * u)
    return [
      cos(a) * r + bend,
      u * (0.69 + 0.32 * sin(v * pi) + 0.106 * cos(v * 12.7) + 0.038 * cos(v * 23)),
      sin(a) * r + 0.058 * sin(7 * u),
    ]
  })
  const spout = make(coilGeo, 11, jade, 6, 4)
  const dropGeo = surface(12, 8, (u, v) => {
    const r = Math.pow(sine(u), 0.63) * (1.46 - u)
    return [r * cos(v * TAU) + 0.18 * u * u, u - 0.52, r * sin(v * TAU)]
  })
  const drops = make(dropGeo, 13, jade, mobile ? 88 : 172, 11)
  const stars = make(gem, 3, gold, mobile ? 35 : 72, 10)
  const gathering = make(dropGeo, 13, ocean, 34, 8)
  const wakes = [
    make(waveGeo, 0, ocean, 0, 3),
    make(waveGeo, 0, jade, 0, 3),
    make(waveGeo, 0, gold, 0, 3),
  ]
  const crest = surface(104, 30, (u, v) => {
    const x = 2 * u - 1,
      edge = 1 - x * x,
      h = sin(pi * u)
    const a = v * 3.83 - 0.61,
      ripple = sin(17 * u - v * 3) + 0.54 * sin(46 * u + v * 3) + 0.33 * cos(64 * u)
    const lip = v ** 3 * (0.12 * ripple + 0.023 * cos(92 * u))
    return [
      x * (1.07 - 0.35 * v) + 0.105 * sin(5 * v) * h,
      (0.47 - 0.48 * cos(a) + lip + 0.15 * v) * (0.21 + 0.76 * h),
      0.57 * sin(a) + edge * 0.27 - 0.25 * lip + 0.08 * sin(11 * u + v),
    ]
  })
  const breakers = [make(crest, 11, ocean, 0, 5), make(crest, 11, jade, 0, 5)]
  const streams = [
    stream(make, ocean, 6),
    stream(make, jade, 7),
    stream(make, amber, 8),
    stream(make, jade, 8),
  ]
  const fishGeo = koiGeometry(),
    spirits = [makeKoi(world, fishGeo, 0), makeKoi(world, fishGeo, 1)]
  const places = [new V(), new V()]
  const sphere = make(dropGeo, 13, jade, 0, 9)
  const spin = new T.Object3D()
  let yaw = 0,
    dx = 0,
    dz = 1,
    sim = 0,
    action = null
  const local = (v, x, y, z) => v.set(dz * x + dx * z, y, dz * z - dx * x)
  function water(level, radius) {
    pool.scale.set(radius, 1, radius)
    pool.rotation.y = 0.18 * sim
    pool.on(level)
  }
  function charge(alpha, scale) {
    if (alpha < 0.01) return
    for (let i = 0; i < gathering.count; i++) {
      const [j, h, b, v] = seeds[i]
      const u = (sim * 1.65 + b) % 1,
        a = TAU * j + u * 2
      const r = (0.28 + scale * (1 - u) ** 2) * (0.74 + 0.45 * v),
        w = 0.021 * sine(u) * (0.35 + h)
      put(
        gathering,
        i,
        origin.x + r * cos(a),
        origin.y + (h - 0.5) * r * 2,
        origin.z + r * sin(a),
        -cos(a),
        0.5 - h,
        -sin(a),
        w,
        w * 3.37,
        w,
        i,
      )
    }
    gathering.on(alpha)
    glow.color.set(0x45fff3)
    glow.position.copy(origin)
    glow.intensity = alpha * 1.88
  }
  // Fans of droplets follow ballistic arcs. A separate, slower layer of
  // gold scales catches the backlight after the impact.
  function spray(age, duration, size, height = 1) {
    const u = age / duration
    if (u < 0 || u >= 1) return
    for (let i = 0; i < drops.count; i++) {
      const [a, b, c, h, k] = seeds[i]
      const t = clamp((u - 0.08 * h) / (1 - 0.32 * k)),
        angle = a * TAU
      const r = (0.19 + t * (1.6 + 2.2 * b)) * size
      const y = 0.12 + (1 - t) * 0.92 + size * height * (0.42 + c * 1.29) * 4 * t * (1 - t)
      const w = (0.012 + 0.035 * k) * size * (1 - t ** 2)
      put(
        drops,
        i,
        r * cos(angle),
        y,
        r * sin(angle),
        cos(angle),
        height * (1.5 - 3 * t),
        sin(angle),
        w,
        w * (2.4 + 6 * (1 - t) ** 3),
        w,
        i,
      )
    }
    drops.on(1 - smooth(0.62, 1, u))
  }
  function flecks(t, strength, radius, lift) {
    if (strength <= 0) return
    for (let i = 0; i < stars.count; i++) {
      const [a, b, c, j, h] = seeds[i + 55],
        age = (t * 0.68 + b) % 1
      const r = radius * (0.3 + 0.7 * c),
        theta = TAU * a + age
      const y = 0.12 + age * (lift + h),
        w = (0.01 + j * 0.021) * sine(age)
      put(
        stars,
        i,
        r * cos(theta),
        y,
        r * sin(theta),
        -0.14 * sin(theta),
        1,
        0.22 * cos(theta),
        w,
        w * (1.4 + j * 4),
        w * 0.58,
        t * 5 + i,
      )
    }
    stars.on(strength)
  }
  function burst(t, duration, size, height) {
    const u = t / duration
    if (u < 0 || u >= 1) return
    const r = size * (0.16 + rise(u * 1.43))
    splash.rotation.y = -u * 0.88
    splash.scale.set(r, height * sine(u ** 0.66), r)
    splash.on(env(u, 0, 0.055, 0.52, 0.98) * 0.74, u * 0.63, 0.83)
  }
  function fountain(t, duration, height, radius) {
    const u = t / duration
    if (u < 0 || u >= 1) return
    const progress = rise(u * 1.88),
      fade = smooth(0.43, 1, u)
    for (let i = 0; i < spout.count; i++) {
      const a = (i * TAU) / spout.count + u * 1.6,
        k = seeds[i][1]
      const r = radius * (0.21 + progress * 0.52) * (0.77 + 0.36 * k)
      spin.position.set(0.27 * r * cos(a), -0.12, 0.27 * r * sin(a))
      spin.rotation.set(0, -a, -0.19 - 0.31 * k - 0.37 * u, 'YXZ')
      spin.scale.set(r, progress * (1 - 0.41 * fade) * height * (0.76 + 0.37 * k), r)
      spin.updateMatrix()
      spout.setMatrixAt(i, spin.matrix)
    }
    spout.on(env(u, 0, 0.1, 0.54, 1) * 0.87, 0.89 * fade, 0.94)
  }
  const point = new V()
  let basicSide = 1,
    lob = 0,
    flight = 0
  function bolt(u, v) {
    const offset = sine(u)
    v.copy(places[0]).multiplyScalar(1 - u)
    v.y += 1.19 * u + lob * offset
    v.x += basicSide * offset * dz
    v.z -= basicSide * offset * dx
  }
  function basic(id, t, hit) {
    const c = id === 'c',
      start = c ? 0.285 : 0.112
    charge(env(t, 0, start * 0.7, start, start + 0.13), 0.81)
    if (t < start) return
    if (!places[0].lengthSq()) places[0].copy(origin)
    const u = (t - start) / (hit - start)
    basicSide = c ? -0.38 : id === 'a' ? -0.56 : 0.56
    lob = c ? 1.32 : id === 'a' ? 0.42 : 0.18
    const opacity = 1 - smooth(1, 1.56, u)
    streams[0](bolt, clamp(u - 0.86), clamp(u), c ? 0.26 : 0.144, opacity, 1.32)
    if (c) {
      basicSide = 0.53
      streams[2](bolt, clamp(u - 0.7), clamp(u), 0.077, opacity, 1.46)
    }
    if (u < 1) {
      bolt(u, point)
      sphere.position.copy(point)
      sphere.scale.setScalar((c ? 0.22 : 0.134) * smooth(0, 0.3, u))
      sphere.on(0.95)
    }
    if (c) burst(t - hit, 0.39, 1.8, 1.27)
    spray(t - hit, c ? 0.47 : 0.29, c ? 0.93 : 0.56, 0.61)
  }
  const swimPaths = [0, 1].map((i) => (u, v) => {
    const side = i ? 1 : -1,
      p = places[i]
    const span = sin(u * pi),
      sway = side * span * 1.54
    v.copy(p).multiplyScalar(1 - u)
    v.x += sway * dz
    v.y += 1.18 * u + span * (i ? 0.78 : 0.26) + 0.25 * sin(u * TAU)
    v.z -= sway * dx
  })
  function twins(t) {
    charge(env(t, 0, 0.146, 0.46, 0.67), 1.08)
    for (let i = 0; i < 2; i++) {
      const start = i ? 0.382 : 0.116,
        hit = i ? 0.736 : 0.439
      if (t < start) continue
      if (!places[i].lengthSq()) places[i].copy(origin)
      const progress = (t - start) / (hit - start),
        power = env(progress, 0, 0.26, 1, 1.54)
      const path = swimPaths[i]
      spirits[i].swim(path, progress, sim, 1.47 * power, yaw, 0)
      streams[i * 2](path, Math.max(0, progress - 0.74), progress - 0.077, 0.218, power, 0.88)
      wave(wakes[i], t - hit, 0.49, 2.69, 0.64, i ? amber : ocean)
    }
    spray(t - (t > 0.736 ? 0.736 : 0.439), 0.51, 0.95)
  }
  function breaker(t, i, hit) {
    const u = (t - hit + 0.503) / 0.81
    if (u < 0 || u >= 1) return
    const o = breakers[i],
      sign = i ? 1 : -1,
      h = smooth(0.27, 0.91, u)
    const turn = yaw + sign * 1.35
    const shift = 2.96 - 3.52 * h
    o.position.set(sin(turn) * shift, -0.087, cos(turn) * shift)
    o.rotation.set(0.08 - 0.43 * smooth(0.49, 0.97, u), turn, 0.09 * sign, 'YXZ')
    o.scale.set(2.37, 3.08 * sine(u ** 0.81), 1.84)
    o.on(env(u, 0, 0.18, 0.68, 0.99), 0.7 * smooth(0.65, 1, u))
  }
  function walls(t) {
    charge(env(t, 0, 0.19, 1.14, 1.38), 0.89)
    water(env(t, 0.08, 0.54, 1.26, 1.88), 3.64)
    breaker(t, 0, 0.613)
    breaker(t, 1, 0.973)
    const hit = t < 0.973 ? 0.613 : t < 1.322 ? 0.973 : 1.322
    wave(wakes[0], t - hit, 0.57, 3.68, 0.76, jade)
    fountain(t - 1.211, 0.668, 4.12, 1.58)
    burst(t - 1.297, 0.58, 3.14, 1.81)
    spray(t - hit, 0.56, 1.35)
    flecks(t, env(t, 0.29, 0.64, 1.43, 1.855), 2.75, 3.13)
  }
  const jetSpray = make(dropGeo, 13, jade, mobile ? 46 : 99, 9)
  const spine = stream(make, jade, 8)
  const jetPaths = [0, 1, 2, 3].map((i) => (u, v) => {
    const a =
      u * (7.73 + 0.85 * sin(4 * sim)) - sim * 14.88 + (i * TAU) / 3 + 0.38 * sin(17 * u - sim * 13)
    const r =
      i === 0 ? 0 : flight * (0.313 + 0.132 * sin(7 * u + sim * 8)) * (0.35 + 0.71 * sine(u) ** 0.48)
    v.copy(origin).multiplyScalar(1 - u)
    v.y += 1.16 * u + r * sin(a)
    v.x += r * dz * cos(a)
    v.z -= r * dx * cos(a)
  })
  function jet(t) {
    charge(env(t, 0, 0.35, 1.61, 1.84), 1.46)
    const surge = env(t, 1.526, 1.674, 1.716, 1.917)
    flight = env(t, 0.361, 0.538, 1.74, 1.927) * (0.9 + 0.103 * sin(t * 39)) + surge * 0.88
    const end = smooth(0.388, 0.543, t),
      start = smooth(1.711, 1.89, t)
    for (let i = 0; i < 4; i++)
      streams[i](
        jetPaths[i],
        start,
        end,
        flight * (i === 0 ? 0.428 : i === 2 ? 0.048 : 0.125),
        1,
        i === 0 ? 1.08 : 0.89,
      )
    spine(jetPaths[0], start, end, flight * 0.186, 0.95, 2.09)
    if (flight > 0.08) {
      for (let i = 0; i < jetSpray.count; i++) {
        const [a, b, c, h, k] = seeds[i],
          v = (t * (1.95 + b) + c) % 1
        const theta = TAU * a + 7 * v - t * 4.2,
          r = flight * (0.14 + 0.47 * h) * (0.48 + 0.79 * sine(v))
        jetPaths[0](lerp(start, end, v), point)
        const w = (0.007 + k * 0.019) * sine(v)
        put(
          jetSpray,
          i,
          point.x + dz * r * cos(theta),
          point.y + r * sin(theta),
          point.z - dx * r * cos(theta),
          dx - 0.22 * sin(theta) * dz,
          0.18 * cos(theta),
          dz + 0.22 * sin(theta) * dx,
          w,
          w * (3.2 + 13.4 * b),
          w,
          i,
        )
      }
      jetSpray.on(flight * 0.78)
    }
    water(env(t, 0.44, 0.62, 1.7, 2.153), 2.26 + surge)
    flecks(t, env(t, 0.27, 0.46, 1.73, 2.15), 1.96, 2.31)
    burst(t - 1.634, 0.575, 3.73, 2.53)
    if (t < 1.684) spray((t - 0.54) % 0.324, 0.327, 0.76, 0.86)
    else spray(t - 1.684, 0.54, 1.48)
    wave(wakes[0], t - 1.675, 0.55, 4.8, 0.81, ocean)
  }
  // The teal koi breaches, banks over the arena and dives. Its smaller
  // companion cuts across the lower current on the second impact.
  function skyPath(t, p) {
    const s = t - 1.45
    return local(
      p,
      -3.91 * sin(3.6 * s),
      1.14 + 5.13 * sin((s * pi) / 1.746),
      1.38 * sin((s * pi) / 1.746) + 0.19 * sin(7.2 * s),
    )
  }
  function goldPath(t, p) {
    const s = t - 2.31
    return local(
      p,
      3.79 * sin(3.13 * s),
      1.1 + 2.59 * sin(3.52 * s) + 2.87 * s * s,
      0.16 + 1.33 * sin(s * 4.33),
    )
  }
  const mist = make(foamGeo, 11, jade, 0, 2)
  const falls = make(crest, 11, ocean, mobile ? 4 : 7, 2)
  function oceanRise(t) {
    const deep = env(t, 0.114, 0.81, 3.344, 4.74)
    charge(env(t, 0.013, 0.36, 1.11, 1.51) + env(t, 2.28, 2.689, 2.955, 3.136), 1.27)
    flecks(t, deep, 5.13, 6.97)
    const surge = env(t, 0.92, 1.57, 3.15, 4.27)
    if (surge > 0) {
      for (let i = 0; i < falls.count; i++) {
        const a = -1.54 + (3.08 * i) / (falls.count - 1) + 0.07 * t
        local(spin.position, sin(a) * 5.75, -0.3, cos(a) * 5.65 + 1.42)
        spin.rotation.set(-0.101, yaw + a, 0.29 * sin(a + t), 'YXZ')
        spin.scale.set(2.88, (0.98 + 0.4 * sin(6 * t + i * 12) + 0.49 * seeds[i][1]) * surge * 1.88, 2.68)
        spin.updateMatrix()
        falls.setMatrixAt(i, spin.matrix)
      }
      falls.on(surge * 0.81, 0, 0.82)
    }
    water(env(t, 0.413, 1.325, 3.631, 4.77), 7.82)
    const k = env(t, 1.186, 1.67, 3.081, 3.45),
      l = env(t, 1.969, 2.36, 2.831, 3.153)
    if (k > 0.001) {
      spirits[0].swim(skyPath, t, sim, 3.85 * k, yaw, 1)
      streams[0](skyPath, t - 0.91, t - 0.14, 0.512 * k, k * 0.86, 1.04)
      streams[1](skyPath, t - 0.72, t - 0.26, 0.71 * k, k * 0.39, 0.95)
    }
    if (l > 0.001) {
      spirits[1].swim(goldPath, t, sim, 2.21 * l, yaw, 1, -1)
      streams[2](goldPath, t - 0.68, t - 0.116, 0.31 * l, l, 0.99)
    }
    const blast = t - 3.196
    if (t < 3.105) {
      const age = t - (t < 2.31 ? 1.45 : 2.31)
      wave(wakes[0], age, 0.81, 4.91, 1.12, jade)
      burst(age, 0.69, 2.93, 2.62)
      spray(age, 0.78, 1.69, 1.55)
    } else {
      burst(blast, 1.064, 6.14, 3.48)
      fountain(blast + 0.034, 1.168, 7.23, 2.84)
      spray(blast, 1.49, 2.83, 1.52)
      wave(wakes[0], blast, 1.22, 11.81, 2.03, ocean)
      wave(wakes[1], blast - 0.104, 1.06, 8.91, 1.07, gold)
      wave(wakes[2], blast - 0.326, 1.11, 7.12, 0.73, jade)
      const r = rise(blast / 1.22)
      mist.scale.set(8.68 * r, 2.53 * sine(r), 8.68 * r)
      mist.rotation.y = blast * 2.83
      mist.on(env(blast, 0.071, 0.22, 0.43, 1.19) * 0.29)
    }
  }
  return (g) => {
    for (const o of spirits) o.fish.visible = false
    if (!g.tide) {
      action = null
      return
    }
    const a = g.action
    sim = g.time
    if (action !== a) {
      action = a
      places[0].set(0, 0, 0)
      places[1].set(0, 0, 0)
    }
    if (!a || a.id === 'dash') return
    yaw = a.dir
    dx = sin(yaw)
    dz = cos(yaw)
    const t = a.t
    if (a.id === 'q') twins(t)
    else if (a.id === 'e') walls(t)
    else if (a.id === 'f') jet(t)
    else if (a.id === 'r') oceanRise(t)
    else basic(a.id, t, g.moves[a.id].hit[0])
  }
}
