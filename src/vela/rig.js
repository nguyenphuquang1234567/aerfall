import * as T from 'three'
import { bowRest } from './pose.js'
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
  const offset = new V(left ? 0.65984 : -0.671, left ? 1.3581 : 1.37, left ? -0.016 : -0.006).sub(
    hand.getWorldPosition(new V()),
  )
  const basis = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(new V(0, 0, s), new V(s, 0, 0), new V(0, 1, 0)),
  )
  // Turn the thenar pad onto the leather without twisting the wrist.
  if (left) basis.premultiply(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), -11 * rad))
  const socket = new T.Group()
  socket.name = left ? 'Vela • palm' : 'Vela • pinch'
  const inverse = hand.rest.clone().invert()
  socket.position.copy(offset).applyQuaternion(inverse).multiplyScalar(100)
  socket.quaternion.copy(inverse).multiply(basis.clone().invert())
  socket.scale.setScalar(100)
  hand.add(socket)
  const toPinch = hand.position.clone().multiplyScalar(0.01).applyQuaternion(lower.rest).add(offset)
  const span = toPinch.length()
  toPinch.normalize()
  const shoulder = new V(),
    frame = new T.Quaternion(),
    swingQ = new T.Quaternion(),
    swingEuler = new T.Euler()
  return {
    socket,
    shoulder,
    upper,
    // Swing from the shoulder, keeping the elbow bent and the hand in
    // line with the forearm. No wrist target or elbow pole on the backswing.
    swing(phase, amount) {
      const front = Math.cos(2 * Math.PI * (phase - 0.11))
      const reach = Math.cos(2 * Math.PI * (phase - 0.146))
      const pitch = -0.34 + 0.74 * front
      dir.set(-0.25 - 0.045 * front, -Math.cos(pitch), Math.sin(pitch)).normalize()
      joint.setFromUnitVectors(upper.axis, dir).multiply(upper.rest)
      setWorld(upper, upper.getWorldQuaternion(frame).slerp(joint, amount))
      const tilt = 0.385 - 0.88 * reach
      joint
        .setFromEuler(swingEuler.set(tilt, 0.11 + 0.23 * front, -0.37 + 0.14 * reach, 'YXZ'))
        .multiply(basis)
      frame.copy(joint).multiply(lower.rest)
      setWorld(lower, lower.getWorldQuaternion(swingQ).slerp(frame, amount))
      frame
        .setFromEuler(
          swingEuler.set(
            tilt + 0.095 * Math.sin(2 * Math.PI * (phase - 0.146)),
            0.075 + 0.27 * front,
            -0.37 + 0.14 * reach,
            'YXZ',
          ),
        )
        .multiply(basis)
        .multiply(hand.rest)
      setWorld(hand, hand.getWorldQuaternion(swingQ).slerp(frame, amount))
    },
    // Lead the draw with the elbow. At anchor the line from elbow to
    // fingertips continues the shaft. The glove follows the forearm as
    // one link, even as the fingers pass close to the shoulder.
    span,
    draw(goal, orientation, pull, reach, tension, relax) {
      axis.subVectors(goal, shoulder)
      dir.set(axis.x - 0.075, 0.75 * axis.y - 0.09, axis.z * 0.68 - 0.2).normalize()
      bend.set(-0.82, -0.21, 0.67).normalize()
      bend.lerp(pull, tension).normalize()
      dir.lerp(bend, reach).normalize()
      setWorld(upper, joint.setFromUnitVectors(upper.axis, dir).multiply(upper.rest))
      lower.getWorldPosition(elbow)
      dir.subVectors(goal, elbow).normalize()
      frame.copy(orientation).multiply(basis)
      axis.copy(toPinch).applyQuaternion(frame)
      frame.premultiply(joint.setFromUnitVectors(axis, dir))
      setWorld(lower, joint.copy(frame).multiply(lower.rest))
      // A small wrist drop follows the fingers opening.
      frame.multiply(joint.setFromAxisAngle(axis.set(0, 1, 0), -0.14 * relax))
      setWorld(hand, joint.copy(frame).multiply(hand.rest))
      socket.updateWorldMatrix(false, false)
    },
    hold(goal, orientation) {
      frame.copy(orientation).multiply(basis)
      wrist.copy(offset).applyQuaternion(frame).negate().add(goal)
      axis.subVectors(wrist, shoulder)
      const d = Math.max(0.08, axis.length())
      const start = a + b - 0.045
      const l = d < start ? d : start + 0.044 * (1 - Math.exp((start - d) / 0.044))
      axis.normalize()
      const h = (a * a - b * b + l * l) / (2 * l)
      // Keep the elbow behind the grip when carried beside the hip.
      bend.set(0.27 + 0.52 * axis.z, -0.49, -1)
      bend.addScaledVector(axis, -bend.dot(axis)).normalize()
      elbow
        .copy(shoulder)
        .addScaledVector(axis, h)
        .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - h * h)))
      dir.subVectors(elbow, shoulder).normalize()
      setWorld(upper, joint.setFromUnitVectors(upper.axis, dir).multiply(upper.rest))
      dir.copy(shoulder).addScaledVector(axis, l).sub(elbow).normalize()
      // Keep the grip rigid in the palm. Allow limited flexion, then
      // let the palm and the bow follow the forearm together.
      axis.set(1, 0, 0).applyQuaternion(frame)
      const theta = axis.angleTo(dir)
      swingQ.setFromUnitVectors(axis, dir)
      setWorld(lower, joint.copy(swingQ).multiply(frame).multiply(lower.rest))
      if (theta > 12 * rad) frame.premultiply(joint.identity().slerp(swingQ, 1 - (12 * rad) / theta))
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
  const steps = [nodes.RightFoot, nodes.LeftFoot].map((foot) => ({
    foot,
    ankle: new V(),
    inv: foot.rest.clone().invert(),
    pitch: 0,
  }))
  const target = new V(),
    finger = new V(),
    anchor = new V(),
    pull = new V(),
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
    swing = 0,
    launch = 0,
    phase = 0,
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
    stride(run) {
      // Compensate for lost sole height when folding between the wide
      // guard and the narrow run. The rig uses centimetres.
      nodes.Hips.position.y += run * (0.35 + (1 - run) * 8)
      nodes.Spine.rotation.x += 0.1 * run
      nodes.neck.rotation.x -= 0.081 * run
      for (const step of steps) {
        step.foot.getWorldPosition(step.ankle)
        step.foot.getWorldQuaternion(angle).multiply(step.inv)
        temp.set(0, 0, 1).applyQuaternion(angle)
        step.pitch = Math.atan2(-temp.y, temp.z)
      }
    },
    land(plants, w) {
      // Fade ankle targets instead of knee rotations when an arrow is
      // drawn mid-stride. Keep the toe clear until the heel comes down.
      for (let i = 0; i < 2; i++) {
        const { ankle, pitch } = steps[i],
          o = plants[i]
        o.localX += (ankle.x - o.localX) * w
        o.localZ += (ankle.z - o.localZ) * w
        o.height += (ankle.y - (i ? 0.165 : 0.155) - o.height) * w
        o.pitch += (pitch - o.pitch) * w
        o.height = Math.max(o.height, 0.155 * Math.abs(Math.sin(o.pitch)))
      }
    },
    pose(g, p, dt, run) {
      const a = g.action,
        t = a?.t ?? 0
      body.visible = g.bow && !g.field?.down
      if (!body.visible) {
        ready = false
        return
      }
      if (ready && prior !== a) {
        start.set(last)
        launch = swing
        blend = 0.115
      }
      prior = a
      if (!ready) blend = 0
      ready = true
      blend = Math.max(0, blend - dt)
      const w = smooth(0, 0.115, blend)
      // Fade only the difference from guard. Fading the raised bow
      // itself would compress the entire draw into the last few frames.
      for (let i = 6; i <= 16; i++) last[i] = p[i] + w * (start[i] - (a ? bowRest[i] : p[i]))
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
      left.hold(target, angle)
      left.socket.getWorldQuaternion(angle)
      target.setFromMatrixPosition(left.socket.matrixWorld)
      const draw = last[15],
        release = a?.id === 'r' ? (t < 1.98 ? 1.19 : 3.2) : a?.id === 'f' ? 0.15 : g.moves[a?.id]?.release
      const passed = release != null && t >= release
      const age = passed ? t - release : 0
      const vibration = passed ? Math.exp(-26 * age) * Math.sin(102 * age) : 0
      hook = last[16] * (passed ? 1 - smooth(0, 0.031, age) : 1)
      // Drive the glove and the string from exactly the same release.
      p[28] = smooth(0.1, 0.89, hook)
      flex = hook * draw - 0.16 * vibration
      body.morphTargetInfluences[0] = flex
      // Bring the nock to the jaw in model space even when the torso
      // banks or the bow rolls into a horizontal shot.
      finger.set(last[12], last[13], last[14]).add(origin)
      temp
        .set(-0.026, 0.066, -0.246 - 0.419 * draw)
        .applyQuaternion(angle)
        .add(target)
      let relax = 0
      let reach = last[16]
      let tension = clamp(0.17 + draw * 0.94)
      nodes.Head.getWorldPosition(anchor)
      anchor.x -= 0.111
      anchor.y -= a?.id === 'b' || a?.id === 'f' ? 0.043 : 0.004
      anchor.z += 0.026
      if (!passed) {
        temp.x = Math.min(temp.x, origin.x - 0.061)
        temp.z = Math.max(temp.z, origin.z + 0.215)
        temp.lerp(anchor, smooth(0.31, 0.88, draw))
        finger.lerp(temp, reach)
      } else {
        // The string springs forward independently. Follow the line of
        // the jaw until the elbow settles, then open into recovery.
        const trail = smooth(0, 0.086, age)
        const settle = smooth(0.064, 0.19, age)
        relax = smooth(0, 0.059, age) * (1 - settle)
        anchor.x -= 0.045 * trail
        anchor.y -= 0.04 * trail
        anchor.z -= 0.063 * trail
        finger.lerp(anchor, 1 - settle)
        tension = 1
        reach = 1 - settle
      }
      // Project back from the arrow rest through the anchor point.
      // Leave room between the drawing elbow and the chest.
      pull.set(-0.025, 0.066, 0).applyQuaternion(angle).add(target).sub(anchor).normalize()
      if (passed) pull.lerp(temp.set(0, 0, 1), smooth(0, 0.08, age)).normalize()
      pull.multiplyScalar(-right.span).add(anchor).sub(right.shoulder)
      pull.x = Math.min(-0.063, pull.x)
      pull.normalize()
      follow.setFromEuler(euler.set(0.617 * (1 - reach), -0.285 * (1 - reach), -0.37, 'YXZ'))
      follow.slerp(angle, 0.76 * reach * (passed ? 1 - smooth(0, 0.135, age) : 1))
      swing = run + w * (launch - run)
      if (!a) phase = g.gait.phase
      if (swing < 1) right.draw(finger, follow, pull, reach, tension, relax)
      if (swing > 0) right.swing(phase, swing)
      const sun = a?.id === 'r' ? smooth(3.58, 3.77, t) * (1 - smooth(4.48, 5, t)) : 0
      style.rim.value = 0.055 + 0.22 * draw + 0.57 * sun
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
