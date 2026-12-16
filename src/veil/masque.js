import { verdict } from './verdict'
import { smooth } from '../combat'
import { imprintTime } from './duel'
const { sin, cos, PI, abs, atan2, hypot } = Math
const mint = 0x67ffed,
  pearl = 0xe0ffff,
  garnet = 0xff164b,
  quicksilver = 0x7cd8ff,
  gilt = 0xffbd75
const blade = 0,
  fire = 2,
  rip = 4
const fall = (a, b, t) => 1 - smooth(a, b, t)

export function masquerade(draw, pipe, chips, seed) {
  const { stroke, shard, thorn, glass, crest } = draw
  function trace(a, f) {
    const age = a.t - a.beats[0],
      lock = smooth(imprintTime, imprintTime + 0.15, a.t)
    const live = fall(0.16, 0.89, age),
      buckle = smooth(-0.16, -0.084, age) * fall(-0.03, 0, age)
    const strike = smooth(-0.012, 0.092, age) * fall(0.21, 0.85, age)
    let x = a.snap.x,
      z = a.snap.z
    // Place rosettes by distance, not frame count. A stationary target gets a
    // single claw, a dash leaves a hooked hedge all the way to the endpoint.
    let j = 0,
      next = 0
    for (const p of a.marks[0]) {
      const l = p.d * 2
      while (next <= l && j < 17) {
        const cx = x + p.s * next,
          cz = z + p.c * next
        const appear = smooth(0.0, 0.19, a.t - j * 0.028)
        const power = live * appear
        const push = age - 0.034 * seed(j),
          spring = smooth(-0.01, 0.098, push)
        const grow =
          spring * (1 + 0.23 * fall(0.091, 0.224, push)) * fall(0.24 + 0.09 * seed(j), 0.77, push)
        const root = 0.18 + 0.14 * lock + 0.09 * sin(j + a.t * 9)
        const h = (root * (1 - 0.86 * buckle) + (2.86 + 1.41 * seed(j + 3)) * grow) * power
        const theta = j * 2.399
        for (let k = -1; k <= 1; k++) {
          const turn = theta + (k < 0 ? PI : 0)
          const shift = k * 0.97
          const tx = cx + cos(theta) * shift,
            tz = cz - sin(theta) * shift
          const scale = k === 0 ? 1 : 0.71
          thorn(
            tx,
            0.012,
            tz,
            0,
            turn,
            k === 0 ? 0.11 : 0.18 + 0.24 * grow,
            1.34 * scale * power,
            scale * h,
            1.17 * power,
            k === 0 ? quicksilver : 0xbb83ff,
            power,
            0.49 + 0.48 * lock + 0.52 * strike,
            j + 0.31 * k,
          )
        }
        if (abs(age) < 0.37)
          stroke(
            rip,
            pearl,
            2.3,
            strike * fall(0.1, 0.32, push),
            0.067 + 0.18 * strike,
            j,
            cx - 0.2,
            0.08,
            cz,
            cx + 0.63,
            h * 0.48,
            cz,
            cx - 0.18,
            h * 0.97,
            cz,
            cx - 0.56,
            h * 1.36,
            cz + 0.52,
          )
        if (j % 2 === 0) chips(cx, 0.056, cz, push, 1.38, 2.1, 8, quicksilver)
        j++
        next += 1.15
      }
      next -= l
      if (l > 0.035)
        stroke(
          blade,
          quicksilver,
          1.66,
          live,
          0.087 + 0.13 * lock,
          p.d,
          x,
          0.121,
          z,
          x + 0.28 * p.s * l,
          0.31,
          z + 0.28 * p.c * l,
          p.endX - 0.3 * p.s * l,
          0.06,
          p.endZ - 0.3 * p.c * l,
          p.endX,
          0.14,
          p.endZ,
        )
      x = p.endX
      z = p.endZ
    }
    if (abs(age) < 0.36) pipe.focusImpact(x - f.ox, 0.56, z - f.oz, age, 0.72, false)
    // Beat 2: mirrored mercury X-cross snapping at the player's escape spot + endpoint bloom.
    const second = a.marks[1]
    if (!second?.length || a.t < 2.1) return
    const age2 = a.t - a.beats[1]
    const live2 = smooth(2.1, 2.26, a.t) * fall(0.16, 0.84, age2)
    if (live2 <= 0.004) return
    const buckle2 = smooth(-0.15, -0.075, age2) * fall(-0.03, 0, age2)
    const strike2 = smooth(-0.015, 0.085, age2) * fall(0.18, 0.76, age2)
    for (let m = 0; m < second.length; m++) {
      const p = second[m]
      if (p.kind === 0) {
        const u0 = p.x * p.c - p.z * p.s,
          v0 = -(p.x * p.s + p.z * p.c)
        const r2 = 13.45 * 13.45 - u0 * u0
        if (r2 <= 0.25) continue
        const span = Math.sqrt(r2),
          lo = v0 - span,
          hi = v0 + span
        const ax = p.x + p.s * lo,
          az = p.z + p.c * lo,
          bx = p.x + p.s * hi,
          bz = p.z + p.c * hi
        // Razor quicksilver guide & slash beam along each crossed arm
        stroke(
          blade,
          m === 0 ? quicksilver : 0xbb83ff,
          1.7 + 1.1 * strike2,
          live2 * (1 - 0.55 * buckle2),
          0.11 + 0.36 * strike2,
          m + 21,
          ax,
          0.14,
          az,
          ax + (bx - ax) * 0.33,
          0.22 + 0.65 * strike2,
          az + (bz - az) * 0.33,
          ax + (bx - ax) * 0.67,
          0.22 + 0.65 * strike2,
          az + (bz - az) * 0.67,
          bx,
          0.14,
          bz,
        )
        if (strike2 > 0.01)
          stroke(
            rip,
            pearl,
            2.45,
            strike2,
            0.48 * strike2,
            m + 31,
            ax,
            0.25,
            az,
            ax + (bx - ax) * 0.33,
            1.75 * strike2,
            az + (bz - az) * 0.33,
            ax + (bx - ax) * 0.67,
            1.75 * strike2,
            az + (bz - az) * 0.67,
            bx,
            0.25,
            bz,
          )
        for (let k = 0; k < 11; k++) {
          const v = lo + ((hi - lo) * (k + 0.5)) / 11
          const side = k % 2 ? 1 : -1
          const lat = side * (0.52 + 0.68 * strike2)
          const tx = p.x + p.s * v + p.c * lat,
            tz = p.z + p.c * v - p.s * lat
          const push2 = age2 - 0.022 * seed(k + m * 13)
          const spring2 = smooth(-0.01, 0.09, push2)
          const grow2 = spring2 * (1 + 0.24 * fall(0.08, 0.21, push2)) * fall(0.22, 0.72, push2)
          const h2 = (0.24 * (1 - 0.85 * buckle2) + (2.75 + 1.45 * seed(k + m * 7)) * grow2) * live2
          thorn(
            tx,
            0.012,
            tz,
            0,
            p.yaw + (side > 0 ? PI * 0.5 : -PI * 0.5),
            0.16 + 0.26 * grow2,
            1.28 * live2,
            h2,
            1.14 * live2,
            k % 2 ? quicksilver : 0xbb83ff,
            live2,
            0.65 + 0.9 * strike2,
            k + m * 5,
          )
          if (k % 3 === 0) chips(tx, 0.12, tz, push2, 1.85, 2.6, 7, k % 2 ? pearl : quicksilver)
        }
      } else {
        // Endpoint mercury bloom ring
        for (let k = 0; k < 8; k++) {
          const ang = (k * PI) / 4 + 0.2
          const rad = 1.65 + 1.35 * strike2
          const tx = p.x + sin(ang) * rad,
            tz = p.z + cos(ang) * rad
          const h2 = (0.28 * (1 - 0.8 * buckle2) + 3.2 * strike2) * live2
          thorn(
            tx,
            0.012,
            tz,
            0,
            ang,
            0.22 + 0.28 * strike2,
            1.35 * live2,
            h2,
            1.22 * live2,
            k % 2 ? garnet : quicksilver,
            live2,
            0.75 + 1.05 * strike2,
            k + 40,
          )
        }
        chips(p.x, 0.18, p.z, age2, 2.8, 3.2, 12, quicksilver)
      }
    }
    if (abs(age2) < 0.34) pipe.focusImpact(second[0].x - f.ox, 0.72, second[0].z - f.oz, age2, 0.86, false)
  }
  const releaseCrown = verdict(draw, pipe, seed)
  function queen(a, f, camera, reduced) {
    const t = a.t,
      d = t - a.beats[0]
    const answer = !!a.returned
    const tint = answer ? mint : garnet
    const pulse = smooth(-0.044, 0.004, d) * fall(0.106, 0.49, d)
    const silence = smooth(-0.17, -0.087, d) * fall(-0.032, 0.0, d)
    const strength = 1 + 0.27 * sin(t * 3.7) + 0.53 * smooth(4.6, 6.1, t) - 0.77 * silence
    const smash = smooth(-0.136, 0.052, d)
    const release = 1 - (1 - smooth(-0.02, 0.54, d)) ** 2
    const fade = fall(0.046, 0.42, d)
    // The true mirror has a white fire, two swept gold brows and a cyan
    // footprint, so its silhouette remains legible even without bloom.
    for (let i = 0; i < 3; i++) {
      const p = a.glasses[i],
        real = i === a.trueIndex
      const birth = smooth(0.035 + 0.093 * i, 0.82 + 0.14 * i, t)
      const breakAt = real && a.taken ? a.taken : a.beats[0] - 0.16
      const dt = t - breakAt
      const k = birth * fall(0, 0.16, dt)
      const h = real ? 4.74 : 3.76
      const x = p.x,
        z = p.z,
        y = 0.19 + 0.095 * sin(t * 3 + i)
      const facing = atan2(camera.position.x + f.ox - x, camera.position.z + f.oz - z)
      const dx = cos(facing),
        dz = -sin(facing)
      const hue = real ? mint : garnet
      if (k > 0.001) {
        glass(x, y, z, -0.11, facing, 0, 1.56 * k, h * k, 1.43 * k, hue, k, strength, +real)
        for (let side = -1; side <= 1; side += 2) {
          const u = dx * side * k,
            v = dz * side * k
          thorn(
            x + 1.49 * u,
            y,
            z + 1.49 * v,
            0,
            facing + (side < 0 ? PI : 0),
            0.042,
            k,
            2.84 * k,
            k,
            real ? gilt : garnet,
            k,
            0.96,
            i,
          )
          stroke(
            blade,
            real ? pearl : gilt,
            1.73,
            k,
            0.117,
            i,
            x + 1.52 * u,
            y + 1.44 * k,
            z + 1.52 * v,
            x + 2.17 * u,
            y + 3.39 * k,
            z + 2.17 * v,
            x + 0.55 * u,
            y + h * k,
            z + 0.55 * v,
            x,
            y + (h + 0.34) * k,
            z,
          )
          if (real)
            stroke(
              fire,
              mint,
              2.51,
              k,
              0.53,
              i,
              x + u,
              y + 1.03 * k,
              z + v,
              x - 0.7 * u,
              y + 2.92 * k,
              z - 0.7 * v,
              x + 2.94 * u,
              y + 4.64 * k,
              z + 2.94 * v,
              x + 1.98 * u,
              y + 5.85 * k,
              z + 1.98 * v,
            )
        }
        if (real)
          stroke(
            fire,
            pearl,
            2.44,
            k,
            0.68,
            2,
            x,
            y + 1.38 * k,
            z,
            x + 0.4,
            y + 3.1 * k,
            z,
            x - 0.52,
            y + 4.9 * k,
            z,
            x,
            y + 6.92 * k,
            z,
          )
      }
      chips(x, 2.4, z, dt, 2.9, 3.36, 26, hue)
    }
    // Each short glint runs from the player into the right reflection.
    // It stays close to the floor, visible under the raised front of the diadem.
    if (!a.taken && d < -0.09) {
      const p = a.glasses[a.trueIndex],
        vx = p.x - f.x,
        vz = p.z - f.z
      const len = hypot(vx, vz)
      if (len > 1.8)
        for (let i = 0; i < 3; i++) {
          const step = (0.83 * t + i / 3) % 1
          const k = smooth(0.03, 0.21, step) * fall(0.71, 0.96, step) * smooth(0.24, 0.79, t)
          const h = 0.091 + 0.27 * sin(step * PI)
          const x = f.x + step * vx,
            z = f.z + step * vz
          shard(x, h, z, PI * 0.5, atan2(vx, vz), 0, 0.39 * k, 0.38 * k, 0.53 * k, pearl, k, 1.52)
        }
    }
    // The spark is a carried object. Its tether names the second destination
    // immediately, even while the camera is moving.
    if (a.taken) {
      const k =
        smooth(0, 0.22, t - a.taken) *
        (a.returned ? fall(0.06, 0.58, t - a.returned) : fall(0.01, 0.43, d))
      const x = f.x,
        z = f.z,
        y = 2.27 + 0.14 * sin(6 * t)
      shard(x, y, z, 0, t * 3, 0.03, 1.06 * k, 0.55 * k, 1.2 * k, mint, k, 1.75)
      for (let i = -1; i <= 1; i++) {
        const q = 0.54 * i
        stroke(
          i ? blade : fire,
          i ? mint : pearl,
          2.12,
          k,
          i ? 0.062 : 0.28,
          i,
          x,
          y,
          z,
          x * 0.84 + z * q,
          y + 2.65,
          z * 0.84 - x * q,
          x * 0.34 + z * q,
          3.22,
          z * 0.34 - x * q,
          0,
          3.02,
          0,
        )
      }
      if (a.returned) chips(0, 3, 0, t - a.returned, 3.1, 3.8, 37, mint)
    }
    // The existing twelve bays collapse into the black jewel.
    const radius = 3.39 - 0.55 * silence - 0.53 * smooth(4.9, 6.02, t) + release * (answer ? 3.56 : 6.67)
    const base =
      4.76 + 0.16 * sin(2.7 * t) + 0.65 * smooth(4.74, 6.14, t) - 5.26 * smash + answer * smash * 3.68
    for (let i = 0; i < 12; i++) {
      const h = (i * PI) / 6 + a.yaw + 0.23 * sin(0.98 * t)
      const s = sin(h),
        c = cos(h)
      const u = smooth(0.52 + 0.089 * i, 1.41 + 0.098 * i, t)
      const height = (i % 2 ? 2.18 : 3.26) * (1 + 0.24 * smooth(4.1, 5.88, t))
      const k = fade * u
      const shatter = release * seed(i)
      const x = s * radius,
        z = c * radius,
        y = base + (answer ? 1 : -0.23) * shatter * 3.2
      const tilt = release * (answer ? -2.47 : 1.36) + shatter * 0.41
      crest(
        x,
        y,
        z,
        tilt,
        h,
        shatter * 2.58,
        radius * 0.275 * k * fall(0.0, 0.26, d),
        height * k,
        k,
        tint,
        k,
        strength + pulse,
        i * 0.53,
      )
      const tip = radius + 0.39
      if (i % 2 === 0 && d < 0.17) {
        const jewel = k * fall(-0.04, 0.17, d)
        shard(
          s * tip,
          y + height * k,
          c * tip,
          0,
          h + t,
          i * 0.02,
          0.83 * jewel,
          0.46 * jewel,
          0.91 * jewel,
          gilt,
          k,
          0.78,
        )
        const lean = 0.54 + sin(h * 6.8 + t) * 0.51
        stroke(
          fire,
          tint,
          1.39,
          k,
          0.63 * jewel,
          i,
          x,
          y,
          z,
          x - c * lean,
          y + height * 0.55,
          z + s * lean,
          s * tip,
          y + height,
          c * tip,
          s * (tip + 0.81) + lean * c,
          y + (height + 2.11) * k,
          c * (tip + 0.81) - lean * s,
        )
      }
    }
    releaseCrown(f, camera, d, answer, reduced)
  }
  return { trace, queen }
}
