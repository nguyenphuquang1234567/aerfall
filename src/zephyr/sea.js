import { V, TAU } from '../mesh.js'
import { s } from './moves.js'

const { sin, cos, abs, PI } = Math
const life = (f, a, b, c, d) => s(a, b, f) * (1 - s(c, d, f))

export function invertedSea({
  rig,
  camera,
  side,
  forward,
  up,
  front,
  base,
  target,
  broad,
  flecks,
  air,
  ghost,
  seed,
  star,
  strand,
  diamond,
  burst,
  crest: wave,
  edge,
  plume,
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
  const fin = new V(),
    cross = new V(),
    far = new V(),
    near = new V()
  function local(out, centre, x, y, z) {
    out.copy(centre).addScaledVector(side, x).addScaledVector(forward, z)
    out.y += y
    return out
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
      const scale = 0.177 * life(f, 11, 24, 31, 42)
      for (let j = 0; j < 3; j++) {
        const a = 0.1 * f + j * 0.66
        fin.copy(side).multiplyScalar(cos(a)).addScaledVector(up, sin(a))
        cross.copy(up).multiplyScalar(cos(a)).addScaledVector(side, -sin(a))
        local(w, rig.hand, 0, 0, 0.049 * j)
        diamond(w, fin, cross, scale * (1 - j * 0.23), 1.87, summon * 0.84)
      }
    }
    const beam = life(f, 34, 48, 57, 71)
    if (beam) {
      // Amber caustic inside a turbulent column. Its base rises with
      // the glove, leaving a moment of stillness as the mirrors wake.
      for (let j = 0; j < 3; j++) {
        const sign = j - 1
        for (let i = 0; i <= broad.n; i++) {
          const u = i / broad.n
          local(
            broad.points[i],
            rig.gem,
            sign * 0.69 * u + 0.42 * sin(4 * u + j) * u,
            10 * u,
            -0.29 - u * 1.73,
          )
          broad.width[i] = (j === 1 ? 0.76 : 1.4) * (0.18 + u * 1.86) * beam
        }
        broad.finish(5, 0.03, beam * (j === 1 ? 1 : 0.56), j * 0.66, side, 0.63)
      }
      star(rig.gem, 1.12, 0.03, beam, 0.16)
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
          sign * (1.13 + j * 0.49),
          0.02 + j * 0.28 + 0.24 * sin(0.058 * f + i) - 1.64 * (1 - lift),
          -1.54 - j * 0.5,
        )
        local(end, start, sign * size * (0.39 + 0.22 * j), -size, 0.04)
        ghost.sword(start, end, front, 0.27 * j, awaken, 0.73)
        star(start, size * 0.33, 0.24, awaken, 0.61)
        local(p, start, sign * 0.25, 2.67 * spread + 0.41, -0.31)
        strand(p, start, 0.011, 0.3, awaken * 0.71, 0.09 * sign, 0.04, i)
      }
      const swell = life(f, 68, 78, 95, 113)
      for (let j = 0; j < 2; j++) {
        const sign = j ? 1 : -1
        for (let i = 0; i <= broad.n; i++) {
          const u = i / broad.n
          local(
            broad.points[i],
            rig.face,
            sign * (u * 7 - 0.38),
            -0.08 + 2.6 * u * u + 0.69 * (1 - swell),
            -1.92 + u * u * 2.6,
          )
          broad.width[i] = (0.14 + 0.24 * u) * (0.11 + 0.89 * sin(PI * u))
        }
        broad.finish(1, 0.09, swell, 0.22 * j, up, 0.41)
      }
      star(rig.gem, 0.25, 0.26, awaken)
    }
    const guide = life(f, 84, 112, 146, 161)
    if (guide) {
      local(end, rig.tip, 0, 9.5, -3.3)
      ray(rig.tip, end, quiet ? 0.24 : 0.53, 0.23, guide)
    }
  }
  // Keep the six silhouettes separated even when the arena camera
  // remains to one side of the hero in reduced motion mode.
  const spreadAxis = new V(),
    depthAxis = new V()
  function fan(out, x, y, z, scale) {
    return out
      .copy(hinge)
      .addScaledVector(spreadAxis, x * scale)
      .addScaledVector(up, y * scale)
      .addScaledVector(depthAxis, z * scale)
  }
  function pinions(f, quiet) {
    const show = life(f, 115, 126, 153, 163)
    if (!show) return
    const size = quiet ? 0.32 : 0.72
    if (quiet) {
      depthAxis.subVectors(camera.position, rig.face).setY(0).normalize()
      spreadAxis.crossVectors(up, depthAxis)
    } else {
      spreadAxis.copy(side)
      depthAxis.copy(forward)
    }
    const reach = s(110, 139, f)
    const close = s(145, 162, f)
    const span = (0.35 + 0.65 * reach) * (1 - 0.91 * close)
    hub.copy(rig.tip)
    hinge
      .copy(rig.face)
      .addScaledVector(up, quiet ? -0.43 : -0.23)
      .addScaledVector(depthAxis, -1.32 * size)
    hinge.lerp(hub, close * 0.85)
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1
      // Stagger three overlapping tiers of banking glass. The tips follow
      // the spreading shoulders. A deep notch separates the lower lobe.
      const count = mobile ? 9 : 15
      for (let j = 0; j < count; j++) {
        const a = j / (count - 1),
          k = 171 + i * 57 + j
        const born = s(112 + 11 * a, 125 + 9 * a, f)
        const fold = s(143 + 6 * a, 162, f)
        const extent = (0.26 + 0.74 * reach) * born * (1 - 0.965 * fold)
        const top = a < 0.54
        const h = top ? 1 - 0.52 * a : 1.24 - 0.81 * a
        const dx = extent * (6.73 + 3.91 * sin(3.92 * a) + 0.91 * seed[k]) * h
        const dy = extent * (8.36 - 12.74 * a + 0.59 * seed[k + 1]) + 1.13 * span + 0.36 * close
        // Leave a V of dark sky between the shoulders. The inner ends of
        // the plumes only converge once the sword has begun to lift.
        fan(left, sign * span * (0.25 + 0.32 * a), 0.17 * (1 - a), -0.33 * a, size)
        fan(right, sign * dx, dy, -0.55 - 3.43 * a + 1.32 * close + 0.6 * seed[k + 2], size)
        fin.copy(up).addScaledVector(spreadAxis, -sign * 0.18)
        const width = (2.02 + 1.34 * (1 - a)) * extent * size
        plume(
          left,
          right,
          fin,
          width,
          sign * (0.49 - 0.89 * a),
          0.09 + 0.81 * a,
          show * born * (top ? 0.95 : 0.78),
          j * 0.371 + i,
        )
        if (j % 4 === 2 && j < 14) {
          edge(left, right, fin, width * 0.91, sign * (a - 0.64), 0.033, show * born * 0.93, k)
        }
        if (j % 4 === 1) {
          local(w, right, -sign * 0.32 * size, 0.16 * size, -0.28 * size)
          ray(left, w, 0.096 * span * size, 0.3, show * born * 0.76, k * 0.27)
        }
      }
      for (let j = 0; j < 3; j++) {
        const delay = 3.07 * j
        const fall = s(144 + delay, 162, f)
        const z = -2.2 - 0.32 * j
        const dist = (5.82 + 1.74 * j) * (0.44 + 0.56 * reach)
        fan(start, sign * dist * (0.56 + 0.15 * j), dist * (1.17 - 0.42 * j), z + 1.79, size)
        fan(end, sign * (1.46 + j * 0.67), 2.19 - 0.79 * j, -0.41, size)
        end.lerp(hub, fall)
        start.lerp(hub, 0.91 * fall)
        const alpha = show * life(f, 114 + delay, 121 + delay, 154, 161)
        ghost.sword(start, end, front, j === 2 ? 0.92 : 0.14, alpha, 0.74)
        star(start, (0.38 + 0.28 * span) * size, j === 2 ? 1.86 : 0.18, alpha, 0.23)
        local(p, start, sign * 3.83 * size, (3.47 - j * 1.32) * size, -size)
        strand(
          start,
          p,
          0.021 * size,
          j ? 0.18 : 1.76,
          alpha * 0.78 * (1 - fall),
          sign * 0.27,
          0.14,
          i + j * 0.11,
        )
        if (f > 136) ray(start, end, (0.63 * fall + 0.08) * size, 0.28 + j * 0.21, alpha * fall, j)
      }
      // Thin bright streamers cut through the deeper feathers.
      for (let j = 0; j < 4; j++) {
        const k = 460 + i * 49 + 5 * j
        const a = seed[k]
        fan(w, sign * 11 * span, (9 - 12 * a) * span, -1.51 - 1.73 * seed[k + 1], size)
        strand(
          w,
          hub,
          (0.009 + seed[k + 2] * 0.012) * size,
          j % 3 ? 0.09 : 1.79,
          show * 0.64 * (1 - close),
          sign * 1.32 * size,
          (-1.46 - 0.5 * seed[k]) * size,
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
        d = (1 - t * t) * span * (4 + seed[k + 2] * 8) * size
      v.copy(side)
        .multiplyScalar(cos(a))
        .addScaledVector(up, sin(a))
        .addScaledVector(forward, -seed[k + 3])
      p.copy(hub).addScaledVector(v, d)
      flecks.put(
        p,
        v,
        (0.018 + 0.023 * seed[k]) * size,
        (0.067 + 0.24 * t) * size,
        seed[k + 4] * 1.89,
        show * 4 * t * (1 - t),
        0.71,
      )
    }
    if (!quiet) star(hub, 0.73, 1.83, eclipse, 0.071)
  }
  function descent(f, quiet) {
    const show = life(f, 157, 165, 197, 202)
    if (!show) return
    const unfold = s(156, 171, f)
    const fold = s(180, 201, f)
    const crush = s(191, 203, f)
    const scale = quiet ? 0.48 : 1
    hub.copy(rig.tip)
    // Split along the long axis, then pinch the slivers into a single
    // cutting plane above the wielder. The red core is only visible here.
    const span = (1 - 0.92 * fold) * scale
    for (let i = 0; i < 7; i++) {
      const a = ((i % 2 ? 1 : -1) * Math.ceil(i / 2)) / 3
      const startTime = 157 + 1.5 * i
      const flare = s(startTime, startTime + 9, f)
      const length = (0.36 + 0.64 * flare) * scale
      const x = 1.4 + 2.7 * a * span
      const y = 6.6 + 4.65 * a * span + 1.48 * fold
      const z = 7.1 - 6.58 * a * span - 6.24 * fold
      local(far, hub, x * length, y * length, z * length)
      const breadth =
        (i === 0 ? 3.87 : 2.41 - 0.13 * i) * (0.04 + 0.96 * unfold) * (1 - 0.88 * crush) * scale
      const tint = i === 0 ? 1 : i < 4 ? 0.97 : 0.04
      edge(hub, far, up, breadth, 0.14 + a * 0.96, tint, show * flare, 0.73 * i)
      local(near, far, 0.18 * i, 0.29 * span, 0.07 * i)
      if (i > 3) strand(hub, near, 0.008 + 0.005 * span, 0.28, show * 0.46, 0.42 * a, 0.3 * span, i)
    }
    // A curved lip of azure water rips away from the heel on each side.
    // Stagger the fronts so the hero stays inside the negative space.
    for (let j = 0; j < 3; j++) {
      const sign = j === 1 ? 1 : -1
      const d = s(162 + 3 * j, 179 + 3 * j, f)
      const peel = life(f, 159 + 4 * j, 170 + 3 * j, 183 + 3 * j, 199)
      if (!peel) continue
      for (let i = 0; i <= broad.n; i++) {
        const u = i / broad.n
        const k = u * (0.52 + 0.48 * d)
        const reach = (6.72 + 2.37 * j) * scale
        const curl = sin(k * PI) * reach
        local(
          broad.points[i],
          hub,
          (k - 0.31) * reach * 0.88,
          (-2.7 + 7.23 * k * k - 0.38 * j) * scale + 0.36 * sign * curl,
          sign * reach * (0.92 - k * 1.98) + 0.32 * curl,
        )
        broad.width[i] = scale * (0.64 - 0.21 * j) * sin(u * PI) * (0.29 + 1.12 * k)
      }
      broad.finish(1, j === 2 ? 0.43 : 0.021, peel * 0.59, j * 0.17, up, 0.49, 0.59 * sign)
    }
    star(hub, 1.26 * scale, 1.73, show, 0.09)
    burst(hub, (f - 164) / 36, 4.9 * scale, show, 1280, 80)
  }
  // A few large, torn lobes ride out of the near lip. A thin ligament
  // breaks behind each one. Keep the space around the sword arm clear.
  function spindrift(f, quiet) {
    const beat = f >= 244 ? 244 : 208
    const t = (f - beat) / 60
    if (t < 0 || t > 0.59) return
    const back = beat === 244
    const count = quiet ? 4 : mobile ? 11 : 23
    for (let j = 0; j < count; j++) {
      const k = (back ? 4830 : 4570) + j * 8
      const age = t - 0.132 * seed[k]
      if (age <= 0) continue
      const sign = j % 4 === 0 ? 1 : -1
      const u = age / (0.28 + 0.19 * seed[k + 1])
      if (u >= 1) continue
      const spread = (1 - (1 - u) ** 3) * (quiet ? 0.38 : 1)
      const x = sign * (0.39 + (1.17 + 2.62 * seed[k + 2]) * spread)
      const z = (sign > 0 ? -1.32 : -0.59) - spread * (1.48 + 2.47 * seed[k + 3])
      const lift = (back ? 1.36 : 2.01) * (0.6 + seed[k + 4]) + (sign > 0 ? 0.61 : 0)
      const y = -0.61 + lift * u * (3.21 - 2.57 * u)
      const width = (0.032 + 0.137 * seed[k + 5] ** 2) * (1 - 0.59 * u)
      const length = width * (1.47 + 1.86 * (1 - u))
      const opacity = life(u, 0, 0.19, 0.63, 1)
      local(p, target, x, y, z)
      v.copy(side)
        .multiplyScalar(sign * 2.11)
        .addScaledVector(forward, -1.51)
      v.y = lift * (2.01 - 3.51 * u)
      v.normalize()
      air.put(p, v, width, length, seed[k + 6], opacity, 2 + u)
      w.copy(p).addScaledVector(v, -length * (1.12 + 1.84 * u))
      air.put(w, v, width * 0.36, length * 0.53, seed[k + 7], opacity, 2 + u)
    }
  }
  function sundering(f, quiet) {
    if (f < 201) return
    const hit = life(f, 200, 208, 213, 228)
    const second = life(f, 237, 244, 247, 261)
    const split = life(f, 199, 209, 231, 261)
    const open = s(208, 226, f)
    local(far, target, 1.16, 11.5, -8.2)
    local(near, target, -0.38, -1.33, 1.18)
    if (hit) {
      p.copy(far).lerp(near, s(198, 208, f))
      local(start, p, 0.84, 6.03, -4.25)
      ghost.sword(start, p, front, 0.08, hit * (1 - s(208, 214, f)), 0.56)
      ray(far, near, 1.21, 0.05, hit * (1 - s(208, 219, f)))
    }
    if (split) {
      // A pair of fine outlined mirror faces part in perspective.
      for (let i = 0; i < 2; i++) {
        const sign = i ? 1 : -1
        local(root, target, sign * (0.39 + 0.88 * open), 0.78, 0.48 - 0.46 * open)
        cross
          .copy(side)
          .multiplyScalar(0.86)
          .addScaledVector(forward, sign * 0.61)
          .normalize()
        diamond(root, cross, up, (1.56 + 0.62 * open) * s(198, 211, f), i ? 0.67 : 0.03, split * 0.92, i)
      }
      for (let j = 0; j < 9; j++) {
        const rise = f - 208 - j * 0.94
        const alpha = life(rise, 0, 3, 5, 17)
        if (!alpha) continue
        const d = (j - 4) * 0.66
        local(left, target, d, -1.04, 0.34 + 0.35 * d)
        local(right, left, 0.012, 1.62 + 3.1 * seed[j + 100], -0.03)
        ray(left, right, (0.026 + 0.068 * seed[j + 98]) * alpha, 0.11, alpha, j * 0.133)
      }
    }
    // The stroke travels through the target away from the sword hand.
    // A tall bank rolls over to one side, then its low countercurrent
    // cuts through the first wave on the third damage marker.
    const t = (f - 208) / 76,
      back = (f - 244) / 57
    wave(target, forward, side, -0.52, t, 7.12, 8.02, 11.45, 0.31)
    wave(target, forward, side, -1.26, t - 0.028, 5.37, 7.08, 6.67, 0.83)
    wave(target, forward, side, 0.58, t, 4.92, 4.19, 5.79, 0.46)
    wave(target, forward, side, -1.94, t * 1.14 - 0.033, 4.2, 5.3, 4.17, 0.67)
    spindrift(f, quiet)
    wave(target, forward, side, 0.97, back, 4.78, 2.93, 6.18, 0.52)
    // The five slots on touch fit four banks and the return. Never
    // introduce a previously culled crest halfway through its lifetime.
    if (!mobile) {
      wave(target, forward, side, -1.76, back - 0.03, 4.89, 2.31, 5.59, 0.04)
      wave(target, forward, side, -0.36, back - 0.064, 7.61, 2.27, 6.44, 0.91)
    }
    // The release leaves a refracted furrow that travels *through* the
    // wave. The trailing fragments peel off as the bank bends away.
    const wake = life(f, 205, 215, 240, 271)
    if (wake) {
      for (let i = 0; i < 2; i++) {
        const k = i * 0.24
        local(left, target, -1.6 + k, -0.97, -3.1 + k)
        local(right, target, -3.93 - k * 6, 2.62 + k * 4.9, 6.12 - k * 4)
        plume(left, right, up, 1.31 + k, 0.72 - k, 0.24 + k * 0.67, wake * 0.39, k)
        if (i === 1) strand(left, right, 0.016, 0.39, wake * 0.76, 0.57, -0.39, 0.49)
      }
      const shine = life(f, 211, 221, 232, 252)
      for (let j = 0; j < 3; j++) {
        local(left, target, -0.92 * j, 0.07 + 0.67 * j, -0.57 + 0.87 * j)
        star(left, 1.14 - j * 0.19, j === 2 ? 1.84 : 0.04, shine, 0.09)
        diamond(left, side, up, (0.41 + 0.15 * j) * shine, 0.23, shine)
      }
    }
    if (second) {
      local(near, target, 4.9, -1.07, -4.46)
      local(far, target, -6.3, 3.17, 6.87)
      for (let j = 0; j <= broad.n; j++) {
        const u = j / broad.n
        broad.points[j]
          .lerpVectors(near, far, u)
          .addScaledVector(side, -2.63 * u * (1 - u))
          .addScaledVector(up, -5.7 * u * (1 - u))
        broad.width[j] = 0.43 * sin(PI * u)
      }
      broad.finish(1, 0.17, second, 0.29, up, 0.72, 0.51)
      ray(near, far, 0.26, 0.18, second * 0.62)
      local(near, target, -1.1, -1.07, 1.3)
      local(far, target, 4.9, 5.42, -3.31)
      plume(near, far, up, 2.36, -0.39, 0.43, second, 0.86)
    }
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
      const radius = 0.006 + 0.014 * seed[k + 4]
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
    descent(f, quiet)
    sundering(f, quiet)
  }
}
