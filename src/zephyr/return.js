// Third stroke onward. All paths share the bearing captured on the draw.
// The player is free to orbit the actual volumes during the entire cast.
import { V } from '../mesh.js'
import { s } from './moves.js'

const { sin, cos, max, sqrt, PI } = Math
const envelope = (f, a, b, c, d) => s(a, b, f) * (1 - s(c, d, f))

export function returnStroke({
  rig,
  target,
  across,
  out,
  up,
  broad,
  edge,
  ghost,
  flecks,
  seed,
  star,
  strand,
  plume,
  ray,
  imprint,
}) {
  const a = new V(),
    b = new V(),
    c = new V(),
    p = new V(),
    q = new V()
  const axis = new V(),
    hub = new V(),
    tip = new V(),
    end = new V(),
    foot = new V()
  const normal = new V(),
    contact = new V()
  function local(v, x, y, z) {
    return v.copy(target).addScaledVector(across, x).addScaledVector(up, y).addScaledVector(out, z)
  }

  // A broad turn at belt height, cutting first behind the target then
  // in front. The silver lip overtakes the wider body and runs off the tip.
  function sweep(f, returning) {
    const d = f - (returning ? 108 : 87)
    const alpha = envelope(d, -10, -1, 9, 23)
    if (!alpha) return
    const sign = returning ? -1 : 1
    const front = s(-11, 8, d)
    const back = s(-4, 24, d)
    for (let j = 0; j <= edge.n; j++) {
      const u = j / edge.n
      const t = back + u * (front - back)
      const turn = (t - 0.49) * 5.18
      const w = sin(PI * u)
      const radius = 2.28 + 0.58 * t + 0.37 * sin(turn * 1.7)
      local(
        edge.points[j],
        sign * sin(turn) * radius,
        0.15 + sign * (0.59 - 1.24 * t) + 0.52 * (1 - cos(turn)) + 0.69 * back,
        -0.26 + cos(turn) * 1.48,
      )
      edge.width[j] = w * (0.22 + 0.36 * u) * alpha
    }
    edge.finish(1, returning ? 0.68 : 0.06, alpha, sign * 1.71, up, 0.52, -0.74 * sign)
    const head = edge.points[Math.floor(edge.n * 0.84)]
    star(head, alpha * 0.78, 1.7, alpha, 0.07)
    // Split the inner edge into two fine filaments with different rise.
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j <= broad.n; j++) {
        const u = j / broad.n
        const t = (back + u * (front - back)) * 5.18 - 2.54 - i * 0.59
        local(
          broad.points[j],
          sign * sin(t) * (2.94 + i * 0.33),
          0.24 + 0.31 * i + sign * (0.45 - u) + sin(1.4 * t) * 0.37 + back * 1.1,
          cos(t) * 1.34 + 0.29 * i,
        )
        broad.width[j] = sin(PI * u) * alpha * (i ? 0.031 : 0.107)
      }
      broad.finish(i ? 0 : 1, i ? 1.81 : 0.17, 0.84 * alpha, i, up, 0.53)
    }
  }

  // The arena is rebased onto the moving target every tick. Store the
  // origin once as the lenses open so they remain fixed in the world.
  const origin = new V(),
    offset = new V(),
    face = new V()
  let cast
  function volley(f, action, field) {
    offset.set(field?.ox ?? 0, field?.oy ?? 0, field?.oz ?? 0)
    if (cast !== action) {
      origin.copy(offset)
      cast = action
    }
    offset.subVectors(origin, offset)
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? 1 : -1
      const inner = i >= 2
      const d = f - action.move.hit[4 + i] * 60
      const alpha = envelope(f, 112 + i, 121 + i, 166 + i, 178 + i)
      if (!alpha) continue
      const flash = envelope(d, -18, -14, -10, -3)
      const height = inner ? (i === 2 ? 2.58 : 2.34) : i === 0 ? 1.61 : 1.82
      local(hub, sign * (inner ? 0.96 : 2.37), height, inner ? -1.21 : 0.68).add(offset)
      // Bank the two pairs towards the impact. Neither the cast hand
      // nor the camera changes the plane once the lens has been placed.
      face
        .copy(out)
        .multiplyScalar(inner ? 1 : -1)
        .addScaledVector(across, -sign * (inner ? 0.47 : 0.81))
        .addScaledVector(up, -0.55)
        .normalize()
      axis.crossVectors(up, face).normalize()
      normal.crossVectors(face, axis)
      const size = (inner ? 0.444 : 0.411) * alpha
      for (let j = 0; j <= broad.n; j++) {
        const y = (2 * j) / broad.n - 1
        broad.points[j].copy(hub).addScaledVector(normal, y * size)
        broad.width[j] = size * sqrt(max(0, 1 - y * y))
      }
      broad.finish(5, 0.34 + flash * 1.1, alpha, i * 0.74, axis, 0.076)
      a.copy(hub).addScaledVector(normal, size)
      b.copy(hub).addScaledVector(normal, -size)
      star(a, 0.29 * size, 1.89, alpha)
      star(b, 0.25 * size, 0.07, alpha)
      const bind = envelope(d, -21, -16, -15, -11) * alpha
      if (bind) {
        strand(rig.hand, hub, 0.007, 0.21, 0.42 * bind, 0.28 * sign, 0.63)
        star(rig.hand, bind * 0.46, 1.85, bind)
      }
      if (d < -18 || d > 15) continue
      star(hub, size * (0.27 + 1.17 * flash), 0.16, alpha * (0.36 + 0.64 * flash), 0.03)
      if (d < -15) continue
      local(contact, -sign * 0.09, 0.28 - i * 0.081, 0.59)
      axis.subVectors(contact, hub).normalize()
      // The very first point of steel is at the centre. Keep the
      // blade rigid and let the guard exit last, with no rear streak.
      const u = Math.min(1, (d + 15) / 15)
      const past = Math.min(1, max(0, d / 5))
      const through = u * (0.29 + 0.71 * u * u) + 0.41 * past * (2 - past)
      const flight = envelope(d, -15, -12, 1, 7)
      tip.lerpVectors(hub, contact, through)
      end.copy(tip).addScaledVector(axis, -1.31)
      // An enemy can run behind an open lens in Expedition.
      if (face.dot(axis) < 0) face.negate()
      ghost.sword(end, tip, out, i % 2 ? 0.27 : 0.79, flight, 0.23, hub, face)
      star(tip, 0.21 * flight, 1.67, flight)
      // A wake opens between the lens and the departing pommel. A
      // tip-length streak here would obscure the guard as it comes out.
      const trace = envelope(d, -6, -1, 2, 13)
      if (trace && hub.distanceToSquared(tip) > 1.5 * 1.5) {
        b.copy(tip).addScaledVector(axis, -1.5)
        a.lerpVectors(hub, b, s(1, 13, d) * 0.95)
        plume(b, a, across, 0.26 * trace, 0.37, 0.57, trace * 0.64, i)
        ray(a, b, 0.12 * trace, 0.25 * i, trace * 0.67, i)
        strand(a, b, 0.012 * trace, 0.47, trace)
        if (d > 0) {
          c.lerpVectors(contact, tip, 1.28)
          plume(contact, c, up, 0.37, 0.14 * sign, 0.83, trace * 0.66, i)
        }
      }
    }
  }

  // The reflection drops through its own image. Keep the tip and the
  // mouth of the fracture on the same line, even on a side view.
  function pin(f, caught) {
    const show = envelope(f, 170, 183, 223, 227)
    if (!show) return
    const drop = s(187, 194, f)
    const drive = envelope(f, 189, 194, 198, 206)
    const pull = s(220, 227, f)
    const y = 3.39 * (1 - drop) - 1.18
    local(tip, 0, y, 0.53)
    const height = (2.63 - 0.18 * s(194, 197, f) + 0.09 * s(197, 207, f)) * (1 - pull)
    end.copy(tip).addScaledVector(up, height)
    const open = 0.19 + 0.74 * s(186, 200, f) - 0.84 * pull
    ghost.sword(end, tip, out, caught ? 0.88 : 0.43, show, open, null, null, true)
    hub.lerpVectors(end, tip, 0.116)
    star(hub, 0.16 + 0.38 * drive + 0.37 * pull, 0.33, show, 0.041)
    // A silver leading edge runs down the fuller. The two halves of the
    // guard fold in before the sword is drawn through the stone.
    for (let i = -1; i <= 1; i += 2) {
      a.copy(hub).addScaledVector(out, 0.088)
      b.copy(a).addScaledVector(across, i * (0.28 + 0.27 * open) * show)
      b.y += (0.33 + 0.16 * open) * show
      plume(a, b, up, 0.23 * show, -0.29, 0.47, 0.7 * show, i + 1.3)
      strand(a, b, 0.014, 0.24, show, 0, -0.07)
      p.copy(a).addScaledVector(across, i * 0.084 * show)
      q.copy(tip).addScaledVector(out, 0.043)
      strand(p, q, 0.011, 0.42, 0.85 * show)
    }
    if (drive > 0.002) {
      local(p, 0, 6.1, 0.53)
      q.copy(tip)
      ray(p, q, 0.42, 0.19, drive)
      plume(q, p, across, 0.45, 0.01, 0.27, drive, 0.07)
      // Thin, offset splinters torn away at the point. They disappear
      // before the quiet beat, leaving only the reflection.
      for (let i = 0; i < 19; i++) {
        const u = s(193 + seed[563 + i] * 3, 204 + seed[218 + i] * 6, f)
        if (!u || u === 1) continue
        const phi = i * 2.4
        const r = (0.38 + seed[127 + i] * 0.98) * u
        local(a, r * cos(phi), -1.02 + u * (2.2 + 2.73 * seed[648 + i] - u * 4.1), 0.53 + r * sin(phi))
        if (a.y <= 0) continue
        b.copy(across)
          .multiplyScalar(cos(phi))
          .addScaledVector(out, sin(phi))
          .addScaledVector(up, 2.8 - 4.7 * u)
          .normalize()
        flecks.put(a, b, 0.008, 0.24 * (1 - u) + 0.026, 0.31, drive, 1.35)
      }
    }
  }

  // The last two leaves of the canopy carry the outline of Aster's
  // guard. Each quill banks outwards and loses its silvering at the tip.
  function crest(d, power) {
    const show = envelope(d, 7, 18, 31, 41)
    if (!show) return
    const fan = s(9, 27, d)
    const peel = s(27, 41, d)
    for (let sign = -1; sign <= 1; sign += 2) {
      for (let i = 0; i < 4; i++) {
        const span = (1.51 - 0.207 * i) * (0.76 + 0.24 * fan) * power
        for (let j = 0; j <= broad.n; j++) {
          const u = j / broad.n
          const lobe = sin(PI * u)
          const x = 0.09 + span * u + 0.047 * i + 0.17 * peel
          const y = u * (0.41 - 0.199 * i) - lobe * (0.112 - 0.024 * i) + peel * (0.14 - 0.13 * i)
          const z = u * (0.27 + 0.12 * i) + 0.19 * lobe
          broad.points[j]
            .copy(hub)
            .addScaledVector(across, sign * x)
            .addScaledVector(out, z)
            .addScaledVector(up, y)
          broad.width[j] = (0.107 + 0.088 * lobe) * sqrt(max(0, lobe)) * (1 - 0.59 * u)
        }
        const alpha = show * (1 - s(30 - i, 41 - i, d))
        broad.finish(6, sign < 0 ? 0.16 : 0.75, alpha, i + 0.57, up, 0.32, sign * 0.67)
        a.copy(broad.points[0])
        b.copy(broad.points[broad.n])
        strand(a, b, 0.007, i === 0 ? 1.61 : 0.53, alpha * 0.56, 0.04 * sign, -0.047)
        if (!i) star(b, 0.21, 0.17, alpha, 0.21 * sign)
      }
    }
  }

  // The outer spray draws three broken arcs that climb through the
  // airborne glass. Leave a gap in the foreground over the weapon hand.
  function drafts(d, power) {
    const show = envelope(d, 2, 9, 17, 34)
    if (!show) return
    for (let i = 0; i < 3; i++) {
      const travel = s(2 + 2 * i, 34, d)
      for (let j = 0; j <= broad.n; j++) {
        const u = j / broad.n
        const angle = 2.34 * i + 2.56 * u + 1.97 * travel
        const r = power * (1.04 + 2.13 * travel + 0.57 * u)
        const y = -0.91 + 0.91 * i + 0.56 * travel + 0.83 * u + 0.18 * sin(4.71 * u + i)
        local(broad.points[j], r * cos(angle), y, r * sin(angle))
        broad.width[j] = sin(PI * u) * (0.047 + 0.105 * u)
      }
      broad.finish(1, i === 0 ? 0.71 : 0.31, show * 0.33, i * 0.64, up, 0.47, 0.79)
    }
  }

  // A chain of hollow, double-pointed prisms connects the socket to the
  // underside of the breaking sky. Light overtakes each joint in turn.
  function breach(d, power) {
    const life = envelope(d, -0.37, 1.7, 26, 41)
    if (!life) return
    const rise = 1 - (1 - s(-0.13, 6.9, d)) ** 3
    const lift = s(25, 40, d)
    const h = 3.67 * rise - 0.66 * s(11, 36, d) + 0.19 * lift
    local(foot, 0, -1.02 + 2.32 * lift, 0.53)
    local(hub, 0, h - 1.03, 0.06)
    // A final glint runs along the real blade as the hand comes down.
    const gleam = envelope(d, 21, 28, 30, 39)
    if (gleam) {
      a.lerpVectors(rig.gem, rig.tip, s(21, 38, d))
      star(a, 0.43 * gleam, 0.18, gleam, 0.155)
      strand(rig.gem, rig.tip, 0.017, 0.14, 0.83 * gleam)
    }
    crest(d, power)
    drafts(d, power)
    const pulse = 1 - s(6, 24, d)
    for (let i = 0; i < 4; i++) {
      const phi = i * PI * 0.5 + d * 0.047
      for (let j = 0; j <= broad.n; j++) {
        const u = j / broad.n
        const t = 3 * u
        const bevel = 1 - Math.abs(2 * (t % 1) - 1)
        const turn = phi + u * 2.61
        const radius = life * bevel * bevel * (0.261 + 0.219 * u)
        broad.points[j]
          .lerpVectors(foot, hub, u)
          .addScaledVector(across, cos(turn) * radius + 0.031 * sin(17 * u - d * 0.54))
          .addScaledVector(out, sin(turn) * radius)
        broad.width[j] = life * (0.009 + 0.013 * bevel + 0.021 * pulse)
      }
      broad.finish(0, i === 1 ? 1.72 : 0.36, life * 0.93, i * 0.76, across, 0.83, 0.67)
    }
    strand(foot, hub, 0.018 + 0.074 * pulse, 1.82, life, 0.031)
    // A small flare at the underside of the mirror, carried away
    // with the last glint along each of its curling edges.
    const flash = envelope(d, 3, 9, 13, 26)
    star(hub, 1.48 * flash * power, 0.23, flash, 0.013)
    for (let i = -1; i <= 1; i += 2) {
      const spread = s(4 + i, 16 + i, d)
      local(a, i * (0.21 + 3.13 * spread), h - 1.19 + i * 0.093, 0.38 + i * 0.53)
      strand(hub, a, 0.014, 0.25, flash, 0.24 * i, -0.12 * spread)
      star(a, flash * 0.22, 1.78, flash, -0.13 * i)
    }
    for (let i = 1; i <= 3; i++) {
      a.lerpVectors(foot, hub, i / 3)
      const shine = envelope(d, i * 1.15, 1.3 * i + 1.31, 6 + i, 10 + i)
      star(a, (0.24 + 0.83 * shine) * power, 1.76, 0.88 * life, -0.13)
    }
  }

  return function score(action, f, field) {
    if (f < 77) return
    if (f < 132) {
      sweep(f, false)
      sweep(f, true)
    }
    if (f >= 112 && f < 183) volley(f, action, field)
    if (f >= 170) pin(f, action.parried)
    if (f >= 229) {
      const d = f - 229
      const scale = action.parried ? 1.19 : 1
      breach(d, scale)
      imprint(target, d / 41, 5.63, 0.51)
    }
  }
}
