import * as T from 'three'
import { V, paint, sin, cos } from '../mesh'
import { smooth, clamp } from '../combat'

const rad = Math.PI / 180

// Use the dressed rig's two bind palms, including the asymmetry between the
// weighted glove meshes. The transform from each palm to its sword is fixed.
function grip(nodes, blade, s) {
  const name = s < 0 ? 'Right' : 'Left'
  const hand = nodes[name + 'Hand'],
    arm = nodes[name + 'ForeArm']
  const socket = new T.Group()
  socket.name = 'Kasane' + name
  const bind = hand.rest.clone().invert()
  socket.position
    .set(s < 0 ? -0.64554 : 0.6507, 1.35836, -0.016)
    .sub(hand.getWorldPosition(new V()))
    .multiplyScalar(100)
    .applyQuaternion(bind)
  const roll = 16.43 * rad
  const axes = new T.Matrix4().makeBasis(
    new V(s * cos(roll), 0, -sin(roll)),
    new V(s * sin(roll), 0, cos(roll)),
    new V(0, -s, 0),
  )
  const basis = new T.Quaternion().setFromRotationMatrix(axes)
  socket.quaternion.copy(bind).multiply(basis)
  basis.invert()
  socket.scale.setScalar(100)
  blade.castShadow = true
  blade.frustumCulled = false
  blade.name = name + ' • Kasane'
  socket.add(blade)
  hand.add(socket)
  const tip = new V(),
    heel = new V(),
    center = new V(),
    armDir = new V(),
    elbow = new V()
  const x = new V(),
    y = new V(),
    z = new V(),
    frame = new T.Quaternion(),
    world = new T.Quaternion()
  const prior = new T.Quaternion()
  let last,
    blend = 0,
    visible = false
  return {
    socket,
    blade,
    tip,
    heel,
    center,
    pose(g, p, dt) {
      const a = g.action,
        index = s < 0 ? 21 : 23
      const down = g.field?.down || 0
      socket.visible = g.twin && down < 0.26
      if (!socket.visible) {
        visible = false
        return
      }
      blade.scale.setScalar(1 - smooth(0.016, 0.26, down))
      arm.getWorldPosition(elbow)
      hand.getWorldPosition(center)
      armDir.subVectors(center, elbow).normalize()
      const az = -s * p[index] * rad
      const el = Math.max(p[index + 1] * rad, Math.asin(clamp((0.154 - center.y) / 1.07, -1, 1)))
      y.set(sin(az) * cos(el), sin(el), cos(az) * cos(el))
      // Transport the blade frame along the cut, with the palm pronating
      // toward the elbow. The blade never spins independently of the fingers.
      x.set(s * cos(az), 0, -s * sin(az)).addScaledVector(armDir, 0.68)
      z.crossVectors(x, y).normalize()
      x.crossVectors(y, z).normalize()
      frame.setFromRotationMatrix(axes.makeBasis(x, y, z)).multiply(basis)
      // Limit wrist speed against the last displayed frame. Slerping from a
      // fixed start to a moving endpoint can flip hemispheres at 180 degrees.
      if (visible && a !== last) blend = 0.06
      if (visible) {
        const rate = blend > 0 ? 32 : 46
        const angle = prior.angleTo(frame)
        if (angle > rate * dt) frame.slerp(prior, 1 - (rate * dt) / angle)
      }
      blend = Math.max(0, blend - dt)
      visible = true
      last = a
      prior.copy(frame)
      // Put axial twist on the forearm. Preserve its direction and length.
      x.set(s, 0, 0).applyQuaternion(frame)
      world.setFromUnitVectors(x, armDir).multiply(frame).multiply(arm.rest)
      arm.quaternion.copy(arm.parent.getWorldQuaternion(frameScratch).invert()).multiply(world)
      hand.quaternion.copy(world.invert()).multiply(frame).multiply(hand.rest)
    },
    update() {
      if (!socket.visible) return
      center.setFromMatrixPosition(socket.matrixWorld)
      heel.set(0, 0.255, 0).applyMatrix4(socket.matrixWorld)
      tip.set(-0.0425, 1.062, 0.001).applyMatrix4(socket.matrixWorld)
    },
  }
}
const frameScratch = new T.Quaternion()
export function makeTwin(asset, nodes) {
  const blade = asset.scene.getObjectByProperty('isMesh', true)
  const style = paint(blade, 1.46)
  const right = grip(nodes, blade, -1),
    left = grip(nodes, blade.clone(), 1)
  return {
    right,
    left,
    pose(g, p, dt) {
      right.pose(g, p, dt)
      left.pose(g, p, dt)
      if (!g.twin) return
      const a = g.action
      style.rim.value = 0.09
      style.flash.value = a?.id === 'r' ? 0.72 * smooth(2.4, 3.03, a.t) * (1 - smooth(3.14, 3.8, a.t)) : 0
    },
    update() {
      right.update()
      left.update()
    },
    dispose() {
      blade.geometry.dispose()
      blade.material.map.dispose()
      blade.material.dispose()
    },
  }
}
