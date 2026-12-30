import * as T from 'three'
import { V, rng, TAU } from '../mesh.js'
import { history } from '../lunarch/sumi.js'
import { volumes, phantoms, fragments } from './volume.js'
import { s } from './moves.js'
import { surf } from './surf.js'
import { invertedSea } from './sea.js'

const { sin, cos, min, max, abs, sqrt, PI } = Math
export const life = (f, a, b, c, d) => s(a, b, f) * (1 - s(c, d, f))
const cuts = {
  a: [13],
  b: [12, 26],
  c: [39],
  q: [40],
  e: [17, 42, 59, 104],
  f: [32, 62],
  r: [164, 209, 244],
  dash: [11],
}

export function glassFX(parent, pipe, hero, glow) {
  const root = new T.Group()
  root.name = 'Thiên Kính'
  parent.add(root)
  const clock = { value: 0 },
    mobile = pipe.touch
  const rig = hero.glass
  const broad = volumes(
    root,
    pipe,
    clock,
    'Silvered wakes',
    mobile ? 39 : 77,
    mobile ? 18 : 34,
    mobile ? 8 : 12,
    47,
  )
  const wire = volumes(root, pipe, clock, 'Mercury threads', mobile ? 86 : 159, mobile ? 8 : 17, 5, 57)
  const ghost = phantoms(root, pipe, rig),
    flecks = fragments(root, pipe),
    air = fragments(root, pipe, true)
  const groups = [broad, wire, ghost, flecks, air]
  const water = surf(root, pipe)
  const rand = rng(177451),
    seed = Float32Array.from({ length: 8192 }, rand)
  const up = new V(0, 1, 0),
    forward = new V(),
    side = new V(),
    base = new V(),
    target = new V(),
    front = new V()
  const a0 = new V(),
    b0 = new V(),
    p0 = new V(),
    d0 = new V(),
    p1 = new V(),
    d1 = new V(),
    o1 = new V(),
    o2 = new V()
  const wing = new V(),
    glint = new V(),
    start = new V(),
    end = new V(),
    dir = new V()
  const p = new V(),
    q = new V(),
    v = new V(),
    w = new V(),
    axis = new V(),
    centre = new V()
  const prevTip = history(),
    prevBase = history()
  const axes = Array.from({ length: broad.n + 1 }, () => new V())
  let was,
    active = false

  function strand(a, b, width, dye, opacity, bend = 0, sag = 0, key = 0) {
    if (opacity < 0.003) return
    for (let j = 0; j <= wire.n; j++) {
      const u = j / wire.n,
        k = 4 * u * (1 - u)
      wire.points[j].lerpVectors(a, b, u).addScaledVector(side, k * bend).y += sag * k
      wire.width[j] = width * (0.088 + 0.912 * sqrt(k))
    }
    wire.finish(0, dye, opacity, key, up, 0.97)
  }
  // The bevel on each beam is volumetric. Split the hairlines off on
  // different trajectories so a side view still reads the incision.
  function ray(a, b, width, dye, alpha, key = 0) {
    if (alpha < 0.001) return
    for (let j = 0; j <= broad.n; j++) {
      const u = j / broad.n
      broad.points[j].lerpVectors(a, b, u)
      broad.width[j] = width * sqrt(4 * u * (1 - u))
    }
    broad.finish(4, dye, alpha, key, side, 0.54, 0.2)
    strand(a, b, width * 0.044, dye, alpha * 0.97, width * 0.12, width * -0.08, key)
    strand(a, b, width * 0.012, 1.8, alpha * 0.81, width * 0.74, width * 0.14, key + 0.4)
    strand(a, b, width * 0.019, 0.13, alpha * 0.65, -width * 0.32, -width * 0.76, key + 0.7)
  }
  function star(at, r, dye, alpha, lean = 0.21) {
    if (alpha < 0.006 || r < 0.004) return
    for (let j = 0; j < 3; j++) {
      const theta = lean + j * PI * 0.5
      if (j < 2) glint.copy(side).multiplyScalar(cos(theta)).addScaledVector(up, sin(theta))
      else glint.copy(forward).addScaledVector(up, -0.34).normalize()
      const h = r * (j === 0 ? 1 : j === 1 ? 0.68 : 0.45)
      flecks.put(at, glint, r * 0.032, h, dye, alpha, 1.36)
      flecks.put(at, glint, r * 0.078, h * 0.49, dye, 0.43 * alpha, 1.19)
    }
  }
  function burst(at, age, size, weight, offset = 0, count = 52) {
    if (age < 0 || age > 1.14 || weight < 0.01) return
    for (let i = 0; i < count; i++) {
      const k = (offset + 7 * i) % 8100
      const t = (age - 0.14 * seed[k + 1]) / (0.46 + seed[k + 2] * 0.55)
      if (t < 0 || t > 1) continue
      const theta = TAU * seed[k]
      const r = (0.18 + seed[k + 3] * 0.87) * size
      const fire = i % 4 === 0
      d0.set(sin(theta), (0.22 + 1.53 * seed[k + 4]) * (fire ? 0.46 : 0.99) - 0.37, cos(theta))
      p0.copy(at).addScaledVector(d0, r * (1 - (1 - t) ** 3))
      p0.y -= size * t * t * (fire ? 0.42 : 0.86)
      if (p0.y < base.y + 0.012) continue
      d0.y -= t * 0.8
      if (!fire) d0.x += 0.73 * sin(t * 9 + theta)
      const kf = weight * (1 - s(0.25, 1, t)),
        width = (0.006 + 0.028 * seed[k + 5]) * size * (fire ? 0.33 : 0.57)
      flecks.put(
        p0,
        d0,
        width * (1 - t * 0.57),
        width * (fire ? 16 : 3.9) * (1 - 0.56 * t),
        seed[k + 6] * 1.96,
        kf,
        fire ? 1.17 : seed[k + 2],
      )
      if (i % 11 === 1) star(p0, width * 6.83, 1.89, kf * sin(t * PI), 0.74 * seed[k + 4])
    }
  }
  function diamond(c, across, vertical, r, dye, alpha, key = 0) {
    if (alpha < 0.01 || r < 0.01) return
    for (let i = 0; i < 4; i++) {
      const n = (i * PI) / 2
      o1.copy(c)
        .addScaledVector(across, r * cos(n))
        .addScaledVector(vertical, r * sin(n))
      o2.copy(c)
        .addScaledVector(across, -r * sin(n))
        .addScaledVector(vertical, r * cos(n))
      strand(o1, o2, 0.013 * r, dye, alpha, 0, 0, key + i)
      if (r > 0.75) {
        d1.copy(c).lerp(o1, 0.91)
        p1.copy(c).lerp(o2, 0.91)
        strand(d1, p1, 0.004 * r, 1.95, 0.83 * alpha)
        d1.copy(o1).lerp(o2, 0.17)
        p1.copy(o1).lerp(o2, 0.75)
        strand(d1, p1, 0.022 * r, dye, 0.78 * alpha)
        star(o1, 0.13 * r, dye, alpha, 0.03)
      }
    }
  }
  function mirror(c, across, vertical, r, dye, alpha, key) {
    diamond(c, across, vertical, r, dye, alpha, key)
    if (alpha < 0.01 || r < 0.01) return
    for (let j = 0; j <= broad.n; j++) {
      const u = j / broad.n,
        k = 1 - abs(2 * u - 1)
      broad.points[j].copy(c).addScaledVector(vertical, r * (2 * u - 1))
      broad.width[j] = r * k
    }
    broad.finish(2, dye, alpha * 0.55, key, across, 0.19)
    for (let i = 0; i < 4; i++) {
      const n = (i * PI) / 2
      p1.copy(c)
        .addScaledVector(across, r * cos(n) * 0.83)
        .addScaledVector(vertical, r * sin(n) * 0.83)
      d1.copy(c)
        .addScaledVector(across, -r * sin(n) * 0.83)
        .addScaledVector(vertical, r * cos(n) * 0.83)
      // Convex cut crystal, indented at each meridian.
      for (let j = 0; j <= broad.n; j++) {
        const u = j / broad.n,
          k = 4 * u * (1 - u)
        broad.points[j].lerpVectors(p1, d1, u).lerp(c, -0.36 * k)
        broad.width[j] = r * (0.012 + 0.094 * k)
      }
      broad.finish(3, dye, alpha, key + i, vertical, 0.27, -0.36)
    }
  }
  // Tip and hilt are recorded after the entire skin has been evaluated.
  // Reconstruct the blade span even as the shoulder reverses in midair.
  function cut(a, f, span) {
    const marks = cuts[a.id]
    let gain = 0
    for (let i = 0; i < marks.length; i++) {
      const d = f - marks[i]
      gain = max(gain, life(d, -9, -3, 3, 15))
    }
    if (gain < 0.003 || span < 0.002) return
    const isDash = a.id === 'dash'
    const dt = min(span, a.id === 'r' ? 0.23 : 0.177)
    const t = a.t
    const scale = (isDash ? 0.34 : a.id === 'r' ? 1.29 : 1) * gain
    for (let k = 0; k < 3; k++) {
      for (let j = 0; j <= broad.n; j++) {
        const u = j / broad.n,
          time = t - u * dt
        prevTip.at(time, a0)
        prevBase.at(time, b0)
        const axis = axes[j].subVectors(a0, b0).normalize()
        const env = (1 - s(0.51, 1, u)) * (0.42 + 0.58 * s(0, 0.18, u))
        const spread = k === 0 ? 0.49 : k === 1 ? 0.081 : 0.048
        const lag = k === 0 ? -0.32 : k === 1 ? 0.086 : -0.81
        broad.points[j].copy(a0).addScaledVector(axis, scale * (lag + 0.084 * sin(u * 7 + k) * u))
        broad.width[j] = scale * spread * env
      }
      broad.finish(
        k ? 4 : 1,
        k === 2 ? 1.78 : k ? 0.13 : 0.34,
        gain * (k === 2 ? 0.83 : 1),
        k * 0.367,
        side,
        k ? 0.56 : 0.112,
        0,
        axes,
      )
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= wire.n; j++) {
        const u = j / wire.n,
          ts = t - u * dt
        prevTip.at(ts, a0)
        prevBase.at(ts, b0)
        wire.points[j]
          .lerpVectors(a0, b0, i * 0.21 - 0.037 * sin(u * 4 + i))
          .addScaledVector(side, 0.092 * u * sin(6 * u + i))
        wire.width[j] = (0.003 + 0.012 * seed[i]) * gain * (1 - u * u)
      }
      wire.finish(0, i === 2 ? 2 : 0.18, gain * (i ? 0.52 : 0.98), i * 0.137, up, 0.9)
    }
    star(rig.tip, 0.27 * gain, 0.25, 0.88 * gain, 0.25)
  }
  function imprint(at, age, scale, heading = 1) {
    if (age < 0 || age > 1) return
    const grow = 1 - (1 - age) ** 4
    for (let i = 0; i < 7; i++) {
      const a = (TAU * i) / 7 + seed[i + 23] * 0.44 + heading
      const d = scale * (0.43 + seed[15 + i] * 0.57) * grow
      for (let j = 0; j <= wire.n; j++) {
        const u = j / wire.n
        const theta = a + (seed[34 + j + i * 18] - 0.5) * 0.059
        wire.points[j].set(
          at.x + sin(theta) * d * u,
          base.y + 0.033 + 0.006 * seed[j],
          at.z + cos(theta) * d * u,
        )
        wire.width[j] = (0.009 + 0.011 * seed[i + j]) * (1 - u) * scale * 0.33
      }
      wire.finish(0, i % 3 === 0 ? 1.68 : 0.4, (1 - age) * 0.68, i, side, 0.71)
    }
  }
  function breaker(at, age, size, number, twist, dye) {
    if (age < 0 || age > 1) return
    const jump = 1 - (1 - s(0, 0.43, age)) ** 2
    for (let i = 0; i < number; i++) {
      const k = 275 + i * 5
      const a = (TAU * i) / number + seed[k] * 0.42 + twist
      const length = (0.41 + 0.69 * seed[k + 1]) * size
      const curl = (0.16 + 0.47 * seed[k + 2]) * (i % 2 === 0 ? 1 : -1)
      const lift = (0.27 + 0.76 * seed[k + 3]) * (1 - s(0.24, 1, age)) * (i % 3 === 0 ? 1 : 0.58)
      const turn = 1.31 * age
      const opacity = life(age, 0, 0.061, 0.27, 0.87 + 0.13 * seed[k + 4])
      wing.set(cos(a), 0.5, -sin(a))
      for (let j = 0; j <= broad.n; j++) {
        const u = j / broad.n,
          h = 4 * u * (1 - u)
        const t = a + curl * u + 0.184 * sin(5 * u + turn)
        const r = length * (jump * 0.86 * s(0, 1.07, u) + u * age * 0.46 + age * 0.22)
        const y = length * (jump * lift * u * (0.69 + 0.48 * h) + 0.033 * sin(11 * u + age * 5 + i) * h)
        broad.points[j].set(at.x + sin(t) * r, base.y + 0.025 + y, at.z + cos(t) * r)
        broad.width[j] = length * (0.139 + 0.093 * seed[k + 4]) * sqrt(h) * (1 - 0.47 * u) * jump
      }
      broad.finish(
        i % 4 === 1 ? 3 : 2,
        i % 3 === 0 ? 0.83 : dye,
        opacity,
        i * 0.61,
        wing,
        0.36,
        curl * 2.3,
      )
      if (i % 2 === 0) {
        for (let j = 0; j <= wire.n; j++) {
          const u = j / wire.n
          wire.points[j]
            .copy(broad.points[Math.round(u * broad.n)])
            .addScaledVector(wing, sin(PI * u) * length * 0.074)
          wire.width[j] = 0.004 * size * sin(PI * u)
        }
        wire.finish(0, i % 4 === 0 ? 1.86 : 0.08, opacity * 0.88, i * 0.11, up, 0.82)
      }
    }
  }
  const ultimate = invertedSea({
    rig,
    side,
    forward,
    up,
    front,
    base,
    target,
    broad,
    wire,
    flecks,
    air,
    ghost,
    seed,
    star,
    strand,
    diamond,
    burst,
    breaker,
    ray,
    imprint,
    mobile,
  })
  function twins(a, f) {
    const thrust = a.id === 'q'
    const release = thrust ? 21 : 18
    const size = thrust ? 1.21 : 0.69
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1,
        at = release + 7 * i,
        d = f - at
      const show = life(d, -17, -5, 1, 14)
      if (!show) continue
      const spread = s(-18, -5, d)
      centre.copy(target).addScaledVector(side, sign * (thrust ? 2.33 : 1.67) * spread)
      centre.y += 0.24 + sign * 0.39 + (thrust ? 0 : 0.7)
      axis
        .copy(forward)
        .addScaledVector(side, -sign * 0.44)
        .normalize()
      mirror(centre, axis, up, size * spread, i ? 0.86 : 0.14, show, i)
      const reach = s(-8, 0, d) + 0.28 * s(0, 7, d)
      p.copy(centre).lerp(target, reach)
      dir.subVectors(target, centre).normalize()
      start.copy(p).addScaledVector(dir, -1.48 * size)
      ghost.sword(start, p, forward, i * 0.84, show, 0.48)
      ray(centre, p, 0.27 * size, i * 0.76, life(d, -8, -1, 3, 12), i)
      star(centre, 0.61 * size, i * 0.91, life(d, -10, -4, 0, 9))
      if (thrust) {
        for (let j = 0; j < 3; j++)
          strand(
            centre,
            rig.hand,
            0.012 - 0.002 * j,
            j ? 0.22 : 1.85,
            life(d, -17, -10, -6, 1),
            sign * j * 0.25,
            (j - 1) * 0.32,
            j,
          )
      }
    }
    if (thrust) {
      const hit = life(f, 31, 39, 43, 57)
      start.copy(base).addScaledVector(side, -2.8).addScaledVector(up, 0.17)
      end.copy(target).addScaledVector(side, 2.86).addScaledVector(up, 1.41)
      ray(start, end, 0.42, 0.04, hit)
      imprint(target, (f - 40) / 27, 2.95, 0.29)
    }
  }
  function skylark(f) {
    const lift = life(f, 6, 17, 25, 49)
    if (lift > 0.004) {
      // The launch crease climbs from the sole to the crown, then peels away.
      for (let i = 0; i < 2; i++) {
        const sign = i ? -1 : 1
        for (let j = 0; j <= broad.n; j++) {
          const u = j / broad.n,
            t = u * s(6, 25, f),
            d = (0.76 + 1.94 * t * t) * sign
          broad.points[j]
            .copy(base)
            .addScaledVector(side, d)
            .addScaledVector(forward, 0.62 - t * 1.73)
          broad.points[j].y += t * 4.7
          broad.width[j] = sin(u * PI) * 0.51
        }
        broad.finish(3, i * 0.88, lift, 0.17 + i, side, 0.29, sign * 0.68)
      }
    }
    for (let i = 0; i < 3; i++) {
      const d = f - 82 - 6 * i,
        k = i - 1,
        launch = s(-9, 0.5, d)
      const show = life(d, -35, -19, 1, 16)
      if (!show) continue
      centre
        .copy(target)
        .addScaledVector(side, 2.18 * k)
        .addScaledVector(forward, k ? 0.89 : -1.24)
      centre.y += 2.19 - 0.36 * abs(k) + 0.137 * sin(0.16 * f + i)
      p.copy(centre).lerp(target, launch + 0.28 * s(0, 6, d))
      dir.subVectors(target, centre).normalize()
      start.copy(p).addScaledVector(dir, -1.71)
      ghost.sword(start, p, forward, (i % 2) * 0.86, show, 0.87)
      star(start, 0.34, 0.32, show)
      ray(centre, p, 0.31, (i % 2) * 0.65, life(d, -8, -1, 3, 14), i)
    }
    if (f >= 61 && f <= 113) {
      const charge = life(f, 61, 78, 100, 113)
      p.copy(target).addScaledVector(up, -0.93)
      diamond(p, side, forward, 2.67 * charge, 0.49, charge)
    }
    breaker(target, (f - 102) / 37, 3.34, 13, 0.67, 0.18)
    imprint(target, (f - 104) / 35, 4.1, 0.56)
  }
  function stillWater(a, f) {
    const size = s(1, 11, f),
      shade = a.parried ? 1.92 : 0.87
    const bias = life(f, 1, 8, 22, 33)
    if (bias > 0.01) {
      centre
        .copy(base)
        .addScaledVector(forward, min(1.03, a.range * 0.69))
        .addScaledVector(up, 1.12)
      mirror(centre, side, up, 1.27 * size, shade, bias, 0.68)
      if (a.parried) star(centre, 1.63, 1.85, bias)
    }
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? 1 : -1,
        high = i > 1 ? 1 : -1
      const t = s(21, 44, f) - s(52, 62, f)
      const show = life(f, 24, 41, 58, 70)
      if (!show) continue
      p.copy(target)
        .addScaledVector(side, sign * 1.67 * t)
        .addScaledVector(up, high * 1.19 * t)
      p.addScaledVector(forward, sign * high * 0.91 * t)
      q.copy(p)
        .addScaledVector(side, sign * 1.21)
        .addScaledVector(up, high * 0.79)
        .addScaledVector(forward, sign * high * 0.67)
      ghost.sword(q, p, forward, (i % 2) * 0.76, show, 0.31)
      strand(q, target, 0.023, shade, show * 0.67)
      if (i < 2) {
        start
          .copy(target)
          .addScaledVector(side, -3.61)
          .addScaledVector(up, sign * 2.22)
        end
          .copy(target)
          .addScaledVector(side, 3.61)
          .addScaledVector(up, -sign * 2.22)
        ray(start, end, a.parried ? 0.72 : 0.4, i ? shade : 0.21, life(f, 53, 62, 66, 84), 0.24 + i)
      }
    }
    breaker(target, (f - 61) / 35, a.parried ? 4.37 : 2.85, 10, 0.3, shade)
    imprint(target, (f - 62) / 35, 3.8, 0.15)
  }

  function reset() {
    water.clear()
    for (const group of groups) group.clear()
    prevTip.reset()
    prevBase.reset()
    was = null
    if (active) glow.intensity = 0
    active = false
  }
  function update(g) {
    const a = g.action
    if (!a?.glass || g.bare || !rig.blade.visible) {
      if (active) reset()
      return
    }
    if (a !== was) {
      reset()
      was = a
    }
    active = true
    water.clear()
    for (const group of groups) group.clear()
    const id = a.id,
      t = a.t,
      f = t * 60
    clock.value = t
    const y = g.field?.elevation || 0
    base.set(g.x, y, g.z)
    target.set(0, 1.03, 0)
    forward.set(sin(a.dir), 0, cos(a.dir))
    side.set(cos(a.dir), 0, -sin(a.dir))
    front.copy(forward).addScaledVector(side, 0.39).normalize()
    const span = prevTip.push(t, rig.tip)
    prevBase.push(t, rig.gem)
    if (id !== 'r' || f >= 150) cut(a, f, span)
    if (id === 'e' || id === 'f' || id === 'r') water.update(id, f, target)
    if (id === 'q' || id === 'c') twins(a, f)
    if (id === 'e') skylark(f)
    if (id === 'f') stillWater(a, f)
    if (id === 'r') ultimate(f, pipe.reduced)
    let light = 0
    for (let i = 0; i < a.move.hit.length; i++) {
      const d = f - 60 * a.move.hit[i]
      const major = id === 'r' || (i === a.move.hit.length - 1 && (id === 'f' || id === 'e'))
      const size = major ? 1.73 : id === 'a' ? 0.83 : 1.12
      if (d < 0 && d >= -14 && id !== 'r') {
        const tension = life(d, -14, -7, -5, 1)
        star(rig.gem, 0.29, 0.2, tension)
        for (let j = 0; j < 12; j++) {
          const u = s(-11 - seed[55 + j] * 4, 0.1, d),
            ang = TAU * seed[91 + j]
          v.set(cos(ang), sin(ang), seed[38 + j] * 2 - 1)
          p.copy(rig.gem).addScaledVector(v, 0.81 * (1 - u))
          flecks.put(p, v, 0.006, 0.057, 0.57, tension, 0.87)
        }
      }
      if (!(a.confirmed & (1 << i)) || d < 0 || d > 41) continue
      if (id === 'r' && i === 0) continue
      const fade = 1 - s(1, major ? 13 : 8, d)
      light = max(light, fade * size)
      star(target, size * (0.73 + 0.72 * s(0, 4, d)), i % 2 ? 0.72 : 1.71, fade, 0.53 * (i % 2 ? 1 : -1))
      burst(target, d / (major ? 39 : 23), size * 1.71, 1, i * 237, major ? 116 : 48)
      if (!major && d <= 13) {
        const sign = i % 2 ? 1 : -1
        p.copy(target)
          .addScaledVector(side, -1.73)
          .addScaledVector(up, -sign * 0.76)
        q.copy(target)
          .addScaledVector(side, 1.82)
          .addScaledVector(up, sign * 0.81)
        strand(p, q, 0.024, 1.82, fade)
      }
    }
    glow.position.copy(light > 0.51 ? target : rig.gem)
    glow.color.set(0x68d9ff)
    glow.intensity = light * 3.9 + rig.charge.value * 1.08
    for (const group of groups) group.draw()
  }
  return {
    update,
    reset,
    warm() {
      for (const mesh of root.children) mesh.visible = true
    },
    dispose() {
      reset()
      for (const mesh of root.children) {
        if (mesh.geometry !== rig.blade.geometry) mesh.geometry.dispose()
        mesh.material.dispose()
        if (mesh.isInstancedMesh) mesh.dispose()
      }
      root.removeFromParent()
    },
  }
}
