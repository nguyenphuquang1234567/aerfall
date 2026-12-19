// Sweet Madness. Gold dust, a red spider lily in the cut-in, then a whole
// thicket springing from the launch and from the seventh contact.
import * as T from 'three'
import { V, TAU, rng } from '../mesh'
import { smooth, clamp } from '../combat'
import { bite } from './sweet'
import { cluster, ruby, honey } from './filigree'
const { sin, cos, PI } = Math

// Each tepal is pleated down the spine and reflexed back under the flower.
// Fine stamens grow past the curled tips. All flowers share this one mesh.
function corolla(touch) {
  const pos = [],
    index = [],
    rand = rng(797)
  const steps = touch ? 12 : 21
  function strip(kind, angle, length, roll) {
    const start = pos.length / 3,
      cols = kind ? 2 : 5
    for (let j = 0; j <= steps; j++)
      for (let k = 0; k < cols; k++) {
        const t = j / steps,
          x = (2 * k) / (cols - 1) - 1
        pos.push(t, x, kind)
        profile.push(angle, length, roll)
        if (k && j) {
          const i = start + j * cols + k
          index.push(i - cols - 1, i - cols, i, i - cols - 1, i, i - 1)
        }
      }
  }
  const profile = []
  for (let i = 0; i < (touch ? 10 : 15); i++) strip(0, i * 2.4, 0.78 + 0.33 * rand(), rand())
  for (let i = 0; i < (touch ? 12 : 24); i++) strip(1, i * 2.4, 0.79 + 0.44 * rand(), rand())
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('profile', new T.Float32BufferAttribute(profile, 3))
  g.setIndex(index)
  return g
}

const unfurl = `
 attribute vec3 profile;
 varying vec4 vein;
 vec3 deform(vec3 p){
   float u=p.x,v=p.y,h=profile.z,k=phase.x;
   float a=profile.x+.45*sin(3.9*u+h*8.)+.19*(1.-quiet)*sin(clock*3.+phase.y);
   float r,y,w,fold;
   if(p.z<.5){
     float t=u*(.26+.74*k);
     r=(.66*(1.-cos(t*3.84))+.22*t)*(.25+.75*k);
     y=.94*sin(4.07*t)+t*(h-.33)+.22*sin(8.*t+h*3.);
     w=(.083+.112*h)*sin(u*3.14159)*(1.+.2*sin(22.*u+h*6.));
     fold=w*(.6*abs(v)+.43*v*sin(7.*u+h));
   }else{
     float t=u*(.39+.61*k);
     r=(.39+h*1.38)*t*(1.56-.56*t)*k;
     y=t*(.83+.68*(1.-h))+t*t*.73;
     w=.009+.034*smoothstep(.925,.984,u);
     a=profile.x+.207*t;
     fold=0.;
   }
   vein=vec4(p,h);
   vec2 d=vec2(sin(a),cos(a));
   vec2 xz=d*r*profile.y+vec2(d.y,-d.x)*v*w;
   return vec3(xz.x,y*profile.y+fold,xz.y);
 }`
const carmine = `
 varying vec4 vein;
 void main(){
   float d=gap();
   if(d<=.0 || P.y<.01)discard;
   float u=vein.x,v=abs(vein.y),h=vein.w;
   float facet=.5+.5*sin(6.*u+4.*h+vein.y*2.);
   float lift=1.-smoothstep(.12,.69,abs(u-phase.x*.94));
   float rim=smoothstep(.69,.99,v);
   vec3 c=mix(vec3(.044,.0002,.013),vec3(1.42,.005,.054),.035+.62*facet*facet+.16*h);
   c*=.34+.65*smoothstep(.01,.42,u);
   c+=vec3(.97,.025,.016)*(.065*lift+.26*rim+.08*(1.-smoothstep(.0,.14,v)));
   c+=vec3(1.48,.47,.086)*rim*lift*facet;
   if(vein.z>.5)c=mix(vec3(1.67,.035,.042),vec3(4.3,1.71,.46),smoothstep(.89,.966,u));
   float a=phase.z*smoothstep(.0,.065*min(1.,-view.z*.26),d)*(.22+.78*clearSight());
   gl_FragColor=vec4(c,a);
 }`

