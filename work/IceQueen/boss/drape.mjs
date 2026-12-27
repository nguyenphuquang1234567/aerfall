// Fixed-step, world-space secondary animation for the flight. Skinning
// stays on the original rig. Only the bake runs these constraints.
import * as T from 'three'
import { billow, cuff, followThrough } from './silk.mjs'
const { sin, cos, PI, max, min, exp, abs } = Math
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const q = () => new T.Quaternion()
const point = (o) => o.getWorldPosition(v())
const quat = (o) => o.getWorldQuaternion(q())
const dir = (a, b) => b.clone().sub(a)
function tilt(bone, parent, x, y, z) {
  const r = q().setFromEuler(new T.Euler(x, y, z, 'YXZ'))
  const p = quat(bone.parent).invert().multiply(quat(parent))
  bone.quaternion.premultiply(p.clone().multiply(r).multiply(p.invert())).normalize()
}
function limit(axis, target, angle) {
  const swing = q().setFromUnitVectors(axis.clone().normalize(), target.clone().normalize())
  const a = 2 * Math.acos(min(1, abs(swing.w)))
  return a > angle ? q().slerp(swing, angle / a) : swing
}
function repel(x, a, b, r) {
  const ab = dir(a, b)
  const u = min(1, max(0, dir(a, x).dot(ab) / max(0.00001, ab.lengthSq())))
  const pivot = a.clone().addScaledVector(ab, u)
  if (x.distanceToSquared(pivot) < r * r) x.copy(dir(pivot, x).setLength(r).add(pivot))
}

