// Offline Loop subdivision confined to the face. UV seams share a geometric
// stencil, but retain their original chart coordinates and skin influences.
import { Vector3 } from 'three'
import { smooth } from '../src/combat.js'
const key = (i, j) => Math.min(i, j) * 1e6 + Math.max(i, j)
const vec = (p, i) => new Vector3().fromArray(p, 3 * i)

function adjacency(pos, index) {
  const weld = new Map(),
    nodes = [],
    ids = []
  for (let i = 0; i < pos.length / 3; i++) {
    const point = vec(pos, i),
      hash = point
        .toArray()
        .map((v) => Math.round(v * 1e5))
        .join(':')
    if (!weld.has(hash)) {
      weld.set(hash, nodes.length)
      nodes.push({ point, indices: [], adj: new Set(), normal: new Vector3(), weight: 0 })
    }
    ids.push(weld.get(hash))
    nodes[ids[i]].indices.push(i)
  }
  const edges = new Map()
  for (let i = 0; i < index.length; i += 3) {
    const a = ids[index[i]],
      b = ids[index[i + 1]],
      c = ids[index[i + 2]]
    if (a === b || b === c || c === a) continue
    const n = nodes[b].point.clone().sub(nodes[a].point).cross(nodes[c].point.clone().sub(nodes[a].point))
    for (const [v, w, u] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]) {
      nodes[v].normal.add(n)
      nodes[v].adj.add(w)
      nodes[w].adj.add(v)
      const k = key(v, w)
      if (!edges.has(k)) edges.set(k, { v, w, opposite: [] })
      edges.get(k).opposite.push(u)
    }
  }
  return { ids, nodes, edges }
}

