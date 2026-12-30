import { V } from '../mesh.js'
import { ease as s } from './moves.js'
const { sin, cos, min, max, PI } = Math
const pulse = (f, a, b, c, d) => s(a, b, f) * (1 - s(c, d, f))

// Each gust is a quadratic path in metres, with a changing cross section
// perpendicular to its tangent. Positions follow the current camera basis,
// the contact is locked to world space even on uneven ground.
export function squall(sail, spray, flare, prop, seeds, lens, right, vertical, touch) {
  const p = new V(),
    v = new V(),
    a = new V(),
    b = new V(),
    c = new V(),
    n = new V(),
    d = new V()
  const horizon = new V(),
    foot = new V(),
    up = new V(0, 1, 0),
    along = new V(),
    across = new V()
  function curve(origin, control, dest, width, style, heat, opacity, seed, twist = 0, reverse = false) {
    if (!sail.start(style, heat, opacity, seed)) return
    const k = sail.n
    for (let j = 0; j <= k; j++) {
      const u = j / k,
        x = reverse ? 1 - u : u,
        z = 1 - x
      p.copy(origin)
        .multiplyScalar(z * z)
        .addScaledVector(control, 2 * z * x)
        .addScaledVector(dest, x * x)
      n.subVectors(control, origin)
        .multiplyScalar(z)
        .addScaledVector(d.subVectors(dest, control), x)
        .normalize()
      v.crossVectors(lens, n)
      if (v.lengthSq() < 0.0001) v.copy(right)
      v.normalize().addScaledVector(lens, twist * sin(PI * x) * 0.87)
      const bend = twist * sin(6.28 * x + seed * 7) * 0.089 * x * z * 4
      p.addScaledVector(v, bend * width).addScaledVector(lens, width * twist * x * z)
      sail.at(j, p, v, width * (0.24 + 1.05 * sin(PI * x)) * (1 - 0.28 * x))
    }
  }
  // Cutting wind driven by the left hand and the tip, not the screen centre.
  function ignition(origin, t, warm, scale, k, seed) {
    if (k < 0.003) return
    const count = touch ? 3 : 5
    for (let i = 0; i < count; i++) {
      const h = seed + 4 * i
      const side = i % 2 ? 1 : -1,
        r = seeds[h],
        z = seeds[h + 1]
      const wave = sin(t * 0.21 + z * 14)
      a.copy(origin)
        .addScaledVector(right, scale * (r - 0.5) * 0.25)
        .addScaledVector(lens, scale * z * 0.043)
      b.copy(a)
        .addScaledVector(right, scale * (side * (0.37 + 0.38 * r) + 0.21 * wave))
        .addScaledVector(vertical, scale * 0.32)
      c.copy(a)
        .addScaledVector(vertical, scale * (0.64 + 0.73 * z + 0.17 * wave))
        .addScaledVector(right, scale * (0.41 * side - 0.29 + 0.17 * wave))
        .addScaledVector(lens, -0.21 * r * scale)
      curve(a, b, c, scale * (0.22 + 0.21 * z), 1, warm, k * (0.41 + 0.47 * r), r, 0.62, true)
    }
  }
  // A pressure seam carries the hit past the target. Hot white needle,
  // violet opposite face and a short coal-black wake.
  function cut(point, age, size, tilt, heat, kind) {
    if (age < 0 || age > 18) return
    const yank = kind === 'cross'
    const color = kind === 'hook' ? 0.82 : heat
    const fan = s(-0.7, 4.6, age),
      fade = 1 - s(1, yank ? 17 : 12, age)
    if (fade <= 0) return
    const length = size * (0.39 + 0.78 * fan)
    const layers = yank || kind === 'shot' ? 2 : 1
    for (let i = 0; i < layers; i++) {
      const theta = tilt + i * 1.56
      n.copy(right).multiplyScalar(cos(theta)).addScaledVector(vertical, sin(theta))
      a.copy(point)
        .addScaledVector(n, -length * (i ? 0.94 : 1.15))
        .addScaledVector(lens, -0.18 * length)
      c.copy(point)
        .addScaledVector(n, length * (i ? 1.24 : 0.94))
        .addScaledVector(lens, 0.21 * length)
      b.copy(point).addScaledVector(vertical, (i ? 1 : -1) * 0.076 * length)
      const w = size * (0.07 + 0.111 * fade) * (kind === 'shot' ? 0.62 : 1)
      curve(a, b, c, w * 1.44, 7, 0, 0.89 * fade, 0.841, 0.14, !!i)
      curve(a, b, c, w, 1, color, 0.91 * fade, 0.184, 0.21, !!i)
      curve(a, b, c, w * 0.85, 2, 0.09 + 0.54 * color, fade, 0.64, 0, !!i)
    }
    flare.add(point, size * (yank ? 0.69 : 0.55), color, fade * 0.82, tilt + 0.4)
  }
  function powder(point, direction, age, weight, seed) {
    if (age < 0 || age > 26) return
    // A tight cone of coals and a drifting, cool powder stain. Hot points
    // outrun the expanding smoke. The cloud is pierced by the next shot.
    const k = s(0, 16, age),
      fade = 1 - s(2, 24, age)
    const count = touch ? 2 : 4
    for (let i = 0; i < count; i++) {
      const sign = i % 2 ? 1 : -1
      const r = seeds[seed + i],
        z = seeds[seed + 8 + i]
      a.copy(point).addScaledVector(direction, -weight * (0.09 + 0.39 * k))
      b.copy(point)
        .addScaledVector(right, weight * sign * (0.23 + 0.42 * r) * k)
        .addScaledVector(vertical, weight * (z - 0.26) * k)
      c.copy(b)
        .addScaledVector(vertical, weight * (0.22 + 0.75 * z) * k)
        .addScaledVector(right, -weight * sign * 0.37 * k)
      curve(
        a,
        b,
        c,
        weight * (0.19 + 0.44 * z) * (0.39 + 0.73 * k),
        5,
        0,
        0.47 * fade * s(0, 4, age),
        r,
        0.4,
        true,
      )
    }
    for (let i = 0; i < (touch ? 6 : 13); i++) {
      const j = seed + i * 4 + 34,
        r = seeds[j],
        h = seeds[j + 1],
        z = seeds[j + 2]
      const t = (age - 1.76 * h) * (0.041 + 0.023 * r)
      if (t <= 0 || t >= 1) continue
      const arc = 6.283 * z,
        fly = 1 - (1 - t) ** 2
      const span = weight * (0.35 + 1.41 * h)
      n.copy(right)
        .multiplyScalar(cos(arc))
        .addScaledVector(vertical, sin(arc) + 0.42)
      a.copy(point)
        .addScaledVector(n, span * fly)
        .addScaledVector(lens, 0.11 + 0.28 * r)
      a.y -= weight * 0.93 * t * t
      if (a.y < 0.02) continue
      n.y -= 1.35 * t * t
      b.copy(a).addScaledVector(n, weight * (0.039 + 0.21 * (1 - fly)) * (0.58 + r))
      v.crossVectors(lens, n)
        .normalize()
        .multiplyScalar(weight * (0.009 + 0.016 * h) * (1 - 0.62 * t))
      const alpha = 1 - s(0.51, 1, t)
      spray.add(a, b, v, 0.1, 0.94 - 0.27 * t, alpha)
      if (i % 3 === 1) flare.add(b, 0.14 * weight, 0.97, 0.69 * alpha, arc)
    }
  }
  function salvo(origin, target, age, size, nth) {
    if (age < 0 || age >= 12) return
    const u = s(0, 3, age),
      fade = 1 - s(0.31, 9, age)
    along.subVectors(target, origin).normalize()
    across.crossVectors(lens, along).normalize()
    for (let i = 0; i < 3; i++) {
      const sign = i % 2 ? -1 : 1
      a.copy(origin)
      b.copy(a)
        .addScaledVector(along, 0.34 * size)
        .addScaledVector(across, sign * 0.18 * size)
      c.copy(a)
        .addScaledVector(along, size * (0.36 + 0.81 * u) * (1 - 0.19 * i))
        .addScaledVector(across, sign * size * i * 0.13 * u)
      curve(
        a,
        b,
        c,
        size * (0.26 - 0.04 * i),
        1,
        i ? 0.2 : 0.94,
        fade,
        seeds[nth * 3 + i + 55],
        0.23,
        true,
      )
    }
    flare.add(origin, size * 0.88, 0.79, 0.81 * fade, 0.23 + nth * 0.72)
  }
  // The E finisher closes a broken, pitched screw inwards. The lower wake
  // turns slower than the draught pulled down from the raised blade.
  function undertow(f, yaw, sign) {
    const live = pulse(f, 101, 114, 131, 146)
    if (live < 0.001) return
    const pull = s(121, 144, f)
    const high = s(101, 117, f)
    const feed = s(109, 124, f)
    for (let i = 0; i < 7; i++) {
      const key = seeds[139 + i],
        near = i % 3 === 0
      const theta = yaw + sign * ((f - 113) * (0.18 + 0.013 * key) + i * 2.07)
      const length = (near ? 4.07 : 2.86) * (0.42 + 0.58 * high)
      const radius = (1.65 + key * 0.73) * (1 - 0.62 * pull)
      const fall = 0.89 + 0.22 * key - 0.23 * feed + 0.17 * (i % 3)
      const style = i < 2 ? 7 : i === 2 ? 3 : i % 2 ? 1 : 2
      if (!sail.start(style, i === 4 ? 0.52 : 0.013, live * (i === 2 ? 0.6 : 0.94), key)) continue
      for (let j = 0; j <= sail.n; j++) {
        const u = j / sail.n
        const angle = theta - sign * (1 - u) * length
        const r = radius * (0.84 + 0.23 * u) + 0.16 * sin(4 * u + key)
        const y = fall + (1 - u) * (0.63 + 0.79 * key) - pull * 0.68 + 0.19 * sin(angle * 1.36 + i)
        p.set(cos(angle) * r, y, sin(angle) * r)
        v.set(cos(angle), 0.55 + 0.16 * cos(u * 9 + key), sin(angle))
        const wide = i === 2 ? 0.69 : i < 2 ? 0.73 : i % 2 ? 0.53 : 0.31
        sail.at(j, p, v, wide * (1 - 0.37 * pull) * (0.22 + 0.86 * sin(u * PI)))
      }
    }
  }
  // E. A narrow lance drives the helical current straight through the deck.
  // The seam is the last tangent of the descending cut, before it fans out.
  function plunge(f, origin, yaw) {
    if (f < 133 || f >= 173) return
    const power = pulse(f, 133, 141, 144, 158)
    const strike = s(134, 142, f)
    const lift = s(142, 164, f)
    const wide = 1 - s(144, 159, f)
    along.set(sin(yaw), 0, cos(yaw))
    if (power > 0.002) {
      for (let i = 0; i < 5; i++) {
        const sign = i % 2 ? 1 : -1
        const spread = i * 0.098
        a.copy(origin)
          .addScaledVector(lens, 0.8)
          .addScaledVector(right, sign * spread * 0.48)
        a.y += 3 * (1 - strike)
        c.copy(a)
          .addScaledVector(along, -0.74)
          .addScaledVector(right, 0.13 + sign * spread)
        c.y = 4.44 + 1.69 * lift - 0.47 * i
        b.copy(a)
          .lerp(c, 0.53)
          .addScaledVector(right, 0.23 * spread * sign)
        const w = (i ? 0.179 : 0.36) * (0.54 + 0.69 * wide)
        curve(c, b, a, w * 1.48, i ? 1 : 7, 0.067, power * (i ? 0.74 : 0.95), 0.14 * i, 0.078)
        if (i < 2) curve(c, b, a, w * 0.89, 2, i ? 0.24 : 0.54, power, seeds[i + 13], 0)
      }
      flare.add(a, 0.93, 0.88, 0.86 * strike * wide, 0.43)
    }
    if (f < 142) return
    const k = 1 - (1 - lift) ** 2
    for (let i = 0; i < 8; i++) {
      const h = seeds[i + 78],
        z = seeds[i + 97],
        sign = i % 2 ? 1 : -1
      const t = f - 142 - 1.7 * h
      const scale = s(-1, 5, t) * (1 - s(6, 22 + h * 7, t))
      const span = (1.18 + 1.71 * z) * (0.31 + k)
      const y = (0.09 + 0.83 * h) * sin(PI * lift)
      a.copy(origin)
        .addScaledVector(right, sign * (0.19 + 0.69 * k))
        .addScaledVector(lens, h - 0.36)
      b.copy(a)
        .addScaledVector(right, sign * 0.36 * span)
        .addScaledVector(vertical, y * 1.54)
      c.copy(a)
        .addScaledVector(right, sign * span)
        .addScaledVector(along, 1.47 * (h - 0.5))
      c.y = 0.12 + sin(PI * lift) * h * 0.48
      curve(a, b, c, 0.52 * scale, 3, 0.19, scale, z, sign * 0.54)
      curve(a, b, c, 0.33 * scale, 2, i === 2 || i === 7 ? 0.91 : 0.22, scale, z, sign * 0.29, true)
    }
  }
  // R. The flukes plough two low bow waves. The foam first rises along
  // the bevels and breaks outwards, followed by a breeze of burning spray.
  function breakwater(f, origin) {
    const age = f / 37
    if (age < 0 || age >= 1) return
    const blast = s(-0.04, 0.12, age) * (1 - s(0.14, 0.61, age))
    horizon.set(lens.x, 0, lens.z).normalize()
    const key = 461
    for (let i = 0; i < (touch ? 6 : 9); i++) {
      const idx = key + 4 * i,
        z = seeds[idx],
        r = seeds[idx + 1],
        h = seeds[idx + 2],
        x = seeds[idx + 3]
      const side = i % 2 ? -1 : 1
      const time = min(1, max(0, (age - 0.089 * z) * (1 + 0.31 * r)))
      const swell = 1 - (1 - time) ** 4
      const life = s(-0.029, 0.072, time) * (1 - s(0.29, 0.91, time))
      if (life < 0.001) continue
      const high = i === 0 || i === 3
      const dir = (z - 0.59) * 1.24
      along
        .copy(right)
        .multiplyScalar(side * cos(dir))
        .addScaledVector(horizon, sin(dir))
      const breadth = (3.63 + 2.72 * h) * (high ? 0.66 : 1.29)
      const apex = (high ? 2.92 : 1.18) * (0.67 + 0.66 * r) * (0.16 + 0.91 * sin(PI * Math.sqrt(time)))
      const width = (high ? 1.38 : 1.18) * (0.84 + 0.41 * x) * (0.48 + 0.64 * swell)
      a.copy(origin)
        .addScaledVector(along, 0.12 + 3.97 * time)
        .addScaledVector(horizon, (r - 0.4) * 1.23)
      a.y += 0.091
      b.copy(a)
        .addScaledVector(along, breadth * (0.23 + 0.16 * swell))
        .addScaledVector(up, apex * (high ? 0.37 : 0.74))
      c.copy(a)
        .addScaledVector(along, breadth * (0.17 + 0.97 * swell))
        .addScaledVector(up, apex * (high ? 1.15 : 0.24) + 0.23)
      const wind = high ? 0.97 : -0.76
      curve(a, b, c, width * 1.39, i < 4 ? 7 : 5, 0.06, life * 0.62, h, wind, true)
      b.y += width * 0.33
      c.addScaledVector(horizon, 0.16 * side)
      const warm = i === 1 || i === 4 || i === 7 ? 0.66 : 0.032
      curve(a, b, c, width * 1.14, i % 3 === 1 ? 1 : 3, warm, life, z, wind * 0.72, !!(i % 3 === 1))
      if (i < 4) {
        b.y += width * 0.083
        c.addScaledVector(along, width * 0.37)
        curve(a, b, c, width * 0.43, 2, warm, life * (0.48 + 0.21 * blast), x, 0.33)
      }
    }
    // Sparks peel from the far edge, independently of the spray curtains.
    for (let i = 0; i < (touch ? 8 : 15); i++) {
      const j = key + i * 4
      const r = seeds[j],
        h = seeds[j + 1],
        z = seeds[j + 2]
      const t = age - 0.17 * r
      if (t < 0 || t > 0.81) continue
      const side = i % 2 ? 1 : -1
      const amp = sin((t * PI) / 0.81),
        rise = (0.9 + 1.77 * r) * amp
      const dist = (2.77 + 4.51 * z) * (0.18 + 0.95 * (1 - (1 - t) ** 3))
      a.copy(origin)
        .addScaledVector(right, dist * side)
        .addScaledVector(horizon, 3.61 * (h - 0.48))
      b.copy(a)
        .addScaledVector(right, -side * 0.16 * rise)
        .addScaledVector(up, 0.43 * rise)
      c.copy(a)
        .addScaledVector(right, side * (0.33 + 0.48 * z) * rise)
        .addScaledVector(up, rise)
        .addScaledVector(horizon, 0.41 * rise * (z - 0.5))
      curve(a, b, c, rise * 0.52, 1, i % 3 === 1 ? 0.023 : 0.78, 0.81 * amp, r, side * 0.54, true)
      if (i % 3 !== 1) flare.add(a, rise * 0.97, 1, amp * 0.56, 0.35)
    }
  }
  // R's last pistol round travels through the powder chamber. A long jet
  // exits in the firing direction, tearing the shank along its etched spine.
  function broadside(age, origin, yaw) {
    if (age >= 49) return
    const k = s(-1, 12, age),
      decay = 1 - s(6, 29, age)
    const lift = s(0, 36, age)
    const exit = 1 - s(13, 46, age)
    along.set(sin(yaw), 0, cos(yaw))
    across.set(cos(yaw), 0, -sin(yaw))
    const count = touch ? 9 : 15
    for (let i = 0; i < count; i++) {
      const j = 832 + 4 * i,
        r = seeds[j],
        h = seeds[j + 1],
        z = seeds[j + 2],
        side = i % 2 ? -1 : 1
      const t = (age - 2.31 * r) * (0.021 + 0.012 * z)
      if (t >= 1 || t < 0) continue
      const wave = 1 - (1 - t) ** 3
      const length = (3.1 + 5.9 * z) * (0.12 + wave)
      const spread = (0.36 + 2.19 * h) * side * wave
      const upper = i % 4 === 1
      const arc = upper ? 2.08 + 2.67 * r : 0.16 + 0.93 * r
      const opacity = s(-0.031, 0.093, t) * (1 - s(0.22, 0.94, t))
      a.copy(origin).addScaledVector(along, t * 3.51 - 0.61)
      a.y += 0.42 * t
      b.copy(a)
        .addScaledVector(along, length * (upper ? 0.09 : 0.37))
        .addScaledVector(across, spread * 0.67)
      b.y += arc * (upper ? 0.53 : 1.28) * wave
      c.copy(a)
        .addScaledVector(along, length * (upper ? 0.41 : 1))
        .addScaledVector(across, spread)
      c.y += arc * (upper ? 1.32 : 0.33) * wave + 0.57 * t
      const width = (upper ? 0.86 : 1.04) * (0.77 + 0.66 * h) * (0.38 + 0.84 * wave)
      curve(a, b, c, width * 1.39, i % 3 ? 5 : 7, 0.026, opacity * 0.81, r, 0.67 * side, true)
      b.y += 0.27 * width
      const hue = i % 4 === 3 ? 0.098 : 0.89 + 0.11 * h
      curve(a, b, c, width * 0.87, 1, hue, opacity, z, 0.33 * side, true)
      if (i < 5) curve(a, b, c, width * 0.56, 2, 0.77, decay * 0.84, h, 0.33, true)
    }
    // A line of fire runs up the broken steel, then snuffs out.
    for (let j = 0; j < 4; j++) {
      const side = j % 2 ? 1 : -1
      a.copy(origin)
        .addScaledVector(lens, 0.39)
        .addScaledVector(right, (j - 1.5) * 0.14)
      b.copy(a).addScaledVector(right, side * 0.37)
      b.y += 2.7
      c.copy(a).addScaledVector(right, 0.57 + side * lift * 1.86)
      c.y += 5.63 + 2.16 * lift
      curve(
        a,
        b,
        c,
        0.54 + 0.22 * j,
        1,
        j ? 0.084 : 0.83,
        decay * (0.95 - j * 0.12),
        0.16 * j,
        0.34,
        true,
      )
    }
    if (decay > 0.001) {
      a.copy(prop.muzzle)
      c.copy(origin).addScaledVector(along, 3 + 4 * k)
      b.copy(origin)
      curve(a, b, c, 0.41 * decay, 2, 0.89, decay, 0.32, 0.05)
      flare.add(origin, 2.15 + 1.34 * k, 0.97, decay * 0.94, 0.034)
    }
    if (exit > 0.01) powder(origin, along, age * 0.62, 2.76, 74)
  }
  function sinking(f, yaw, ground, impact) {
    // The current begins at the muzzle, moves to the sword, and is driven
    // down the shaft into both cutting edges on the kick.
    if (f < 32) {
      const k = pulse(f, 8, 14, 21, 25)
      ignition(prop.muzzle, f, 0.09, 0.35, k, 39)
      foot.set(0.05, 0.098, 0).applyMatrix4(prop.gun.matrixWorld)
      ignition(foot, f, 0.01, 0.26, k, 9)
      return
    }
    if (f >= 65 && f < 143) {
      const k = pulse(f, 73, 87, 125, 134)
      const draw = pulse(f, 91, 111, 123, 133)
      if (k > 0.01) {
        for (let i = 0; i < 4; i++) {
          const sign = i % 2 ? -1 : 1,
            r = seeds[40 + i]
          a.copy(prop.grip).lerp(prop.tip, 0.18 + 0.052 * i)
          b.copy(prop.grip)
            .lerp(prop.tip, 0.66)
            .addScaledVector(right, sign * (0.13 + draw * 0.14))
            .addScaledVector(lens, 0.19 * r)
          c.copy(prop.tip)
            .lerp(prop.grip, -0.16 * draw)
            .addScaledVector(right, 0.073 * sin(0.23 * f + i))
          curve(a, b, c, 0.16 + 0.17 * draw, i === 2 ? 2 : 1, i === 0 ? 0.35 : 0, 0.71 * k, r, 0.3)
        }
        flare.add(prop.tip, 0.59 + draw * 0.51, 0.12, draw * 0.93, 0.64)
        if (draw > 0.12) ignition(prop.tip, f, 0.03, 0.26, draw * 0.84, 521)
      }
    }
    const vent = pulse(f, 129, 143, 156, 167)
    if (vent > 0 && prop.anchor.visible) {
      const plunge = s(140, 164, f)
      for (let i = 0; i < (touch ? 7 : 12); i++) {
        const seed = seeds[300 + i],
          h = seeds[319 + i],
          z = seeds[339 + i]
        const side = i % 2 ? 1 : -1
        const fluke = i % 4 < 2
        foot
          .set(
            fluke ? side * 2.98 : side * (0.24 + 1.86 * h),
            fluke ? 2.27 : 0.51 + h * 0.35,
            0.17 + z * 0.35,
          )
          .applyMatrix4(prop.anchor.matrixWorld)
        const len = (2.34 + 5.7 * z) * vent
        const skew = -side * (1.46 + seed * 3.44) * vent
        a.copy(foot)
        b.copy(a)
          .addScaledVector(right, skew * 0.22)
          .addScaledVector(vertical, 0.34 * len)
          .addScaledVector(lens, 0.61 * side)
        c.copy(a)
          .addScaledVector(right, skew)
          .addScaledVector(up, len)
          .addScaledVector(lens, 1.91 * (h - 0.49))
        const width = (0.32 + 0.71 * h) * (0.69 + 0.37 * plunge)
        curve(a, b, c, width * 1.58, 7, 0.01, 0.46 * vent, h, side * 0.91, true)
        curve(
          a,
          b,
          c,
          width,
          i % 3 === 0 ? 3 : 1,
          i === 2 || i === 7 ? 0.84 : 0.029,
          0.71 * vent,
          seed,
          side * 0.76,
          true,
        )
        if (i < 3) curve(a, b, c, width * 0.46, 2, 0.43, vent * 0.71, z, 0.09, true)
      }
      // Pressure on the forward surface curls round the ploughing anchor.
      for (let i = 0; i < 4; i++) {
        const shift = (f - 126) * 0.058 + i * 0.4
        const x = i % 2 ? 1 : -1
        const k = 0.63 + 0.37 * sin(shift * 2)
        a.copy(prop.heart)
          .addScaledVector(right, x * (1.17 + 1.94 * k))
          .addScaledVector(up, 1.49 + 0.93 * k)
        b.copy(prop.heart)
          .addScaledVector(lens, 1.01)
          .addScaledVector(right, x * 2.06)
          .addScaledVector(up, -0.86)
        c.copy(prop.heart)
          .addScaledVector(right, -x * (3.48 + 2.1 * k))
          .addScaledVector(lens, 0.97)
          .addScaledVector(up, -1.44 + i * 0.57)
        curve(
          a,
          b,
          c,
          (i % 2 ? 0.35 : 0.59) * k,
          i % 2 ? 2 : 1,
          i === 3 ? 0.71 : 0.26,
          vent * (0.29 + 0.29 * k),
          seeds[210 + i],
          x * 0.79,
        )
      }
    }
    if (f >= 164) breakwater(f - 164, ground)
    const charge = pulse(f, 174, 191, 202, 207)
    if (charge > 0) {
      ignition(impact, f, 0.3, 0.91, charge * 0.63, 336)
      flare.add(impact, 0.67 + charge * 0.87, 0.73, charge * 0.73, 0.63)
      const cock = pulse(f, 182, 197, 199, 202)
      ignition(prop.muzzle, f, 0.31, 0.48, cock, 121)
      flare.add(prop.muzzle, 0.89, 0.8, 0.87 * cock, 0.22)
    }
    if (f >= 204) {
      broadside(f - 204, impact, yaw)
      splinter(f - 204, impact, yaw)
    }
  }

  // Physical wreckage from the core travels along the shot, turns on its
  // long axis in flight and tumbles back to the floor under gravity.
  function splinter(age, origin, yaw) {
    if (age >= 48) return
    for (let i = 0; i < (touch ? 26 : 49); i++) {
      const key = 1002 + 4 * i,
        r = seeds[key],
        h = seeds[key + 1],
        q = seeds[key + 2],
        z = seeds[key + 3]
      const t = age * (0.021 + 0.018 * r)
      if (t >= 1) continue
      const angle = yaw + (i % 2 ? 1 : -1) * (q * 1.55 + 0.078)
      const x = sin(angle),
        y = cos(angle)
      const flight = 1 - (1 - t) ** 2
      const dist = (1.09 + 5.96 * z) * flight
      a.copy(origin)
      a.x += dist * x
      a.z += dist * y
      a.y += 0.28 * r + (3.84 + 13.31 * h) * t - 16 * t * t
      if (a.y < 0.02) a.y = 0.04 - 0.12 * a.y
      const tilt = age * 0.21 + 5 * r
      const len = (0.11 + 0.82 * q * q) * (1 - s(0.32, 1, t))
      b.copy(a).addScaledVector(n.set(x * cos(tilt), sin(tilt), y * cos(tilt)), len)
      v.set(-y, 0.43 * sin(tilt), x).multiplyScalar(len * (0.09 + 0.17 * h))
      spray.add(a, b, v, 0.91 * z, -1 + 0.41 * (1 - t), 1 - s(0.51, 1, t))
      if (i % 3 === 0) flare.add(b, len * 0.39, 0.15, 1 - s(0.07, 0.69, t), tilt)
    }
  }
  return { cut, ignition, salvo, undertow, plunge, sinking, powder }
}
