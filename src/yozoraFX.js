import { shrineStrike } from './shrineStrike'
import { thunderGate } from './thunderShrine'
import { nineCuts, splinter } from './yozoraStrikes'
import * as T from 'three'
import { V, sin, cos, TAU, rng, surface } from './mesh'
import { stream } from './stream'
import { smooth, clamp, lerp } from './combat'
import { guardian, lunge } from './guardian'

export const foxFire = [0x0b1c67, 0x0ed7cb, 0xd6fff0]
const amber = [0x611337, 0xff6519, 0xffeb8c],
  vermilion = [0x200b3c, 0xd4232a, 0xffbd5c],
  storm = [0x200a60, 0x795beb, 0xb7faff]
const { PI, abs, max, min, exp } = Math
const envelope = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const arch = (t) => max(0, sin(PI * clamp(t)))
function flame(u, v) {
  const q = TAU * v + u * 4,
    r = arch(u) ** 0.63 * (1 - u * 0.85) * (0.84 + 0.14 * sin(4 * q - 9 * u))
  return [r * cos(q) + 0.33 * sin(8 * u) * u, u, r * sin(q) + 0.21 * sin(u * 4)]
}
function flag(u, v) {
  const w = 2 * v - 1
  return [
    w * (0.82 + 0.18 * cos(PI * u)),
    u - 0.093 * abs(w) * u ** 8,
    0.13 * w * w + 0.21 * sin(8 * u + v),
  ]
}
function discharge(u, v) {
  const side = 2 * v - 1
  return [
    side * (0.11 + 0.94 * arch(u)) + 0.53 * sin(6 * u),
    u * 1.11 + 0.29 * arch(u) + 0.26 * side * side,
    1.87 * arch(u) + 2.69 * u * u,
  ]
}
export function makeYozoraFX({ make, put, hero, glow, gem }) {
  const mobile = matchMedia('(pointer:coarse)').matches,
    fox = guardian(make, mobile)
  const random = rng(8824),
    seeds = Array.from({ length: 100 }, () => [random(), random(), random(), random()])
  const batches = []
  const layer = (name, geo, mode, palette, count, order = 2) => {
    const mesh = make(geo, mode, palette, count, order)
    mesh.name = 'Yozora.' + name
    batches.push(mesh)
    return mesh
  }
  const wick = layer('Votive flames', surface(23, 11, flame), 85, foxFire, 48, 7)
  const flamelet = layer('Gold sparks', surface(12, 7, flame), 85, amber, 52, 8)
  const slip = layer('Paper charms', surface(16, 7, flag), 88, vermilion, 68, 5)
  const gate = layer('Thunder Shrine', thunderGate(mobile), 96, vermilion, 1, 3)
  gate.material.depthTest = gate.material.depthWrite = true
  const arcs = layer(
    'Lightning leaders',
    surface(mobile ? 32 : 54, 8, (u, v) => [cos(TAU * v), u, sin(TAU * v)]),
    97,
    storm,
    54,
    9,
  )
  const dischargeGeo = surface(29, 11, discharge)
  const jet = layer('Fire plumes', dischargeGeo, 89, foxFire, 30)
  const fire = layer('Sunburst', dischargeGeo, 89, amber, 21, 3)
  const bolts = layer(
    'Storm branches',
    surface(4, 5, (u, v) => [cos(TAU * v), u, sin(TAU * v)]),
    87,
    storm,
    130,
    7,
  )
  const fragments = layer('Porcelain', gem, 83, amber, 100, 6)
  const trails = Array.from({ length: 3 }, (_, i) => stream(make, i === 1 ? amber : foxFire, 4, 39, 86))
  const origin = Array.from({ length: 3 }, () => new V()),
    head = new V(),
    prev = new V(),
    v = new V()
  const obj = new T.Object3D(),
    dir = new V(),
    offset = new V(),
    start = new V()

  // The cuts finish in the ground, with scored edges and a taper at both ends.
  const scar = layer(
    'Furrows',
    surface(52, 11, (u, v) => {
      const q = 2 * v - 1
      return [
        q * arch(u) ** 0.42 + 0.058 * sin(28 * u) + 0.045 * cos(57 * u),
        0.047 * arch(u) * (1 - q * q),
        u,
      ]
    }),
    98,
    foxFire,
    18,
    2,
  )
  function score(age, yaw, length, spread = 1) {
    if (age < 0 || age > 0.58) return
    const span = length * (1 - (1 - clamp(age / 0.128)) ** 3)
    const k = (1 - smooth(0.135, 0.58, age)) * spread
    if (k < 0.012 || span < 0.001) return
    for (let j = -1; j <= 1; j++) {
      const x = 0.279 * j
      const w = k * (j ? 0.239 : 0.374)
      place(scar, x * cos(yaw), 0.042, -x * sin(yaw), w, k, span * (1 - 0.142 * abs(j)), yaw - 0.043 * j)
    }
  }
  const tips = Array.from({ length: 9 }, () => new V())
  const cut = nineCuts(layer, place, mobile)
  const jadeSparks = layer('Jade bursts', surface(19, 7, splinter), 95, foxFire, 46, 10)
  const sunSparks = layer('Amber bursts', surface(19, 7, splinter), 95, amber, 46, 10)
  function scatter(age, side, power, ox = 0, oz = 0, height = 1.08) {
    if (age < 0 || age > 0.37) return
    for (let i = 0; i < (mobile ? 19 : 29); i++) {
      const [p, q, w, f] = seeds[i + 31]
      const u = clamp(age / (0.17 + 0.2 * w))
      if (u >= 1) continue
      const a = TAU * p
      const dx = Math.cos(a) - side * 0.79,
        dy = q * 1.91 - 0.56,
        dz = Math.sin(a) * 0.83
      const span = power * (0.23 + 0.77 * f)
      const travel = span * (1 - (1 - u) ** 3)
      const length = span * (0.37 + 0.63 * sin(PI * u ** 0.59)) * (1 - u)
      spark(
        (i % 4 === 0) !== side < 0 ? sunSparks : jadeSparks,
        tx + c * (ox + dx * travel) + s * (oz + dz * travel),
        base + height + dy * travel - u * u * 0.54,
        tz - s * (ox + dx * travel) + c * (oz + dz * travel),
        (0.025 + 0.081 * q) * (1 - u),
        length,
        c * dx + s * dz,
        dy,
        -s * dx + c * dz,
      )
    }
  }
  let last,
    launched = 0,
    angle = 0,
    s = 0,
    c = 1,
    tx = 0,
    tz = 0,
    base = 0
  function place(batch, x, y, z, w, h, d, yaw = 0, tilt = 0, roll = 0) {
    if (batch.count >= batch.instanceMatrix.count || h < 0.0001) return
    obj.position.set(tx + c * x + s * z, base + y, tz - s * x + c * z)
    obj.rotation.set(tilt, angle + yaw, roll, 'YXZ')
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    batch.setMatrixAt(batch.count++, obj.matrix)
  }
  function spark(batch, x, y, z, w, h, dx = 0, dy = 1, dz = 0) {
    if (batch.count >= batch.instanceMatrix.count || h < 0.0001) return
    put(batch, batch.count++, x, y, z, dx, dy, dz, w, h, w)
  }
  function lightning(t, alpha) {
    if (alpha <= 0) return
    const beat = Math.floor(t * 24)
    for (let j = -2; j <= 2; j++) {
      let x = 0,
        z = 0,
        y = 0.14
      for (let k = 1; k <= 22; k++) {
        const u = k / 22
        const px =
          (j * 1.52 + 0.57 * sin(j + beat)) * u +
          0.28 * sin(k * 43 + j + beat) +
          0.37 * sin(k * 0.87 + j + beat)
        const pz = 0.44 * cos(k * 5 + beat) + u * 1.14 * sin(j)
        const py = 0.14 + u * (j === 0 ? 10 : 6.21)
        const dx = px - x,
          dz = pz - z
        spark(
          bolts,
          tx + x,
          base + y,
          tz + z,
          (j === 0 ? 0.174 : 0.061) * alpha * (1 - 0.72 * u),
          1.14 * Math.hypot(dx, py - y, dz),
          dx,
          py - y,
          dz,
        )
        x = px
        y = py
        z = pz
      }
    }
  }
  function leader(x, y, z, px, py, pz, width) {
    if (width < 0.002) return
    const dx = px - x,
      dz = pz - z
    spark(
      arcs,
      tx + c * x + s * z,
      base + y,
      tz - s * x + c * z,
      width,
      Math.hypot(dx, py - y, dz),
      c * dx + s * dz,
      py - y,
      -s * dx + c * dz,
    )
  }
  const impact = shrineStrike(layer, place, mobile)
  function shrine(t, m, confirmed) {
    const fall = t - m.hit[0],
      bolt = t - m.hit[1]
    if (fall < -0.445 || bolt > 0.616) return
    const fade = 1 - smooth(0.326, 0.614, bolt)
    const rise = clamp((fall + 0.442) / 0.442)
    const land = 3.66 * (1 - rise ** 3) + 0.098 * arch(fall / 0.123)
    const charge = envelope(bolt, -0.461, -0.045, 0.046, 0.351)
    const flash = envelope(bolt, -0.039, 0.003, 0.054, 0.277)
    const shock = envelope(fall, -0.016, 0.017, 0.057, 0.29)
    const z = 0.77
    const w = 0.84 + 0.16 * smooth(0.0, 0.814, rise)
    place(gate, 0, land, z, w, 1 - 0.039 * shock, 1)
    gate.on(smooth(0.01, 0.37, rise) * fade, t, 0.77 * charge + 0.37 * shock)
    const draw = envelope(bolt, -0.373, -0.124, -0.022, 0.126)
    const stem = smooth(-0.148, -0.008, bolt)
    for (let side = -1; side <= 1; side += 2) {
      const x = 2.13 * side
      const flame = fade * smooth(0.23, 0.73, rise)
      place(
        wick,
        side * 3.23 * w,
        land + 5.48,
        z,
        0.41 * flame,
        (1.236 + 0.76 * charge) * flame,
        0.37 * flame,
        0,
        0,
        -side * 0.47,
      )
      scatter(fall, side, 1.49, x, z, 0.17)
      for (let i = 0; i < 9; i++) {
        const u = (TAU * i) / 9
        place(
          i % 3 ? wick : flamelet,
          x + 0.19 * sin(u),
          0.04,
          z + 0.19 * cos(u),
          0.31 * shock,
          1.85 * shock,
          0.31 * shock,
          u,
          0.89,
        )
      }
      // The two lights and the altar crest form a circuit before discharge.
      const lamp = side * (2.68 + 0.065 * sin(17 * t) + 0.15 * charge)
      leader(lamp, 2.981, z, side * 2.15, 0.34, z, 0.069 * draw)
      leader(lamp, 2.981, z, 0, 3.97, z - 0.64, 0.107 * draw)
      leader(0, 3.97, z - 0.64, side * 0.29, 3.97 - 2.74 * stem, 0.16, 0.083 * draw * stem)
    }
    // Upper fork meets the crest first. The descending return stroke reaches
    // the target at the second gameplay marker.
    leader(0, 4.78, z, 0.57, 12.7, z, 0.146 * envelope(bolt, -0.219, -0.126, 0.083, 0.284))
    leader(0, 0.051, 0, 0, 5.09, z, 0.217 * flash)
    // Torn seals and chips of gilding lift into the charge. Each piece
    // arcs towards a lantern, then blows out from the discharge.
    const pull = envelope(bolt, -0.52, -0.21, 0.023, 0.41)
    for (let i = 0; i < (mobile ? 21 : 38); i++) {
      const [p, q, r, f] = seeds[i + 15]
      const fire = clamp((bolt + 0.49 - 0.14 * p) / 0.42)
      const eject = clamp((bolt + 0.008) / 0.46)
      const a = q * TAU + fire * 0.86
      const radius = 1.66 + 1.85 * r - 0.63 * fire + eject * 2.37
      const y = 0.08 + fire * (0.46 + 2.52 * f) + eject * (1.8 * p - 2.94 * eject)
      const k = pull * (0.41 + 0.64 * q)
      place(
        i % 4 ? fragments : slip,
        radius * sin(a),
        y,
        radius * cos(a),
        0.066 * k,
        0.37 * k,
        0.079 * k,
        a,
        fire * 4.2 + eject * 12 + q,
        fire * 4 * p + eject * 3,
      )
    }
    if (confirmed & 1) {
      scatter(fall, 0, 1.73, 0, 0, 0.48)
      for (let side = -1; side <= 1; side += 2) score(fall, 1.235 * side, 3.47, 0.81)
    }
    if (scar.count) scar.on(0.93, t, 1)
    if (confirmed & 2) {
      impact(bolt)
      scatter(bolt + 0.028, 0, 3.49, 0, 0, 0.29)
      petals(bolt, 3.73, 0.597, mobile ? 8 : 15)
    }
    const lift = smooth(0, 0.48, bolt)
    for (let i = -3; i <= 3; i++) {
      if (!i) continue
      const u = i * 0.526
      const scale = envelope(bolt, -0.447, -0.161, 0.166, 0.49)
      place(
        slip,
        u * (1 + lift * 1.28),
        3.041 + 0.48 * (u / 2.02) ** 2 + lift * 1.26,
        0.324 - lift * 1.56,
        0.082 * scale,
        0.722 * scale,
        0.52,
        0,
        PI - 0.36 * sin(i + 14 * t) + lift * 6,
        0.19 * sin(14 * t + i) + lift * i,
      )
    }
    if (arcs.count) arcs.on(1, t, charge)
  }
  function petals(t, power, life, n) {
    for (let j = 0; j < n; j++) {
      const [p, q, u, w] = seeds[j],
        age = t / (life * (0.64 + 0.36 * u))
      if (age < 0 || age >= 1) continue
      const a = p * TAU,
        r = (0.34 + 0.66 * w) * power * (1 - (1 - age) ** 3)
      const h = 0.24 + 4 * age * (1 - age) * power * (0.112 + 0.61 * q)
      const span = (1 - age) * (0.21 + 0.16 * w) * min(2, power)
      place(
        j % 3 ? fragments : slip,
        r * cos(a),
        h,
        r * sin(a),
        span * 0.22,
        span,
        span * 0.34,
        a,
        age * 11,
        age * 7 + p * 12,
      )
    }
  }
  function eruption(t, radius, span, duration, count) {
    const u = clamp(t / duration)
    if (u <= 0 || u >= 1) return
    const width = 1 - (1 - clamp(u * 2.44)) ** 3
    const height = arch(u ** 0.61) ** 0.73
    for (let i = 0; i < count; i++) {
      const [p, q, w] = seeds[i],
        a = (TAU * (i + 0.76 * p)) / count
      const r = (0.47 + 0.46 * q) * radius * width
      const h = span * height * (0.28 + w * 0.62)
      place(
        jet,
        0.22 * sin(a),
        0.04,
        0.22 * cos(a),
        r * 0.31,
        h,
        r * 0.31,
        a,
        -0.21 + 0.77 * w,
        0.25 * sin(i),
      )
      if (i % 2 === 0)
        place(
          fire,
          0.17 * sin(a),
          0.09,
          0.17 * cos(a),
          r * 0.19,
          h * 0.66,
          r * 0.37,
          a - 0.25,
          0.014,
          -0.12,
        )
    }
    jet.on(1 - smooth(0.63, 1, u), u * 1.29, 1)
    fire.on(1 - smooth(0.63, 1, u), u * 1.36, 1)
  }
  function shot(i, t, from, end, side, lift, radius, point) {
    if (t > end + 0.24) return
    const u = clamp((t - from) / (end - from))
    if (t <= from || !(launched & (1 << i))) origin[i].copy(point).add(offset)
    if (t < from - 0.21) return
    if (t >= from) launched |= 1 << i
    const o = start.copy(origin[i]).sub(offset)
    const curve = (k, out) => {
      const h = arch(k)
      out.set(
        lerp(o.x, tx, k) + c * h * side,
        lerp(o.y, base + 1.21, k) + h * lift,
        lerp(o.z, tz, k) - s * h * side,
      )
    }
    curve(u, head)
    curve(max(0, u - 0.06), prev)
    const h = radius * envelope(t, from - 0.208, from + 0.04, end, end + 0.092)
    dir.subVectors(prev, head)
    if (u === 0) dir.set(0, 1, 0)
    spark(i === 1 ? flamelet : wick, head.x, head.y, head.z, h, 2.76 * h, dir.x, dir.y, dir.z)
    const tail = clamp((t - from - 0.226) / (end - from))
    trails[i](curve, tail, u, radius * 0.67, 1 - smooth(end, end + 0.15, t), 1, t)
    if (t < end && u > 0)
      for (let j = 0; j < 12; j++) {
        const [a, b, d] = seeds[i * 8 + j]
        curve(max(0, u - 0.53 * d), v)
        spark(
          fragments,
          v.x + (a - 0.5) * 0.6,
          v.y + (b - 0.5) * 0.68,
          v.z,
          0.036,
          0.183,
          dir.x,
          dir.y,
          dir.z,
        )
        if (j < 3)
          spark(
            slip,
            v.x + (a - 0.5) * 0.48,
            v.y + (b - 0.5) * 0.54,
            v.z,
            0.073,
            0.34,
            dir.x,
            dir.y,
            dir.z,
          )
      }
  }
  function recall(t, m) {
    const age = t - m.hit[0],
      dt = t - m.hit[1]
    const u = (t - m.hit[0]) / (m.hit[1] - m.hit[0])
    const fade = envelope(t, 0.066, 0.37, 1.46, 1.846)
    // Match the tangent of the turn at each hit. The two outer segments
    // start and end at the moving lantern and have zero speed at its socket.
    const path = (k, out) => {
      const outer = k < 0 || k > 1
      const edge = k < 0 ? -1 : 1
      const v = clamp((k < 0 ? -k : k - 1) / 0.77)
      const h = 0.77 * v * (1 - v) * (1 - v)
      const dz = outer ? -PI * 2.65 * h : 0.465 * (1 - cos(TAU * k)) + 2.65 * sin(PI * k)
      const dx = outer ? edge * 1.63 * TAU * h : 1.63 * sin(TAU * k)
      out.set(
        tx + c * dx + s * dz,
        base + 1.23 + 0.133 * dz + 0.088 * cos(t * 15.8),
        tz - s * dx + c * dz,
      )
      if (outer) out.lerp(hero.yozora.point, smooth(0, 1, v))
    }
    path(u, head)
    path(u + 0.043, prev)
    path(u - 0.043, v)
    dir.subVectors(prev, v)
    const yaw = Math.atan2(dir.x, dir.z)
    const bank = smooth(-0.09, 0.27, u) * (1 - smooth(0.73, 1.09, u))
    fox(
      head.x,
      head.y,
      head.z,
      0.876 * fade,
      yaw,
      -Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) * 0.71 - 0.039,
      t,
      bank,
      fade,
      false,
      exp(-8 * min(abs(age), abs(dt))),
    )
    for (let i = 0; i < 2; i++) {
      const wake = (k, out) => {
        path(k, out)
        out.y += 0.21 * cos(k * 13 + i * PI)
      }
      trails[i](wake, u - 0.37, u - 0.083, 0.125 * fade, 0.77 * fade, 1, t)
    }
    if (dt > 0) eruption(dt, 3.2, 1.5, 0.49, 13)
  }
  function festival(m, t, confirmed) {
    const landing = m.hit[3],
      d = t - landing
    const grow = smooth(1.07, 1.64, t),
      dive = clamp(1 + d / 0.244) ** 2.14,
      release = smooth(0, 0.21, d)
    // Rise through a bank, track sideways across the first two cuts, then
    // climb into the pounce. Stay full size as the silhouette resolves.
    const entry = 1 - smooth(1.08, 1.89, t)
    const left = lunge(t - m.hit[0])
    const right = lunge(t - m.hit[1])
    const overhead = lunge(t - m.hit[2])
    const gather = smooth(2.89, 3.157, t)
    const stride = 1 - smooth(1.41, 2.03, t)
    const side = -2.26 * entry + 0.56 * stride + 1.48 * (left - right) - 0.64 * gather * (1 - dive)
    const py =
      3.88 -
      2.38 * entry +
      0.45 * stride -
      0.594 * left -
      0.525 * right -
      1.04 * overhead +
      1.24 * gather -
      3.14 * dive -
      0.76 * release
    const z =
      4.67 +
      2.76 * entry -
      1.42 * left -
      1.29 * right -
      1.16 * overhead +
      2.17 * gather -
      4.006 * dive -
      0.34 * release
    const yaw = angle + PI + Math.atan2(side, z) - 0.51 * entry + 0.19 * stride
    if (grow > 0.003)
      fox(
        tx + z * s + side * c,
        base + py,
        tz + z * c - side * s,
        1.57 - 0.39 * entry,
        yaw,
        -0.104 -
          0.31 * entry +
          0.082 * (left + right) +
          0.109 * overhead -
          0.12 * gather +
          0.485 * dive +
          0.285 * envelope(d, -0.271, -0.131, -0.084, -0.014),
        t,
        smooth(1.16, 1.995, t) * (1 - 0.64 * dive),
        grow * (1 - release),
        true,
        smooth(2.88, 3.4, t),
        tips,
        m.hit,
      )
    // Narrow streams of air peel away behind the shoulders only during
    // the accelerating dive. Leave the muzzle and paws clear at contact.
    const wake = envelope(d, -0.191, -0.066, -0.022, 0.049)
    if (wake > 0) {
      for (let j = 0; j < (mobile ? 9 : 15); j++) {
        const [p, q, r, f] = seeds[38 + j]
        const a = j * 2.4 + 0.16 * d
        const radial = 1.07 + 0.71 * q
        const dx = side + radial * cos(a)
        const dz = z - 1.24 + 1.51 * f
        const h = py + radial * sin(a) + 0.47 * (f - 0.46)
        spark(
          j % 4 ? jadeSparks : sunSparks,
          tx + c * dx + s * dz,
          base + h,
          tz - s * dx + c * dz,
          (0.021 + 0.054 * r) * wake,
          (1.25 + 3.82 * p) * wake,
          s - c * 0.16,
          0.64 + 0.12 * f,
          c + s * 0.16,
        )
      }
    }
    cut(t, m, tips, tx, base, tz, s, c)
    for (let i = 0; i < 9; i++) {
      const beat = i < 3 ? 0 : i > 5 ? 1 : 2
      const age = t - m.hit[beat]
      const k = envelope(age, -0.261, -0.169, -0.117, -0.045)
      if (k > 0)
        spark(
          beat === 1 ? flamelet : wick,
          tips[i].x,
          tips[i].y,
          tips[i].z,
          0.399 * k,
          1.35 * k,
          (i - 4) * -0.37,
          1,
          0.08,
        )
    }
    for (let i = 0; i < 3; i++) {
      const age = t - m.hit[i]
      if (confirmed & (1 << i)) {
        scatter(age, 1 - i, i === 2 ? 3.46 : 2.52)
        const axis = i === 2 ? -2.71 : i === 0 ? -2.06 : 2.06
        score(age, axis, i === 2 ? 4.11 : 4.93)
        score(age, axis + PI, i === 2 ? 3.15 : 3.96, 0.84)
        // A transient fan of hot splinters aligned with the cut, followed
        // by the low, branching fractures from the third contact.
        const shock = envelope(age, -0.005, 0.023, 0.041, 0.175)
        for (let j = 0; j < 9; j++) {
          const u = (TAU * j) / 9
          const h = (1.53 + 0.57 * cos(j * 2)) * shock
          place(
            j % 3 ? wick : flamelet,
            0,
            1.06,
            0,
            0.17 * shock,
            h,
            0.17 * shock,
            u,
            1.22 + 0.52 * sin(5 * j),
          )
        }
        if (i === 2 && age >= 0 && age < 0.28) {
          const k = 1 - smooth(0.032, 0.28, age)
          for (let j = 0; j < 8; j++) {
            const a = (j * TAU) / 8,
              r = (2.58 + sin(j * 13)) * smooth(-0.025, 0.108, age)
            leader(0, 0.18, 0, r * sin(a), 0.081, r * cos(a), 0.139 * k)
          }
          if (arcs.count) arcs.on(1, t, k)
        }
        petals(age, i === 2 ? 3.43 : 2.31, 0.47, 16)
      }
    }
    if (scar.count) scar.on(0.91, t, smooth(m.hit[1] - 0.01, m.hit[1] + 0.1, t))
    for (let j = 0; j < (mobile ? 21 : 38); j++) {
      const [p, q, w, k] = seeds[j]
      const born = (t * 0.61 + p) % 1,
        alpha = arch(born) * envelope(t, 0.46, 1.55, 3.012, 3.43)
      const rad = (1 - dive) * (3.49 + q * 3.54),
        u = k * TAU + t * 0.54
      place(
        slip,
        sin(u) * rad,
        0.39 + born * 7.32,
        cos(u) * rad,
        0.083 * alpha,
        0.48 * alpha,
        0.34 * alpha,
        u + 0.21,
        PI * 0.26 * sin(w * 9 + t * 3),
        sin(q * 5 + t * 2) * 0.59,
      )
    }
    if (d >= 0) {
      // Hit stop holds the first sampled frame. Show the opening blast on
      // that frame and converge back to the original decay by the recovery.
      const burst = d + 0.096 * (1 - smooth(0.09, 0.59, d))
      eruption(burst, 7.6, 4.93, 1.41, mobile ? 18 : 27)
      petals(burst, 8.93, 1.64, mobile ? 38 : 64)
      lightning(d, 1 - smooth(0.134, 0.446, d))
      for (let j = 0; j < 9; j++) {
        const u = (TAU * j) / 9,
          r = 5.47 * (1 - (1 - clamp(burst / 0.73)) ** 3)
        const h = arch(burst / 1.24) * 2.33
        place(flamelet, r * sin(u), 0.12, r * cos(u), 0.31 * h, h, 0.31 * h, u, 0.52)
      }
    }
  }
  return (g) => {
    if (!g.yozora || g.field?.down) {
      last = null
      return
    }
    for (const o of batches) o.count = 0
    const a = g.action,
      point = hero.yozora.point
    if (a !== last) {
      last = a
      launched = 0
    }
    const active = a && a.id !== 'dash'
    const id = active ? a.id : '',
      t = active ? a.t : 0,
      m = active ? g.moves[id] : null
    offset.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
    angle = active && g.distance > 0.001 ? Math.atan2(-g.x, -g.z) : g.yaw
    s = sin(angle)
    c = cos(angle)
    const dist = active ? min(g.distance, m.reach) : g.distance
    tx = g.x + s * dist
    tz = g.z + c * dist
    base = 0
    const charge = active ? envelope(t, 0, 0.19, m.cancel - 0.12, m.length) : 0
    const r = id === 'r'
    glow.position.copy(point)
    glow.color.set(0xffac56)
    glow.intensity = charge * (r ? 3.46 : 1.43)
    for (let i = 0; i < 3; i++) {
      const q = g.time * 2.22 + (i * TAU) / 3,
        b = 0.316 + charge * (r ? 0.016 : 0.154),
        w = (r ? 0.026 : 0.065) + charge * (r ? 0.012 : 0.048)
      spark(
        i === 1 ? flamelet : wick,
        point.x + sin(q) * b,
        point.y + 0.17 * cos(q * 2) - 0.14,
        point.z + cos(q) * b,
        w,
        w * 3.39,
        0.29 * cos(q),
        1,
        -0.29 * sin(q),
      )
    }
    if (active) {
      if (m.launch)
        for (let i = 0; i < m.hit.length; i++) {
          const side = id === 'q' ? [-2.08, 2.12, 0.31][i] : id === 'a' ? -0.66 : 0.89
          shot(
            i,
            t,
            m.launch[i],
            m.hit[i],
            side,
            id === 'q' && i === 2 ? 1.77 : 0.62 + i * 0.41,
            id === 'q' || id === 'c' ? 0.319 : 0.216,
            point,
          )
        }
      if (id === 'q' && t > m.hit[2]) eruption(t - m.hit[2], 2.57, 1.62, 0.43, 11)
      if (id === 'e') shrine(t, m, a.confirmed)
      if (id === 'f') recall(t, m)
      if (r) festival(m, t, a.confirmed)
      if (!r && id !== 'e')
        for (let i = 0; i < m.hit.length; i++) {
          if (!(a.confirmed & (1 << i))) continue
          const d = t - m.hit[i]
          if (d < 0 || d > 0.52) continue
          petals(d, 1.78, 0.52, 16)
          const h = 1 - smooth(0.03, 0.36, d)
          for (let j = 0; j < 7; j++) {
            const q = (j * TAU) / 7
            place(
              i % 2 ? wick : flamelet,
              0.16 * sin(q),
              1.08,
              0.16 * cos(q),
              0.19 * h,
              1.46 * h,
              0.19 * h,
              q,
              1.45 + 0.42 * cos(j * 4),
            )
          }
        }
    }
    for (const o of [wick, flamelet, fragments, slip, bolts, jadeSparks, sunSparks])
      if (o.count) o.on(1, g.time, charge)
  }
}
