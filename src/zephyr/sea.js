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
  glint,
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
  wing,
  spray,
  ray,
  imprint,
  mobile,
}) {
  const hub = new V(),
    left = new V(),
    right = new V(),
    hinge = new V(),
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
      // Five distant lights leave room for three on the gem, six sword
      // reflections and both rising arcs in the sixteen-volume batch.
      for (let j = 0; j < 5; j++) {
        const k = 2005 + 5 * j,
          a = TAU * seed[k]
        local(start, base, cos(a) * 4.37, -2.7, sin(a) * 3.7 - 3.1)
        local(end, base, cos(a) * 0.79, 10.1, sin(a) * 1.76 - 1.97)
        for (let m = 0; m <= broad.n; m++) {
          const t = m / broad.n
          broad.points[m].lerpVectors(start, end, t)
          broad.width[m] = (0.6 + 1.12 * seed[k + 1]) * (1 - 0.58 * t)
        }
        broad.finish(4, 0, light * (quiet ? 0.09 : 0.21), seed[k + 3], side, 0.68)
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
      // The white column opens from the gem. Two much deeper blue
      // shoulders flare behind it, clear of the face in the close-up.
      for (let j = 0; j < 3; j++) {
        const sign = j === 2 ? 0 : j ? 1 : -1
        for (let i = 0; i <= broad.n; i++) {
          const u = i / broad.n
          local(
            broad.points[i],
            rig.gem,
            sign * (1.36 + 0.29 * sin(4 * u + j)) * u,
            10 * u,
            -0.12 - u * (sign ? 2.77 : 1.53),
          )
          broad.width[i] = (sign ? 2.03 : 0.89) * (0.13 + 0.54 * s(0, 0.21, u) + 1.13 * u) * beam
        }
        broad.finish(4, sign ? 0.35 : 1, beam * (sign ? 0.62 : 1), j * 0.66, side, 0.58)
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
        // Light pools on the reflected hilts and broadens towards the sky.
        for (let m = 0; m <= broad.n; m++) {
          const u = m / broad.n
          broad.points[m].lerpVectors(start, p, u)
          broad.width[m] = (0.044 + 0.49 * u) * spread
        }
        const close = s(97, 111, f)
        broad.finish(4, 0.32, awaken * (1 - close) * 0.76, i * 0.19, side, 0.68)
        strand(p, start, 0.011, 0.3, awaken * close * 0.71, 0.09 * sign, 0.04, i)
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
            0.31 + 2.6 * u * u + 0.69 * (1 - swell) - 0.49 * s(78, 106, f),
            -1.92 + u * u * 2.6,
          )
          broad.width[i] = (0.22 + 0.66 * u) * (0.28 + 0.72 * sin(PI * u)) * (0.4 + 0.6 * swell)
        }
        broad.finish(8, 0.09, swell * 0.87, 0.22 * j, up, 0.61, 0.31)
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
        wing(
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
      const lift = s(163, 172, f)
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
        broad.width[i] =
          scale * (0.64 - 0.21 * j + lift * (0.86 - 0.09 * j)) * sin(u * PI) * (0.29 + 1.12 * k)
        if (lift < 1) {
          glint.points[i].copy(broad.points[i])
          glint.width[i] = broad.width[i]
        }
      }
      // Keep the original glint through the last frame of the wing fold.
      glint.finish(1, 0.021, peel * 0.59 * (1 - lift), j * 0.17, up, 0.49, 0.59 * sign)
      broad.finish(8, j === 2 ? 0.67 : 0.06, peel * lift, j * 0.17, up, 0.54, 0.59 * sign)
    }
    star(hub, 1.26 * scale, 1.73, show, 0.09)
    burst(hub, (f - 164) / 36, 4.9 * scale, show, 1280, 80)
  }
  // The first two plumes rise along the cut. The return throws a third
  // across it. Their feet stay in the water while the upper ends overtake
  // one another, bank out and fall back into the broken wave.
  function waterPlume(f, i, alpha) {
    if (alpha < 0.006) return
    const back = i === 2
    const age = back ? (f - 237) / 24 : (f - 205 - 2 * i) / 64
    const rush = 1 - (1 - s(0, back ? 0.55 : 0.41, age)) ** 2
    const fall = s(0.46, 1, age)
    const reach = 0.23 + 0.6 * rush + 0.51 * age
    const height = (back ? 5.87 : i ? 5.63 : 2.76) * rush * (1 - 0.67 * fall)
    const breadth = (back ? 1.63 : i ? 1.24 : 1.52) * (0.33 + 0.67 * rush)
    for (let j = 0; j <= spray.n; j++) {
      const u = j / spray.n
      const curl = sin(PI * u)
      const arc = u * (0.19 + 0.81 * u * u)
      const along = reach * (u + (0.1 + 0.19 * fall) * curl)
      const roll = curl * (0.42 + 1.57 * age) * (back ? -1 : 1)
      const peel = s(0.16, 0.6, age) * u * u
      local(
        spray.points[j],
        target,
        back ? -1.1 + 6.32 * along - roll : -0.61 - (2.06 + 1.65 * i) * along + roll + 1.63 * peel,
        -1.04 + height * arc + (back ? 0.26 : i ? 0.4 : 0.1) * curl * rush,
        back ? 1.3 - 4.7 * along + roll : -2.62 + (8.81 - 2.22 * i) * along + roll + 1.81 * peel,
      )
      const rake = sin(16 * u + i * 2.71 - 4.2 * age)
      spray.width[j] = breadth * curl * (0.53 + 1.1 * u + 0.18 * rake) * (1 - 0.47 * fall)
    }
    spray.finish(i, age, alpha, 0.391 * i, up, 0.52, back ? -0.91 : 0.87 - 1.29 * i + 1.43 * age)
  }

  // A diagonal seam of light cut through the hollow, in world space.
  // Begin just below the floor, open on the near face of the first
  // mirror, and carry the hot edge beyond the second as the water turns.
  function incision(f, quiet) {
    const open = life(f, 206, 214, 247, 271)
    if (!open) return
    const throwOut = s(208, 231, f)
    const follow = s(237, 263, f)
    const swell = life(f, 208, 214, 217, 232) + 0.73 * life(f, 240, 245, 247, 257)
    const length = 0.54 + 0.46 * throwOut + 0.43 * follow
    for (let j = 0; j <= broad.n; j++) {
      const u = j / broad.n
      const d = u - 0.42
      const bend = sin(PI * u)
      local(
        broad.points[j],
        target,
        -0.31 - d * (1.22 - 0.69 * follow) + 0.13 * sin(6 * u - 3.4 * throwOut),
        -0.24 + 3.23 * d + 0.56 * d * d - 1.29 * follow,
        -0.96 + d * length * 6.8 + 1.96 * follow,
      )
      broad.width[j] = bend * (1.09 + 0.33 * swell + 0.19 * sin(10 * u - f * 0.19))
    }
    broad.finish(10, swell, open * (quiet ? 0.54 : 1), follow, side, 0.74, 0.42)
  }
  function sundering(f, quiet) {
    if (f < 201) return
    const hit = life(f, 200, 208, 213, 228)
    const second = life(f, 237, 244, 247, 261)
    const glass = life(f, 199, 209, 231, 261)
    local(far, target, 1.16, 11.5, -8.2)
    local(near, target, -0.38, -1.33, 1.18)
    if (hit) {
      p.copy(far).lerp(near, s(198, 208, f))
      local(start, p, 0.84, 6.03, -4.25)
      ghost.sword(start, p, front, 0.08, hit * (1 - s(208, 214, f)), 0.56)
      ray(far, near, 1.21, 0.05, hit * (1 - s(208, 219, f)))
    }
    if (glass) {
      // Both frames form on the same axis. Hold them together through
      // the flash, then send the violet pane forward past the target.
      const radius = 2.04 * s(198, 214, f)
      const slide = 0.72 * s(217, 232, f) + 0.28 * s(217, 243, f)
      local(root, target, 0, 0.36, 0)
      for (let i = 0; i < 2; i++) {
        if (i) root.addScaledVector(forward, 0.02 + 1.53 * slide)
        for (let j = 0; j <= broad.n; j++) {
          const h = (2 * j) / broad.n - 1
          broad.points[j].copy(root).addScaledVector(up, radius * h)
          broad.width[j] = radius * (1 - abs(h))
        }
        broad.finish(9, i ? 0.72 : 0.03, glass * (i ? 0.58 + 0.42 * slide : 1), slide, side, 0.12)
      }
      for (let j = 0; j < 5; j++) {
        const rise = f - 208 - j * 1.72
        const alpha = life(rise, 0, 3, 5, 17)
        if (!alpha) continue
        const d = (j - 2) * 1.23
        local(left, target, d, -1.04, 0.34 + 0.35 * d)
        local(right, left, 0.23 * d, (2.4 + 3.1 * seed[j + 100]) * s(0, 7, rise), -0.36)
        for (let m = 0; m <= broad.n; m++) {
          const u = m / broad.n
          broad.points[m].lerpVectors(left, right, u)
          broad.width[m] = (0.28 + 0.54 * seed[j + 98]) * (0.28 + 0.79 * sin(PI * u)) * alpha
        }
        broad.finish(4, 0.55, 0.85 * alpha, j * 0.133, side, 0.67)
      }
    }
    incision(f, quiet)
    // The stroke travels through the target away from the sword hand.
    // A tall bank rolls over to one side, then its low countercurrent
    // cuts through the first wave on the third damage marker.
    const t = (f - 208) / 71,
      back = (f - 244) / 46
    // Lay one long hollow along the sword path. The near and far
    // shoulders peel off the same bank at different points on the cut.
    // Keep the transforms fixed for the entire life of the spray.
    local(root, target, -0.21, 0, -0.78)
    wave(root, forward, side, -1.12, t, 3.26, 6.46, 9.16, 0.31)
    local(root, target, -0.47, 0, 0.92)
    wave(root, forward, side, -1.28, (f - 215) / 63, 2.87, 3.86, 7.29, 0.83, 0.56)
    local(root, target, -0.12, 0, -1.53)
    wave(root, forward, side, -0.66, (f - 210) / 48, 2.32, 0.89, 5.41, 0.46, 0.57)
    local(root, target, 0.18, 0, -1.37)
    wave(root, forward, side, 0.59, t * 1.4, 2.94, 0.48, 4.07, 0.67, 0.4)
    // A low, oblique return shears off the base, leaving a clear view
    // through the glass instead of raising a second wall over the target.
    local(root, target, 0.22, 0, -0.62)
    wave(root, forward, side, 0.41, back, 3.54, 1.21, 6.71, 0.52, 0.74)
    if (!mobile) {
      local(root, target, -0.86, 0, 1.26)
      wave(root, forward, side, -0.44, (f - 247) / 41, 3.71, 0.87, 4.62, 0.04, 0.49)
      local(root, target, 0.74, 0, -2.31)
      wave(root, forward, side, 0.83, (f - 250) / 32, 2.14, 0.54, 3.29, 0.91, 0.43)
    }
    // The release leaves a refracted furrow that travels *through* the
    // wave. The trailing fragments peel off as the bank bends away.
    const wake = life(f, 205, 215, 240, 271)
    if (wake) {
      waterPlume(f, 0, 0.87 * wake)
      waterPlume(f, 1, 0.73 * life(f, 207, 218, 239, 271))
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
        broad.width[j] = 1.44 * sin(PI * u) * (0.7 + 0.58 * u)
      }
      broad.finish(8, 0.26, second, 0.29, up, 0.62, 0.51)
      waterPlume(f, 2, second)
    }
    imprint(target, (f - 208) / 96, 6.64, 0.19)
    burst(target, (f - 209) / 56, 4.69, 0.69, 3825, mobile ? 46 : 90)
    burst(target, (f - 244) / 62, 5.76, 0.72, 5622, mobile ? 38 : 88)
    const rain = life(f, 208, 227, 260, 304)
    if (!rain) return
    for (let j = 0; j < (mobile ? 74 : 171); j++) {
      const k = 6651 + j * 6,
        a = seed[k] * TAU,
        r = 0.41 + seed[k + 1] * 5.8
      const t = (seed[k + 2] + (0.009 + 0.007 * seed[k + 3]) * (f - 208)) % 1
      local(p, target, r * sin(a) - 0.72 * t, 5.87 * (1 - t * t) - 1.03, r * cos(a) + 1.07 * t)
      const radius = 0.003 + 0.007 * seed[k + 4]
      flecks.put(
        p,
        up,
        radius,
        radius * (1.8 + 9.6 * t),
        0.79 * seed[k + 5],
        rain * 2.71 * t * (1 - t),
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