// Two pairs of lobes, scalloped hindwings and a long swallowtail. The vein
// coordinates remain in the wing as it folds, including on edge-on turns.
function wings() {
  const g = new T.BufferGeometry(),
    p = [],
    idx = []
  for (let side = -1; side <= 1; side += 2)
    for (let lobe = 0; lobe < 2; lobe++) {
      const offset = p.length / 3
      for (let j = 0; j <= 12; j++)
        for (let k = 0; k <= 4; k++) {
          p.push(side * (0.001 + k / 4), j / 12, lobe)
          if (j && k) {
            const i = offset + j * 5 + k
            idx.push(i - 6, i - 5, i, i - 6, i, i - 1)
          }
        }
    }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  return g
}
const beat = `
 varying vec3 wing;
 vec3 deform(vec3 p){
   float r=abs(p.x),v=p.y;
   wing=vec3(r,v,p.z);
   float flap=.52+(.69-.43*quiet)*sin(phase.x+phase.y*47.);
   float tail=1.-smoothstep(.0,.108,abs(v-.667));
   float x=mix(.54+.54*sin(2.24*v),.74-.61*v,p.z);
   float y=mix(.76-v*.87+.19*sin(4.63*v),-.04-.63*sin(v*2.14)-.37*tail,p.z);
   float k=r*(1.-.063*sin(15.71*v)*sin(15.71*v));
   return vec3(sign(p.x)*(.024+cos(flap)*x*k),k*y,k*x*sin(flap)+.07*sin(v*3.14)*r);
 }`
const monarch = `
 varying vec3 wing;
 void main(){
   float z=gap();
   if(z<0. || P.y<.02 || view.z>-.12)discard;
   float r=wing.x,s=wing.y;
   float cell=abs(fract(s*5.+.22*r)-.5);
   float vein=smoothstep(.29,.49,cell);
   float fringe=smoothstep(.74,.83,r);
   float spot=1.-smoothstep(.13,.28,length(vec2(cell,5.*(r-.86))));
   vec3 c=mix(vec3(1.87,.003,.037),vec3(3.,.72,.06),smoothstep(.66,.93,phase.y));
   c=mix(c*(.37+.61*r),coal,max(fringe,max(vein,.64*(1.-smoothstep(.0,.37,r)))));
   c+=vec3(3.74,1.8,.32)*(spot+.29*smoothstep(.94,1.,r));
   gl_FragColor=vec4(c,phase.z*(.3+.7*clearSight())*smoothstep(.0,.023,z));
 }`

