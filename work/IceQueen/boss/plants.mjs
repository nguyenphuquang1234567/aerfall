// Offline contact pass. Work in the cast frame so a turn around a toe,
// a planted sole and a jump are independent of where the fight started.
import * as T from 'three'
import { queenScale } from '../../../src/ice/ascent.js'
import {
  palaceSteps,
  solsticeSteps,
  mirrorSteps,
  mirrorX,
  mirrorYaw,
  mirrorZ,
  toeDepth,
  fistDepth,
} from '../../../src/ice/polar.js'
import { phrase } from './phrase.mjs'

const deg = Math.PI / 180
const { round, sin, cos, max } = Math
const vec = () => new T.Vector3()
const quat = () => new T.Quaternion()

// Yaw in the cast frame and heel rise about the ball. In the pirouette
// the boot turns with the dancer only after she rises onto demi-pointe.
const ice = {
  palace: [
    phrase([
      [0, 6, 0],
      [1.67, 6, 0],
      [1.8, 6, 4],
      [1.95, 6, 15],
    ]),
    phrase([
      [7.76, -27, 14],
      [7.89, -27, 0],
      [8.12, -27, 0],
      [8.33, -27, 20],
    ]),
    () => [0, 0],
  ],
  solstice: [
    phrase([
      [0, 15, 0],
      [2.34, 15, 0],
      [2.53, 15, 26],
    ]),
    phrase([
      [2.96, -7, 3],
      [3.07, -7, 0],
      [3.42, -7, 0],
      [3.62, -7, 29],
    ]),
    phrase([
      [4.03, -25, 4],
      [4.14, -25, 0],
      [4.23, -25, 0],
      [4.45, 0, 22],
      [4.71, 34, 24],
      [4.93, 117, 32],
      [5.09, 204, 28],
      [5.16, 240, 33],
    ]),
    phrase([
      [5.72, 362, 5],
      [5.87, 362, 0],
      [6.02, 362, 0],
      [6.22, 362, 20],
    ]),
    phrase([
      [19.36, 0, 20],
      [19.56, 0, 0],
    ]),
  ],
}

