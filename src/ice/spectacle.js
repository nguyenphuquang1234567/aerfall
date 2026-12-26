import * as T from 'three'
import { rng, TAU } from '../mesh'
import { smooth as s, lerp } from '../combat'
import { gate } from './actor'
import { leviathan, titan, blade, petal, fang, monolith, iceMaterial, reflection } from './sculpture'
import { spray } from './spray'
const { cos, sin, PI, sqrt, max, min, abs, exp, pow } = Math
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
    swim: { value: -30 },
    heat: { value: 0 },
    grip: { value: 0 },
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
  const whale = pool(leviathan(), 1, 'whale'),
    hand = pool(titan(), 2, 'hand')
  const sun = pool(new T.IcosahedronGeometry(1, 5), 1, 'sun')
  const snow = spray(root, pipe, u),
    spark = snow.put
  let budget = 1,
    brightness = 1
  function wake(x, y, z, power, hot = 0) {
    u.light.value.set(x, z, power, 0)
    spark(x, y, z, 2.74 * sqrt(power), 2, hot, power * 0.45 * brightness)
  }
  function shatter(x, y, z, t, scale, hot = 0, seed = 0) {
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
  function quiver(a, m, t) {
    const age = t - m.start,
      delta = t - m.time
    const aim = s(0, 0.47, age),
      flight = s(-0.18, 0.12, delta)
    const visible = s(0, 0.31, age) * (1 - s(0.08, 0.24, delta))
    if (delta > 0.36) return
    // Five individually fletched darts bank, straighten, then pass down the
    // centre of the locked lane. An ice splinter train carries the eye through.
    for (let j = -2; j <= 2; j++) {
      const v = j * 0.48,
        l = s(-0.29 + 0.009 * abs(j), 0, delta)
      const over = s(0, 0.32, delta)
      const b = sin(v) * (3.71 - 2.93 * l) + (m.fork ? 1.22 * (1 - l) : 0)
      const y = (2.04 + 1.61 * cos(v) + (m.fork ? 0.86 : 0)) * (1 - l) + l * (1.33 - 0.62 * over)
      const d = -1.36 + (m.range - 1.47) * l + over * 11
      const x = a.x + m.c * b + m.s * d,
        z = a.z - m.s * b + m.c * d
      const pitch = aim * (0.56 + 0.24 * (1 - abs(j) / 2)) + 0.93 * l
      spear(
        x,
        y,
        z,
        visible,
        visible * (1 - 0.08 * abs(j)),
        visible,
        pitch,
        m.yaw - 0.14 * j * (1 - l),
        -v * (1 - l),
      )
      spark(x, y, z, 0.89, 2, 0, visible * 0.44)
      spark(x, y, z, 0.62, 1, 0.24, visible * 0.95, v + age)
      if (flight > 0 && delta < 0.22)
        for (let k = 0; k < 10; k++) {
          const r = 0.038 + 0.06 * noise[k + 45],
            D = k * 0.37
          gem(x - D * m.s, y + r * k, z - D * m.c, r, r * 5, r, 1.72, m.yaw, v, k % 2 ? mint : blue)
        }
    }
    wake(a.x, 2.94, a.z, 0.49 * visible)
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
  function breach(a, t) {
    const x = a.originX,
      z = a.originZ
    const b = t - a.beats[0]
    const X = x + 9 * a.dx,
      Z = z + 9 * a.dz
    if (b > -0.25 && b < 4.88) {
      u.swim.value = b
      whale(x, 0, z, 1, 1, 1, 0, a.angle, 0)
      for (let j = 0; j < 144 * budget; j++) {
        const i = 8 * j + 1004,
          v = noise[i] * 2.53
        const dt = b - v - noise[i + 1] * 0.86
        if (dt <= 0 || dt >= 1.6) continue
        const angle = (PI * v) / 2.53,
          dy = 5.63 * sin(angle),
          r = 4.5 - 4.5 * cos(angle) + dt * 0.45
        const front = (noise[i + 2] - 0.5) * (3.58 + dt * 2)
        const y = dy + noise[i + 3] * 1.42 - 4 * dt * dt
        const px = x + a.dx * r - a.dz * front,
          pz = z + a.dz * r + a.dx * front
        spark(px, y, pz, 0.13 + noise[i + 4] * 0.38, 1, j % 5 ? 0 : 1, 1.15 * (1 - dt / 1.6), dt)
        if (j % 6 === 0) spark(px, y, pz, 1.31 + dt, 0, 0, 0.23 * (1 - dt / 1.6), v)
      }
    }
    for (let j = 0; j < 2; j++) {
      const at = j ? X : x,
        zt = j ? Z : z,
        d = t - a.beats[j]
      const power = gate(d, -1.42, -0.36, 0.54, 1.72)
      breath(at, zt, 3.64, t, power)
      for (let k = 0; k < 38; k++) {
        const angle = (TAU * k) / 38 + 0.14 * noise[k + 182]
        const v = noise[k + 82],
          r = 2.09 + v * 1.64
        const h =
          power * (0.4 + 0.84 * v + gate(d, -0.153, 0.17, 0.21, 1.16) * (1.61 + 1.6 * noise[k + 47]))
        slab(
          at + r * cos(angle),
          -0.34,
          zt + r * sin(angle),
          0.38 + v * 0.37,
          h,
          0.63,
          0.47 + 0.38 * v,
          PI / 2 - angle,
          -0.32 * noise[k + 164],
          k % 2 ? blue : mint,
        )
        if (d > -0.1 && d < 1.18) {
          const travel = d + 0.13,
            spread = r + travel * (1.32 + 3.12 * v),
            burst = pow(1 - s(0.13, 1.15, travel), 2)
          const D = (5.33 + 5 * noise[k]) * travel - 6.13 * travel * travel
          const w = 0.055 + noise[k + 34] * 0.09
          if (D > 0) {
            gem(
              at + spread * cos(angle),
              D,
              zt + spread * sin(angle),
              w,
              0.57 * burst,
              w,
              travel * 6,
              PI / 2 - angle,
              0.12,
              mint,
            )
            spark(
              at + spread * cos(angle),
              D,
              zt + spread * sin(angle),
              0.37 + travel * 0.58,
              0,
              0,
              0.62 * burst,
              angle,
            )
          }
        }
      }
    }
    if (b > 4.43)
      for (let j = -3; j <= 3; j++)
        if (j)
          shatter(
            X + j * 1.69 * sin(a.angle),
            0.05,
            Z + j * 1.69 * cos(a.angle),
            b - 4.43,
            0.99,
            0,
            155 * j + 2600,
          )
  }
  function sunrise(a, t) {
    const x = a.cx,
      z = a.cz
    const emerge = s(2.84, 3.89, t),
      grip = s(4.84, 5.86, t)
    const crush = s(7.14, 8.14, t),
      fall = s(8.12, 9.2, t)
    const glow = gate(t, 1.52, 3.43, 8.02, 8.21)
    const y = 4.46 + sin(t * 2.87) * 0.16 - 0.78 * crush
    const size = glow * (1.8 - 0.39 * grip - 0.92 * crush)
    u.heat.value = 0.13 * glow + 0.46 * grip + 0.62 * crush
    u.grip.value = 0.16 * emerge + 0.84 * grip
    sun(x, y, z, size, size, size, 0.17 * t, 0.46 * t, 0.19 * t, deep)
    for (const side of [-1, 1]) {
      const b = side * (4.24 - 2.12 * grip - 0.94 * crush + 3.3 * fall)
      const X = x + a.c * b,
        Z = z - a.s * b
      hand(
        X,
        -4.98 + 7.96 * emerge - 6.93 * fall,
        Z,
        1.12,
        1.19,
        1.12,
        -0.47 + 0.53 * grip + 0.93 * fall,
        a.yaw - side * 1.36,
        -0.16 * side,
      )
      breath(X, Z, 2, t, gate(t, 1.48, 2.81, 8.34, 9.6))
    }
    for (let j = 0; j < 116 * budget; j++) {
      const v = noise[j],
        h = noise[225 + j]
      const phi = j * 2.39996 + t * (0.4 + 0.51 * h),
        theta = 1.57 - 3.14 * v
      const r = size * (1.28 + 0.57 * h + 0.2 * sin(t * 2 + j))
      const w = (0.048 + 0.1 * v) * glow
      const X = x + r * cos(phi) * cos(theta),
        Y = y + r * sin(theta),
        Z = z + r * sin(phi) * cos(theta)
      gem(X, Y, Z, w, w * (1.4 + 3 * h), w * 0.82, phi, theta, t * 2 + j, j % 3 ? gold : deep)
      spark(X, Y, Z, 0.19 + 0.12 * h, 1, 1, glow * 0.79, phi)
    }
    wake(x, y, z, 2.37 * glow, 1)
    const d = t - 8.12
    if (d > -0.1) {
      for (let j = 0; j < 47; j++) {
        const phi = j * 2.39996,
          r = (j / 47) ** 0.67 * 5.61
        const ht = gate(d, -0.09 + 0.028 * r, 0.24 + 0.06 * r, 0.52 + 0.025 * r, 1.41 + 0.05 * r)
        const h = ht * (8.37 - r * 1.21) * (0.64 + 0.68 * noise[j + 337])
        slab(
          x + r * sin(phi),
          -0.42,
          z + r * cos(phi),
          0.93,
          h,
          1.26,
          0.15 + 0.079 * r,
          phi,
          0,
          j % 5 ? palette[j % 4] : gold,
        )
        spark(x + r * sin(phi), h, z + r * cos(phi), 1.37, 2, 1, ht * 0.59)
      }
      shatter(x, y, z, d, 3.6, 1, 1166)
    }
  }
  function update(f, reduced, cutaway) {
    const a = cutaway ? null : f.cast,
      t = a?.t || 0
    root.position.copy(stage.root.position)
    budget = (small ? 0.49 : 1) * (reduced ? 0.64 : 1)
    brightness = reduced ? 0.54 : 1
    for (const pool of pools) pool.count = 0
    u.player.value.set(f.x - f.ox, f.state === 'duel' && !f.cueing ? 1 : -80, f.z - f.oz)
    u.heat.value = 0
    if (a) {
      const weight = gate(t, 0, 0.49, a.beats.at(-1), a.length - 0.22)
      const palm = a.id === 'calve' ? boss.right : boss.left
      const X = palm.x + f.ox,
        Y = palm.y,
        Z = palm.z + f.oz
      spark(X, Y, Z, 0.54, 2, a.id === 'sun' ? 1 : 0.1, weight * 0.88)
      spark(X, Y, Z, 0.38, 1, 0.19, weight * 0.89, t * 0.52)
      if (a.ultimate && t < 1.52) {
        const scale = gate(t, 0, 0.41, 1.09, 1.51)
        for (let j = 0; j < 9; j++) {
          const phi = (TAU * j) / 9 + t * 1.92,
            r = 0.16 * scale
          const x = X + cos(phi) * r,
            y = Y + 0.18 + sin(phi) * r
          gem(
            x,
            y,
            Z,
            0.014 * scale,
            0.055 * scale,
            0.016 * scale,
            0.2,
            a.yaw,
            phi - 1.57,
            a.id === 'sun' ? gold : mint,
          )
        }
        const size = 0.078 * scale
        if (a.id === 'sun') sun(X, Y + 0.18, Z, size, size, size, t, t, 0, gold)
        else gem(X, Y + 0.18, Z, size * 0.79, size * 1.62, size * 0.79, 0.37, t * 3, 0, blue)
        spark(X, Y + 0.18, Z, size * 3, 2, a.id === 'sun' ? 1 : 0, scale * 0.71)
      }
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
      if (a.id === 'whale' && a.marked) breach(a, t)
      if (a.id === 'sun' && a.marked) sunrise(a, t)
      for (const m of a.spots) {
        const d = t - m.time
        if (d > 1.93 || m.i < a.clearedBeats) continue
        if (m.safe) {
          if (d < 0) {
            for (let j = 0; j < 14; j++) {
              const phase = j * 2.399 + t * 0.29
              const y = (t * 0.68 + j * 0.482) % 1
              spark(
                m.x + 1.72 * sin(phase),
                0.29 + y,
                m.z + 1.97 * cos(phase),
                0.22,
                1,
                0,
                sin(y * PI),
                phase,
              )
            }
          } else if (m === a.spots[2]) shatter(a.cx, 1.45, a.cz, d, 1.83, 1, 408)
          continue
        }
        if (m.crack) {
          if (m.box) divide(m, t)
          else {
            const h = gate(d, -0.92, -0.33, 0.18, 0.73)
            breath(m.x, m.z, 2.54, t, h)
            for (let j = 0; j < 16; j++) {
              const b = (j * TAU) / 16
              const y = h * (0.67 + 2.69 * s(-0.065, 0.19, d)) * (0.31 + 0.84 * noise[j + 748])
              slab(
                m.x + 2.24 * cos(b),
                -0.13,
                m.z + 2.24 * sin(b),
                0.39,
                y,
                0.44,
                0.39,
                PI / 2 - b,
                0.08,
                pearl,
              )
            }
          }
        }
        if (a.id === 'needles') quiver(a, m, t)
        if (a.id === 'maw') trap(m, t)
        if (a.id === 'bloom') rose(m, t)
        if (a.id === 'calve' && d < 1.18) divide(m, t)
        const x = a.id === 'needles' ? a.x + m.s * m.range : m.x
        const z = a.id === 'needles' ? a.z + m.c * m.range : m.z
        const power = a.forces[m.i] * (m.crack ? 0.52 : 1)
        if (d < 0) {
          if (!reduced && d > -0.096) pipe.focusImpact(x - f.ox, 0.51, z - f.oz, d, power, false)
          continue
        }
        shatter(x, 0.21, z, d, 0.51 + power * 2.61, a.id === 'sun' ? 1 : 0, m.i * 504)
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
