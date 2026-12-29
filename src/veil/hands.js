import { Vector3 } from 'three'
import { smooth } from '../combat.js'

// Measured on Veyra's open hand in bind space (mm). Each row is the
// knuckle X, the center of the fingertip pad and the radius of its cap.
const digits = [
  ['Thumb', 628, 679, 1404, 93, 6.35],
  ['Index', 705, 752, 1428, 57, 5.45],
  ['Middle', 706, 766, 1430.6, 35.7, 5.55],
  ['Ring', 698, 753, 1427.8, 16, 5.35],
  ['Pinky', 685, 734, 1424.7, -1.4, 4.65],
]

export function fitHands(skin, sides) {
  const { position, normal, skinIndex, skinWeight } = skin.geometry.attributes
  const pads = new Map()
  for (const side of sides) {
    const { get, s } = side
    side.fingers = []
    for (const [j, [name, knuckle, x, y, z, radius]] of digits.entries()) {
      for (let i = 1; i <= 3; i++) {
        const b = get('Hand' + name + i)
        const finger = { b, j, i, local: b.quaternion.clone(), inverse: b.bind.clone().invert() }
        if (i === 1) {
          // Several imported pivots sit partway down the first phalanx.
          // Keep the original anchors for the other spells.
          finger.start = b.position.clone()
          finger.pivot = new Vector3(s * knuckle * 0.001 - b.home.x, 0, j ? 0 : 0.06 - b.home.z)
        }
        side.fingers.push(finger)
        if (i === 3)
          pads.set(skin.skeleton.bones.indexOf(b), {
            center: new Vector3(s * x, y, z).multiplyScalar(0.001),
            axis: j ? new Vector3(s, 0, 0) : new Vector3(s, -0.32, 0.6).normalize(),
            radius: radius * 0.001,
          })
      }
    }
  }

  // The last loops come to a sharp point in the close-up. Ease them
  // onto a rounded cap, keeping the UV splits and skin weights intact.
  const tips = []
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getX(i)) < 0.66) continue
    for (let k = 0; k < 4; k++) {
      const pad = pads.get(skinIndex.getComponent(i, k))
      if (!pad || skinWeight.getComponent(i, k) < 0.05) continue
      const { center, axis, radius } = pad
      const p = new Vector3().fromBufferAttribute(position, i)
      const radial = p.clone().sub(center)
      const along = radial.dot(axis)
      const w = 0.83 * smooth(-0.016, 0, along)
      if (!w) continue
      radial.addScaledVector(axis, -Math.min(0, along))
      const length = radial.length()
      radial.normalize()
      const n = new Vector3().fromBufferAttribute(normal, i)
      const rounded = p.clone().addScaledVector(radial, w * (radius - length))
      const shading = n.clone().lerp(radial, w).normalize()
      tips.push({ i, p, n, rounded, shading })
      break
    }
  }

  // Swap only on the cut into or out of Vesper Tempest, including
  // viewer seeks and reset. Both states come from the original vertices.
  let active = false
  return (storm) => {
    if (active === storm) return
    active = storm
    for (const tip of tips) {
      const p = storm ? tip.rounded : tip.p
      const n = storm ? tip.shading : tip.n
      position.setXYZ(tip.i, p.x, p.y, p.z)
      normal.setXYZ(tip.i, n.x, n.y, n.z)
    }
    position.needsUpdate = normal.needsUpdate = true
  }
}
