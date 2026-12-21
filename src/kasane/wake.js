import { V } from '../mesh'
import { smooth, clamp } from '../combat'
import { activeFold } from './moves.js'
import { stroke, solid, surface } from './paint.js'
const { sin, cos, PI, abs, max, min } = Math
const index = [0, 1, 2, 2, 1, 3]
const N = 24

// Keep the samples in world coordinates. A target change in Expeditions
// rebases the arena under the player but does not stretch a sword stroke.
export function ribbons(root, pipe, pair) {
  const brush = surface(root, pipe, pair.dawn, 'lacquer and ivory', N * 12, stroke, 8)
  const tracks = [pair.right, pair.left].map((blade, i) => ({
    blade,
    sign: i ? -1 : 1,
    head: 0,
    length: 0,
    ring: Array.from({ length: N }, () => ({ tip: new V(), heel: new V(), at: 0, strength: 0 })),
  }))
  const scratch = new V(),
    origin = new V()
  function reset() {
    for (const b of tracks) b.length = 0
  }
  function update(g, dt) {
    const a = g.action
    brush.begin()
    origin.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
    for (const track of tracks) {
      const { blade, ring, sign } = track
      let weight = 0
      if (a) {
        const m = g.moves[a.id]
        for (let k = 0; k < m.hit.length; k++) {
          const age = a.t - m.hit[k],
            hand = m.hands[k]
          const amp = hand === 0 || hand === sign ? 1 : 0.23
          weight = max(weight, amp * smooth(-0.129, -0.052, age) * (1 - smooth(0.046, 0.135, age)))
        }
        if (a.id === 'dash') weight = 0.32 * smooth(0, 0.096, a.t) * (1 - smooth(0.23, 0.34, a.t))
        if (a.id === 'r')
          weight = max(weight, 0.57 * smooth(2.39, 2.59, a.t) * (1 - smooth(2.77, 2.96, a.t)))
      }
      if (dt || !track.length) {
        track.head = (track.head + 1) % N
        track.length = min(track.length + 1, N)
        const s = ring[track.head]
        s.tip.copy(blade.tip).add(origin)
        s.heel.lerpVectors(blade.heel, blade.tip, 0.21).add(origin)
        s.at = g.time
        s.strength = weight
      }
      const lifetime = a?.id === 'r' ? 0.213 : 0.142
      for (let i = 0; i < track.length - 1; i++) {
        const l = ring[(track.head - i + N) % N],
          r = ring[(track.head - i - 1 + N) % N]
        if (g.time - l.at > lifetime) break
        if ((l.strength < 0.01 && r.strength < 0.01) || l.tip.distanceToSquared(r.tip) > 10) continue
        for (const j of index) {
          const s = j < 2 ? l : r,
            u = clamp((g.time - s.at) / lifetime),
            v = j % 2
          scratch.lerpVectors(s.heel, s.tip, v ? 1.04 : 0.84 * u * u).sub(origin)
          brush.vertex(scratch, u, v, s.strength, sign > 0 ? 1 : 0, 0)
        }
      }
    }
    brush.end()
  }
  return { brush, update, reset }
}

