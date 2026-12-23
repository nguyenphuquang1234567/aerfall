import { print } from './mothInk'
import { membranes, mothWings } from './mothWings'
import { clamp, smooth } from '../combat'
import { cluster, ruby, thread, porcelain, silk, honey } from './filigree'
import { V, rng, TAU } from '../mesh'
import { eyeOffset, waist, aspect } from './moth'

const { sin, cos, PI, max } = Math
const landing = [3.38, 0.57, eyeOffset + 2.5, eyeOffset, 2.72]

// A miniature uses the same fore/hind profiles. The two pairs beat out
// of phase and bank as one insect. No camera-facing cards in the flock.
const wingbeat = `
 attribute vec2 part;
 varying vec2 st;
 varying vec3 rest;
 vec3 deform(vec3 p) {
   st=uv;rest=p;
   float f=phase.x*6.283185+clock*(18.+9.*phase.x)-uv.x*.67-part.x*.43;
   float a=.44+sin(f)*mix(.73,.35,quiet);
   return vec3(p.x*cos(a),p.y,p.z+abs(p.x)*sin(a));
 }`
const scales = `
 varying vec2 st;
 varying vec3 rest;
 void main(){
   float dz=gap();
   if(dz<=0.)discard;
   vec2 q=vec2(abs(rest.x)-3.16,rest.y-1.04);
   q.y-=.4*q.x;
   float e=length(q*vec2(1.,1.53));
   float trim=1.-smoothstep(.054,.14,min(st.y,1.-st.y));
   float pupil=1.-smoothstep(.46,.71,e);
   float tip=smoothstep(.69,.88,st.y);
   vec3 vanes=mix(vec3(.046,.003,.018),vec3(1.16,.011,.049),.51+.49*st.x);
   if(phase.y<.36)vanes=mix(vec3(.085,.004,.024),vec3(1.62,1.13,.72),st.x);
   if(phase.y>.82)vanes*=.114;
   vec3 col=mix(vanes,vec3(.034,.002,.021),max(1.-smoothstep(.087,.25,st.y),tip));
   col=mix(col,vec3(3.2,1.42,.62),.58*trim+pupil*(.86-.61*step(e,.31)));
   col+=vec3(2.5,.31,.076)*(1.-smoothstep(.0,.26,dz));
   gl_FragColor=vec4(min(col,vec3(4.)),phase.z*clearSight()*smoothstep(.0,.077,dz)*smoothstep(.74,2.25,-view.z));
 }`

function point(out, p, x, y, z) {
  return out.set(p.x + x * p.c + z * p.s, y, p.z + z * p.c - x * p.s)
}
function along(out, A, B, C, D, t) {
  const w = 1 - t
  return out
    .copy(A)
    .multiplyScalar(w * w * w)
    .addScaledVector(B, 3 * w * w * t)
    .addScaledVector(C, 3 * w * t * t)
    .addScaledVector(D, t * t * t)
}

