import { weaveGrip } from './skyweaver/pose.js'
import { fingerWeight } from './lunarch/rig.js'
import { opening } from './fulmen/rig.js'
import { makeStaff } from './aporia/staff.js'
import * as T from 'three'
import { V, paint, sin, cos } from './mesh'
import { smooth, lerp, clamp } from './combat'
import { poses } from './swordPose'
const rad = Math.PI / 180
const curl = {
  Index: [34, 26, 40],
  Middle: [55, 26, 59],
  Ring: [40, 27, 85],
  Pinky: [59, 30, 73],
}
// Fit each glove separately to Kasane's 31 mm cord winding.
const twinGrip = {
  Left: {
    Index: [40, 27, 39],
    Middle: [56, 26, 58],
    Ring: [41, 27, 84],
    Pinky: [49, 30, 74],
    Thumb: [28.2, 18.7, 19.6],
  },
  Right: {
    ...curl,
    Index: [32, 26, 40],
    Thumb: [31.2, 17.7, 19.6],
  },
}
// Fit the smaller oval winding on Vela, from knuckle to fingertip.
const bowGrip = {
  Index: [36.24, 24.08, 53.57],
  Middle: [51.04, 19.32, 66.14],
  Ring: [50.87, 15, 67.42],
  Pinky: [49.67, 15, 15.11],
  Thumb: [6.57, 58, 42.92],
}
// Hook the string with the first two fingers and keep the lower two
// relaxed underneath it. The string passes between index and middle.
const bowHook = {
  Index: [29, 51, 53],
  Middle: [36, 56, 49],
  Ring: [41, 40, 52],
  Pinky: [49, 39, 44],
  Thumb: [24, 24, 28],
}
// Convert rotations about the mesh bind axes to each Meshy joint's own frame.
export function makeFingers(nodes) {
  const digits = []
  for (const side of ['Right', 'Left']) {
    const sign = side === 'Right' ? 1 : -1
    for (const name of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      for (let i = 0; i < 3; i++) {
        const bone = nodes[side + 'Hand' + name + (i + 1)]
        const axis = new V(0, 0, sign)
        let angle
        if (name === 'Thumb') {
          const phi = [17.3, 39.94, 98][i] * rad
          axis.set(0, -sign * sin(phi), sign * cos(phi))
          angle = [33.2, 18.7, 20.6][i]
        } else angle = curl[name][i]
        axis.applyQuaternion(bone.rest.clone().invert())
        digits.push({
          bone,
          name,
          axis,
          a: angle * rad,
          twin: twinGrip[side][name][i] * rad,
          grip: (sign === 1 ? bowHook : bowGrip)[name][i] * rad,
          right: sign === 1,
          thumb: name === 'Thumb',
          i,
        })
      }
    }
  }
  const q = new T.Quaternion()
  return (g, amount, flex) => {
    const active = g.action && g.action.id !== 'dash'
    const air =
      active && (g.tide || g.vesper || g.viridia || g.yozora)
        ? flex
        : active
          ? 0.06
          : 0.16 + 0.16 * amount
    const weaving = g.action?.id === 'g'
    const rightCurl = weaving ? weaveGrip(g.action.t, true) : 0
    const leftCurl = weaving ? weaveGrip(g.action.t, false) : 0
    const gripWeight = g.hammer ? 1 - 0.91 * opening(g) : 0
    let pluck = 0
    if (g.vesper && active) {
      for (const [at] of g.moves[g.action.id].notes) {
        const age = g.action.t - at
        pluck = Math.max(pluck, smooth(-0.06, 0.006, age) * (1 - smooth(0.008, 0.094, age)))
      }
    }
    for (const { bone, name, axis, a, twin, grip, right, thumb, i } of digits) {
      const curl =
        weaving ? (right ? rightCurl : leftCurl) * (name === 'Index' ? .7 : 1) :
        g.vesper && active && right
          ? name === 'Index'
            ? 0.037 + 0.116 * pluck
            : air + 0.071 + 0.212 * pluck
          : air
      const w = g.lunar
        ? fingerWeight(g, right ? 0 : 1, true)
        : g.hammer && right
          ? gripWeight
          : g.bow
            ? right
              ? active
                ? lerp(name === 'Pinky' ? 0.49 : name === 'Ring' ? 0.36 : 0.19, 1, flex)
                : 0.24 + 0.27 * amount
              : 1
            : g.twin || (right && (g.sword || g.staff))
              ? 1
              : curl * (thumb ? 0.43 : 1.21 - i * 0.14)
      const angle = g.twin || g.lunar ? twin : g.bow ? grip : a
      bone.quaternion.copy(bone.base).multiply(q.setFromAxisAngle(axis, angle * w))
    }
  }
}

