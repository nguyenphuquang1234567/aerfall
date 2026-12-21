import { V, rng } from '../mesh.js'
import { smooth } from '../combat.js'

const { sin, cos, hypot, min, max, PI, exp } = Math

// Partition the floor once. Neighbours share the same break line, so
// the first hairline of light and the opening plates never slide apart.
function cells(touch) {
  const random = rng(34236)
  const sites = [[0, 0]]
  const rings = touch ? [6, 10, 15, 19, 23] : [7, 13, 19, 27, 34, 43]
  for (let ring = 0; ring < rings.length; ring++) {
    const n = rings[ring]
    for (let j = 0; j < n; j++) {
      const r = (ring + 0.36 + 1.21 * random()) * (touch ? 1.57 : 1.26)
      const a = (2 * PI * (j + random() * 0.88)) / n + ring * 1.37
      sites.push([r * sin(a), r * cos(a)])
    }
  }
  const plates = []
  for (let i = 0; i < sites.length - rings.at(-1); i++) {
    const [x, z] = sites[i]
    const d = hypot(x, z)
    let poly = [
      [-4, -4],
      [4, -4],
      [4, 4],
      [-4, 4],
    ]
    for (let j = 0; j < sites.length; j++) {
      if (i === j) continue
      const dx = sites[j][0] - x,
        dz = sites[j][1] - z,
        limit = (dx * dx + dz * dz) * 0.5
      if (limit > 15) continue
      const next = []
      let prev = poly.at(-1)
      let l = prev[0] * dx + prev[1] * dz - limit
      for (const p of poly) {
        const h = p[0] * dx + p[1] * dz - limit
        if (l < 0 !== h < 0) {
          const u = l / (l - h)
          next.push([prev[0] + (p[0] - prev[0]) * u, prev[1] + (p[1] - prev[1]) * u])
        }
        if (h <= 0) next.push(p)
        prev = p
        l = h
      }
      poly = next
    }
    const ux = x / max(0.001, d),
      uz = z / max(0.001, d)
    let hinge = 0
    for (const p of poly) hinge = max(hinge, p[0] * ux + p[1] * uz)
    const gap = 1 - smooth(3.32, 6.58, d)
    const delay = d * 0.018 + random() * 0.024
    const strength = (0.11 + 1.06 * random()) * gap * smooth(0.48, 2.63, d)
    plates.push({ x, z, d, ux, uz, hinge, poly, delay, strength, grain: random(), gap })
  }
  return plates
}

export function fault(surface, touch) {
  const plates = cells(touch)
  const top = new V(),
    a = new V(),
    b = new V(),
    lowA = new V(),
    lowB = new V()
  const original = new V()
  const centre = [0, 0, 0],
    edge = [0, 0, 1],
    side = [0, 0, -1],
    base = [0, 0, -2]
  let c, s
  function place(out, x, y, z) {
    return out.set(c * x + s * z, y, c * z - s * x)
  }
  return function split(g, t, angle, power) {
    s = sin(angle)
    c = cos(angle)
    const hx = c * g.x - s * g.z,
      hz = s * g.x + c * g.z
    const cooling = 1 - smooth(0.84, 1.36, t)
    if (t < -0.36 || !cooling) return
    for (let i = 0; i < plates.length; i++) {
      const f = plates[i]
      const age = t - f.delay
      const prime =
        smooth(-0.23, -0.016, t) *
        (1 - smooth(0.014, 0.099, t)) *
        smooth(0.41, 0.77, f.grain) *
        (1 - smooth(1.5, 5.2, f.d))
      const heat = prime * 0.74 + smooth(-0.055, 0.012, age) * exp(-max(0, age) * 2.1)
      const weight = max(0.72 * prime, smooth(-0.018, 0.015, age)) * cooling * f.gap
      if (weight < 0.006) continue
      const safe = smooth(0.44, 1.57, hypot(hx - f.x, hz - f.z))
      const up = smooth(0, 0.092, age) * (1 - smooth(0.108, 0.46 + 0.2 * f.grain, age))
      const fall = smooth(0.112, 0.49, age) * (1 - smooth(0.6, 1.17, age))
      const tilt = power * safe * f.strength * (0.74 * up + 0.063 * fall)
      const inward = sin(tilt),
        shorten = 1 - cos(tilt)
      const width = 1 - 0.085 * up - 0.024 * fall
      const y = 0.024 + f.hinge * inward + 0.026 * fall
      const x = f.x + f.ux * f.hinge * shorten,
        z = f.z + f.uz * f.hinge * shorten
      for (let k = 0; k < 4; k++) {
        const tone = k === 0 ? centre : k === 1 ? edge : k === 2 ? side : base
        tone[0] = heat
        tone[1] = f.grain
      }
      place(top, x, y, z)
      place(original, f.x, 0, f.z)
      const n = f.poly.length
      for (let j = 0; j <= n; j++) {
        const v = f.poly[j % n]
        const along = v[0] * f.ux + v[1] * f.uz
        const dx = v[0] - along * shorten * f.ux,
          dz = v[1] - along * shorten * f.uz
        place(b, x + dx * width, y - inward * along * width, z + dz * width)
        place(lowB, f.x + v[0], 0.01, f.z + v[1])
        if (j) {
          surface.vertex(top, centre, weight, original.x, original.z)
          surface.vertex(a, edge, weight, lowA.x, lowA.z)
          surface.vertex(b, edge, weight, lowB.x, lowB.z)
          if (tilt > 0.013) {
            surface.quad(a, lowA, b, lowB, side, base, weight, weight, 0, 0, 1, 1)
          }
        }
        a.copy(b)
        lowA.copy(lowB)
      }
    }
  }
}