export function lycoris(root, u, pen, pipe, boss, touch) {
  const flowers = cluster(
    root,
    'Sweet Madness · spider lilies',
    corolla(touch),
    u,
    unfurl,
    carmine,
    16,
    5,
  )
  const moths = cluster(root, 'Sweet Madness · swallowtails', wings(), u, beat, monarch, 76, 10)
  const { right, up, eye, seed, stroke, star } = pen
  const center = new V(),
    tip = new V(),
    A = new V(),
    B = new V(),
    C = new V(),
    D = new V(),
    v = new V()
  function offset(out, origin, x, y, z) {
    return out.copy(origin).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(eye, z)
  }
  function garden(x, z, age, power, quiet, finish, yaw) {
    if (age < 0 || age > 1.44) return
    const big = finish ? 1.23 : 1
    const fade = power * (1 - smooth(0.35, 1.27, age))
    const count = quiet ? 6 : 12
    for (let j = 0; j < count; j++) {
      const sign = j % 2 ? 1 : -1,
        r = seed[j + 32],
        h = seed[j + 60]
      const growth = smooth(0.019 * j, 0.019 * j + 0.25, age)
      if (!growth) continue
      const k = (1.56 + 0.37 * j + 1.2 * r) * big * sign
      const y = (0.46 + 1.57 * h) * big * growth,
        back = (j % 3 === 0 ? -0.61 : 1.78) * r + 0.23
      A.set(x, 0.026, z)
      D.set(
        x + (cos(yaw) * k - sin(yaw) * back) * growth,
        y,
        z + (-sin(yaw) * k - cos(yaw) * back) * growth,
      )
      B.lerpVectors(A, D, 0.36)
      B.y = 0.027
      B.z += sign * r * 0.74
      C.lerpVectors(A, D, 1.16)
      C.y = 0.13
      C.z -= sign * h * 0.95
      const life = fade * (1 - smooth(0.4 + h * 0.37, 1.31, age))
      stroke(A, B, C, D, 0.069 * big, ruby, life, 0.19)
      flowers.place(
        D,
        big * growth * (0.23 + 0.22 * r),
        0.39 + h * 0.6,
        yaw + 4 * r,
        -0.82 * sign * h,
        growth,
        j,
        life,
      )
      if (j < 4) star(D, 0.84 * growth, 0.084, honey, 0.52 * life)
    }
  }
  // Sweep the impression away along the cut. Its axis alternates with
  // the backhand, the rising cut and the nearly edge-on thrust.
  const tilt = [0.09, -0.24, -0.94, 0.07, 0.93, -0.26]
  function imprint(p, hit, sign, quiet) {
    if (hit > 0.297) return
    const outward = 1 - (1 - clamp(hit / 0.267)) ** 3
    const fade = 1 - smooth(0.057, 0.297, hit)
    const angle = tilt[p.index] * sign
    const s = sin(angle),
      c = cos(angle)
    for (let j = 0; j < (quiet ? 3 : 7); j++) {
      const r = seed[j + 88],
        h = seed[j + 53]
      const dir = j % 2 ? -1 : 1
      const length = dir * (p.index === 3 ? 1.98 : 3.08) * (0.4 + outward * 0.83) * (0.79 + 0.59 * r)
      const arc = dir * (h - 0.28) * outward * 1.6
      offset(A, center, 0.12 * dir, 0.0, 0)
      offset(B, center, 0.34 * c * length, 0.34 * s * length, -0.08)
      offset(C, center, 0.64 * c * length - s * arc, 0.64 * s * length + c * arc, -0.51 * r)
      offset(D, center, c * length - s * arc, s * length + c * arc, -1.6 * h)
      stroke(
        A,
        B,
        C,
        D,
        (j < 2 ? 0.284 : 0.049) * fade,
        j === 3 ? honey : ruby,
        fade,
        0.51 + 0.31 * h,
        0.043,
        1,
        outward * 0.46,
      )
    }
    for (let j = 0; j < (quiet ? 12 : 54); j++) {
      const r = seed[231 + j],
        slope = angle + (seed[496 + j] - 0.5) * 1.14
      const l = (j % 2 ? 1 : -1) * (0.3 + outward * (0.3 + 3.65 * r))
      offset(v, center, l * cos(slope), l * sin(slope) + 0.46 * hit, r - 0.53)
      star(v, 0.083 + 0.14 * r, 0.042 * fade, j % 3 ? ruby : honey, fade, slope)
    }
  }
  function flourish(f, a, t, quiet, yaw) {
    // Hold the origin at the launch, even after the dash rebases the arena.
    const point = a.marks[0]
    // A bank of sparks runs up the stems, and contracts into the raised
    // point during the final latch. Keep the player's centre open.
    const last = a.marks[6],
      closing = smooth(4.82, 5.17, t) * (1 - smooth(5.43, 5.51, t))
    const after = last?.landed ? smooth(5.58, 5.69, t) * (1 - smooth(6.48, 7.16, t)) : 0
    const early = 1 - smooth(2.42, 3.13, t)
    if (closing > 0) {
      tip.copy(boss.tip)
      tip.x += f.ox
      tip.z += f.oz
      const squeeze = smooth(5.046, 5.437, t)
      // Pull the last petals up off the deck and into the overhead point.
      for (let j = 0; j < (quiet ? 4 : 11); j++) {
        const side = j % 2 ? 1 : -1,
          r = seed[j + 446]
        const dist = (3 + 2.67 * r) * side
        offset(A, tip, dist, -tip.y + 0.12, -0.2)
        offset(B, tip, 0.94 * dist, -tip.y + 0.39, -1.63)
        offset(C, tip, 0.6 * dist, 0.32 + 1.5 * r, -0.27)
        stroke(
          A,
          B,
          C,
          tip,
          0.063 + 0.16 * r,
          j % 4 ? ruby : honey,
          closing,
          0.46,
          0,
          0.61 + 0.39 * squeeze,
          squeeze * squeeze,
        )
      }
    }
    if (early + closing + after > 0) {
      if (closing > 0) tip.copy(boss.tip)
      else
        tip.set(
          (after ? last.hitX : (point?.fromX ?? f.ox)) - f.ox,
          0.17,
          (after ? last.hitZ : (point?.fromZ ?? f.oz)) - f.oz,
        )
      tip.x += f.ox
      tip.z += f.oz
      const l =
        closing > 0 ? 1 - smooth(5.07, 5.437, t) : smooth(after ? 5.58 : 1.73, after ? 6.32 : 2.53, t)
      for (let j = 0; j < (quiet ? 48 : 176); j++) {
        const h = seed[j + 26],
          r = seed[j + 283],
          sign = j % 2 ? -1 : 1
        const w = (0.012 + 0.072 * r * r) * (0.69 + 0.31 * sin(t * 11 + j))
        const d = (0.58 + 6.21 * h) * sign * l
        v.set(
          tip.x + d * cos(a.view),
          tip.y + (closing > 0 ? -1 : 1) * (2.9 * r + 0.41 * sin(d * 1.71 + j)) * l,
          tip.z - d * sin(a.view) + (seed[j + 531] - 0.69) * 4.1 * l,
        )
        star(
          v,
          w,
          w * (1.12 + 1.63 * h),
          j % 4 ? ruby : honey,
          (early + closing + after) * (0.33 + 0.67 * r) * smooth(0.0, 0.31, l),
          -0.14 * d,
        )
      }
    }
    garden(point?.fromX ?? f.ox, point?.fromZ ?? f.oz, t - 1.715, 0.94, quiet, false, a.view)
    for (let i = 0; i < a.marks.length; i++) {
      const p = a.marks[i],
        last = i === 6
      if (p.canceled) continue
      const age = t - p.launch
      if (age < 0 || age > (last ? 1.96 : 1.04)) continue
      const hit = p.landed ? t - p.contactAt : -1
      if (last && hit >= 0) garden(p.hitX, p.hitZ, hit, 1, quiet, true, a.view)
      const size = last ? 1.68 : 1
      if (age < 0.61) {
        const dash = smooth(0.0, p.time - p.launch, age)
        const fade = 1 - smooth(p.time, p.time + 0.21, t)
        // A pair of red and gold running stitches bows out of each footprint.
        for (let j = -1; j <= 1; j += 2) {
          A.set(p.fromX, 0.22, p.fromZ)
          D.set(f.ox, 0.78, f.oz)
          const bend = j * dash * size
          B.lerpVectors(A, D, 0.31)
          B.x += p.c * bend
          B.z -= p.s * bend
          B.y += dash * (j > 0 ? 1.31 : 0.15)
          C.lerpVectors(A, D, 0.74)
          C.y += dash * (j > 0 ? 0.48 : -0.32)
          stroke(
            A,
            B,
            C,
            D,
            (j > 0 ? 0.31 : 0.083) * size,
            j > 0 ? ruby : honey,
            fade * 0.84 * dash,
            0.54,
          )
        }
      }
      if (last && !p.landed) continue
      const n = last ? (quiet ? 14 : 46) : quiet ? 4 : 12
      for (let j = 0; j < n; j++) {
        const k = i * 31 + j,
          r = seed[k + 4],
          h = seed[k + 270],
          sign = j % 2 ? 1 : -1
        const d = (last ? hit : age) - r * (last ? 0.22 : 0.14)
        if (d <= 0 || d > (last ? 1.44 : 0.85)) continue
        const e = d / (last ? 1.44 : 0.85),
          fly = 1 - (1 - e) ** 3
        const reach = sign * fly * (0.46 + 3.54 * r) * size
        const x = last ? p.hitX : p.fromX,
          z = last ? p.hitZ : p.fromZ
        const depth = (seed[k + 565] - 0.48) * 4 * fly
        v.set(
          x + cos(yaw) * reach + sin(yaw) * depth,
          0.26 + fly * (0.52 + 2.71 * h) * size + 0.24 * sin(7 * d + k) - 1.21 * e * e,
          z - sin(yaw) * reach + cos(yaw) * depth,
        )
        const alpha = smooth(0, 0.088, d) * (1 - smooth(0.29, 1, e))
        if (j % 3 === 0) star(v, 0.067 * size, 0.132 * size, honey, alpha, 0.3)
        else
          moths.place(
            v,
            (0.071 + 0.113 * h) * size,
            0.44 * sin(k + d * 7),
            yaw + 0.74 * cos(3 * d + k),
            -0.78 * sign + 0.48 * sin(d * 6 + k),
            d * 21,
            r,
            alpha,
          )
      }
      if (hit < 0 || hit > 0.52) continue
      const flash = 1 - smooth(0.018, last ? 0.217 : 0.132, hit)
      center.set(p.hitX, i === 4 ? 1.36 : 0.96, p.hitZ).addScaledVector(eye, 0.19)
      star(
        center,
        (last ? 2.16 : 0.93) * flash,
        0.32 * flash,
        p.parried ? honey : ruby,
        flash,
        last ? -0.72 * a.sign : 0.11,
      )
      if (!quiet) pipe.focusImpact(p.hitX - f.ox, 1, p.hitZ - f.oz, hit, last ? 1.24 : 0.52, false)
      if (!last) {
        imprint(p, hit, a.sign, quiet)
        continue
      }
      // A pair of opposing, ragged fans follows the diagonal at contact.
      for (let j = 0; j < (quiet ? 6 : 18); j++) {
        const sign = j % 2 ? 1 : -1,
          r = seed[j + 106],
          h = seed[j + 147]
        const e = clamp(hit / (0.31 + 0.2 * h)),
          fall = 1 - smooth(0.13, 1, e)
        const theta = -0.72 * a.sign + (r - 0.5) * 1.06
        const L = sign * (2.94 + h * 4.2) * (1 - (1 - clamp(0.12 + e * 2.3)) ** 3)
        const x = cos(theta) * L,
          y = sin(theta) * L
        offset(A, center, 0.14 * x, 0.14 * y, 0)
        offset(B, center, 0.3 * x, 0.26 * y, -0.49)
        offset(C, center, 0.7 * x, 0.78 * y + 0.6 * sign, -0.34)
        offset(D, center, x, y + e * 1.46, -h * 2.3)
        stroke(
          A,
          B,
          C,
          D,
          (j % 3 ? 0.073 : 0.42) * fall,
          j % 5 || j === 0 ? ruby : honey,
          fall,
          j % 3 ? 0.86 : 0.18,
          0.11,
          1,
          e * 0.76,
        )
      }
    }
  }
  return (f, camera, quiet) => {
    flowers.begin()
    moths.begin()
    const a = f.cast
    if (a?.id === 'heir') {
      const t = a.t,
        age = t - bite,
        yaw = Math.atan2(eye.x, eye.z)
      const light = touch || quiet
      if (t > 0.358 && t < 1.876) {
        const wide = camera.fov >= 40
        // Follow the wrist until the bite, then hand the emission to the
        // same animated lip that sheds the physical crumbs.
        if (boss.cookie.visible)
          boss.cookie.getWorldPosition(center).lerp(boss.bitePoint, smooth(0.0, 0.08, age))
        else center.copy(boss.bitePoint)
        center.x += f.ox
        center.z += f.oz
        const charge = smooth(0.38, 0.76, t) * (1 - smooth(1.023, 1.112, t))
        const snap = smooth(-0.009, 0.015, age) * (1 - smooth(0.019, 0.175, age))
        const spread = 1 - (1 - clamp(age / 0.53)) ** 3
        // Sweet crumbs fall with gravity in sweetPose. The gilded dust
        // pulls in against gravity, then runs away from the same hand.
        for (let j = 0; j < (light ? 34 : 102); j++) {
          const r = seed[j],
            h = seed[122 + j],
            s = seed[j + 300],
            k = (t * 1.22 + h) % 1
          const theta = (r - 0.5) * TAU + 1.8 * (age < 0 ? k : h + age)
          const radius =
            (age < 0 ? 0.018 + 0.21 * (1 - k) * (1 - k) : 0.05 + spread * (0.22 + 0.56 * s)) *
            (wide ? 2.2 : 1)
          const x = cos(theta) * radius,
            y = sin(theta) * radius * 0.72
          offset(v, center, x, y + (age > 0 ? 0.21 * spread : 0), 0.05 + 0.08 * (r - 0.5))
          const alpha = age < 0 ? charge * sin(PI * k) : 1 - smooth(0.12, 0.67, age)
          const w = (wide ? 5 : 1) * (0.0018 + s * s * 0.0053) * (1 + 0.42 * sin(12 * t + j))
          star(v, w, w * (j % 6 ? 1.26 : 2.41), age > 0.076 && j % 3 ? ruby : honey, alpha, 0.31)
        }
        if (charge > 0) {
          for (let j = 0; j < 4; j++) {
            const s = j % 2 ? -1 : 1
            offset(A, center, s * (0.19 + 0.05 * j), -0.17 + 0.061 * j, -0.067)
            offset(B, center, 0.04 * s, 0.18 + 0.043 * sin(t * 6 + j), 0.12)
            offset(C, center, s * 0.086, -0.086, 0.032)
            offset(D, center, 0.011 * s, 0.017, 0.017)
            stroke(A, B, C, D, 0.0029, honey, 0.75 * charge, 0.56, 0, 1, 0.16 * sin(j + t * 7) + 0.16)
          }
          offset(v, center, 0.023, 0.029, 0.012)
          star(v, 0.036, 0.012, honey, 0.83 * charge, -0.18)
        }
        if (snap > 0) {
          offset(v, center, 0, 0.014, 0.045)
          star(v, wide ? 0.83 : 0.26, wide ? 0.095 : 0.016, honey, snap, -0.08)
          star(v, 0.031, 0.068, honey, snap, -0.08)
        }
        if (!quiet && age > -0.1 && age < 0.063)
          pipe.focusImpact(center.x - f.ox, center.y, center.z - f.oz, age, 0.59, false)
        const linger = wide ? 1 - smooth(0.49, 0.736, age) : 1
        if (age > 0.043 && linger > 0) {
          tip.copy(boss.focus)
          tip.x += f.ox
          tip.z += f.oz
          // Root behind the head, curl independently towards the lens.
          for (let j = 0; j < (light ? 4 : 8); j++) {
            const side = j % 2 ? 1 : -1,
              h = seed[j + 57],
              r = seed[j + 44]
            const open = smooth(0.03 * j, 0.33 + 0.036 * j, age)
            const x = side * (0.26 + 0.048 * j + 0.038 * r) * (wide ? 3.66 : 1)
            const y =
              ((j < 2 ? -0.136 : j < 4 ? 0.083 : j < 6 ? 0.213 : -0.19) + 0.061 * r) * (wide ? 3.7 : 1)
            offset(A, tip, -0.14 * side, -0.46, -0.23)
            offset(B, tip, x * 1.48, -0.29, -0.37)
            offset(C, tip, x * 0.41, y - 0.14, -0.31)
            offset(D, tip, x, y - 0.31 * (1 - open), -0.14 - h * 0.23)
            stroke(A, B, C, D, wide ? 0.047 : 0.011, ruby, open * linger, 0.18)
            flowers.place(
              D,
              (0.071 + 0.037 * r) * open * (wide ? 3.65 : 1),
              0.48 + 0.57 * h,
              yaw + j * 1.77,
              -0.72 * side + 0.3 * r,
              open,
              j,
              open * linger,
            )
            const k = sin(PI * open)
            star(D, 0.076, 0.017, honey, k * 0.74)
          }
          for (let i = 0; i < (light ? 6 : 17); i++) {
            const sign = i % 2 ? -1 : 1,
              r = seed[i + 285],
              h = seed[i + 360]
            const d = age - 0.064 - 0.18 * r
            const out = smooth(0, 0.55, d)
            offset(
              v,
              tip,
              sign * (0.12 + (0.18 + 0.32 * r) * out),
              -0.28 + (0.23 + 0.48 * h) * out + 0.034 * sin(i + t * 8),
              0.05 - 0.27 * h,
            )
            moths.place(
              v,
              0.011 + 0.022 * h,
              0.23 + 0.48 * sin(t * 5 + i),
              yaw + 0.51 * cos(7 * t + i),
              -sign * 0.63 + 0.47 * sin(i + t * 7),
              t * 19,
              h,
              smooth(0, 0.15, d) * linger,
            )
          }
        }
      }
      if (t >= 1.876 && t < 7.24) flourish(f, a, t, light, yaw)
    }
    flowers.finish()
    moths.finish()
  }
}
