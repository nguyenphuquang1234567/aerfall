import { masquerade } from './masque'
import { Vector3 } from 'three'
import { smooth, clamp } from '../combat'
import { marks, hues as drawColor } from './marks'
import { phantoms } from './phantoms'

const { sin, cos, abs, sqrt, exp, min, max, PI } = Math
const gold = 0xffa535,
  lilac = 0x9852ff,
  ice = 0x61faff,
  white = 0xffefe7,
  rose = 0xff2356,
  black = 0x180931,
  peacock = 0x06b7ba,
  plum = 0x8028fe,
  blue = 0x435bff
const seed = (i) => 0.5 + 0.5 * sin(i * 41.791 + sin(i * 73))
const fade = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const decay = (d, k) => (d < 0 ? 0 : exp(-d * k))
const half = PI * 0.5
const BLADE = 0,
  QUILL = 1,
  FIRE = 2,
  BOLT = 3,
  RIP = 4,
  SOLAR = 5
export function sorcery(scene, effects, pipe, boss) {
  const small = matchMedia('(pointer:coarse)').matches
  const draw = phantoms(effects, pipe, small),
    print = marks(scene, draw.uniforms)
  const { wing, shard, plume, fang, eye, stroke, mirror } = draw
  const hand = new Vector3(),
    palm = new Vector3()
  let time, quiet, ox, oz, c, s
  // The same local basis as signed() in duel.js. Geometry stays registered
  // when the encounter rebases around the boss or the player turns the camera.
  function basis(x, z, yaw) {
    ox = x
    oz = z
    c = cos(yaw)
    s = sin(yaw)
  }
  function line(
    type,
    col,
    power,
    alpha,
    w,
    id,
    x,
    y,
    z,
    bx,
    by,
    bz,
    cx,
    cy,
    cz,
    dx,
    dy,
    dz,
    sx = 0,
    sy = 0,
    sz = 0,
    twist = 0,
  ) {
    stroke(
      type,
      col,
      power,
      alpha,
      w,
      id,
      ox + x * c + z * s,
      y,
      oz + z * c - x * s,
      ox + bx * c + bz * s,
      by,
      oz + bz * c - bx * s,
      ox + cx * c + cz * s,
      cy,
      oz + cz * c - cx * s,
      ox + dx * c + dz * s,
      dy,
      oz + dz * c - dx * s,
      sx * c + sz * s,
      sy,
      sz * c - sx * s,
      twist,
    )
  }
  function chips(x, y, z, d, r, h, count, col) {
    if (d < 0 || d > 1.33) return
    for (let j = 0; j < (small ? count * 0.55 : count); j++) {
      const phase = j * 2.4,
        life = 0.38 + 0.84 * seed(j),
        u = clamp(d / life)
      const k = (1 - (1 - u) ** 3) * r * (0.29 + 0.84 * seed(j + 7)),
        size = (0.036 + 0.147 * seed(j + 2)) * (1 - u) * min(1, r * 0.53)
      const height = y + h * u * (1.2 + seed(j) * 2 - 2.62 * u)
      const X = x + sin(phase) * k,
        Z = z + cos(phase) * k
      if (height < 0 || X * X + Z * Z > 195 || !size) continue
      shard(
        X,
        height,
        Z,
        phase + d * 9,
        phase * 0.5 + d * 13,
        d * 6 - j * 2.8,
        size,
        size * (1.3 + 1.38 * seed(j)),
        size,
        j % 4 ? (j % 3 ? col : white) : black,
        1 - smooth(0.54, 1, u),
        j % 3 ? 0.63 : 1.84,
      )
    }
  }
  // A small bundle of glass needles. Trajectories are evaluated from
  // age rather than accumulated, so the flash is identical after pause.
  function splashes(x, y, z, d, strength, n, hue) {
    if (d < 0 || d > 0.61) return
    for (let j = 0; j < (small ? n * 0.44 : n); j++) {
      const t = d / (0.26 + 0.34 * seed(j + 4))
      if (t >= 1) continue
      const angle = 2.399 * j + x,
        r = (0.65 + seed(5 * j)) * strength
      const a = 0.076 + 0.96 * t,
        b = min(1, a + 0.37 * (1 - t) ** 2)
      const dx = sin(angle) * r,
        dz = cos(angle) * r,
        dy = (0.48 + 1.44 * seed(j + 23)) * strength
      const p = y + a * (dy - a * strength * 0.77),
        q = y + b * (dy - b * strength * 0.77)
      const k = (a + b) * 0.5
      stroke(
        BLADE,
        j % 4 ? hue : white,
        2.03,
        (1 - t * t) * 0.97,
        (0.023 + 0.056 * seed(j)) * min(1, r * 0.5),
        j,
        x + a * dx,
        p,
        z + a * dz,
        x + k * dx,
        p * 0.65 + q * 0.35,
        z + k * dz,
        x + k * dx,
        p * 0.35 + q * 0.65,
        z + k * dz,
        x + b * dx,
        q,
        z + b * dz,
      )
    }
  }
  function bat(x, y, z, yaw, size, phase, k, col) {
    const lift = sin(phase) * 0.76
    for (let side = -1; side <= 1; side += 2)
      wing(x, y, z, 0.46, yaw, side * 0.067, size * side, size * 0.91, size * 1.15, col, k, 0.88, lift)
    shard(x, y, z, 1.31, yaw, 0.14, size * 0.58, size * 0.58, size * 0.86, black, k, 0.45)
  }
  // An asymmetrical cage of split, polished facets. Larger pieces kick
  // away from the core while the incisions stay attached to the floor.
  function hex(p, d, index, sub = false) {
    if (d < -1.13 || d > 0.86) return
    const coil = fade(d, -1.1, -0.35, -0.126, -0.035),
      lens = fade(d, -0.58, -0.19, -0.112, -0.007)
    const k = fade(d, -0.086, 0.019, 0.17, 0.78),
      h = fade(d, -0.085, 0.054, 0.13, 0.7),
      flash = decay(d, 8)
    const hue = index === 2 ? 0xff3b9a : index ? 0xce46ff : 0x9345ff
    const step = sub ? 2 : 1
    for (let j = 0; j < 8; j += step) {
      const a = (j * PI) / 4,
        vx = sin(a),
        vz = cos(a),
        r = 1 / (abs(vx) / p.w + abs(vz) / p.d)
      const ang = p.yaw + a,
        dx = sin(ang),
        dz = cos(ang),
        w = seed(j + 1),
        odd = j % 2
      const start = r * (0.81 - 0.52 * smooth(-0.33, -0.034, d))
      const x = p.x + dx * start,
        z = p.z + dz * start
      if (coil)
        shard(
          x,
          0.19 + coil * (0.48 + w * 0.99 + 0.14 * sin(5 * time + j)),
          z,
          -0.43,
          ang,
          0,
          0.45 * coil,
          (0.32 + 0.56 * w) * coil,
          0.66 * coil,
          lilac,
          coil,
          1.34,
        )
      if (lens)
        line(
          BLADE,
          hue,
          1.24,
          lens,
          0.108,
          j,
          vx * r,
          0.07,
          vz * r,
          vx,
          1.8,
          vz,
          -0.41 * vz,
          2.9,
          0.41 * vx,
          0,
          3.54,
          0,
        )
      if (!k) continue
      const reach = r * (0.49 + 0.25 * min(1, 4 * max(0, d))),
        top = h * (odd ? 2.21 : 3.45) * (0.47 + 0.68 * w)
      const base = reach * 0.57
      shard(
        p.x + dx * base,
        top * 0.42,
        p.z + dz * base,
        0.58 + 0.32 * d,
        ang,
        0.07 * sin(j),
        k * (odd ? 0.74 : 1.09),
        top * 0.76,
        k * 0.96,
        odd ? hue : black,
        k,
        0.5,
      )
      line(
        RIP,
        hue,
        1.47,
        k,
        (odd ? 0.32 : 0.53) * k,
        j,
        0.14 * vx,
        0.06,
        0.14 * vz,
        vx * 0.8,
        top * 0.39,
        vz * 0.8,
        vx * reach * 0.56,
        top * 0.78,
        vz * reach * 0.56,
        vx * reach,
        top * 1.24,
        vz * reach,
        vz,
        0,
        -vx,
        0.94,
      )
      line(
        BLADE,
        odd ? hue : 0xe3b4ff,
        1.71,
        k,
        0.14 * k,
        j + 0.8,
        0,
        0.1,
        0,
        vx * r * 0.64,
        0.36,
        vz * r * 0.64,
        vx * r,
        0.65 * top,
        vz * r * 0.83,
        vx * r,
        top + 0.7,
        vz * r,
      )
      if (!odd)
        line(
          BOLT,
          hue,
          1.9,
          flash,
          0.055,
          j,
          0,
          4.85,
          0,
          vx * reach,
          3.13,
          vz * reach,
          vx * r,
          1.53,
          vz * r,
          vx * r,
          0.028,
          vz * r,
        )
    }
    const beam = fade(d, -0.19, -0.033, 0.081, 0.51)
    if (!sub)
      line(BLADE, 0xd4a9ff, 2.53, beam, 0.086 + flash * 0.57, 3, 0, 0.04, 0, 0, 1.5, 0, 0, 5, 0, 0, 9.71, 0)
    if (k) {
      const flames = sub ? 4 : 10
      for (let j = 0; j < flames; j++) {
        const theta = j * 2.4,
          rad = (0.23 + 0.96 * seed(j)) * k,
          x = rad * sin(theta),
          z = rad * cos(theta)
        line(
          FIRE,
          hue,
          2.08,
          k,
          0.49 * k,
          j,
          x,
          0.04,
          z,
          x * 1.1,
          1.21,
          z * 1.1,
          -z * 0.45,
          2.65,
          x * 0.45,
          x * 0.29,
          1.21 + h * (2.1 + 2.15 * seed(j + 8)),
          z * 0.29,
        )
      }
    }
    splashes(p.x, 0.05, p.z, d, 3.21, 27, lilac)
    chips(p.x, 0.45, p.z, d, 3.09, 3.78, 52, lilac)
  }
  function flock(p, d, index) {
    // The winged leaders dive. A contiguous swept wake connects every
    // point of the clipped lane to the casting hand on the hit frame.
    const k = fade(d, -1.29, -0.53, 0.23, 0.84),
      power = fade(d, -0.152, -0.002, 0.14, 0.64)
    const hue = index === 1 ? 0x297baf : 0x3a267d
    const tail = -p.d,
      head = sqrt(max(0.01, 13.52 ** 2 - (p.x * c - p.z * s) ** 2)) - (p.x * s + p.z * c)
    const run = min(p.d, head),
      reach = run - tail
    if (reach <= 0) return
    const count = small ? 8 : 14
    for (let j = 0; j < count; j++) {
      const t = d - 0.029 * j,
        u = smooth(-0.24, 0.28, t + 0.023),
        drift = sin(time * 5 + 3.17 * j + index)
      const v = tail + reach * (0.025 + 0.94 * u) + 0.85 * drift + 0.76 * seed(j) + 0.16 * j
      const z = min(run, v),
        x = drift * (j ? 0.56 : 0.12),
        y =
          0.56 +
          seed(j) * 0.77 +
          0.25 * cos(t * 7 + j) +
          (0.64 + seed(j + 8) + 0.32 * index) * (1 - smooth(-0.53, 0.06, t)) +
          1.7 * u * u
      const fadeIn = fade(t, -1.31, -0.53, 0.17, 0.5),
        size = fadeIn * (j ? 0.32 + 0.43 * seed(j + 3) : 1.36)
      if (z < tail || !size) continue
      bat(
        ox + c * x + s * z,
        y,
        oz + c * z - s * x,
        p.yaw,
        size,
        2.41 * j + 17 * time + index,
        fadeIn,
        hue,
      )
      if (j < 4)
        line(
          FIRE,
          hue,
          1.4,
          fadeIn * 0.88,
          0.36 * size,
          j,
          x,
          y,
          z,
          x - 0.54,
          y + 0.53,
          z - 1.02,
          x + 0.7,
          y - 0.43,
          z - 2.26,
          x * 0.6,
          y + 0.27,
          max(tail, z - 4.5),
        )
    }
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.25,
        lift = 0.33 + 0.76 * seed(j + 4)
      const span = smooth(-0.24, -0.015, d),
        y = 1.19 + cos(j * 2 + index) * 0.41
      const far = tail + reach * (0.15 + 0.85 * span)
      line(
        FIRE,
        j % 3 ? hue : peacock,
        1.34,
        k * (0.19 + 0.6 * power),
        0.15 + 0.32 * power,
        j + 0.24 * index,
        x,
        y,
        tail,
        x - 0.48,
        0.16,
        tail + reach * 0.2 * span,
        x + 0.57,
        1.75 * power,
        tail + reach * 0.69 * span,
        x,
        0.48 + lift,
        far,
      )
      if (abs(j) === 3)
        line(
          BLADE,
          peacock,
          1.31,
          power,
          0.11,
          j,
          x,
          0.12,
          tail,
          x,
          1.43,
          tail + reach * 0.2,
          x,
          -0.36,
          tail + reach * 0.7,
          x,
          0.38,
          run,
        )
    }
    for (let i = 1; i <= 4; i++) {
      const v = tail + (i * reach) / 5
      splashes(ox + s * v, 0.14, oz + c * v, d, 2.6, 7, ice)
      chips(ox + s * v, 0.42, oz + c * v, d, 1.72, 1.93, 9, hue)
    }
  }
  function seam(p, d, i) {
    if (d < -0.96 || d > 0.79) return
    const center = -ox * s - oz * c,
      extent = sqrt(max(0.1, 13.68 ** 2 - (ox * c - oz * s) ** 2))
    const lo = center - extent,
      hi = center + extent,
      span = hi - lo
    const sign = i ? 1 : -1,
      hue = i ? 0xff386e : 0xf32251
    const cinch = fade(d, -0.92, -0.25, -0.16, -0.039),
      width = fade(d, -0.131, 0.017, 0.098, 0.62)
    const hit = fade(d, -0.052, 0.014, 0.067, 0.39)
    for (let j = 0; j < 16; j++) {
      const v = lo + (span * (j + 0.5)) / 16
      const h = 0.12 + 0.36 * cinch,
        bend = 0.83 * cinch + 0.04
      if (cinch)
        line(
          BLADE,
          rose,
          1.2,
          cinch,
          0.072,
          j,
          -1.34,
          h,
          v - 0.59,
          -1,
          bend,
          v - 0.16,
          0.32,
          h,
          v + 0.36,
          1.34,
          0.16,
          v + 0.67,
        )
      if (!width) continue
      const dir = j % 2 ? -1 : 1
      const x = dir * 0.74 * width,
        z = v + dir * 1.85 * width
      const peak = 1.29 + 1.76 * seed(j - 4)
      const ax = ox + c * x + s * v,
        az = oz + c * v - s * x
      shard(
        ax,
        0.28 * peak * width,
        az,
        dir * 0.65,
        p.yaw,
        -0.42 * dir,
        width * 1.09,
        peak * width * 0.71,
        width * 1.36,
        black,
        width,
        0.43,
      )
      plume(
        ax,
        0.056,
        az,
        0.89 * dir,
        p.yaw,
        dir * 0.14,
        1.33 * width,
        peak * width,
        1.47,
        rose,
        width * 0.83,
        0.78,
        j,
      )
      line(
        BLADE,
        rose,
        1.43,
        width,
        0.102 * width,
        j,
        x,
        0.07,
        v,
        x * 0.61,
        0.65,
        v + 0.48,
        x * 0.48,
        0.92,
        z,
        x * 1.53,
        peak * width,
        z,
      )
      if (j % 3 === 1) splashes(ox + s * v, 0.09, oz + c * v, d, 2.34, 8, rose)
      if (j % 2 === 0) chips(ox + s * v, 0.28, oz + c * v, d, 1.84, 2.46, 13, rose)
    }
    if (!width) return
    // The two halves of the cut slide past one another before separating.
    for (let j = -1; j <= 1; j += 2) {
      const x = j * (0.29 + 0.41 * (1 - hit)),
        a = sign * j > 0 ? lo : hi,
        b = sign * j > 0 ? hi : lo
      const top = (1.46 + j * 0.4) * width,
        v = (b - a) * 0.32
      line(
        RIP,
        0xbb123e,
        1.05,
        width,
        0.91 * width,
        j,
        x,
        0.03,
        a,
        x,
        top * 2.35,
        a + v,
        x,
        -0.46,
        b - v,
        x,
        top,
        b,
        0.36 * j,
        1,
        0,
        0.45 * j,
      )
      line(
        BLADE,
        hue,
        2.8,
        width,
        (0.07 + 0.27 * hit) * width,
        j + 0.8,
        x,
        0.07,
        a,
        x,
        top * 1.69,
        a + v,
        x,
        0.21,
        b - v,
        x,
        top + 0.42,
        b,
        0.2,
        1,
        0,
        -0.43 * j,
      )
      line(BOLT, 0xffbd52, 2.1, hit, 0.071, j, x, 0.08, a, x, 0.32, a + v, x, 0.47, b - v, x, 0.05, b)
    }
  }
  function bite(p, d, i) {
    const rise = fade(d, -1.04, -0.39, 0.21, 0.85),
      snap = fade(d, -0.16, 0.02, 0.11, 0.69)
    if (!rise) return
    const side = i ? 1 : -1,
      rimR = 13.52,
      o2 = ox * ox + oz * oz
    for (let j = 0; j < 40; j++) {
      const a = (j * PI) / 20,
        wa = a + p.yaw,
        theta = (((j % 5) - (j % 5 >= 3 ? 5 : 0)) * PI) / 20
      const r = (p.w + 0.19 * side) / cos(theta),
        vx = sin(a),
        vz = cos(a),
        wvx = sin(wa),
        wvz = cos(wa),
        x = r * vx,
        z = r * vz,
        wx = ox + r * wvx,
        wz = oz + r * wvz
      const insideRim = wx * wx + wz * wz <= rimR * rimR
      const big = j % 5 === 2 || j % 5 === 3
      const h = rise * (big ? 1.19 : 0.71) * (0.25 + 0.51 * seed(j) + snap * (big ? 3.84 : 2.43))
      if (insideRim)
        fang(
          wx,
          -0.08,
          wz,
          -0.12 - 0.47 * snap,
          wa + (i ? PI : 0),
          0.061 * sin(j),
          big ? 2.27 : 1.68,
          h,
          1.73,
          rose,
          rise,
          1.04,
        )
      if (j % 2 === 0) {
        const k = fade(d, -0.73, -0.19, 0.26, 0.8)
        let b = r + side * (i ? 6.43 : 3.63),
          offset = side * (0.73 + 1.1 * snap),
          bendScale = 1
        if (side > 0) {
          const proj = ox * wvx + oz * wvz
          const disc = rimR * rimR - (o2 - proj * proj)
          const tMax = disc > 0 ? -proj + sqrt(disc) : 0
          if (tMax < r + 0.55) continue
          b = min(b, tMax)
          bendScale = min(1, (b - r) / 6.43)
          offset = min(offset, (b - r) * 0.42)
        } else if (!insideRim) continue
        const y = rise * (0.29 + 0.74 * seed(j + 44) + snap * (i ? 2.78 : 1.19))
        const cx = (r + 0.51 * side) * wvx,
          cz = (r + 0.51 * side) * wvz
        if ((ox + cx) * (ox + cx) + (oz + cz) * (oz + cz) <= rimR * rimR)
          plume(
            ox + cx,
            0.01,
            oz + cz,
            -0.84 * side,
            wa,
            0.1,
            1.34 * rise,
            y * 1.67,
            2.1,
            0xb20d44,
            k,
            0.63,
            j,
          )
        if (j % 4 === 0 && insideRim)
          line(
            RIP,
            0xa01857,
            1.1,
            k,
            0.27 * k,
            j,
            x,
            0.01,
            z,
            x + vz * 0.85 * bendScale,
            y * 0.65,
            z - vx * 0.85 * bendScale,
            (r + offset) * vx + vz * bendScale,
            y * 1.48,
            (r + offset) * vz - vx * bendScale,
            vx * b,
            y * 0.59,
            b * vz,
            vz,
            0,
            -vx,
            0.93,
          )
        if (i && b - r > 1.2)
          fang(
            ox + b * wvx,
            -0.14,
            oz + b * wvz,
            -0.29,
            wa,
            0.11 * sin(j),
            2.07,
            h * 0.88,
            2.22,
            0xb629aa,
            snap,
            0.84,
          )
        if (j % 4 === 0 && insideRim) splashes(wx, 0.04, wz, d, 2.74, 8, rose)
        if (j % 4 === 0 && insideRim) chips(wx, 0.17, wz, d, 2, 2.92, 8, rose)
      }
    }
  }
  function procession(a) {
    const t = a.t,
      k = fade(t, 0.08, 1.16, 5.69, 6.86),
      N = small ? 13 : 19
    basis(0, 0, a.yaw)
    for (let side = -1; side <= 1; side += 2) {
      let hit = 0,
        lift = 0
      for (let j = 0; j < 3; j++) {
        if (j !== 2 && side !== (j ? 1 : -1) * a.side) continue
        const d = t - a.beats[j]
        hit = max(hit, fade(d, -0.265, 0.015, 0.093, 0.83))
        lift = max(lift, fade(d, -1.29, -0.49, -0.29, -0.075))
      }
      const shoulder = 1.48 + boss.root.position.y
      // Each row articulates outwards from the wrist of the wing. Tips lag
      // behind the joint and rake across the floor on that side's beat.
      for (let row = 0; row < 3; row++) {
        const amount = row === 0 ? N : row === 1 ? N - 3 : N - 6
        for (let j = 0; j < amount; j++) {
          const u = j / (amount - 1),
            scallop = sin(PI * u),
            sway = sin(4 * t - 4 * u)
          const open = smooth(0.06 + 0.42 * u, 0.99 + 0.34 * u, t) * k
          const x = side * open * (1.86 + u * 4.74),
            y = shoulder + open * (0.17 + 1.44 * scallop + 0.83 * u + lift * (1.2 + u) - hit * (0.9 + u)),
            z = -1.85 * open * scallop
          const dx = side * open * ((1.59 + u * 10.3 + 1.31 * seed(j)) * (1 - row * 0.126))
          const dy =
            shoulder +
            open *
              (-2.39 +
                6.09 * u ** 2.61 -
                0.84 * scallop +
                0.32 * sway +
                0.61 * seed(j + 3) +
                lift * (2.7 + u) -
                hit * (1.38 + 5.6 * u) +
                row * 0.76)
          const dz =
            open * (1.65 - 3.39 * u + 0.82 * seed(j) + hit * (4.1 + 2.15 * u) + 0.45 * sway + row * 0.61)
          const root = side * (0.28 + 0.36 * row * open)
          const width = (0.49 + 0.24 * scallop - 0.068 * row) * open
          line(
            QUILL,
            row === 0 ? 0x318bff : row === 1 ? 0x4928c3 : 0x653edf,
            (row ? 0.85 : 1.4) + 0.41 * hit,
            k,
            width,
            j + row * 3,
            root,
            shoulder - 0.26 * row,
            -0.13,
            x,
            y + 1.25,
            z,
            (dx + x) * 0.48,
            y + 1.16 + lift - 0.96 * hit,
            z - 0.98 + 0.58 * row,
            dx,
            dy,
            dz,
            -0.39 * side,
            1,
            0.48,
            0.59 * side,
          )
        }
      }
      // The two pale spines stay legible at the steep combat camera angle.
      for (let j = 0; j < 3; j++) {
        const top = k * (2.24 + 1.81 * lift - 2.9 * hit),
          tip = side * k * (9.65 + j * 0.75)
        line(
          BLADE,
          j === 0 ? ice : plum,
          1.41 - j * 0.34,
          k,
          k * (0.14 + 0.061 * j),
          j,
          side * 0.24,
          shoulder,
          0,
          side * 2.9 * k,
          shoulder + top * 1.07,
          -0.37,
          side * 5.85 * k,
          shoulder + top + 0.22 * j,
          -3,
          tip,
          shoulder + top * 1.23 + 0.32 * j,
          -0.82 + 4.51 * hit,
        )
      }
    }
    for (let j = 0; j < 3; j++) {
      const d = t - a.beats[j]
      if (d < -0.91 || d > 1.23) continue
      const side = (j ? 1 : -1) * a.side,
        wave = fade(d, -0.104, 0.028, 0.19, 0.83),
        hot = fade(d, -0.07, 0.01, 0.074, 0.52)
      const start = j === 2 ? 2.65 : -0.8
      const count = small ? 15 : 24
      for (let dir = -1; dir <= 1; dir += 2) {
        if (j < 2 && dir !== side) continue
        for (let m = 0; m < count; m++) {
          const z = 23.91 * ((m + 0.36 * seed(m)) / (count - 1) - 0.5),
            r = sqrt(max(0.01, 180 - z * z))
          const shift = seed(m + 32)
          const h = (2.14 + 3.78 * shift) * wave
          const end = dir * r,
            x = dir * (start + 0.32 + shift * 1.49)
          const crest =
            dir * (start + (r - start) * (0.34 + 0.54 * smooth(-0.22, 0.49, d) + 0.18 * sin(m * 6.91)))
          const hue = m % 3 ? blue : 0x964dff
          plume(
            c * crest + s * z,
            0.045,
            c * z - s * crest,
            -0.21 - 0.62 * shift,
            a.yaw + dir * 1.32,
            -0.31,
            1.57 * wave,
            h * 1.12,
            3.42,
            hue,
            wave,
            0.94,
            m,
          )
          line(
            FIRE,
            hue,
            0.96,
            wave,
            (0.64 + shift) * wave,
            m,
            x,
            0.08,
            z,
            crest * 0.46,
            h * 0.6,
            z - 1.59,
            crest,
            h * 0.88,
            z + 0.37,
            end,
            0.17,
            z + 0.97,
            0,
            1,
            0.39,
            dir * 0.97,
          )
          if (m % 5 === 1) splashes(c * crest + s * z, 0.08, c * z - s * crest, d, 3.94, 6, ice)
          if (m % 3 === 1) {
            const rake = dir * (0.75 + 4.13 * seed(m + 3))
            line(
              BOLT,
              m % 2 ? ice : 0xab6aff,
              1.54,
              hot,
              0.094 * wave,
              m,
              x,
              0.09,
              z,
              crest * 0.53,
              h * 0.39,
              z - rake * 0.45,
              crest,
              h * 0.84,
              z + rake * 0.57,
              end,
              0.14,
              z + 1.49,
            )
          }
          const launch = fade(d, -0.17 - 0.41 * shift, 0.016, 0.36, 0.99 + 0.22 * shift)
          const x1 = dir * (start + (r - start) * seed(m)),
            y1 = 1.22 * launch + max(d, 0) * (3.17 + 3 * shift)
          line(
            QUILL,
            m % 3 ? 0x5b60ef : ice,
            1,
            launch,
            0.26 * launch,
            m,
            x1,
            y1,
            z,
            x1 + 0.2,
            y1 + 0.6,
            z + 0.58,
            x1 + dir,
            y1 + 0.96,
            z + 0.29,
            x1 + dir * (0.83 + shift),
            y1 + 0.93 + sin(time * 4 + m),
            z + 0.02,
          )
          if (m % 3 === 0) chips(c * x1 + s * z, 0.16, c * z - s * x1, d, 2.93, 3.51, 11, lilac)
        }
      }
      pipe.focusImpact(j === 2 ? 0 : side * c * 4, 1, j === 2 ? 0 : -side * s * 4, d, 0.9, false)
    }
  }
  function eclipseLids(y, yaw, d) {
    const form = fade(d, -5.18, -3.38, -0.205, 0.018)
    if (!form) return
    const open = fade(d, -4.48, -3.24, -0.4, -0.091)
    const size = form * (1 - 0.21 * smooth(-0.65, -0.19, d))
    eye(
      0,
      y,
      0,
      -0.51,
      yaw,
      0.06 * sin(1.4 * time),
      size * 5.45,
      size * 2.63,
      size * 2.39,
      rose,
      form,
      1,
      open,
    )
    // A sunburst of lancets in several depths, following the eye's lids.
    for (let j = 0; j < (small ? 30 : 48); j++) {
      const v = (j / (small ? 30 : 48)) * 2 * PI,
        x = cos(v),
        b = sin(v),
        star = seed(j + 14)
      const height = 2.36 * (0.11 + 0.89 * open),
        length = 0.57 + star * 2.39
      const dx = x * size * (5.21 + length),
        dy = b * (height + length) * size,
        dz = -0.6 * dy
      const base = x * size * 3.8,
        e = height * b * size * 0.82
      const bend = sin(time * 1.45 + v * 4) * 0.64
      line(
        QUILL,
        j % 3 ? 0x8f1535 : gold,
        1.06,
        form,
        (0.39 + 0.19 * star) * size,
        j,
        base,
        y + e,
        -e * 0.6 - 0.51,
        base * 1.31 + bend,
        y + e * 1.24,
        -e,
        dx * 0.87 + bend,
        y + dy * 0.75,
        dz - 0.52,
        dx,
        y + dy,
        dz,
        -b,
        x,
        -0.5 * x,
        0.69 * b,
      )
      if (j % 3 === 0)
        line(
          FIRE,
          0xfd3b14,
          1.54,
          form,
          0.69 * size,
          j,
          base,
          y + e,
          -e * 0.59,
          dx,
          y + e * 1.29,
          -e - 0.2,
          dx * 0.74 + bend,
          y + dy,
          dz - 1.54,
          dx * 1.12,
          y + dy * 1.38,
          dz,
        )
    }
    // A closeable almond outline and arcing plasma behind the corona.
    for (let dir = -1; dir <= 1; dir += 2) {
      const h = dir * size * open * 3.31
      line(
        BLADE,
        gold,
        2.1,
        form,
        0.18 * size,
        dir,
        -5.46 * size,
        y,
        0,
        -1.71 * size,
        y + h,
        -h * 0.54,
        1.71 * size,
        y + h,
        -h * 0.54,
        5.46 * size,
        y,
        0,
      )
      const height = dir * size * (4.16 + 0.51 * sin(2 * time))
      line(
        FIRE,
        rose,
        1.62,
        form * 0.73,
        0.56 * size,
        dir,
        -8.39 * size,
        y - 1.25,
        -1,
        -3.93 * size,
        y + height,
        -2.54,
        5 * size,
        y + height,
        -4.33,
        9.5 * size,
        y + 1.43,
        -0.69,
      )
    }
    const build = fade(d, -4.28, -2.06, -0.28, 0.016)
    for (let j = 0; j < 43; j++) {
      const v = (time * 0.73 + j * 0.677) % 1,
        h = j * 2.4 + v * 1.59
      const r = (1 - v) * (6.6 + 6.68 * seed(j)),
        k = sin(v * PI) * build
      shard(
        sin(h) * r,
        0.14 + y * v,
        cos(h) * r,
        h,
        time * 3 + j,
        -v,
        0.27 * k,
        0.73 * k,
        0.27 * k,
        j % 3 ? gold : black,
        k,
        1.36,
      )
    }
  }
  function witness(a, cam, camera, f) {
    const d = a.t - a.beats[0]
    const flash = decay(d, 19) * (quiet ? 0.26 : 1)
    const y = 5.74 + 0.3 * sin(2 * time) + 1.72 * fade(d, -0.01, 0.18, 0.24, 1.18)
    const yaw = cam.yaw
    for (let j = 0; j < 3; j++) {
      const p = a.marks[0][j],
        k = fade(d, -4.98 + 0.21 * j, -3.74 + 0.21 * j, 0.54, 1.49)
      basis(p.s * 4.55, p.c * 4.55, p.yaw)
      mirror(ox, 1.66 * k, oz, 0, p.yaw, 0, k * 1.5, k * 1.84, 0.18, ice, k * 0.94, 1.42)
      for (let dir = -1; dir <= 1; dir += 2) {
        const r = dir * 1.49 * k
        line(BLADE, ice, 1.51, k, 0.115, dir, 0, 0.07, 0, r, 0.89, 0, r, 2.31, 0, 0, 3.68 * k, 0)
        line(
          QUILL,
          ice,
          1.38,
          k,
          0.32 * k,
          dir,
          0.87 * r,
          0.1,
          0,
          r,
          1.45,
          0,
          r,
          2.16,
          0,
          r * 0.46,
          2.93 * k,
          0,
          1,
          0.14,
          0,
        )
      }
      chips(ox, 0.35, oz, d - 0.49, 1.45, 1.98, 8, ice)
    }
    basis(0, 0, yaw)
    eclipseLids(y, yaw, d)
    // Cross the lid line once, then let the growing corona carry the motion.
    const pinch = fade(d, -0.225, -0.091, -0.052, 0.058)
    const cut = fade(d, -0.13, -0.058, 0.021, 0.154)
    const release = 1 - (1 - clamp((d + 0.009) / 0.37)) ** 4
    const reach = 6.3 * pinch + 19 * release
    line(
      SOLAR,
      gold,
      2.42,
      cut,
      cut * (0.096 + 0.8 * flash),
      0,
      -reach,
      y - 0.053 * reach,
      0,
      -4,
      y,
      1.36,
      4,
      y,
      1.36,
      reach,
      y + 0.053 * reach,
      0,
    )
    if (d > -0.09 && d < 1.55) {
      const light = fade(d, -0.002, 0.012, 0.38, 0.91)
      const dx = camera.position.x + f.ox,
        dz = camera.position.z + f.oz
      const tilt = -Math.atan2(camera.position.y - y, Math.hypot(dx, dz))
      const radius = 0.34 * pinch + release * (3.36 + 0.84 * smooth(0.19, 0.81, d))
      draw.sun(0, y, 0, tilt, Math.atan2(dx, dz), 0.09, radius, radius, radius, gold, light, 1, d)
      const jet = fade(d, -0.019, 0.012, 0.083, 0.39)
      line(SOLAR, gold, 2.61, jet, (0.67 + flash) * jet, 0, 0, 0.02, 0, 0, 1.55, 0, 0, 9.6, 0, 0, 16.7, 0)

      const exposed = fade(d, -0.009, 0.045, 0.86, 1.51)
      if (exposed)
        for (let j = 0; j < 3; j++) {
          const theta = a.marks[0][j].yaw + PI / 3
          const lift = (quiet ? 0.33 : 1) * (1.4 - 0.51 * smooth(-0.33, 0.89, cos(theta - yaw)))
          draw.vault(0, 0.066, 0, 0, theta, 0, 1, 1, 1, black, exposed, lift, d)
        }
      // They flare together on the beat and roll over at the court edge.
      const glass = fade(d, -0.006, 0.023, 0.58, 1.09)
      if (glass) {
        const roll = 1 - (1 - clamp(d / 0.31)) ** 3
        const spread = 0.12 + 0.89 * roll
        const rise = smooth(0.067, 0.38, d) * (1 - 0.46 * smooth(0.44, 1.04, d))
        for (let j = 0; j < 3; j++) {
          const theta = a.marks[0][j].yaw + PI / 3
          const lift = 1.59 - 1.03 * smooth(-0.55, 0.86, cos(theta - yaw))
          draw.eruption(
            0,
            0.107 + 0.41 * rise,
            0,
            0,
            theta,
            0,
            spread,
            0.055 + rise * lift,
            spread,
            gold,
            glass,
            1,
            d,
          )
        }
      }
      chips(0, y, 0, d - 0.03, 15.7, 5.4, 48, gold)
    }
    // The last cut opens through the vertical pupil and lands in the
    // fractured floor as the three fronts reach the outside of the court.
    const fall = fade(d, 0.21, 0.297, 0.36, 0.71)
    if (fall) {
      line(
        SOLAR,
        0xff6412,
        1.84,
        fall,
        1.03 * fall,
        1,
        0,
        0.014,
        0,
        0.32,
        2,
        -0.26,
        0,
        5.2,
        0,
        0,
        y + 0.75,
        0,
      )
    }
    // Large shards accelerate out in a fan before their edges go dark.
    // The oldest slivers fall behind the fire and lose angular velocity.
    if (d > 0.052 && d < 1.47) {
      const N = small ? 12 : 19
      for (let j = 0; j < N; j++) {
        const v = j * 2.4 + 0.18 * seed(j + 9),
          q = seed(j * 3 + 7)
        const t = (d - 0.054 - 0.25 * q) / (0.68 + 0.53 * seed(j + 4))
        if (t <= 0 || t >= 1) continue
        const k = fade(t, 0, 0.13, 0.45, 1)
        const travel = 1 - (1 - t) ** 3
        const r = 2.7 + (3.4 + 8.68 * seed(j + 18)) * travel
        const ax = cos(v) * r * 1.32
        const h = y + sin(v) * r * 0.48 + 3.6 * t - 5.2 * t * t
        const az = 0.86 + 2.65 * seed(j + 1) + travel * 3.1 * (q - 0.55)
        const length = (0.17 + 0.96 * seed(j - 3)) * (1 - 0.52 * t)
        if (h < 1.24) continue
        draw.scale(
          ax * c + az * s,
          h,
          az * c - ax * s,
          0.73 * t,
          yaw + v + t * (3.9 * q - 1.8),
          v - 1.57 + t * 1.24,
          length * 0.94,
          length,
          length * 0.62,
          black,
          k,
          1,
          t,
        )
      }
    }
    if (abs(d) < 0.29) pipe.focusImpact(-f.ox, y, -f.oz, d, 1.47, false)
  }
  function focus(f, a, beat) {
    const hue =
      a.id === 'witness'
        ? gold
        : a.id === 'flockfall' || a.id === 'trace' || a.returned
          ? ice
          : a.id === 'maw' || a.id === 'seam' || a.id === 'queen'
            ? rose
            : lilac
    const k = fade(a.t, 0, 0.33, a.beats.at(-1), a.beats.at(-1) + 0.47)
    if (!k) return
    boss.glass.group.getWorldPosition(hand)
    boss.bones.RightHand.getWorldPosition(palm)
    const x = f.ox + hand.x,
      y = hand.y,
      z = f.oz + hand.z
    const r = k * (0.63 + 0.34 * beat)
    for (let j = 0; j < 5; j++) {
      const h = j * 2.4 + time * 2.77,
        vx = sin(h) * r,
        vz = cos(h) * r
      stroke(
        j ? FIRE : BLADE,
        hue,
        1.54,
        k,
        0.048 + j * 0.023,
        j,
        x,
        y,
        z,
        x + vx,
        y + 0.47,
        z + vz,
        f.ox + palm.x - vz,
        palm.y + vx,
        f.oz + palm.z + vx,
        f.ox + palm.x,
        palm.y,
        f.oz + palm.z,
      )
    }
    for (let j = 0; j < 17; j++) {
      const u = (time * 1.29 + j * 0.617) % 1,
        w = 1 - u,
        b = j * 2.4 + time * 2.98
      shard(
        x + sin(b) * r * w * 1.8,
        y + w * cos(b * 2),
        z + cos(b) * r * w * 1.8,
        b,
        j,
        b,
        0.061,
        0.18,
        0.087,
        hue,
        k * sin(u * PI),
        1.26,
      )
    }
  }
  const hard = masquerade(draw, pipe, chips, seed)
  function update(g, camera, cam) {
    const f = g.field,
      a = f.cast
    time = f.clock
    quiet = cam.reduced
    let beat = 0
    if (a) for (let j = 0; j < a.beats.length; j++) beat = max(beat, decay(a.t - a.beats[j], 10))
    draw.begin(f, quiet, beat)
    boss.castLight.value
      .setHex(a ? drawColor[a.id] : 0)
      .multiplyScalar(
        a
          ? (quiet ? 0.42 : 0.76) *
              (beat + 0.23 * smooth(0, 0.32, a.t) * (1 - smooth(a.length - 0.59, a.length, a.t)))
          : 0,
      )
    print(f, a)
    if (f.state === 'intro') {
      const k = fade(f.intro, 3.94, 4.92, 6.37, 7.22)
      if (k)
        for (let j = 0; j < 17; j++) {
          const h = j * 2.4 + time * 1.73,
            r = 2.37 + 1.6 * seed(j)
          bat(
            f.ox + sin(h) * r,
            1.6 + 2.92 * seed(j) + cos(h),
            f.oz + cos(h) * r,
            h + half,
            0.42 * k,
            15 * time + j,
            k,
            lilac,
          )
        }
      chips(f.ox, 0.34, f.oz, f.intro - 6.97, 3.42, 2.56, 38, lilac)
    }
    if (f.state === 'won') chips(f.ox, 1.17, f.oz, f.result - 0.87, 1.91, 2.27, 55, lilac)
    if (f.open) chips(f.ox, 1.26, f.oz, 2.75 - f.open, 1.37, 1.14, 24, white)
    if (a) {
      if (!cam.reverseAngle) focus(f, a, beat)
      if (a.id === 'vesperal') procession(a)
      else if (a.id === 'trace') hard.trace(a, f)
      else if (a.id === 'queen') hard.queen(a, f, camera, quiet)
      else if (a.id === 'witness') witness(a, cam, camera, f)
      else
        for (let i = 0; i < a.beats.length; i++) {
          const d = a.t - a.beats[i],
            list = a.marks[i]
          for (let j = 0; j < list.length; j++) {
            const p = list[j]
            basis(p.x, p.z, p.yaw)
            if (a.id === 'hex') hex(p, d, i, j > 0)
            if (a.id === 'flockfall') flock(p, d, j)
            if (a.id === 'seam') seam(p, d, i)
            if (a.id === 'maw') bite(p, d, i)
            if (abs(d) < 0.32 && j === 0) {
              const lane = a.id === 'flockfall'
              pipe.focusImpact(lane ? g.x : ox - f.ox, 0.74, lane ? g.z : oz - f.oz, d, 0.65, false)
            }
          }
        }
    }
    draw.end()
  }
  update.dispose = () => {
    draw.dispose()
    print.dispose()
  }
  return update
}
