// One crimson thread leaves Yatsufusa for each grave. The cut ends come
// back to the guard before the fourth stroke. All points are in deck space.
import { V, surface, TAU } from '../mesh'
import { smooth, clamp } from '../combat'
import { riseAt, station, reap } from './retainers'
import { wristAt } from './puppetHands'
import { cluster, thread, porcelain, silk } from './filigree'
const { sin, cos, PI, min, max } = Math
const forces = [0.57, 0.69, 0.81, 1.02]

// Pinched base, split tip, curled edges. Turn each petal in three axes so it
// alternates between a needle and a broad flash of lacquer as it falls.
function shreds(root, u, touch) {
  const g = surface(touch ? 5 : 9, 4, (t, x) => {
    const v = 2 * x - 1,
      w = sin(PI * t) * (0.16 + 0.27 * t)
    return [
      w * v,
      t - 0.42 - 0.085 * t * t * (1 - Math.abs(v)),
      0.43 * t * t + 0.28 * w * v * v + 0.12 * t * v,
    ]
  })
  return cluster(
    root,
    'Three Before Me · petals',
    g,
    u,
    `varying vec2 st;
     vec3 deform(vec3 p){
       st=uv;
       p.z+=.17*uv.x*uv.x*sin(phase.y*11.+phase.x*7.);
       return p;
     }`,
    `varying vec2 st;
     void main(){
       float z=gap();
       if(z<=0. || P.y<.008 || view.z>-.1)discard;
       vec3 normal=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
       float glint=smoothstep(.53,.94,abs(dot(normal,vec3(.52,.68,.51))));
       float v=abs(st.y*2.-1.);
       vec3 c=mix(vec3(.22,.001,.017),vec3(1.43,.018,.059),st.x*(.7+.3*glint));
       c=mix(c,vec3(1.53,1.26,1.14)*(.58+.56*glint),step(.81,phase.y));
       c+=vec3(1.42,.39,.31)*smoothstep(.7,.99,v)*glint;
       gl_FragColor=vec4(c,phase.z*smoothstep(.0,.086,z)*(.19+.81*clearSight()));
     }`,
    touch ? 58 : 112,
    10,
  )
}

