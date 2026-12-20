// Y is up. A building is a stack of rings with four independently supported floor bays.
// All dimensions here are shared by art, collisions, and the restoration spell.
import { Vector3 as V } from 'three'
import { rng } from '../mesh.js'
export const H = 3.6,
  W = 3.6,
  edge = 56
export function layout(seed = 5231) {
  const random = rng(seed),
    pieces = [],
    buildings = [],
    traffic = [],
    locals = []
  function place(kind, x, y, z, w, h, d, yaw = 0, variant = 0, hardness = 1, density = 145) {
    const p = {
      id: pieces.length,
      kind,
      home: new V(x, y, z),
      size: new V(w, h, d),
      yaw,
      variant,
      hardness,
      density,
    }
    pieces.push(p)
    return p
  }
  function palace(x, z, n, style, tower = false) {
    const b = { x, z, n, style, tower, rings: [], floors: [], parts: [], roof: [] }
    buildings.push(b)
    function part(p, level) {
      p.building = b
      p.level = level
      b.parts.push(p)
      return p
    }
    const r = 5.7
    for (let level = 0; level < n; level++) {
      const ring = [],
        floor = []
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2,
          c = Math.round(Math.cos(a)),
          s = Math.round(Math.sin(a))
        for (let k = -1; k <= 1; k++) {
          const kind = !level
            ? k === 0
              ? (style + j) % 2
                ? 'passage'
                : 'shop'
              : 'arcade'
            : (level + j + k + style) % 3 === 0
              ? 'balcony'
              : 'lancet'
          const p = place(
            kind,
            x + r * s + k * W * c,
            (level + 0.5) * H,
            z + r * c - k * W * s,
            W - 0.018,
            H - 0.03,
            0.59,
            a,
            style,
            level ? 1 : 1.25,
          )
          ring.push(part(p, level))
        }
        floor.push(
          part(
            place(
              'floor',
              x + 2.69 * (s + c),
              (level + 1) * H - 0.14,
              z + 2.69 * (c - s),
              5.36,
              0.26,
              5.36,
              a,
              style,
              1.18,
              180,
            ),
            level,
          ),
        )
      }
      b.rings.push(ring)
      b.floors.push(floor)
    }
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2
      b.roof.push(
        part(
          place(
            'mansard',
            x + 4.09 * Math.sin(a),
            n * H + 1.55,
            z + 4.09 * Math.cos(a),
            10.62,
            3.05,
            3.75,
            a,
            style,
            0.85,
            56,
          ),
          n,
        ),
      )
    }
    const top = tower ? 'belfry' : style === 2 || style === 0 ? 'dome' : style === 4 ? 'lantern' : 'crown'
    const h = tower ? 10 : top === 'lantern' ? 7.8 : top === 'dome' ? 6.2 : 3.4
    b.roof.push(part(place(top, x, n * H + h / 2, z, 4.3, h, 4.3, 0, style, 0.91, 38), n))
    if (tower) b.roof[4].relic = true
  }
  const plans = [
    [4, 3, 5, 3],
    [3, 5, 3, 4],
    [4, 3, 4, 3],
    [3, 4, 3, 5],
  ]
  for (let iz = 0; iz < 4; iz++)
    for (let ix = 0; ix < 4; ix++) {
      const x = ix * 24 - 36,
        z = iz * 24 - 36,
        style = (ix + 3 * iz + Math.floor(random() * 3)) % 5
      const tower = ix === iz || (ix === 3 && iz === 0)
      palace(x, z, plans[iz][ix], style, tower)
      // The open galleries sell silk, wine and gilded clocks.
      for (const sign of [-1, 1]) {
        place(
          'stall',
          x + sign * 3,
          1.26,
          z + sign * 2.7,
          2.76,
          2.52,
          1.65,
          style % 2 ? Math.PI / 2 : 0,
          style,
          0.42,
          42,
        )
        place('cask', x + sign * 3, 0.56, z - sign * 2.4, 0.8, 1.12, 0.8, 0, style, 0.44, 98).volatile =
          true
      }
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2,
          c = Math.cos(a),
          s = Math.sin(a)
        const prop = (kind, u, v, w, h, d, hardness, density, variant = style) =>
          place(kind, x + v * s + u * c, h / 2, z + v * c - u * s, w, h, d, a, variant, hardness, density)
        prop('lamp', 7.6, 7.6, 0.38, 3.96, 0.38, 0.48, 230)
        if ((ix + j + iz) % 3 !== 0) prop('tree', -4.65, 7.85, 1.05, 4.2, 1.05, 0.67, 60)
        else prop('stall', -3.6, 7.4, 2.76, 2.52, 1.65, 0.42, 42)
        if ((ix + j) % 2) prop('bench', 3.43, 7.72, 2.05, 1, 0.65, 0.48, 80)
        else {
          prop('cask', 2.84, 7.22, 0.8, 1.12, 0.8, 0.44, 98).volatile = true
          prop('crate', 4, 7.46, 1.15, 1.08, 1.06, 0.47, 74)
        }
        if (random() < 0.68)
          locals.push({
            x,
            z,
            u: j * 16 + random() * 14,
            style: Math.floor(random() * 4),
            dir: random() < 0.5 ? 1 : -1,
          })
      }
    }
  // Four blocks share the same visible lanes. Traffic follows nested square routes.
  for (const lane of [22.65, 25.35, 46.65, 49.35]) {
    const count = lane > 30 ? 5 : 4
    for (let i = 0; i < count; i++) {
      const car = place('car', 0, 0.86, 0, 1.83, 1.67, 3.77, 0, i % 4, 0.87, 113)
      car.route = {
        lane,
        t: ((i + 0.14 + random() * 0.29) * lane * 8) / count,
        dir: lane % 24 > 12 ? 1 : -1,
        speed: 5.3 + random() * 2,
      }
      traffic.push(car)
    }
  }
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    place('obelisk', Math.sin(a) * 3.15, 1.85, Math.cos(a) * 3.15, 0.84, 3.7, 0.84, a, 1, 0.84)
  }
  place('orrery', 0, 3.6, 0, 3.23, 7.18, 3.23, 0, 1, 1.12, 36)
  // Brass lanterns hung between the eaves on market streets.
  for (const [i, b] of buildings.entries()) {
    for (const [step, yaw] of [
      [1, 0],
      [4, Math.PI / 2],
    ]) {
      const other = buildings[i + step]
      if (!other || Math.abs(other.x - b.x) + Math.abs(other.z - b.z) > 24 || (step === 4 && i % 2 === 1))
        continue
      const p = place(
        'festoon',
        (b.x + other.x) / 2,
        6.12,
        (b.z + other.z) / 2,
        11.85,
        0.41,
        0.28,
        yaw,
        0,
        0.33,
        14,
      )
      p.anchors = step === 1 ? [b.rings[1][4], other.rings[1][10]] : [b.rings[1][1], other.rings[1][7]]
      for (const anchor of p.anchors) anchor.cable = p
    }
  }
  // Paving sits over the foundation. Stagger the joints at the crossroads.
  for (let i = -13; i <= 13; i++)
    for (let j = -13; j <= 13; j++) {
      if (i % 6 !== 0 && j % 6 !== 0) continue
      const x = i * 4,
        z = j * 4
      if (Math.abs(x) + Math.abs(z) < 7) continue
      for (const side of [-1, 1]) {
        const p = place(
          'paving',
          x + (i % 6 === 0 ? side : 0),
          0.055,
          z + (i % 6 === 0 ? 0 : side),
          1.97,
          0.11,
          3.97,
          i % 6 === 0 ? 0 : Math.PI / 2,
          0,
          1.45,
          490,
        )
        p.street = true
      }
    }
  return { pieces, buildings, traffic, locals }
}
// Bays can bridge a missing pier from either side. A joint cannot relay weight
// through a second unsupported joint or through a disconnected floor.
export function support(b, fail) {
  let below = null,
    deck = null
  for (let level = 0; level < b.n; level++) {
    const wall = b.rings[level],
      floor = b.floors[level]
    const direct = wall.map((p, i) => p.fixed && (!below || below[i].fixed))
    for (let i = 0; i < 12; i++) {
      const p = wall[i]
      if (!p.fixed || direct[i]) continue
      const l = direct[(i + 11) % 12],
        r = direct[(i + 1) % 12]
      const corner = Math.floor((i + 1.5) / 3) % 4
      if (!(l && r) && !((l || r) && deck[corner].fixed && p.hp > 0.55)) fail(p)
    }
    for (let i = 0; i < 4; i++) {
      const p = floor[i]
      if (!p.fixed) continue
      let count = 0
      for (let k = 1; k <= 4; k++) if (wall[(3 * i + k) % 12].fixed) count++
      if (count < 2) fail(p)
    }
    below = wall
    deck = floor
  }
  for (let j = 0; j < 4; j++) {
    const p = b.roof[j]
    if (p.fixed && !below.slice(j * 3, j * 3 + 3).some((q) => q.fixed)) fail(p)
  }
  if (b.roof[4].fixed && b.roof.slice(0, 4).filter((p) => p.fixed).length < 2) fail(b.roof[4])
}
export function square(t, r, pos) {
  const a = ((t % (8 * r)) + 8 * r) % (8 * r),
    i = Math.floor(a / (2 * r)),
    u = a - 2 * r * i - r
  pos.set([u, r, -u, -r][i], 0, [r, -u, -r, u][i])
  return ((i + 1) * Math.PI) / 2
}
