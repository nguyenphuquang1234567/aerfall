// Third stroke onward. All paths share the bearing captured on the draw.
// The player is free to orbit the actual volumes during the entire cast.
import { V, TAU } from '../mesh.js'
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
  diamond,
  plume,
  ray,
  glass,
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

  // Suspended point. Grow the guard first. The tip covers the whole
  // drop in six frames, and only the planted blade remains in the pause.
  function pin(f, caught) {
    const show = envelope(f, 165, 179, 225, 229)
    if (!show) return
    const fall = s(187, 194, f)
    const impact = envelope(f, 188, 194, 196, 207)
    const wind = s(202, 222, f)
    const sink = 1 - s(224, 229, f)
    const y = (1 - fall) * (2.42 + 0.49 * s(167, 185, f)) - 1.17
    local(tip, 0, y, 0.75)
    const size = (2.59 + 0.18 * wind + 0.13 * sin(f * 0.17)) * sink
    end.copy(tip).addScaledVector(up, size)
    ghost.sword(end, tip, out, caught ? 0.61 : 0.22, show, 0.35 + 0.61 * wind)
    hub.lerpVectors(end, tip, 0.12)
    star(hub, 0.34 + 0.83 * wind + 1.42 * s(222, 226, f), 1.83, show, 0.02)
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1
      a.copy(hub).addScaledVector(across, sign * 0.08)
      b.copy(a).addScaledVector(across, sign * (0.71 + 0.33 * wind) * show)
      b.y += 0.46 - 0.33 * wind
      plume(a, b, up, 0.48 * show, sign * 0.3, 0.3, show, 0.67 * i)
      strand(a, b, 0.017, 1.81, show, 0, -0.09)
      p.copy(hub).addScaledVector(across, sign * 0.15)
      strand(p, tip, 0.013, 0.18, show)
      if (wind) {
        q.copy(hub)
          .addScaledVector(across, sign * (1.51 - wind))
          .addScaledVector(up, 1.04 - wind)
        star(q, 0.34 * wind, 0.46, wind * show)
        strand(q, b, 0.009, 0.31, wind * show)
      }
    }
    if (impact > 0.002) {
      local(p, 0, 7.5, 0.77)
      q.copy(tip).addScaledVector(out, 0.03)
      ray(p, q, 1.26, 0.16, impact)
      plume(q, p, across, 1.07, 0.03, 0.21, impact, 0.13)
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j <= broad.n; j++) {
          const u = j / broad.n
          broad.points[j].lerpVectors(q, p, u)
          broad.width[j] = (0.66 - 0.27 * i) * (0.87 + u)
        }
        broad.finish(i ? 0 : 4, i === 2 ? 1.84 : 0.17, (i ? 0.81 : 1) * impact, i, across)
      }
      star(tip, 1.41 * impact, 0.24, impact)
      imprint(target, (f - 194) / 24, 2.44)
    }
    // Floor bevel visible through the brief lull. Five filaments converge
    // from each corner before the polish breaks in the opposite direction.
    const seal = envelope(f, 183, 194, 211, 229)
    local(foot, 0, -0.98, 0)
    diamond(foot, across, out, (1.89 - 1.08 * wind) * seal, 0.32, seal, 0.37)
    const gather = envelope(f, 201, 214, 220, 224)
    if (gather) {
      for (let i = 0; i < 20; i++) {
        const sign = i % 2 ? 1 : -1
        const phase = ((i % 4) * PI) / 2
        const k = s(202 + 12 * seed[120 + i], 225 + 5 * seed[133 + i], f)
        const r = (2.3 + 1.21 * seed[555 + i]) * (1 - k)
        local(a, cos(phase) * r, -0.96, sin(phase) * r)
        a.lerp(hub, k).addScaledVector(across, sign * sin(k * PI) * seed[241 + i] * 0.71)
        b.subVectors(hub, a).normalize()
        flecks.put(a, b, 0.011, 0.14 * sink, i % 3 ? 0.73 : 1.87, gather * sink, 1.23)
      }
    }
  }

  function breach(d, power) {
    const lash = envelope(d, -1, 2, 12, 24)
    const rise = s(-1, 6, d)
    const cool = s(12, 26, d)
    const height = 0.19 + 4.27 * rise + 0.83 * cool
    // The dying point pulls flat against the floor before the release.
    const pull = envelope(d, -7, -4, -1, 3)
    local(foot, 0, -0.93, 0.83)
    if (pull) {
      a.copy(foot).addScaledVector(across, -2.67 * pull)
      b.copy(foot).addScaledVector(across, 2.67 * pull)
      strand(a, b, 0.019, 1.94, pull)
      star(foot, 0.28 * pull, 1.92, pull, 0)
    }
    if (lash) {
      local(hub, 0, height - 1.03, 0.32)
      // Two faces of a twisting fracture with a hot core. Keep the same
      // nodes throughout the shot, including during the five-frame hold.
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j <= broad.n; j++) {
          const u = j / broad.n
          const phase = 11.7 * u - d * 0.217
          const w = 0.41 + 0.86 * u
          const twist = sin(phase) * 0.19 + 0.1 * sin(phase * 2.4 + 0.41)
          const shard = 1 - Math.abs(2 * ((u * 6.41 + d * 0.041) % 1) - 1)
          const drift = cos(phase * 1.5 + 0.21) * 0.14
          broad.points[j]
            .lerpVectors(foot, hub, u)
            .addScaledVector(across, w * (twist + drift * (i - 1) + 0.14 * (seed[841 + j] - 0.5)))
            .addScaledVector(out, 0.24 * sin(phase * 1.36) + 0.18 * u * i)
          broad.width[j] = (i ? 0.034 + (i === 1 ? 0.102 : 0.24) * shard : 0.26 + 0.37 * shard) * w * lash
        }
        broad.finish(
          i === 0 ? 4 : i === 1 ? 0 : 1,
          i === 1 ? 1.77 : 0.31,
          lash,
          0.13 * i,
          across,
          0.74,
          0.63,
        )
      }
      star(hub, 1.31 * lash, 1.89, lash, 0.16)
      for (let i = 0; i < 7; i++) {
        a.lerpVectors(foot, hub, i / 7).addScaledVector(out, 0.18)
        const angle = i * 2.53 - d * 0.15
        b.copy(a)
          .addScaledVector(across, 0.46 * cos(angle))
          .addScaledVector(up, 0.74)
        b.addScaledVector(out, 0.46 * sin(angle))
        plume(a, b, across, 0.66 * lash, 0.39 * sin(angle), 0.21, lash, 0.6 * i)
        if (i % 2 === 0) star(a, 0.79 * lash, 1.87, lash, angle)
      }
    }
    // The canopy sheds curved blades of water at different speeds.
    const open = envelope(d, 1, 8, 16, 31)
    if (open) {
      for (let i = 0; i < 5; i++) {
        const t = s(1 + i, 22 + i, d)
        const angle = (TAU * i) / 5 + 1.67 * t
        const h = 2.01 + 1.31 * rise + 0.33 * seed[281 + i] + 0.83 * cool
        const span = (1.14 + 2.85 * rise) * power
        for (let j = 0; j <= broad.n; j++) {
          const u = j / broad.n
          const r = span * (0.09 + 0.93 * u + 0.21 * t)
          const phi = angle + (u - 0.5) * 1.39
          local(broad.points[j], r * cos(phi), h + 0.27 * sin(phi * 3.6) + u * 0.28, r * sin(phi) * 0.83)
          broad.width[j] = 0.37 * open * sin(u * PI) * (0.19 + seed[285 + i])
        }
        broad.finish(1, i % 3 ? 0.09 : 0.93, open, 0.36 * i, up, 0.5, 1.38)
        star(broad.points[Math.floor(broad.n * 0.71)], 0.63 * open, 0.38, open)
      }
    }
  }

  return function score(action, f, release, field) {
    if (f < 77) return
    if (f < 132) {
      sweep(f, false)
      sweep(f, true)
    }
    if (f >= 112 && f < 183) volley(f, action, field)
    if (f >= 165) pin(f, action.parried)
    if (f >= 222 && f < 269) {
      const d = release - 229
      const scale = action.parried ? 1.19 : 1
      glass.fracture(d, scale)
      breach(d, scale)
      imprint(target, d / 39, 5.63, 0.51)
    }
  }
}
