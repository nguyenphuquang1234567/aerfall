import { makeDial } from './dial.js'
import { makePrism } from './prism.js'
import { makeNova } from './nova.js'
import { makeFolds } from './folds.js'
import { makeGlass } from './glass.js'
import { V, sin, cos } from '../mesh.js'
import { clamp, smooth, lerp } from '../combat.js'
import { makeInk, seeds, amber, sky, ice, pink, indigo, ivory } from './ink.js'
import { makeWitness } from './witness.js'
const { PI, abs, max, min } = Math
const emerge = (x) => 1 - (1 - clamp(x)) ** 3
const decay = (age, duration) => 1 - smooth(0, duration, age)
const focusHeight = 1.15

export function makeStaffFX(scene, pipe, hero, glow) {
  const small = matchMedia('(pointer:coarse)').matches
  const ink = makeInk(scene, pipe, small)
  const { start, knot, star, at, chips, suns } = ink
  const rand = seeds(420)
  const folds = makeFolds(ink, small)
  const nova = makeNova(ink, folds, rand, small)
  const dial = makeDial(ink, folds, pipe.staffAxes)
  const glass = makeGlass(ink)
  const witness = makeWitness(ink, rand, small, pipe.staffAxes, folds, hero.nodes.LeftHand)
  const tip = hero.staff.tip
  const target = new V(),
    axis = new V(),
    lateral = new V(),
    normal = new V(),
    p = new V()
  const prism = makePrism(ink, folds, tip, axis, lateral, normal, small)
  const segmentCount = small ? 22 : 40

  function gather(t, wind, c, aligned) {
    const { x, y, z } = tip
    const size = 0.14 + 0.26 * wind
    star(c, x, y, z, size, 1.4, t * 0.48, 0.78 + wind * 0.49)
    star(ivory, x, y, z, 0.053 + 0.119 * wind, 1.3, 0.71 - t * 0.34)
    if (wind <= 0) return
    glow.position.copy(tip)
    glow.color.setRGB(c[0], c[1], c[2])
    glow.intensity = wind * (small ? 0.34 : 1.44)
    for (let i = 0; i < (small ? 19 : 33); i++) {
      const { a, b, d, e } = rand[i],
        u = (d + t * (1.25 + e * 0.44)) % 1,
        r = (1 - u) ** 1.55 * 0.91 * wind
      star(
        i % 3 ? c : ivory,
        x + cos(a + 1.4 * u) * r,
        y + r * sin(b),
        z + r * sin(a + 1.4 * u),
        0.077 * wind * sin(u * PI),
        1.24,
        a,
      )
    }
    for (let s = -1; s <= 1; s += 2) {
      start(aligned ? ivory : c, 0.87 * wind)
      for (let j = 0; j <= 16; j++) {
        const u = j / 16,
          b = PI * u + 0.76 * t + (s < 0 ? PI : 0)
        const r = (0.12 + 0.32 * u) * wind
        knot(x + cos(b) * r, y + sin(b) * r, z + 0.84 * r * sin(2 * b + t), 0.019 * wind * sin(PI * u), u)
      }
    }
  }
  function explosion(c, x, y, z, age, size, amount) {
    if (age < -0.018 || age > 0.86) return
    const f = decay(age, 0.42)
    star(c, x, y, z, size * f * 1.1, 1.62, 0.14)
    star(ivory, x, y, z, size * f * 0.62, 1.15, -0.83)
    const burst = emerge((age + 0.025) / 0.39)
    const n = small ? amount >> 1 : amount
    for (let i = 0; i < n; i++) {
      const { a, b, c: j, d, e, f: v } = rand[i]
      const q = clamp((age + 0.023) / (0.39 + 0.42 * e))
      const r = size * burst * (0.27 + 1.31 * j)
      const h = max(0.035, y + size * (sin(b) * burst * (0.31 + v) - q * q * 0.89))
      const w = 0.021 * size * (0.43 + d) * (1 - q)
      const dx = r * cos(a),
        dz = r * sin(a)
      at(chips, i % 3 ? c : amber, x + dx, h, z + dz, w, w * (2 + 7 * (1 - burst)), w, a + q * 7, b)
      if (i % 4 === 1) star(ivory, x + dx, h, z + dz, w * 6, 1.1, q)
    }
  }

  // Beam centreline and lens points are in the actual socket-target frame,
  // including its vertical slope. Four curved paths meet at the same focus.
  function ray(a, m, t, basic) {
    const age = t - m.hit[0]
    const c = basic ? (a.id === 'b' ? amber : sky) : a.aligned ? ivory : sky
    const charge = basic ? 0 : smooth(0.1, 0.45, t) * decay(age, 0.21)
    const launch = basic ? -0.145 : -0.088
    const pulse = smooth(launch, 0, age) * decay(age, basic ? 0.217 : 0.374)
    if (pulse + charge < 0.001) return
    axis.subVectors(target, tip)
    lateral.set(axis.z, 0, -axis.x).normalize()
    normal.crossVectors(axis, lateral).normalize()
    const hold = smooth(-0.146, -0.058, age) * (1 - smooth(-0.041, 0.008, age))
    const opening = basic ? 0 : charge * (1 - 0.31 * hold) * (0.59 + 0.18 * sin(PI * clamp(t / 0.89)))
    if (!basic)
      for (let k = 0; k < 2; k++) {
        const u = 0.31 + k * 0.34
        const radius = opening * (1.09 - 0.31 * k) + 0.46 * pulse
        for (let i = 0; i < 4; i++) {
          const theta = PI * 0.5 * i + 0.16 + (k ? -1 : 1) * (0.31 * (1 - charge) + 0.14 * hold)
          prism.gate(k, i, theta, u, radius, charge, pulse, age, a.aligned)
          const xx = cos(theta),
            yy = sin(theta)
          p.copy(tip)
            .addScaledVector(axis, u)
            .addScaledVector(lateral, radius * xx)
            .addScaledVector(normal, radius * yy)
          star(i % 2 ? ice : ivory, p.x, p.y, p.z, 0.14 * charge + 0.23 * pulse, 1.5, theta)
          for (let s = -1; s < 2; s += 2) {
            start(i % 2 ? sky : amber, charge)
            for (let j = 0; j <= 8; j++) {
              const w = j / 8,
                offset = theta + s * w * 0.716
              const size = radius * (1 - 0.18 * sin(w * PI))
              p.copy(tip)
                .addScaledVector(axis, u + 0.018 * (1 - w))
                .addScaledVector(lateral, size * cos(offset))
                .addScaledVector(normal, size * sin(offset))
              knot(p.x, p.y, p.z, (1 - w * 0.92) * 0.031, w)
            }
          }
        }
      }
    const head = smooth(launch, 0.002, age)
    if (basic) prism.dart(a.id, head, pulse, age)
    else prism.release(head, pulse, age, a.aligned, a.confirmed)
    const paths = basic ? 2 : 5
    for (let i = 0; i < paths; i++) {
      const theta = (i - 1) * PI * 0.5 + 0.16
      const central = i === 0
      const spread = basic ? (a.id === 'b' ? -0.46 : 0.36) : a.aligned ? 1.02 : 0.82
      const width = basic
        ? a.id === 'c'
          ? 0.18
          : 0.098
        : central
          ? a.aligned
            ? 0.146
            : 0.217
          : a.aligned
            ? 0.09
            : 0.024
      start(
        central ? c : basic ? ivory : i % 2 ? amber : sky,
        central ? pulse : basic ? pulse : 0.25 * charge + 0.75 * pulse,
        i + 1,
      )
      for (let j = 0; j <= segmentCount; j++) {
        const u = j / segmentCount,
          f = (basic || central ? head : 1) * u
        const v = f * PI
        const r = central ? 0 : sin(v) * spread * (1 + 0.11 * sin(v * 3 + t * 3))
        const b = theta + (a.aligned ? 0.82 : 0) * cos(v)
        p.copy(tip)
          .addScaledVector(axis, f)
          .addScaledVector(lateral, r * cos(b))
          .addScaledVector(normal, r * sin(b))
        knot(p.x, p.y, p.z, (0.012 * charge + width * pulse) * (0.43 + 0.64 * sin(PI * u)), u)
      }
    }
    p.copy(tip).addScaledVector(axis, head)
    star(c, p.x, p.y, p.z, pulse * (basic ? 0.25 : 0.64), 1.72, 0.45)
    if (a.confirmed) explosion(c, target.x, target.y, target.z, age, basic ? 0.66 : 1.54, basic ? 29 : 74)
  }

  // Two faceted bulbs, linked by ribs along their waist. The sand reverses
  // before the frame turns over. Its broken brass teeth keep their momentum.
  function hourglass(a, m, t, g) {
    const age = t - m.hit[0],
      end = t - m.hit[1]
    const inView = smooth(0.05, 0.37, t),
      vanish = decay(end, 0.109)
    const power = inView * vanish
    dial(t, age, end, a.aligned)
    const flip = smooth(0.02, 0.419, age) * PI
    const turn = 0.23 + 0.32 * inView
    const radius =
      1.56 *
      inView *
      (1 - 0.17 * smooth(-0.092, -0.014, age) + 0.17 * smooth(0, 0.078, age) + 0.1 * emerge(end / 0.18))
    const height = 1.49 * inView
    const mid = 1.53 + 0.42 * sin(flip)
    if (inView > 0.005 && end < 0.44)
      glass.pose(mid, radius, height, a.dir, flip, inView * decay(end - 0.17, 0.27), end)
    if (power > 0.005) {
      for (let s = -1; s <= 1; s += 2) {
        for (let tier = 0; tier < 3; tier++) {
          const h = height * s * (1 - 0.066 * tier)
          const r = radius * (tier === 1 ? 1.12 : 0.97)
          start(tier === 1 ? amber : ice, power)
          for (let i = 0; i <= 8; i++) {
            const b = (i * PI) / 4 + turn
            glass.point(p, r * cos(b), h, r * sin(b))
            knot(p.x, p.y, p.z, tier === 1 ? 0.049 : 0.019, i / 8)
          }
        }
        for (let i = 0; i < 8; i++) {
          const b = (i * PI) / 4 + turn
          glass.point(p, radius * cos(b), height * s, radius * sin(b))
          star(ivory, p.x, p.y, p.z, 0.21 * power, 1.1, flip)
          start(i % 2 ? ice : indigo, power * 0.78, i + 1)
          for (let j = 0; j <= 16; j++) {
            const u = j / 16,
              r = radius * (0.049 + 0.92 * u * u * (2.36 - 1.36 * u))
            const angle = b + 0.23 * sin(u * PI)
            glass.point(p, cos(angle) * r, u * height * s, sin(angle) * r)
            knot(p.x, p.y, p.z, 0.012 + 0.025 * u + 0.025 * sin(PI * u), u)
          }
          if (i % 2) continue
          start(amber, power)
          for (let j = 0; j <= 12; j++) {
            const u = j / 12,
              r = radius * (1.08 - 0.14 * sin(PI * u))
            glass.point(p, cos(b) * r, height * (1 - u) * s, sin(b) * r)
            knot(p.x, p.y, p.z, 0.019 + 0.023 * abs(cos(PI * u * 2)) ** 6, u)
          }
          glass.point(p, 1.08 * radius * cos(b), 0, 1.08 * radius * sin(b))
          at(chips, amber, p.x, p.y, p.z, 0.09 * power, 0.21 * power, 0.09, -flip)
        }
      }
      for (let i = 0; i < (small ? 74 : 162); i++) {
        const { a: b, c, d, e } = rand[i]
        const u = ((c + 4 + 0.53 * t - 0.98 * smooth(0.21, 1.15, t)) % 1) * 2 - 1
        const r = radius * (0.053 + 0.73 * abs(u) ** 1.86 * d)
        glass.point(p, cos(b) * r, u * height, sin(b) * r)
        const w = (0.012 + 0.019 * e) * power
        at(chips, i % 3 ? ivory : ice, p.x, p.y, p.z, w, w * (1.4 + 2.44 * (1 - abs(u))), w, -flip)
      }
    }
    if (g.timeWard) {
      const power = smooth(m.release, m.release + 0.061, t) * decay(t - m.release - 0.59, 0.13)
      for (let i = 0; i < 8; i++) {
        const b = (i * PI) / 4 + 0.22
        start(i % 2 ? ivory : ice, power * 0.89)
        for (let j = 0; j <= 12; j++) {
          const v = j / 12,
            r = 0.72 + 0.18 * sin(v * PI)
          knot(
            g.x + r * cos(b),
            1.84 * v + (g.field?.elevation || 0),
            g.z + r * sin(b),
            0.044 * sin(v * PI),
            v,
          )
        }
      }
    }
    if (a.captured) {
      const u = smooth(a.caughtAt, m.hit[1], t)
      const w = 0.65 * decay(end, 0.135)
      // The missing ward reappears as two threads behind the returned hit.
      const y = 1.24 + (g.field?.elevation || 0)
      for (let side = -1; side <= 1; side += 2) {
        start(side > 0 ? amber : ice, w * 1.47, side + 2)
        for (let i = 0; i <= 18; i++) {
          const f = i / 18
          const v = u * (0.39 + 0.61 * f)
          const tuck = 0.31 * side * sin(PI * v) * (1 - f)
          p.set(
            g.x * (1 - v) + tuck * cos(a.dir),
            lerp(y, mid, v) + sin(PI * v),
            g.z * (1 - v) - tuck * sin(a.dir),
          )
          knot(p.x, p.y, p.z, w * 0.12 * f, v)
        }
      }
      star(amber, p.x, p.y, p.z, w, 1.25)
    }
    if (a.confirmed & 1) explosion(ice, 0, mid, 0, age, 0.82, 29)
    if (a.confirmed & 2) explosion(ivory, 0, mid, 0, end, 1.92, 104)
  }

  function track(u, side, s, c, intro, fold) {
    const theta = 0.4 + u * 3.73
    const r = side * (2.49 - 0.36 * cos(theta * 2)) * (1 - smooth(0.68, 1, u)) * (0.37 + 0.63 * intro)
    const x = r * cos(theta),
      y = r * 0.48 * sin(theta),
      z = r * 0.74 * sin(theta * 2)
    p.set(c * x + s * z, 1.57 + y + 0.4 * sin(PI * u) - 0.42 * fold, -s * x + c * z)
  }
  function binary(a, m, t) {
    const hit = t - m.hit[0],
      end = t - m.hit[1]
    const fold = smooth(-0.37, -0.076, end)
    const intro = smooth(0.047, 0.34, t)
    const s = sin(a.dir),
      c = cos(a.dir)
    const clock = min(t, m.release) - max(0, t - 0.32) * 0.62
    for (let side = -1; side < 2; side += 2) {
      const tone = side === 1 ? pink : sky
      const progress =
        0.11 + 0.065 * clock + 0.28 * smooth(-0.13, 0.03, hit) + 0.59 * smooth(0.028, 0.462, hit)
      for (let k = 0; k < 5; k++) {
        const power = intro * decay(end, 0.38)
        start(
          k === 0 ? tone : k % 2 ? ivory : side > 0 ? amber : ice,
          power * (k === 0 ? 0.98 : 0.76),
          k + 1,
        )
        for (let j = 0; j <= segmentCount; j++) {
          const v = j / segmentCount
          track(progress - (1 - v) * (0.56 + 0.32 * fold), side, s, c, intro, fold)
          const twist = v * 8 + k * PI * 0.5 + t * 3.7
          const w = (0.54 - 0.32 * v) * (k === 0 ? 0 : 1) * power
          knot(
            p.x + w * sin(twist),
            p.y + w * cos(twist),
            p.z + w * sin(twist + 0.61),
            power * (k === 0 ? 0.29 : 0.032) * (0.012 + v),
            v,
          )
        }
      }
      track(progress, side, s, c, intro, fold)
      const r = intro * (0.52 + 0.084 * sin(4 * t)) * (1 - 0.49 * fold) * decay(end, 0.119)
      nova.corona(p, side, r, t, fold)
      at(suns, tone, p.x, p.y, p.z, r, r, r)
      star(tone, p.x, p.y, p.z, r * 1.97, 1.6, 0.12 * side, 0.087)
      const bridge = smooth(-0.105, -0.01, hit) * decay(hit - 0.071, 0.37)
      if (bridge > 0.001) {
        start(tone, bridge, side + 2)
        for (let k = 0; k <= 20; k++) {
          const u = k / 20
          knot(
            p.x * u,
            lerp(focusHeight, p.y, u) + 0.18 * side * sin(PI * u),
            p.z * u,
            0.14 * bridge * (1 - 0.34 * sin(PI * u)),
            u,
          )
        }
      }
      for (let i = 0; i < (small ? 25 : 53); i++) {
        const { a: b, c, d, e } = rand[i]
        track(progress - d * 0.49, side, s, c, intro, fold)
        const w = 0.019 * (0.4 + e) * intro * decay(end, 0.27)
        const width = 0.64 * c
        at(
          chips,
          i % 2 ? tone : ivory,
          p.x + width * cos(b),
          p.y + width * sin(b),
          p.z + width * sin(b * 0.5),
          w,
          4 * w,
          w,
          d * 8 + 3 * t,
        )
      }
    }
    if (end < 0 || a.confirmed & 2) nova.collide(end, a.dir, a.aligned)
    if (a.confirmed & 1) explosion(indigo, 0, 1.31, 0, hit, 1, 34)
    if (a.confirmed & 2) explosion(a.aligned ? ivory : pink, 0, 1.15, 0, end, 2.38, 136)
  }
  function evaluateAt(g, t) {
    ink.reset(g.time)
    folds.reset()
    if (!g.staff || g.field?.down) return
    const a = g.action
    if (g.foresight && a?.id !== 'r') {
      const spin = g.time * 1.39
      const r = 0.23 + 0.028 * cos(spin * 2)
      star(ivory, tip.x, tip.y, tip.z, 0.42, 1.37, spin, 0.81)
      for (let i = 0; i < 3; i++) {
        const angle = spin + (i * PI * 2) / 3
        star(
          amber,
          tip.x + r * sin(angle),
          tip.y + r * cos(angle),
          tip.z + r * cos(angle + spin),
          0.1,
          1.2,
          angle,
        )
      }
    }
    if (!a || a.id === 'dash') {
      gather(g.time, 0, sky, false)
      ink.finish()
      return
    }
    const id = a.id,
      m = g.moves[id]
    const basic = id === 'a' || id === 'b' || id === 'c'
    const first = m.hit[0],
      last = m.hit[m.hit.length - 1]
    const ready = m.align && t >= m.align[0] && t <= m.align[1]
    const wind = smooth(0, basic ? 0.119 : 0.29, t) * decay(t - (id === 'r' ? 3.87 : first - 0.11), 0.24)
    const tone = ready || a.aligned || id === 'r' ? ivory : id === 'e' ? ice : id === 'f' ? pink : sky
    gather(t, wind, tone, ready)
    target.set(0, focusHeight, 0)
    if (id === 'r') witness(a, t, tip, g.distance)
    else if (basic || id === 'q') ray(a, m, t, basic)
    else if (id === 'e') hourglass(a, m, t, g)
    else if (id === 'f') binary(a, m, t)
    const contact = a.confirmed & (1 << (m.hit.length - 1))
    if (!basic && (t < last || contact) && t > last - 0.11 && t < last + 0.38) {
      const h = id === 'e' ? 1.53 : focusHeight
      pipe.focusImpact(0, h, 0, t - last, 0.8, false)
      if (contact) {
        // Transfer the socket light to the floor at the confirmed contact.
        glow.position.set(-0.37 * sin(a.dir), h, -0.37 * cos(a.dir))
        glow.color.setRGB(tone[0], tone[1], tone[2])
        glow.intensity = decay(t - last, 0.38) * (small ? 1.4 : id === 'r' ? 9 : 4)
      }
    }
    folds.finish()
    ink.finish()
  }
  return {
    update(g) {
      evaluateAt(g, g.action?.t || 0)
    },
    evaluateAt,
    reset() {
      ink.reset(0)
    },
    dispose: ink.dispose,
  }
}
