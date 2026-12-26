import * as T from 'three'
import { forge, steel, grip, radius, footplate } from './blade.js'
import { boardRoll } from './pose.js'
import { breaks, orbit, impact, exchange, wheel, lunarMoves } from './moves.js'
import { clamp, lerp, smooth as S } from '../combat.js'
const { sin, cos, PI, max, min } = Math
const V = T.Vector3,
  Q = T.Quaternion
const tau = 2 * PI
const span = (t, a, b, c, d) => S(a, b, t) * (1 - S(c, d, t))
// Hand indices refer to the start of the throw, even after the swap.
const flightPath = (id, j) => (j === (id === 'c' ? 1 : 0) ? exchange.high : exchange.low)
function freed(a, j) {
  const t = a.t
  if (a.id === 'e') {
    if (j) return span(t, orbit.release[1], breaks[0] - 0.014, breaks[1] + 0.01, orbit.catch)
    return t < orbit.lock ? S(orbit.release[0], breaks[2] - 0.014, t) : 0
  }
  if (a.id === 'c' || a.id === 'relay') {
    const path = flightPath(a.id, j)
    return span(t, path.release, path.out, path.back, path.catch)
  }
  return 0
}
export function fingerWeight(g, j, hinge = false) {
  const a = g.action,
    l = g.moon
  if (l.disc) return l.disc.back ? S(0.345, 0.445, g.time - l.disc.back) : 0.06
  if (hinge) {
    if (a?.recall && a.t < 0.153) return S(0.117, 0.153, a.t)
    if (j && g.time - l.returning < 0.235) return S(0.171, 0.235, g.time - l.returning)
    if (a?.id === 'f') return 1 - (j ? S(0.01, 0.06, a.t) : S(0.098, 0.154, a.t))
    if (a?.id === 'dive') return j ? S(0.739, 0.862, a.t) : S(0.393, 0.475, a.t)
  }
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
  if (a.id === 'c' || a.id === 'relay' || (a.id === 'd' && !j)) {
    const start = a.id === 'd' ? wheel.release : flightPath(a.id, j).release
    const end = a.id === 'd' ? wheel.catch : flightPath(a.id, 1 - j).catch
    return 1 - span(a.t, start - 0.022, start + 0.035, end - 0.041, end + 0.022)
  }
  if (a.id === 'q') return 1 - S(j ? 0.04 : 0.168, j ? 0.14 : 0.24, a.t)
  if (a.id === 'e') {
    const start = orbit.release[j]
    const end = j ? orbit.catch : orbit.recover
    return 1 - span(a.t, start - 0.023, start + 0.022, end - 0.044, end + 0.012)
  }
  return 1
}
// Keep the same arc as the hand turns through 180 degrees. Recomputing
// the shortest arc every frame can reverse a moving blade halfway through.
function movingArc() {
  const prev = new Q(),
    delta = new Q(),
    v = new V()
  let previous = null
  return (from, to, t, token) => {
    if (t <= 0 || t >= 1) {
      previous = null
      return t >= 1 ? from.copy(to) : from
    }
    delta.copy(from).invert().multiply(to).normalize()
    if ((previous === token ? prev.dot(delta) : delta.w) < 0)
      delta.set(-delta.x, -delta.y, -delta.z, -delta.w)
    previous = token
    prev.copy(delta)
    v.set(delta.x, delta.y, delta.z)
    const angle = 2 * Math.atan2(v.length(), delta.w)
    return from.multiply(delta.setFromAxisAngle(v.normalize(), angle * t)).normalize()
  }
}
// Both bodies remain in scene space. Never clone a blade on throw or swap a prop on catch.
export function moonRig(scene, hands, carrier) {
  const tread = carrier ? footplate() : null
  const shape = forge(),
    primary = steel(),
    secondary = steel()
  // Only the casting hand catches the light before release.
  secondary.uniforms.heat = primary.uniforms.heat
  secondary.uniforms.light = primary.uniforms.light
  const root = new T.Group()
  root.name = 'Xích Nguyệt'
  scene.add(root)
  const halves = [0, 1].map((i) => {
    const mesh = new T.Mesh(shape, i ? secondary : primary)
    mesh.name = i ? 'Lunar • waning' : 'Lunar • waxing'
    mesh.frustumCulled = false
    root.add(mesh)
    let plate
    if (tread) {
      plate = new T.Mesh(tread, primary)
      plate.name = 'Waltz • footplate'
      plate.position.set(-0.124, grip, 0.024)
      plate.visible = false
      mesh.add(plate)
    }
    return {
      plate,
      mesh,
      edge: new V(),
      tip: new V(),
      tail: new V(),
      center: new V(),
      start: new V(),
      orientation: new Q(),
      free: 0,
      pass: movingArc(),
      handoff: movingArc(),
      released: false,
      duration: 0,
      fromScale: 1,
      fromBoard: false,
      tilt: 0,
      priorTilt: 0,
      dock: movingArc(),
    }
  })
  const releaseArc = movingArc()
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
  const alongGrip = new V(1, 0, 0)
  const out = new V(),
    leading = new V(),
    advance = new V(),
    across = new V()
  const stance = new Q()
  const frame = new T.Euler()
  const angle = (q, yaw, pitch, roll) => q.setFromEuler(frame.set(pitch, yaw, roll, 'YXZ'))
  let last,
    was = false,
    blend = -10,
    lastTime = 0,
    carryDisc = false,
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
    if (!was) {
      carryDisc = false
      for (const half of halves) half.duration = half.priorTilt = 0
    }
    if (was && (last !== a || oldFlight !== board)) {
      blend = g.time
      carryDisc =
        carrier && id === 'f' && last?.id === 'e' && last.t >= orbit.lock && last.t <= orbit.split
      for (const b of halves) {
        b.start.copy(b.mesh.position)
        b.orientation.copy(b.mesh.quaternion)
        if (carrier) {
          // Carry only loose blades across a cancel. Anchor their starting
          // positions to the rider so a dash cannot pull steel through her.
          b.start.sub(base)
          b.fromBoard = oldFlight && !board
          b.priorTilt = b.released ? 0 : b.tilt
          const keep = (board && oldFlight) || id === 'dive' || l.disc || a?.recall || a?.disc
          b.duration = !keep && b.released ? (b.fromBoard ? 0.152 : 0.13) : 0
          if (carryDisc) b.duration = 0
          else if (last?.id === 'e' && id === 'f' && b.released) b.duration = 0.085
          b.fromScale = b.mesh.scale.x
        } else b.start.add(b.center)
      }
    }
    const link =
      !carrier && was && g.time >= lastTime
        ? 1 - S(0, id === 'f' || (!a?.ride && oldFlight) ? 0.164 : 0.084, g.time - blend)
        : 0
    lastTime = g.time
    oldFlight = board
    last = a
    base.set(g.x, h, g.z)
    if (carrier) {
      carrier.getWorldQuaternion(stance)
      advance.set(0, 0, 1).applyQuaternion(stance)
      across.set(1, 0, 0).applyQuaternion(stance)
    }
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
        center.y +=
          1.57 + rise * (2.13 * (1 - chase) + 4.15 * sin(PI * chase)) + (carrier ? 1.38 * chase : 0)
        center.x += sin(a.dir) * 0.92
        center.z += cos(a.dir) * 0.92
        angle(rotation, a.dir, 0.42, spin * rise)
        returning = 1 - rise
      } else if (t < 5.4) {
        center.copy(base)
        center.y += lerp(1.41, -0.664 * scale, union)
        center.x += sin(a.stage) * 0.83 * sin(PI * union)
        center.z += cos(a.stage) * 0.83 * sin(PI * union)
        if (carrier) {
          center.y += 1.54 * (1 - union) - 0.47 * sin(PI * union)
          center.x += sin(a.stage) * (1 - union) * (0.92 + 1.37 * union)
          center.z += cos(a.stage) * (1 - union) * (0.92 + 1.37 * union)
        }
        angle(
          rotation,
          a.dir,
          (carrier ? 0.42 : 0.28) * (1 - union),
          carrier ? lerp(spin, 4 * tau, union) : spin * (1 - union),
        )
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
        if (carrier) {
          // The saddle tracks both feet through expansion. After takeoff
          // the plane of the wheel clears the falling rider before folding.
          const leave = S(9.54, 10.19, t)
          center.lerp(target.copy(base).add(offset.set(0, -0.664 * scale - 0.008, 0)), 1 - leave)
          // Seat the middle of the sharpened arc, not the open latch, in
          // the floor at the damage marker. Keep the rider clear on exit.
          const seat = span(t, 10.02, impact, impact + 0.13, 11.04)
          const gap = span(t, 9.46, 9.97, 11.8, 12.16) * 1.86 - 0.64 * seat
          center.x += sin(a.stage) * gap
          center.z += cos(a.stage) * gap
          // At full scale the forged bevel sits 13.2 cm inside the nominal
          // radius and the hub is 14 cm above that nominal contact height.
          center.y -= (0.298 + (f?.elevation || 0)) * seat
          angle(rotation, a.stage, 0, -fall * leave * tau - drop * 2.6 - 6.3 * fold)
        }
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
      if (carrier && a?.disc) {
        // An upward throw can put the catch directly overhead. Bank it
        // towards the outstretched hand before the rider reaches the disc.
        const approach = span(t, 0.17, 0.34, 0.35, 0.424)
        center.addScaledVector(advance, approach * 1.28)
      }
      hot = 0.47
    } else if (board || id === 'dive') {
      const roll = boardRoll(g)
      center.copy(base)
      center.y -= carrier ? 0.096 : 0.063
      if (id === 'dash' && a.ride) {
        const d = sin(roll) * 0.95
        center.x += d * cos(g.yaw)
        center.z -= d * sin(g.yaw)
        center.y += 0.95 * (1 - cos(roll))
      }
      angle(rotation, g.yaw, -PI / 2, 0)
      rotation.premultiply(swing.setFromAxisAngle(local.set(sin(g.yaw), 0, cos(g.yaw)), roll))
      if (carrier) {
        carrier
          .getWorldPosition(center)
          .addScaledVector(local.set(0, 1, 0).applyQuaternion(stance), -0.096)
        rotation.copy(stance).multiply(swing.setFromAxisAngle(alongGrip, -PI / 2))
      }
      const leap =
        id === 'f' ? S(0.128, 0.331, t) : id === 'dive' ? 1 - S(0.148, carrier ? 0.47 : 0.417, t) : 1
      returning = 1 - leap
      merge = id === 'f' ? S(0, 0.144, t) : id === 'dive' ? 1 - S(0.587, 0.849, t) : 1
      if (carryDisc) {
        // E already closed the two jaws. Carry them to the feet as a
        // single wheel without a second trip through both hand sockets.
        const wheel = halves[l.swapped]
        const seat = S(0, 0.319, t)
        center.lerp(target.copy(base).add(wheel.start), 1 - seat)
        center.addScaledVector(advance, 1.36 * sin(PI * seat))
        center.y -= 0.56 * sin(PI * seat)
        rotation.slerp(wheel.orientation, 1 - S(0.018, 0.194, t))
        merge = 1
        returning = 0
      }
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
              ? span(t, breaks[3] + 0.014, orbit.lock, orbit.split, orbit.recover)
              : id === 'd'
                ? span(t, wheel.release, wheel.lock, wheel.split, wheel.catch)
                : 0
    }
    primary.uniforms.heat.value = 0.61 * hot + (0.09 * l.momentum) / 100
    // The edge heats just before the nearest contact on the action clock.
    let delta = 1
    if (a && !board && id !== 'dive' && !(id === 'r' && t > 5.3)) {
      const hits = g.moves?.[id]?.hit
      if (hits) for (const hit of hits) if (Math.abs(t - hit) < Math.abs(delta)) delta = t - hit
    }
    const glint = primary.uniforms.glint.value
    glint.set(
      S(-0.128, 0.084, delta),
      span(delta, -0.142, -0.028, 0.011, 0.16),
      id === 'r' ? span(t, impact - 0.26, impact, impact + 0.047, impact + 0.57) : 0,
    )
    secondary.uniforms.glint.value.copy(glint)
    if (id === 'c' || id === 'relay') {
      // Only the cutting blade flashes on contact. Pick up the returning
      // edge at each catch, in the order the hands receive them.
      for (let i = 0; i < 2; i++) {
        const path = flightPath(id, i)
        const reflection = halves[i ^ (a.swapFrom ?? l.swapped)].mesh.material.uniforms.glint.value
        const dt = t - path.catch
        if (path === exchange.high || dt > -0.1)
          reflection.set(S(-0.089, 0.037, dt), 0.69 * span(dt, -0.089, -0.01, 0.008, 0.054), 0)
      }
    } else if (id === 'e') {
      for (let i = 0; i < 2; i++) {
        const reflection = halves[i ^ l.swapped].mesh.material.uniforms.glint.value
        const start = orbit.release[i]
        const load = span(t, start - 0.078, start, start + 0.018, start + 0.099)
        const cast = span(
          t,
          start,
          start + 0.068,
          i ? breaks[1] : breaks[3],
          i ? orbit.catch : orbit.lock,
        )
        const latch = span(t, orbit.lock - 0.098, orbit.lock, orbit.lock + 0.019, orbit.drive)
        const cut = S(orbit.drive, breaks[4] - 0.056, t)
        reflection.y *= max(cast, cut)
        if (load * 0.72 > reflection.y) reflection.set(S(start - 0.078, start + 0.099, t), load * 0.72, 0)
        if (latch > reflection.y) reflection.set(S(orbit.lock - 0.098, orbit.drive, t), latch, 0)
      }
    }
    // Reflected moonlight travels from the two latches towards the saddle.
    primary.uniforms.light.value.set(
      id === 'r' ? span(t, 5.14, 6.34, 10.6, 11.77) : 0,
      id === 'r' ? 1 - S(6.65, 8.12, t) : board ? (5 - l.flight) * 7.1 : 0,
      board ? S(0.25, 0.41, 5 - l.flight) : 0,
    )
    const lead = id === 'd' || id === 'e' ? 1 : 0
    const leadHand = hands[lead]
    leadHand.getWorldQuaternion(closed).multiply(swing.setFromAxisAngle(axis, -PI * 0.5))
    // The handle is the hinge. Turn the disc across the end of the
    // forearm before docking the second half, keeping the grip invariant.
    const drive = id === 'e' ? span(t, orbit.drive, breaks[4], 1.547, 1.628) : 0
    const tilt = carrier ? (lead ? 1 : -1) * (1.59 + 0.63 * drive) * merge : 0
    if (carrier) {
      leading.set(0, 1, 0).applyQuaternion(closed)
      closed.multiply(swing.setFromAxisAngle(alongGrip, tilt))
    }
    joint.set(0, -grip, 0).applyQuaternion(closed).add(leadHand.getWorldPosition(palm))
    center.lerp(joint, returning)
    if (carrier) releaseArc(rotation, closed, returning, a || l)
    else rotation.slerp(closed, returning)
    if (carrier && returning > 0 && returning < 1) {
      const release = sin(PI * returning)
      center.addScaledVector(leading, release * (board || id === 'dive' ? 1.03 : 0.68))
      if (board || id === 'dive') {
        center.addScaledVector(advance, 1.34 * release)
        if (board) center.addScaledVector(across, -0.54 * release)
        center.y -= (id === 'dive' ? 1.34 : 0.41) * release
        if (board) {
          const normal = local.set(0, 0, 1).applyQuaternion(rotation)
          const floor = (f?.elevation || 0) + 0.04
          center.y = max(center.y, floor + scale * (radius * Math.hypot(normal.x, normal.z) + 0.065))
        }
      }
    }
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
      if (carrier) {
        out.set(0, 1, 0).applyQuaternion(handQ)
        // On a cancel the held half can unwind on its axle while the
        // guard returns. Do not pull its handle away from the glove.
        b.tilt = index === lead ? tilt : 0
        if (b.priorTilt) b.tilt += b.priorTilt * (1 - S(0, 0.092, g.time - blend)) * (1 - merge)
        handQ.multiply(swing.setFromAxisAngle(alongGrip, b.tilt))
      }
      mesh.position.set(0, -grip, 0).applyQuaternion(handQ).add(hand.getWorldPosition(palm))
      mesh.quaternion.copy(handQ)
      if (free && id === 'e') {
        // A single bank around the far shoulder of the target. Pin a point
        // on the sharpened rim at both contacts, not the empty hub. The
        // first cut climbs and the second scoops underneath on the way back.
        const first = index ? 0 : 2
        const u = clamp((t - breaks[first]) / (breaks[first + 1] - breaks[first]))
        const hook = sin(PI * u)
        const d = f?.enemies && !f.target ? 2.16 : clamp(g.distance, 1.42, 3.4)
        const bank = index ? lerp(0.95, -1.1, u) : lerp(-2.1, -0.3, u)
        angle(swing, a.dir + 0.61, 0.37 - 0.24 * hook, bank)
        const rim = local.set(0, 0.589, 0).applyQuaternion(swing)
        const depth = d + hook * (index ? 1.15 : 0.92)
        const side = -hook * (index ? 1.15 : 1.6)
        target
          .set(
            g.x + sin(a.dir) * depth + cos(a.dir) * side,
            h + 1.34 - 0.72 * g.loft + (index ? 1.21 : -0.26) * hook - 0.23 * u,
            g.z + cos(a.dir) * depth - sin(a.dir) * side,
          )
          .sub(rim.multiplyScalar(1 - 0.69 * hook))
        target.y = max(target.y, (f?.elevation || 0) + 0.71)
        const lift = sin(PI * free)
        mesh.position.lerp(target, free)
        if (carrier) mesh.position.addScaledVector(out, 0.47 * lift)
        mesh.position.y += 0.36 * lift
        b.pass(mesh.quaternion, swing, free, a)
      } else if (free) {
        // Keep the two silhouettes on separate arcs. The high crescent
        // crosses behind the shoulders while the striking edge sweeps the
        // target. Bank through the turn instead of spinning on each leg.
        const path = flightPath(id, original)
        const high = path === exchange.high
        const mid = high ? exchange.swap + 0.037 : lunarMoves[id].hit[0]
        // Match lateral velocity through contact despite the longer return.
        const leg = t < mid ? mid - path.release : path.catch - mid
        const u = (t - mid) / leg
        const speed = leg * (high ? 5.8 : 7.2)
        const sweep = u * (speed + (3 - 2 * speed) * Math.abs(u) + (speed - 2) * u * u)
        const arc = sin(PI * free)
        const side = sign * sweep * (high ? 1.26 : 1.46)
        // Align the bevel with the target at contact.
        const pitch = sign * (high ? -0.36 : 0.76)
        const depth = high ? -0.16 : min(id === 'c' ? 6.29 : 7, g.distance) - sin(pitch) * 0.612 * free
        const dir = a.dir
        target.set(
          g.x + sin(dir) * depth + cos(dir) * side,
          h + (high ? 2.03 : 1.04 - g.loft * 0.65),
          g.z + cos(dir) * depth - sin(dir) * side,
        )
        // Slide the grip out along the forearm before sending it sideways.
        const travel = free * S(0, 0.28, free)
        mesh.position.lerp(target, travel)
        if (carrier) {
          const peel = 1 - S(0.094, 0.59, free)
          mesh.position.addScaledVector(out, arc * 0.89 * peel)
          mesh.position.addScaledVector(across, (index ? 1 : -1) * arc * (0.57 - 0.4 * peel))
        }
        mesh.position.y += arc * (high ? 0.27 : 0.18)
        angle(swing, dir, pitch, sign * sweep * (high ? 1.15 : 1.47 * sweep * sweep))
        b.pass(mesh.quaternion, swing, free, a)
      }
      if (merge) {
        const dock =
          carrier && index !== lead && id !== 'e' && id !== 'd' ? S(0.152, 0.873, merge) : merge
        mesh.position.lerp(center, dock)
        if (carrier && index !== lead && merge < 1) {
          const arc = sin(PI * merge)
          let split, clearance
          if (id === 'e') {
            mesh.position.addScaledVector(advance, 0.44 * arc)
            if (t > breaks[4]) mesh.position.addScaledVector(out, 1.27 * arc * (1 - merge))
            else mesh.position.addScaledVector(leading, arc * 0.57)
            mesh.position.y += 0.48 * arc
            split = S(0.16, 0.5, merge)
            clearance = t < breaks[4] ? 1.21 : 0.95
          } else {
            const around = id === 'd' ? arc : sin(PI * S(0.163, 0.737, merge))
            mesh.position
              .addScaledVector(out, arc * (1 - dock) * 1.24)
              .addScaledVector(leading, arc * dock * 1.23)
              .addScaledVector(advance, around * 1.16)
            mesh.position.y += 0.74 * around
            split = S(0.22, 0.67, merge)
            clearance = 1.07
          }
          // Approach along the hub normal and align the bevels before contact.
          const normal = local.set(0, 0, lead ? -1 : 1).applyQuaternion(rotation)
          const gap = mesh.position.dot(normal) - center.dot(normal)
          mesh.position.addScaledVector(normal, split * max(0, clearance * arc - gap))
        }
        swing.copy(rotation)
        if (index !== lead) swing.multiply(handQ.setFromAxisAngle(axis, PI))
        if (carrier)
          b.dock(
            mesh.quaternion,
            swing,
            index === lead || id === 'e' || id === 'd' ? dock : S(0.143, 0.748, merge),
            a || l,
          )
        else mesh.quaternion.slerp(swing, dock)
      }
      if (id === 'r' && t >= 1.89 && t <= 5.4) {
        const w = span(t, 1.89, 2.209, 4.797, 5.39)
        const cycle = (t - 2) / 0.57
        const u = clamp(cycle - original, 0, 5)
        const pass = clamp(((u % 2) - 0.28) / 0.82)
        const plunge = sin(PI * pass) ** 2
        scale = 1 + w * 0.95 + (carrier ? S(5.27, 6.64, t) * (15 / radius - 1) : 0)
        // Cut through the target instead of retracing the downward path.
        const sweep = carrier ? sin(tau * pass) * sin(PI * pass) : 0
        const range = (1 - plunge) * (6.4 + sin(4 * t + j)) + 4.22 * sweep
        target
          .set(
            sign * range,
            1 + (0.93 - 0.49 * cos(5 * t + j)) * (1 - plunge) * 10,
            (1 - plunge) * (-2.3 + 3 * sin(3 * t + j * PI)),
          )
          .applyAxisAngle(local.set(0, 1, 0), a.stage)
        if (carrier) {
          // Make the hunting arcs pass in front of the rider on the way down.
          target.x += sin(a.stage) * (1 - plunge) * 6.8
          target.z += cos(a.stage) * (1 - plunge) * 6.8
        }
        mesh.position.lerp(target, w)
        // Wind to an integer number of revolutions, so the opposed jaws
        // are parallel before the last few centimetres of travel.
        let turns = w * (t - 1.89) * 1.53
        if (carrier) {
          const join = S(4.796, 5.232, t)
          turns = lerp((t - 1.89) * 1.53 * S(1.89, 2.209, t), 5, join)
          local.set(0, 0, 1).applyQuaternion(rotation)
          mesh.position.addScaledVector(local, sign * 0.98 * sin(PI * w))
        }
        mesh.quaternion.multiply(swing.setFromAxisAngle(axis, sign * tau * turns))
      }
      if (a?.recall && t < 0.153) {
        const d = a.recall
        const recall = 1 - S(0, 0.153, t)
        mesh.position.lerp(target.set(d.x - x, d.y - y, d.z - z), recall)
        angle(swing, d.a.dir, 1.24 + 0.21 * sin(g.time * 5), 17 * (g.time - d.at))
        if (carrier) {
          const arc = sin(PI * recall)
          mesh.position
            .addScaledVector(out, arc * 0.85)
            .addScaledVector(across, (index ? 1 : -1) * arc * 0.75)
          // Open on the seam first, then peel away towards the palms.
          local.set(0, 1, 0).applyQuaternion(swing)
          const w = S(0.43, 0.867, recall)
          const distance = mesh.position.dot(local) - target.dot(local)
          mesh.position.addScaledVector(local, w * max(0, 0.6 * arc - distance))
          local.set(0, 0, 1).applyQuaternion(swing)
          mesh.position.addScaledVector(local, (index ? 1 : -1) * 0.41 * sin(PI * S(0.47, 0.902, recall)))
        }
        if (index) swing.multiply(handQ.setFromAxisAngle(axis, PI))
        if (carrier) b.pass(mesh.quaternion, swing, S(0.085, 0.573, recall), a)
        else mesh.quaternion.slerp(swing, recall)
        if (carrier) {
          // Pass the open side over the glove before seating the handle.
          // A lateral catch otherwise drags the tip through the fingers.
          local.set(1, 0, 0).applyQuaternion(mesh.quaternion)
          const lateral = Math.abs(palm.dot(local) - mesh.position.dot(local))
          local.set(0, 1, 0).applyQuaternion(mesh.quaternion)
          const clearance = grip - 0.48 * S(0.069, 0.353, lateral)
          const inside = palm.dot(local) - mesh.position.dot(local) - clearance
          mesh.position.addScaledVector(local, max(0, inside) * (1 - S(0.113, 0.226, recall)))
          const n = local.set(0, 0, 1).applyQuaternion(mesh.quaternion)
          mesh.position.y = max(
            mesh.position.y,
            (f?.elevation || 0) + 0.064 + radius * Math.hypot(n.x, n.z),
          )
        }
      }
      if (link) {
        mesh.position.lerp(target.copy(b.start).sub(offset.set(x, y, z)), link)
        mesh.quaternion.slerp(b.orientation, link)
      }
      let size = scale
      b.released = board || free > 0.007 || (merge > 0.01 && index !== lead)
      if (carrier && b.duration && g.time - blend < b.duration) {
        const u = (g.time - blend) / b.duration
        const w = 1 - S(0, 1, u)
        mesh.position.lerp(target.copy(b.start).add(base), w)
        const arc = sin(PI * w)
        if (b.fromBoard) {
          // Peel each cutting edge out of its own half of the board first.
          local.set(0, 1, 0).applyQuaternion(b.orientation)
          const start = Math.atan2(local.x, local.z)
          const end = Math.atan2(across.x, across.z) + (index ? 0 : PI)
          const delta = end - start
          const direction = start + Math.atan2(sin(delta), cos(delta)) * S(0, 0.81, u)
          mesh.position.addScaledVector(local.set(sin(direction), 0, cos(direction)), arc * 1.34)
          mesh.position.y -= (id === 'e' ? 0.6 : 0.44) * arc
        } else {
          const leave = sin(PI * S(0, 0.77, u))
          mesh.position.y += 1.18 * leave
          mesh.position.addScaledVector(advance, leave * 0.86)
        }
        mesh.position.addScaledVector(out, sin(PI * S(0.19, 1, u)) * (b.fromBoard ? 0.52 : 1.06))
        b.handoff(mesh.quaternion, b.orientation, 1 - S(b.fromBoard ? 0.25 : 0, 0.74, u), a || l)
        size = lerp(scale, b.fromScale, w)
      }
      mesh.scale.setScalar(size)
      if (b.plate) {
        const weight = board
          ? id === 'f'
            ? S(0.267, 0.352, t)
            : 1
          : id === 'dive'
            ? 1 - S(0.034, 0.146, t)
            : 0
        b.plate.visible = weight > 0
        b.plate.scale.set(1, weight, weight)
      }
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
      tread?.dispose()
      primary.dispose()
      secondary.dispose()
    },
  }
}
