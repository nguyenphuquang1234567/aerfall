import * as T from 'three'
import { gate } from './actor'
import { smooth as s } from '../combat'
import { TAU } from '../mesh'
import { joints, links } from './dragon'
import { tideSpine } from './tideSpine'
const { sin, cos, PI, exp, max } = Math

// The lake dragon has no grounded stance. Its ventral scales follow the
// moving curl of a wave, then its head breaks out and aims independently.
export function undertow(ctx, mesh, spine, charge, spray, banks, silk) {
  const { spark, noise } = ctx
  const pose = tideSpine(spine)
  const tip = new T.Vector3(),
    hit = new T.Vector3(),
    along = new T.Vector3(),
    v = new T.Vector3()
  const jaw = new T.Matrix4(),
    tilt = new T.Matrix4()
  function world(p, a) {
    const x = p.x,
      z = p.z
    return p.set(a.x + a.c * x + a.s * z, p.y, a.z - a.s * x + a.c * z)
  }
  return function swim(a, t, budget) {
    if (t < 9.55 || t >= 16.12) return
    mesh.visible = true
    mesh.position.set(a.x, 0, a.z)
    mesh.rotation.y = a.yaw
    const pulse = gate(t, 10.5, 11.48, 13.19, 13.81)
    const bring = gate(t, 9.62, 11.39, 15.09, 16.12)
    let focus = 0,
      site = -1
    hit.set(0, 0, 0)
    for (let i = 0; i < a.spots.length; i++) {
      const m = a.spots[i]
      if (!m.brand) continue
      const d = t - m.time
      const u = s(m.brand === 1 ? -1.33 : -0.98, -0.47, d)
      hit.lerp(v.set(m.x, 0.13, m.z), m.brand === 1 ? 1 : u)
      focus = max(focus, u)
      if (d > -0.62 && d < 0.462) site = i
      if (d < -0.43 || d > 1.16) continue
      banks.plant(m.x, m.z, m.yaw, 0.77, d, 0.17, m.i === 4 ? 1 : -1, m.w, m.h, 0)
      if (d < 0.83) spray.freeze(m, d, budget * (1 - s(0.34, 0.83, d)), 0.18)
    }
    focus *= 1 - s(13.12, 13.9, t)
    const lastRadius = pose(a, t, hit, focus)
    const open =
      0.09 +
      0.39 * pulse +
      0.39 * gate(t, 11.26, 11.77, 12.18, 12.47) +
      0.42 * gate(t, 12.42, 12.86, 13.21, 13.54)
    jaw.makeTranslation(0, -0.13, 0.11)
    jaw.multiply(tilt.makeRotationX(open)).multiply(tilt.makeTranslation(0, 0.13, -0.11))
    spine[1].multiplyMatrices(spine[0], jaw)
    charge.value = 0.76 + 1.18 * pulse
    for (let side = -1; side <= 1; side += 2) {
      world(tip.set(0.58 * side, 0.157, 0.71).applyMatrix4(spine[0]), a)
      spark(tip.x, tip.y, tip.z, lastRadius * 0.35, 1, 0.02, bring * 0.84, 0.24)
    }
    if (site !== -1) {
      const m = a.spots[site],
        d = t - m.time
      const force = gate(d, -0.129, -0.076, 0.357, 0.462)
      world(tip.set(0, -0.49, 1.09).applyMatrix4(spine[0]), a)
      hit.set(m.x, 0.13, m.z)
      along.set(0, 0, 1).transformDirection(spine[0])
      const X = along.x,
        Z = along.z
      along.set(a.c * X + a.s * Z, along.y, a.c * Z - a.s * X)
      // The eye contracts into the jaws, then the pressure front races
      // to the print in six frames. A second front fires at the other mark.
      const draw = gate(d, -0.62, -0.17, -0.12, -0.04)
      const glare = gate(d, -0.16, -0.087, -0.019, 0.15)
      if (draw > 0)
        for (let j = 0; j < 97 * budget; j++) {
          const k = 220 + 3 * j,
            q = (noise[k] + d * 1.78 + 2) % 1
          const r = (1 - q) ** 2 * (1.3 + 1.87 * noise[k + 1])
          const phi = TAU * noise[k + 2] + 1.8 * q
          spark(
            tip.x + r * cos(phi),
            tip.y + r * sin(phi),
            tip.z + r * 0.61 * cos(phi * 2),
            0.04 + 0.11 * q,
            1,
            0.06,
            draw * sin(q * PI),
            phi,
          )
        }
      spark(tip.x, tip.y, tip.z, 1.17 * draw + 2.88 * glare, 1, 0, draw + 0.94 * glare, 0.18)
      if (force > 0) {
        const front = 1.08 * s(-0.121, 0, d)
        const back = s(0.297, 0.451, d)
        silk.fire(tip, hit, d, front, back, force, budget)
        spray.draw(a, site, tip, hit, along, force, budget, d + 0.52, front, 0.87, back)
      }
      spark(tip.x, tip.y, tip.z, 1.83 + glare, 2, 0, 1.29 * force + 0.49 * draw)
    }
    for (let j = 0; j < 158 * budget; j++) {
      const k = 542 + 3 * j,
        f = (noise[k] + t * 0.31) % 1
      const M = spine[joints.chain + Math.floor(f * (links - 1))]
      world(tip.set(1.21 * sin(j + t), 1.2 * cos(j + t), 0).applyMatrix4(M), a)
      const alpha = bring * sin(PI * f) * sin(t * 4 + j) ** 4
      spark(tip.x, tip.y, tip.z, 0.13 + 0.61 * noise[k + 1], j % 3 ? 0 : 1, 0.04, 0.64 * alpha, j)
    }
  }
}

