import * as T from 'three'
import { V, rng, TAU } from '../mesh.js'
import { bevels } from './bevels.js'
import { cleaver } from './cleaver.js'
import { strokes, nacre } from './strokes.js'
import { wake } from './wake.js'
import { volumes, phantoms, fragments } from './volume.js'
import { s, stillFrame, tideFrame } from './moves.js'
import { surf } from './surf.js'
import { invertedSea } from './sea.js'
import { shatter } from './shatter.js'
import { returnStroke } from './return.js'

const { sin, cos, min, max, abs, sqrt, PI } = Math
export const life = (f, a, b, c, d) => s(a, b, f) * (1 - s(c, d, f))
const cuts = {
  a: [13],
  b: [12, 26],
  c: [39],
  q: [40],
  e: [17, 42, 59, 104],
  f: [32, 62, 87, 108, 194, 229],
  r: [164, 208, 244],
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
    'Mirrors and light shafts',
    16,
    mobile ? 18 : 32,
    mobile ? 8 : 12,
    47,
  )
  const edge = volumes(root, pipe, clock, 'Sword light', 3, mobile ? 40 : 72, mobile ? 10 : 16, 55, nacre)
  const wire = volumes(root, pipe, clock, 'Mercury threads', mobile ? 86 : 159, mobile ? 8 : 17, 5, 57)
  const ghost = phantoms(root, pipe, rig),
    flecks = fragments(root, pipe),
    air = fragments(root, pipe, true)
  const art = wake(root, pipe, rig, clock)
  const { ray, plume, crest } = art
  const keel = cleaver(root, pipe, clock)
  const mounts = bevels(root, pipe, clock)
  const water = surf(root, pipe)
  const rand = rng(177451),
    seed = Float32Array.from({ length: 8192 }, rand)
  const glass = shatter(root, pipe, seed)
  const groups = [broad, edge, wire, ghost, flecks, air, art, keel, mounts]
  const up = new V(0, 1, 0),
    forward = new V(),
    side = new V(),
    base = new V(),
    target = new V(),
    front = new V()
  const p0 = new V(),
    d0 = new V(),
    p1 = new V(),
    d1 = new V(),
    o1 = new V(),
    o2 = new V()
  const glint = new V(),
    start = new V(),
    end = new V(),
    dir = new V()
  const p = new V(),
    q = new V(),
    v = new V(),
    axis = new V(),
    centre = new V()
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
  function star(at, r, dye, alpha, lean = 0.21) {
    if (alpha < 0.006 || r < 0.004) return
    for (let j = 0; j < 3; j++) {
      const theta = lean + j * PI * 0.5
      if (j < 2) glint.copy(side).multiplyScalar(cos(theta)).addScaledVector(up, sin(theta))
      else glint.copy(forward).addScaledVector(up, -0.34).normalize()
      const h = r * (j === 0 ? 1 : j === 1 ? 0.68 : 0.45)
      flecks.put(at, glint, r * 0.014, h * 0.79, dye, alpha, 1.33)
      flecks.put(at, glint, r * 0.048, h * 0.31, dye, 0.41 * alpha, 1.08)
    }
  }
  function burst(at, age, size, weight, offset = 0, count = 52) {
    if (age < 0 || age > 1.14 || weight < 0.01) return
    for (let i = 0; i < count; i++) {
      const k = (offset + 7 * i) % 8100
      const t = (age - 0.14 * seed[k + 1]) / (0.46 + seed[k + 2] * 0.55)
      if (t < 0 || t > 1) continue
      // Flat, opposed fans of spray. Each chip follows a ballistic arc
      // and the length follows its velocity, leaving fine needles on exit.
      const sign = i % 2 ? 1 : -1
      const tilt = 0.22 + 0.49 * seed[offset % 8100]
      const dev = (seed[k] - 0.5) * (i % 5 ? 0.84 : 2.81)
      const angle = (i % 7 ? 1 : -1) * tilt + dev
      const r = (0.36 + 0.91 * seed[k + 3]) * size
      const fly = 1 - (1 - t) ** 3
      d0.copy(side)
        .multiplyScalar(sign * cos(angle))
        .addScaledVector(forward, (seed[k + 4] - 0.5) * 1.46)
      d0.y = sign * sin(angle) + 0.21
      p0.copy(at).addScaledVector(d0, r * fly)
      p0.y -= size * 0.63 * t * t
      if (p0.y < base.y + 0.012) continue
      d0.y -= 1.08 * t
      const fade = weight * (1 - s(0.16, 1, t))
      const chip = i % 5 === 0
      const width = (0.003 + 0.017 * seed[k + 5] ** 2) * size * (chip ? 0.69 : 0.28) * (1 - 0.61 * t)
      const length = chip ? 3.13 * width : size * (0.015 + 0.18 * seed[k + 6] ** 2) * (1 - t) ** 2
      flecks.put(p0, d0, width, length, i % 7 === 0 ? 1.87 : seed[k + 2] * 0.76, fade, chip ? 0.49 : 1.13)
      if (i % 23 === 1) star(p0, 0.061 * size, 1.82, fade * sin(t * PI), 0.47 * seed[k + 4])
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
      strand(o1, o2, 0.008 * r, dye, alpha, 0, 0, key + i)
      if (r > 0.75) {
        d1.copy(c).lerp(o1, 0.91)
        p1.copy(c).lerp(o2, 0.91)
        strand(d1, p1, 0.004 * r, 1.95, 0.83 * alpha)
        d1.copy(o1).lerp(o2, 0.17)
        p1.copy(o1).lerp(o2, 0.75)
        strand(d1, p1, 0.012 * r, dye, 0.78 * alpha)
        star(o1, 0.08 * r, dye, alpha, 0.03)
      }
    }
  }
  function mirror(c, across, vertical, r, dye, alpha, key, flex) {
    if (alpha < 0.01 || r < 0.01) return
    mounts.fit(c, across, vertical, r, dye, alpha, flex)
    diamond(c, across, vertical, r, dye, alpha * 0.77, key)
    for (let j = 0; j <= broad.n; j++) {
      const u = j / broad.n,
        k = 1 - abs(2 * u - 1)
      broad.points[j].copy(c).addScaledVector(vertical, r * (2 * u - 1))
      broad.width[j] = r * k
    }
    broad.finish(2, dye, alpha, flex, across, 0.16)
    // Separate the back silvering in depth. The bevels splay open first.
    dir.crossVectors(across, vertical).normalize()
    v.copy(c).addScaledVector(dir, -r * (0.22 + 0.37 * flex))
    for (let j = 0; j < 4; j++) {
      const h = j * PI * 0.5
      p1.copy(v)
        .addScaledVector(across, r * 0.931 * cos(h))
        .addScaledVector(vertical, r * 0.931 * sin(h))
      d1.copy(v)
        .addScaledVector(across, -r * 0.931 * sin(h))
        .addScaledVector(vertical, r * 0.931 * cos(h))
      strand(p1, d1, r * (0.003 + 0.011 * flex), 0.29, alpha * (0.66 + 0.31 * flex))
      d1.copy(c)
        .addScaledVector(across, r * cos(h))
        .addScaledVector(vertical, r * sin(h))
      strand(p1, d1, r * 0.007, 0.12, alpha * 0.58)
    }
    // Two fine opposing needles and four loose, bright corners. Keep
    // the reflected image and the conjured blade clear in the centre.
    p1.copy(c).addScaledVector(vertical, -1.16 * r)
    d1.copy(c).addScaledVector(vertical, 1.16 * r)
    strand(p1, d1, r * 0.007, 1.77, alpha * 0.69)
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5
      p1.copy(c)
        .addScaledVector(across, r * cos(a))
        .addScaledVector(vertical, r * sin(a))
      d1.copy(across).multiplyScalar(cos(a)).addScaledVector(vertical, sin(a))
      flecks.put(p1, d1, 0.024 * r, 0.18 * r, i % 2 ? 1.72 : 0.21, alpha, 1.18)
      star(p1, 0.16 * r, 0.19, alpha, 0.73)
    }
  }
  // Leave the slash in the air briefly as the hand recovers. Clamp the
  // history to this stroke, so a return cut cannot fold into the first.
  function cut(a, f, span) {
    const marks = cuts[a.id]
    let gain = 0,
      age = 0,
      index = 0
    for (let i = 0; i < marks.length; i++) {
      const d = f - marks[i]
      const strength = life(d, -8, -2, 3, 14)
      if (strength > gain) {
        gain = strength
        age = d
        index = i
      }
    }
    if (gain < 0.003 || span < 0.002) return
    const r = a.id === 'r',
      dash = a.id === 'dash'
    const width = dash ? 0.49 : 1.38
    const warm = a.id === 'f' || (a.id === 'e' && index % 2) ? 0.89 : 0.03
    const end = a.t - max(0, age - 4) / 60
    const start = max(a.t - span, (marks[index] - 9) / 60, end - (r ? 0.196 : 0.154))
    art.swipe(start, end, gain, warm, 0.41 + 0.72 * life(age, -6, -1, 2, 9), width)
    star(rig.tip, 0.13 * gain, warm, 0.87 * gain, 0.43)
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
  const stroke = strokes(
    edge,
    wire,
    art,
    pipe.spearCamera,
    up,
    target,
    strand,
    star,
    flecks,
    seed,
    mobile,
  )
  const { across, out } = stroke
  const counter = returnStroke({
    rig,
    target,
    across,
    out,
    up,
    broad,
    edge,
    ghost,
    flecks,
    seed,
    star,
    strand,
    plume,
    ray,
    imprint,
  })
  const ultimate = invertedSea({
    rig,
    camera: pipe.spearCamera,
    side,
    forward,
    up,
    front,
    base,
    target,
    broad,
    flecks,
    air,
    ghost,
    seed,
    star,
    strand,
    diamond,
    burst,
    edge: keel.edge,
    crest,
    plume,
    ray,
    imprint,
    mobile,
  })
  function twins(a, f) {
    const thrust = a.id === 'q'
    const release = thrust ? 21 : 18
    const size = thrust ? 1.29 : 0.96
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1,
        at = release + 7 * i,
        d = f - at
      const show = life(d, -21, -9, 7, thrust ? 21 : 18)
      if (!show) continue
      const spread = s(-20, -8, d)
      centre
        .copy(target)
        .addScaledVector(across, sign * (thrust ? 2.49 : 1.69) * spread)
        .addScaledVector(out, sign * 0.38 - 0.17)
      centre.y += 0.43 + sign * (thrust ? 0.07 : 0.31) + (thrust ? 0 : 0.65)
      const flash = life(d, -10, -6, -3, 3)
      const flex = 0.91 * flash + 0.63 * s(5, 18, d)
      axis
        .copy(across)
        .addScaledVector(out, -sign * (1.61 - 0.86 * spread - 0.42 * flash) + 0.22 * s(4, 16, d))
        .normalize()
      mirror(centre, axis, up, size * spread, i ? 0.69 : 0.08, show, i, flex)
      if (flash) {
        star(centre, size * (0.46 + 1.29 * flash), 1.87, flash, 0.04)
        // Pointed reflection swept from the leading face to the boss.
        p1.copy(centre).lerp(target, 1.22 * s(-8, -1, d))
        star(p1, size * 0.83, 0.21, flash, 0.03)
        p1.copy(centre).addScaledVector(across, -1.5 * size)
        d1.copy(centre).addScaledVector(across, 1.5 * size)
        strand(p1, d1, 0.041 * size, 0.23, flash)
      }
      const reach = s(-8, 0, d) + 0.28 * s(0, 7, d)
      p.copy(centre).lerp(target, reach)
      dir.subVectors(target, centre).normalize()
      start.copy(p).addScaledVector(dir, -1.48 * size)
      ghost.sword(start, p, forward, i * 0.84, show, 0.48)
      ray(centre, p, 0.43 * size, i * 0.76, life(d, -8, -1, 3, 12), i)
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
      const gleam = life(f, 8, 17, 32, 44)
      if (gleam) {
        const width = s(8, 15, f) * 2.49
        for (let i = 0; i <= broad.n; i++) {
          const u = i / broad.n
          broad.points[i]
            .copy(target)
            .addScaledVector(across, (u * 2 - 1) * width)
            .addScaledVector(out, (u * 2 - 1) * 0.38 - 0.17)
          broad.points[i].y += 0.36 + 0.14 * u
          broad.width[i] = (0.12 + 0.79 * gleam) * (0.92 + 0.08 * sin(u * PI))
        }
        broad.finish(3, 0.18, 0.76 * gleam, s(13, 21, f) - s(22, 31, f), up, 0.17)
      }
      // When the two panels collapse, their common image snaps shut on the cut.
      const close = life(f, 23, 32, 37, 46)
      if (close) {
        const bank = 0.82 - 1.31 * s(24, 43, f)
        axis.copy(across).multiplyScalar(cos(bank)).addScaledVector(up, sin(bank))
        dir.copy(across).multiplyScalar(-sin(bank)).addScaledVector(up, cos(bank))
        centre.copy(target).addScaledVector(out, 0.84)
        diamond(centre, axis, dir, close * (1.74 - 0.93 * s(29, 42, f)), 0.38, close * 0.81)
      }
      const hit = life(f, 31, 39, 43, 57)
      start
        .copy(target)
        .addScaledVector(across, -3.37)
        .addScaledVector(up, -0.96)
        .addScaledVector(out, 0.79)
      end.copy(target).addScaledVector(across, 3.37).addScaledVector(up, 1.78).addScaledVector(out, -0.72)
      ray(start, end, 0.17, 0.04, hit * 0.67)
      imprint(target, (f - 40) / 27, 2.95, 0.29)
    }
  }
  function skylark(f) {
    const lift = life(f, 7, 17, 21, 42)
    if (lift > 0.004) {
      for (let i = 0; i < 2; i++) {
        const sign = i ? 1 : -1
        const rise = s(7 + i * 2, 24 + i * 2, f)
        start
          .copy(base)
          .addScaledVector(forward, 0.76)
          .addScaledVector(side, -sign * 0.56)
        end
          .copy(start)
          .addScaledVector(side, sign * 2.27 * rise)
          .addScaledVector(forward, -1.21 * rise)
        end.y += 4.33 * rise
        axis.copy(side).multiplyScalar(sign)
        plume(start, end, axis, 1.33 * rise, sign * 0.24, i * 0.41, lift, i + 0.31)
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
        .addScaledVector(across, 1.94 * k)
        .addScaledVector(out, k ? -0.091 : 1.42)
      centre.y += 2.19 - 0.36 * abs(k) + 0.137 * sin(0.16 * f + i)
      p.copy(centre).lerp(target, launch + 0.28 * s(0, 6, d))
      dir.subVectors(target, centre).normalize()
      start.copy(p).addScaledVector(dir, -1.71)
      ghost.sword(start, p, forward, (i % 2) * 0.86, show, 0.87)
      const gleam = life(d, -15, -9, -6, 1)
      star(start, 0.34 + 0.61 * gleam, 0.32, show)
      q.copy(centre).addScaledVector(dir, -2.06)
      plume(q, p, across, 0.72 * gleam, 0.46 * k, i === 1 ? 0.75 : 0.09, gleam, 0.33 * i)
      strand(q, p, 0.026, i === 1 ? 1.88 : 0.23, gleam)
      if (gleam) star(p, 0.41, 0.19, gleam, 0.72 * k)
      ray(centre, p, 0.31, (i % 2) * 0.65, life(d, -8, -1, 3, 14), i)
    }
    if (f >= 61 && f <= 113) {
      const charge = life(f, 61, 78, 100, 113)
      p.copy(target).addScaledVector(up, -0.93)
      diamond(p, side, forward, 2.67 * charge, 0.49, charge)
      const lid = life(f, 60, 75, 98, 111)
      const drop = s(94, 105, f)
      p.y += 3.18 + 0.51 * lid - 3.37 * drop
      axis
        .copy(out)
        .multiplyScalar(-1)
        .addScaledVector(up, 0.24 + 0.16 * s(66, 83, f) - 0.34 * drop)
        .normalize()
      const opening = life(f, 71, 78, 93, 98) * (0.42 + 0.17 * cos(((f - 82) * PI) / 3))
      const radius = (1.94 + 0.19 * opening) * lid
      mirror(p, across, axis, radius, 0.32, 0.87 * lid, 0.38, opening + 0.78 * drop)
      // Echo the corners into the floor. Light runs down the cage in
      // sequence with the three blades and reaches ground as the lid falls.
      for (let i = 0; i < 4; i++) {
        const angle = i * PI * 0.5
        start
          .copy(p)
          .addScaledVector(across, cos(angle) * radius)
          .addScaledVector(axis, sin(angle) * radius)
        end.copy(start).setY(0.088)
        const gleam = life(f, 70, 79 + 2 * i, 94, 104)
        q.lerpVectors(start, end, s(70 + i * 2, 95 + i * 2, f))
        strand(start, end, 0.009, 0.56, lid * 0.61)
        strand(start, q, 0.021, 0.21, gleam * 0.71)
        star(q, 0.23, 0.33, gleam, 0.046)
      }
    }
    const fall = (f - 104) / 36
    crest(target, forward, side, 0.75, fall, 1.74, 3.32, 2.45, 0.27)
    crest(target, forward, side, -1.35, fall, 1.65, 2.27, 2.67, 0.76)
    crest(target, forward, side, 2.89, fall, 1.78, 1.15, 2.45, 0.39)
    const pillar = life(f, 98, 104, 107, 123)
    start.copy(target).addScaledVector(up, -1)
    end.copy(target).addScaledVector(up, 6.83)
    ray(start, end, 0.76, 0.06, pillar, 0.3)
    imprint(target, (f - 104) / 35, 4.1, 0.56)
  }
  function stillWater(a, f, field) {
    water.update('f', f, target, forward, side)
    counter(a, f, field)
    if (f >= 97) return
    const size = s(1, 11, f),
      shade = a.parried ? 1.92 : 0.87
    const bias = life(f, 1, 8, 22, 33)
    if (bias > 0.01) {
      centre
        .copy(base)
        .addScaledVector(forward, min(1.03, a.range * 0.69))
        .addScaledVector(up, 1.12)
      axis.copy(across).addScaledVector(out, 0.43).normalize()
      mirror(centre, axis, up, 1.27 * size, shade, bias, 0.68, life(f, 12, 21, 26, 34))
      if (a.parried) star(centre, 1.63, 1.85, bias)
    }
    // Unseat the four corners and carry them from the guard to the
    // reflected blades. They follow different arcs in front and behind.
    const hinge = life(f, 20, 28, 39, 52)
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? 1 : -1,
        high = i > 1 ? 1 : -1
      const t = s(21, 44, f) - s(52, 62, f)
      const show = life(f, 24, 41, 58, 70)
      if (show) {
        p.copy(target)
          .addScaledVector(side, sign * 1.67 * t)
          .addScaledVector(up, high * 1.19 * t)
        p.addScaledVector(forward, sign * high * 0.91 * t)
        q.copy(p)
          .addScaledVector(side, sign * 1.21)
          .addScaledVector(up, high * 0.79)
          .addScaledVector(forward, sign * high * 0.67)
        if (hinge) {
          const roll = s(21, 44 + i * 2, f)
          start
            .copy(base)
            .addScaledVector(forward, min(1.03, a.range * 0.69))
            .addScaledVector(up, 1.12 + 0.69 * high)
            .addScaledVector(across, sign * 0.74)
          end
            .lerpVectors(start, q, roll)
            .addScaledVector(up, 1.63 * sin(PI * roll))
            .addScaledVector(across, sign * 1.11 * sin(PI * roll))
          start.lerp(q, roll * 0.74)
          plume(start, end, up, 0.81 * hinge, 0.51 * sign, high > 0 ? 0.63 : 0.15, 0.84 * hinge, i)
          star(end, 0.39, 1.82, hinge, 0.47 * sign)
        }
        ghost.sword(q, p, forward, (i % 2) * 0.76, show, 0.31)
        strand(q, target, 0.023, shade, show * 0.67)
      }
      if (i < 2 && f >= 46 && f < 86) {
        const age = f - (i ? 56 : 46)
        const speed = s(0, i ? 7 : 10, age)
        const splinter = s(11, 26, age)
        const span = i ? 4.94 : 5.39
        const left = i ? 3.47 : -1.78
        const right = i ? -2.43 : 2.74
        const spread = i ? life(f, 56, 62, 69, 85) : life(f, 46, 55, 60, 76)
        // Run outwards from the crossing in two banks, with the leading
        // edge moving faster. Only one cleft is open at a time until f56.
        const lead = 0.11 + 0.94 * speed + 0.24 * splinter
        const tail = 0.05 + 0.94 * s(2, 11, age) + 0.31 * splinter
        start
          .copy(target)
          .addScaledVector(across, -span * (i ? lead : tail))
          .addScaledVector(out, i ? -0.28 : 0.64)
          .addScaledVector(up, left * (i ? lead : tail) + 0.29 * splinter)
        end
          .copy(target)
          .addScaledVector(across, span * (i ? tail : lead))
          .addScaledVector(out, i ? 0.53 : -0.92)
          .addScaledVector(up, right * (i ? tail : lead) - 0.31 * splinter)
        ray(
          start,
          end,
          (a.parried ? 2.08 : i ? 1.62 : 1.74) * (0.47 + 0.53 * spread),
          i ? min(shade, 1) : 0.08,
          spread,
          0.24 + i,
          true,
        )
        star(i ? start : end, 0.69, 1.73, spread * (1 - splinter))
        // A narrow low reflection lags the main cut. The two edges
        // separate in projection as the reflected edge sinks.
        if (!i && spread > 0.01) {
          const wake = s(49, 61, f)
          for (let j = 0; j <= broad.n; j++) {
            const u = j / broad.n
            broad.points[j].lerpVectors(start, end, u).addScaledVector(out, 0.29 + 0.76 * wake)
            broad.points[j].y += (0.22 * wake - 0.06) * (1 - u) - 0.18 * wake * u
            broad.points[j].y -= wake * (u - 0.33) * (4.18 + 1.93 * u)
            broad.width[j] = spread * (0.064 + 0.19 * wake) * 4 * u * (1 - u)
          }
          broad.finish(1, 0.73, spread * 0.73, 1.64, up, 0.24, 0.17)
        }
        // The receding banks twist into separate, torn points.
        for (let j = 0; j < 5; j++) {
          const k = 108 + j * 3 + i * 18
          const lean = j % 2 ? 1 : -1
          const bend = lean * (0.23 + s(56, 78, f) * 1.03)
          p1.lerpVectors(start, end, 0.21 + 0.59 * seed[k])
          d1.lerpVectors(start, end, j % 2 ? 1.06 : -0.09)
            .addScaledVector(up, bend * seed[k + 1])
            .addScaledVector(out, lean * 0.4)
          p1.y += 0.42 * lean * seed[k + 1]
          plume(p1, d1, up, (0.31 + 0.77 * seed[k + 2]) * spread, lean * 0.57, i * 0.68, spread * 0.87, k)
        }
        // A fragment peels off each bevel after the four reflections collide.
        const split = s(56, 77, f)
        q.lerpVectors(start, end, 0.28).addScaledVector(up, sign * 0.6 * split)
        p.copy(end).addScaledVector(forward, -0.64 * split)
        plume(q, p, up, 1.53 * split, 0.43 * sign, i * 0.84, spread * split, 0.49 * i)
      }
    }
    const returnAge = (f - 62) / 35,
      reach = a.parried ? 3.36 : 2.13
    crest(target, forward, side, -1.36, returnAge, reach, 1.43, 2.39, 0.13)
    crest(target, forward, side, 1.78, returnAge, reach, 1.13, 2.48, 0.66)
    imprint(target, (f - 62) / 35, 3.8, 0.15)
  }

  // A struck mirror sheds its two bevels in opposite directions.
  // The shorter bevel turns away while the tip catches the light.
  function splinter(at, d, tilt, size, key) {
    const age = d / 16
    const split = 1 - (1 - age) ** 3
    const flash = 1 - s(0.22, 1, age)
    for (let j = 0; j < 2; j++) {
      const sign = j ? 1 : -1
      const theta = tilt + sign * 0.31 * split
      const reach = sign * size * split * (j ? 2.13 : 1.48)
      dir.copy(side).multiplyScalar(cos(theta)).addScaledVector(up, sin(theta))
      axis.copy(up).multiplyScalar(cos(theta)).addScaledVector(side, -sin(theta))
      p.copy(at)
        .addScaledVector(dir, reach * (0.17 + 0.49 * age))
        .addScaledVector(forward, -0.48)
      q.copy(at)
        .addScaledVector(dir, reach)
        .addScaledVector(forward, -0.67 + reach * 0.14)
      plume(
        p,
        q,
        axis,
        0.83 * size * split,
        sign * (age * 2.12 - 0.43),
        j ? 0.05 : 0.72,
        flash * 0.92,
        key + j * 0.62,
      )
      star(q, size * 0.19, j ? 1.83 : 0.18, flash * split, theta)
    }
  }
  function clearStroke() {
    water.clear()
    for (const group of groups) group.clear()
    art.forget()
    was = null
    if (active) glow.intensity = 0
    active = false
  }
  function reset() {
    clearStroke()
    glass.reset()
  }
  function update(g) {
    const a = g.action
    if (!a?.glass || g.bare || !rig.blade.visible) {
      if (active) clearStroke()
      if (g.glass && !g.bare && rig.blade.visible) glass.update(g)
      else glass.reset()
      return
    }
    if (a !== was) {
      clearStroke()
      was = a
      stroke.open()
    }
    active = true
    water.clear()
    for (const group of groups) group.clear()
    const id = a.id,
      t = a.t,
      f = t * 60
    const flow = id === 'r' ? tideFrame(a, g.stop) : id === 'f' ? stillFrame(a, g.stop) : f
    glass.update(g, id === 'f' ? flow : null, across, out)
    clock.value = flow / 60
    const y = g.field?.elevation || 0
    base.set(g.x, y, g.z)
    target.set(0, 1.03, 0)
    forward.set(sin(a.dir), 0, cos(a.dir))
    side.set(cos(a.dir), 0, -sin(a.dir))
    front.copy(forward).addScaledVector(side, 0.39).normalize()
    const span = art.trace(t)
    stroke.update(a, f)
    if (id !== 'r' || f >= 150) cut(a, f, span)
    if (id === 'e' || id === 'r') water.update(id, flow, target, forward, side)
    if (id === 'q' || id === 'c') twins(a, f)
    if (id === 'e') skylark(f)
    if (id === 'f') stillWater(a, flow, g.field)
    if (id === 'r') ultimate(flow, pipe.reduced)
    let light = 0
    for (let i = 0; i < a.move.hit.length; i++) {
      const d = flow - 60 * a.move.hit[i]
      const major = id === 'r' || (i === a.move.hit.length - 1 && (id === 'f' || id === 'e'))
      const size = major ? 1.61 : id === 'a' ? 0.83 : 1.12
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
      // The lens supplies the small contact glint over opaque enemies.
      // The broken edges behind them follow the actual impact plane.
      // Both final reflections have their own vertical impact geometry.
      if (id === 'f' && i >= 8) continue
      if (major && d <= 15) {
        for (let j = 0; j < 3; j++) {
          const sign = j === 1 ? -1 : 1
          const span = size * (0.96 + j * 0.41) * (0.34 + 0.66 * s(0, 5, d))
          p.copy(target)
            .addScaledVector(side, -span)
            .addScaledVector(up, -sign * span * (0.4 + 0.09 * j))
          q.copy(target)
            .addScaledVector(side, span)
            .addScaledVector(up, sign * span * (0.4 + 0.09 * j))
          strand(p, q, 0.005 * size, j === 1 ? 1.88 : 0.05, fade * 0.83, sign * 0.019, 0.04, j * 0.31)
        }
      }
      burst(target, d / (major ? 39 : 23), size * 1.71, 1, i * 237, major ? 116 : 48)
      if (id !== 'r' && d < 16) {
        const tilt =
          id === 'a'
            ? 0.18
            : id === 'b'
              ? i
                ? 0.93
                : -0.44
              : id === 'e'
                ? i % 2
                  ? -0.88
                  : 1.11
                : i % 2
                  ? 0.47
                  : -0.46
        splinter(target, d, tilt, size, i * 0.15)
        if (!major && d <= 8) {
          dir.copy(side).multiplyScalar(cos(tilt)).addScaledVector(up, sin(tilt))
          p.copy(target).addScaledVector(dir, -1.73)
          q.copy(target).addScaledVector(dir, 1.82)
          ray(p, q, 0.13, 0.13, fade, 0.73 * i)
        }
      }
    }
    glow.position.copy(light > 0.51 ? target : rig.gem)
    glow.color.set(0x68d9ff)
    const planted = id === 'f' && f > 183
    glow.intensity = light * (planted ? 1.8 : 3.9) + rig.charge.value * (planted ? 0.49 : 1.08)
    if (planted) glow.color.set(0x8299ff)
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
