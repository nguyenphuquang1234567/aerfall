import * as T from 'three'
import { V, paint } from '../mesh.js'
import { smooth, clamp } from '../combat.js'
const rad = Math.PI / 180
const axis = new V(),
  bend = new V(),
  wrist = new V(),
  elbow = new V(),
  dir = new V()
const joint = new T.Quaternion(),
  local = new T.Quaternion()
function setWorld(b, q) {
  b.quaternion.copy(b.parent.getWorldQuaternion(local).invert()).multiply(q)
  b.updateWorldMatrix(false, false)
}
// Retain forearm length and transfer palm roll into the forearm. Solve the
// wrist, not the hand centre: the dressed glove extends ~10cm past it.
function arm(nodes, side) {
  const left = side === 'Left',
    s = left ? 1 : -1
  const upper = nodes[side + 'Arm'],
    lower = nodes[side + 'ForeArm'],
    hand = nodes[side + 'Hand']
  const a = lower.position.length() * 0.01,
    b = hand.position.length() * 0.01
  const offset = new V(left ? 0.6507 : -0.654, left ? 1.35836 : 1.362, left ? -0.016 : 0.004).sub(
    hand.getWorldPosition(new V()),
  )
  const basis = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(new V(0, 0, s), new V(s, 0, 0), new V(0, 1, 0)),
  )
  const socket = new T.Group()
  socket.name = left ? 'Vela • palm' : 'Vela • pinch'
  const inverse = hand.rest.clone().invert()
  socket.position.copy(offset).applyQuaternion(inverse).multiplyScalar(100)
  socket.quaternion.copy(inverse).multiply(basis.clone().invert())
  socket.scale.setScalar(100)
  hand.add(socket)
  const shoulder = new V(),
    frame = new T.Quaternion()
  return {
    socket,
    shoulder,
    upper,
    solve(goal, orientation, draw) {
      frame.copy(orientation).multiply(basis)
      wrist.copy(offset).applyQuaternion(frame).negate().add(goal)
      axis.subVectors(wrist, shoulder)
      const l = clamp(axis.length(), 0.08, a + b - 0.0003)
      axis.normalize()
      const h = (a * a - b * b + l * l) / (2 * l)
      if (left) bend.set(0.86, -0.62, -0.28)
      else bend.set(-0.69, 0.82 * draw - 0.68 * (1 - draw), -0.73)
      bend.addScaledVector(axis, -bend.dot(axis)).normalize()
      elbow
        .copy(shoulder)
        .addScaledVector(axis, h)
        .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - h * h)))
      dir.subVectors(elbow, shoulder).normalize()
      setWorld(upper, joint.setFromUnitVectors(upper.axis, dir).multiply(upper.rest))
      dir.copy(shoulder).addScaledVector(axis, l).sub(elbow).normalize()
      // Match the glove axis to the solved arm without changing its twist.
      axis.set(0, 0, 1).applyQuaternion(orientation)
      setWorld(lower, joint.setFromUnitVectors(axis, dir).multiply(frame).multiply(lower.rest))
      setWorld(hand, joint.copy(frame).multiply(hand.rest))
      socket.updateWorldMatrix(false, false)
    },
  }
}
function flexLimbs(mesh) {
  const geom = mesh.geometry,
    pos = geom.attributes.position,
    delta = new Float32Array(3 * pos.count)
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      f = smooth(0.105, 0.82, Math.abs(y))
    delta[3 * i + 1] = -0.056 * y * f
    delta[3 * i + 2] = -0.096 * f
  }
  geom.morphTargetsRelative = true
  geom.morphAttributes.position = [new T.BufferAttribute(delta, 3)]
  mesh.updateMorphTargets()
}
export function makeBow(asset, cetus, nodes) {
  const body = asset.scene.getObjectByProperty('isMesh', true)
  const style = paint(body, 1.53)
  flexLimbs(body)
  const left = arm(nodes, 'Left'),
    right = arm(nodes, 'Right')
  body.castShadow = true
  body.frustumCulled = false
  body.name = 'Vela'
  left.socket.add(body)
  const origin = new V(),
    grip = new V(),
    pinch = new V(),
    top = new V(),
    bottom = new V(),
    nock = new V(),
    rest = new V()
  const target = new V(),
    finger = new V(),
    temp = new V(),
    euler = new T.Euler()
  const angle = new T.Quaternion(),
    follow = new T.Quaternion(),
    last = new Float32Array(17),
    start = new Float32Array(17)
  let prior,
    blend = 0,
    hook = 0,
    flex = 0,
    ready = false
  return {
    body,
    left,
    right,
    top,
    bottom,
    nock,
    rest,
    grip,
    pinch,
    cetus,
    pose(g, p, dt) {
      const a = g.action,
        t = a?.t ?? 0
      body.visible = g.bow && !g.field?.down
      if (!body.visible) {
        ready = false
        return
      }
      if (ready && prior !== a) {
        start.set(last)
        blend = 0.115
      }
      prior = a
      if (!ready) blend = 0
      ready = true
      blend = Math.max(0, blend - dt)
      const w = smooth(0, 0.115, blend)
      for (let i = 6; i <= 16; i++) last[i] = p[i] + w * (start[i] - p[i])
      // A free-running arm targets from the already blended collar.
      left.upper.getWorldPosition(left.shoulder)
      right.upper.getWorldPosition(right.shoulder)
      origin.lerpVectors(left.shoulder, right.shoulder, 0.5)
      target.set(last[6] - 0.126 * last[15], last[7], last[8]).add(origin)
      const az = last[9] * rad,
        el = -last[10] * rad,
        roll = last[11] * rad
      angle.setFromEuler(euler.set(el, az, roll, 'YXZ'))
      temp.set(0, 0.8, -0.246).applyQuaternion(angle)
      const upperY = temp.y
      temp.set(0, -0.8, -0.246).applyQuaternion(angle)
      target.y = Math.max(target.y, 0.072 - Math.min(upperY, temp.y))
      left.solve(target, angle, 0)
      target.setFromMatrixPosition(left.socket.matrixWorld)
      const draw = last[15],
        release = a?.id === 'r' ? (t < 1.98 ? 1.19 : 3.2) : a?.id === 'f' ? 0.15 : g.moves[a?.id]?.release
      const passed = release != null && t >= release
      const age = passed ? t - release : 0
      const vibration = passed ? Math.exp(-26 * age) * Math.sin(102 * age) : 0
      hook = last[16] * (passed ? 1 - smooth(0, 0.031, age) : 1)
      flex = hook * draw - 0.16 * vibration
      body.morphTargetInfluences[0] = flex
      // Thumb and index split the shaft just above the leather winding.
      finger.set(last[12], last[13], last[14]).add(origin)
      temp
        .set(-0.026, 0.066, -0.246 - 0.419 * draw)
        .applyQuaternion(angle)
        .add(target)
      finger.lerp(temp, last[16])
      follow.setFromEuler(euler.set(0.617 * (1 - last[16]), -0.285 * (1 - last[16]), -0.37, 'YXZ'))
      follow.slerp(angle, last[16] * 0.47)
      right.solve(finger, follow, last[16])
      style.rim.value = 0.055 + 0.22 * draw
      style.flash.value = 0.22 * flex * flex
      this.vibration = vibration
      this.hook = hook
      this.flex = flex
    },
    update() {
      if (!body.visible) return
      const matrix = left.socket.matrixWorld
      grip.setFromMatrixPosition(matrix)
      pinch.setFromMatrixPosition(right.socket.matrixWorld)
      top.set(0, 0.8 - 0.044 * flex, -0.246 - 0.096 * flex).applyMatrix4(matrix)
      bottom.set(0, -0.8 + 0.044 * flex, -0.246 - 0.096 * flex).applyMatrix4(matrix)
      rest.set(-0.025, 0.066, 0).applyMatrix4(matrix)
      nock
        .set(-0.025 * hook, 0.066 * hook, -0.246 + 0.075 * this.vibration)
        .applyMatrix4(matrix)
        .lerp(pinch, hook)
    },
    dispose() {
      body.geometry.dispose()
      body.material.map.dispose()
      body.material.dispose()
    },
  }
}
