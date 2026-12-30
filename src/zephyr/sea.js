import { V, TAU } from '../mesh.js'
import { s } from './moves.js'

const { sin, cos, sqrt, abs, PI } = Math
const life = (f, a, b, c, d) => s(a, b, f) * (1 - s(c, d, f))

export function invertedSea({
  rig,
  side,
  forward,
  up,
  front,
  base,
  target,
  broad,
  wire,
  flecks,
  air,
  ghost,
  seed,
  star,
  strand,
  diamond,
  burst,
  breaker,
  ray,
  imprint,
  mobile,
}) {
  const hub = new V(),
    left = new V(),
    right = new V(),
    hinge = new V(),
    crest = new V(),
    root = new V()
  const start = new V(),
    end = new V(),
    p = new V(),
    w = new V(),
    v = new V()
  const normal = new V(),
    fin = new V(),
    cross = new V(),
    far = new V(),
    near = new V()
  function local(out, centre, x, y, z) {
    out.copy(centre).addScaledVector(side, x).addScaledVector(forward, z)
    out.y += y
    return out
  }

  // Each feather is its own bowed, hollow loft with a curved ivory rachis.
  // The shoulder end moves first. The tips follow several frames later.
  function feather(a, b, curve, width, twist, dye, opacity, key, thread = false, body = 3) {
    if (opacity < 0.003) return
    normal.subVectors(b, a).cross(forward).normalize()
    for (let j = 0; j <= broad.n; j++) {
      const x = j / broad.n,
        envelope = 4 * x * (1 - x)
      const hook = envelope * (0.44 + x)
      broad.points[j].lerpVectors(a, b, x).addScaledVector(curve, hook)
      broad.width[j] = width * sqrt(envelope) * (0.21 + 1.18 * (1 - x))
    }
    broad.finish(body, dye, opacity, key, normal, 0.32, twist)
    if (!thread) return
    for (let j = 0; j <= wire.n; j++) {
      const x = j / wire.n
      wire.points[j]
        .copy(broad.points[Math.round(x * broad.n)])
        .addScaledVector(normal, width * 0.56 * sin(PI * x))
      wire.width[j] = width * 0.016 * sin(PI * x) + 0.001
    }
    wire.finish(0, dye * 0.3 + 1.3, 0.91 * opacity, key, side, 0.72)
  }
  function undertide(f, quiet) {
    const alpha = life(f, 11, 28, 138, 166)
    const t = f * 0.016667
    if (!alpha) return
    const n = mobile ? 64 : 116
    for (let i = 0; i < n; i++) {
      const k = 7 * i + 1010
      const az = seed[k] * TAU + 0.25 * t
      const depth = 0.57 + seed[k + 1] * 3.47
      const h = ((seed[k + 2] * 6.7 + t * (0.37 + seed[k + 3] * 0.77)) % 6.7) - 3.35
      const r = (0.009 + 0.042 * seed[k + 4] ** 3) * (1 + 0.39 * depth)
      local(p, rig.face, depth * sin(az) + sin(h * 4) * 0.056, h - 0.24, -0.64 - abs(cos(az)) * depth)
      air.put(p, up, r, r * (0.81 + 0.21 * sin(f * 0.081 + i)), 0, alpha * (0.62 + 0.32 * seed[k + 5]))
      if (i % 6 === 0) star(p, r * 1.83, seed[k], alpha * seed[k + 6], 0.33)
    }
    const light = life(f, 23, 38, 59, 83)
    if (light > 0) {
      for (let j = 0; j < 13; j++) {
        const k = 2005 + 5 * j,
          a = TAU * seed[k]
        local(start, base, cos(a) * 4.37, -2.7, sin(a) * 3.7 - 3.1)
        local(end, base, cos(a) * 0.79, 10.1, sin(a) * 1.76 - 1.97)
        for (let m = 0; m <= broad.n; m++) {
          const t = m / broad.n
          broad.points[m].lerpVectors(start, end, t)
          broad.width[m] = (0.34 + 0.87 * seed[k + 1]) * (1 - 0.7 * t)
        }
        broad.finish(5, 0, light * (quiet ? 0.12 : 0.24), seed[k + 3], side, 0.52)
      }
    }
  }
  function oath(f, quiet) {
    const summon = life(f, 7, 19, 39, 54),
      awaken = life(f, 46, 68, 98, 120)
    if (summon) {
      star(rig.gem, 0.28, 0.04, summon, 0.43)
      for (let i = 0; i < 32; i++) {
        const k = 2183 + i * 5
        const a = seed[k] * TAU
        const x = (seed[k + 1] + f * 0.019) % 1
        const r = (1 - x * x) * 0.59
        v.copy(side)
          .multiplyScalar(sin(a))
          .addScaledVector(up, cos(a))
          .addScaledVector(forward, seed[k + 2] - 0.5)
        p.copy(rig.gem).addScaledVector(v, r)
        flecks.put(p, v, 0.004 + 0.003 * seed[k], 0.039, sin(a) * 0.79 + 1, summon * 4 * x * (1 - x), 1)
      }
      const scale = 0.16 * life(f, 11, 24, 31, 42)
      diamond(rig.hand, side, up, scale, 1.97, summon)
    }
    if (awaken) {
      // The reflected swords rise at three pitches, not in an orbit.
      for (let i = 0; i < 6; i++) {
        const sign = i % 2 ? 1 : -1,
          j = i >> 1
        const lift = s(41 + 8 * j, 66 + 7 * j, f)
        const spread = 1 - s(94, 120, f)
        const size = (0.61 + 0.18 * j) * lift + 0.24
        local(
          start,
          rig.face,
          sign * (0.83 + j * 0.49),
          0.02 + j * 0.28 + 0.45 * sin(0.069 * f + i) - 1.64 * (1 - lift),
          -1.54 - j * 0.5,
        )
        local(end, start, sign * size * (0.39 + 0.22 * j), -size, 0.04)
        ghost.sword(start, end, front, 0.27 * j, awaken, 0.73)
        star(start, size * 0.33, 0.24, awaken, 0.61)
        local(p, start, sign * 0.25, 2.67 * spread + 0.41, -0.31)
        strand(p, start, 0.011, 0.3, awaken * 0.71, 0.09 * sign, 0.04, i)
      }
      star(rig.gem, 0.25, 0.26, awaken)
    }
    const guide = life(f, 84, 112, 146, 161)
    if (guide) {
      local(end, rig.tip, 0, 9.5, -3.3)
      ray(rig.tip, end, quiet ? 0.24 : 0.53, 0.23, guide)
    }
  }
  function pinions(f, quiet) {
    const show = life(f, 115, 126, 153, 163)
    if (!show) return
    const reach = s(110, 139, f)
    const close = s(141, 163, f)
    const span = (0.35 + 0.65 * reach) * (1 - 0.91 * close)
    hub.copy(rig.tip)
    local(hinge, rig.face, 0, 0.42, -1.32)
    hinge.lerp(hub, close * 0.85)
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1
      const count = mobile ? 10 : 17
      for (let j = 0; j < count; j++) {
        const a = j / (count - 1),
          k = 170 + i * 57 + j
        const born = s(115 + 8 * a, 126 + 11 * a, f)
        const flare = sin(PI * (0.17 + 0.73 * a)) * 0.73 + 0.29
        const length = span * flare * born
        const dx = (9.45 - 2.67 * a) * length * (1 + 0.2 * seed[k])
        const dy = (8.1 - 11.61 * a) * length + 1.06 * span + 0.93 * close
        local(left, hinge, sign * span * (0.06 + 0.69 * a), 0.19 * (1 - a), -0.33 * a)
        local(right, hinge, sign * dx, dy, -0.64 - 2.33 * a + 2.86 * close + 0.34 * seed[k + 1])
        fin
          .copy(up)
          .multiplyScalar(-span * (1.18 - 0.69 * a))
          .addScaledVector(side, sign * 0.58 * span)
        fin.addScaledVector(forward, span * (0.25 + 0.39 * sin(0.073 * f + a * 3.17)))
        feather(
          left,
          right,
          fin,
          (0.35 + 0.31 * (1 - a)) * span,
          sign * (0.46 + 0.72 * a),
          0.11 + 0.82 * a,
          show * born * (j % 3 === 0 ? 0.94 : 0.77),
          j * 0.31 + i,
          j % 4 === 0,
          j % 4 === 1 ? 2 : 3,
        )
      }
      for (let j = 0; j < 3; j++) {
        const delay = 3.07 * j
        const fall = s(140 + delay, 162, f)
        const z = -2.2 - 0.32 * j
        const dist = (5.82 + 1.74 * j) * (0.44 + 0.56 * reach)
        local(start, hinge, sign * dist * (0.56 + 0.15 * j), dist * (1.17 - 0.42 * j), z + 1.79)
        local(end, hinge, sign * (1.18 + j * 0.67), 2.19 - 0.79 * j, -0.41)
        end.lerp(hub, fall)
        start.lerp(hub, 0.91 * fall)
        const alpha = show * life(f, 114 + delay, 121 + delay, 154, 161)
        ghost.sword(start, end, front, j === 2 ? 0.92 : 0.14, alpha, 0.74)
        star(start, 0.38 + 0.28 * span, j === 2 ? 1.86 : 0.18, alpha, 0.23)
        local(p, start, sign * 3.83, 3.47 - j * 1.32, -1)
        strand(
          start,
          p,
          0.021,
          j ? 0.18 : 1.76,
          alpha * 0.78 * (1 - fall),
          sign * 0.27,
          0.14,
          i + j * 0.11,
        )
        if (f > 136) ray(start, end, 0.63 * fall + 0.08, 0.28 + j * 0.21, alpha * fall, j)
      }
      // Thin bright streamers cut through the deeper feathers.
      for (let j = 0; j < 4; j++) {
        const k = 460 + i * 49 + 5 * j
        const a = seed[k]
        local(w, hinge, sign * 11 * span, (9 - 12 * a) * span, -1.51 - 1.73 * seed[k + 1])
        strand(
          w,
          hub,
          0.009 + seed[k + 2] * 0.012,
          j % 3 ? 0.09 : 1.79,
          show * 0.64 * (1 - close),
          sign * 1.32,
          -1.46 - 0.5 * seed[k],
          j,
        )
      }
    }
    star(hub, 0.18 + 0.65 * span, 1.75, show, 0.21)
    const eclipse = life(f, 118, 141, 148, 160)
    for (let j = 0; j < (mobile ? 100 : 215); j++) {
      const k = 3280 + j * 5,
        t = (seed[k] + 0.014 * f) % 1
      const a = seed[k + 1] * TAU,
        d = (1 - t * t) * span * (4 + seed[k + 2] * 8)
      v.copy(side)
        .multiplyScalar(cos(a))
        .addScaledVector(up, sin(a))
        .addScaledVector(forward, -seed[k + 3])
      p.copy(hub).addScaledVector(v, d)
      flecks.put(
        p,
        v,
        0.018 + 0.023 * seed[k],
        0.067 + 0.24 * t,
        seed[k + 4] * 1.89,
        show * 4 * t * (1 - t),
        0.71,
      )
    }
    if (!quiet) star(hub, 1.27, 1.83, eclipse, 0.071)
  }
  function descent(f) {
    const k = life(f, 154, 165, 192, 204)
    if (!k) return
    const fall = s(181, 204, f)
    // A single edge crosses the sky. Its upper and lower faces peel
    // in opposite directions against the sword hand during the dive.
    hub.copy(rig.tip)
    for (let j = 0; j < 9; j++) {
      const sign = j % 2 ? 1 : -1
      const z = j / 8
      local(crest, hub, sign * (1.4 + z * 3.6), 5.5 + z * 6, -9.7 + 1.31 * z + fall * 4.3)
      local(fin, zero, sign * 1.16, (1.24 + z * 1.47) * sign, -1.5)
      const shape = j % 3 === 0 ? 2 : 3
      feather(
        hub,
        crest,
        fin,
        0.45 + 0.44 * z,
        sign * (0.71 + 0.65 * z),
        j === 3 ? 1.96 : j * 0.11,
        0.81 * k,
        j * 0.71,
        j % 2 === 1,
        shape,
      )
    }
    const focus = life(f, 163, 172, 187, 201)
    if (focus) {
      // The glass twists in the wake of the rising blade. A bowed,
      // double-edged wedge flares open as the view cuts to profile.
      local(crest, hub, 1.65, 7.7, -10.8 + fall * 4.3)
      local(fin, zero, 0.27, 1.1, -0.96)
      feather(hub, crest, fin, 1.39 * focus, 0.29, 0, focus, 0.07, false, 6)
      for (let i = 0; i < (mobile ? 41 : 91); i++) {
        const k = 1950 + 6 * i
        const t = (seed[k] + 0.033 * (f - 162)) % 1
        const a = seed[k + 1] * TAU
        const d = (1 - t * t) * (3.2 + seed[k + 2] * 5.1)
        v.copy(up)
          .multiplyScalar(sin(a))
          .addScaledVector(forward, cos(a))
          .addScaledVector(side, seed[k + 3] - 0.85)
        p.copy(hub).addScaledVector(v, d)
        flecks.put(
          p,
          v,
          0.009 + 0.018 * seed[k + 4],
          0.06 + 0.38 * t * t,
          seed[k + 5] * 1.7,
          focus * 4 * t * (1 - t),
          0.76,
        )
      }
    }
    local(crest, hub, 0, 11.34, -13.07 + fall * 7.2)
    ray(hub, crest, 0.63, 0.01, k)
    star(hub, 0.83, 0.25, k)
    burst(hub, (f - 164) / 36, 3.01, k, 1280, 90)
  }
  const zero = new V()
  function sundering(f) {
    if (f < 201) return
    const hit = life(f, 200, 208, 214, 241)
    const second = life(f, 232, 244, 249, 275)
    const split = life(f, 198, 207, 229, 257)
    const bloom = s(208, 237, f)
    const sign = sin((f - 208) * 0.045)
    local(far, target, 1.22, 10.36, -7.32)
    local(near, target, -0.43, -1.74, 1.7)
    // The large shard still has a recognisable guard as the tip grounds.
    if (hit) {
      p.copy(far).lerp(near, s(195, 208, f))
      local(start, p, 0.84, 6.03, -4.25)
      ghost.sword(start, p, front, 0.08, hit, 0.56)
      ray(far, near, 1.31, 0.05, hit)
      star(p, 2.03, 1.86, hit, 0.23)
    }
    if (split) {
      // The two faces fracture on different planes.
      for (let i = 0; i < 2; i++) {
        const a = i ? 1 : -1
        local(root, target, a * (1.03 + 0.78 * bloom), 0.87, 1.37)
        cross
          .copy(side)
          .multiplyScalar(0.83)
          .addScaledVector(forward, a * 0.57)
          .normalize()
        diamond(root, cross, up, (2.36 + 0.72 * bloom) * s(198, 212, f), i ? 0.83 : 0.08, split * 0.81, i)
      }
      for (let j = 0; j < 6; j++) {
        const a = j % 2 ? 1 : -1,
          row = j >> 1
        local(left, target, a * (2.03 + 1.13 * row), 4.9 - 0.94 * row, -0.94 + 1.43 * row)
        local(right, target, a * (0.71 + 0.93 * row), -1.04, 1.12 * row)
        const rise = s(209 + j * 1.61, 221 + j * 1.14, f)
        const grow = rise * (1 - s(225 + j * 1.72, 245 + j, f))
        left.lerp(right, 1 - grow)
        ghost.sword(left, right, front, row === 1 ? 0.76 : 0.17, split * grow, 0.47)
        strand(right, left, 0.014, 0.18, split * grow, 0.14, -0.09, j)
      }
    }
    if (f >= 208 && f <= 268) {
      const open = s(208, 224, f)
      const dissolve = 1 - s(234, 265, f)
      // An advancing wall of water breaks into asymmetric interleaved
      // sheets. The roots stay embedded in the stone as the crests curl.
      for (let i = 0; i < (mobile ? 13 : 22); i++) {
        const a = i % 2 ? 1 : -1,
          k = 800 + 7 * i,
          frac = i / (mobile ? 13 : 22)
        const size = (0.46 + 0.57 * seed[k]) * dissolve
        local(left, target, a * seed[k + 1] * 0.85, -1.01, seed[k + 2] * 2 - 0.27)
        local(
          right,
          left,
          a * (1.63 + 4.57 * frac) * open * size,
          (1.3 + 5.67 * (1 - frac)) * open * size,
          (0.48 + 3.94 * seed[k + 3]) * open,
        )
        local(
          fin,
          zero,
          a * (0.23 + 1.21 * seed[k + 4]) * open,
          open * size * (1.52 + 1.17 * frac),
          -2.03 * size * open,
        )
        feather(
          left,
          right,
          fin,
          size * (0.46 + 0.48 * seed[k + 5]) * open,
          a * (0.45 + 1.5 * frac + 0.41 * sign),
          i % 4 === 0 ? 0.88 : 0.16,
          0.83 * dissolve * s(208, 213, f),
          i * 0.21,
          i % 6 === 0,
          i % 4 === 0 ? 3 : 2,
        )
      }
    }
    if (second) {
      local(near, target, 4.64, -1.13, -3.6)
      local(far, target, -5.27, 3.35, 3.78)
      ray(near, far, 1.21, 1.39, second)
      star(target, 2.3, 1.86, second, 0.46)
    }
    breaker(target, (f - 208) / 52, 5.37, mobile ? 8 : 14, 0.38, 0.07)
    breaker(target, (f - 244) / 59, 5.98, mobile ? 11 : 19, 0.79, 0.32)
    imprint(target, (f - 208) / 96, 6.64, 0.19)
    burst(target, (f - 209) / 56, 4.69, 1, 3825, mobile ? 100 : 210)
    burst(target, (f - 244) / 62, 5.76, 1, 5622, mobile ? 87 : 181)
    const rain = life(f, 208, 227, 260, 304)
    if (!rain) return
    for (let j = 0; j < (mobile ? 74 : 171); j++) {
      const k = 6651 + j * 6,
        a = seed[k] * TAU,
        r = 0.41 + seed[k + 1] * 5.8
      const t = (seed[k + 2] + 0.012 * (f - 213)) % 1
      local(p, target, r * sin(a), 5.87 * (1 - t * t) - 1.03, r * cos(a))
      const radius = 0.009 + 0.021 * seed[k + 4]
      flecks.put(
        p,
        up,
        radius,
        radius * (1.3 + 4.62 * t),
        0.79 * seed[k + 5],
        rain * 4 * t * (1 - t),
        0.86,
      )
      if (j % 9 === 0) star(p, 0.17, 0.52, rain * sin(PI * t), 0.16)
    }
  }
  return function score(f, quiet) {
    undertide(f, quiet)
    oath(f, quiet)
    pinions(f, quiet)
    descent(f)
    sundering(f)
  }
}
