import * as T from 'three'
import { rng, TAU } from '../../mesh'
import { clamp, smooth } from '../../combat'
import { atelier } from './atelier'
import { warning } from './ground'
import { bloomRadii, tileParity, stave } from './score'
const { PI, sin, cos, abs, hypot, min, max, exp } = Math
const brass = [1.66, 0.69, 0.102],
  champagne = [1.96, 1.6, 0.84],
  sea = [0.032, 1.26, 0.99],
  silk = [0.025, 0.32, 0.43],
  rose = [1.35, 0.058, 0.36],
  coral = [1.87, 0.21, 0.041],
  ice = [0.5, 1.07, 1.91],
  night = [0.058, 0.018, 0.102],
  blood = [1.58, 0.018, 0.046],
  ink = [0.087, 0.052, 0.38],
  mint = [0.071, 1.66, 1.26],
  violet = [0.81, 0.2, 1.48]
const windowed = (x, a, b, c, d) => smooth(a, b, x) * (1 - smooth(c, d, x))
const envelope = (age, lead, tail) => windowed(age, -lead, -lead + 0.34, 0.06, tail)
const bell = (x) => exp(-abs(x) * 7)
const point = new T.Vector3(),
  origin = new T.Vector3(),
  rotation = new T.Quaternion()

// Open the lens before the first commitment. Retain the player's orbit,
// then tilt down for the footwork. Only the opening reveal banks.
export function hardLens(g, c, cam) {
  const a = g.field.cast
  if (!a?.extra || cam.reverseAngle || g.action?.id === 'r') return
  const t = a.t,
    long = a.ultimate
  const w = windowed(t, 0, long ? 1.14 : 0.58, a.beats.at(-1) + 0.05, a.length)
  const reveal = long && !cam.reduced ? windowed(t, 0.06, 0.63, 0.86, 1.92) : 0
  const height = long ? 16.9 - 12.4 * reveal : 7.4
  const z = long ? 12.4 + 2 * reveal : 8.6
  const follow = long ? 0.5 : 0.84
  const x = g.x * follow,
    v = g.z * follow
  origin.copy(c.position)
  rotation.copy(c.quaternion)
  c.position.set(x + sin(cam.yaw) * z, height, v + cos(cam.yaw) * z)
  c.lookAt(point.set(x, 0.83 + 3.13 * reveal, v))
  c.rotateZ(reveal * 0.044)
  c.position.lerp(origin, 1 - w)
  c.quaternion.slerp(rotation, 1 - w)
  c.fov += ((c.aspect < 1 ? 79 : long ? 63 : 55) - c.fov) * w
  c.updateProjectionMatrix()
  c.updateMatrixWorld()
}

