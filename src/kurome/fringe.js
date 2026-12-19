import { BufferGeometry, SkinnedMesh } from 'three'

// Find connected UV charts without welding the shared seams at the temples.
export function chartRoots(geometry) {
  const parent = Uint16Array.from({ length: geometry.attributes.position.count }, (_, i) => i)
  function find(i) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  const idx = geometry.index.array
  for (let i = 0; i < idx.length; i += 3) {
    for (let j = 1; j <= 2; j++) {
      const a = find(idx[i]),
        b = find(idx[i + j])
      parent[Math.max(a, b)] = Math.min(a, b)
    }
  }
  return parent.map((_, i) => find(i))
}

export const bangs = [5217, 8441, 10216]

// Draw only the fringe over the opaque face. Both passes use the exact same
// skinned attributes, rig, lighting, motion uniforms and hit reactions.
export function separateFringe(body) {
  const source = body.geometry
  const roots = chartRoots(source)
  const indices = source.index.array
  const solid = [],
    strands = []
  for (let i = 0; i < indices.length; i += 3) {
    const dest = bangs.includes(roots[indices[i]]) ? strands : solid
    dest.push(indices[i], indices[i + 1], indices[i + 2])
  }
  if (strands.length !== 508 * 3) return
  const part = (idx) => {
    const geo = new BufferGeometry()
    for (const [name, value] of Object.entries(source.attributes)) geo.setAttribute(name, value)
    geo.setIndex(idx)
    return geo
  }
  body.geometry = part(solid)
  const m = body.material.clone()
  m.emissive = body.material.emissive
  m.onBeforeCompile = body.material.onBeforeCompile
  m.transparent = true
  m.forceSinglePass = true
  m.alphaTest = 0.015
  const fringe = new SkinnedMesh(part(strands), m)
  fringe.name = 'Kurome · bangs'
  fringe.bind(body.skeleton, body.bindMatrix)
  fringe.castShadow = body.castShadow
  fringe.frustumCulled = false
  body.add(fringe)
}
