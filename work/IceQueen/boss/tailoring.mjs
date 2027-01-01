// Fit the game skin in bind space, before knee correctives and sleeve baking.
// All dimensions in this pattern are millimetres. The Gentle source uses
// separate UV islands even across shared edges, so weld only for topology.
import assert from 'node:assert/strict'
import { Vector3, MathUtils } from 'three'

const { sin, cos, PI, abs, max, min, round } = Math
const full = 2 * PI
const steps = 32
const smooth = MathUtils.smoothstep
const xyz = (a) => new Vector3().fromArray(a)
const lerp = (a, b, t) => a + (b - a) * t
// Modulate a neutral highlight of the existing 4K atlas with linear vertex
// colour. Keep one unlit draw for the coat, trim, legs and the inner lining.
const swatch = (u, v) => [(1062 + u * 1.5) / 4096, (3693 + v * 1.5) / 4096]
function tint(rgb, gain) {
  return rgb.map((n) => {
    const s = MathUtils.clamp((gain * n) / 255, 0, 1)
    return round(255 * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
  })
}

function islands(pos, triangles) {
  const parents = pos.map((_, i) => i)
  function get(i) {
    while (i !== parents[i]) i = parents[i] = parents[parents[i]]
    return i
  }
  const table = new Map()
  const weld = pos.map((p, i) => {
    const key = p.join(',')
    if (!table.has(key)) table.set(key, i)
    return table.get(key)
  })
  const edges = new Map()
  for (const face of triangles)
    for (let k = 0; k < 3; k++) {
      const a = weld[face[k]],
        b = weld[face[(k + 1) % 3]]
      parents[get(b)] = get(a)
      edges.set(a * pos.length + b, true)
    }
  const parts = new Map()
  const ids = weld.map((p, i) => {
    const id = get(p)
    if (!parts.has(id)) parts.set(id, [])
    parts.get(id).push(i)
    return id
  })
  const count = (n) => {
    const found = [...parts.keys()].filter((key) => parts.get(key).length === n)
    assert.equal(found.length, 1, 'Changed Gentle mesh, check pattern piece ' + n)
    return found[0]
  }
  return { weld, ids, count, hasEdge: (a, b) => edges.has(a * pos.length + b) }
}

// Walk the actual border. The two 17-sided stocking rims are not planar
// and the right and left UV cuts do not run down the same meridian.
function loop(edges) {
  const next = new Map(edges)
  const ring = [edges[0][0]]
  while (ring.length < edges.length) ring.push(next.get(ring.at(-1)))
  assert.equal(next.get(ring.at(-1)), ring[0])
  return ring
}
function rotateTo(ring, angle) {
  const i = ring.reduce((best, k, j) => (abs(angle(k)) < abs(angle(ring[best])) ? j : best), 0)
  return ring.slice(i).concat(ring.slice(0, i))
}

export function tailoring(doc) {
  const root = doc.getRoot()
  const mesh = root.listMeshes().find((m) => m.getName() === 'Body')
  const [p] = mesh.listPrimitives()
  assert.equal(p.listTargets().length, 0)
  const skin = root.listSkins()[0]
  const names = skin.listJoints().map((n) => n.getName().replace('mixamorig:', ''))
  const hips = names.indexOf('Hips'),
    left = names.indexOf('LeftUpLeg'),
    right = names.indexOf('RightUpLeg')
  assert.ok(min(hips, left, right) >= 0)
  const attributes = p.listSemantics().map((k) => p.getAttribute(k))
  const [pos, normal, uv, joint, weight, color] = [
    'POSITION',
    'NORMAL',
    'TEXCOORD_0',
    'JOINTS_0',
    'WEIGHTS_0',
    'COLOR_0',
  ].map((k) => p.getAttribute(k))
  const source = Array.from({ length: pos.getCount() }, (_, i) =>
    pos.getElement(i, []).map((x) => x * 1000),
  )
  const idx = p.getIndices().getArray()
  const triangles = Array.from({ length: idx.length / 3 }, (_, i) =>
    Array.from(idx.subarray(3 * i, 3 * i + 3)),
  )
  const { weld, ids, count, hasEdge } = islands(source, triangles)
  const legs = count(1089),
    gown = count(14515)
  // Retire the disconnected, tapered bands and the old flat waist insert.
  // Keep the separate sculpted settings of the sapphire and left buckle.
  const retired = new Set([count(151), count(138), count(26)])
  const preserved = [],
    belt = [],
    stockings = [[], []]
  for (const face of triangles) {
    const id = ids[face[0]]
    if (retired.has(id)) continue
    const rim = face.map((k) => weld[k])
    if (id === legs && rim.some((k) => source[k][1] > 740)) {
      for (let j = 0; j < 3; j++) {
        const a = rim[j],
          b = rim[(j + 1) % 3]
        if (max(source[a][1], source[b][1]) < 740) stockings[+(source[a][0] < 0)].push([a, b])
      }
      continue
    }
    if (
      id === gown &&
      rim.every((k) => abs(source[k][0]) < 115) &&
      rim.some((k) => source[k][1] >= 1180)
    ) {
      for (let j = 0; j < 3; j++) {
        const a = rim[j],
          b = rim[(j + 1) % 3]
        if (max(source[a][1], source[b][1]) < 1180) belt.push([a, b])
      }
    }
    preserved.push(face)
  }
  const waist = loop(belt.filter(([a, b]) => !belt.some(([i, j]) => i === b && j === a)))
  assert.equal(waist.length, 29)
  const seams = new Set()
  waist.forEach((a, i) => {
    const b = waist[(i + 1) % waist.length]
    if (!hasEdge(b, a)) {
      seams.add(a)
      seams.add(b)
    }
  })
  const vertices = [],
    points = [],
    pattern = []
  function add(point, paint, u, v, weights, copy) {
    const values = new Map()
    values.set(
      pos,
      point.map((x) => x / 1000),
    )
    values.set(normal, [0, 0, 0])
    values.set(uv, swatch(u, v))
    values.set(color, paint)

    const pairs = weights.filter(([_, w]) => w > 0).sort((a, b) => b[1] - a[1])
    while (pairs.length < 4) pairs.push([0, 0])
    values.set(joint, copy === undefined ? pairs.map((p) => p[0]) : joint.getElement(copy, []))
    values.set(weight, copy === undefined ? pairs.map((p) => p[1]) : weight.getElement(copy, []))
    if (copy !== undefined) values.set(pos, pos.getElement(copy, []))
    points.push(xyz(point))
    return vertices.push(values) - 1
  }
  function tri(a, b, c, reverse = false) {
    pattern.push(reverse ? [a, c, b] : [a, b, c])
  }
  // Stitch two cyclic rows, advancing by the shorter diagonal at poles.
  function connect(bottom, top, reverse = false) {
    const m = bottom.length,
      n = top.length
    let i = 0,
      j = 0
    while (i < m || j < n) {
      const a = bottom[i % m],
        b = bottom[(i + 1) % m],
        c = top[j % n],
        d = top[(j + 1) % n]
      if (
        i < m &&
        (j === n ||
          (m === n
            ? i === j
            : points[b].distanceToSquared(points[c]) < points[a].distanceToSquared(points[d])))
      ) {
        tri(a, b, c, reverse)
        i++
      } else {
        tri(a, d, c, reverse)
        j++
      }
    }
  }

  // Keep the asymmetric sock heights. Match the lower leg paint across
  // the two 17-to-32 transitions, including every copy on a UV seam.
  const porcelain = [255, 237, 229],
    pearl = [243, 241, 248]
  function legTint(side, angle, y) {
    const edge = sin(angle) ** 2
    const knee = Math.exp(-(((y - 591) / 34) ** 2))
    const shade = (1 - cos(angle)) * 0.5
    if (side || y < 468) {
      const shadow = 13 * edge + 5 * shade + 3 * knee
      return [pearl[0] - shadow, pearl[1] - shadow, pearl[2] - 0.3 * shadow]
    }
    const shadow = 9 * edge + 3 * shade + 9 * knee
    return [255 - shadow * 0.35, 237 - shadow, 229 - shadow * 0.83]
  }
  const buckle = count(206)
  source.forEach(([x, y, z], i) => {
    if (ids[i] === buckle) pos.setElement(i, [x / 1000, y / 1000, (z + 1.5) / 1000])
    if (ids[i] !== legs || y > 740) return
    const a = Math.atan2(abs(x) - lerp(69, 74, smooth(y, 620, 718)), z - lerp(0, 28, smooth(y, 420, 640)))
    uv.setElement(i, swatch(0.5 + a / full, (y - 230) / 500))
    const painted = tint(legTint(x < 0, a, y), y < 345 ? 0.91 : 1)
    color.getArray().set(painted, 3 * i)
  })
  const joined = []
  const midline = []
  const braid = [202, 196, 196],
    ink = [26, 30, 58],
    blue = [52, 60, 101]
  for (const sign of [1, -1]) {
    const side = sign === 1 ? 0 : 1
    const thigh = side ? right : left
    const base = rotateTo(loop(stockings[side]), (k) =>
      Math.atan2(sign * source[k][0] - 74, source[k][2] - 28),
    )
    if (side) base.splice(1, base.length - 1, ...base.slice(1).reverse())
    assert.equal(base.length, 17)
    const bare = side ? pearl : porcelain
    let row = base.map((k, i) =>
      add(source[k], color.getArray().slice(3 * k, 3 * k + 3), i / 17, 0, [], k),
    )
    // A raised welt is part of the same surface as the thigh. In particular
    // there are no hidden leg triangles directly under the ribbon.
    const centre = side ? 797 : 827
    const rows = [
      [739, 0, bare],
      [757, 0, bare],
      [776, 0, bare],
      ...(!side
        ? [
            [791, 0, bare],
            [803, 0, bare],
          ]
        : []),
      [centre - 13, -0.2, bare, 0.93],
      [centre - 10, -0.35, bare, 0.79],
      [centre - 9, 1.5, ink],
      [centre - 8, 1.9, braid],
      [centre - 7, 2, blue],
      [centre, 2.1, blue, 1.1],
      [centre + 7, 2, blue],
      [centre + 8, 1.9, braid],
      [centre + 9, 1.5, ink],
      [centre + 10, -0.35, [236, 199, 195], 0.83],
      [centre + 14, 0, [245, 215, 208]],
      ...(side
        ? [
            [826, 0, [247, 218, 209]],
            [843, 0, [247, 216, 207]],
          ]
        : []),
      [854, 0, [244, 210, 205]],
      [863, 0, [226, 184, 181], 0.95],
      [866, 1.7, ink],
      [868, 2.4, [99, 116, 163]],
      [870, 2.2, blue],
      [875, 1.3, ink],
      [889, 1.1, blue],
      [904, 1, blue],
    ]
    function section(i, Y, raise) {
      const a = (full * i) / steps
      const taper = smooth(Y, 696, 858)
      const c = 75 + 5 * smooth(Y, 727, 808) - 3 * smooth(Y, 823, 933)
      // Let the leg fill out above the trim, up to the pelvic crease.
      const fullness = smooth(Y, 870, 915)
      const rx = 44 + 22 * taper + raise + 2 * fullness
      const rz = rx + 1.7 + 2.5 * fullness
      const z = 28 - 5 * smooth(Y, 742, 916)
      const edge = smooth(Y, 850, 865) * (1 - smooth(Y, 875, 904))
      return [
        sign * (c + rx * sin(a) + 5 * smooth(Y, 813, 904) * max(0, -sin(a)) ** 2),
        Y + edge * (4 * sin(a) - 2 * cos(a)),
        z + rz * cos(a),
      ]
    }
    for (const [y, raise, shade, gain = 1] of rows) {
      const next = Array.from({ length: steps }, (_, i) => {
        const a = (full * i) / steps
        const point = section(i, y, raise)
        const shadow = 0.97 + 0.035 * cos(a) + 0.022 * sin(a)
        const level = shade === bare ? 1 : shadow
        return add(
          point,
          tint(shade === bare ? legTint(side, a, y) : shade, gain * level),
          i / steps,
          (y - 720) / 450,
          [[thigh, 1]],
        )
      })
      connect(row, next, !!side)
      row = next
    }
    // Cut the two tubes into a continuous saddle. Eight shared edges form
    // the gusset and the other 24 on each side flow up to the corset.
    for (const u of [0.25, 0.5, 0.75, 1]) {
      const next = Array.from({ length: steps }, (_, i) => {
        const inside = i >= 20 && i <= 28
        if (side && inside && u === 1) return midline[i]
        const a = (PI * ((i + 4) % steps)) / 24
        const h = (PI * (i - 20)) / 8
        const A = section(i, 904, 1)
        const B = inside
          ? [0, 970 - 21 * sin(h), 21 - 63 * cos(h)]
          : [sign * 134 * sin(a), 970 + 7 * sin(a), 21 + cos(a) * (63 + 26 * sin(a))]
        const point = A.map((x, k) => lerp(x, B[k], k === 1 || inside ? u : smooth(u, 0, 1)))
        point[2] += 2.5 * sin(PI * u) * cos((full * i) / steps)
        const f = (point[1] - 904) / 150
        const w = smooth(abs(point[0]), 0, 63)
        // Introduce the opposite leg only as the two insets meet. A
        // distance-to-centre mask alone pulls the inner thigh sideways.
        const middle = (1 - w) * smooth(u, 0, 1)
        const drive = (1 - smooth(f, 0.1, 0.98)) * (1 - 0.74 * middle)
        const paint = tint(blue, (1 - 0.2 * middle) * (0.95 + 0.05 * cos((full * i) / steps)))
        const key = add(point, paint, i / steps, (184 + u * 62) / 450, [
          [thigh, drive * (1 - 0.5 * middle)],
          [sign === 1 ? right : left, drive * 0.5 * middle],
          [hips, 1 - drive],
        ])
        if (inside && u === 1) midline[i] = key
        return key
      })
      connect(row, next, !!side)
      row = next
    }
    const arc = row.slice(28).concat(row.slice(0, 21))
    if (side) joined.push(...arc.slice(1, -1).reverse())
    else joined.push(...arc)
  }
  let lower = joined
  for (const [y, rx, rz, z] of [
    [996, 130, 77, 21],
    [1016, 122, 76, 22],
    [1035, 114, 73, 24],
    [1058, 105, 66, 27],
    [1080, 96, 60, 31],
    [1100, 85, 54, 35],
    [1121, 78, 50, 39],
    [1137, 73, 47, 42],
  ]) {
    const upper = lower.map((_, i) => {
      const a = (full * i) / lower.length
      const x = rx * sin(a)
      const w = (1 - smooth(y, 920, 1050)) * smooth(abs(x), 0, 63)
      return add(
        [x, y, z + rz * cos(a)],
        tint(blue, 0.77 + 0.11 * cos(a)),
        i / lower.length,
        (y - 720) / 450,
        [
          [hips, 1 - w],
          [x > 0 ? left : right, w],
        ],
      )
    })
    connect(lower, upper)
    lower = upper
  }

  // Bind directly to the open edges under the bodice. Where a train
  // already shares the edge the facing turns inside the belt instead.
  const lip = rotateTo(waist, (k) => Math.atan2(source[k][0], source[k][2] - 43))
  for (let i = 0; i < lip.length; i++) {
    const a = lip[i],
      b = lip[(i + 1) % lip.length]
    if (seams.has(a) && seams.has(b) && hasEdge(b, a)) seams.delete(b)
  }
  const upper = lip.map((k, i) => {
    const [x, y, z] = source[k]
    const pin = seams.has(k)
    const point = pin ? source[k] : [x * 0.9, 1169, 43 + 0.9 * (z - 43)]
    return add(point, tint(ink, 1), i / lip.length, 1, [[hips, 1]], pin ? k : undefined)
  })
  connect(lower, upper)

  // Remove obsolete faces and orphaned vertices before adding shape keys.
  const kept = [...new Set(preserved.flat())].sort((a, b) => a - b)
  const remap = new Map(kept.map((k, i) => [k, i]))
  const sums = points.map(() => new Vector3())
  for (const face of pattern) {
    const [a, b, c] = face.map((k) => points[k])
    const n = b.clone().sub(a).cross(c.clone().sub(a))
    assert.ok(n.length() > 0.0001)
    for (const k of face) sums[k].add(n)
  }
  vertices.forEach((v, i) => v.set(normal, sums[i].normalize().toArray()))
  for (const attr of attributes) {
    const raw = attr.getArray(),
      size = attr.getElementSize()
    const out = new raw.constructor((kept.length + vertices.length) * size)
    kept.forEach((k, i) => out.set(raw.subarray(k * size, k * size + size), i * size))
    vertices.forEach((part, i) => out.set(part.get(attr), (i + kept.length) * size))
    attr.setArray(out)
  }
  p.getIndices().setArray(
    new idx.constructor([
      ...preserved.flat().map((k) => remap.get(k)),
      ...pattern.flat().map((k) => kept.length + k),
    ]),
  )
  assert.equal(seams.size, 16)
  mesh.setExtras({ ...mesh.getExtras(), fittedWaist: { start: kept.length, count: points.length } })
  return { start: kept.length, points, pattern, vertices, joint, weight }
}