function cadence(d, i, b, k) {
  const grow = smooth(-0.42, 0, b),
    open = envelope(b, 1, 0.67)
  // Pleats reach the rim even when the conductor is standing off-centre.
  const reach = 1.4 + grow * 26
  const fan = i ? d.innerFan : d.fan
  for (let s = -1; s <= 1; s += 2) {
    fan(0, 0.055, 0, s, 1.22 + 0.53 * k, reach, 0, 0, 0, i ? sea : silk, open * (0.64 + 0.19 * k))
  }
}
function requiem(d, a, t) {
  const alive = windowed(t, 0.06, 1.53, 6.59, 7.93)
  const hit = bell(t - a.beats[0]) + bell(t - a.beats[1]) + bell(t - a.beats[2])
  // A double rank of gilded pipes rises from the far reef.
  for (let j = -15; j <= 15; j++) {
    const q = j * 0.094,
      x = sin(q) * 11.61,
      z = -cos(q) * 11.61
    const height =
      (4.7 + 3.6 * cos(j * 0.44) ** 2 + 2.3 * cos(q) + hit * 1.54) *
      smooth(0.05, 0.97, t - 0.048 * abs(j))
    d.organ(x, -0.35, z, 1.08, height * alive, 1.08, -q, 0, -q * 0.09, j % 3 ? silk : brass, alive)
    d.petal(
      x,
      height * alive * 0.76,
      z,
      0.62,
      3.7,
      1.48,
      -q - 0.3,
      0.54 + j * 0.024,
      -q * 0.48,
      j % 2 ? sea : brass,
      alive * 0.93,
    )
  }
  // Scored lines are the actual pickup strip. Notes travel down the score.
  for (let i = 0; i < 2; i++) {
    const b = t - a.beats[i],
      s = i ? -1 : 1,
      fade = envelope(b, i ? 1.96 : 2.55, 0.7)
    for (let j = -2; j <= 2; j++)
      d.stave(
        j * 0.88,
        0.086 + max(0, b) * (1.9 + j * 0.41),
        0,
        s,
        1,
        1,
        0,
        0,
        0,
        j ? champagne : sea,
        fade * 0.89,
      )
    for (let j = 0; j < 9; j++) {
      const z = ((j * 3 + t * 3) % 27) - 13.5
      const x = stave(z, i) + 0.88 * ((j % 3) - 1)
      d.petal(x, 0.26 + sin(t * 4 + j) * 0.14, z, 0.29, 1.11, 0.61, 0.48, 0.03, -0.53, brass, fade)
    }
  }
  const age = t - a.beats[2],
    finish = envelope(age, 1.82, 1.27)
  for (let j = 0; j < 18; j++) {
    const dir = (j * TAU) / 18 + t * 0.31
    const r = 1.47 + 6 * (1 - smooth(-1.76, -0.09, age)) + smooth(0, 1, age) * 12
    d.petal(
      r * sin(dir),
      1.3 + max(0, age) * 3,
      r * cos(dir),
      1,
      5.92,
      2,
      dir,
      0.4 + 1.17 * smooth(-0.1, 0.49, age),
      0.29,
      a.chord ? sea : brass,
      finish,
    )
  }
}
function pendulum(d, age, i) {
  const alpha = envelope(age, 1.21, 0.71)
  const swing = (i ? -1 : 1) * 1.34 * sin(PI * 0.5 * clamp(age / 0.72, -1, 1))
  const z = 7.5 * sin(swing),
    y = 8.74 - 7.5 * cos(swing)
  // A suspended filigree bob drops through the locked lane.
  for (let j = -1; j <= 1; j++) {
    d.thread(
      j * 0.19,
      (8.74 + y) / 2,
      z * 0.5,
      1.8,
      1.8,
      7.5,
      0,
      PI / 2 - swing,
      0,
      j ? brass : champagne,
      alpha,
    )
  }
  d.cog(0, y, z, 1.54, 1.49, 1.54, 0.26, PI / 2 - swing, swing, brass, alpha)
  d.cog(0, y, z, 0.82, 1.2, 0.82, -0.27, PI / 2 - swing, -swing * 2, rose, alpha)
  for (let j = 0; j < 8; j++) {
    const r = (j * PI) / 4 + swing
    d.petal(0, y, z, 0.24, 1.05, 0.4, 0, -swing, r, champagne, alpha)
  }
  for (let j = -1; j <= 1; j += 2)
    d.slash(
      0,
      0.19,
      0,
      1.67,
      1,
      10,
      j === 1 ? 0 : PI,
      -0.02,
      0.09,
      rose,
      windowed(age, -0.29, -0.02, 0.05, 0.55),
    )
}
function hourglass(d, t, beats) {
  const turn = PI * smooth(2.6, 4.23, t),
    throb = bell(t - beats[0]) + bell(t - beats[1])
  const born = windowed(t, 0.03, 1.4, 6.08, 6.94)
  const shatter = smooth(6.08, 6.83, t),
    y = 5.41 + 0.24 * sin(3 * t)
  const size = (1 + 0.116 * throb) * born
  d.glass(0, y, 0, 2.41 * size, 3.46 * size, 2.41 * size, t * 0.36, 0, turn, rose, born * (1 - shatter))
  // Grains accelerate through the throat and disperse at the base.
  for (let j = 0; j < 64; j++) {
    const h = (t * 0.89 + j * 0.618) % 1,
      u = 1 - 2 * h * h
    const dir = 2.4 * j + t * 2.1,
      r = (0.07 + 1.52 * u * u) * (0.57 + 0.43 * sin(j * 1.27))
    const x = r * cos(dir),
      dy = u * 3.24
    d.fleck(
      x * cos(turn) - dy * sin(turn),
      y + x * sin(turn) + dy * cos(turn),
      r * sin(dir),
      0.046,
      0.18,
      0.046,
      0,
      0,
      turn,
      champagne,
      born,
    )
  }
  for (let s = -1; s <= 1; s += 2) {
    for (let j = 0; j < 3; j++) {
      const r = (2.62 - j * 0.28) * size
      const dy = (3.5 + 0.22 * j) * s
      d.cog(-sin(turn) * dy, y + cos(turn) * dy, 0, r, 1.84, r, 0, 0, turn, j === 1 ? rose : brass, born)
    }
    for (let j = 0; j < 8; j++) {
      const q = (j * PI) / 4 + t * 0.52
      d.petal(
        2.8 * sin(q) * size,
        y + s * 3.7,
        2.8 * cos(q) * size,
        0.74,
        2.55 * size,
        1.25,
        q,
        s === 1 ? 0.91 : 2.23,
        0,
        j % 2 ? rose : champagne,
        born,
      )
    }
  }
  for (let i = 0; i < 3; i++) {
    const age = t - beats[i],
      r = bloomRadii[i]
    const a = envelope(age, i ? 1.66 : 2.24, 1.27)
    for (let j = 0; j < 28; j++) {
      const q = (TAU * j) / 28,
        side = j % 2 ? 1 : -1,
        rad = r + side * 2.18
      const rise = smooth(-0.21, 0.16, age)
      d.petal(
        sin(q) * rad,
        0.08,
        cos(q) * rad,
        1.11,
        0.62 + rise * (i === 2 ? 5 : 3.25),
        1.73,
        q,
        side * (0.16 + 0.97 * rise),
        0.18 * sin(2 * q + t),
        side === 1 ? rose : champagne,
        a,
      )
    }
  }
}
function knot(d, b, i) {
  const fade = envelope(b, 1.17, 0.63),
    pull = smooth(-0.34, 0.013, b)
  for (let j = 0; j < 3; j++) {
    const theta = (j * TAU) / 3
    const r = 2.06 + (i ? 3.7 * (1 - pull) : 0.49 * (1 - pull))
    const x = -r * sin(theta),
      z = -r * cos(theta)
    for (let k = 0; k < 5; k++)
      d.thread(
        x,
        0.18 + (1 - pull) * (0.24 + 0.3 * k) + k * 0.12,
        z,
        2,
        2,
        2 * Math.sqrt(3) * r,
        theta + PI / 2,
        0.045 * sin(k * 5 + b * 11) * (1 - pull),
        0,
        k === 2 ? champagne : blood,
        fade,
      )
    d.petal(-2 * x, 0.07, -2 * z, 0.32, 3.6 * fade, 1.35, theta, 0.14, 0.1, night, fade)
    d.slash(x, 0.28, z, 4.08, 1.71, 2.06, theta, -0.2, 0.37, coral, windowed(b, -0.17, 0.022, 0.09, 0.5))
  }
}
function moonfall(d, t) {
  const split = smooth(1.87, 2.29, t) + 0.65 * smooth(3.37, 3.83, t)
  const end = smooth(6.26, 6.68, t),
    burst = smooth(6.67, 7.68, t)
  const a = windowed(t, 0, 1.44, 6.69, 7.84)
  for (let j = -1; j <= 1; j += 2) {
    const x = j * (split * (1 - end) + burst * 9),
      y = 7.4 + j * split * 0.81 - 5.8 * end + burst * 4,
      z = -6.74 + 6.74 * end
    const size = (4.46 + burst * 2) * smooth(0.08, 1.41, t)
    d.moon(x, y, z, j * size, size, size, 0.23 * j, 0, 0.43, night, a)
    for (let k = 0; k < 3; k++) {
      const r = size + 0.19 * k
      d.slash(
        x,
        y,
        z,
        r,
        1.44,
        r,
        (j * PI) / 2,
        PI / 2 + k * 0.11,
        -0.33 + j * 0.47,
        k === 1 ? ice : blood,
        a * 0.86,
      )
    }
  }
}
function cut(d, b, i) {
  const flash = windowed(b, -0.27, -0.014, 0.07, 0.64)
  for (let k = 0; k < (i === 3 ? 2 : 1); k++) {
    for (let j = -1; j <= 1; j++) {
      const r = 13.9 + 3 * j
      const x = i === 3 ? 0 : -3.16 + 3.3 * smooth(-0.18, 0.15, b)
      d.slash(
        k ? 0 : x,
        1.15 + j * 0.42,
        k ? x : 0,
        r,
        0.52,
        2.3,
        -PI / 2 + (k * PI) / 2,
        j * 0.29,
        0.13,
        j ? blood : ice,
        flash,
      )
    }
  }
  for (let j = 0; j < 15; j++) {
    const z = (j - 7) * 1.68
    const x = i === 3 ? 0.72 * sin(j) : 0.52
    d.petal(
      x,
      0.07,
      z,
      0.32,
      0.36 + 4.31 * flash,
      1.55,
      -PI / 2,
      -0.62 + flash,
      0.29 * sin(4 * j),
      j % 2 ? blood : ice,
      envelope(b, 1.19, 0.59),
    )
  }
}
function post(d, b) {
  const a = envelope(b, 1.19, 0.76),
    run = smooth(-0.28, 0.38, b)
  for (let j = 0; j < 5; j++) {
    const dir = (TAU * j) / 5
    for (let k = 0; k < 4; k++) {
      const r = 1.1 + k * 2.5 + run * 9.6,
        y = 0.4 + (1 - run) * (0.36 + 0.91 * k) + sin(b * 5 + j) * 0.16
      d.star(
        r * sin(dir),
        y,
        r * cos(dir),
        0.75,
        0.75,
        0.69,
        dir,
        0.32,
        b * 3 + j,
        k % 2 ? brass : violet,
        a,
      )
      d.page(
        r * sin(dir),
        y - 0.53,
        r * cos(dir),
        0.44,
        0.6,
        0.84,
        dir,
        0.24,
        0.23 * sin(k * 4 + b * 5),
        champagne,
        a * 0.93,
      )
    }
  }
}
function mosaic(d, i, b) {
  const a = envelope(b, i ? 1.38 : 2.49, 0.65)
  const crush = smooth(-0.54, 0, b)
  for (let j = -4; j < 4; j++)
    for (let k = -4; k < 4; k++) {
      // The final cross cuts through the middle row of tiles. Trim each
      // inner page to the safe boundary instead of dropping the whole row.
      const trimX = i === 3 && (j === 0 || j === -1) ? 1.14 : 0
      const trimZ = i === 3 && (k === 0 || k === -1) ? 1.14 : 0
      const x = j * 4 + 2 + (j < 0 ? -trimX : trimX),
        z = k * 4 + 2 + (k < 0 ? -trimZ : trimZ)
      if (hypot(abs(x) - 2 + trimX, abs(z) - 2 + trimZ) > 13.5) continue
      if (i !== 3 && !tileParity(x, z, i)) continue
      const flip = (j % 2 ? 1 : -1) * (1 - crush)
      const y = 0.12 + (4.31 + 1.42 * sin(x + z)) * (1 - crush) + smooth(0.02, 0.7, b) * 2
      const r = 0.22 + 0.78 * crush
      d.page(
        x,
        y,
        z,
        (2 - trimX) * r,
        1,
        (2 - trimZ) * r,
        flip * PI,
        flip * 1.09,
        flip * PI,
        j % 2 ? ink : violet,
        a * (0.63 + 0.31 * crush),
      )
      d.star(x, y + 0.37, z, 0.68, 0.68, 0.61, flip, (PI / 2) * crush, flip * PI, brass, a)
    }
  if (i === 3) {
    const r = 3.34 * a
    d.star(0, 7.3 - 5.8 * crush, 0, r, r, r, b * 1.34, 0.31, b * 0.42, mint, a * 0.86)
  }
}
const hues = { ilyra: sea, mirelle: rose, sayo: blood, nemi: violet }
export function hardShow(scene, effects, pipe, actor) {
  const d = atelier(effects, pipe, actor),
    mark = warning(scene, actor === 'nemi', actor === 'ilyra'),
    mobile = matchMedia('(pointer:coarse)').matches
  const random = rng(81293)
  const seeds = Array.from({ length: 88 }, () => [random(), random(), random(), random()])
  const hue = hues[actor]
  return (g, boss, cam) => {
    const f = g.field,
      a = f.cast?.extra && !cam.reverseAngle && g.action?.id !== 'r' ? f.cast : null
    mark(f, a)
    d.begin(f.clock, f.ox, f.oz)
    if (!a) {
      d.end()
      return
    }
    const t = a.t,
      long = a.ultimate
    const socket = boss.jewel || boss.book || boss.right || boss.limbs[0].fan.socket
    const next = a.beats[a.fired]
    const charge = next ? windowed(t - next, -1.1, -0.43, -0.14, 0.0) : 0
    for (let j = 0; j < 14 && charge > 0; j++) {
      const dir = j * 2.4 + 4 * t,
        r = 0.09 + ((j / 14 + t * 1.3) % 1) ** 2 * 0.78
      d.fleck(
        socket.x + r * sin(dir),
        socket.y + 0.31 * cos(dir * 2.1),
        socket.z + r * cos(dir),
        0.044,
        0.22,
        0.044,
        dir,
        1.25,
        t,
        j % 2 ? hue : champagne,
        charge,
      )
    }
    d.place(a.x - f.ox, a.z - f.oz, a.yaw)
    if (a.id === 'requiem') requiem(d, a, t)
    if (a.id === 'hourglass') hourglass(d, t, a.beats)
    if (a.id === 'moonfall') moonfall(d, t)
    for (let i = 0; i < a.marks.length; i++) {
      const m = a.marks[i],
        start = a.beats[i - 1] || 0,
        age = t - m.at
      if (t < start || age > 1.36) continue
      d.place(m.x - f.ox, m.z - f.oz, m.yaw)
      const flash = windowed(age, -0.049, 0.036, 0.083, 0.56)
      switch (a.id) {
        case 'cadence':
          cadence(d, i, age, flash)
          break
        case 'pendulum':
          pendulum(d, age, i)
          break
        case 'knot':
          knot(d, age, i)
          break
        case 'moonfall':
          cut(d, age, i)
          break
        case 'starpost':
          post(d, age)
          break
        case 'mosaic':
          mosaic(d, i, age)
          break
      }
      if (age > -0.105 && age < 0.48)
        pipe.focusImpact(m.x - f.ox, 0.78, m.z - f.oz, age, long ? 1.18 : 0.61, actor === 'sayo')
      if (age <= 0) continue
      const span = long ? 9 : 4
      for (let j = 0; j < (long ? 88 : 36); j += mobile || cam.reduced ? 2 : 1) {
        const [u, v, w, h] = seeds[j]
        const k = clamp(age / (0.47 + 0.87 * v))
        const dir = u * TAU
        const r = (0.22 + 0.78 * w) * span * (1 - (1 - k) ** 3)
        const y = (0.4 + h) * (long ? 4 : 2) * k * (1 - k) * 4 + 0.14
        const size = 0.025 + v * 0.082
        const x = a.id === 'requiem' && i < 2 ? stave(cos(dir) * r, i) : sin(dir) * r
        d.fleck(
          x,
          y,
          cos(dir) * r,
          size,
          0.19 + w * 0.6,
          size,
          dir,
          age * 8,
          h * TAU,
          j % 3 ? hue : champagne,
          1 - k * k,
        )
      }
    }
    d.end()
  }
}
