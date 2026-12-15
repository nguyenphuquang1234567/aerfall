import { smooth } from '../src/combat.js'

// The T3 source has a shared toe seam and weights leaking between the two
// boots, including their ribbons. Use a continuous blend at each hinge.
export function fitLegs(prim, skin) {
  const pos = prim.getAttribute('POSITION')
  const ids = prim.getAttribute('JOINTS_0'),
    weights = prim.getAttribute('WEIGHTS_0')
  const names = skin.listJoints().map((b) => b.getName())
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y, z] = pos.getElement(i, [])
    if (y >= 1.053 || (y > 0.85 && (Math.abs(x) > 0.195 || Math.abs(z) > 0.185))) continue
    const side = x > 0 ? 'Left' : 'Right'
    const ankle = smooth(0.12, 0.23, y),
      knee = smooth(0.601, 0.736, y)
    const toe = (1 - smooth(0.085, 0.128, y)) * smooth(0.039, 0.101, z)
    const blend = smooth(0.977, 1.053, y)
    const map = new Map()
    const add = (j, w) => {
      if (w > 0) map.set(j, (map.get(j) || 0) + w)
    }
    const old = ids.getElement(i, [])
    weights.getElement(i, []).forEach((w, j) => add(old[j], w * blend))
    for (const [part, w] of [
      ['ToeBase', toe],
      ['Foot', (1 - ankle) * (1 - toe)],
      ['Leg', ankle - knee],
      ['UpLeg', knee],
    ]) {
      const id = names.indexOf(side + part)
      if (id < 0) throw new Error('Missing ' + side + part)
      add(id, w * (1 - blend))
    }
    const sorted = [...map].sort((a, b) => b[1] - a[1]).slice(0, 4)
    const sum = sorted.reduce((a, b) => a + b[1], 0)
    ids.setElement(
      i,
      [0, 1, 2, 3].map((k) => sorted[k]?.[0] ?? 0),
    )
    weights.setElement(
      i,
      [0, 1, 2, 3].map((k) => (sorted[k]?.[1] ?? 0) / sum),
    )
  }
}

// The shared points sit in a narrow strip where the toes touched
// in bind pose. Remove their incident triangles. Follow oriented boundary
// edges across UV seams to reconstruct a closed inner wall on each shoe.
export function separateBoots(prim) {
  const attrs = Object.fromEntries(prim.listSemantics().map((k) => [k, prim.getAttribute(k)]))
  const pos = attrs.POSITION,
    ix = prim.getIndices().getArray()
  const keys = [],
    cut = new Set()
  for (let i = 0; i < pos.getCount(); i++) {
    const p = pos.getElement(i, [])
    if (p[1] > 0.12) continue
    keys[i] = p.map((x) => Math.round(x * 1e6)).join(',')
    if (Math.abs(p[0]) < 0.003) cut.add(i)
  }
  const edges = new Map(),
    keep = []
  for (let j = 0; j < ix.length; j += 3) {
    const tri = [ix[j], ix[j + 1], ix[j + 2]]
    if (tri.some((i) => cut.has(i))) continue
    keep.push(...tri)
    for (let k = 0; k < 3; k++) {
      const a = tri[k],
        b = tri[(k + 1) % 3]
      if (!keys[a] || !keys[b]) continue
      const key = [keys[a], keys[b]].sort().join('|')
      if (!edges.delete(key)) edges.set(key, [a, b])
    }
  }
  const rim = [...edges.values()]
  const result = Object.fromEntries(Object.keys(attrs).map((k) => [k, []]))
  function copy(i, p, side) {
    const id = result.POSITION.length / 3
    for (const [k, attr] of Object.entries(attrs)) {
      let value = attr.getElement(i, [])
      if (p) {
        if (k === 'POSITION') value = p
        // Project the facing leather onto an ivory-to-tan strip from the
        // inside of the same pair. Do not stretch UVs across separate charts.
        if (k === 'TEXCOORD_0') value = [(1829 - 535 * p[1]) / 4096, (1230 + 230 * p[2]) / 4096]
        if (k === 'NORMAL') value = [-side, 0, 0]
      }
      result[k].push(...value)
    }
    return id
  }
  const remap = new Map()
  const indices = keep.map((i) => {
    if (!remap.has(i)) remap.set(i, copy(i))
    return remap.get(i)
  })
  for (const side of [-1, 1]) {
    const boundary = rim.filter(([a]) => pos.getElement(a, [])[0] * side > 0)
    const next = new Map(boundary.map(([a, b]) => [keys[a], b]))
    if (next.size !== boundary.length || next.size < 8) throw new Error('Unexpected Mirelle toe boundary')
    const first = boundary[0][0]
    const center = copy(first, [side * 0.0035, 0.036, 0.078], side)
    const start = copy(first, pos.getElement(first, []), side)
    let prev = start,
      current = first
    while (next.has(keys[current])) {
      const b = next.get(keys[current])
      next.delete(keys[current])
      const p = pos.getElement(b, [])
      if (p[0] * side <= 0) throw new Error('Crossed boot boundary')
      const id = keys[b] === keys[first] ? start : copy(b, p, side)
      indices.push(id, prev, center)
      prev = id
      current = b
    }
    if (next.size || prev !== start) throw new Error('Open Mirelle boot')
  }
  for (const [k, attr] of Object.entries(attrs))
    attr.setArray(new (attr.getArray().constructor)(result[k]))
  prim.getIndices().setArray(new Uint32Array(indices))
}
