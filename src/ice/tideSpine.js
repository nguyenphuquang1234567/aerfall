import * as T from 'three'
import { smooth as s } from '../combat.js'
import { joints, links } from './dragonRig.js'

const { cos, sin, max, min } = Math

// The skull leads the wave. The neck is tangent to the line of fire at the
// muzzle, then rolls out into a long S. The last bend lifts behind the Queen
// and catches the sword glints. All coordinates are in the cast frame.
export function tideSpine(spine) {
  const vec = () => new T.Vector3()
  const keys = Array.from({ length: 11 }, vec)
  const head = keys[0]
  const curve = new T.CatmullRomCurve3(keys, false, 'catmullrom', 0.48)
  const samples = Array.from({ length: 161 }, vec)
  const distance = new Float32Array(samples.length)
  const path = Array.from({ length: links }, vec)
  const facing = vec(),
    forward = vec(),
    normal = vec(),
    side = vec(),
    scale = vec()
  const aim = vec(),
    matrix = new T.Matrix4(),
    rot = new T.Quaternion()
  const transport = new T.Quaternion(),
    previous = vec()
  const yAxis = new T.Vector3(0, 1, 0)
  return function pose(a, t, hit, lock) {
    const x = hit.x - a.x,
      z = hit.z - a.z
    const hx = x * a.c - z * a.s,
      hz = x * a.s + z * a.c
    const up = s(9.53, 10.77, t)
    const lunge1 = s(11.11, 11.65, t) - s(11.91, 12.31, t)
    const lunge2 = s(12.26, 12.77, t) - s(13.04, 13.47, t)
    const attack = lunge1 + lunge2
    const recoil = s(11.76, 11.96, t) - s(11.96, 12.37, t) + s(12.85, 13.06, t) - s(13.06, 13.48, t)
    const lift = s(12.98, 13.63, t)
    const pass = s(13.31, 15.63, t)
    const exit = s(15.04, 16.13, t)
    const u = 1 - up
    const swell = 0.37 * sin(3.65 * t + 1.7)
    const sx = -5.59 - 0.57 * recoil - 2.76 * u + 10.04 * pass + 0.81 * attack + 0.63 * swell
    const sy =
      6.55 +
      0.46 * recoil -
      7.23 * u +
      0.58 * lift +
      0.49 * sin(3.14 * pass) +
      3.8 * exit +
      swell -
      0.61 * attack
    const sz = -2.03 - 0.61 * recoil + 3.27 * u - 1.57 * lift + 1.05 * attack + 0.46 * sin(2.16 * t)
    // Step back in depth for targets directly below the jaw. The forward
    // vector always has a horizontal component, including along the rim.
    const close = 1 - s(1.1, 5.45, Math.abs(sx - hx))
    head.set(sx, sy, sz - (1.38 + 0.23 * sin(2.6 * t)) * close * lock)
    facing
      .set(
        1 - 0.72 * u,
        0.83 * u - 0.24 + 0.36 * lift + 1.63 * exit - 0.71 * pass,
        0.39 + 0.58 * u + 0.52 * pass - 0.6 * exit,
      )
      .normalize()
    // Limit the lateral bend before the jaw passes vertical. Beyond
    // the neck's ordinary reach the shot aims from the open jaw to the mark.
    aim.set(hx, 0.15, hz).sub(head)
    const travel = Math.hypot(aim.y, aim.z)
    const xLimit = travel * 0.55 - aim.x
    aim.x += 0.5 * (xLimit + Math.sqrt(xLimit * xLimit + 2.25))
    facing.lerp(aim.normalize(), lock).normalize()
    keys[1].copy(head).addScaledVector(facing, -1.77)
    // The leading curve widens before a breath, the second bend arrives
    // later. A separate withdrawal of the tail avoids a rotating hoop.
    keys[2].set(
      -9.49 + 6.91 * pass,
      6.82 + 1.53 * lift + 0.32 * sin(3 * t) - 5.14 * u,
      -2.89 - 1.07 * lift - 0.71 * close * lock + 0.64 * cos(3 * t),
    )
    keys[3].set(
      -8.04 + 3.78 * pass,
      2.81 + 2.78 * lift - 3.63 * u + 0.51 * sin(t * 3.42 - 0.8),
      -6.53 - 1.91 * lift + 0.51 * cos(2.41 * t),
    )
    keys[4].set(
      -2.78 + 0.91 * pass,
      1.13 + 2.76 * pass - 2.97 * u + 0.51 * sin(3.36 * t - 2),
      -5.26 + 0.77 * sin(t * 2.37 - 1.41),
    )
    keys[5].set(
      1.06 - 2.54 * pass,
      1.68 + 1.06 * pass + 0.61 * sin(3.42 * t - 3.6),
      -3.68 + 0.91 * sin(2.27 * t - 2.09),
    )
    keys[6].set(
      5.37 - 2.39 * pass,
      2.38 + 1.39 * cos(2.94 * t - 2.14),
      -1.81 + 1.13 * cos(2.39 * t - 2.1),
    )
    keys[7].set(
      8.19 - 2.91 * pass,
      4.87 + 1.58 * sin(2.69 * t - 4.46),
      -2.67 + 1.3 * sin(2.27 * t - 2.84),
    )
    keys[8].set(
      6.22 + 1.4 * pass,
      6.91 + 1.19 * sin(2.69 * t - 5.83),
      -5.26 + 1.53 * sin(2.42 * t - 4.21),
    )
    keys[9].set(2.31 + 2.5 * pass, 5.15 + 1.61 * sin(2.69 * t - 6.78), -6.67 + 0.87 * sin(2 * t - 4.98))
    keys[10].set(-1.8 + 2.21 * pass, 3.67 + 1.81 * sin(2.69 * t - 7.8), -6.96 + 1.62 * sin(2 * t - 6.42))

    // Uniform distances along the curve keep neighbouring scales in
    // contact. Ease the first eleven joints closer together for the jaw.
    const end = samples.length - 1
    for (let i = 0; i <= end; i++) {
      curve.getPoint(i / end, samples[i])
      if (i) distance[i] = distance[i - 1] + samples[i].distanceTo(samples[i - 1])
    }
    for (let i = 0, k = 1; i < links; i++) {
      const f = i / (links - 1)
      const d = distance[end] * f * (0.79 + 0.21 * f)
      while (k < end && distance[k] < d) k++
      path[i].lerpVectors(
        samples[k - 1],
        samples[k],
        (d - distance[k - 1]) / max(0.0001, distance[k] - distance[k - 1]),
      )
    }
    let skull = 0
    for (let i = 0; i < links; i++) {
      const f = i / (links - 1)
      if (!i) {
        forward.copy(facing)
        side.crossVectors(yAxis, forward).normalize()
        normal.crossVectors(forward, side)
      } else {
        forward.subVectors(path[i - 1], path[min(i + 1, links - 1)]).normalize()
        transport.setFromUnitVectors(previous, forward)
        normal.applyQuaternion(transport)
        side.crossVectors(normal, forward).normalize()
        normal.crossVectors(forward, side)
      }
      previous.copy(forward)
      // The crest banks with the turn. Keep every local frame right-handed.
      const bank =
        0.16 * sin(2.41 * t - 7 * f) +
        0.14 * attack -
        0.124 * recoil -
        0.11 * lift +
        2.23 * s(0.089, 0.35, f)
      rot.setFromRotationMatrix(matrix.makeBasis(side, normal, forward))
      rot.premultiply(transport.setFromAxisAngle(forward, bank))
      const reveal =
        s(9.46 + 1.45 * f, 10.16 + 1.32 * f, t) * (1 - s(15.31 - 1.18 * f, 16.11 - 0.92 * f, t))
      const neck = 1 - s(0.013, 0.235, f)
      const tail = s(0.36, 0.82, f)
      const r =
        (1.39 + 0.54 * neck + 0.47 * tail + 0.067 * sin(8.23 * t - 23 * f) + 0.18 * attack * neck) *
        reveal
      if (!i) skull = r
      // Taper the heavy saddle of the grounded wyrm into a water dragon.
      scale.set(r, r * (1 - 0.17 * sin(Math.PI * min(1, f / 0.56)) ** 2), r)
      spine[joints.chain + i].compose(path[i], rot, scale)
    }
    spine[0].copy(spine[joints.chain])
    for (let i = 2; i < joints.chain; i++) spine[i].makeScale(0, 0, 0).setPosition(head)
    return skull
  }
}
