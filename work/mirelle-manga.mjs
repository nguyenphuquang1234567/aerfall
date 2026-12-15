import { Matrix4 } from 'three'
import { smooth } from '../src/combat.js'

// This T3 rig includes all ten fingers and has separate shoes. Keep the
// Meshy fingers, UVs and rest positions. Only replace weights at the hinges.
export function fitMirelle(doc) {
  const root = doc.getRoot(),
    mesh = root.listMeshes()[0]
  mesh.setExtras({ ...mesh.getExtras(), topologyModel: 'meshy-t3-preview' })
  const skin = root.listSkins()[0],
    prim = mesh.listPrimitives()[0]
  const pos = prim.getAttribute('POSITION'),
    ids = prim.getAttribute('JOINTS_0'),
    weights = prim.getAttribute('WEIGHTS_0')
  const names = skin.listJoints().map((j) => j.getName())
  const head = names.indexOf('Head')
  const sides = ['Left', 'Right'].map((side) => {
    const id = (part) => names.indexOf(side + part)
    const fore = skin.listJoints()[id('ForeArm')]
    // A sleeve inherits the elbow bend independently of forearm pronation.
    const sleeve = doc
      .createNode(side + 'Sleeve')
      .setTranslation(fore.getTranslation().slice())
      .setRotation(fore.getRotation().slice())
    fore.getParentNode().addChild(sleeve)
    skin.addJoint(sleeve)
    const at = (part) => skin.listJoints()[id(part)].getWorldTranslation()
    return {
      elbow: Math.abs(at('ForeArm')[0]),
      wrist: Math.abs(at('Hand')[0]),
      arm: [id('Arm'), skin.listJoints().indexOf(sleeve), id('ForeArm'), id('Hand')],
      knee: at('Leg')[1],
      ankle: at('Foot')[1],
      leg: ['ToeBase', 'Foot', 'Leg', 'UpLeg'].map(id),
    }
  })
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y, z] = pos.getElement(i, []),
      a = Math.abs(x),
      s = sides[x > 0 ? 0 : 1]
    if (y > 1.59 && a < 0.34) {
      ids.setElement(i, [head, 0, 0, 0])
      weights.setElement(i, [1, 0, 0, 0])
    } else if (a > 0.306 && a < s.wrist + 0.036 && Math.abs(y - 1.474) < 0.105) {
      const bend = smooth(s.elbow - 0.045, s.elbow + 0.045, a),
        roll = smooth(s.elbow + 0.05, s.wrist - 0.04, a),
        palm = smooth(s.wrist - 0.03, s.wrist + 0.032, a)
      ids.setElement(i, s.arm)
      weights.setElement(i, [1 - bend, bend - roll, roll - palm, palm])
    } else if (y < 0.85) {
      const knee = smooth(s.knee - 0.067, s.knee + 0.067, y),
        shin = smooth(s.ankle - 0.054, s.ankle + 0.055, y),
        toe = (1 - smooth(0.081, 0.135, y)) * smooth(0.043, 0.102, z)
      ids.setElement(i, s.leg)
      weights.setElement(i, [toe * (1 - shin), (1 - toe) * (1 - shin), shin - knee, knee])
    }
  }
  const bind = new Float32Array(skin.listJoints().length * 16)
  skin.listJoints().forEach((bone, i) =>
    new Matrix4()
      .fromArray(bone.getWorldMatrix())
      .invert()
      .toArray(bind, 16 * i),
  )
  skin.getInverseBindMatrices().setArray(bind)
}