export function solstice(ctx, kit, stream) {
  const { boss, spark, noise, gem } = ctx
  const finger = new T.Vector3(),
    toe = new T.Vector3()
  return function update(a, f, budget, reduced) {
    if (a?.id !== 'solstice') return
    const t = a.t
    const seed = gate(t, 0.69, 1.02, 2.09, 2.48) + gate(t, 19.63, 20, 20.49, 20.93)
    if (seed > 0) {
      finger.set(0, 0.023, 0).applyMatrix4(boss.finger.matrixWorld)
      const x = f.ox + finger.x,
        z = f.oz + finger.z,
        y = finger.y + 0.078
      kit.flake(x, y, z, a.yaw, 0.24 * sin(t * 4), -0.09, 0.065, seed, 1.1)
      spark(x, y, z, 0.117, 2, 0.04, 0.36 * seed)
      spark(x, y, z, 0.108, 1, 0.13, 0.48 * seed, 0.47)
      for (let j = 0; j < 39 * budget; j++) {
        const u = (t * 0.9 + noise[j]) % 1,
          r = 0.023 + 0.151 * u
        spark(
          x + r * cos(j),
          y + r * sin(j),
          z - u * 0.17,
          0.004 + 0.024 * noise[j + 93],
          1,
          0.14,
          seed * sin(PI * u),
          j,
        )
      }
    }
    if (t > 2.1 && t < 5.78) {
      stream.trace(
        a,
        0,
        gate(t, 2.1, 2.48, 3.13, 3.47) +
          gate(t, 3.52, 3.84, 4.17, 4.57) +
          gate(t, 4.72, 5.07, 5.41, 5.73),
      )
      stream.trace(a, 1, gate(t, 2.57, 3.09, 3.54, 3.94) + gate(t, 4.33, 4.86, 5.33, 5.78))
      stream.trace(a, 2, gate(t, 3.46, 3.77, 4.02, 4.48))
    }
    stream.whirl(a, t, 6.24, 9.22, gate(t, 6.24, 7.24, 8.61, 9.22), 2.43)

    const seal = gate(t, 8.92, 9.81, 12.95, 13.61)
    if (seal > 0) kit.flake(a.x - a.s, 9.06, a.z - a.c, a.yaw, 0.11 * sin(t), -1.35, 6.38, seal, 0.86)
    // Chips linger behind the takeoff, then drop under gravity.
    if (t > 2.21 && t < 6.1) {
      for (let j = 0; j < 97 * budget; j++) {
        const k = j * 4 + 1820
        const age = noise[k] * 0.5
        const u = t - age
        const life =
          gate(u, 2.49, 2.55, 2.64, 2.91) +
          gate(u, 3.57, 3.61, 3.67, 3.79) +
          gate(u, 5.08, 5.15, 5.21, 5.42)
        const dx = a.side(u) + age * (noise[k + 1] - 0.5) * 1.83
        const dz = a.front(u) + age * (noise[k + 2] - 0.5) * 1.3
        const y = 0.054 + age * (1.31 + 2.31 * noise[k + 3]) - 8.3 * age * age
        if (y < 0 || life < 0.01) continue
        const x = a.x + a.c * dx + a.s * dz,
          z = a.z - a.s * dx + a.c * dz
        const w = 0.024 * life * (1 - age * 1.97)
        gem(x, y, z, w * 0.45, w * 1.93, w, j, age * 4, j + t, 0xb1eaff)
        spark(x, y, z, w * 5, 1, 0.03, 0.74 * life, t)
      }
    }
    const stamp = t - 5.74
    if (stamp > -0.21 && stamp < 1.44) {
      toe.setFromMatrixPosition(boss.toe.matrixWorld)
      const X = a.x + 1.12 * a.s,
        Z = a.z + 1.12 * a.c
      // The heel carves two low rooster tails, leaving the leading shin clear.
      if (stamp >= 0)
        for (let i = 0; i < 121 * budget; i++) {
          const k = 1171 + 5 * i,
            side = i % 2 ? 1 : -1
          const age = stamp - 0.087 * noise[k]
          if (age < 0) continue
          const q = 0.52 + noise[k + 1] * 0.88
          const spread = side * (0.16 + 3.59 * q * (1 - exp(-age * 4.14)))
          const back = age * (-0.63 - 3.87 * noise[k + 2]) + noise[k + 1] * 0.34
          const y = 0.063 + age * (1.52 + 4.46 * noise[k + 3] - 9.37 * age)
          if (y < 0) continue
          const x = X + a.c * spread + a.s * back,
            z = Z - a.s * spread + a.c * back
          const w = (0.015 + 0.048 * noise[k + 4] ** 2) * (1 - s(0.18, 0.71, age))
          gem(
            x,
            y,
            z,
            w,
            w * (2.76 + q * 3.47),
            w * 0.46,
            age * 0.9,
            a.yaw - side * 0.27,
            -side * (0.97 + age * 2.37),
            0xbfe9ff,
          )
          if (i % 3 === 0) spark(x, y, z, w * 5.71, 1, 0.03, 0.56, side * age)
        }
      if (!reduced && stamp > -0.092 && stamp < 0.58)
        ctx.pipe.focusImpact(toe.x, 0.13, toe.z, stamp, 0.62 * exp(-max(0, stamp) * 6), false)
      kit.flake(X, 0.051, Z, a.yaw, 0, -PI / 2, 2.71, gate(stamp, -0.17, 0.07, 0.21, 1.19), 0.81)
    }
    const halo = gate(t, 12.79, 13.98, 15.47, 16.27)
    if (halo > 0) {
      const radius = 2.83 + 0.17 * sin(2 * t)
      kit.flake(
        f.ox - 1.23 * a.s,
        a.height(t) + 1.27,
        f.oz - 1.23 * a.c,
        a.yaw,
        0.16 * sin(t * 2.4),
        -0.17,
        radius,
        halo,
        0.61,
      )
      for (let j = 0; j < 6; j++) {
        const angle = (TAU * (j + 0.5)) / 6 + 0.16 * sin(2.4 * t)
        const u = sin(angle),
          v = cos(angle),
          r = radius * (1.24 + 0.12 * sin(4 * t + j))
        const x = f.ox + r * u * a.c - 0.79 * a.s,
          z = f.oz - r * u * a.s - 0.79 * a.c
        kit.blade(
          x,
          a.height(t) + 1.19 + r * v,
          z,
          u * a.c,
          v,
          -u * a.s,
          1.37,
          0.89,
          t + j,
          halo,
          0.45,
          noise[215 + j],
        )
      }
    }
    for (let i = 0; i < a.spots.length; i++) {
      const m = a.spots[i],
        d = t - m.time
      if (d > 1.64 || m.i < a.clearedBeats) continue
      if (m.bend) stream.cut(m, t, 0, budget)
      if (m.i === 8) {
        stream.fissure(a, m.x, 0.071, m.z, d, 3.23, budget, true)
        if (d > 0) ctx.shatter(m.x, 0.13, m.z, d, 1.74, 0, 2251, true)
      }
      if (m.petal && i === a.spots.length - 1) kit.burst(a, m, d, budget)
    }
    // A last facet appears between her fingers, then pulls the crown
    // back in. The travelling light goes from the actual palm to her core.
    const pinch = gate(t, 15.37, 16.02, 16.71, 17.2)
    if (pinch > 0) {
      const w = s(16.09, 16.91, t)
      const x = f.ox + boss.right.x * (1 - w),
        z = f.oz + boss.right.z * (1 - w)
      const y = boss.right.y * (1 - w) + (boss.face.y - 0.38) * w
      kit.flake(x, y + 0.137, z, a.yaw, 1.31 * t, -0.16, 0.17, pinch, 0.97)
      spark(x, y + 0.12, z, 0.41, 1, 0.09, 0.82 * pinch, -0.23)
      spark(x, y + 0.12, z, 0.23, 2, 0.16, 0.34 * pinch)
    }
    const blaze = t - a.beats.at(-1)
    if (blaze > -0.95 && blaze < 1.65 && !(a.clearedBeats > 9)) {
      const compress = gate(blaze, -0.95, -0.24, -0.014, 0)
      const power = gate(blaze, -0.033, 0.051, 0.23, 1.34)
      const Y = boss.face.y - 0.38
      const focus = gate(blaze, -0.52, -0.153, -0.031, 0.059)
      const flareX = f.ox + 0.53 * a.s,
        flareZ = f.oz + 0.53 * a.c
      spark(flareX, Y + 0.046, flareZ, 0.274, 1, 0.04, focus * 0.58, 0.49)
      spark(flareX, Y + 0.046, flareZ, 0.218, 2, 0.03, focus * 0.52)
      spark(flareX, Y + 0.046, flareZ, 1.38, 3, 0.05, focus * 0.85, 0.025)
      if (blaze < 0) {
        const light = gate(blaze, -0.94, -0.67, -0.39, -0.167)
        for (let i = 0; i < 19; i++) {
          const angle = (TAU * i) / 19 + 2.12 * compress
          const radius = 0.35 + (1 - s(-0.95, -0.1, blaze)) * (6.48 + noise[i] * 3.85)
          const x = cos(angle),
            z = sin(angle),
            y = 0.54 * sin(3 * angle + blaze)
          kit.blade(
            f.ox + x * radius,
            Y + y * radius,
            f.oz + z * radius,
            -x,
            -y,
            -z,
            (3.49 - 2.81 * compress) * light,
            0.75,
            angle,
            light,
            0.49,
            noise[i],
          )
        }
      }
      // Keep the column behind her silhouette. The point that ignites
      // it travels from the right hand to the chest, then tears outward.
      stream.beam(a.x - 1.52 * a.s, 0.03, a.z - 1.52 * a.c, t, power)
      stream.fissure(a, f.ox - 0.51 * a.s, Y, f.oz - 0.51 * a.c, blaze, 9.71, budget)
      const peak = gate(blaze, -0.044, 0.012, 0.04, 0.174)
      spark(flareX, Y, flareZ, 3.89 * peak, 1, 0.037, (reduced ? 0.47 : 1) * (1.11 * peak))
      spark(flareX, Y, flareZ, 2.31 * peak, 2, 0.031, (reduced ? 0.48 : 1) * peak)
      for (let j = 0; j < 255 * budget; j++) {
        const k = 2600 + 6 * j
        const phase = TAU * noise[k],
          along = noise[k + 1]
        const v = max(0, blaze - 0.151 * noise[k + 2])
        if (blaze >= 0 && !v) continue
        const r =
          (0.18 + 6.72 * (1 - s(-0.95, -0.1, blaze))) * Number(blaze < 0) + v * (4.51 + 13 * along)
        const x = a.x + r * cos(phase),
          z = a.z + r * sin(phase)
        const y = Y + (noise[k + 3] - 0.5) * r * 1.67 + v * (6 + noise[k + 2] * 11 - 9 * v)
        const breakUp = 1 - s(-0.47, -0.209, blaze)
        const w = (0.021 + 0.132 * noise[k + 4]) * (compress * breakUp + power * s(0.021, 0.214, v))
        if (w < 0.0001) continue
        gem(x, y, z, w, w * (1.56 + noise[k + 5] * 5), w * 0.36, phase, v * 6, j + v * 3.71, 0x78deff)
        spark(x, y, z, w * 4, 1, 0.07, (power + compress) * 0.82, phase)
      }
    }
    kit.bloom(a.x, a.z, a.yaw, t - 18.79, 3.07, 2.21, budget)
  }
}
