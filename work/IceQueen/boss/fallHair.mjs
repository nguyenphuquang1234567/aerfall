// Bake free hair in lake space. The chain roots are actually children of
// Spine2, so a filter on their local keys would lift the hair when the
// shoulders hit the ice, long after the crown has come to rest.
import { Vector3, Quaternion, Matrix4, MathUtils } from 'three'
import { polishPose } from './bake.mjs'
import { sever, headDrop, bounce } from '../../../src/ice/ending.js'

const { cos, sin, exp, sqrt, max, min } = Math
const { smoothstep, lerp, clamp } = MathUtils
const v = (...args) => new Vector3(...args)
const q = () => new Quaternion()
const up = v(0, 1, 0)
const across = v(1, 0, 0)
const point = (o) => o.getWorldPosition(v())
const turn = (o) => o.getWorldQuaternion(q())
function frame(tangent, width) {
  const normal = v().crossVectors(width, tangent).normalize()
  return q().setFromRotationMatrix(
    new Matrix4().makeBasis(v().crossVectors(tangent, normal), tangent, normal),
  )
}

export function fallingHair(b, centre, fps) {
  const origin = b.Head.worldToLocal(centre.clone())
  const rootBind = turn(b.Head).invert()
  const names = [...Array.from({ length: 7 }, (_, j) => 'Hair' + j), 'LeftLock', 'RightLock']
  const strands = names.map((name, j) => {
    const front = j >= 7
    const spread = front ? (j === 7 ? 1 : -1) : (j - 3) / 3
    const bones = Array.from({ length: front ? 3 : 5 }, (_, i) => b[name + (i + 1)])
    const rest = bones.map(point)
    // The sculpted ends turn back on themselves. Aim the last joint
    // through the tips to keep their curl.
    rest.push(
      front ? v(spread * 0.103, 1.212, 0.132) : v(0.367 * spread, 0.86, -0.334 + 0.119 * spread ** 2),
    )
    const links = bones.map((bone, i) => {
      const restAxis = rest[i + 1].clone().sub(rest[i])
      const length = restAxis.length()
      restAxis.normalize()
      return {
        bone,
        length,
        restAxis,
        bind: turn(bone),
        flat: frame(restAxis, across).invert(),
        axis: restAxis.clone(),
        velocity: v(),
      }
    })
    return { front, spread, j, links, base: rest[0].sub(centre) }
  })
  const prev = centre.clone(),
    prevQ = q()
  const dt = 1 / (4 * fps)
  const poses = [],
    parents = []
  function advance(t) {
    const world = []
    parents.push(turn(b.Spine2).invert())
    poses.push(world)
    const center = b.Head.localToWorld(origin.clone())
    const rotation = turn(b.Head).multiply(rootBind)
    for (let k = 1; k <= 4; k++) {
      const time = t - (4 - k) * dt
      const centerNow = prev.clone().lerp(center, k / 4),
        r = prevQ.clone().slerp(rotation, k / 4)
      for (const { front, spread, j, links, base } of strands) {
        const pivot = base.clone().applyQuaternion(r).add(centerNow)
        let parent = pivot
        if (k === 4) links[0].bone.position.copy(links[0].bone.parent.worldToLocal(pivot.clone()))
        for (const [i, link] of links.entries()) {
          const { axis: dir, velocity, length, restAxis } = link
          const u = (i + 1) / links.length
          const delay = 0.026 * sin(2.35 * j) + 0.059 * u
          const free = smoothstep(time, sever - 0.08 + delay, sever + 0.26 + delay)
          const gust = front
            ? 0
            : smoothstep(time, 0.19 + 0.072 * u, 0.5 + 0.046 * u) * (1 - smoothstep(time, 1.07, 1.29))
          const drop = smoothstep(
            time,
            headDrop - 0.298 + delay - 0.112 * u,
            headDrop - 0.018 + delay - 0.08 * u,
          )
          const settle = smoothstep(time, bounce - 0.14 + delay, 2.54 + delay * 3)
          const natural = restAxis.clone().applyQuaternion(r)
          const trail = smoothstep(time, sever + 0.26 + delay, headDrop - 0.16 + delay)
          const sweep = front
            ? v(-0.84 + 0.25 * spread, -0.98, 0.65)
            : v(-0.66 + 0.4 * spread + 0.95 * trail, -0.96 + 0.38 * trail, -0.66 - 0.52 * trail)
          const axis = natural
            .clone()
            .lerp(sweep.normalize(), free * (0.64 + 0.27 * u))
            .normalize()
          // The recoil draws the train behind the shoulders as they open.
          axis
            .lerp(
              v(
                0.37 * spread + 0.12 * free,
                -0.75 + 0.38 * free + 0.19 * sin(9 * time - 3 * u + spread),
                -1,
              ).normalize(),
              gust * 0.92,
            )
            .normalize()
          // As the tips brush the ice they spread into a fan. Slide under
          // the turning crown, with a different bend radius on each side.
          const skid = 1 - smoothstep(time, headDrop + delay, 2.13 + 1.95 * delay)
          // Friction catches the tips after the bulk of the hair has
          // stopped. One last bend unwinds from the roots to the ends.
          const drag =
            smoothstep(time, bounce + 0.19 * u, 2.06 + 0.22 * u) *
            (1 - smoothstep(time, 2.11 + 0.18 * u, 2.62 + 0.44 * u + delay))
          const swing = (0.44 + 0.13 * sin(j * 2.7)) * skid - u * drag * (0.12 + 0.11 * sin(j * 1.71))
          const theta = front
            ? -0.96 + 0.37 * spread + 0.38 * u + 0.31 * skid
            : 0.02 + 0.67 * spread + 0.17 * sin(4.6 * u + j * 0.92) + swing
          const tangent = v(sin(theta), 0, (front ? 1 : -1) * cos(theta))
          const cushion = 0.056 * exp(-(((time - headDrop + 0.011) / 0.055) ** 2))
          const height = (front ? 0.013 : 0.018 + 0.013 * (1 - u) + 0.008 * sin(2.14 * j) ** 2) + cushion
          const slope = clamp((height - parent.y) / length, front ? -0.94 : -0.75 + 0.52 * u, 0.2)
          const guide = tangent
            .clone()
            .multiplyScalar(sqrt(1 - slope * slope))
            .addScaledVector(up, slope)
          axis.lerp(guide, drop).normalize()
          // Integrate angular velocity, then remove its radial component.
          const stiffness = lerp(1130, 490, u) * (1 + drop * 0.63 + settle)
          const damping = (1.26 + settle * 0.7) * sqrt(stiffness)
          velocity.addScaledVector(axis.clone().sub(dir), dt * stiffness)
          velocity.y -= ((dt * 9.81) / length) * free
          velocity.multiplyScalar(exp(-damping * dt))
          dir.addScaledVector(velocity, dt).normalize()
          const limit = clamp((height - parent.y) / length, -1, 0.96)
          if (dir.y < limit) {
            dir.y = 0
            dir.lerp(tangent, 0.12).setLength(sqrt(1 - limit * limit))
            dir.y = limit
            velocity.y = max(0, velocity.y)
            velocity.multiplyScalar(0.89)
          }
          velocity.addScaledVector(dir, -velocity.dot(dir))
          const p = parent.clone().addScaledVector(dir, length)
          if (k === 4) {
            const basis = r
              .clone()
              .slerp(q(), smoothstep(time, sever + 0.14 + delay, headDrop + 0.21 + delay))
            const twist = q()
              .setFromUnitVectors(restAxis.clone().applyQuaternion(basis), dir)
              .multiply(basis)
            const lay = frame(dir, front ? across : v(-tangent.z, 0, tangent.x)).multiply(link.flat)
            const unfold = smoothstep(time, headDrop - 0.27 + delay, 1.93 + delay * 2)
            twist.slerp(lay, unfold * (front ? 0.66 : min(1, 0.3 + 1.72 * u)))
            world.push({ q: twist.multiply(link.bind), p })
          }
          parent = p
        }
      }
    }
    prev.copy(center)
    prevQ.copy(rotation)
  }
  // Filter in the same frame as gravity. The nine root positions
  // stay exactly on their sockets during the bounce.
  function finish(frames, bones) {
    const hair = strands.flatMap((s) => s.links.map((l) => l.bone))
    polishPose(hair, poses, 1.62, () => true, 0, true)
    const indices = hair.map((o) => bones.indexOf(o))
    const parent = hair.map((o) => hair.indexOf(o.parent))
    for (const [i, row] of poses.entries()) {
      for (const [j, sample] of row.entries()) {
        const base = parent[j] < 0 ? parents[i] : row[parent[j]].q.clone().invert()
        frames[i][indices[j]].q.copy(base).multiply(sample.q).normalize()
      }
    }
  }
  return { advance, finish }
}
