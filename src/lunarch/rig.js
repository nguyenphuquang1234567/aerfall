import * as T from 'three'
import { forge, steel, grip, radius } from './blade.js'
import { boardRoll } from './pose.js'
import { breaks, impact } from './moves.js'
import { clamp, lerp, smooth as S } from '../combat.js'
const { sin, cos, PI, abs, max, min } = Math
const V = T.Vector3,
  Q = T.Quaternion
const tau = 2 * PI
const span = (t, a, b, c, d) => S(a, b, t) * (1 - S(c, d, t))
function freed(a, j) {
  const t = a.t
  if (a.id === 'e') {
    for (let i = j; i < 4; i += 2) {
      const w = span(t, breaks[i] - 0.164, breaks[i], breaks[i], breaks[i] + 0.175)
      if (w) return w
    }
  }
  if (a.id === 'c' || a.id === 'relay') return span(t, 0.126, 0.295, 0.319, 0.467)
  return 0
}
export function fingerWeight(g, j) {
  const a = g.action,
    l = g.moon
  if (l.disc) return l.disc.back ? S(0.345, 0.445, g.time - l.disc.back) : 0.06
  if (!a) return l.flight ? 0.1 : 1
  if (a.id === 'r') {
    const release = j ? S(0.085, 0.257, a.t) : S(0.466, 0.565, a.t)
    const catchGrip = j ? S(12.54, 12.89, a.t) : S(12.18, 12.28, a.t)
    return 1 - release + catchGrip
  }
  if (a.id === 'pursuit') return S(0.34, 0.427, a.t) * (j ? S(0.589, 0.818, a.t) : 1)
  if (a.id === 'f') return 1 - S(0.075, 0.205, a.t)
  if (a.id === 'dive') return S(0.245, 0.38, a.t)
  if (a.ride && (a.id === 'shot' || a.id === 'dash')) return 0.12
  if (a.id === 'd' && !j) return 1 - span(a.t, 0.035, 0.16, 0.4, 0.57)
  if (a.id === 'q') return 1 - S(j ? 0.04 : 0.168, j ? 0.14 : 0.24, a.t)
  if (a.id === 'e' && !j && a.t > 1.25) return 1 - span(a.t, 1.25, 1.415, 1.61, 1.84)
  return 1 - S(0.035, 0.38, freed(a, j))
}
// Both bodies remain in scene space. Never clone a blade on throw or swap a prop on catch.
export function moonRig(scene, hands) {
  const shape = forge(),
    mat = steel()
  const root = new T.Group()
  root.name = 'Xích Nguyệt'
  scene.add(root)
  const halves = [0, 1].map((i) => {
    const mesh = new T.Mesh(shape, mat)
    mesh.name = i ? 'Lunar • waning' : 'Lunar • waxing'
    mesh.frustumCulled = false
    root.add(mesh)
    return {
      mesh,
      edge: new V(),
      tip: new V(),
      tail: new V(),
      center: new V(),
      start: new V(),
      orientation: new Q(),
      free: 0,
    }
  })
  const center = new V(),
    palm = new V(),
    base = new V(),
    joint = new V(),
    target = new V(),
    local = new V(),
    offset = new V()
  const rotation = new Q(),
    handQ = new Q(),
    closed = new Q(),
    swing = new Q(),
    axis = new V(0, 0, 1)
  const frame = new T.Euler()
  const angle = (q, yaw, pitch, roll) => q.setFromEuler(frame.set(pitch, yaw, roll, 'YXZ'))
  let last,
    was = false,
    blend = -10,
    lastTime = 0,
    oldFlight = false
  function place(g) {
    const l = g.moon,
      a = g.action,
      t = a?.t || 0,
      id = a?.id,
      f = g.field
    const x = f?.ox || 0,
      y = f?.oy || 0,
      z = f?.oz || 0,
      h = (f?.elevation || 0) + g.loft
    root.visible = !!g.lunar && !f?.down
    if (!root.visible) {
      was = false
      blend = -10
      return
    }
    const board = !!l.flight
    if (g.time < lastTime) {
      was = false
      blend = -10
    }
    if (was && (last !== a || oldFlight !== board)) {
      blend = g.time
      for (const b of halves) {
        b.start.copy(b.mesh.position).add(b.center)
        b.orientation.copy(b.mesh.quaternion)
      }
    }
    const link =
      was && g.time >= lastTime
        ? 1 - S(0, id === 'f' || (!a?.ride && oldFlight) ? 0.164 : 0.084, g.time - blend)
        : 0
    lastTime = g.time
    oldFlight = board
    last = a
    base.set(g.x, h, g.z)
    const q = l.disc || a?.disc
    let merge = 0,
      scale = 1,
      hot = 0,
      returning = 0
    // Plane normal faces the broadside camera. At full extension the edge sits under the boots.
    if (id === 'r') {
      const rise = S(0.49, 0.79, t),
        chase = S(0.86, 1.924, t),
        union = S(4.797, 5.39, t)
      const size = S(5.27, 6.64, t),
        fall = clamp((t - 8) / (impact - 8)) ** 3
      const fold = S(10.61, 11.79, t)
      const spin = 10 * rise + 12 * chase + 4 * (1 - cos((t - 2) * 3)) * (1 - union)
      merge = span(t, 0.03, 0.29, 12.46, 12.9)
      scale = 1 + size * (15 / radius - 1) * (1 - fold)
      hot = 0.35 * rise + span(t, 5.07, 5.38, 5.6, 6.4) * 0.65 + span(t, 8, 10.32, 10.39, 10.74)
      if (t < 1.97) {
        center.copy(base)
        center.y += 1.57 + rise * (2.13 * (1 - chase) + 4.15 * sin(PI * chase))
        center.x += sin(a.dir) * 0.92
        center.z += cos(a.dir) * 0.92
        angle(rotation, a.dir, 0.42, spin * rise)
        returning = 1 - rise
      } else if (t < 5.4) {
        center.copy(base)
        center.y += lerp(1.41, -0.664 * scale, union)
        center.x += sin(a.stage) * 0.83 * sin(PI * union)
        center.z += cos(a.stage) * 0.83 * sin(PI * union)
        angle(rotation, a.dir, 0.28 * (1 - union), spin * (1 - union))
      } else {
        const drop = S(impact, 11.03, t)
        center.set(
          -8.1 * (1 - fall) + 6.4 * drop,
          24.14 + (f?.elevation || 0) + 1.24 * S(7.43, 8.14, t) - 10.24 * fall - 11.2 * drop,
          -0.52,
        )
        center.applyAxisAngle(local.set(0, 1, 0), a.stage)
        center.lerp(target.copy(base).add(offset.set(0, -0.664 * scale, 0)), 1 - size)
        center.lerp(target.copy(base).add(offset.set(-1.13, 3.42, 0.36)), fold)
        angle(rotation, a.stage, 0.08 * sin(PI * size), -fall * PI * 1.53 - drop * 2.6 - 6.3 * fold)
        returning = S(11.85, 12.263, t)
      }
    } else if (q) {
      merge = 1
      center.set(q.x - x, q.y - y, q.z - z)
      angle(rotation, q.a.dir, 1.24 + 0.21 * sin(g.time * 5), 17 * (g.time - q.at))
      if (q.back) returning = S(0.298, 0.437, g.time - q.back)
      else if (a?.disc) {
        returning = S(0.327, 0.424, t)
        merge = 1 - S(0.591, 0.828, t)
      } else returning = 1 - S(0, 0.056, g.time - q.at)
      hot = 0.47
    } else if (board || id === 'dive') {
      const roll = boardRoll(g)
      center.copy(base)
      center.y -= 0.063
      if (id === 'dash' && a.ride) {
        const d = sin(roll) * 0.95
        center.x += d * cos(g.yaw)
        center.z -= d * sin(g.yaw)
        center.y += 0.95 * (1 - cos(roll))
      }
      angle(rotation, g.yaw, -PI / 2, 0)
      rotation.premultiply(swing.setFromAxisAngle(local.set(sin(g.yaw), 0, cos(g.yaw)), roll))
      const leap = id === 'f' ? S(0.128, 0.331, t) : id === 'dive' ? 1 - S(0.148, 0.417, t) : 1
      returning = 1 - leap
      merge = id === 'f' ? S(0, 0.144, t) : id === 'dive' ? 1 - S(0.587, 0.849, t) : 1
      scale = 1 + 0.45 * leap
      hot = 0.17 + 0.23 * l.thrust
    } else {
      returning = 1
      merge = 1 - S(0, 0.235, g.time - l.returning)
      if (!merge)
        merge =
          id === 'q'
            ? S(0.022, 0.169, t)
            : id === 'e'
              ? span(t, 1.218, 1.375, 1.6, 1.86)
              : id === 'd'
                ? span(t, 0.02, 0.174, 0.38, 0.584)
                : 0
    }
    mat.uniforms.heat.value = 0.61 * hot + (0.09 * l.momentum) / 100
    const lead = id === 'd' || (id === 'e' && t > 1.225) ? 1 : 0
    const leadHand = hands[lead]
    leadHand.getWorldQuaternion(closed).multiply(swing.setFromAxisAngle(axis, -PI * 0.5))
    joint.set(0, -grip, 0).applyQuaternion(closed).add(leadHand.getWorldPosition(palm))
    center.lerp(joint, returning)
    rotation.slerp(closed, returning)
    for (let j = 0; j < 2; j++) {
      const b = halves[j],
        mesh = b.mesh,
        index = j ^ l.swapped,
        hand = hands[index]
      const original = j ^ (a?.swapFrom ?? l.swapped)
      const sign = original ? -1 : 1
      const free = a ? freed(a, original) : 0
      b.free = free
      hand.getWorldQuaternion(handQ).multiply(swing.setFromAxisAngle(axis, -PI * 0.5))
      mesh.position.set(0, -grip, 0).applyQuaternion(handQ).add(hand.getWorldPosition(palm))
      mesh.quaternion.copy(handQ)
      if (free) {
        // The other hilt arcs over the shoulder while the cutting edge travels
        // out and back. At the apex both blades are fully free of the sockets.
        const exchange = id === 'c' || id === 'relay'
        const lob = exchange && original === (id === 'c' ? 1 : 0)
        const u = lob ? -0.52 : id === 'e' ? 2.06 : min(id === 'c' ? 6.29 : 7, g.distance)
        const dir = a.dir,
          side = sign * sin(PI * free) * (exchange && t > 0.302 ? -1 : 1) * (lob ? 0.65 : 1.49)
        target.set(
          g.x + sin(dir) * u + cos(dir) * side,
          h + (lob ? 2.34 : 1.04 - g.loft * 0.65) + sin(PI * free) * 0.69,
          g.z + cos(dir) * u - sin(dir) * side,
        )
        mesh.position.lerp(target, free)
        mesh.quaternion
          .slerp(angle(swing, dir, sign * 0.9, 0), free)
          .multiply(swing.setFromAxisAngle(axis, sign * tau * free))
      }
      if (merge) {
        mesh.position.lerp(center, merge)
        swing.copy(rotation)
        if (index !== lead) swing.multiply(handQ.setFromAxisAngle(axis, PI))
        mesh.quaternion.slerp(swing, merge)
      }
      if (id === 'r' && t >= 1.89 && t <= 5.4) {
        const w = span(t, 1.89, 2.209, 4.797, 5.39)
        const cycle = (t - 2) / 0.57
        const u = clamp(cycle - original, 0, 5)
        const plunge = sin(PI * clamp(((u % 2) - 0.28) / 0.82)) ** 2
        scale = 1 + w * 0.95
        const range = (1 - plunge) * (6.4 + sin(4 * t + j))
        target
          .set(
            sign * range,
            1 + (0.93 - 0.49 * cos(5 * t + j)) * (1 - plunge) * 10,
            (1 - plunge) * (-2.3 + 3 * sin(3 * t + j * PI)),
          )
          .applyAxisAngle(local.set(0, 1, 0), a.stage)
        mesh.position.lerp(target, w)
        mesh.quaternion.multiply(swing.setFromAxisAngle(axis, sign * w * tau * (t - 1.89) * 1.53))
      }
      if (a?.recall && t < 0.153) {
        const d = a.recall
        const recall = 1 - S(0, 0.153, t)
        mesh.position.lerp(target.set(d.x - x, d.y - y, d.z - z), recall)
        angle(swing, d.a.dir, 1.24 + 0.21 * sin(g.time * 5), 17 * (g.time - d.at))
        if (index) swing.multiply(handQ.setFromAxisAngle(axis, PI))
        mesh.quaternion.slerp(swing, recall)
      }
      if (link) {
        mesh.position.lerp(target.copy(b.start).sub(offset.set(x, y, z)), link)
        mesh.quaternion.slerp(b.orientation, link)
      }
      mesh.scale.setScalar(scale)
      // Trails consume this same local frame. Vesperport translates its
      // opaque and effects parents together after choosing a target.
      mesh.updateMatrix()
      b.center.set(x, y, z)
      b.tip.set(0.553, 0.028, 0).applyMatrix4(mesh.matrix)
      b.tail.set(-0.61, 0.028, 0).applyMatrix4(mesh.matrix)
      b.edge.set(0, radius, 0).applyMatrix4(mesh.matrix)
    }
    was = true
  }
  return {
    root,
    halves,
    place,
    dispose() {
      root.removeFromParent()
      shape.dispose()
      mat.dispose()
    },
  }
}
