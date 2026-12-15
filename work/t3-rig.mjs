// Fit the imported T3 bodies in bind space. The authored poses use +Z
// forward and millimetre landmarks measured on the two new glove meshes.
import { Matrix4, Vector3 } from 'three'
import { fitLegs } from './mirelle-boots.mjs'
import { smooth } from '../src/combat.js'

const fingers = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
// First knuckle and fingertip centrelines. The four long fingers spread
// in depth, so a fixed series of slices across the palm would shear them.
const sayo = [
  [701, 1519, 27, 773, 1496, 60],
  [760, 1533, 20, 844, 1535, 35],
  [760, 1532, -4, 852, 1535, -6],
  [756, 1529, -25, 841, 1529, -47],
  [748, 1524, -44, 808, 1520, -70],
]
const mirelle = [
  [759, 1548, 106, 849, 1539, 169],
  [824, 1559, 89, 915, 1566, 95],
  [824, 1560, 63, 917, 1564, 61],
  [819, 1558, 40, 910, 1563, 23],
  [811, 1557, 19, 884, 1560, -10],
]

export function fitT3(doc, name) {
  const rose = name === 'mirelle',
    root = doc.getRoot(),
    skin = root.listSkins()[0]
  const mesh = root.listMeshes()[0],
    prim = mesh.listPrimitives()[0]
  mesh.setExtras({ ...mesh.getExtras(), topologyModel: 'meshy-t3-preview' })
  const pos = prim.getAttribute('POSITION'),
    ids = prim.getAttribute('JOINTS_0'),
    weights = prim.getAttribute('WEIGHTS_0')
  const names = new Map(skin.listJoints().map((b) => [b.getName(), b]))
  const pelvis = names.get('Hips')
  const offset = rose ? -0.076 : 0
  const v = new Vector3(),
    target = new Vector3(),
    inv = new Matrix4()
  const at = (x, y, z) => new Vector3(x / 1000, y / 1000, z / 1000 + offset)
  const place = (b, point) => {
    inv.fromArray(b.getParentNode().getWorldMatrix()).invert()
    b.setTranslation(point.clone().applyMatrix4(inv).toArray())
  }
  const a = pelvis.getTranslation().slice()
  a[2] += offset
  pelvis.setTranslation(a)
  for (let i = 0; i < pos.getCount(); i++) {
    const p = pos.getElement(i, [])
    p[2] += offset
    pos.setElement(i, p)
  }
  for (const s of [1, -1]) {
    const side = s > 0 ? 'Left' : 'Right'
    const bone = (id) => names.get(side + id)
    function add(id, parent) {
      const b = doc.createNode(side + id)
      names.set(b.getName(), b)
      parent.addChild(b)
      skin.addJoint(b)
      return b
    }
    const arm = bone('Arm'),
      fore = bone('ForeArm'),
      hand = bone('Hand')
    const dz = rose && s < 0 ? 25 : 0
    const elbow = rose ? at(451 * s, 1560, 65 + dz) : at(389 * s, 1528, -11)
    const wrist = rose ? at(718 * s, 1556, 65 + dz) : at(651 * s, 1529, -9)
    place(fore, elbow)
    place(hand, wrist)
    // Mirelle's bell sleeve bends about a separate pivot before wrist roll.
    const sleeve = rose ? add('Sleeve', arm) : fore
    if (rose) {
      sleeve.setRotation(fore.getRotation().slice())
      place(sleeve, elbow)
    }
    const index = (b) => skin.listJoints().indexOf(b)
    const armId = index(arm),
      foreId = index(fore),
      palm = index(hand),
      sleeveId = index(sleeve)
    const chains = (rose ? mirelle : sayo).map(([x, y, z, xx, yy, zz], j) => {
      let parent = hand
      const start = at(s * x, y, z + dz),
        axis = at(s * xx, yy, zz + dz).sub(start)
      const joints = [palm]
      for (let k = 0; k < 4; k++) {
        const label = 'Hand' + fingers[j] + (k + 1)
        // Both Sayo index chains are missing in the T3 auto-rig. Add the
        // three articulating joints and an end marker to the same skin.
        const b = (k === 3 ? parent.listChildren()[0] : bone(label)) || add(label, parent)
        place(b, start.clone().addScaledVector(axis, [0, 0.428, 0.738, 1][k]))
        joints.push(index(b))
        parent = b
      }
      return { start, axis, length: axis.length(), joints }
    })
    for (let i = 0; i < pos.getCount(); i++) {
      v.fromArray(pos.getElement(i, []))
      const x = s * v.x
      if (x < (rose ? 0.334 : 0.281) || Math.abs(v.y - wrist.y) > (rose ? 0.124 : 0.082)) continue
      const h = smooth(wrist.x * s - 0.022, wrist.x * s + 0.023, x)
      const fb = smooth(elbow.x * s - 0.044, elbow.x * s + 0.045, x)
      const cuff = rose ? smooth(0.576, 0.627, x) : fb
      if (!h || x < wrist.x * s + 0.04) {
        ids.setElement(i, [armId, sleeveId, foreId, palm])
        weights.setElement(i, [1 - fb, fb - cuff, cuff - h, h])
        continue
      }
      let min = Infinity,
        chain,
        u
      for (const c of chains) {
        const t = target.subVectors(v, c.start).dot(c.axis) / (c.length * c.length)
        target.copy(c.start).addScaledVector(c.axis, Math.max(0, Math.min(1, t)))
        const dist = target.distanceToSquared(v)
        if (dist < min) {
          min = dist
          chain = c
          u = t
        }
      }
      const bend = smooth(-0.15, 0.16, u),
        mid = smooth(0.335, 0.52, u),
        end = smooth(0.645, 0.84, u)
      ids.setElement(i, chain.joints.slice(0, 4))
      weights.setElement(i, [1 - bend, bend - mid, mid - end, end])
    }
  }
  if (rose) fitLegs(prim, skin)
  // Keep the earrings, lashes and bob rigid through neck rotation.
  const head = skin.listJoints().indexOf(names.get('Head'))
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y] = pos.getElement(i, [])
    if (y > 1.647 && Math.abs(x) < (rose ? 0.257 : 0.15)) {
      ids.setElement(i, [head, 0, 0, 0])
      weights.setElement(i, [1, 0, 0, 0])
    }
  }
  const bind = new Float32Array(skin.listJoints().length * 16)
  skin.listJoints().forEach((b, i) =>
    inv
      .fromArray(b.getWorldMatrix())
      .invert()
      .toArray(bind, i * 16),
  )
  skin.getInverseBindMatrices().setArray(bind)
}