export function mothFX(root, u, pen, pipe, boss, touch) {
  const wings = mothWings(root, u, touch, boss)
  const old = print(root, u, 0),
    next = print(root, u, 1)
  const swarm = cluster(
    root,
    'Silk · brood',
    membranes(false, true),
    u,
    wingbeat,
    scales,
    touch ? 66 : 138,
    8,
  )
  const eyes = [new V(), new V()],
    hand = new V(),
    blade = new V(),
    A = new V(),
    B = new V(),
    C = new V(),
    D = new V()
  const X = new V(),
    Y = new V(),
    Z = new V()
  const random = rng(68159)
  const seeds = Float32Array.from({ length: 1024 }, () => random())

  function pull(a, t) {
    const flight = smooth(0.61, 1.02, t) - smooth(5.32, 5.55, t)
    const hatch = smooth(0.086, 0.34, t) - smooth(0.51, 0.77, t)
    if (hatch > 0) {
      pen.star(hand, 0.075, 0.118, honey, hatch * 0.39, 0.23)
      for (let j = 0; j < 9; j++) {
        const theta = seeds[j] * TAU
        X.copy(hand)
          .addScaledVector(pen.right, 0.194 * cos(theta))
          .addScaledVector(pen.up, 0.128 * sin(theta))
        X.lerp(hand, smooth(0.06, 0.47, t - 0.13 * seeds[j + 12]))
        pen.star(X, 0.014, 0.019, porcelain, hatch * 0.73, theta)
      }
    }
    if (!flight) return
    let taut = 0,
      glint = 0
    for (let j = 0; j < a.beats.length; j++) {
      const d = t - a.beats[j]
      taut = max(taut, smooth(-0.5, -0.21, d) - smooth(0.034, 0.39, d))
      glint = max(glint, smooth(-0.12, -0.043, d) - smooth(0.015, 0.164, d))
    }
    for (let j = 0; j < 2; j++) {
      const origin = j ? hand : blade,
        side = j ? 1 : -1
      B.copy(origin).lerp(eyes[j], 0.41)
      C.copy(origin).lerp(eyes[j], 0.73)
      B.y -= 0.77 * (1 - taut)
      C.y -= 0.53 * (1 - taut)
      C.x += cos(a.view) * 0.15 * side
      C.z -= sin(a.view) * 0.15 * side
      pen.stroke(origin, B, C, eyes[j], 0.044, thread, flight * 0.96, taut)
      pen.star(
        eyes[j],
        0.29 + 0.51 * glint,
        0.23 + 0.85 * glint,
        porcelain,
        flight * (0.13 + 0.71 * glint),
        0.36 * side,
      )
    }
    pen.star(blade, 0.44, 0.61, ruby, glint * flight, 0.11)
    pen.star(hand, 0.29, 0.35, honey, taut * 0.42 * flight, 0.12)
  }
  // Each pair of skeins grows out of the pupils. Before a reversal
  // the flight curves inwards through the space that was just safe.
  function strafe(p, d, t, light) {
    if (d < -0.69 || d > 0.44) return
    const fold = p.index % 2,
      final = p.index === 4
    const length = light ? 12 : 24
    const attack = smooth(-0.63, -0.26, d)
    const cast = smooth(-0.34, -0.006, d)
    const inAir = attack * (1 - smooth(0.016, 0.225, d))
    const feed = smooth(-0.54, -0.05, d)
    for (let j = 0; j < 2; j++) {
      const side = 2 * j - 1
      A.copy(eyes[j])
      const x = side * landing[p.index]
      const z = fold ? 0.88 : final ? -1.37 : 0.15
      point(D, p, x, 0.13, z)
      const bend = side * (fold ? 1.78 : 2.59)
      B.copy(A)
      B.x += bend * p.c
      B.z -= bend * p.s
      B.y += final ? 1.34 : 0.42
      point(C, p, x + side * (fold ? 1.86 : 1.11), 1.44 - 0.78 * cast, z - 1.95)
      if (inAir > 0.01) {
        pen.stroke(A, B, C, D, (final ? 0.26 : 0.154) * feed, silk, 0.93 * inAir, 0.71, 0.016, cast, 0)
        pen.stroke(A, B, C, D, 0.059, thread, 0.82 * inAir, cast, 0.001, cast, 0)
        along(X, A, B, C, D, cast)
        pen.star(X, 0.51, 0.29, ruby, inAir * 0.83)
      }
      for (let k = 0; k < length; k++) {
        const i = 6 * (k + j * 31)
        const scatter = seeds[i],
          lag = seeds[i + 1],
          w = seeds[i + 2],
          salt = seeds[i + 3]
        const angle = TAU * salt
        const release = smooth(-0.552 + 0.17 * lag, -0.025 + 0.082 * lag, d)
        const launch = clamp(0.19 * attack + release * 0.83)
        const bloom = sin(PI * launch)
        const offset = side * (scatter - 0.5)
        const linger = clamp(d - 0.013 * lag)
        const stretch = 1 + 2 * linger
        const dx = offset * (fold ? 1.44 : final ? 2.1 : 3.05)
        const dz = (w - 0.51) * (p.index === 3 ? 2.52 : 6.55)
        along(X, A, B, C, D, launch)
        X.x += bloom * cos(angle + t * 6) * 0.43 + (dx * p.c + dz * p.s) * launch * stretch
        X.z += bloom * sin(angle + t * 6) * 0.43 + (dz * p.c - dx * p.s) * launch * stretch
        X.y += bloom * (salt - 0.41) * 2.68 + linger * (2.73 + 5.61 * lag - 8 * linger)
        const alpha = attack * (1 - smooth(0.092 + lag * 0.084, 0.378 + 0.054 * lag, d))
        const size = (0.018 + 0.031 * seeds[i + 4]) * (0.43 + 0.57 * feed)
        swarm.place(
          X,
          size,
          0.29 + cos(angle) * 0.45 - 0.48 * release,
          p.yaw + sin(angle + t) * 0.68,
          side * (1.34 * bloom - 0.64) + angle * 0.32,
          w,
          seeds[i + 5],
          alpha,
        )
        if (k % 4 === 0) {
          Y.copy(X).lerp(A, 0.23)
          Z.copy(X).lerp(A, 0.11)
          pen.stroke(Y, Y, Z, X, 0.039, ruby, alpha * bloom, 0.58, 0.008)
        }
      }
    }
  }

  // The sword pins the centre. The forewings peel back first, followed
  // by the lower pair. Keep all four inner hems anchored to the blade.
  function tear(p, d, light) {
    const ease = smooth(0.035, 0.41, d)
    for (let j = 0; j < 2; j++) {
      const side = j * 2 - 1
      for (let k = 0; k < 2; k++) {
        const delay = d - 0.043 * k
        const open = smooth(-0.057, 0.077, delay)
        const fade = open * (1 - smooth(0.11, 0.435, delay))
        const span = (k ? 3.83 : 5.91) + 1.89 * ease
        const height = (k ? 1.79 : 3.65) * (light ? 0.72 : 1) * (0.91 + 0.51 * ease)
        const z = k ? 2.84 : -2.03
        const n = light ? 2 : 4
        for (let i = 0; i < n; i++) {
          const q = i / n
          const reach = span * (1 - 0.39 * q)
          const top = height * (1 - 0.71 * q)
          const edge = z * (1 - 0.56 * q)
          const tail = ease * (0.32 + 0.66 * q)
          point(A, p, side * 0.12, 0.07, 0.12 * edge)
          point(B, p, side * (0.95 + 0.55 * q), 0.03, edge * 0.72)
          point(C, p, side * reach * 0.77, top * 0.22, edge * (1.68 - 0.58 * ease))
          point(D, p, side * reach, top, edge - 0.74 * ease)
          pen.stroke(A, B, C, D, (k ? 0.42 : 0.67) * (1 - 0.64 * q), silk, fade, 0.48, 0.031, open, tail)
          pen.stroke(A, B, C, D, i ? 0.039 : 0.088, i % 2 ? ruby : honey, fade, 1.13, 0.013, open, tail)
          if (!i) {
            along(X, A, B, C, D, open * 0.92)
            pen.star(X, 0.28, 0.69, honey, fade * 0.86, -side * 0.66)
          }
        }
      }
    }
  }

  // Several thin sections make up each torn silk edge. They emerge
  // along the damage boundary, leaving the seam and the two pupils clear.
  function cut(p, d, light) {
    if (d < -0.081 || d > 0.48) return
    if (p.index === 4) return tear(p, d, light)
    const life = smooth(-0.071, 0.007, d) - smooth(0.108, 0.465, d)
    const grow = smooth(-0.064, 0.073, d)
    const spread = smooth(-0.012, 0.429, d)
    const n = light ? 6 : 12
    for (let j = 0; j < 2; j++) {
      const side = j * 2 - 1
      for (let k = 0; k < n; k++) {
        const i = (k + j * 17) * 5 + 376
        const along = k / n
        const q = seeds[i],
          v = seeds[i + 1],
          h = seeds[i + 2]
        const z = (along - 0.47) * 10
        const theta = TAU * along
        let x, y, lateral
        if (p.index < 2) {
          x = side * (p.r + waist(z) + (p.shelter ? 1 : -1) * q * 0.69)
          y = z
          lateral = side * (p.shelter ? 1 : -1)
        } else {
          const radius = p.r + (p.shelter ? 1 : -1) * v * 0.48
          x = side * (eyeOffset + radius * cos(theta))
          y = radius * aspect * sin(theta)
          lateral = side * cos(theta)
        }
        const lift = grow * (0.59 + v * 1.85) * (light ? 0.71 : 1)
        const travel = lateral * (0.83 + v + spread * 1.88)
        point(A, p, x, 0.037, y)
        point(B, p, x + 0.13 * travel, lift * 0.23, y + 0.46 * side)
        point(C, p, x + 0.35 * travel, lift * 0.84, y + 0.56 + 0.45 * h)
        point(D, p, x + travel, lift, y - 0.66 + 0.78 * spread)
        const fade = life * (0.62 + 0.34 * q)
        pen.stroke(A, B, C, D, 0.33 * (0.43 + 0.79 * h), silk, fade, 0.79, 0.031, 1, spread)
        pen.stroke(A, B, C, D, 0.046 + 0.055 * h, k % 3 ? ruby : porcelain, fade, 1.14, 0.025, 1, spread)
        if (k % 2 === 0) pen.star(A, 0.36, 0.46, honey, fade * 0.83)
      }
    }
  }

  function impact(p, t, light) {
    const d = t - p.time
    const final = p.index === 4
    if (d < (final ? -0.245 : -0.104) || d > 0.65) return
    const x = p.landed ? p.hitX : p.x,
      z = p.landed ? p.hitZ : p.z
    if (d >= 0 && d < 0.29 && p.landed)
      pipe.focusImpact(
        x + root.parent.position.x,
        0.83,
        z + root.parent.position.z,
        d,
        final ? 0.91 : 0.41,
        false,
      )
    cut(p, d, light)
    const shine = smooth(-0.032, 0.003, d) - smooth(0.045, 0.224, d)
    if (p.landed || final) {
      A.set(x, 0.81, z)
      const size = final ? 1.83 : 1.08
      pen.star(A, size, 0.73 * size, p.parried ? porcelain : ruby, shine, -0.64)
      pen.star(A, 0.44 * size, 1.4 * size, porcelain, shine, 0.26)
    }
    if (!final) return
    const drop = smooth(-0.239, -0.025, d) - smooth(0.021, 0.207, d)
    if (drop > 0) {
      point(A, p, -1.94, 5.56, -2.65)
      point(B, p, -0.83, 5.38, -1.36)
      point(C, p, 0.094, 2.71, 0.61)
      D.copy(blade)
      const retreat = smooth(-0.031, 0.21, d)
      pen.stroke(A, B, C, D, 0.53 * drop, silk, drop, 0.62, 0.028, 1, retreat)
      pen.stroke(A, B, C, D, 0.095 * drop, porcelain, drop, 0.84, 0.014, 1, retreat)
    }
  }
  // The seam tears outwards. The pieces find a new pair of wings,
  // bank away and lose altitude instead of following the next cast.
  function shed(p, d, light) {
    if (!p || d < 0.064 || d > 0.99) return
    const n = light ? 32 : 69
    for (let i = 0; i < n; i++) {
      const offset = i * 6 + 539
      const q = seeds[offset],
        h = seeds[offset + 1],
        salt = seeds[offset + 2],
        side = i % 2 ? 1 : -1
      const k = d - 0.106 - q * 0.32
      if (k <= 0) continue
      const alpha = smooth(0, 0.089, k) * (1 - smooth(0.259, 0.56, k))
      const rise = 0.92 + 2.21 * h + (0.64 + h * 4.13) * k - 2.75 * k * k
      point(X, p, side * (0.24 + 4.69 * q + 5 * k), 0.48 + rise, -1.52 + (salt - 0.5) * 3.16 * k)
      const r = seeds[offset + 3]
      swarm.place(
        X,
        0.021 + 0.047 * r,
        1.14 * k * sin(i),
        p.yaw + cos(i) + k * 0.79,
        side * tumble(k, salt),
        seeds[offset + 4],
        seeds[offset + 5],
        alpha,
      )
      if (i % 4 === 0) pen.star(X, 0.076, 0.174, honey, alpha * 0.73, 0.35)
    }
  }
  return (f, camera, quiet) => {
    const a = f.cast?.moth ? f.cast : null,
      t = a?.t || 0,
      light = quiet || touch
    wings(f, a, quiet, eyes)
    const last = a?.marks[a.fired - 1],
      p = a?.marks[a.fired]
    old(last, t)
    next(p, t)
    swarm.begin()
    if (a) {
      hand.copy(boss.hand)
      blade.copy(boss.tip)
      hand.x += f.ox
      hand.z += f.oz
      blade.x += f.ox
      blade.z += f.oz
      pull(a, t)
      if (last) {
        strafe(last, t - last.time, t, light)
        impact(last, t, light)
      }
      if (p) {
        strafe(p, t - p.time, t, light)
        impact(p, t, light)
      }
      shed(a.marks[4], t - a.beats[4], light)
    }
    swarm.finish()
  }
}
function tumble(t, offset) {
  return offset - 0.78 + t * 2.82
}
