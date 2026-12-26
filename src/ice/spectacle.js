import * as T from 'three'
import { rng, TAU } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { blade, petal, fang, monolith, iceMaterial, reflection } from './sculpture'
import { lance } from './quiver'
import { royalActs } from './royal'
import { rim } from '../rift/duel'
import { spray } from './spray'
const { cos, sin, PI, sqrt, max, min, abs, exp } = Math
const blue = 0x2589e4,
  deep = 0x273cb3,
  pearl = 0xd9fcff,
  mint = 0x63efef,
  gold = 0xffbc57,
  iris = 0x955fef
const palette = [pearl, blue, mint, deep, iris, blue]
export function spectacle(stage, effects, pipe, boss) {
  const root = new T.Group()
  effects.add(root)
  const u = {
    ...stage.u,
    player: { value: new T.Vector3() },
  }
  const rand = rng(16028),
    noise = new Float32Array(8192)
  for (let i = 0; i < noise.length; i++) noise[i] = rand()
  const small = pipe.touch,
    mirrors = [],
    pools = [],
    temp = new T.Object3D(),
    color = new T.Color()
  function pool(geometry, capacity, kind = 'ice') {
    const mesh = new T.InstancedMesh(geometry, iceMaterial(u, kind), capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name = 'Polar night · ' + kind
    mesh.frustumCulled = false
    mesh.count = 0
    const painted = !!geometry.attributes.color
    if (!painted) mesh.setColorAt(0, color)
    pools.push(mesh)
    stage.root.add(mesh)
    if (!small && capacity < 200) {
      const proxy = new T.InstancedMesh(geometry, reflection(mesh.material, u), 1)
      proxy.instanceMatrix = mesh.instanceMatrix
      proxy.instanceColor = mesh.instanceColor
      proxy.frustumCulled = false
      mirrors.push([mesh, proxy])
      stage.root.add(proxy)
    }
    return function put(x, y, z, w, h, d, rx, ry, rz, tint) {
      if (mesh.count >= capacity || w < 0.0001 || h < 0.0001 || d < 0.0001) return
      temp.position.set(x, y, z)
      temp.rotation.set(rx, ry, rz, 'YXZ')
      temp.scale.set(w, h, d)
      temp.updateMatrix()
      if (!painted) mesh.setColorAt(mesh.count, color.set(tint))
      mesh.setMatrixAt(mesh.count++, temp.matrix)
    }
  }
  const fangAt = pool(fang(), 256),
    slab = pool(monolith(), 164)
  const gem = pool(new T.OctahedronGeometry(1), small ? 330 : 990)
  const flower = pool(petal(), 160),
    spear = pool(blade(), 20, 'spear')
  const snow = spray(root, pipe, u),
    spark = snow.put
  let budget = 1,
    brightness = 1
  function wake(x, y, z, power, hot = 0) {
    u.light.value.set(x, z, power, 0)
    spark(x, y, z, 2.74 * sqrt(power), 2, hot, power * 0.45 * brightness)
  }
  function shatter(x, y, z, t, scale, hot = 0, seed = 0, clipped = false) {
    if (t < 0 || t > 1.87) return
    const power = 1 - s(0, 1.61, t),
      first = exp(-10.4 * t)
    spark(x, y + 0.61, z, scale * (0.63 + 2.33 * s(0, 0.32, t)), 2, hot, first * 1.38 * brightness)
    spark(x, y + 0.72, z, scale * 2.73, 1, hot, first * 0.87 * brightness, 0.38)
    for (let j = 0; j < (scale > 2 ? 180 : 86) * budget; j++) {
      const i = seed + j * 8
      const a = noise[i] * TAU,
        r = noise[i + 1],
        offset = noise[i + 2]
      const age = t - 0.118 * offset
      if (age <= 0) continue
      const g = scale * (0.22 + noise[i + 3] * 0.46)
      const dist = g * (0.26 + (1 - exp(-3 * age)) * (1 + r * 2.85))
      const X = x + cos(a) * dist,
        Z = z + sin(a) * dist
      if (clipped && Math.hypot(X, Z) > rim - 0.56) continue
      const speed = (0.79 + noise[i + 4] * 1.72) * sqrt(scale) * 2.64
      const Y = y + speed * age - 7.95 * age * age
      if (j % 6 === 0) {
        const h = scale * (0.28 + 0.23 * r + age * 0.66)
        spark(X, max(0.18, y * 0.46) + age * (0.51 + r), Z, h, 0, hot * 0.53, power * 0.137, offset * 6)
      }
      if (Y < -0.1) continue
      const w = (0.017 + 0.11 * noise[i + 5] ** 3) * sqrt(scale) * power
      gem(
        X,
        Y,
        Z,
        w,
        w * (1.44 + r * 3.94),
        w * 0.73,
        age * 7.1 + a,
        a,
        age * 11.2 + offset * 5,
        hot && j % 3 ? gold : palette[j % 6],
      )
      if (j % 2)
        spark(X, Y, Z, w * 5.1, 1, hot, power * (0.17 + 0.89 * sin(age * 11 + r * 17) ** 6), a + age)
    }
  }
  function breath(x, z, r, t, amount, heat = 0) {
    if (amount <= 0) return
    for (let j = 0; j < 24 * budget; j++) {
      const a = noise[j * 3 + 93] * TAU + 0.2 * t
      const d = r * (0.56 + 0.56 * noise[j * 3 + 94])
      const v = (t * 0.44 + noise[j * 3 + 95]) % 1
      spark(
        x + d * cos(a),
        0.18 + v * v * 0.94,
        z + d * sin(a),
        0.49 + r * (0.24 + 0.3 * v),
        0,
        heat,
        amount * sin(v * PI) * 0.18,
        a,
      )
    }
  }
  const dart = {}
  function quiver(a, m, t) {
    const delta = t - m.time
    if (delta > 0.33) return
    for (let j = -2; j <= 2; j++) {
      const { x, y, z, size, length, pitch, yaw, roll } = lance(dart, a, m, t, j)
      spear(x, y, z, size, length, size, pitch, yaw, roll)
      spark(x, y, z, 0.62, 2, 0, size * 0.27)
      spark(x, y, z, 0.48, 1, 0.24, size * 0.72, roll + t)
      if (delta > -0.26 && delta < 0.13)
        for (let k = 0; k < 10; k++) {
          const r = (0.025 + 0.045 * noise[k + 45]) * size * (1 - s(-0.013, 0.081, delta))
          const d = (k + 1) * 0.008
          lance(dart, a, m, t - d, j)
          gem(dart.x, dart.y, dart.z, r, 4 * r, r, dart.pitch, dart.yaw, dart.roll, k % 2 ? mint : blue)
        }
    }
    wake(a.x, 2.94, a.z, 0.49 * dart.size)
  }
  function trap(m, t) {
    const age = t - m.start,
      d = t - m.time
    const opening = s(0, 0.49, age) * (1 - s(0.07, 0.41, d))
    const close = s(-0.32, 0.009, d)
    if (d > 0.5) return
    for (const side of [-1, 1]) {
      for (let j = 0; j < 21; j++) {
        const y = (j - 10) / 10,
          b = y * 2.31
        const profile = sqrt(1.03 - y * y)
        const r = side * (3.03 - 1.47 * close) * profile
        const X = m.x + r * m.c + b * m.s,
          Z = m.z - r * m.s + b * m.c
        const w = opening * (0.38 + 0.13 * profile)
        const ht = opening * (0.5 + profile * 0.56)
        const angle = side * (0.28 + 0.98 * close)
        gem(X, 0.12, Z, w, ht, 0.52, 0.26 * y, m.yaw, side * 0.25, j % 4 ? deep : gold)
        const l = (j % 4 === 1 ? 2.53 : 1.38 + 0.38 * noise[j + 14]) * opening * profile ** 0.6
        fangAt(
          X,
          0.51 * opening,
          Z,
          1.13 * w * 2,
          l,
          1.1,
          -0.21 * y,
          m.yaw,
          angle,
          j % 4 === 1 ? pearl : mint,
        )
        const h = (1 - close) * (0.9 + noise[j]) * 0.76 * opening
        fangAt(
          X + side * m.c * 0.33,
          0.1,
          Z - side * m.s * 0.33,
          0.92,
          h,
          1,
          0,
          m.yaw,
          -0.39 * side,
          iris,
        )
      }
    }
    breath(m.x, m.z, 2.8, age, opening)
  }
  function rose(m, t) {
    const d = t - m.time,
      age = t - m.start
    if (d > 0.81) return
    const fade = 1 - s(0.04, 0.61, d)
    for (let j = 0; j < 3; j++) {
      const count = 13 - j * 3
      for (let k = 0; k < count; k++) {
        const a = (TAU * k) / count + j * 2.4 + m.i * 1.72 + 0.72 * s(0.05, 1.49, age) + 0.28 * d
        const o = s(0.07 * j, 0.76 + 0.15 * j, age)
        const sweep = (1.91 - 0.52 * j) * o - 0.84 * s(-0.29, 0.04, d)
        const len = (m.w + 0.32 - j * 0.41) * o * fade
        const dist = 0.17 + j * 0.11 + s(0.02, 0.61, d) * 2
        flower(
          m.x + sin(a) * dist,
          0.035 + j * 0.19 + max(0, d) * 1.29,
          m.z + cos(a) * dist,
          len * 0.7,
          len,
          len * 0.81,
          sweep,
          a,
          0.12 * sin(a * 3),
          j === 0 ? blue : j === 1 ? iris : pearl,
        )
      }
    }
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4 + age
      const v = fade * s(0, 1, age)
      gem(
        m.x + 0.45 * sin(a),
        0.21 + (0.34 + ((0.24 * j) % 1)) * v,
        m.z + 0.45 * cos(a),
        0.1 * v,
        0.5 * v,
        0.1 * v,
        0.25,
        a,
        0.05,
        gold,
      )
    }
    wake(m.x, 1.22, m.z, 1.35 * fade * s(0.41, 1.3, age), 0.42)
  }
  function divide(m, t) {
    const d = t - m.time
    for (let j = 0; j < 29; j++) {
      const b = ((j - 14) * m.h) / 14,
        h = noise[355 + j],
        v = (noise[683 + j] - 0.5) * 1.21
      const x = m.x + b * m.s + v * m.c,
        z = m.z + b * m.c - v * m.s
      const rise = gate(d, -0.125 + 0.006 * abs(j - 14), 0.18 + 0.12 * h, 0.33, 0.63 + 0.16 * h)
      const grow = s(0, 0.74, t - m.start) * (1 - s(0.36, 0.89, d))
      const size = (1.89 + 3.42 * h) * rise
      slab(
        x,
        -0.37,
        z,
        0.76 + 0.52 * h,
        0.35 + size,
        0.79,
        0.31 * (h - 0.5),
        m.yaw,
        0.18 + 0.36 * v,
        j % 3 ? blue : deep,
      )
      for (const dir of [-1, 1]) {
        const w = dir * (1.3 + noise[j + 97] * 0.42)
        const X = x + m.c * w,
          Z = z - m.s * w
        const r = 0.28 * grow
        gem(
          X,
          -0.12,
          Z,
          r,
          0.21 + grow * noise[j + 26] * 0.73 + rise * 1.03,
          r,
          0.31,
          m.yaw,
          -dir * 0.48,
          mint,
        )
        if (j % 2) spark(X, 0.23, Z, 0.88 + rise, 0, 0, 0.26 * grow + 0.21 * rise, h)
      }
      if (j % 3 === 0 && d > 0 && d < 0.68) spark(x, 0.41 + size, z, 1.11, 1, 0, 0.68 * rise, h)
    }
  }
  const acts = royalActs({
    pool,
    gem,
    slab,
    spark,
    breath,
    shatter,
    wake,
    pipe,
    boss,
    stage,
    noise,
    hero: u.player,
  })
  function update(f, reduced, cutaway) {
    const a = cutaway ? null : f.cast,
      t = a?.t || 0
    root.position.copy(stage.root.position)
    budget = (small ? 0.49 : 1) * (reduced ? 0.64 : 1)
    brightness = reduced ? 0.54 : 1
    for (const pool of pools) pool.count = 0
    u.player.value.set(f.x - f.ox, f.state === 'duel' && !f.cueing ? 1 : -80, f.z - f.oz)
    acts(f, a, reduced, budget)
    if (a) {
      const weight =
        gate(t, 0, 0.49, a.beats.at(-1), a.length - 0.22) * (a.ultimate ? 1 - 0.84 * s(0.64, 1.23, t) : 1)
      const palm = a.id === 'calve' ? boss.right : boss.left
      const X = palm.x + f.ox,
        Y = palm.y,
        Z = palm.z + f.oz
      spark(X, Y, Z, 0.54, 2, a.id === 'midnight' ? 1 : 0.1, weight * 0.88)
      spark(X, Y, Z, 0.38, 1, 0.19, weight * 0.89, t * 0.52)
      for (let i = 0; i < 48 * budget; i++) {
        const b = (noise[i + 39] + t * 0.94) % 1,
          angle = TAU * noise[i] + t * 2.8
        const d = (1 - b) ** 1.72 * 1.13
        spark(
          X + d * cos(angle),
          Y + d * (noise[i + 148] - 0.49) * 2,
          Z + d * sin(angle),
          0.08,
          1,
          0.16,
          0.76 * weight * sin(PI * b),
          angle,
        )
      }
      if (!a.ultimate)
        for (const m of a.spots) {
          const d = t - m.time
          if (d > 1.93 || m.i < a.clearedBeats) continue
          if (a.id === 'needles') quiver(a, m, t)
          if (a.id === 'maw') trap(m, t)
          if (a.id === 'bloom') rose(m, t)
          if (a.id === 'calve' && d < 1.18) divide(m, t)
          const x = a.id === 'needles' ? a.x + m.s * (m.range - 0.4) : m.x
          const z = a.id === 'needles' ? a.z + m.c * (m.range - 0.4) : m.z
          const power = a.forces[m.i]
          if (d < 0) {
            if (!reduced && d > -0.096) pipe.focusImpact(x - f.ox, 0.51, z - f.oz, d, power, false)
            continue
          }
          shatter(x, 0.21, z, d, 0.51 + power * 2.61, 0, m.i * 504, !!m.range)
          if (d < 0.62) {
            if (!reduced) pipe.focusImpact(x - f.ox, 0.51, z - f.oz, d, power * exp(-6 * d), false)
            u.light.value.set(x, z, power * 2.1 * exp(-5 * d), 0)
          }
        }
    }
    if (f.state === 'won') shatter(f.ox, 1.2, f.oz, f.result - 1.38, 1.54, 0.24)
    const clock = f.clock
    for (let j = 0; j < 489 * budget; j++) {
      const i = 6 * j
      const x = noise[i] * 30 - 15 + 0.65 * sin(clock * 0.58 + j),
        y = (noise[i + 1] * 13 + 13 - ((clock * (0.28 + 0.29 * noise[i + 3])) % 13)) % 13,
        z = noise[i + 2] * 30 - 15
      const r = 0.018 + 0.047 * noise[i + 4],
        a = sin(2.35 * clock + j)
      spark(x, y, z, r * (j % 6 ? 1 : 2.45), j % 6 ? 2 : 1, 0.09, 0.21 + 0.71 * a * a, j + clock * 0.32)
    }
    if (f.state === 'ready' || f.state === 'intro') {
      for (let j = 0; j < 37; j++) {
        const a = TAU * noise[j] + clock * 0.17,
          x = cos(a) * 1.61,
          z = sin(a) * 0.8 + f.oz - 0.38
        const y = (noise[93 + j] * 4 + clock * 0.18) % 4
        const r = 0.016 + noise[j + 20] * 0.029
        gem(x, y, z, r, r * 2.83, r, 0.36 * sin(a), a, 0.32, j % 8 ? mint : gold)
        spark(x, y, z, 0.18, 1, 0.27, cos(y * 4) ** 6, a)
      }
    }
    for (const pool of pools) {
      pool.visible = pool.count > 0
      pool.instanceMatrix.needsUpdate = true
      if (pool.instanceColor) pool.instanceColor.needsUpdate = true
    }
    for (const pair of mirrors) {
      pair[1].visible = pair[0].visible
      pair[1].count = pair[0].count
    }
    snow.end()
  }
  return { root, update }
}
