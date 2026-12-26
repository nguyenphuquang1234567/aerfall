import { Vector3 as V, Quaternion as Q, Euler, Matrix4 } from 'three'
import { clamp, lerp, smooth, turn } from '../combat.js'
import { moonChannels } from './pose.js'
import { ground, aerial, lunarMoves } from './moves.js'

const { PI, sin, cos, sqrt, acos, max, exp } = Math
const rad = PI / 180
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1),
  down = new V(0, -1, 0)
const rates = [900, 790, 480, 465, 450, 200]

// All coordinates below are in the neutral, unbanked character frame.
// Move the parent first. A twist of the palm must never steer the elbow.
export function moonBody(nodes) {
  const hips = nodes.Hips,
    spine = [nodes.Spine02, nodes.Spine01, nodes.Spine]
  const bind = (bone, axis) => new Q().setFromUnitVectors(bone.axis, axis).multiply(bone.rest)
  const sides = ['Right', 'Left'].map((name, j) => {
    const s = j ? 1 : -1,
      along = new V(s, 0, 0)
    const arm = nodes[name + 'Arm'],
      fore = nodes[name + 'ForeArm'],
      hand = nodes[name + 'Hand']
    const thigh = nodes[name + 'UpLeg'],
      shin = nodes[name + 'Leg'],
      foot = nodes[name + 'Foot']
    return {
      s,
      arm,
      fore,
      hand,
      thigh,
      shin,
      foot,
      at: 27 + 6 * j,
      upper: bind(arm, along),
      lower: bind(fore, along),
      femur: bind(thigh, down),
      tibia: bind(shin, down),
      a: shin.basePos.length() * 0.01,
      b: foot.basePos.length() * 0.01,
      ankle: new V(),
      hip: new V(),
      toe: 0,
    }
  })
  const euler = new Euler(),
    frame = new Q(),
    parent = new Q(),
    rotation = new Q(),
    torso = new Q()
  const matrix = new Matrix4(),
    aim = new V(),
    lateral = new V(),
    front = new V()
  const cur = new Float32Array(moonChannels)
  // Tuck the advancing boot during the weight transfer. Keep the trailing
  // heel up during a lunge, then roll it down into the recovery.
  const step = (t, start, end) => sin(PI * clamp((t - start) / (end - start))) ** 2
  function world(bone, rest) {
    bone.quaternion
      .copy(bone.parent.getWorldQuaternion(parent).invert())
      .multiply(frame)
      .multiply(rest)
      .normalize()
    bone.updateWorldMatrix(false, false)
  }
  function arm({ s, at: i, arm, fore, hand, upper, lower }) {
    frame
      .copy(torso)
      .multiply(rotation.setFromAxisAngle(Y, -s * cur[i] * rad))
      .multiply(rotation.setFromAxisAngle(Z, s * cur[i + 1] * rad))
      .multiply(rotation.setFromAxisAngle(X, -cur[i + 2] * rad))
    world(arm, upper)
    frame
      .multiply(rotation.setFromAxisAngle(Y, -s * cur[i + 3] * rad))
      .multiply(rotation.setFromAxisAngle(X, -cur[i + 4] * rad))
    world(fore, lower)
    frame.multiply(rotation.setFromAxisAngle(Y, -s * cur[i + 5] * rad))
    world(hand, hand.rest)
  }
  function leg({ s, thigh, shin, foot, hip, ankle, femur, tibia, a, b, toe }) {
    aim.subVectors(ankle, hip)
    const d = clamp(aim.length(), Math.abs(a - b) + 0.001, a + b - 0.001)
    aim.normalize()
    // A common plane for both links keeps the kneecap tracking the toe,
    // even when the pelvis turns in the opposite direction.
    lateral.crossVectors(front.set(s * 0.26, 0, 1), aim).normalize()
    front.crossVectors(aim, lateral)
    frame.setFromRotationMatrix(matrix.makeBasis(lateral, aim.negate(), front))
    const alpha = acos(clamp((d * d + a * a - b * b) / (2 * a * d), -1, 1))
    const beta = acos(clamp((d * d + b * b - a * a) / (2 * b * d), -1, 1))
    frame.multiply(rotation.setFromAxisAngle(X, -alpha))
    world(thigh, femur)
    frame.multiply(rotation.setFromAxisAngle(X, alpha + beta))
    world(shin, tibia)
    frame.setFromEuler(euler.set(toe, s * 0.21, 0, 'YXZ'))
    world(foot, foot.rest)
  }
  let then = -1,
    spin = 0,
    last,
    gait = 0
  function solve(g, p, dt, run = 0) {
    const a = g.action,
      id = a?.id,
      t = a?.t || 0
    const planted = ground.includes(id)
    const striking = planted || aerial.includes(id)
    const move = striking && lunarMoves[id]
    const first = then < 0 || then > g.time || g.time - then > 0.18
    then = g.time
    const track = (i, target, rate, k = 32) => {
      if (first) cur[i] = target
      else cur[i] += clamp((target - cur[i]) * (1 - exp(-dt * k)), -dt * rate, dt * rate)
      return cur[i]
    }
    // Blend authored coordinates, never the final leg rotations. A short
    // follow-through carries momentum across a cancel or a change of stance.
    if (first) {
      gait = run
      cur.set(p)
    }
    gait = lerp(gait, run, 1 - exp(-dt * 26))
    const phase = (g.gait.phase - 0.32) * 2 * PI
    const transfer =
      id === 'a'
        ? step(t, 0.024, 0.16)
        : id === 'b'
          ? step(t, 0.034, 0.19)
          : id === 'c'
            ? step(t, 0.059, 0.224)
            : id === 'd'
              ? step(t, 0.137, move.hit[0] - 0.01)
              : id === 'rise'
                ? step(t, 0.12, 0.249)
                : id === 'q'
                  ? step(t, 0.074, 0.263)
                  : id === 'dash'
                    ? step(t, 0.02, 0.352)
                    : 0
    const rightStep = track(21, id === 'b' || id === 'rise' ? 0 : transfer, 13, 48)
    const leftStep = track(22, id === 'b' || id === 'rise' ? transfer : 0, 13, 48)
    const board = g.moon.flight
      ? id === 'f'
        ? smooth(0.24, 0.427, t)
        : 1
      : id === 'dive'
        ? 1 - smooth(0.026, 0.15, t)
        : 0
    const rim = id === 'r' ? smooth(6.13, 6.57, t) * (1 - smooth(9.34, 9.8, t)) : 0
    const air = (1 - board) * (1 - rim)
    // Extend the knees as the joined blade passes back across the leading leg.
    const liftLegs = id === 'e' ? 1 - smooth(1.18, 1.4, t) : 1
    const tuck = track(19, clamp(p[19] + liftLegs * 0.16 * smooth(0.08, 0.5, g.loft)) * air, 7, 26) * air
    const bend = track(1, lerp(p[1] * (striking ? 0.89 : 0.74), 14, gait), striking ? 612 : 388)
    const twist = track(
      2,
      lerp(p[2] * (striking ? 0.94 : 0.77), 9 * sin(phase), gait),
      striking ? 1060 : 714,
    )
    const bank = track(3, lerp(p[3] * 0.68, -4 * cos(phase), gait), 394)
    const shift = track(20, lerp(p[20] * 0.74, 0.02 * cos(phase), gait), striking ? 1.95 : 1.12)
    const stride = track(
      4,
      lerp(lerp(p[4] * 0.73, 0.105, rim), 0.322, board),
      planted ? 4.12 : 2.78,
      planted ? 52 : 24,
    )
    const width = track(5, lerp(lerp(lerp(p[5] * 0.89, 0.13, rim), 0.18, board), 0.12, gait), 1.1)
    const drop = track(
      0,
      lerp(p[0] * 0.76, -0.092 - 0.034 * sin(2 * phase), gait),
      striking ? 2.81 : 1.55,
      striking ? 48 : 32,
    )
    // Transfer the pelvis over the planted boot before the palm arrives.
    // Keep this travel inside the IK solve, separate from gameplay reach.
    const contact = move ? move.hit[0] : 0
    const lunge =
      planted && id !== 'd'
        ? -0.064 * step(t, 0, contact - 0.045) +
          0.113 * smooth(contact - 0.125, contact, t) * (1 - smooth(contact + 0.033, move.cancel, t))
        : 0
    const lean = track(24, lunge, 2.85, 54)
    const belt = track(25, twist, 850, 23)
    const target = p[18] * rad
    // Keep the authored direction through multi-turn attacks. Only unwrap
    // the residual heading at the boundary between two actions.
    if (first) spin = target
    else {
      if (last !== a) spin = turn(target, spin, 1)
      spin += clamp(target - spin, -dt * 40, dt * 40)
    }
    last = a
    p[18] = spin / rad
    hips.position.copy(hips.basePos)
    hips.position.x += shift * 100
    hips.position.y += drop * 100
    hips.position.z += lean * 100
    const lead = striking ? (twist - belt) * 0.21 : 0
    hips.quaternion.setFromAxisAngle(Y, (twist * 0.34 + lead) * rad)
    for (const n of spine)
      n.quaternion.setFromEuler(euler.set((bend * rad) / 3, twist * rad * 0.22, (bank * rad) / 3, 'YXZ'))
    nodes.neck.quaternion.setFromEuler(
      euler.set(-bend * rad * 0.52, -twist * rad * 0.63, -bank * rad * 0.42, 'YXZ'),
    )
    nodes.Spine.getWorldQuaternion(torso)
    const rightOpening = 12 * smooth(22, 55, cur[33]) * (1 - smooth(8, 38, p[27]))
    const leftOpening = 12 * smooth(22, 55, cur[27]) * (1 - smooth(8, 38, p[33]))
    let lower = 0
    for (const side of sides) {
      const { s, at, hip, ankle, a, b } = side
      // On a cancel the hand finishing its cut needs a clear lane before
      // the other blade can come forwards into guard.
      const open = s === 1 ? leftOpening : rightOpening
      for (let i = 0; i < 6; i++) {
        const sway = i === 0 ? s * 10 * sin(phase) * gait - open : 0
        track(at + i, p[at + i] + sway, striking && !i ? 1250 : rates[i], 49)
      }
      arm(side)
      side.thigh.getWorldPosition(hip)
      const forward = s > 0,
        swing = phase + (forward ? 0 : PI)
      const lift = max(0, -sin(swing)) ** 1.58
      const stepping = (forward ? leftStep : rightStep) * air * (1 - tuck)
      side.toe = lerp(tuck * (forward ? 0.25 : 0.58) + stepping * 0.29, 0.53 * lift, gait)
      ankle.set(
        s * width,
        (forward ? 0.165 : 0.155) +
          lerp(tuck * (forward ? 0.248 : 0.106) + 0.123 * stepping, 0.243 * lift, gait),
        lerp(
          s * stride - (forward ? 0.04 : 0.065) + tuck * (forward ? 0.064 : -0.236),
          0.323 * cos(swing) - 0.056,
          gait,
        ),
      )
      // Keep both soles reachable. Leave a little bend for the knee so a
      // near-straight leg never snaps as the working foot takes the load.
      const dz = hip.z - ankle.z,
        dx = hip.x - ankle.x
      const room = sqrt(max(0.01, (a + b - 0.012) ** 2 - dx * dx - dz * dz))
      lower = max(lower, hip.y - ankle.y - room)
    }
    hips.position.y -= lower * 100
    for (const side of sides) {
      side.hip.y -= lower
      leg(side)
    }
  }
  solve.reset = () => {
    then = -1
  }
  return solve
}
