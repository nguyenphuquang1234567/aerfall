import { NodeIO } from '@gltf-transform/core'
const io = new NodeIO(),
  doc = await io.read('work/meshy/kurome/rig.glb'),
  root = doc.getRoot()
const bones = root.listSkins()[0].listJoints(),
  names = bones.map((n) => n.getName())
// Classify welded islands across atlas seams, but leave UV splits untouched.
const m = root.listMeshes()[0].listPrimitives()[0],
  pos = m.getAttribute('POSITION'),
  ix = m.getIndices(),
  wt = m.getAttribute('WEIGHTS_0'),
  joint = m.getAttribute('JOINTS_0')
const verts = new Map(),
  parents = []
function find(i) {
  while (parents[i] !== i) i = parents[i] = parents[parents[i]]
  return i
}
for (let i = 0; i < pos.getCount(); i++) {
  const key = pos
    .getElement(i, [])
    .map((x) => Math.round(x * 1e5))
    .join()
  parents[i] = verts.get(key) ?? i
  verts.set(key, i)
}
for (let k = 0; k < ix.getCount(); k += 3)
  for (let j = 1; j <= 2; j++) parents[find(ix.getScalar(k + j))] = find(ix.getScalar(k))
const thighs = new Set(),
  skirt = new Set(),
  sword = new Set(),
  boots = new Set()
for (let i = 0; i < pos.getCount(); i++) {
  const [x, y, z] = pos.getElement(i, [])
  if ((y < 0.32 && x > 0.12) || (x > 0.092 && y > 0.59 && y < 0.619 && z > 0.109)) sword.add(find(i))
  if (y > 0.48 && y < 0.53 && Math.abs(x) > 0.098) skirt.add(find(i))
  if (y > 0.31 && y < 0.36 && x < 0) thighs.add(find(i))
  if (y < 0.025) boots.add(find(i))
}
const kill = new Set(),
  blend = (a, b, t) => [
    [a, 1 - t],
    [b, t],
  ],
  ease = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)))
// Separate scalar codes for the hem and legs survive material merging.
const panel = new Float32Array(pos.getCount())
let fixes = 0
for (let i = 0; i < pos.getCount(); i++) {
  const [x, y, z] = pos.getElement(i, []),
    side = x > 0 ? 'Left' : 'Right',
    is = find(i)
  if (sword.has(is) || x < -0.3) {
    kill.add(i)
    continue
  }
  let weights
  if (y > 0.823 || (y > 0.784 && Math.abs(x) < 0.105 && z < 0.006)) weights = [['Head', 1]]
  else if (skirt.has(is)) {
    panel[i] = 1
    const lift = ease(0.594, 0.475, y) * (0.13 + 0.35 * ease(0.004, 0.081, z))
    weights = blend('Hips', side + 'UpLeg', lift * ease(0, 0.08, Math.abs(x)))
    const flare = ease(0.59, 0.47, y)
    pos.setElement(i, [
      x * (1 + flare * 0.21),
      y - 0.016 * flare,
      0.043 + (z - 0.043) * (1 + flare * 0.38),
    ])
  } else if (y < 0.565) {
    if (thighs.has(is)) {
      panel[i] = 2
      const k = ease(0.447, 0.52, y)
      pos.setElement(i, [
        x + (Math.sign(x) * 0.032 - x) * k * 0.68,
        y,
        0.052 + (z - 0.052) * (1 - 0.67 * k),
      ])
    }
    if (boots.has(is) || y < 0.13) {
      // Keep the sole rigid and carry the cuff with the tibia across all UV islands.
      const k = ease(0.065, 0.122, y)
      weights = blend(side + 'Foot', side + 'Leg', k * k * (3 - 2 * k))
    } else if (y > 0.48) weights = blend(side + 'UpLeg', 'Hips', ease(0.49, 0.565, y))
    else weights = blend(side + 'Leg', side + 'UpLeg', ease(0.294, 0.36, y))
  } else if (Math.abs(x) > 0.13 && y > 0.73) {
    const d = Math.abs(x)
    weights =
      d > 0.24
        ? blend(side + 'ForeArm', side + 'Hand', ease(0.28, 0.307, d))
        : blend(side + 'Arm', side + 'ForeArm', ease(0.151, 0.195, d))
  }
  if (weights) {
    const j = [0, 0, 0, 0],
      w = [0, 0, 0, 0]
    for (const [k, [name, v]] of weights.entries()) {
      j[k] = names.indexOf(name)
      w[k] = v
    }
    if (j.includes(-1)) throw Error('Invalid joint')
    joint.setElement(i, j)
    wt.setElement(i, w)
    fixes++
  }
}
const keep = []
for (let i = 0; i < ix.getCount(); i += 3) {
  const face = ix.getArray().slice(i, i + 3)
  if (face.some((k) => kill.has(k))) continue
  // Drop collinear source triangles at the buckle and bracer.
  const [a, b, c] = Array.from(face, (k) => pos.getElement(k, []))
  const [x, y, z] = b.map((v, k) => v - a[k]),
    [u, v, w] = c.map((q, k) => q - a[k])
  if (Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-12) keep.push(...face)
}
// Restore the side pleat behind the scabbard. Match the two UV rails
// on the outer fabric, retaining their own normals and skin bindings.
const seam = [
  [16545, 16527],
  [16663, 16616],
  [16733, 16705],
  [16790, 16751],
]
for (let n = 1; n < seam.length; n++) {
  const [a, b] = seam[n - 1],
    [c, d] = seam[n]
  if ([a, b, c, d].some((i) => panel[i] !== 1)) throw Error('Check scabbard seam')
  keep.push(a, b, c, b, d, c)
}
console.log({ faces: keep.length / 3, fixes, removed: kill.size })
if (keep.length < 72000 || kill.size < 150) throw Error('Check component layout')
ix.setArray(new Uint16Array(keep))
m.setAttribute('TANGENT', null)
m.setAttribute(
  '_PANEL',
  doc.createAccessor().setType('SCALAR').setArray(panel).setBuffer(pos.getBuffer()),
)
await io.write('public/assets/kurome.glb', doc)