// Thin folded foil lozenges, with independent light on both facets.
export function foil(root, pipe, pair) {
  const foil = surface(root, pipe, pair.dawn, 'gold leaf', 6 * 146, solid, 9)
  const p = new V(),
    eye = new V(),
    normal = new V(),
    cross = new V(),
    dir = new V()
  const facets = [0, 1, 2, 0, 2, 3]
  function chip(x, y, z, dx, dy, dz, width, r, g, b) {
    p.set(x, y, z)
    dir.set(dx, dy, dz)
    cross.crossVectors(dir, normal.subVectors(eye, p)).normalize().multiplyScalar(width)
    for (let j = 0; j < 6; j++) {
      const v = facets[j],
        u = v === 0 ? -1 : v === 2 ? 1 : 0,
        w = v === 1 ? 1 : v === 3 ? -1 : 0
      const c = j < 3 ? 1 : 0.59
      foil.at(
        x + dx * u + cross.x * w,
        y + dy * u + cross.y * w,
        z + dz * u + cross.z * w,
        0,
        0,
        r * c,
        g * c,
        b * c,
      )
    }
  }
  function update(g) {
    foil.begin()
    eye.setFromMatrixPosition(pipe.staffAxes)
    const a = g.action,
      mark = activeFold(g),
      floor = g.field?.elevation || 0
    if (mark) {
      const ang = mark.angle,
        x = sin(ang),
        z = cos(ang),
        k = smooth(0, 0.25, mark.until - g.time)
      const r = g.field?.target?.boss ? 2.43 : 1.5
      for (let j = -1; j <= 1; j++) {
        const y = 0.11 + floor + 0.034 * sin(g.time * 7)
        chip(
          x * r + z * j * 0.184,
          y,
          z * r - x * j * 0.184,
          z * j * 0.155,
          j ? 0.083 : 0.171,
          -x * j * 0.155,
          (j ? 0.04 : 0.062) * k,
          mark.open ? 3 : 0.94,
          mark.open ? 1.59 : 0.073,
          mark.open ? 0.32 : 0.03,
        )
      }
    }
    if (!a) {
      foil.end()
      return
    }
    const t = a.t,
      m = g.moves[a.id],
      ult = a.id === 'r'
    let weight = 0
    for (let k = 0; k < m.hit.length; k++) {
      const age = t - m.hit[k],
        last = k === m.hit.length - 1,
        big = last && (ult || a.id === 'f' || a.closed === k)
      weight = max(weight, smooth(-0.18, -0.054, age) * (1 - smooth(0.001, 0.098, age)))
      if (age < 0 || !(a.confirmed & (1 << k)) || age > (big ? 0.75 : 0.246)) continue
      const u = age / (big ? 0.75 : 0.246),
        count = big ? 42 : 8
      const x = -sin(a.dir) * 0.34,
        z = -cos(a.dir) * 0.34
      for (let j = 0; j < count; j++) {
        const angle = 2.4 * j + k,
          tilt = sin(j * 15.7 + 2.7 * k) * 0.98
        const spread = (1 - (1 - u) ** 3) * (big ? 2.44 : 0.76) * (0.75 + 0.38 * sin(j * 4.52 + 0.79))
        const dx = sin(angle),
          dz = cos(angle),
          s = (1 - u) ** 2 * (big ? 0.46 : 0.19)
        const y = 0.98 + tilt * spread + (big ? 2.6 * u - 4.22 * u * u : 0)
        if (y < 0.05) continue
        chip(
          x + dx * spread,
          y,
          z + dz * spread,
          dx * s,
          tilt * s,
          dz * s,
          (big ? 0.068 : 0.025) * (1 - u) * (0.67 + 0.32 * cos(j + 14 * u)),
          3.8,
          1.83 + 0.9 * cos(j),
          0.47,
        )
      }
      if (age < 0.135 && (!ult || big)) pipe.focusImpact(x, 1, z, age, big ? 0.84 : 0.18, false)
    }
    if (ult)
      weight = max(
        weight,
        smooth(0, 0.34, t) * (1 - smooth(0.55, 0.72, t)),
        smooth(2.48, 2.95, t) * (1 - smooth(3.06, 3.14, t)),
      )
    if (weight > 0.02) {
      for (let i = 0; i < 2; i++) {
        const blade = i ? pair.left : pair.right
        p.lerpVectors(blade.heel, blade.tip, weight * 0.86)
        const x = p.x,
          y = p.y,
          z = p.z,
          size = weight * (ult ? 0.24 : 0.115)
        chip(x, y, z, 0, size, 0, 0.019, 4, 2.4, 0.93)
        chip(x, y, z, size * cos(g.yaw), 0, -size * sin(g.yaw), 0.012, 4, 2, 0.6)
      }
    }
    foil.end()
  }
  return { foil, update }
}