function markFace(nodes, rose) {
  // A connected walk from the nose prevents smoothing the curls, accessories
  // and the front of the fringe, which overlap this box in projection.
  const near = rose ? 0.042 : 0.023
  const inside = ({ x, y, z }) => Math.abs(x) < 0.083 && y > 1.642 && y < 1.79 && z > near
  const tip = new Vector3(0, 1.71, rose ? 0.112 : 0.099)
  const seed = nodes.reduce((a, b) =>
    a.point.distanceToSquared(tip) < b.point.distanceToSquared(tip) ? a : b,
  )
  const group = new Set([seed])
  for (const v of group) {
    const { x, y, z } = v.point
    const jaw = smooth(near, near + 0.024, z) * (1 - smooth(0.069, 0.083, Math.abs(x)))
    const mask = jaw * (1 - smooth(1.757, 1.79, y)) * smooth(1.642, 1.651, y)
    v.weight = mask
    for (const id of v.adj) if (inside(nodes[id].point)) group.add(nodes[id])
  }
  if (group.size < 90) throw new Error('Check face landmarks ' + group.size)
  return group
}
function divide(attrs, index, pass, rose) {
  const pos = attrs.POSITION
  const { ids, nodes, edges } = adjacency(pos, index)
  const face = markFace(nodes, rose),
    skin = new Set(face)
  // Soften the large polygonal locks bordering the cheeks, without
  // moving the neck, bows, or either character's rig.
  if (pass === 0) {
    for (const node of nodes) {
      const { x, y, z } = node.point
      if (!face.has(node) && y > 1.64 && y < 1.86 && z > 0.005 && Math.abs(x) < 0.137) {
        node.weight =
          0.81 *
          smooth(1.64, 1.67, y) *
          (1 - smooth(1.82, 1.86, y)) *
          smooth(0.005, 0.041, z) *
          (1 - smooth(0.09, 0.137, Math.abs(x)))
        if (node.weight > 0.05) face.add(node)
      }
    }
  }
  // Restrict the second pass to longer edges, particularly the polygonal
  // jawline. Transition triangles on the perimeter share the same midpoints.
  for (const edge of edges.values()) {
    const a = nodes[edge.v],
      b = nodes[edge.w]
    const strength = Math.min(a.weight, b.weight)
    if (!pass && !skin.has(a) && a.point.distanceTo(b.point) < 0.006) continue
    if (strength < 0.005 || (pass && a.point.distanceTo(b.point) < (rose ? 0.0027 : 0.0039))) continue
    const p = a.point.clone().lerp(b.point, 0.5)
    const [c, d] = edge.opposite
    if (edge.opposite.length === 2) {
      const offset = nodes[c].point.clone().add(nodes[d].point).addScaledVector(p, -2)
      p.addScaledVector(offset, 0.125 * strength)
    }
    edge.mid = p
  }
  for (const node of face) {
    const { adj, point, weight } = node
    const n = adj.size
    if (n < 3 || weight < 0.002) continue
    const avg = new Vector3()
    for (const id of adj) avg.add(nodes[id].point)
    const beta = 0.625 - (0.375 + 0.25 * Math.cos((2 * Math.PI) / n)) ** 2
    const target = point.clone().lerp(avg.multiplyScalar(1 / n), weight * beta)
    for (const j of node.indices) target.toArray(pos, j * 3)
  }
  const midpoints = new Map()
  function split(a, b) {
    const p = edges.get(key(ids[a], ids[b]))?.mid
    if (!p) return -1
    const k = key(a, b)
    if (midpoints.has(k)) return midpoints.get(k)
    const m = pos.length / 3
    midpoints.set(k, m)
    pos.push(...p.toArray())
    for (let i = 0; i < 2; i++)
      attrs.TEXCOORD_0.push((attrs.TEXCOORD_0[2 * a + i] + attrs.TEXCOORD_0[2 * b + i]) * 0.5)
    attrs.NORMAL.push(...vec(attrs.NORMAL, a).add(vec(attrs.NORMAL, b)).normalize().toArray())
    const weights = new Map()
    for (const i of [a, b])
      for (let j = 0; j < 4; j++) {
        const bone = attrs.JOINTS_0[4 * i + j]
        weights.set(bone, (weights.get(bone) || 0) + attrs.WEIGHTS_0[4 * i + j])
      }
    const ranked = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4)
    const total = ranked.reduce((n, v) => n + v[1], 0)
    for (let j = 0; j < 4; j++) {
      attrs.JOINTS_0.push(ranked[j]?.[0] || 0)
      attrs.WEIGHTS_0.push((ranked[j]?.[1] || 0) / total)
    }
    return m
  }
  const out = []
  for (let i = 0; i < index.length; i += 3) {
    let [a, b, c] = index.slice(i, i + 3)
    let u = split(a, b),
      v = split(b, c),
      w = split(c, a)
    if (u < 0 && v < 0 && w < 0) out.push(a, b, c)
    else if (u >= 0 && v >= 0 && w >= 0) out.push(a, u, w, b, v, u, c, w, v, u, v, w)
    else {
      while (u < 0 || w >= 0) {
        ;[a, b, c] = [b, c, a]
        ;[u, v, w] = [v, w, u]
      }
      out.push(a, u, c)
      if (v < 0) out.push(u, b, c)
      else out.push(u, b, v, u, v, c)
    }
  }
  return out
}
// The original lips fold back on themselves in profile. Keep the painted
// expression on a rounded contour, feathered into the cheeks. Units in mm.
function profile(attrs, index, rose) {
  const { nodes } = adjacency(attrs.POSITION, index)
  for (const node of markFace(nodes, rose)) {
    const p = node.point.clone().multiplyScalar(1000)
    const x = Math.abs(p.x),
      dy = p.y - (rose ? 1679 : 1683)
    const lips =
      (1 - smooth(6, 21, x)) *
      (1 - smooth(5, 12, Math.abs(dy))) *
      smooth(rose ? 88 : 68, rose ? 96 : 75, p.z)
    const shape =
      (rose ? 102 : 81) +
      (rose ? 0.44 : 0.49) * dy -
      0.022 * x * x +
      0.72 * Math.exp(-(((dy - 2.1) / 2.65) ** 2))
    p.z += (shape - p.z) * lips * 0.94
    const chin =
      (1 - smooth(3, 19, x)) * (1 - smooth(3, 19, p.y - (rose ? 1652 : 1651))) * smooth(25, 46, p.z)
    p.y += chin * (rose ? 0.93 : 1.52)
    p.multiplyScalar(0.001)
    for (const i of node.indices) p.toArray(attrs.POSITION, 3 * i)
  }
}
export function refineFace(doc, name) {
  const rose = name === 'mirelle'
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0]
  const attrs = Object.fromEntries(
    prim.listSemantics().map((k) => [k, Array.from(prim.getAttribute(k).getArray())]),
  )
  let index = Array.from(prim.getIndices().getArray())
  const before = index.length / 3
  for (let i = 0; i < 2; i++) index = divide(attrs, index, i, rose)
  profile(attrs, index, rose)
  const { nodes } = adjacency(attrs.POSITION, index)
  const mask = new Float32Array(attrs.POSITION.length / 3)
  const face = markFace(nodes, rose)
  for (const node of nodes) {
    // T3 exports face normals and splits almost every triangle. Reunite
    // matching corners while retaining sharp silhouettes at creases.
    const normal = node.normal.normalize()
    for (const i of node.indices) {
      mask[i] = node.weight
      if (normal.lengthSq() > 0.1) {
        const old = vec(attrs.NORMAL, i)
        const blend = face.has(node) || old.dot(normal) > 0.25 ? 1 : 0
        if (blend) normal.toArray(attrs.NORMAL, 3 * i)
      }
    }
  }
  for (const k in attrs) {
    const acc = prim.getAttribute(k)
    acc.setArray(new (acc.getArray().constructor)(attrs[k]))
  }
  prim.getIndices().setArray(mask.length < 65536 ? new Uint16Array(index) : new Uint32Array(index))
  prim.setAttribute(
    '_CHEEK',
    doc.createAccessor().setType('SCALAR').setArray(mask).setBuffer(doc.getRoot().listBuffers()[0]),
  )
  console.log(name, 'triangles', before, '->', index.length / 3, 'face nodes', face.size)
}

