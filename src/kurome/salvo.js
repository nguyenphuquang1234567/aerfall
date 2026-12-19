// The three colours are borrowed by the weapons, carried back to the hilt,
// then released together. Every strike stays in the locked mark's frame.
import * as T from 'three'
import { V } from '../mesh'
import { smooth, clamp } from '../combat'
import { riseAt, station, reap } from './retainers'
import { cluster, honey, iris, copper, ruby } from './filigree'
const { sin, cos, PI, min } = Math
const forces = [0.69, 0.82, 0.87, 1.14]
function basalt(root, u) {
  // Unequal hexagonal sections: coarse charcoal underneath a thin copper lip.
  const p = [],
    idx = []
  for (let j = 0; j <= 3; j++)
    for (let k = 0; k <= 6; k++) {
      const t = (k * PI) / 3
      const r = [0.19, 0.27, 0.139, 0.006][j]
      p.push(r * cos(t) + (0.14 * j * j) / 9, [0, 0.32, 0.92, 1.37][j] + r * sin(2 * t), r * sin(t))
      if (j && k) {
        const n = j * 7 + k
        idx.push(n - 8, n - 7, n, n - 8, n, n - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  return cluster(
    root,
    'Three Before Me · fault',
    g,
    u,
    `
    varying vec3 stone;
    vec3 deform(vec3 p){stone=p;return vec3(p.x,p.y*phase.x-.11,p.z);}
  `,
    `
    varying vec3 stone;
    void main(){
      float z=gap();
      if(P.y<.006 || z<.0)discard;
      vec3 face=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
      float n=noise(vec2(stone.y*.91,stone.x+.71*stone.z+phase.y));
      float heat=smoothstep(.48,1.26,stone.y+.41*(n-.5));
      float crack=1.-smoothstep(.01,.06,abs(n-.44+.09*stone.y));
      vec3 c=vec3(.059,.017,.03)*(.4+abs(face.x));
      c+=enamel(3.)*(.74*crack+.82*heat)*(1.-.67*abs(face.x));
      c+=metal(3.)*(.61*heat*heat+.57*(1.-smoothstep(.0,.22,z)));
      gl_FragColor=vec4(c,phase.z*smoothstep(.0,.047,z)*(.17+.83*clearSight()));
    }`,
    24,
    7,
  )
}

export function salvo(root, u, pen, boss, pipe, tips, panes, touch) {
  const rock = basalt(root, u)
  // The enamel breaks along three cuts. These chunks have two faces and
  // a raised facet; they tumble out of the cut in the same order as the blows.
  const pieces = new T.BufferGeometry()
  pieces.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.42, -0.37, 0, 0.24, -0.62, 0.13, 0.37, 0.03, -0.04, -0.12, 1, 0, -0.04, -0.16, 0.24],
      3,
    ),
  )
  pieces.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 0, 3, 2, 0, 2, 1])
  const chips = cluster(
    root,
    'Three Before Me · broken enamel',
    pieces,
    u,
    `varying vec3 glass;
    vec3 deform(vec3 p){glass=p;return p;}`,
    `varying vec3 glass;
    void main(){
      float z=gap();
      if(z<=0. || P.y<.015)discard;
      vec3 N=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
      float glint=smoothstep(.54,.86,abs(dot(N,vec3(.54,.69,.48))));
      float gilt=1.-smoothstep(.008,.058,abs(glass.z));
      float lead=1.-smoothstep(.006,.029,abs(glass.x+glass.y*.17));
      vec3 tint=enamel(phase.x);
      vec3 col=mix(coal,tint,phase.y*(.28+.46*glint)*(1.-lead));
      col+=metal(phase.x)*(.68*glint+.41*gilt);
      gl_FragColor=vec4(col,phase.z*smoothstep(.0,.082,z)*(.26+.74*clearSight()));
    }`,
    174,
    10,
  )
  const { seed, star, stroke, eye, right, up } = pen
  const A = new V(),
    B = new V(),
    C = new V(),
    D = new V(),
    point = new V(),
    blade = new V(),
    centre = new V()
  const grave = {}
  function local(v, p, x, y, z) {
    v.set(p.x + x * p.c + z * p.s, y, p.z - x * p.s + z * p.c)
  }
  function collect(a, t, small) {
    for (let i = 0; i < 3; i++) {
      const age = t - riseAt[i],
        color = i + 1
      const pane = panes.value[i],
        d = t - a.beats[i]
      if (age > -0.14 && d < 0.24) {
        const stand = smooth(-0.12, 0.22, age),
          life = 1 - smooth(-0.06, 0.24, d)
        const height = 4.16 * smooth(-0.083, 0.37, age)
        A.copy(blade)
        D.set(pane.x, 0.18 + height, pane.y)
        B.lerpVectors(A, D, 0.47)
        B.y = 0.044
        C.lerpVectors(A, D, 0.81)
        C.y = 0.12
        const thread = smooth(0.39, 0.49, t) * (1 - smooth(0.09, 0.58, age))
        stroke(A, B, C, D, 0.113, color, thread, 0.68, 0.11, stand)
        star(D, 0.74, 0.24, color, life * stand)
        // Light breaks into embers travelling through the buttresses.
        for (let j = 0; j < (small ? 13 : 39); j++) {
          const k = i * 97 + j,
            h = seed[k],
            r = seed[k + 170],
            sign = j % 2 ? 1 : -1
          const v = (h + t * (0.33 + 0.31 * r)) % 1
          const x = sign * (1.04 + r * 0.97 + 0.23 * sin(v * 7 + j))
          point.set(pane.x + cos(pane.z) * x, v * height, pane.y - sin(pane.z) * x + 0.78 * r)
          const w = 0.011 + 0.066 * h * h
          star(point, w, w * (1.28 + 2.77 * r), color, stand * life * sin(PI * v), -0.06 * x)
        }
      }
      if (t < 3.44 || t >= 4.255) continue
      const start = 3.46 + 0.048 * i,
        k = smooth(start, 4.182, t)
      station(a, i, a.beats[i] + 0.48, grave)
      // Each arc starts at its own discarded weapon and ends on Yatsufusa.
      const side = i === 0 ? -a.sign : i === 1 ? a.sign : 0.39 * a.sign
      const lift = sin(PI * k)
      A.set(grave.x, 0.095, grave.z)
      B.copy(A).addScaledVector(right, side * (1.85 + i * 0.92))
      B.y = 3.35 - i * 0.46
      C.copy(blade)
        .addScaledVector(right, side * (0.94 + 1.57 * k))
        .addScaledVector(eye, -1.8)
      C.y = 2.94 + 0.71 * i
      const size = small ? 0.17 : 0.32
      stroke(A, B, C, blade, size, color, lift, 0.86, 0.071, min(1, 1.65 * k), k * k * k)
      B.y += 0.78
      C.addScaledVector(right, side * 0.77)
      stroke(A, B, C, blade, size * 0.28, color, lift, 0.58, 0, min(1, 1.39 * k), k * k)
      for (let j = 0; j < (small ? 12 : 46); j++) {
        const v = clamp(k - 0.21 * seed[j + 6] + 0.114),
          b = 1 - v
        point
          .copy(A)
          .multiplyScalar(b * b * b)
          .addScaledVector(B, 3 * v * b * b)
          .addScaledVector(C, 3 * v * v * b)
          .addScaledVector(blade, v * v * v)
        point.x += lift * (seed[j + 159] - 0.5) * 0.71
        point.y += lift * (seed[j + 86] - 0.5) * 0.61
        const r = 0.024 + seed[j + 90] * 0.11
        star(point, r, r * 1.76, color, lift)
      }
    }
  }
  function pike(p, d, small) {
    // Broken, forked leaders pulled along the real tip, followed by an
    // accelerating bolt through the locked spear corridor.
    const t = smooth(-0.182, 0.037, d),
      tail = smooth(0.036, 0.34, d)
    const power = smooth(-0.41, -0.186, d) * (1 - tail)
    const z = min(p.past, 1.3) * t
    for (let j = 0; j < (small ? 4 : 9); j++) {
      const sign = j % 2 ? 1 : -1,
        r = seed[j + 78],
        s = seed[j + 65]
      const side = sign * (0.17 + 0.57 * r)
      const w = (j === 0 ? 0.39 : 0.046 + s * 0.072) * (0.21 + 0.79 * t)
      local(A, p, side, 0.46 + r, -min(p.range, 3.4) - 0.71)
      local(B, p, side * 1.44, 1.19 + s * 0.89, -1.46)
      local(C, p, -side * 0.59, 0.61 + 0.68 * r, -0.74)
      local(D, p, 0.06 * side, 0.91, z)
      D.lerp(tips[0], 1 - t)
      stroke(
        A,
        B,
        C,
        D,
        w,
        honey,
        power,
        j === 0 ? 1 : 0.61,
        j === 0 ? 0 : 0.17 + 0.46 * r,
        1,
        tail * 0.91,
      )
    }
    star(D, 0.59, 1.41, honey, power * t, 0.36)
  }
  function sickle(p, d, small) {
    // The hook drags folded strips of moonlight around the reaper.
    // Bank the far lip up and leave the inner step free.
    const k = smooth(-0.165, 0.17, d),
      fade = 1 - smooth(0.132, 0.428, d)
    const edge = reap(d) + 0.319
    for (let j = 0; j < (small ? 4 : 8); j++) {
      const r = seed[j + 84],
        h = seed[j + 49]
      const radius = 2.33 + 0.84 * h
      const tilt = 0.62 + 1.42 * r
      for (let m = 0; m < 4; m++) {
        const v = m / 3,
          angle = edge - (1 - v) * k * (2.09 + 1.8 * h)
        const X = sin(angle) * radius,
          Z = cos(angle) * radius
        const y = 0.41 + tilt * (0.5 + 0.49 * sin(3.57 * v + 1.73 * r + 3.02 * k))
        const out = m === 0 ? A : m === 1 ? B : m === 2 ? C : D
        out.set(p.sx + p.c * X + p.s * Z, y, p.sz - p.s * X + p.c * Z)
        if (m === 3) out.lerp(tips[1], 1 - smooth(0.096, 0.28, d))
      }
      stroke(
        A,
        B,
        C,
        D,
        j === 0 ? 0.53 : 0.042 + 0.119 * h,
        iris,
        fade * smooth(-0.15, -0.029, d),
        j === 0 ? 0.61 : 0.88,
        0,
        1,
        1 - fade,
      )
    }
    if (d < -0.03) return
    for (let j = 0; j < (small ? 15 : 64); j++) {
      const r = seed[j + 100],
        h = seed[j + 470]
      const angle = -1.91 + (edge + 2.12) * h
      const X = sin(angle) * (1.87 + 1.33 * r),
        Z = cos(angle) * (1.87 + 1.33 * r)
      point.set(p.sx + p.c * X + p.s * Z, 0.34 + r + 2.43 * d, p.sz - p.s * X + p.c * Z)
      star(point, 0.043 + 0.041 * r, 0.167, iris, fade * sin(h * PI), angle)
    }
  }
  function headsman(p, d, small) {
    if (d < 0.097) {
      const k = smooth(-0.49, -0.291, d) * (1 - smooth(-0.046, 0.091, d))
      for (let j = 0; j < (small ? 3 : 7); j++) {
        const r = seed[j + 125],
          sign = j % 2 ? 1 : -1
        local(A, p, sign * (0.16 + 1.16 * r), 0.06, -0.58 * r)
        local(B, p, sign * (0.56 + 1.27 * r), 1.49, -0.56 * r)
        local(C, p, sign * (0.3 + 0.64 * r), 2.71, -0.76)
        stroke(A, B, C, tips[2], 0.041 + 0.056 * r, copper, k, 0.71, 0.38)
      }
    }
    if (d < 0) return
    const t = clamp(d / 0.61),
      push = 1 - (1 - clamp(t * 3.21)) ** 3
    for (let j = 0; j < (small ? 10 : 24); j++) {
      const r = seed[j + 72],
        h = seed[j + 410],
        s = j % 2 ? -1 : 1
      const x = s * (0.54 + 1.54 * r) * push,
        z = (h - 0.5) * 2.59 * push
      const crush = smooth(-0.022, 0.091, t - 0.13 * r) * (1 - smooth(0.21, 0.91, t))
      local(point, p, x, 0.0, z)
      rock.place(point, 0.47 + 0.63 * r, 0.67 * (h - 0.5), p.yaw, -s * (0.12 + 0.66 * h), crush, r, crush)
      const e = 1 - smooth(0.086, 0.51, d)
      if (j % 4 < 2 || !e) continue
      local(A, p, 0, 0.06, 0)
      local(B, p, x, 0.17, z)
      local(C, p, x * 1.36, 1.11, z * 1.28)
      local(D, p, x * 1.74, push * (1.21 + 2.21 * r), z * 1.44)
      stroke(A, B, C, D, 0.097 + 0.17 * h, copper, e, 0.5, 0.14, 1, 1 - e)
    }
  }
  function verdict(p, d, small) {
    // The three cames draw into a single cutting plane. No body flare
    // on a whiff: the colours travel through the empty lane with the blade.
    const lift = smooth(-0.48, -0.218, d) * (1 - smooth(-0.198, -0.083, d))
    star(blade, 0.83, 0.39, ruby, lift, -0.31)
    if (d < -0.17) return
    const k = smooth(-0.171, 0.076, d),
      fade = 1 - smooth(0.079, 0.398, d)
    for (let i = 0; i < 3; i++) {
      const sign = i - 1
      const depth = min(1.53, p.past)
      local(A, p, sign * 0.72, 0.2 + 1.36 * i, -p.range)
      local(B, p, -sign * 2.34, 2.39 - i * 0.8, -p.range * 0.56)
      local(C, p, sign * 1.29, 1.68 - 0.86 * i, -p.range * 0.23)
      local(D, p, sign * 0.65, 0.97 + 0.28 * sign, depth)
      D.lerp(blade, 1 - smooth(-0.17, 0.06, d))
      stroke(
        A,
        B,
        C,
        D,
        small ? 0.12 : 0.26,
        i + 1,
        fade * smooth(-0.17, -0.089, d),
        0.66,
        0.047,
        1,
        1 - fade,
      )
    }
    if (!p.landed || d < 0) return
    centre.set(p.hitX, 1.04, p.hitZ).addScaledVector(eye, 0.17)
    const orientation = p.c * right.x - p.s * right.z > 0 ? 1 : -1
    for (let j = 0; j < (small ? 53 : 168); j++) {
      const h = seed[j],
        r = seed[j + 289],
        q = seed[j + 734],
        i = j % 3
      const t = d - 0.024 * i - 0.058 * q
      if (t <= 0) continue
      const age = clamp(t / (0.51 + 0.46 * h)),
        arc = 1 - (1 - age) ** 4
      const theta = orientation * (-0.56 + 0.39 * (i - 1)) + (q - 0.5) * (j % 4 ? 0.45 : 1.81)
      const x = (j % 2 ? 1 : -1) * (0.43 + (1.23 + 5.74 * r) * arc)
      point
        .copy(centre)
        .addScaledVector(right, cos(theta) * x)
        .addScaledVector(up, sin(theta) * x + 0.91 * arc - 2.31 * t * t)
        .addScaledVector(eye, (h - 0.54) * arc * 3.22)
      const power = smooth(0, 0.042, t) * (1 - smooth(0.14, 1, age))
      const scale = (0.063 + 0.231 * h * h) * (1 - 0.48 * age)
      chips.place(
        point,
        scale,
        5.2 * r + t * 11.8,
        h * 8.7 - t * 7.49,
        theta + q * 3 + t * 5,
        i + 1,
        q,
        power,
      )
      if (j % 5 === 0) star(point, scale * 1.19, scale * 0.37, i + 1, power, theta)
    }
    const flash = 1 - smooth(0.01, 0.172, d)
    star(centre, 2.27, 0.42, p.parried ? iris : ruby, flash, -0.72 * orientation)
    for (let j = 0; j < (small ? 6 : 18); j++) {
      const r = seed[j + 613],
        s = j % 2 ? 1 : -1
      const dt = d - 0.021 * (j % 3)
      if (dt < 0 || dt > 0.47) continue
      const rot = orientation * (-0.56 + 0.39 * ((j % 3) - 1) + 0.17 * (r - 0.5))
      const length = (0.4 + 0.6 * k) * s * (3.8 + 3.41 * r)
      const l = 1 - smooth(0.03, 0.47, dt)
      D.copy(centre)
        .addScaledVector(right, length * cos(rot))
        .addScaledVector(up, length * sin(rot))
      B.lerpVectors(centre, D, 0.31).addScaledVector(eye, 0.32 * s)
      C.lerpVectors(centre, D, 0.76).addScaledVector(up, 0.61 * s * (1 - l))
      stroke(
        centre,
        B,
        C,
        D,
        (j < 6 ? 0.36 : 0.039) * l,
        j < 6 ? (j % 3) + 1 : ruby,
        l,
        0.84,
        j < 6 ? 0 : 0.18,
        1,
        1 - l,
      )
    }
  }
  return (f, quiet) => {
    rock.begin()
    chips.begin()
    const a = f.cast
    if (a?.id === 'retainers') {
      const t = a.t,
        small = touch || quiet
      blade.copy(boss.tip)
      blade.x += f.ox
      blade.z += f.oz
      const plant = smooth(0.13, 0.373, t) - smooth(0.408, 0.46, t)
      star(blade, 0.72, 0.31, ruby, plant, -0.58)
      if (t > 0.37 && t < 0.83) {
        point.copy(blade)
        point.y = 0.14
        star(point, 2.18, 0.33, ruby, smooth(0.443, 0.465, t) - smooth(0.46, 0.69, t))
        if (!quiet) pipe.focusImpact(blade.x - f.ox, 0.14, blade.z - f.oz, t - 0.46, 0.97, false)
      }
      collect(a, t, small)
      for (const p of a.marks) {
        const d = t - p.time,
          i = p.index
        if (p.canceled || d < -0.49 || d > (i === 2 ? 0.61 : i === 3 ? 1.06 : 0.464)) continue
        if (i === 0) pike(p, d, small)
        if (i === 1) sickle(p, d, small)
        if (i === 2) headsman(p, d, small)
        if (i === 3) verdict(p, d, small)
        if (d < -0.1 || d > 0.393) continue
        const floor = i === 2
        if (!floor && !p.landed) continue
        const x = floor ? p.x : p.hitX,
          y = floor ? 0.14 : 1,
          z = floor ? p.z : p.hitZ
        if (!quiet) pipe.focusImpact(x - f.ox, y, z - f.oz, d, forces[i], false)
      }
    }
    rock.finish()
    chips.finish()
  }
}