export function salvo(root, u, pen, boss, pipe, tips, touch) {
  const petals = shreds(root, u, touch)
  const { seed, stroke, star, right, eye, up } = pen
  const A = new V(),
    B = new V(),
    C = new V(),
    D = new V(),
    point = new V()
  const blade = new V(),
    hilt = new V(),
    centre = new V()
  const at = {}
  const source = new V()
  function local(v, p, x, y, z) {
    v.set(p.x + x * p.c + z * p.s, y, p.z - x * p.s + z * p.c)
  }
  function pluck(a, t, i, small, quiet) {
    const g = a.graves[i],
      age = t - riseAt[i],
      d = t - a.beats[i]
    const side = (i === 0 ? -1 : 1) * a.sign
    if (t > 0.44 && age < 0.56) {
      const open = smooth(0.444, riseAt[i] + 0.086, t)
      const power = (1 - smooth(0.016, 0.53, age)) * open
      D.set(g.x, 0.16, g.z)
      A.copy(blade)
      B.lerpVectors(A, D, 0.29).addScaledVector(right, -0.36 * side)
      C.lerpVectors(A, D, 0.72).addScaledVector(right, 0.48 * side)
      B.y = 0.23
      C.y = 0.53
      stroke(A, B, C, D, 0.118, porcelain, power, 0.53, 0, open, smooth(0.03, 0.58, age))
      star(D, 0.51, 0.18, porcelain, power)
    }
    // A small updraft from each opening grave, then a downward shower
    // from the point at which its strings break.
    for (let burst = 0; burst < 2; burst++) {
      const elapsed = burst ? d : age
      if (elapsed < 0 || elapsed > 0.88) continue
      if (burst) wristAt(a, i, a.beats[i], at, source, quiet)
      else source.set(g.x, 0, g.z)
      const n = burst ? (small ? 10 : 24) : small ? 6 : 15
      for (let j = 0; j < n; j++) {
        const k = i * 64 + j + burst * 32,
          h = seed[k],
          r = seed[k + 221],
          v = seed[k + 427]
        const s = elapsed - 0.097 * h
        const life = 0.54 + 0.236 * v
        if (s < 0 || s >= life) continue
        const f = s / life
        const angle = TAU * r + side * f * (small ? 0.79 : 1.75)
        const dist = 0.23 + (small ? 0.69 : 1) * (0.51 + v) * (1 - (1 - f) ** 3)
        const y = burst
          ? source.y + 0.54 * (h - 0.5) + s * (1.08 * r - 7.3 * s)
          : 0.13 + s * (3.2 + 4.8 * h - 8 * s)
        point.set(source.x + dist * cos(angle), max(0.066, y), source.z + dist * sin(angle))
        const fade = smooth(0, 0.104, f) * (1 - smooth(0.43, 1, f))
        petals.place(
          point,
          (0.104 + 0.21 * r) * fade,
          angle + 5 * s,
          v * TAU + 6 * s,
          side * (h * 6 + 3 * s),
          f,
          h,
          fade,
        )
      }
    }
  }

  function recall(a, t, i, small) {
    const k = smooth(3.46 + 0.051 * i, 4.115, t)
    if (k <= 0 || k >= 1) return
    station(a, i, a.beats[i] + 0.48, at)
    const side = i === 0 ? -a.sign : i === 1 ? a.sign : 0.18 * a.sign
    A.set(at.x, 0.081, at.z)
    B.copy(A).addScaledVector(right, side * (1.98 + 0.21 * i))
    B.y = 2.56 + 0.37 * i
    C.copy(hilt)
      .addScaledVector(right, side * (1.57 + 0.76 * k))
      .addScaledVector(eye, -0.57)
    C.y = 3.18 + 0.61 * i
    const life = sin(PI * k)
    const head = min(1, 1.71 * k)
    stroke(A, B, C, hilt, small ? 0.108 : 0.18, porcelain, life, 0.58, 0, head, k * k * k)
    B.y += 0.34
    C.addScaledVector(right, side * 0.36)
    stroke(A, B, C, hilt, 0.029, thread, life, k, 0, head, k * k)
    for (let j = 0; j < (small ? 5 : 14); j++) {
      const v = clamp(k - 0.24 * seed[j + 22] + 0.1)
      const b = 1 - v
      point
        .copy(A)
        .multiplyScalar(b * b * b)
        .addScaledVector(B, 3 * v * b * b)
        .addScaledVector(C, 3 * b * v * v)
        .addScaledVector(hilt, v * v * v)
      point.x += life * (seed[j + 71] - 0.5) * 0.59
      point.y += life * (seed[j + 39] - 0.5) * 0.49
      petals.place(
        point,
        (0.087 + 0.15 * seed[j + 182]) * life,
        7 * v,
        5 * k + j,
        3.7 * j + 5 * v,
        k,
        seed[j + 5],
        life,
      )
    }
  }

  function pike(p, d) {
    const k = smooth(-0.173, 0.016, d)
    const fade = 1 - smooth(0.025, 0.26, d)
    // At long range the point starts well short of the locked target.
    // Wind the two filaments around the shaft until the thrust releases.
    const along = (tips[0].x - p.x) * p.s + (tips[0].z - p.z) * p.c
    const back = min(0, along + 1.02) * (1 - k)
    const tension =
      smooth(-0.424, -0.224, d) * (1 - 0.78 * (smooth(-0.18, -0.116, d) - smooth(-0.071, -0.018, d)))
    for (let s = -1; s <= 1; s += 2) {
      local(A, p, 0.31 * s, 1.12 + 0.43 * s, back - min(p.range, 3.34) - 0.37)
      local(B, p, 0.89 * s, 1.18 - 0.58 * s, back - 1.87)
      local(C, p, -0.26 * s, 0.91, back - 0.91)
      local(D, p, 0, 0.91, p.past * k)
      D.lerp(tips[0], 1 - k)
      stroke(A, B, C, D, 0.036 + 0.081 * k, porcelain, tension * fade, 0.68, 0, 1, 1 - fade)
    }
    star(D, 0.19, 0.72, porcelain, fade * k, 0.31)
  }

  function sickle(p, d) {
    // A single sail follows the outside of the hook. Its open centre
    // leaves the safe step inside the scythe unobstructed.
    const k = smooth(-0.16, 0.176, d),
      fade = 1 - smooth(0.13, 0.368, d)
    const edge = reap(d) + 0.319
    for (let j = 0; j < 2; j++) {
      const radius = 2.89 + 0.24 * j
      for (let m = 0; m < 4; m++) {
        const v = m / 3
        const ang = edge - (1 - v) * k * (2.43 + 0.44 * j)
        const x = sin(ang) * radius,
          z = cos(ang) * radius
        const pt = m === 0 ? A : m === 1 ? B : m === 2 ? C : D
        pt.set(
          p.sx + p.c * x + p.s * z,
          0.49 + (0.48 + 0.31 * j) * (1 + cos(4 * v + k * 3)),
          p.sz - p.s * x + p.c * z,
        )
        if (m === 3) pt.lerp(tips[1], 1 - smooth(0.088, 0.261, d))
      }
      stroke(
        A,
        B,
        C,
        D,
        j ? 0.048 : 0.32,
        porcelain,
        fade * smooth(-0.16, -0.03, d),
        j ? 0.89 : 0.42,
        0,
        1,
        1 - fade,
      )
    }
  }

  function headsman(p, d, small) {
    const tension = smooth(-0.54, -0.29, d) * (1 - smooth(-0.153, -0.046, d))
    const rise = smooth(0, 0.121, d)
    const fade = 1 - smooth(0.045, 0.422, d)
    for (let s = -1; s <= 1; s += 2) {
      if (tension > 0) {
        local(A, p, s * 0.81, 0.08, -0.25)
        local(B, p, s * 1.31, 1.41, -0.69)
        local(C, p, s * 0.42, 2.81, -0.92)
        stroke(A, B, C, tips[2], 0.06, porcelain, tension, 0.65)
      }
      if (!rise) continue
      // Two banks of blade-shaped splinters follow the lateral cracks.
      for (let j = 0; j < (small ? 2 : 4); j++) {
        const z = (seed[31 + j] - 0.5) * 1.82
        const width = s * (1.17 + 0.4 * j)
        local(A, p, s * 0.046, 0.045, z * 0.29)
        local(B, p, width * 0.66, 0.04, z)
        local(C, p, width * 0.78, 0.29 + 0.3 * j, z + 0.41)
        local(D, p, width, 1.96 - 0.37 * j, z + 0.3 * j)
        stroke(A, B, C, D, 0.21 - 0.034 * j, porcelain, fade, 0.42, 0, rise, 1 - fade)
      }
    }
  }

  // A dodge leaves petals rolling along the locked lane. No flash, split
  // or burst at the player's new position.
  function slipstream(p, d, small) {
    for (let j = 0; j < (small ? 15 : 36); j++) {
      const r = seed[j + 45],
        h = seed[j + 275],
        v = seed[j + 622]
      const t = d - 0.123 * r
      if (t <= 0) continue
      const f = clamp(t / (0.46 + 0.34 * h))
      if (f >= 1) continue
      const life = smooth(0, 0.114, f) * (1 - smooth(0.38, 1, f))
      const x = (j % 2 ? 1 : -1) * (0.08 + (0.21 + v) * sin(PI * f))
      const z = (r - 1) * min(p.range, 3.8) + r * p.past
      local(point, p, x, 0.073 + sin(PI * f) * (0.38 + 0.68 * h), min(p.past, z + 0.47 * f))
      petals.place(
        point,
        (0.128 + 0.15 * h) * life,
        5 * t + j,
        4 * v - 6 * t,
        TAU * r + 4 * f,
        f,
        v,
        life,
      )
    }
  }
  function cut(p, d, small, quiet) {
    const breath = smooth(-0.47, -0.25, d) * (1 - smooth(-0.205, -0.127, d))
    star(blade, 0.76, 0.34, porcelain, breath, -0.71)
    if (d < -0.164) return
    const k = smooth(-0.164, 0.04, d),
      fade = 1 - smooth(0.046, 0.294, d)
    // Three lengths pulled through the actual tip, even on a miss.
    for (let j = -1; j <= 1; j++) {
      local(A, p, j * 0.61, 1.31 + 0.68 * j, -p.range)
      local(B, p, -j * 1.06, 1.16 - 0.58 * j, -p.range * 0.61)
      local(C, p, j * 0.45, 0.94 + 0.18 * j, -p.range * 0.29)
      D.copy(blade)
      stroke(
        A,
        B,
        C,
        D,
        j ? 0.041 : 0.19,
        porcelain,
        fade * smooth(-0.164, -0.096, d),
        0.6,
        0,
        1,
        1 - fade,
      )
    }
    if (d < 0) return
    if (!p.landed) return slipstream(p, d, small)
    centre.set(p.hitX, 1.03, p.hitZ).addScaledVector(eye, 0.2)
    const sign = p.c * right.x - p.s * right.z > 0 ? 1 : -1
    const angle = -0.72 * sign
    const half = (p.parried ? 2.54 : small ? 3.48 : 5.84) * (0.67 + 0.33 * smooth(-0.023, 0.061, d))
    const slash = 1 - smooth(0.04, 0.324, d)
    const flash = 1 - smooth(0.018, 0.128, d)
    star(centre, 1.74, 0.31, porcelain, flash * (quiet ? 0.37 : 1), angle)
    for (let j = -1; j <= 1; j++) {
      const offset = j * (0.02 + 0.43 * (1 - slash))
      // Let the lower end meet the deck, then peel up the frayed edge.
      A.copy(centre)
        .addScaledVector(right, -half * 0.75)
        .addScaledVector(up, half * 0.66 * sign + offset)
      D.copy(centre)
        .addScaledVector(right, half * 0.75)
        .addScaledVector(up, -half * 0.66 * sign + offset)
      B.lerpVectors(A, D, 0.31)
        .addScaledVector(eye, 0.13)
        .addScaledVector(up, 0.61 * offset)
      C.lerpVectors(A, D, 0.72)
        .addScaledVector(eye, 0.26)
        .addScaledVector(up, -0.71 * offset)
      const peel = smooth(0.055, 0.275, d)
      stroke(
        A,
        B,
        C,
        D,
        (j ? 0.058 : 0.411) * slash,
        j ? silk : porcelain,
        slash * (quiet ? 0.63 : 1),
        j ? k : 0.89,
        0,
        1 - (sign < 0 ? 0.64 * peel : 0),
        sign > 0 ? 0.64 * peel : 0,
      )
    }
    for (let j = 0; j < (small ? 36 : 92); j++) {
      const r = seed[j + 502],
        h = seed[j + 326],
        v = seed[j + 95]
      const t = d - 0.098 * v
      if (t <= 0) continue
      const f = clamp(t / (0.57 + 0.42 * h))
      const s = j % 2 ? 1 : -1
      const arc = 1 - (1 - f) ** 3
      const x = s * (0.32 + (1.07 + 4.64 * r) * arc) * (quiet ? 0.49 : 1)
      point
        .copy(centre)
        .addScaledVector(right, x)
        .addScaledVector(eye, (v - 0.5) * arc * 3.4)
      point.y = max(0.06, centre.y + arc * (0.44 + 1.71 * h - 0.34 * x * sign) + t * (0.75 - 5.82 * t))
      const life = smooth(0, 0.044, t) * (1 - smooth(0.27, 1, f))
      petals.place(
        point,
        (0.127 + 0.237 * v) * life,
        angle + t * 7.1 + 3 * h,
        4 * r - t * 6.4,
        v * TAU + 4 * t,
        f,
        r,
        life,
      )
    }
  }
  return (f, quiet) => {
    petals.begin()
    const a = f.cast
    if (a?.id === 'retainers') {
      const t = a.t,
        small = touch || quiet
      blade.copy(boss.tip)
      blade.x += f.ox
      blade.z += f.oz
      boss.blade.localToWorld(hilt.set(0, 0.056, 0))
      hilt.x += f.ox
      hilt.z += f.oz
      const plant = smooth(0.13, 0.369, t) - smooth(0.39, 0.46, t)
      star(blade, 0.64, 0.25, porcelain, plant, -0.58)
      if (t > 0.36 && t < 0.83) {
        point.copy(blade)
        point.y = 0.14
        star(point, 1.59, 0.34, porcelain, smooth(0.44, 0.462, t) - smooth(0.47, 0.66, t))
        if (!quiet) pipe.focusImpact(blade.x - f.ox, 0.14, blade.z - f.oz, t - 0.46, 0.68, false)
      }
      for (let i = 0; i < 3; i++) {
        pluck(a, t, i, small, quiet)
        recall(a, t, i, small)
      }
      for (const p of a.marks) {
        const d = t - p.time,
          i = p.index
        if (p.canceled || d < -0.49 || d > (i === 3 ? 1.1 : 0.462)) continue
        if (i === 0) pike(p, d)
        if (i === 1) sickle(p, d)
        if (i === 2) headsman(p, d, small)
        if (i === 3) cut(p, d, small, quiet)
        if (quiet || d < -0.1 || d > 0.39 || (!p.landed && i !== 2)) continue
        pipe.focusImpact(
          (i === 2 ? p.x : p.hitX) - f.ox,
          i === 2 ? 0.14 : 1,
          (i === 2 ? p.z : p.hitZ) - f.oz,
          d,
          forces[i],
          false,
        )
      }
    }
    petals.finish()
  }
}