// Keep the Meshy image, positions, UV islands and skin weights intact.
// The T3 files split normals at every triangle. Share an area-weighted
// normal across coincident head corners while keeping hard brim edges.
export function smoothHead(doc, name) {
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0]
  const positions = prim.getAttribute('POSITION')
  const posArr = positions.getArray()
  const index = prim.getIndices().getArray()
  const { ids, nodes } = adjacency(posArr, index)
  const normals = prim.getAttribute('NORMAL').getArray()
  const sayo = name === 'sayo'
  if (sayo) {
    // Collapse the deep 10mm Meshy T3 eye-socket overhang pocket so the upper eyelid
    // and recessed iris sit on one continuous smooth surface (no horizontal shear line),
    // while leaving protruding bangs (z > targetZ + 3.5) and the original 4K eye texture untouched.
    const socket = []
    for (const node of nodes) {
      const ax = Math.abs(node.point.x) * 1000,
        y = node.point.y * 1000,
        z = node.point.z * 1000
      const targetZ = 82.0 + (y - 1741) * 0.24 - 0.0052 * ax * ax
      if (ax < 12 || ax > 58 || y < 1727 || y > 1762 || z < 56 || z > targetZ + 3.5) continue
      const w =
        smooth(12, 19, ax) *
        (1 - smooth(50, 58, ax)) *
        smooth(1727, 1734, y) *
        (1 - smooth(1755, 1762, y))
      if (w <= 0.001) continue
      if (z < targetZ) {
        node.point.z = (z + (targetZ - z) * w * 0.92) * 0.001
      }
      socket.push({ node, w })
    }
    const socketSet = new Set(socket.map((s) => s.node))
    for (let pass = 0; pass < 6; pass++) {
      const nextZ = socket.map(({ node, w }) => {
        let sum = 0,
          cnt = 0
        for (const nid of node.adj) {
          const nb = nodes[nid]
          if (Math.abs(nb.point.z - node.point.z) < 0.009 || socketSet.has(nb)) {
            sum += nb.point.z
            cnt++
          }
        }
        return cnt ? node.point.z + (sum / cnt - node.point.z) * 0.5 * w : node.point.z
      })
      socket.forEach(({ node }, k) => {
        node.point.z = nextZ[k]
      })
    }
    for (const { node } of socket) {
      for (const i of node.indices) posArr[3 * i + 2] = node.point.z
    }
    positions.setArray(posArr)

    const mask = new Float32Array(positions.getCount())
    for (const node of markFace(nodes, false)) {
      for (const i of node.indices) mask[i] = node.weight
    }
    prim.setAttribute(
      '_CHEEK',
      doc.createAccessor().setType('SCALAR').setArray(mask).setBuffer(doc.getRoot().listBuffers()[0]),
    )
  }
  // Collect incident area-weighted face normals per welded position so we smooth
  // the entire body (face, arms, torso, legs, hair) while keeping sharp creases (>75°).
  for (const node of nodes) node.normal.set(0, 0, 0)
  const faces = nodes.map(() => [])
  for (let i = 0; i < index.length; i += 3) {
    const a = ids[index[i]],
      b = ids[index[i + 1]],
      c = ids[index[i + 2]]
    if (a === b || b === c || c === a) continue
    const fn = nodes[b].point.clone().sub(nodes[a].point).cross(nodes[c].point.clone().sub(nodes[a].point))
    const len = fn.length()
    if (len < 1e-12) continue
    nodes[a].normal.add(fn)
    nodes[b].normal.add(fn)
    nodes[c].normal.add(fn)
    const entry = { fn, unit: fn.clone().multiplyScalar(1 / len) }
    faces[a].push(entry)
    faces[b].push(entry)
    faces[c].push(entry)
  }
  const acc = new Vector3(),
    orig = new Vector3()
  for (let nIdx = 0; nIdx < nodes.length; nIdx++) {
    const { point, normal, indices } = nodes[nIdx]
    const headZone = point.y >= (sayo ? 1.635 : 1.48)
    const unitAll = normal.lengthSq() >= 1e-20 ? normal.clone().normalize() : null
    const inc = faces[nIdx]
    for (const i of indices) {
      orig.fromArray(normals, 3 * i)
      const origLen = orig.length()
      if (origLen > 1e-12) orig.multiplyScalar(1 / origLen)
      if (headZone && unitAll && (sayo || point.y < 1.68 || orig.dot(unitAll) > 0.42)) {
        unitAll.toArray(normals, 3 * i)
        continue
      }
      acc.set(0, 0, 0)
      for (const { fn, unit } of inc) {
        if (origLen <= 1e-12 || unit.dot(orig) > 0.25) acc.add(fn)
      }
      if (acc.lengthSq() >= 1e-20) acc.normalize().toArray(normals, 3 * i)
      else if (unitAll) unitAll.toArray(normals, 3 * i)
    }
  }
}
