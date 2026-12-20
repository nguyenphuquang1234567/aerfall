import { V, sin, cos, TAU } from '../mesh.js'
import { smooth, clamp, lerp } from '../combat.js'
import { spanAt, heightAt, back, radiusAt } from './sky.js'
import { amber, sky, ice, indigo, ivory } from './ink.js'
const { abs, PI, max } = Math
const dark = [0.052, 0.009, 0.091]
const fade = (t, a, b) => 1 - smooth(a, b, t)
const burst = (t) => 1 - (1 - clamp(t)) ** 4

export function makeWitness(ink, rand, small, axes) {
  const { start, knot, star, at, chips } = ink
  const center = new V(),
    right = new V(),
    up = new V(),
    toward = new V(),
    p = new V()
  function local(x, y, z) {
    return p.copy(center).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(toward, z)
  }
  // A filigree version of the staff's crown opens around the projection.
  // The ribs flex towards the viewer and converge at the two canthi.
  function lids(t, r, light) {
    const open = smooth(2.34, 3.06, t) * fade(t, 3.62, 3.94)
    if (open < 0.006) return
    const n = small ? 36 : 68
    for (let s = -1; s <= 1; s += 2) {
      for (let band = 0; band < 4; band++) {
        start(band === 0 ? dark : band === 1 ? amber : ivory, open * (band === 0 ? 0.93 : 0.85))
        for (let k = 0; k <= n; k++) {
          const u = k / n,
            x = u * 2 - 1,
            h = sin(PI * u)
          const arch = 0.19 + open * (0.94 + 0.19 * band) + 0.12 * sin(PI * 2 * u) * s
          local(x * r * (2.08 + band * 0.21), s * r * h * arch, r * (0.09 + 0.32 * x * x))
          knot(p.x, p.y, p.z, r * (band === 0 ? 0.098 : band === 1 ? 0.036 : 0.012) * (0.04 + h), u)
        }
      }
      for (let j = -11; j <= 11; j++) {
        const x = j / 12,
          h = cos(PI * x * 0.5)
        const size = (j === 0 ? 0.79 : j % 3 === 0 ? 0.44 : 0.17) * (s < 0 ? 0.51 : 1)
        start(j % 3 === 0 ? ivory : amber, open)
        for (let k = 0; k <= 7; k++) {
          const u = k / 7,
            xx = x * (2.47 + 0.44 * u)
          local(
            xx * r,
            s * r * (h * (0.19 + 1.5 * open - 0.12 * sin(PI * x) * s) + u * size),
            r * (0.09 + 0.32 * x * x - 0.41 * u * u),
          )
          knot(p.x, p.y, p.z, r * open * (j % 3 === 0 ? 0.046 : 0.018) * (1 - u + 0.43 * sin(PI * u)), u)
        }
        if (j % 3 === 0) star(amber, p.x, p.y, p.z, 0.186 * open, 1.34, 0.22)
      }
      for (let k = 0; k < 3; k++) {
        const side = s * (1.98 + 0.36 * k) * r
        local(side, 0, 0.34 * r)
        at(
          chips,
          k % 2 ? amber : ivory,
          p.x,
          p.y,
          p.z,
          0.068 * open,
          (k === 1 ? 0.54 : 0.29) * open,
          0.071,
          0.047,
        )
        star(ivory, p.x, p.y, p.z, 0.35 * open, 1.75)
      }
    }
    if (light > 0.01) {
      local(0, 0, 0.03)
      star(ice, p.x, p.y, p.z, 0.216 * light, 6.5, 0)
    }
  }
  function infall(t, r) {
    const active = smooth(1.13, 1.67, t) * fade(t, 3.84, 4.016)
    if (active < 0.001) return
    const collapse = smooth(3.46, 4.017, t)
    const count = small ? 122 : 268
    for (let i = 0; i < count; i++) {
      const { a, b, c, d, e, f } = rand[i]
      const w = (c * t * 0.37 + d) % 1
      const rad = r * (1.31 + 4.12 * w)
      const theta = a + t * (0.26 + 0.87 * c) + collapse * 1.43
      const spread = r * (1.27 + 2.32 * w)
      local(cos(theta) * rad, sin(theta) * spread, cos(b) * r * 1.52)
      const size = (0.007 + 0.035 * e) * active * sin(PI * w)
      const color = i % 3 === 0 ? amber : i % 3 === 1 ? sky : ivory
      at(
        chips,
        color,
        p.x,
        p.y,
        p.z,
        size,
        size * (1.12 + 3 * f),
        size,
        theta + e * TAU + t * 1.8,
        b,
        0.58 + 0.52 * d,
      )
      if (i % 4 === 0) star(color, p.x, p.y, p.z, size * 6, 1.6, theta)
    }
    for (let j = 0; j < (small ? 9 : 17); j++) {
      const { a, b, c, d } = rand[j]
      start(j % 3 === 0 ? amber : j % 3 === 1 ? sky : indigo, active * (0.26 + 0.44 * d), j + 1)
      for (let k = 0; k <= 36; k++) {
        const u = k / 36
        const theta = a + t * (0.4 + 0.47 * d) + u * (0.95 + 1.83 * c) + collapse
        const rad = r * (1.21 + (1 - u) ** 2 * (3.67 + c))
        local(cos(theta) * rad, rad * sin(theta) * (0.87 + 0.54 * d), r * (0.23 + cos(theta + b) * 0.66))
        knot(p.x, p.y, p.z, active * (0.008 + 0.021 * c) * sin(u * PI), u)
      }
    }
  }
  function judgment(t, height) {
    const age = t - 4.078,
      wind = smooth(-0.29, -0.088, age)
    const flash = fade(age, 0.028, 0.36)
    const rise = burst(age / 0.51)
    // Pull a single thread out of the pupil first. It unravels into the
    // column, then the fragments travel along the broken ground.
    if (wind * flash > 0.001) {
      const strike = smooth(-0.066, 0, age)
      for (let i = 0; i < 16; i++) {
        const { a, c, d } = rand[i]
        const bright = i % 3 === 1
        start(i === 0 ? ivory : bright ? amber : i % 3 === 2 ? sky : indigo, flash * wind, i + 1)
        for (let j = 0; j <= 38; j++) {
          const u = j / 38
          const y = u * (height + 6 * strike)
          const angle = a + 3 * u + age * 12
          const r =
            i === 0
              ? 0
              : (0.025 + strike * (0.12 + 0.39 * d + u * u * 2.85)) * (1 + 0.2 * sin(17 * u + a)) +
                rise * 1.36
          knot(
            cos(angle) * r,
            y,
            sin(angle) * r,
            flash *
              wind *
              (0.012 + strike * (i === 0 ? 0.43 + 0.81 * u : bright ? 0.11 : 0.041) * (0.45 + c)),
            u,
          )
        }
      }
      star(amber, 0, 0.96, 0, wind * flash * (0.32 + strike * 1.76), 3.6, 0.036)
    }
    if (age < 0) return
    const cool = fade(age, 0.18, 1.18)
    const lines = small ? 18 : 33
    for (let i = 0; i < lines; i++) {
      const { a, b, c, d, e } = rand[i]
      const angle = (i * TAU) / lines + 0.073 * cos(a)
      const reach = (2.84 + 5.44 * c) * rise
      const arc = i % 3 === 0
      const color = arc ? amber : i % 3 === 1 ? sky : ivory
      start(color, cool * 0.96, i + 1)
      for (let k = 0; k <= 22; k++) {
        const u = k / 22
        const r = reach * (u * 0.94 + 0.061)
        const side = (sin(16 * u + b) + 0.45 * sin(41 * u + a)) * 0.109 * rise
        const y = 0.073 + (arc ? (2.74 + 2 * e) * u * fade(age, 0.084, 0.62) : 0.057) * sin(PI * u)
        knot(
          r * cos(angle) - side * sin(angle),
          y,
          r * sin(angle) + side * cos(angle),
          cool * (0.071 + 0.127 * d) * (1 - u),
          u,
        )
      }
    }
    for (let i = 0; i < (small ? 118 : 286); i++) {
      const { a, b, c, d, e, f } = rand[i]
      const q = clamp(age / (0.595 + e * 0.88))
      const r = (0.2 + 7.57 * c) * burst(q)
      const h = max(0.04, 0.07 + q * (1.5 + 15 * f) - 11 * q * q)
      const w = (0.009 + 0.071 * d) * (1 - q)
      const x = r * cos(a),
        z = r * sin(a)
      const color = i % 3 === 0 ? ivory : i % 2 ? sky : amber
      at(chips, color, x, h, z, w, w * (1.2 + 4.86 * e), w, a + q * 6, b, 0.61 + 0.65 * d)
      if (i % 3 === 0) star(color, x, h, z, w * 4, 1.12, b)
    }
  }
  function returnStar(t, tip) {
    const flight = smooth(4.31, 5.045, t)
    const brightness = smooth(4.22, 4.49, t) * fade(t, 5.109, 5.63)
    if (brightness < 0.001) return
    start(ivory, brightness * 0.89, 1)
    for (let i = 0; i <= 34; i++) {
      const u = i / 34
      const f = flight * (0.47 + 0.53 * u)
      p.set(lerp(0, tip.x, f), lerp(0.028, tip.y, f) + sin(f * PI) * 1.29, lerp(0, tip.z, f))
      p.addScaledVector(right, 1.41 * sin(f * TAU))
      knot(p.x, p.y, p.z, 0.042 * brightness * u * (1 - flight), u)
    }
    star(ivory, p.x, p.y, p.z, brightness * (0.37 + 0.4 * flight), 1.53, t * 0.37)
  }
  return (a, t, tip, distance) => {
    const span = spanAt(distance)
    const height = heightAt(span)
    center.set(sin(a.dir) * back, height, cos(a.dir) * back)
    right.setFromMatrixColumn(axes, 0)
    up.setFromMatrixColumn(axes, 1)
    toward.setFromMatrixColumn(axes, 2)
    const r = radiusAt(t, span)
    if (t < 1.117) {
      // Three little points of light like teeth on a key, pulled into
      // the crystal just before the cut out of the close-up.
      for (let i = 0; i < 21; i++) {
        const { a: b, c, d, e } = rand[i]
        const k = smooth(0.17 + 0.3 * c, 1.09, t)
        const dist = (1 - k) * (0.21 + 0.67 * e)
        star(
          i % 2 ? amber : ice,
          tip.x + dist * cos(b),
          tip.y - dist * (1.2 + d),
          tip.z + dist * sin(b),
          0.068 * sin(k * PI),
          1.07,
          b,
        )
      }
      return
    }
    const blink = burst((t - 3.14) / 0.064) * fade(t, 3.208, 3.48)
    infall(t, r)
    lids(t, r, blink)
    const rise = smooth(1.13, 1.58, t) * fade(t, 3.39, 3.75)
    if (rise > 0.001) {
      for (let i = 0; i < 6; i++) {
        const s = i % 2 ? 1 : -1
        const u = smooth(1.34, 2.02, t)
        start(i % 2 === 0 ? amber : sky, rise * 0.65, i + 1)
        for (let j = 0; j <= 28; j++) {
          const f = j / 28
          const w = (0.45 + u) * sin(f * PI) * s
          const theta = t * 2.3 + i * 2.42 + f * 4.33
          knot(
            w * cos(theta) + center.x * f,
            height * f - r * f * 0.94,
            w * sin(theta) + center.z * f,
            rise * (0.019 + 0.022 * blink) * sin(PI * f),
            f,
          )
        }
      }
      star(amber, 0, 1.36, 0, rise * (0.25 + 0.89 * fade(abs(t - 2.046), 0, 0.19) + blink), 1.6, 0.12)
    }
    judgment(t, height)
    returnStar(t, tip)
  }
}