export function makeSword(asset, nodes) {
  const grip = nodes.RightHand,
    lower = nodes.RightForeArm,
    digits = makeFingers(nodes)
  const sword = asset.scene.getObjectByProperty('isMesh', true)
  const geo = sword.geometry
  geo.translate(0, 0.308, 0)
  geo.scale(1.23, 1.54, 1.4)
  // Narrow only the leather section to suit the animated glove.
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const w = smooth(0.09, 0.152, Math.abs(pos.getY(i)))
    pos.setX(i, pos.getX(i) * lerp(0.74, 1, w))
    pos.setZ(i, pos.getZ(i) * lerp(0.68, 1, w))
  }
  geo.computeBoundingSphere()
  const style = paint(sword, 1.46)
  const socket = new T.Group()
  socket.name = 'NightbloomSocket'
  socket.scale.setScalar(100)
  const bindInverse = grip.rest.clone().invert()
  const center = new V(-0.64554, 1.35836, -0.016).sub(grip.getWorldPosition(new V()))
  socket.position.copy(center).multiplyScalar(100).applyQuaternion(bindInverse)
  const slant = 16.43 * rad
  const basis = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(
      new V(-cos(slant), 0, -sin(slant)),
      new V(-sin(slant), 0, cos(slant)),
      new V(0, 1, 0),
    ),
  )
  socket.quaternion.copy(bindInverse).multiply(basis)
  const inv = basis.clone().invert()
  grip.add(socket)
  socket.add(sword)
  const staff = makeStaff(socket)
  sword.rotation.set(0, 0.14, 0)
  sword.name = 'Nightbloom'
  sword.castShadow = true
  sword.frustumCulled = false
  const tip = new V(),
    heel = new V(),
    point = new V(),
    face = new V()
  const spin = new T.Euler(),
    longitudinal = new V(0, 1, 0)
  const frame = new T.Quaternion(),
    q = new T.Quaternion(),
    local = new T.Quaternion(),
    wanted = new V(),
    last = new V(),
    from = new V()
  const armDir = new V(),
    handDir = new V()
  const forearmQ = new T.Quaternion(),
    elbow = new V()
  let lastAction,
    ready = false,
    blend = 0,
    blendTime = 0,
    wide = false
  return {
    sword,
    staff,
    tip,
    heel,
    point,
    face,
    center,
    pose(g, p, amount, dt) {
      socket.visible = g.sword || g.staff
      staff.root.visible = g.staff && !g.field?.down
      sword.visible = g.sword
      digits(g, amount, p[28])
      if (!socket.visible) {
        ready = false
        return
      }
      const a = g.action
      const stride = sin(g.gait.phase * 2 * Math.PI)
      const az = rad * lerp(p[21], (g.staff ? -106 : -64) + stride * 4, amount)
      const el = rad * lerp(p[22], (g.staff ? 41 : -22) + stride * 4.6, amount)
      const roll = rad * lerp(p[23], 94 - 6 * stride, amount)
      // The world pose is authored for the palm. The mesh never rotates inside it.
      wanted.set(az, el, roll)
      if (g.staff || !ready) {
        last.copy(wanted)
        blend = 0
        ready = !g.staff
        lastAction = a
      }
      if (lastAction !== a) {
        // Fade the initial pose difference, preserving the authored acceleration
        // when two adjacent poses already match. Late restarts take a longer arc.
        const start = (poses[a?.id] ?? poses.idle)[0][1]
        from.set(start[21], start[22], start[23]).multiplyScalar(-rad).add(last)
        wide = from.lengthSq() > 1
        if (wide) from.copy(last)
        lastAction = a
        blend = blendTime = wide && a?.id === 'b' ? 0.136 : 0.089
      }
      if (blend > 0) {
        blend = Math.max(0, blend - dt)
        const weight = smooth(0, blendTime, blend)
        if (wide) wanted.lerp(from, weight)
        else wanted.addScaledVector(from, weight)
      }
      if (dt > 0) last.lerp(wanted, 1 - Math.exp(-dt * 72))
      frame
        .setFromEuler(spin.set(Math.PI / 2 - last.y, last.x, 0, 'YXZ'))
        .multiply(q.setFromAxisAngle(longitudinal, -last.z))
        .multiply(inv)
      // Transport the animated glove's frame along the forearm, distributing
      // rotation between the elbow and wrist without a singular cross product.
      lower.getWorldPosition(elbow)
      grip.getWorldPosition(point)
      armDir.subVectors(point, elbow).normalize()
      handDir.set(-1, 0, 0).applyQuaternion(frame)
      const angle = Math.acos(clamp(handDir.dot(armDir), -1, 1))
      const bend = 0.53 * Math.tanh(angle * 1.58)
      q.identity().slerp(local.setFromUnitVectors(handDir, armDir), bend / Math.max(angle, 1e-6))
      forearmQ.copy(q).multiply(frame).multiply(lower.rest)
      lower.quaternion.copy(lower.parent.getWorldQuaternion(local).invert()).multiply(forearmQ)
      grip.quaternion.copy(local.copy(forearmQ).invert()).multiply(frame).multiply(grip.rest)
      style.rim.value = a?.id === 'r' ? 1.35 : 0.23
      style.flash.value =
        a?.id === 'r' ? 0.44 * smooth(0.51, 1.35, a.t) * (1 - smooth(2.84, 3.66, a.t)) : 0
    },
    update(g, p) {
      if (!socket.visible) return
      if (g.staff) return staff.update(g, p)
      sword.getWorldPosition(point)
      heel.set(0, 0.14, 0).applyMatrix4(sword.matrixWorld)
      tip.set(0, 1.207, 0).applyMatrix4(sword.matrixWorld)
      face.set(0, 0, 1).transformDirection(sword.matrixWorld)
    },
  }
}