export function fitContacts({ id, move, fps, bones, b, body, frames, position, maxTurn }) {
  const glass = id === 'palace',
    steps = glass ? palaceSteps : solsticeSteps
  const skin = body.geometry.attributes.skinIndex
  const shoe = { Left: [], Right: [] }
  for (let j = 0; j < skin.count; j++) {
    const match = bones[skin.getX(j)].name.match(/(Left|Right)(Foot|ToeBase)$/)
    if (match) shoe[match[1]].push(j)
  }
  const floor = steps.map(([side, start, end, at], j) => ({
    joint: b[side + 'ToeBase'],
    side,
    first: round(fps * start),
    last: round(fps * end),
    at: round(fps * at),
    angles: ice[id][j],
  }))
  const wall = glass
    ? mirrorSteps.map((m) => {
        const yaw = -m.side * mirrorYaw
        const normal = vec().set(sin(yaw), 0, cos(yaw))
        const boot = m.joint.endsWith('ToeBase')
        const target = vec().set(m.side * mirrorX, m.height, mirrorZ)
        return {
          joint: b[m.joint],
          normal,
          first: Math.floor(m.at * fps),
          last: Math.ceil((m.at + m.hold) * fps),
          side: m.joint.startsWith('Left') ? 'Left' : 'Right',
          anchor: target.addScaledVector(normal, boot ? toeDepth : fistDepth),
          angles: boot ? () => [180 + yaw / deg, -90] : null,
        }
      })
    : []
  const contacts = [...floor, ...wall].sort((a, b) => a.first - b.first)
  // Solve from the rest orientation of the shoe, not the long axis of
  // Foot. That bone runs diagonally from ankle to toe even when flat.
  for (const side of ['Left', 'Right']) {
    const joint = b[side + 'Foot'],
      k = bones.indexOf(joint)
    const rest = quat().setFromRotationMatrix(body.skeleton.boneInverses[k].clone().invert())
    const locked = Array(frames.length).fill(false)
    for (const c of contacts) {
      if (c.side !== side || !c.angles) continue
      for (let i = max(0, c.first - 14); i <= Math.min(frames.length - 1, c.last + 14); i++) {
        position(i)
        const [yaw, pitch] = c.angles(i / fps)
        const desired = quat()
          .setFromEuler(new T.Euler(pitch * deg, yaw * deg, 0, 'YXZ'))
          .multiply(rest)
        const local = joint.parent.getWorldQuaternion(quat()).invert().multiply(desired)
        const distance = max(0, c.first - i, i - c.last)
        locked[i] = distance === 0
        frames[i][k].q.slerp(local, 1 - T.MathUtils.smoothstep(distance, 0, 14)).normalize()
      }
    }
    // Carry the approach and release out from a fixed contact, keeping
    // the exact orientation of every loaded foot through compression.
    for (const sign of [-1, 1]) {
      let active = false
      for (let i = sign === 1 ? 0 : frames.length - 1; i >= 0 && i < frames.length; i += sign) {
        if (locked[i]) {
          active = true
          continue
        }
        if (!active) continue
        const q = frames[i][k].q,
          prev = frames[i - sign][k].q
        const angle = prev.angleTo(q)
        if (angle > maxTurn) q.slerp(prev, 1 - maxTurn / angle)
      }
    }
  }

  const hip = bones.indexOf(b.Hips),
    root = bones.indexOf(b.Root)
  const v = vec()
  const pelvis = frames.map((row, i) => {
    position(i)
    return b.Hips.getWorldPosition(vec())
  })
  function place(i, target) {
    const row = frames[i]
    const shift = target.clone().sub(pelvis[i]).applyQuaternion(row[root].q.clone().invert())
    row[hip].p.add(shift.divideScalar(queenScale))
    pelvis[i].copy(target)
  }
  function sole(side) {
    let y = Infinity
    for (const j of shoe[side])
      y = Math.min(y, body.getVertexPosition(j, v).applyMatrix4(body.matrixWorld).y)
    return y
  }
  for (const c of contacts) {
    const ground = !c.anchor
    if (ground) {
      position(c.at)
      c.anchor = c.joint.getWorldPosition(vec())
      if (c.first > 0) c.anchor.set(move.side(c.first / fps), 0, move.front(c.first / fps))
    }
    for (let i = c.first; i <= c.last; i++) {
      position(i)
      const delta = c.anchor.clone().sub(c.joint.getWorldPosition(v))
      if (ground) {
        delta.y = -sole(c.side)
        const free = sole(c.side === 'Left' ? 'Right' : 'Left') + delta.y
        if (free < -0.001) throw Error(id + ' free shoe through ice at ' + i / fps + ' by ' + -free)
      }
      place(i, pelvis[i].clone().add(delta))
    }
  }
  // A single arc between supports. The horizontal tangent is still
  // moving into the wall at contact. Braking happens IN the loaded leg.
  function leap(from, to, apex, bow, carry) {
    const n = to - from
    for (let i = from + 1; i < to; i++) {
      const phase = (i - from) / n
      // Spread the launch impulse over three samples, including when
      // the shoulder is still rotating in the opposite direction.
      const u = phase * (1 - 0.76 * (1 - phase) ** (n / 2.3))
      const parabola = 4 * u * (1 - u)
      const point = pelvis[from].clone().lerp(pelvis[to], u + u * (1 - u) * (2 * u - 1) * (1 - carry))
      point.y = T.MathUtils.lerp(pelvis[from].y, pelvis[to].y, u) + parabola * apex
      point.z += parabola * bow
      place(i, point)
    }
  }
  const arcs = glass
    ? [
        [1.85, 0.64, 0.72],
        [1.29, 1.94, 0.66],
        [1.47, 1.87, 0.76],
        [1.55, 1.7, 0.7],
        [1.39, 0.57, 0.91],
      ]
    : [
        [0.233, -0.035, 0.68],
        [0.296, 0.038, 0.65],
        [0.614, 0.07, 0.74],
      ]
  arcs.forEach((arc, j) => leap(contacts[j].last, contacts[j + 1].first, ...arc))
  // As the elbow pulls back, brake the leap for a few frames. The
  // final thrust accelerates out of the coil without a second windup.
  const strikes = wall.filter((c) => !c.angles)
  // The distance along the punch comes from the leap until the elbow
  // opens. Accelerate through the last four frames of extension, then
  // lock to the glass. Fit the same path between keys during export.
  const extension = 4
  function guideFist(strike, delta, remaining) {
    const { normal } = strike
    const gap = -delta.dot(normal)
    if (remaining === extension) strike.startGap = gap
    const u = remaining / extension
    const target = u >= 1 ? gap : strike.startGap * u * (1 + 0.16 * (1 - u))
    delta.addScaledVector(normal, target)
  }
  for (const c of strikes) {
    const first = c.side === 'Right'
    const { normal } = c
    const load = phrase([
      // Frames before contact, distance from pane, height relative to mark.
      [-30, first ? 3.45 : 6.3, 0.42],
      [-22, first ? 2.65 : 4.42, -0.08],
      [-17, first ? 2.49 : 3.35, -0.27],
      [-11, first ? 2.52 : 3.3, -0.31],
      [-8, first ? 2.44 : 3.2, -0.32],
      [-6, first ? 2.23 : 2.98, -0.34],
      [-4, first ? 1.92 : 2.49, -0.365],
      [0, pelvis[c.first].clone().sub(c.anchor).dot(normal), pelvis[c.first].y - c.anchor.y],
      [2, 0.66, -0.32],
    ])
    for (let j = -31; j < 0; j++) {
      const i = c.first + j
      position(i)
      const point = pelvis[i].clone()
      const [distance, height] = load(j)
      const weight = T.MathUtils.smoothstep(j, -32, -17)
      const to = c.anchor.clone().sub(point)
      point.addScaledVector(normal, weight * (distance + to.dot(normal)))
      point.y += weight * (to.y + height)
      // Keep the tip on the pane normal only as the fist leaves guard.
      const guide = c.anchor.clone().sub(c.joint.getWorldPosition(v)).sub(point).add(pelvis[i])
      guideFist(c, guide, -j)
      point.addScaledVector(guide, T.MathUtils.smoothstep(j, -29, -9))
      place(i, point)
    }
  }
  // Join the jump to the high casting path and return to idle without
  // re-solving height from whichever of the two boots happens to be lower.
  function join(from, to) {
    const n = to - from
    const a = pelvis[from],
      b = pelvis[to]
    const v0 = a
      .clone()
      .sub(pelvis[from - 1])
      .multiplyScalar(n)
    const v1 = pelvis[to + 1].clone().sub(b).multiplyScalar(n)
    for (let i = from + 1; i < to; i++) {
      const u = (i - from) / n
      const point = a
        .clone()
        .lerp(b, u * u * (3 - 2 * u))
        .addScaledVector(v0, u * (1 - u) ** 2)
        .addScaledVector(v1, -u * u * (1 - u))
      place(i, point)
    }
  }
  const exit = floor.at(-2).last,
    land = floor.at(-1)
  join(exit, exit + 17)
  join(land.first - 17, land.first)
  for (let i = land.last + 1; i < frames.length; i++) {
    position(i)
    const shift = land.anchor.clone().sub(land.joint.getWorldPosition(v))
    shift.multiplyScalar(1 - T.MathUtils.smoothstep(i - land.last, 0, 20))
    shift.y = -Math.min(sole('Left'), sole('Right'))
    place(i, pelvis[i].clone().add(shift))
  }

  // A linear translation and a chain of spherical rotations don't
  // interpolate along the same path. Resolve the intermediate times
  // on the translation track alone, keeping the 60 Hz limb samples.
  return function pin(doc, clip) {
    const sampler = clip
      .listChannels()
      .find((ch) => ch.getTargetNode().getName() === b.Hips.name && ch.getTargetPath() === 'translation')
      .getSampler()
    const times = [],
      points = []
    for (let i = 0; i < frames.length; i++) {
      const contact = contacts.find((c) => i >= c.first && i < c.last)
      const approach = strikes.find((c) => i >= c.first - 6 && i < c.first)
      const divisions = contact || approach ? 4 : 1
      for (let k = 0; k < divisions; k++) {
        const u = k / divisions,
          t = (i + u) / fps
        const p = frames[i][hip].p.clone()
        const blend =
          T.MathUtils.smoothstep(t, 0, 0.21) - T.MathUtils.smoothstep(t, move.length - 0.65, move.length)
        if (u) p.lerp(frames[i + 1][hip].p, u)
        if (blend > 0 && (u || blend < 1)) {
          position(i, u, blend)
          const delta = vec()
          if (blend < 1) {
            // Fit the boot to the lake after the blend into the idle stance.
            delta.y = -Math.min(sole('Left'), sole('Right'))
          } else if (approach) {
            delta.copy(approach.anchor).sub(approach.joint.getWorldPosition(v))
            guideFist(approach, delta, approach.first - i - u)
          } else {
            delta.copy(contact.anchor).sub(contact.joint.getWorldPosition(v))
            if (floor.includes(contact)) delta.y = -sole(contact.side)
          }
          p.add(
            delta.applyQuaternion(b.Root.quaternion.clone().invert()).divideScalar(queenScale * blend),
          )
        }
        times.push(t)
        points.push(p.x, p.y, p.z)
      }
    }
    const input = doc.createAccessor().setType('SCALAR').setBuffer(doc.getRoot().listBuffers()[0])
    sampler.setInput(input.setArray(Float32Array.from(times)))
    sampler.getOutput().setArray(Float32Array.from(points))
  }
}
