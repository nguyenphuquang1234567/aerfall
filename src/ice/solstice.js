import * as T from 'three'
import { gate } from './actor'
import { smooth as s } from '../combat'
import { TAU } from '../mesh'
import { joints, links } from './dragon'
const { sin, cos, PI, exp, max } = Math

// The lake dragon has no grounded stance. Its ventral scales follow the
// moving curl of a wave, then its head breaks out and aims independently.
export function undertow(ctx, mesh, spine, charge, spray, banks) {
  const { spark, noise } = ctx
  const head = new T.Vector3(),
    tip = new T.Vector3(),
    hit = new T.Vector3()
  const up = new T.Vector3(0, 1, 0),
    right = new T.Vector3(),
    along = new T.Vector3(),
    normal = new T.Vector3()
  const pivot = new T.Vector3(),
    v = new T.Vector3(),
    scale = new T.Vector3()
  const jaw = new T.Matrix4(),
    tilt = new T.Matrix4()
  const base = new T.Quaternion(),
    look = new T.Quaternion()
  const current = new T.Matrix4()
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
    const rise = s(9.57, 11.37, t),
      arc = s(12.77, 14.23, t)
    const leave = s(14.92, 16.12, t)
    const pulse = gate(t, 10.5, 11.48, 13.19, 13.81)
    const coil = gate(t, 10.18, 11.51, 12.78, 14.06)
    const bring = gate(t, 9.62, 11.39, 15.09, 16.12)
    let focus = 0,
      site = -1
    hit.set(0, 0, 0)
    for (let i = 0; i < a.spots.length; i++) {
      const m = a.spots[i]
      if (!m.brand) continue
      const d = t - m.time
      const u = s(-0.89, -0.44, d)
      hit.lerp(v.set(m.x, 0.13, m.z), u)
      focus = max(focus, u)
      if (d > -0.52 && d < 0.43) site = i
      if (d < -0.43 || d > 1.16) continue
      banks.plant(m.x, m.z, m.yaw, 0.77, d, 0.17, m.i === 4 ? 1 : -1, m.w, m.h, 0)
      if (d < 0.83) spray.freeze(m, d, budget * (1 - s(0.34, 0.83, d)), 0.18)
    }
    focus *= 1 - s(13.12, 13.9, t)
    // Curl up behind her into a broken vertical S. At release the crest
    // outruns the rest of the body. The taper unwinds from the tail first.
    const angle = -3.83 + 4.5 * rise - 0.56 * coil + 0.12 * sin(4 * t) - 0.6 * arc + 0.86 * leave
    let lastRadius = 1
    for (let j = links - 1; j >= 0; j--) {
      const f = j / (links - 1),
        q = angle + f * 5.82
      const swell = 1 + 0.09 * sin(t * 3.43 + f * 12)
      const R = 4.37 * swell * (1 - 0.26 * f)
      const x = R * cos(q) - 1.84 * arc + 1.66 * leave
      const y =
        3.98 +
        R * 0.81 * sin(q) +
        0.85 * coil +
        arc * (0.88 + 1.93 * (1 - s(0.01, 0.34, f))) +
        0.51 * cos(t * 3.67 - f * 12) +
        1.31 * leave
      const z =
        -2.02 -
        1.04 * sin(2.01 * q) +
        2.43 * cos(q) * coil -
        2.04 * f +
        1.21 * sin(t * 2.76 + f * 4.4) -
        2.38 * arc
      pivot.set(x, y, z)
      const reveal =
        s(9.53 + 1.37 * f, 10.17 + 1.56 * f, t) *
        (1 - s(14.57 + 0.93 * (1 - f), 15.23 + 0.89 * (1 - f), t))
      const r = (1.27 + 0.51 * (1 - s(0.02, 0.23, f))) * reveal
      pivot.y -= 4.85 * (1 - reveal) * (1 - rise)
      if (j < links - 1) along.subVectors(pivot, v).normalize()
      else along.set(0, 1, 0)
      right.set(cos(q), sin(q), 0.19 * sin(12 * f + 2 * t))
      normal.crossVectors(along, right).normalize()
      right.crossVectors(normal, along).normalize()
      base.setFromRotationMatrix(current.makeBasis(right, normal, along))
      // Steer the last five neck plates toward the skull before opening.
      if (j < 10) {
        if (j === 0) head.copy(pivot)
        const dx = hit.x - a.x,
          dz = hit.z - a.z
        tip
          .set(a.c * dx - a.s * dz, hit.y, a.s * dx + a.c * dz)
          .sub(pivot)
          .normalize()
        const target = right.set(-1.12, -0.084, 0.5).normalize().lerp(tip, focus).normalize()
        current.lookAt(target, normal.set(0, 0, 0), up)
        look.setFromRotationMatrix(current)
        base.slerp(look, 1 - s(0.01, 0.142, f))
      }
      spine[joints.chain + j].compose(pivot, base, scale.setScalar(r))
      v.copy(pivot)
      lastRadius = r
      if (j % 3 === 0 && r > 0.1) {
        world(tip.copy(pivot), a)
        spark(tip.x, tip.y, tip.z, 1.42 * r, 0, 0.06, 0.095 * bring, q)
      }
    }
    // The four feet and wing spars fold away completely into the spindrift.
    for (let j = 2; j < joints.chain; j++) spine[j].makeScale(0, 0, 0).setPosition(head)
    spine[0].copy(spine[joints.chain])
    const open =
      0.09 +
      0.62 * pulse +
      0.23 * gate(t, 11.26, 11.74, 11.99, 12.28) +
      0.27 * gate(t, 12.38, 12.86, 13, 13.37)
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
      const force = gate(d, -0.52, -0.37, 0.12, 0.43)
      world(tip.set(0, -0.57, 1.37).applyMatrix4(spine[0]), a)
      hit.set(m.x, 0.13, m.z)
      along.set(0, 0, 1).applyQuaternion(base)
      const X = along.x,
        Z = along.z
      along.set(a.c * X + a.s * Z, along.y, a.c * Z - a.s * X)
      spray.draw(
        a,
        site,
        tip,
        hit,
        along,
        force,
        budget,
        d + 0.52,
        1.15 * s(-0.52, -0.02, d),
        0.87,
        s(0.04, 0.43, d),
      )
      spark(tip.x, tip.y, tip.z, 1.61, 2, 0, 0.74 * force)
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
    stream.whirl(a, t, 2.05, 5.39, gate(t, 2.05, 2.89, 4.71, 5.39), 1.78, false)
    stream.whirl(a, t, 6.24, 9.22, gate(t, 6.24, 7.24, 8.61, 9.22), 2.43, true)
    stream.whirl(a, t, 9.87, 14.38, gate(t, 9.87, 10.91, 13.45, 14.38), 4.46, true)
    const seal = gate(t, 8.92, 9.81, 10.93, 11.65)
    if (seal > 0) kit.flake(a.x, 7.13, a.z, a.yaw, 0.11 * sin(t), -1.28, 5.73, seal, 0.88)
    // Three streaks of ice peel off the moving skate. Keep them behind
    // the supporting leg and let the chips return to the lake under gravity.
    if (t > 2.21 && t < 6.1) {
      for (let j = 0; j < 97 * budget; j++) {
        const k = j * 4 + 1820
        const age = noise[k] * 0.5
        const u = t - age
        const life = gate(u, 2.21, 2.76, 5.36, 5.6)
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
      if (stamp >= 0) ctx.shatter(X, 0.05, Z, stamp, 1.81, 0, 1181)
      if (!reduced && stamp > -0.092 && stamp < 0.58)
        ctx.pipe.focusImpact(toe.x, 0.13, toe.z, stamp, 0.62 * exp(-max(0, stamp) * 6), false)
      kit.flake(X, 0.051, Z, a.yaw, 0, -PI / 2, 2.71, gate(stamp, -0.17, 0.07, 0.21, 1.19), 0.81)
    }
    const halo = gate(t, 12.79, 13.98, 15.47, 16.27)
    if (halo > 0) {
      const radius = 3.24 + 0.27 * sin(2 * t)
      kit.flake(
        f.ox - 1.23 * a.s,
        a.height(t) + 1.27,
        f.oz - 1.23 * a.c,
        a.yaw,
        0.16 * sin(t * 2.4),
        -0.17,
        radius,
        halo,
        0.91,
      )
      for (let j = 0; j < 12; j++) {
        const angle = (TAU * j) / 12 + 0.14 * sin(2 * t)
        const u = sin(angle),
          v = cos(angle),
          r = radius * 1.6
        const x = f.ox + r * u * a.c - 0.79 * a.s,
          z = f.oz - r * u * a.s - 0.79 * a.c
        kit.blade(
          x,
          a.height(t) + 1.19 + r * v,
          z,
          u * a.c,
          v,
          -u * a.s,
          2.32,
          1.39,
          t + j,
          halo,
          0.71,
          noise[215 + j],
        )
      }
    }
    // Swords hanging by their crossguards rain outside each refuge. The
    // same displacement and orientation are used for the blue floor print.
    for (let i = 0; i < a.spots.length; i++) {
      const m = a.spots[i],
        d = t - m.time
      if (d > 1.64 || m.i < a.clearedBeats) continue
      if (m.bend) stream.cut(m, t, 0, budget)
      if (m.refuge && d > -0.78 && d < 0.69) {
        for (let j = 0; j < 45 * budget; j++) {
          const angle = j * 2.399,
            k = 2201 + 5 * j
          const r = 2.14 + noise[k] * 6.42
          const x = m.x + cos(angle) * r,
            z = m.z + sin(angle) * r
          if (Math.hypot(x, z) > 13.38) continue
          const u = d - 0.09 * noise[k + 1]
          const fall = s(-0.54, 0, u)
          const y = (1 - fall) * (6 + noise[k + 2] * 4)
          const l = (1.34 + 1.04 * noise[k + 3]) * (1 - 0.45 * s(3.6, 7, r))
          const life = gate(u, -0.74, -0.49, 0.09, 0.61)
          kit.blade(
            x,
            y,
            z,
            0.15 * cos(angle),
            -1,
            0.15 * sin(angle),
            l,
            0.85,
            angle,
            life,
            0.57,
            noise[k],
          )
          if (u > 0) spark(x, 0.26, z, 0.69, 1, 0.1, 0.86 * life, angle)
        }
      }
      if (m.i === 8 && d > 0) ctx.shatter(m.x, 0.13, m.z, d, 2.18, 0, 2251, true)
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
    if (blaze > -0.95 && blaze < 1.65) {
      const compress = gate(blaze, -0.95, -0.24, -0.014, 0)
      const power = gate(blaze, -0.033, 0.051, 0.23, 1.34)
      const Y = boss.face.y - 0.38
      spark(f.ox, Y, f.oz, 1.38, 1, 0.02, compress * 1.3, t)
      if (blaze < 0) {
        const light = gate(blaze, -0.94, -0.67, -0.07, 0)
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
            3.49 - 2.81 * compress,
            0.75,
            angle,
            light,
            0.49,
            noise[i],
          )
        }
      }
      stream.beam(a.x, 0.03, a.z, t, power)
      for (let j = 0; j < 255 * budget; j++) {
        const k = 2600 + 6 * j
        const phase = TAU * noise[k],
          along = noise[k + 1]
        const v = max(0, blaze - 0.151 * noise[k + 2])
        const r =
          (0.18 + 6.72 * (1 - s(-0.95, -0.1, blaze))) * Number(blaze < 0) + v * (4.51 + 13 * along)
        const x = a.x + r * cos(phase),
          z = a.z + r * sin(phase)
        const y = Y + (noise[k + 3] - 0.5) * r * 0.75 + v * (11 - 9 * v)
        const w = (0.021 + 0.132 * noise[k + 4]) * (compress + power)
        gem(x, y, z, w, w * (1.56 + noise[k + 5] * 5), w * 0.36, phase, v * 6, j + v * 3.71, 0x78deff)
        spark(x, y, z, w * 4, 1, 0.07, (power + compress) * 0.82, phase)
      }
    }
    kit.bloom(a.x, a.z, a.yaw, t - 18.79, 3.07, 2.21, budget)
  }
}
