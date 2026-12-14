// Shapes share the depth-aware HDR pass and the field's frozen clock. All
// transformations below are in map coordinates, before the floating origin.
import { surface, TAU } from '../mesh.js'
import { smooth, clamp } from '../combat.js'
import { height } from './atlas.js'
const { sin, cos, PI, pow, abs, max } = Math
const sides = [-1, 1]
const open = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t))
export const detailVertex = `
#ifdef PAPILLON
 float wing=.74*sin(t*18.+instanceMatrix[3].x*3.4+abs(local.x)*.8);
 local.y+=abs(local.x)*sin(wing);
 local.x*=cos(wing);
#endif
#ifdef SURGE
 local.z+=sin(uv.x*15.+t*10.)*.085*uv.y*sin(uv.x*3.14159);
#endif
`
export const detailFragment = `
 #ifdef PAPILLON
   float span=abs(2.*u-1.);
   float fan=sin(29.*v-3.7*span+sin(8.*span));
   float ink=smoothstep(.81,.94,span)+smoothstep(.92,.99,fan)*.51+smoothstep(.84,.99,abs(2.*v-1.));
   float fleck=smoothstep(.69,.95,cos(31.*v))*smoothstep(.7,.81,span)*(1.-smoothstep(.81,.87,span));
   c=mix(mix(vec3(2.1,.95,.18),c*1.67,span),vec3(.19,.006,.071),min(1.,ink));
   c+=fleck*vec3(2.,1.53,.82)+.28*rim+smoothstep(.98,1.,span)*vec3(1.8,.44,.19);
 #endif
 #ifdef ARCH
   float rib=abs(cos(6.283185*v));
   float knot=abs(fract(u*12.)-.5)*2.;
   float etch=1.-smoothstep(.043,.11,abs(knot-rib*.68));
   c=mix(vec3(.18,.033,.008),c*(.24+.59*light),rib)+vec3(1.,.36,.03)*etch;
   c+=vec3(2.38,1.69,.57)*(smoothstep(.89,.99,rib)+.61*rim);
 #endif
 #ifdef SURGE
   vec2 g=flow(vec2(u*.95-t*.42,v*.37),t*.73);
   float stripe=.5+.5*sin(56.*v+3.*sin(7.*u-7.*t)+g.x*8.);
   float lip=smoothstep(.74,.95,v+.14*g.y);
   float tooth=pow(max(.0001,stripe),9.);
   c=mix(c*(.13+.11*light),c*1.54,smoothstep(.19,.82,v+.32*g.x-.26));
   c+=c*(g.y*.71+tooth*.68)+vec3(1.21,.84,.63)*lip;
   alpha*=smoothstep(.06,.42,g.x+v*.72-.18+g.y*.18)*smoothstep(.0,.28,sin(u*3.14159));
 #endif
 #ifdef FANG
   float a=v*6.283185;
   float ridge=pow(max(.0001,abs(cos(a*3.+u*2.))),6.);
   float k=smoothstep(.5,.94,u);
   c=c*(.24+.58*light+.34*ridge+.22*rim)+vec3(1.04,1.41,.38)*k;
   c+=vec3(.63,.12,.42)*step(.88,ridge)*smoothstep(.12,.45,u);
 #endif
 #ifdef SHALE
   float split=1.-smoothstep(.02,.077,abs(u-.72-.054*sin(12.56*v+5.*u)));
   c=c*(.32+.74*light)+vec3(1.84,.46,.046)*(split+smoothstep(.82,.98,u))+.21*c*rim;
 #endif
`
export function signature(batch, star, bud, ice, dust) {
  // Wing is folded at the sternum with distinct forewing and swallowtail lobes.
  const butterfly = batch(
    'PAPILLON',
    surface(16, 16, (u, v) => {
      let s = abs(2 * u - 1),
        a = sin(PI * v)
      let lobe = pow(max(0, a), 0.47) * (0.83 + 0.24 * cos(8.9 * v - 2.1) - 0.12 * sin(PI * 5 * v))
      return [
        (2 * u - 1) * lobe,
        0.32 * s + 0.11 * sin(PI * s) + 0.13 * s * cos(9 * v),
        (v - 0.5) * (0.65 + 1.22 * s) + 0.31 * s * s,
      ]
    }),
    120,
  )
  // Moulded lancet arch with a heavy foot, chamfered spine and pointed keystone.
  const vault = batch(
    'ARCH',
    surface(48, 8, (u, v) => {
      const q = 2 * u - 1,
        b = abs(q),
        a = v * TAU,
        r = 0.036 + 0.04 * pow(b, 9) + 0.064 * pow(1 - b, 12)
      const neck = 1 - 0.28 * b - 0.72 * pow(b, 3)
      return [sin(q * PI * 0.5) * (1 - r * cos(a)), neck * (1 - r * 0.6 * cos(a)), r * sin(a)]
    }),
    64,
  )
  // Concave coloured brush stroke. Bank to cut across a lane or pitch up
  // to curl over an impact. The trailing side fractures in the flow field.
  const surge = batch(
    'SURGE',
    surface(40, 10, (u, v) => {
      const s = sin(PI * u),
        a = (u - 0.5) * 3.76,
        r = 0.98 - s * (1 - v) * (0.49 + 0.12 * sin(7 * u))
      return [r * sin(a), r * cos(a), 0.61 * (2 * u - 1) + s * ((1 - v) * 0.5 + 0.21 * sin(5 * u))]
    }),
    128,
  )
  const fang = batch(
    'FANG',
    surface(24, 8, (u, v) => {
      let a = v * TAU,
        r = pow(1 - u, 0.83) * (0.8 + 0.34 * sin(4 * u) + 0.054 * cos(6 * a))
      return [sin(a) * r, u + 0.18 * sin(u * PI), cos(a) * r + 2.57 * u * u - 0.62 * sin(u * PI)]
    }),
    192,
  )
  const rock = batch(
    'SHALE',
    surface(5, 7, (u, v, i) => {
      const a = v * TAU,
        r = [0, 0.74, 1, 0.94, 0.72, 0][i] * (1 + 0.17 * sin(3 * a + 1.2) + 0.09 * cos(2 * a + u))
      return [r * sin(a) + 0.31 * u, u - 0.33 + r * 0.1 * sin(2 * a), r * cos(a)]
    }),
    128,
  )
  function flock(h, age) {
    const rise = clamp(age / 0.96)
    for (let i = 0; i < 18; i++) {
      const u = clamp((age - 0.007 * i) / (0.75 + 0.34 * (0.5 + 0.5 * sin(i * 89))))
      if (!u || u === 1) continue
      const a = i * 2.39996 + 1.72 * u,
        s = sin(a),
        c = cos(a)
      const r = h.r * (0.32 + (1 - (1 - u) ** 3) * (0.46 + 0.79 * abs(sin(i * 7))))
      const x = h.x + r * s,
        z = h.z + r * c
      const k = open(0, 0.1, 0.57, 1, u),
        w = k * (0.24 + 0.207 * abs(sin(i * 6.73)))
      const y =
        height(h.x, h.z) +
        0.39 +
        (1.64 + 1.87 * abs(cos(i * 7))) * sin(u * 1.74) +
        0.21 * sin(10 * rise + i)
      butterfly(
        x,
        y,
        z,
        w,
        w,
        w,
        0.51 + cos(i) * 0.48,
        a + 0.62,
        sin(8 * u + i) * 0.9,
        i % 3 ? 0xff4696 : 0xffc228,
        k,
      )
      star(x - s * 0.11, y - 0.21, z - c * 0.11, 0.037, k * 0.28, 0.032, 0.78, a, 0.34, 0xffdf91, k)
    }
  }
  function arcade(h, age) {
    const a = h.dir,
      s = sin(a),
      c = cos(a)
    for (let j = 0; j < 4; j++) {
      const dist = 1.47 + j * 2.37,
        x = h.x + s * dist,
        z = h.z + c * dist,
        y = height(x, z)
      const p = age - 0.026 * j
      const k = open(-0.54, -0.12, 0.19, 0.69, p)
      if (!k) continue
      const close = smooth(-0.058, 0.09, p)
      const r = h.r * (1.03 - 0.096 * close),
        l = (4.17 + 0.29 * cos(j * 2.73) - 0.42 * close) * k
      vault(x, y - 0.14, z, r, l, 1.85, 0, a, 0, 0xffae31, k)
      vault(x, y - 0.14, z, r * 1.19, l * 1.04, 0.74, 0, a, 0, 0xffd777, k * 0.73)
      for (const side of sides) {
        const d = r * 0.92 * side
        const px = x + c * d,
          pz = z - s * d
        star(px, y + l * 0.53, pz, 0.062, l * 1.21, 0.046, 0, a, side * 0.12, 0xffd15a, k)
        bud(px, y + l * 0.32, pz, 0.19 * k, 0.98 * k, 0.31 * k, 0.63, a + (side * PI) / 2, 0, 0xff9e0e, k)
      }
      const drop = smooth(-0.047, 0.065, p)
      star(
        x,
        y + l * (1.02 - drop * 0.13),
        z,
        0.069 * k,
        0.74 * k + drop * l * 0.34,
        0.069 * k,
        0,
        a,
        0,
        0xffdd6a,
        0.52 * k * (1 - 0.78 * smooth(0.09, 0.29, p)),
      )
      star(x, y + l, z, 0.053, 0.92 * k, 0.053, 0, a, PI / 2, 0xfff7aa, k)
    }
  }
  function furrow(h, age) {
    const e = h.owner,
      a = h.dir,
      s = sin(a),
      c = cos(a),
      k = open(-0.72, -0.38, 0.008, 0.34, age)
    const y = height(e.x, e.z)
    for (const side of sides) {
      const x = e.x + side * c * 0.61,
        z = e.z - side * s * 0.61
      fang(
        x + s * 0.53,
        y + 0.32,
        z + c * 0.53,
        0.21 * k,
        1.24 * k,
        0.28 * k,
        0.19,
        a + side * 0.67,
        -side * 0.19,
        0xe4701e,
        k,
      )
      surge(
        x,
        y + 0.32,
        z,
        0.97 * k,
        0.71 * k,
        2.7 * k,
        -0.48,
        a + side * 0.63,
        -side * 1.12,
        0xff8133,
        k * 0.91,
      )
      for (let j = 0; j < 11; j++) {
        const v = (j + 0.36) / 11
        const passed = age + 0.37 - 0.37 * (0.5 - Math.sin(Math.asin(1 - 2 * v) / 3))
        const u = clamp(passed / 0.62),
          f = open(0, 0.13, 0.51, 1, u)
        if (!f) continue
        const d = h.length * v,
          r = side * (0.53 + u * 0.74 + 0.11 * sin(11 * j))
        const px = h.x + d * s + r * c,
          pz = h.z + d * c - r * s
        const w = f * (0.19 + 0.107 * cos(27 * j))
        rock(
          px,
          height(px, pz) + 4 * u * (1 - u) * (0.43 + 0.32 * cos(7 * j)) - 0.13,
          pz,
          w,
          w * 2.83,
          w * 1.31,
          -0.84 + u * 2.31,
          a + j,
          0.95 * side * u,
          0xad5429,
          f,
        )
      }
    }
  }
  function maws(h, age) {
    const n = h.shot ? 1 : 5
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + 0.61,
        d = n === 1 ? 0 : h.r * 0.61
      const x = h.x + sin(a) * d,
        z = h.z + cos(a) * d,
        y = height(x, z)
      const p = age - 0.027 * i,
        k = open(-0.034, 0.124, 0.38, 0.92, p)
      if (!k) continue
      const bite = smooth(0.105, 0.29, p),
        size = (n === 1 ? 0.92 : 1.25) * k
      for (let j = 0; j < 9; j++) {
        const b = (j * TAU) / 9 + a + 0.29 * bite
        const sx = sin(b),
          sz = cos(b)
        const r = size * (0.4 + 0.68 * sin(k * PI * 0.48))
        const w = size * (0.263 + 0.095 * sin(7 * j))
        // Hooks grow from the jaws towards the pollen core, then snap together.
        fang(
          x + sx * r,
          y - 0.11,
          z + sz * r,
          w * 0.77,
          size * (1.06 + 0.68 * bite + 0.38 * sin(4 * j)),
          size * 0.32,
          0.06 - 0.52 * (1 - bite),
          b + PI,
          0.13,
          j % 2 ? 0x520670 : 0xa42ac6,
          k,
        )
        bud(
          x + 0.19 * sx,
          y,
          z + 0.19 * sz,
          w,
          size * 0.98,
          size * 0.85,
          0.18 + 0.43 * (1 - bite),
          b,
          0.14,
          0x7011a0,
          k * 0.97,
        )
        star(
          x + r * sx * 0.73,
          y + size * (1.23 + 0.49 * sin(7 * j + age * 8)),
          z + r * sz * 0.73,
          0.081 * k,
          size * 0.27,
          0.071 * k,
          0.21,
          b,
          0.23,
          0xbaff4c,
          k,
        )
      }
    }
  }
  function inferno(h, age) {
    const k = open(-0.034, 0.086, 0.235, 0.62, age)
    if (!k) return
    for (const side of sides) {
      const a = h.dir + side * (0.7 + age * 0.92)
      const r = h.r * (0.46 + 0.43 * clamp(age / 0.32))
      // Clashing breakers of flame, with alternating dark and incandescent layers.
      for (let i = 0; i < 3; i++) {
        const x = h.x + sin(a) * r * (0.59 - i * 0.26),
          z = h.z + cos(a) * r * (0.59 - i * 0.26)
        surge(
          x,
          height(x, z) - 0.06,
          z,
          r * (1.02 - i * 0.17),
          k * (2.24 - i * 0.43),
          r * 1.22,
          0.18 + age * 0.81,
          a,
          side * (0.29 + i * 0.17),
          i === 0 ? 0xe62809 : i === 1 ? 0xff530b : 0xffae1e,
          k * 0.85,
        )
      }
    }
  }
  function talons(h, age) {
    const s = h.end - h.start < 1 ? -1 : 1
    for (let i = 0; i < 3; i++) {
      const p = age - i * 0.026
      const k = open(-0.134, -0.004, 0.101, 0.39, p)
      if (!k) continue
      const a = h.dir,
        d = h.length * (0.22 + 0.52 * smooth(-0.16, 0.21, p)),
        r = (i - 1) * 0.49
      const x = h.x + sin(a) * d + cos(a) * r,
        z = h.z + cos(a) * d - sin(a) * r
      surge(
        x,
        height(x, z) - 0.13,
        z,
        2.36 - 0.12 * i,
        (2.75 - 0.39 * i) * k,
        1.46,
        -0.34,
        a + PI / 2 - 0.23 * s,
        s * (0.17 + 0.68 * smooth(-0.16, 0.25, p)),
        i === 0 ? 0x1450ed : 0x1dc4ff,
        k,
      )
    }
  }
  function storm(h, age) {
    // Shards hang point-down during the pause, drive into the ground, break apart.
    const lane = !!h.length,
      n = lane ? 5 : h.shot ? 3 : 17
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        a = lane ? h.dir : u * TAU
      const p = age - u * (lane ? 0.133 : 0.041)
      const k = open(-0.47, -0.095, 0.11, 0.52, p)
      if (!k) continue
      const d = lane ? h.length * u : h.inner + (h.r - h.inner) * (0.64 + 0.31 * cos(i * 71))
      const x = h.x + sin(a) * d,
        z = h.z + cos(a) * d,
        y = height(x, z)
      const fall = smooth(-0.085, 0.016, p),
        shatter = smooth(0.086, 0.45, p)
      const w = (0.19 + 0.084 * cos(41 * i)) * k,
        l = w * 11.84
      const top = y + (1 - fall) * 3.44 + l * (1 - 0.36 * fall)
      ice(x, top, z, w, l, w, PI - 0.18, a, 0.1, 0x5821e3, k)
      star(x, top - 0.47 * l, z, w * 0.41, l * 1.49, w * 0.41, PI - 0.17, a, 0.1, 0xc9ebff, k)
      for (const side of sides) {
        const off = side * (0.27 + shatter * 0.96)
        ice(
          x + cos(a) * off,
          top - l * 0.36,
          z - sin(a) * off,
          w * 0.39,
          l * 0.52,
          w * 0.48,
          PI - 0.15,
          a,
          side * (0.18 + 0.72 * shatter),
          0x389cff,
          k,
        )
      }
      if (p > 0) {
        const r = 1.83 * shatter
        dust(x, y + 0.32 + 0.97 * shatter, z, r, r * 1.52, r, 0.19, a, 0.15, 0x6665c6, 0.64 * k)
      }
    }
  }
  // Interruption windows use distinct rising silhouettes, leaving the
  // roots of the creature and the player's weapon trail unobstructed.
  function channel(e, t, k, y) {
    const cap = e.type === 'puffcap',
      n = cap ? 9 : 6
    for (let i = 0; i < n; i++) {
      const u = (i * 0.618 + t * (cap ? 0.74 : 0.41)) % 1,
        a = i * 2.4 + 2.68 * u
      const d = e.size * (0.26 + 0.56 * (1 - u)),
        x = e.x + sin(a) * d,
        z = e.z + cos(a) * d
      const w = k * sin(PI * u)
      if (cap)
        butterfly(x, y + e.size * u, z, w * 0.213, w * 0.213, w * 0.213, 0.4, a, t + i, 0x64ffa3, w)
      else {
        const l = k * (1.42 + 0.71 * cos(i * 7 + t * 2))
        fang(x, y - 0.25, z, 0.154 * k, l, 0.31 * k, 0.24, a + PI, 0.17, 0x22765f, k)
        star(x, y + u * 3.1, z, 0.076 * w, 0.39 * w, 0.076 * w, 0.24, a, 0.17, 0x8fffc1, w)
      }
    }
  }
  function cloister(h, age) {
    const n = h.inner ? 10 : 6,
      r = h.inner ? h.r * 0.84 : h.r * 0.72
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        u = age - 0.018 * (i % 3)
      const x = h.x + sin(a) * r,
        z = h.z + cos(a) * r,
        y = height(x, z)
      const k = open(-0.28, 0.056, 0.17, 0.58, u)
      if (!k) continue
      const l = (h.inner ? 2.69 : 1.93) * k
      vault(
        x,
        y - 0.13,
        z,
        r * sin(PI / n),
        l,
        1.08,
        -0.39 + 0.64 * smooth(-0.12, 0.21, u),
        a,
        0,
        0xffcd64,
        k,
      )
      star(x, y + l, z, 0.093 * k, 0.65 * k, 0.083 * k, 0, a, 0, 0xffe493, k)
    }
  }
  function projectile(h, t, x, y, z, r) {
    const a = h.dir,
      type = h.owner.type
    if (type === 'cinderfin') {
      for (const s of sides)
        for (let j = 0; j < 4; j++) {
          const w = r * (3.64 - j * 0.68),
            k = s * w * 0.74
          surge(
            x + k * cos(a),
            y,
            z - k * sin(a),
            w,
            r * 2.14,
            r * 2.36,
            -0.68,
            a + 0.21 * s,
            -s * (0.19 + j * 0.25),
            j % 2 ? 0xff8f1e : 0xfa350a,
            1,
          )
        }
    } else if (type === 'puffcap') {
      for (let j = 0; j < 4; j++) {
        const b = t * 6 + (j * PI) / 2
        butterfly(
          x + cos(b) * r * 2.21,
          y + r * sin(2 * b),
          z + sin(b) * r * 2.21,
          r,
          r,
          r,
          0.52,
          -b,
          0.34,
          0xff56a7,
          1,
        )
      }
    } else if (type === 'hydra') {
      for (let j = 0; j < 6; j++)
        fang(x, y - r, z, r * 0.43, r * 2.2, r * 0.52, 1.27, t * 5 + (j * PI) / 3, 0.35, 0x9a15d6, 1)
    }
  }
  function apply(h, t) {
    const age = t - h.end
    if (age > 1.23 || age < -0.74) return
    switch (h.owner.type) {
      case 'briarhog':
        if (h.charge) furrow(h, age)
        else
          for (let i = 0; i < 16; i++) {
            const a = i * 2.4,
              d = h.r * (0.56 + 0.31 * sin(8 * i)),
              x = h.x + sin(a) * d,
              z = h.z + cos(a) * d
            const k = open(-0.032, 0.096, 0.14, 0.69, age - 0.014 * (i % 5))
            rock(
              x,
              height(x, z),
              z,
              0.38 * k,
              k * (0.89 + 0.57 * sin(i * 7)),
              0.44 * k,
              0.69,
              a,
              0.21,
              0x8e4533,
              k,
            )
          }
        break
      case 'iceclaw':
        if (h.length) talons(h, age)
        else
          for (let j = 0; j < 6; j++) {
            const k = open(-0.053, 0.098, 0.15, 0.57, age - j * 0.013)
            surge(
              h.x,
              height(h.x, h.z),
              h.z,
              h.r * 0.41,
              k * 2.6,
              h.r * 0.53,
              -0.52,
              (j * PI) / 3,
              0.59,
              0x219fff,
              k * 0.86,
            )
          }
        break
      case 'puffcap':
        flock(h, age)
        break
      case 'cinderfin':
        inferno(h, age)
        break
      case 'warden':
        if (h.length) arcade(h, age)
        else cloister(h, age)
        break
      case 'hydra':
        maws(h, age)
        break
      case 'tempest':
        storm(h, age)
        break
    }
  }
  return { apply, projectile, channel }
}
