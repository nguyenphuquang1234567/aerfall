import * as T from 'three'
import { V, paint } from '../mesh.js'
import { clamp, smooth } from '../combat.js'

const { sin, cos, PI } = Math
const rad = PI / 180
const axle = new V(1, 0, 0)
const yaw = new V(0, 1, 0)
// Measured after packing. The pivot is the middle of the leather wrap.
export const headY = 0.677
const offset = new V(0, headY, 0)
export function opening(g) {
  const a = g.action
  if (!a || (a.id === 'dash' && !a.move.catch)) return g.post ? 1 : 0
  if (a.remote) return 1
  const m = a.move
  if (m.release == null) return 0
  if (a.id === 'r' && a.post && a.t < 0.36) return 1 - smooth(0.297, 0.36, a.t)
  const released = a.post && a.id !== 'r' ? 1 : smooth(m.release - 0.021, m.release + 0.042, a.t)
  return released * (m.catch ? 1 - smooth(m.catch - 0.053, m.catch + 0.017, a.t) : 1)
}
export function makeHammer(asset, scene, nodes) {
  const mesh = asset.scene.getObjectByProperty('isMesh', true)
  const style = paint(mesh, 1.37)
  // Illuminate the existing inlay in mesh space. The diamond leads,
  // followed by the channels running towards each striking face.
  const peal = { value: -1 }
  const painted = mesh.material.onBeforeCompile
  mesh.material.customProgramCacheKey = () => 'Fulmen enamel'
  mesh.material.onBeforeCompile = (shader, renderer) => {
    painted(shader, renderer)
    shader.uniforms.peal = peal
    shader.vertexShader =
      'varying vec3 forged;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n forged=position;')
    shader.fragmentShader =
      'uniform float peal; varying vec3 forged;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(peal>-.48){
        float arrival=peal+.213-abs(forged.x)*.54;
        float flow=smoothstep(-.07,.007,arrival)*(1.-smoothstep(.012,.186,peal));
        float shine=smoothstep(-.017,.006,arrival)*(1.-smoothstep(.009,.079,arrival));
        float metal=smoothstep(.042,.26,diffuseColor.r-diffuseColor.b);
        float enamel=smoothstep(.04,.37,diffuseColor.g)*smoothstep(.05,.33,diffuseColor.b-diffuseColor.r);
        float inside=1.-smoothstep(.026,.054,abs(forged.x)+.39*abs(forged.y-.686));
        outgoingLight+=vec3(.028,.71,1.73)*flow*(enamel+.17*edge);
        outgoingLight+=vec3(2.24,1.02,.11)*metal*(.41*flow+.61*shine);
        outgoingLight+=vec3(2.65,3.64,4.8)*inside*(.36*flow+shine);
      }
      #include <opaque_fragment>`,
      )
  }
  mesh.name = 'Fulmen · Skybell'
  mesh.castShadow = true
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  const hand = nodes.RightHand,
    arm = nodes.RightForeArm
  const socket = new T.Group()
  hand.add(socket)
  socket.scale.setScalar(100)
  const bind = hand.rest.clone().invert()
  socket.position
    .set(-0.64554, 1.35836, -0.016)
    .sub(hand.getWorldPosition(new V()))
    .multiplyScalar(100)
    .applyQuaternion(bind)
  const roll = 0.28675
  const basis = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(
      new V(-cos(roll), 0, -sin(roll)),
      new V(-sin(roll), 0, cos(roll)),
      new V(0, 1, 0),
    ),
  )
  socket.quaternion.copy(bind).multiply(basis)
  basis.invert()
  const grip = new V(),
    palm = new V(),
    head = new V(),
    cap = new V(),
    other = new V(),
    heel = new V()
  const orient = new T.Quaternion(),
    pose = new T.Quaternion(),
    rot = new T.Quaternion(),
    frame = new T.Quaternion()
  const prev = new T.Quaternion(),
    armQ = new T.Quaternion(),
    temp = new T.Quaternion()
  const joint = new V(),
    dir = new V(),
    elbow = new V(),
    wristAxis = new V(),
    palmAxis = new V(),
    wristBasis = new T.Matrix4(),
    angles = new T.Euler()
  const origin = new V(),
    target = new V(),
    home = new V(),
    dst = new V(),
    launch = new V()
  const worldHead = new V()
  const startQ = new T.Quaternion(),
    endQ = new T.Quaternion()
  let shown = false,
    last = null,
    clock = -1,
    detached = false
  // Final growth is centred on the head. The wrap moves with the shaft.
  function crown(a) {
    return (a.caught ? 4.06 : 3.32) * smooth(3.27, 3.884, a.t) * (1 - smooth(4.118, 4.376, a.t))
  }
  function hold() {
    head.copy(home)
    orient.copy(pose)
    detached = false
  }
  // Travel about the centre of mass, not the end of the handle. The
  // spinning transform converges to the *current* glove on every catch.
  function airborne(g, a) {
    const t = a.t,
      m = a.move,
      id = a.id
    const c = cos(a.bearing),
      s = sin(a.bearing)
    const start = a.post && id !== 'r' ? 0 : m.release
    if ((t < start && !a.post) || (t >= m.catch && m.catch)) return hold()
    if (id === 'r' && t >= 0.36 && t < m.release) return hold()
    if (!detached) {
      if (shown) launch.copy(worldHead)
      else if (a.post) launch.set(a.post.x, a.post.y, a.post.z)
      else launch.copy(head).add(origin)
      startQ.copy(orient)
      detached = true
    }
    launchToLocal()
    const h = m.hit[0]
    let spin = 0,
      bank = 0,
      tilt = 0,
      blend = 0,
      rt = 0,
      bx = 0,
      bz = 0,
      by = 0
    if (id === 'dash') {
      rt = smooth(0, m.catch, t)
      head.copy(dst).lerp(home, rt)
      by = sin(PI * rt) * 1.42
      spin = rt
    } else if (id === 'r') {
      if (t < 0.36) {
        rt = smooth(0, 0.36, t)
        head.copy(dst).lerp(home, rt)
        by = 0.91 * sin(rt * PI)
        spin = rt
        blend = rt
      } else {
        // A physical clapper swings left, hangs, then strikes the far lip.
        const u = smooth(0.625, 1.374, t),
          v = smooth(1.374, 2.575, t)
        const arc = u * (-1.13 + 2.26 * v)
        const drop = clamp((t - 3.31) / (m.hit.at(-1) - 3.31))
        const dive = drop * drop * (1.2 - 0.2 * drop)
        rt = smooth(4.164, m.catch, t)
        bx = 3.25 * sin(arc) * (1 - smooth(2.575, 3.032, t))
        by = 3.05 + 3.31 * (1 - cos(arc)) + 3.68 * smooth(2.57, 3.25, t)
        bz = 0.09
        head.set(c * bx + s * bz, by, c * bz - s * bx).lerp(dst, 1 - u)
        const charged = smooth(3.25, 3.86, t)
        // The spike on the packed head extends 0.2541 m above its centre.
        target.y = 0.2541 * (1 + crown(a)) + 0.018
        target.x += s * 0.42 - c * 0.18
        target.z += c * 0.42 + s * 0.18
        head.lerp(target, dive).lerp(home, rt)
        // Hook out below the left wing, then cut across the silhouetted
        // bird's path to the open glove. Both ends have zero lateral speed.
        const hook = sin(rt * PI)
        head.y += hook * 0.86 + 1.03 * smooth(4.119, 4.338, t) * (1 - rt)
        bx = -3.57 * hook
        bz = 1.39 * hook
        by = 0
        spin = u + smooth(4.307, m.catch, t)
        tilt = PI
        bank = -arc * (1 - charged)
        blend = u
      }
    } else if (id === 'e') {
      const u = clamp((t - start) / (h - start))
      rt = smooth(h, m.catch, t)
      head.copy(dst).lerp(target, u).lerp(home, rt)
      by = sin(PI * u) * (a.post ? 0.52 : 1.37) + sin(rt * PI) * 0.69
      bx = -a.side * 0.74 * sin(u * PI)
      spin = u + rt
      blend = u
    } else if (id === 'f') {
      const h1 = m.hit[1],
        h2 = m.hit[2]
      const u = clamp((t - start) / (h - start)),
        v = clamp((t - h) / (h1 - h)),
        w = clamp((t - h1) / (h2 - h1))
      rt = smooth(h2, m.catch, t)
      head.copy(dst).lerp(target, u).lerp(home, rt)
      const l = sin(PI * v),
        r = sin(PI * w)
      bx = 3.14 * (l - r) * a.side
      bz = -1.71 * l + 1.48 * r
      by = 0.48 * sin(u * PI) + 1.25 * l + 2.87 * r + sin(rt * PI) * 0.78
      spin = u + v + w + rt
      blend = u
      bank = 0.71 * (l - r)
    } else {
      const u = clamp((t - start) / (h - start))
      head.copy(dst).lerp(target, u)
      by = sin(u * PI) * (a.remote ? 0.51 : 0.25)
      bx = -0.35 * sin(u * PI)
      if (a.recall) {
        rt = smooth(h, m.catch, t)
        head.lerp(home, rt)
        by += 0.57 * sin(PI * rt)
        spin = u + rt
        blend = u
      } else {
        const v = clamp((t - h) / (m.cancel - h)),
          travel = 1 - (1 - v) * (1 - v)
        const post = a.destination
        if (t >= h) head.lerp(joint.set(post.x, post.y, post.z).sub(origin), travel)
        by += 0.42 * sin(PI * v)
        blend = smooth(0, 1, u * 0.56 + v * 0.44)
        spin = u * 0.66 + v * 0.34
        bank = -0.23
      }
    }
    head.x += c * bx + s * bz
    head.y += by
    head.z += c * bz - s * bx
    endQ.setFromEuler(angles.set(tilt, a.bearing + 0.19, bank, 'YXZ'))
    orient.copy(startQ).slerp(endQ, blend).slerp(pose, rt)
    orient.multiply(rot.setFromAxisAngle(axle, spin * 2 * PI))
  }
  function launchToLocal() {
    dst.subVectors(launch, origin)
  }
  return {
    mesh,
    head,
    grip,
    palm,
    cap,
    other,
    heel,
    socket,
    get detached() {
      return detached
    },
    reset() {
      shown = detached = false
      last = null
      clock = -1
    },
    pose(g, p, dt) {
      if (!g.hammer || g.field?.down) {
        mesh.visible = false
        this.reset()
        return
      }
      if (g.time < clock) this.reset()
      clock = g.time
      hand.getWorldPosition(joint)
      arm.getWorldPosition(elbow)
      dir.subVectors(joint, elbow).normalize()
      const el = Math.max(p[22] * rad, Math.asin(clamp((0.396 - joint.y - g.loft) / headY, -1, 1)))
      frame
        .setFromEuler(angles.set(PI / 2 - el, p[21] * rad, 0, 'YXZ'))
        .multiply(rot.setFromAxisAngle(yaw, -p[23] * rad))
        .multiply(basis)
      // In locomotion the shaft rolls with the arm. Align the glove
      // to the elbow-wrist line instead of bending it to aim the head.
      const carrying = smooth(0.62, 1, p[24])
      if (carrying) {
        joint.copy(dir).negate()
        wristAxis.set(Math.sin(p[21] * rad), Math.sin(p[22] * rad), Math.cos(p[21] * rad))
        palmAxis.crossVectors(wristAxis, joint).normalize()
        wristAxis.crossVectors(joint, palmAxis)
        temp.setFromRotationMatrix(wristBasis.makeBasis(joint, palmAxis, wristAxis))
        temp.multiply(rot.setFromAxisAngle(yaw, -p[23] * rad))
        frame.slerp(temp, carrying)
      }
      // Share twist with the forearm while preserving the elbow and wrist
      // positions. Dampen the transition at a link without changing reach.
      if (shown) {
        const motion = prev.angleTo(frame)
        const max = (g.action ? 35 : 22) * dt
        if (motion > max) frame.slerp(prev, 1 - max / motion)
      }
      prev.copy(frame)
      joint.set(-1, 0, 0).applyQuaternion(frame)
      temp.setFromUnitVectors(joint, dir)
      const bend = temp.angleTo(rot.identity())
      frame.premultiply(rot.slerp(temp, Math.max(0, 1 - 0.92 / Math.max(0.001, bend))))
      joint.set(-1, 0, 0).applyQuaternion(frame)
      armQ.setFromUnitVectors(joint, dir).multiply(frame).multiply(arm.rest)
      arm.quaternion.copy(arm.parent.getWorldQuaternion(temp).invert()).multiply(armQ)
      hand.quaternion.copy(temp.copy(armQ).invert()).multiply(frame).multiply(hand.rest)
    },
    update(g, delta) {
      if (!g.hammer || g.field?.down) return
      mesh.visible = true
      socket.getWorldPosition(palm)
      socket.getWorldQuaternion(pose)
      home.copy(offset).applyQuaternion(pose).add(palm)
      origin.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
      target.set(0, 1.13 + (g.field?.target?.airY || 0), 0)
      const a = g.action
      if (a?.blocked) target.set(a.destination.x, a.destination.y, a.destination.z).sub(origin)
      if (!shown) hold()
      if (a !== last) {
        last = a
        detached = false
      }
      if (a?.move?.release != null) airborne(g, a)
      else if (g.post) {
        const k = 1 - Math.exp(-13 * delta)
        head.set(g.post.x, g.post.y + 0.071 * sin(g.time * 3.9), g.post.z).sub(origin)
        endQ.setFromEuler(angles.set(0.19 * sin(g.time * 2.5), Math.atan2(g.x, g.z) + 0.19, -0.23, 'YXZ'))
        orient.slerp(endQ, k)
        detached = true
      } else hold()
      const size =
        a?.id === 'r'
          ? 1 + crown(a) + 1.31 * smooth(0.674, 1.268, a.t) * (1 - smooth(2.613, 3.127, a.t))
          : 1
      mesh.scale.setScalar(size)
      grip.copy(offset).multiplyScalar(-size).applyQuaternion(orient).add(head)
      mesh.position.copy(grip)
      mesh.quaternion.copy(orient)
      mesh.updateMatrixWorld()
      cap.set(0.365, headY, 0).applyMatrix4(mesh.matrixWorld)
      other.set(-0.365, headY, 0).applyMatrix4(mesh.matrixWorld)
      heel.set(0, -0.343, 0).applyMatrix4(mesh.matrixWorld)
      const strike = a?.id === 'r' ? crown(a) * 0.25 : 0
      style.rim.value = 0.12 + 0.13 * g.chimes + (detached ? 0.35 : 0) + strike * 0.72
      style.shade.value = strike * 0.24
      peal.value = strike ? a.t - a.move.hit.at(-1) : -1
      style.flash.value = 0.51 * (1 - smooth(0, 0.23, g.time - g.rangAt))
      worldHead.copy(head).add(origin)
      shown = true
    },
    dispose() {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.material.map.dispose()
      mesh.material.dispose()
    },
  }
}
