import { Vector3, Group } from 'three'
import { smooth, clamp, lerp } from '../combat'
import { volleyRelease } from './duel'
import { batches, seals, wisps, glimmers, trails } from './witchfireArt'
import { explosions } from './witchfireImpact'

const { sin, cos, exp, max } = Math
const gate = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const pulse = (t, c, w) => exp(-(((t - c) / w) ** 2))

// Launch a trio at a time, alternating the hand that fires twice.
// The two curling fans of six disappear one spark at a time.
const order = [3, 1, 7, 9, 2, 8, 4, 0, 10, 5, 11, 6]
export function witchfire(effects, draw, boss, pipe, small) {
  const group = new Group()
  group.name = 'Witchfire Volley'
  effects.add(group)
  const u = { ...draw.uniforms, clockFire: { value: 0 } }
  const pool = batches(group, u)
  const impact = explosions(pool.layer, small)
  const seal = seals(pool.layer),
    wake = trails(pool.layer, small),
    flame = wisps(pool.layer),
    glow = glimmers(pool.layer)
  const hands = ['RightHand', 'LeftHand'].map((key) => ({
    wrist: boss.bones[key],
    finger: boss.bones[key + 'Middle1'],
    at: new Vector3(),
    prev: new Vector3(),
  }))
  const start = order.map(() => new Vector3())
  const tmp = new Vector3()
  let last, prior
  function evaluateAt(f, reduced) {
    const a = f.cast
    group.visible = a?.id === 'trace'
    if (!group.visible) {
      if (last) {
        pool.begin()
        pool.end()
      }
      last = null
      return
    }
    pool.begin()
    const t = (u.clockFire.value = a.t)
    const restart = last !== a || t < prior
    const C = cos(a.yaw),
      S = sin(a.yaw)
    const charge = gate(t, 0.2, 0.86, 2.14, 2.56)
    const press = smooth(1.21, 1.49, t)
    let strike = 0
    for (let i = 0; i < volleyRelease.length; i++)
      strike = max(strike, pulse(t, volleyRelease[i] + 0.025, 0.048))
    for (let j = 0; j < 2; j++) {
      const h = hands[j],
        k = j ? 1 : -1
      h.prev.copy(h.at)
      h.finger.getWorldPosition(h.at)
      h.at.lerp(h.wrist.getWorldPosition(tmp), 0.29)
      h.at.x += S * 0.064
      h.at.z += C * 0.064
      if (restart) h.prev.copy(h.at)
      const { x, y, z } = h.at
      if (charge > 0) {
        const open = gate(t, 0.59 + j * 0.062, 0.96, 2.12 + j * 0.04, 2.47)
        const r =
          0.323 - 0.036 * press + 0.014 * sin(t * 9) - 0.048 * pulse(t, 1.34, 0.065) + 0.036 * strike
        if (open > 0)
          seal(
            x,
            y,
            z,
            r * (0.47 + 0.53 * open),
            open,
            0.06 + strike * 0.59,
            k,
            t,
            a.yaw + k * (0.19 - 0.14 * press),
          )
        glow(
          x + 0.012 * S,
          y,
          z + 0.012 * C,
          0.26 + 0.076 * strike,
          charge * (0.42 + 0.47 * strike),
          0,
          0.28,
          0,
          0,
          0,
          0,
          k * 0.16,
        )
      }
    }
    for (let i = 0; i < volleyRelease.length; i++) {
      const hit = a.beats[i],
        age = t - hit
      for (let j = 0; j < 3; j++) {
        const shot = volleyRelease[i] + j * 0.032
        const n = i * 3 + j,
          id = order[n],
          hand = id < 6 ? 0 : 1,
          sign = hand ? 1 : -1,
          index = id % 6
        const h = hands[hand],
          p = a.marks[i][j],
          base = start[n]
        const lit = gate(
          t,
          0.22 + index * 0.049 + 0.027 * hand,
          0.53 + index * 0.052,
          shot - 0.055,
          shot + 0.055,
        )
        const k = id * 0.621
        if (t < shot) {
          if (!lit) continue
          // Leave the bridge across her face open. Tips rise independently
          // and accelerate back into the palm during the double thrust.
          const phi = -1.16 + index * 0.63 + 0.113 * sin(4.1 * t + 0.42 * id)
          const fall = smooth(1.205, Math.min(1.518, shot), t)
          const span = (0.48 + 0.021 * sin(id + 8.4 * t)) * smooth(0.2, 0.76, t) * (1 - 0.91 * fall)
          const across = span * sign * (cos(phi) + 0.08)
          const up =
            span * (0.91 * sin(phi) - 0.1 + 0.078 * sin(id * 4.4 + 7 * t)) - 0.127 * press * (1 - fall)
          const front = span * (0.19 + 0.25 * cos(id * 3.2 + 3 * t))
          const x = h.at.x + across * C + front * S,
            y = h.at.y + up,
            z = h.at.z - across * S + front * C
          const r = 0.17 * (0.96 + 0.062 * sin(t * 11 + k)) * lit * (1 - 0.59 * fall)
          flame(x, y, z, r, lit, k, 0, fall, C * 0.21, 1, -S * 0.21)
          glow(x, y, z, r * 1.58, lit * 0.185, 0, 0.03, 0)
          continue
        }
        if (!p) continue
        if (restart || prior < shot) {
          // Sub-frame interpolation avoids a one-frame muzzle shift at 20 Hz.
          const value = restart ? 1 : clamp((shot - prior) / max(0.0001, t - prior))
          base.copy(h.prev).lerp(h.at, value)
          base.x += f.ox
          base.z += f.oz
        }
        const X = p.x - f.ox,
          Z = p.z - f.oz
        if (age < 0.118) {
          const q = clamp((t - shot) / (hit - shot))
          const v = q * (0.73 + 0.27 * q)
          const b = v * (1 - v)
          const x = base.x - f.ox,
            z = base.z - f.oz
          const spread = j === 0 ? sign * 2.47 : (j === 1 ? -1 : 1) * a.side * 0.74
          const bx = spread * C,
            bz = -spread * S
          const by = (j === 0 ? 0.16 : j === 1 ? 3.31 : 1.62) + 1.51 * sin(k * 16) + (1.54 * i) / 3
          const px = lerp(x, X, v) + bx * b,
            py = lerp(base.y, 0.09, v) + by * b,
            pz = lerp(z, Z, v) + bz * b
          const speed = smooth(0, 0.09, q)
          const r = 0.093 + 0.066 * speed + 0.173 * smooth(0.18, 0.64, q)
          const vx = x - X - bx * (1 - 2 * v),
            vy = base.y - 0.09 - by * (1 - 2 * v),
            vz = z - Z - bz * (1 - 2 * v)
          if (age < 0) {
            flame(px, py, pz, r, 1, k, 1, speed, vx, vy, vz)
            glow(px, py, pz, 2.37 * r, 0.42 + 0.09 * speed, 0, 0.116, 0)
          }
          // Let the trailing plasma catch the impact over seven frames.
          const tail = 1 - smooth(0, 0.118, age)
          wake(x, base.y, z, r * 0.87 * tail, v, bz, 0.235 * tail, bx, X, 0.09, Z, by)
        }
        impact(n, p, X, Z, age, a.tells[i], hit, t, glow)
        if (!j && age > -0.095 && age < 0.19 && !reduced)
          pipe.focusImpact(X, 0.21, Z, age, a.forces[i], true)
      }
    }
    // Fine motes peel off the two shrinking seals, with the same drift
    // as her hair. Keep the middle clear for the eyes and the handoff.
    if (t > 0.39 && t < 2.43) {
      for (let j = 0; j < (small ? 22 : 40); j++) {
        const u = (t * 1.27 + j * 0.618) % 1,
          k = j % 2 ? 1 : -1
        const hand = hands[j % 2].at
        const theta = 2.41 * j + 1.87 * t
        const size = (0.23 + 0.34 * u) * (1 - 0.31 * press)
        const d = size * (cos(theta) + 0.39) * k
        const ahead = 0.13 * sin(3 * theta) + 0.23 * u
        const brightness = sin(Math.PI * u) * charge
        glow(
          hand.x + d * C + ahead * S,
          hand.y + size * sin(theta) + 0.15 * u,
          hand.z - d * S + ahead * C,
          j % 5 ? 0.024 : 0.047,
          brightness * 0.81,
          0.12,
          0.76,
          0,
          0,
          0,
          0,
          0.54 * k,
        )
      }
    }
    if (!reduced && t > 1.35 && t < 1.61)
      pipe.focusImpact(hands[1].at.x, hands[1].at.y, hands[1].at.z, t - volleyRelease[0], 0.57, false)
    pool.end()
    last = a
    prior = t
  }
  evaluateAt.dispose = () => {
    effects.remove(group)
    pool.dispose()
  }
  return evaluateAt
}