export function drape({
  b,
  bones,
  frames,
  scene,
  fps,
  traverse,
  advance,
  elevation,
  polish,
  gust,
  winter = false,
}) {
  const rods = [],
    hem = [],
    locks = [],
    changed = new Set()
  // All strips have a pinned first point. The light lining responds
  // before the heavier embroidered border catches up.
  function strip(name, kind, id, count) {
    const list = []
    for (let i = 1; i <= count; i++) {
      const joint = b[name + i]
      if (!joint) break
      changed.add(joint)
      list.push(joint)
    }
    const r = {
      kind,
      id,
      list,
      pts: [],
      rest: [],
      length: [],
      old: [],
      // The two outer sheets have less support. The locks between
      // them have different inertia and stagger their follow-through.
      edge: kind === 'hair' ? abs(id - 3) / 3 : 0,
      density: kind === 'hair' ? 1 + 0.22 * cos(id * 2.39) + 0.09 * sin(id * 1.15) : 1,
      n: list.length,
      flowing: !!gust && (kind === 'hair' || kind === 'sleeve'),
      sleeve: kind === 'sleeve',
      hair: kind === 'hair',
      panel: kind === 'panel',
      front: kind === 'fringe',
    }
    rods.push(r)
    return r
  }
  for (let i = 0; i < 7; i++) locks.push(strip('Hair' + i, 'hair', i, 5))
  for (let i = 0; i < 12; i++) hem.push(strip('Skirt' + String(i).padStart(2, '0'), 'panel', i, 5))
  for (const side of ['Left', 'Right']) {
    strip(side + 'Lock', 'fringe', side === 'Left' ? 1 : -1, 3)
    strip(side + 'Sleeve', 'sleeve', side === 'Left' ? 1 : -1, 4)
    changed.add(b[side + 'Drape1'])
  }
  function prepare(r, spin) {
    const { id: i, list, n } = r
    const root = quat(b.Root),
      inverse = root.clone().invert()
    if (r.panel) {
      const a = (PI * i) / 6,
        x = sin(a),
        z = cos(a)
      const left = dir(point(b.LeftUpLeg), point(b.LeftLeg)).applyQuaternion(inverse)
      const right = dir(point(b.RightUpLeg), point(b.RightLeg)).applyQuaternion(inverse)
      const flex = max(left.z, right.z) / 0.56
      const near = (x >= 0 ? left.z : right.z) / 0.56
      // Open the pleat over the rising thigh and keep the rear train
      // away from the tucked foot. The waist itself stays pinned.
      const fan = 0.052 + 0.143 * spin + 0.18 * flex
      const lift = 0.58 * flex + 0.42 * near
      tilt(
        list[0],
        b.Root,
        -z * (z > 0 ? 0.067 + 0.88 * lift + 0.092 * spin : fan + 0.11),
        -0.025 * spin,
        x * (fan + 0.019),
      )
      if (n === 5) tilt(list[1], b.Root, -min(z, 0) * (0.14 + 0.14 * spin), 0, x * spin * 0.055)
    }
    const rest = list.map(point)
    const tail = dir(rest[n - 2], rest[n - 1]).setLength(
      r.hair ? 0.145 : r.sleeve ? 0.12 : r.front ? 0.089 : 0.116,
    )
    rest.push(rest.at(-1).clone().add(tail))
    r.base = rest.map((p) => p.clone())
    r.rest = rest
    for (let k = n; k > 0; k--) r.length[k] = rest[k].distanceTo(rest[k - 1])
    if (r.sleeve) {
      // The long point falls below the cuff even as the forearm rises.
      for (let k = 1; k <= n; k++) {
        const cloth = dir(r.base[k - 1], r.base[k]).normalize()
        const out = v(0.61 * i, -0.91, -0.49).applyQuaternion(root)
        out.y = -0.94
        const target = cloth.lerp(out.normalize(), 0.52 + (0.34 * k) / n)
        rest[k].copy(rest[k - 1]).add(target.setLength(r.length[k]))
      }
    }
    if (!r.pts.length) {
      r.pts = rest.map((p) => p.clone())
      r.old = rest.map((p) => p.clone())
    }
    r.pts[0].copy(rest[0])
  }
  function advancePoints(r, t, dt, spin, wind, facing) {
    const { id, n, pts, old, rest } = r
    for (let i = 1; i <= n; i++) {
      if (r.panel && i === 1) {
        old[i].copy(pts[i])
        pts[i].copy(rest[i])
        continue
      }
      const u = i / n
      const mass = r.panel ? 1.21 : r.sleeve ? 0.84 : r.front ? 0.74 : r.density
      const drag = (r.front ? 16 : r.panel ? 18.9 : r.hair ? 15.4 - 5.25 * u : 17.3) / Math.sqrt(mass)
      const stiffness = r.hair
        ? (122 - 31 * r.edge) / (mass * (0.16 + 0.99 * u * u))
        : (r.panel ? 386 : r.front ? 372 : 312) / (mass * (0.26 + 0.83 * u))
      const vel = dir(old[i], pts[i]).multiplyScalar(exp(-dt * drag))
      const acc = dir(pts[i], rest[i]).multiplyScalar(r.flowing ? stiffness * 1.28 : stiffness)
      const wake = 0.57 + 0.35 * sin(id * 2.9 + 5.71 * t - u * 2.37)
      acc.addScaledVector(wind, (r.flowing ? 0.43 : 1) * wake * (r.front ? 0.25 : r.hair ? 0.61 : 1))
      acc.y += (r.panel ? -5.2 : r.sleeve ? -6.1 : -3.1) + u * (spin * 16 + 2.5 * sin(t * 4.22 - id - u))
      if (r.hair) {
        // Air travels along the lock. Change the wake with height and
        // distance from the nape so the ends can fold back on themselves.
        const flow = t - u * (0.19 + 0.15 * mass + 0.077 * r.edge)
        const gust = sin(7.8 * flow + id * 0.94) + 0.48 * sin(12.6 * flow + id * 2.14)
        const side = cos(6.57 * flow - id * 1.22) + 0.63 * sin(10.5 * flow + id * 0.41)
        const draft = v(side * 12, 7 * gust - 7.4, -4.8 - 5.4 * gust).applyQuaternion(facing)
        acc.addScaledVector(draft, u * (0.55 + 0.37 * r.edge + 0.27 * spin))
      }
      old[i].copy(pts[i])
      pts[i].add(vel).addScaledVector(acc, dt * dt)
    }
  }
  function seam(a, b, strength) {
    for (let i = 2; i <= min(a.n, b.n); i++) {
      const reach = a.rest[i].distanceTo(b.rest[i])
      const ab = dir(a.pts[i], b.pts[i])
      // Cloth has a sewn edge. Hair can separate, overlap and slide.
      const slack = a.hair ? reach * (0.14 + (0.37 * i) / a.n) : 0
      const difference = ab.length() - reach
      const f = Math.sign(difference) * max(0, abs(difference) - slack) * strength * 0.5
      ab.setLength(f)
      a.pts[i].add(ab)
      b.pts[i].sub(ab)
    }
  }
  function solve(r, shields, arms) {
    const { pts, rest, length, n } = r
    // Clamp each section against its posed direction. A back lock can
    // billow past its neighbour but cannot roll over the crown.
    for (let k = r.panel ? 2 : 1; k <= n; k++) {
      const u = k / n,
        radius = r.panel ? (0.103 * r.n) / 5 : r.sleeve ? 0.071 : r.hair ? 0.079 : 0.049
      if (r.hair || r.front || r.sleeve) {
        for (const [a, b, r] of shields) repel(pts[k], a, b, r + radius)
        if (r.hair || r.front) for (const [a, b, r] of arms) repel(pts[k], a, b, r + radius)
      } else if (k > 2) {
        for (const [a, b, r] of shields.slice(-4)) repel(pts[k], a, b, r + radius)
      }
      const cone = r.front
        ? 0.09 + 0.46 * u
        : r.hair
          ? 0.026 + 1.17 * u
          : r.sleeve
            ? 0.25 + 0.75 * u
            : n === 3
              ? 0.066
              : 0.059 + 0.56 * u ** 1.8
      const axis = dir(rest[k - 1], rest[k])
      const target = dir(pts[k - 1], pts[k])
      if (r.hair && k > 1) {
        // Curvature is a local constraint. Continue the previous bend
        // down the strand before allowing a new bend at this segment.
        const transport = limit(dir(rest[k - 2], rest[k - 1]), dir(pts[k - 2], pts[k - 1]), 1.32)
        const tangent = axis.clone().applyQuaternion(transport)
        target.copy(tangent.applyQuaternion(limit(tangent, target, 0.31 + 0.41 * u)))
      }
      const turn = limit(axis, target, cone)
      const tangent = axis.applyQuaternion(turn).normalize()
      if (r.flowing) {
        // Keep the swing away from the antipode of the bind axis. A
        // half-turn has no unique roll and would flip the hair cards.
        const original = dir(r.base[k - 1], r.base[k]).normalize()
        const guide = original.clone().applyQuaternion(limit(original, axis, r.hair ? 1.34 : 1.51))
        tangent.copy(
          guide.clone().applyQuaternion(limit(guide, tangent, r.hair ? 0.21 + 0.35 * u : 0.41)),
        )
      }
      pts[k].copy(pts[k - 1]).add(tangent.setLength(length[k]))
    }
  }
  function apply(r) {
    for (let i = 0; i < r.n; i++) {
      const joint = r.list[i],
        p = quat(joint.parent),
        original = r.rotation[i]
      const axis = dir(r.base[i], r.base[i + 1]),
        actual = dir(r.pts[i], r.pts[i + 1])
      // Swing the rest section without accumulating torsion from its
      // parents. Keep the baked roll of the ribbons and gold piping.
      const swing = limit(axis, actual, r.flowing ? 2.32 : r.sleeve ? 1.98 : r.hair ? 1.36 : 1.14)
      joint.quaternion.copy(p.invert().multiply(swing).multiply(original)).normalize()
    }
  }
  let previous
  for (let j = 0; j < frames.length; j++) {
    const frame = frames[j],
      t = j / fps,
      dt = 1 / fps
    for (const [i, bone] of bones.entries()) {
      bone.position.copy(frame[i].p)
      bone.quaternion.copy(frame[i].q)
    }
    scene.position.set(traverse(t), 0, advance(t))
    scene.updateMatrixWorld(true)
    const facing = quat(b.Root)
    const spin = previous ? min(1, (previous.angleTo(facing) * fps) / 9) : 0
    const turn = previous ? previous.clone().invert().multiply(facing) : q()
    const yawRate = Math.tanh((2 * turn.y * Math.sign(turn.w) * fps) / 6.7)
    previous = facing
    const pulse = gust ? gust(t) : exp(-(((t - 11.93) * 5) ** 2)) + exp(-(((t - 14.16) * 5.4) ** 2))
    // During descent the outer locks and the train float up in the
    // airstream. They keep their velocity as she catches the next ledge.
    const fall = max(0, (elevation(t - dt) - elevation(t + dt)) / (2 * dt))
    const wind = v(
      3.67 * sin(t * 3.44) + 2.4 * sin(7.83 * t),
      2.3 + 17 * pulse,
      -6 - 18 * pulse,
    ).applyQuaternion(facing)
    wind.y += gust ? 69 * Math.tanh((fall * fall) / 47) : fall * fall * 1.48
    if (winter) {
      const volley = Math.exp(-(((t - 11.91) * 5) ** 2)) + Math.exp(-(((t - 12.99) * 5) ** 2))
      const thrust = Math.exp(-(((t - 6.35) * 5.6) ** 2))
      const burst = Math.exp(-(((t - 17.4) * 3.61) ** 2))
      const headwind =
        T.MathUtils.smoothstep(t, 0.28, 1.61) * (1 - T.MathUtils.smoothstep(t, 19.14, 20.87))
      wind.x += headwind * (8.5 * Math.cos(2.8 * t) + 5.1 * Math.sin(4.7 * t)) + 39 * volley
      wind.y += 26 * volley + 54 * burst - 19 * thrust + 12 * spin
      wind.z -= 16 * headwind + 24 * thrust + 25 * burst
    }
    const arms = []
    const shields = [
      [point(b.Hips), point(b.Spine2), 0.173],
      [point(b.Neck), point(b.Head), 0.113],
    ]
    for (const side of ['Left', 'Right']) {
      arms.push([point(b[side + 'Arm']), point(b[side + 'ForeArm']), 0.092])
      arms.push([point(b[side + 'ForeArm']), point(b[side + 'Hand']), 0.079])
      shields.push([point(b[side + 'UpLeg']), point(b[side + 'Leg']), 0.109])
      shields.push([point(b[side + 'Leg']), point(b[side + 'Foot']), 0.074])
    }
    for (const r of rods) {
      if (r.flowing && r.sleeve) cuff(r, dt)
      prepare(r, spin)
      r.rotation = r.list.map(quat)
      if (r.flowing) billow(r, t, dt, yawRate, wind, facing, pulse)
      advancePoints(r, t, dt, spin, wind, facing)
    }
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < hem.length; i++) seam(hem[i], hem[(i + 1) % hem.length], 0.26)
      for (let i = 1; i < locks.length; i++) seam(locks[i - 1], locks[i], 0.031)
      for (const r of rods) solve(r, shields, arms)
    }
    for (const r of rods) apply(r)
    for (const [i, bone] of bones.entries()) if (changed.has(bone)) frame[i].q.copy(bone.quaternion)
  }
  // Keep a quick response at the waist. Smooth the ends of the long
  // locks over a wider interval to take the sting out of the landings.
  polish(frames, 2.55, (o) => changed.has(o) && o.name.includes('Skirt'))
  polish(frames, 2.76, (o) => changed.has(o) && /Sleeve|Drape/.test(o.name))
  polish(frames, 3.61, (o) => changed.has(o) && o.name.includes('Lock'))
  if (gust) return followThrough(frames, bones, rods, polish)
  for (let i = 0; i < 5; i++) {
    // Spread a change of direction from nape to ends. Filter rotation
    // only so the scalp anchors stay in the current head pose.
    polish(frames, 4.37 + 0.31 * i, (o) => locks.some((r) => r.list[i] === o), i * 0.66, true)
  }
}
