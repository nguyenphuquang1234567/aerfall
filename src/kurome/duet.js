import { funeralGarden } from './briar'
import { roseGlass } from './roseglass'
import { smooth } from '../combat'
import { path, bladeContact } from './bond'
import { aviary } from './corvid'

const { sin, cos, PI, max, min, abs } = Math

// A raven is drawn from each sister's sword. The fall of the white bird
// and the rise of the red one meet on the same simulation sample.
export function duet(parent, pipe, boss, grain, cord) {
  const birds = aviary(parent, pipe, grain)
  const { hero, flock, feather, mantle, place } = birds
  const garden = funeralGarden(parent, birds.uniforms, boss, cord)
  const glass = roseGlass(parent, birds.uniforms)
  const chord = {},
    target = {}
  function flight(q, p, f, d, still) {
    if (d < -1.14 || d > 1.06) return
    path(q, chord)
    const S = sin(q.yaw),
      C = cos(q.yaw),
      white = q.white,
      hand = white ? boss.sisterTip : boss.tip
    const focus = bladeContact(p, target),
      x = focus.x,
      z = focus.z
    const double = p.kind === 'scissors',
      sign = white ? -1 : 1
    // Before the dash five loose barbs draw inward, folding shut on
    // the blade tip. The telegraph continues to track the physical sword.
    if (d < -0.09 && hand) {
      const fold = smooth(-1.13, -0.28, d) * (1 - smooth(-0.24, -0.098, d))
      for (let i = 0; i < 5; i++) {
        const u = i / 4 - 0.5,
          k = fold * (1.41 - abs(u))
        place(
          feather,
          hand.x + f.ox,
          hand.y,
          hand.z + f.oz,
          q.yaw + PI + u * 1.52,
          -0.55 + u * 0.96,
          u * 1.8,
          k,
          k,
          1.7 * k,
          white,
          0,
          fold * 0.59,
        )
      }
    }
    if (d < -0.42) return
    const pull = smooth(-0.42, -0.184, d)
    const dash = smooth(-0.168, 0.01, d)
    const wake = smooth(0.072, 0.77, d)
    const die = smooth(0.33, 0.82, d)
    const open = smooth(-0.105, 0.067, d)
    const stop = smooth(0.081, 0.365, d)
    const turn = smooth(0.193, 0.76, d)
    const scale = double ? 1.19 : p.rim ? 1.94 : p.knot ? 1.65 : 1.77
    const rise = white ? 5.39 : 1.63
    const h = rise * (1 - dash) + 0.62 + open * 0.83 + wake * (white ? 2.36 : 4.82)
    const along = (double ? 1.75 : 0) * open + wake * (still ? 2.87 : 6.39)
    const size = scale * pull * (0.28 + 0.72 * dash) * (1 - 0.54 * die)
    const swing = sign * (double ? 1.14 : 0.77) * turn
    const lead = min(9.2, Math.hypot(x - chord.x, z - chord.z))
    const move = along - (1 - dash) * lead - (p.knot ? 1.79 * (1 - wake) : 0)
    const bank = sign * (0.24 - 0.33 * dash + 0.45 * wake)
    const wing = 1.31 - 0.96 * open - 0.77 * stop + 1.36 * turn
    const heat = (1 - smooth(0.016, 0.23, d)) * dash * (white ? 0.68 : 1)
    // The beak dips to the knot. Hold the open silhouette, then bank
    // away and shed the outer primaries instead of shrinking to a dot.
    place(
      hero,
      x + move * S + C * swing,
      h,
      z + move * C - S * swing,
      q.yaw + swing * 0.45,
      (white ? 0.61 : -0.08) * (1 - open) - 0.103 - 0.53 * turn + (p.knot ? 0.23 * (1 - stop) : 0),
      bank,
      size,
      size,
      size,
      white,
      wing,
      heat - die * 1.12,
    )
    if (d < -0.14) return
    const count = still ? 7 : double ? 9 : 12
    for (let j = 0; j < count; j++) {
      const s = j % 2 ? -1 : 1,
        seed = 0.5 + 0.5 * cos(71.12 * j + p.index * 32.45)
      const u = (j + 0.71) / count
      const age = d + 0.084 - 0.134 * u
      if (age < 0) continue
      const g = 1 - (1 - min(1, age / 0.92)) ** 3
      const b = sin(14.83 * j)
      const width = (0.16 + 0.74 * g) * s * q.r * (0.52 + seed)
      const travel = u * chord.length
      const pos = travel + g * 0.57 * b
      const k = smooth(0, 0.077, age) * (0.48 + 0.72 * seed) * (1 - smooth(0.32, 0.887, age))
      const y = 0.09 + max(0, age * (5.7 + seed * 6.2 - age * 9.9))
      place(
        feather,
        chord.x + S * pos + C * width,
        y,
        chord.z + C * pos - S * width,
        q.yaw + s * (0.56 + age * 1.8),
        -1.48 + g * 1.77 + b * 0.61,
        j + age * 5.28,
        k,
        k,
        2.27 * k,
        white,
        0,
        heat * 0.66 - 0.74 * smooth(0.37, 0.89, age),
      )
    }
    // The intact binding pulls the spirit back into the socket.
    // A clean cut releases another bird on each successive rescue.
    if (p.knot && d >= 0) {
      const n = 1 + (p.index - 3) / 2
      for (let i = 0; i < n; i++) {
        const a = d - i * 0.068
        if (a <= 0) continue
        const drift = smooth(0, 0.92, a)
        const flight = 1 - (1 - min(1, a / 0.97)) ** 2
        const heading = q.yaw + PI + (i - (n - 1) * 0.5) * 1.03
        const size = (0.42 + 0.122 * i) * smooth(0, 0.115, a) * (1 - smooth(0.48, 0.89, a))
        const distance = p.cut ? 6.21 * drift : 1.38 * sin(PI * drift)
        place(
          flock,
          x + sin(heading) * distance,
          1.17 + (p.cut ? flight * (5.76 - i) : 1.87 * sin(PI * flight) - 1.29 * drift),
          z + cos(heading) * distance,
          heading,
          p.cut ? -1.28 + 0.84 * flight : drift * 1.56 - 0.49,
          0.24 * sin(i * 4.32 + drift),
          size,
          size,
          size,
          p.cut === true,
          0.07 + 0.86 * cos(a * 16.34 + i),
          -0.79 * smooth(0.53, 0.89, a),
        )
      }
      return
    }
    if (double || p.knot) return
    if (p.rim) {
      const n = p.kind === 'pin' ? 6 : 10
      for (let i = 0; i < n; i++) {
        const age = d - 0.086 * sin(i * 1.67)
        if (age < 0) continue
        const u = smooth(0, 0.92, age)
        const step = 1 - (1 - min(1, age / 0.66)) ** 2
        const h = q.yaw + (i * PI * 2) / n + u * 0.69
        const radius = 13.94 - (13.71 - p.rim - 0.81) * step
        const k = (0.43 + 0.11 * cos(i * 23)) * smooth(0, 0.088, age) * (1 - smooth(0.57, 1.04, age))
        place(
          flock,
          sin(h) * radius,
          0.31 + step * (1.3 + 0.45 * sin(i * 11)) + 3.87 * u,
          cos(h) * radius,
          h + PI - u * 1.76,
          -0.2 - 0.74 * u,
          0.61,
          k,
          k,
          k,
          0,
          sin(i + 12.11 * age),
          -0.78 * smooth(0.47, 0.96, age),
        )
      }
      return
    }
    // Birds peel away from either side of the shadow on different beats.
    for (let j = 0; j < (still ? 3 : 6); j++) {
      const s = j % 2 ? -1 : 1,
        v = sin(j * 6.94 + p.index),
        u = (j + 0.5) / 6
      const age = d + 0.038 - 0.17 * u
      if (age < 0) continue
      const r = age * (4.6 + v * 1.88)
      const dist = chord.length * u + r
      const k = (0.211 + 0.133 * v * v) * smooth(0, 0.126, age) * (1 - smooth(0.46, 0.911, age))
      place(
        flock,
        chord.x + S * dist + C * r * s,
        0.12 + age * (5.62 + 1.57 * v),
        chord.z + C * dist - S * r * s,
        q.yaw + s * (0.72 + v * 0.7),
        -0.72,
        s * 0.41,
        k,
        k,
        k,
        white,
        -0.03 + 0.78 * sin(17 * age + j),
        0,
      )
    }
  }
  // Akame folds the mantle over the two flowers. The
  // second downbeat carries the whole nave out through the broken window.
  function apotheosis(f, t, still) {
    const a = f.cast,
      b = a.apse ?? a.view,
      S = sin(b),
      C = cos(b)
    const grow = smooth(25.32, 27.09, t),
      close = smooth(28.36, 28.64, t)
    const raise = smooth(28.76, 30.19, t)
    const clutch = smooth(30.62, 31.92, t),
      burst = smooth(32.018, 32.204, t)
    const lost = smooth(32.59, 33.1, t)
    // At human scale the effigy walks into the nave. Bring the wing
    // hinge with her sternum instead of leaving it behind in the window.
    const step = smooth(32.31, 32.82, t)
    const anchor = boss.sisterBrooch
    const hingeX = -14.8 * S * (1 - step) + (anchor.x + f.ox - 1.54 * S) * step
    const hingeY = (5.77 + raise * 1.53) * (1 - step) + (anchor.y + 0.02) * step
    const hingeZ = -14.8 * C * (1 - step) + (anchor.z + f.oz - 1.54 * C) * step
    const span = (6.62 * grow + 0.87 * raise + burst * 1.47) * (1 - 0.68 * step)
    const arch = 0.09 + 0.19 * grow - 0.86 * close + 0.81 * raise + 0.395 * clutch - 0.992 * burst
    const stroke = smooth(28.47, 28.57, t) - smooth(28.64, 29.03, t)
    const hot = stroke * 0.63 + burst * (1 - smooth(32.145, 32.34, t)) * 0.68
    // A second, ivory pair opens behind her on the snap, like the
    // other half of the locket. The red primaries stay below the face.
    const ivory = smooth(31.84, 32.33, t) * (1 - smooth(32.83, 33.31, t))
    if (ivory > 0) {
      const size = ivory * 8.72 * (1 - 0.68 * step)
      place(
        mantle,
        hingeX + 0.47 * S,
        hingeY - 0.16,
        hingeZ + 0.47 * C,
        b,
        -0.62,
        0,
        size,
        size,
        size * 0.68,
        1,
        1.04 - 0.71 * smooth(32.064, 32.46, t) + 0.23 * smooth(32.51, 32.9, t),
        0.26 * burst * (1 - smooth(32.18, 32.39, t)) - smooth(32.54, 33.09, t) * 1.21,
      )
    }
    place(
      mantle,
      hingeX,
      hingeY,
      hingeZ,
      b,
      -0.52,
      0,
      span,
      span,
      span * 0.59,
      0,
      arch,
      hot - lost * 1.17,
    )
    // Two outstretched fans anchor the effigy, catching the edges
    // of the skirt where she rises through the floor.
    const base = grow * (1 - smooth(32.38, 32.9, t))
    for (let i = 0; i < 22; i++) {
      const s = i % 2 ? -1 : 1,
        k = i / 22
      const h = (1.47 + 2.42 * k + 0.23 * cos(i * 1.79)) * base
      const dist = -9.1 - 0.61 * k - 1.68 * raise
      const side = s * (0.07 + k * 2.9)
      place(
        feather,
        dist * S + side * C,
        -0.21,
        dist * C - side * S,
        b + s * (0.23 + 1.36 * k),
        -0.346 - 0.53 * k,
        s * 0.27 + 0.46,
        base * 3.42,
        base * 3.21,
        h,
        0,
        0,
        hot * 0.21 - 0.68 * lost,
      )
    }
    if (t < 31.7 || t > 33.75) return
    // Stagger the depth planes. An empty centre keeps her face legible.
    // The two sword spirits lead the procession. They hold the arch
    // together for a beat before they separate past either shoulder.
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        d = t - 32.074 - i * 0.068
      if (d <= 0) continue
      const dive = smooth(0, 0.349, d)
      const run = smooth(0.18, 1.188, d)
      const x = s * (3.12 + 1.91 * dive + 7.63 * run),
        z = -7.4 + 6 * dive + 10 * run
      const size = (still ? 0.81 : 1.34) * smooth(0.0, 0.21, d) * (1 - smooth(0.69, 1.18, d))
      place(
        hero,
        x * C + z * S,
        0.24 + 3.71 * dive + 6.41 * run,
        z * C - x * S,
        b + s * (0.417 + 0.71 * run),
        -0.86 + 0.76 * dive - 0.56 * run,
        s * (0.79 - 0.83 * dive + 0.48 * run),
        size,
        size,
        size,
        !!i,
        1.12 - 0.96 * dive - 0.64 * sin(9 * d - 2.62) * dive,
        -smooth(0.69, 1.13, d),
      )
    }
    const count = still ? 8 : 16
    for (let i = 0; i < count; i++) {
      const s = i % 2 ? -1 : 1
      const rank = i % 3
      const seed = 0.5 + 0.5 * cos(27.56 * i)
      const d = t - 32.012 - rank * 0.077 - 0.12 * seed
      if (d < 0) continue
      const u = smooth(0, 1.56, d)
      const shoot = 1 - (1 - min(1, d / 1.6)) ** 3
      const size = (0.168 + 0.283 * seed) * smooth(0, 0.126, d) * (1 - smooth(0.81, 1.47, d))
      const x = s * (2.4 + seed * 5.69 + (5.38 + rank * 2.54) * shoot)
      const z = -10.4 + rank * 5.03 + sin(i * 71.8) * 2.82 + shoot * (still ? 3 : 7.39)
      const y = 0.17 + shoot * (3.81 + 7.7 * seed) + u * 6.39
      place(
        flock,
        x * C + z * S,
        y,
        z * C - x * S,
        b + s * (0.22 + seed * 1.13),
        -0.85 + 0.62 * shoot,
        s * (0.49 - 0.81 * u),
        size,
        size,
        size,
        i % 9 === 1,
        0.154 + 0.91 * cos(11.78 * d + i * 17),
        -0.73 * smooth(0.63, 1.21, d),
      )
    }
  }
  function farewell(a, t, still) {
    const exit = 1 - smooth(35.89, 36.11, t)
    if (!exit) return
    const b = a.view,
      S = sin(b),
      C = cos(b),
      free = a.freed === 3
    // The bound raven is pulled down. A released one beats its
    // wings twice through the light behind Akame's shoulder.
    const u = smooth(35.12, 36.09, t)
    if (u && u < 1) {
      const x = -0.18 - 0.2 * u,
        z = -0.35 - 0.48 * u - 0.43 * u * u
      const size = 0.123 * smooth(0, 0.26, u) * (1 - smooth(0.68, 1, u))
      place(
        hero,
        x * C + z * S,
        1.428 + (free ? 0.58 * u : -0.38 * u) + 0.047 * sin(5 * u),
        z * C - x * S,
        b + PI - 0.845,
        free ? -0.51 : 0.35,
        0.37,
        size,
        size,
        size,
        free,
        0.31 + 0.64 * sin(12.5664 * u + 0.47),
        0.12,
      )
    }
    // The last plume passes behind the shoulders, turning white only
    // for a willing embrace. Other flights stay on the chapel side.
    for (let i = 0; i < 19; i++) {
      const focused = i === 0
      const d = t - (focused ? 35.1 : 33.46 + (i % 6) * 0.13)
      if (d < 0) continue
      const phase = d / (focused ? 1.06 : 2.46)
      if (phase > 1) continue
      const size =
        (focused ? 0.083 : 0.104 + 0.058 * sin(i * 3.3)) *
        smooth(0, 0.19, phase) *
        (1 - smooth(0.72, 0.993, phase)) *
        exit
      const ang = 2.4 * i + 0.61 * d
      const x = focused ? -0.18 - 0.133 * phase : -1.13 - 0.448 * sin(ang)
      const y = focused
        ? 1.54 + 0.124 * sin(phase * PI) - phase * 0.36
        : 2.99 + cos(i * 2.61) * 0.49 - phase * 3.13
      const z = focused ? -0.48 - 0.36 * sin(phase * PI) : sin(i * 12.31) * 2.41 + 0.46 * cos(ang)
      const turn = still ? 0.19 : d
      place(
        feather,
        x * C + z * S,
        y,
        z * C - x * S,
        b + ang,
        0.59 * sin(2 * turn + i),
        turn * 1.89 + i,
        size,
        size,
        size * 1.68,
        focused ? free : i % 3 === 1,
        0,
        focused ? 0.53 : 0,
      )
    }
  }
  return (f, still, camera) => {
    const a = f.cast
    const t = a?.id === 'sisters' ? a.t : -1
    let refuge = null
    if (t >= 25 && t < 32.41) {
      const p = f.current || a.marks[a.fired - 1]
      if (p?.petals) refuge = p
    }
    birds.begin(t, refuge, camera, f, still)
    garden(f, t, still)
    glass(a, t, still)
    if (t >= 0) {
      if (t < 26.14) {
        for (let i = max(0, a.fired - 1); i <= a.fired; i++) {
          const p = a.marks[i]
          if (!p || p.canceled || p.petals) continue
          for (const q of p.nodes) flight(q, p, f, t - p.time, still)
        }
      }
      if (t > 25.32 && t < 33.75) apotheosis(f, t, still)
      if (t >= 33.51) farewell(a, t, still)
    }
    birds.finish()
  }
}
