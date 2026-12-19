// The weapon is the emitter. Model-space ornament grows out of joint 3.
// At the bite, the fragments transfer to the locked strike's arena frame.
import * as T from 'three'
import { rng, V } from '../mesh'
import { smooth } from '../combat'
import { reap } from './retainers'
const { min, max, sin, cos, PI, abs, pow } = Math

const steel = `
 varying vec4 coat;
 varying float beat;
 void main(){
   float z=gap();
   if(z<-.008 || P.y<.006 || view.z>-.08) discard;
   float s=coat.x,v=coat.y,k=coat.z,a=coat.w;
   float w=abs(v), u=1.-w;
   float n=noise(vec2(s*1.3+beat*.21,v*.32));
   vec3 gold=vec3(1.31,.62,.21), pearl=vec3(3.9,2.74,1.67);
   float bevel=1.-smoothstep(.02,.12,abs(w-.83));
   float spine=1.-smoothstep(.02,.088,w);
   float strike = (1.-smoothstep(.014,.085,abs(beat)))*(1.-.67*quiet);
   vec3 c;
   if(k<.5) {
     // The Rook. Garnet flutes, polished brass, a porcelain cutting edge.
     float b=abs(w-.48-.13*sin(3.14159*s));
     float groove=1.-smoothstep(.018,.055,b);
     float facet=smoothstep(.41,.45,w)*(1.-smoothstep(.68,.7,w));
     float slice=smoothstep(.8,.99,s+.04*n);
     c=mix(vec3(.034,.004,.026),vec3(1.,.025,.059),(.32+.51*n)*(1.-facet));
     c+=vec3(.72,.016,.024)*(u*u + .52*strike);
     c+=gold*(groove*.83+bevel*.53)+pearl*(spine*.94+smoothstep(.9,.99,w)+slice*.83);
   }else if(k<1.5){
     // Cold silver barbs over a folded, blue-black vane.
     float quill=s+.26*w*w+.13*w;
     float teeth=fract(quill*25.);
     float barb=(1.-smoothstep(.05,.16,abs(teeth-.69)))*(1.-smoothstep(.01,.08,fwidth(quill)));
     float tear=step(.19,teeth);
     a*=1.-smoothstep(.67,.99,w)*(1.-tear)*smoothstep(.5,.83,n);
     float seam=1.-smoothstep(.09,.16,abs(w-.72+.19*s));
     c=mix(vec3(.012,.006,.049),vec3(.092,.039,.104),n+.29*step(.0,v));
     c+=vec3(.36,.29,.38)*(.28*barb+.11*seam+.23*s*s);
     c+=vec3(1.63,1.45,1.82)*(smoothstep(.92,.99,w)+smoothstep(.85,1.,s)+spine*.42);
     c+=vec3(.7,.023,.068)*strike*u + vec3(.7,.04,.055)*seam*step(.0,v);
   }else if(k<2.5){
     // The descending axe has a solid black spine and a garnet bevel.
     c=mix(coal,vec3(.56,.004,.024),n*w);
     c+=vec3(1.6,.055,.017)*smoothstep(.53,.92,w)+.51*spine*gold;
     c+=pearl*(smoothstep(.93,.99,w)+.13*strike*u);
   }else if(k<3.5){
     // Flipped floor stones. Face and broken edge have different inlays.
     float side=step(.9,w);
     float face=1.-smoothstep(.002,.042,min(s,1.-s));
     float vein=1.-smoothstep(.0,.039,abs(.32*w+s-.64));
     c=vec3(.032,.016,.046)+vec3(.118,.072,.084)*n;
     c+=vec3(.26,.03,.025)*u*s+gold*(.32*vein+.23*face);
     c=mix(c,vec3(.18,.003,.02)+vec3(.76,.024,.042)*n+strike*gold*.5,side);
     c+=gold*.13*bevel;
   }else if(k<4.5){
     // Flecks of worked metal and compact impact splinters.
     c=mix(vec3(.061,.004,.012),gold*(.43+strike*2.),smoothstep(.36,.79,s)) + .2*spine*gold;
   }else if(k<5.5){
     c=mix(coal,vec3(1.29,.55,.59),u*s)+.45*spine;
   }else if(k<6.5){
     float g=noise(P.xz*.44+vec2(P.y*.56,beat*.28));
     c=mix(vec3(.039,.013,.033),vec3(.67,.3,.19),smoothstep(.12,.89,g)*s);
     c+=vec3(.5,.029,.01)*strike;
     a*=smoothstep(.0,.16,z)*smoothstep(.16,.55,g+.26*u-.37*s)*u*(1.-smoothstep(.48,.99,s));
   }
   else if (k<7.5){
     // Pitch-black wake, polished on only one edge.
     float serration=noise(vec2(s*.27-beat*.57,2.3*v));
     c=coal+vec3(.26,.006,.037)*smoothstep(.39,.84,serration+.14*v);
     c+=vec3(1.18,.023,.076)*smoothstep(.74,.98,v)+pearl*.45*smoothstep(.97,.99,v);
     a*=smoothstep(.25,.58,serration+u*.45+.15*s)*smoothstep(.0,.16,z);
   } else {
     // A single frame of sheared ivory at the bite. Direction follows the contact.
     c=mix(vec3(1.83,.027,.041),pearl,smoothstep(.06,.44,u));
     a*=smoothstep(.02,.45,u+.23*n);
   }
   float light=1.-smoothstep(.0,.085,z);
   c*=.78+.34*n+.15*step(0.,v);
   c+=mix(vec3(.85,.19,.05),vec3(.13,.43,.66),step(.5,k)*step(k,1.5))*light*.18;
   a*=mix(.21,1.,clearSight())*smoothstep(.0,.11,P.y);
   if(a<.016)discard;
   gl_FragColor=vec4(min(c,vec3(4.4)),a);
 }`

export function armaments(root, u, haze, layer) {
  // All surfaces of a strike share a streaming mesh and one draw. Index
  // ranges are written only for the profiles active at the sampled time.
  const geo = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(11200 * 3), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(11200 * 4), 4).setUsage(T.DynamicDrawUsage)
  const index = new T.BufferAttribute(new Uint16Array(11200 * 6), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', coords)
  geo.setAttribute('profile', colors)
  geo.setIndex(index)
  const time = new T.BufferAttribute(new Float32Array(11200), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('age', time)
  const art = layer(
    root,
    geo,
    u,
    haze + steel,
    'attribute float age; varying float beat; attribute vec4 profile; varying vec4 coat;',
    'coat=profile;beat=age;',
  )
  art.name = 'Three Before Me • armaments'
  art.renderOrder = 8
  const rand = rng(55512)
  const bits = Array.from({ length: 30 }, () => [rand(), rand(), rand(), rand()])
  const pos = new V()
  let vertex = 0,
    tri = 0,
    frame,
    p,
    d,
    quiet
  function grid(m, n) {
    for (let row = 0; row < m; row++)
      for (let j = 0; j < n; j++) {
        const a = vertex + row * (n + 1) + j,
          b = a + n + 1
        index.array[tri++] = a
        index.array[tri++] = b
        index.array[tri++] = a + 1
        index.array[tri++] = b
        index.array[tri++] = b + 1
        index.array[tri++] = a + 1
      }
  }
  function put(x, y, z, s, v, k, a) {
    coords.setXYZ(vertex, x, y, z)
    time.setX(vertex, d)
    colors.setXYZW(vertex++, s, v, k, a)
  }
  function blade(x, y, z, s, v, k, a) {
    pos.set(x, y, z).applyMatrix4(frame)
    put(pos.x, pos.y, pos.z, s, v, k, a)
  }
  function at(x, y, z, s, v, k, a) {
    put(p.x + p.c * x + p.s * z, y, p.z - p.s * x + p.c * z, s, v, k, a)
  }
  // Rook: a hollow, bifurcated lance. Two swept guards peel away
  // from the socket at contact, unlocking a longer central blade.
  function lance() {
    const draw = smooth(-0.48, -0.24, d),
      fire = smooth(-0.137, 0.008, d)
    const snap = smooth(0, 0.098, d),
      shed = smooth(0.044, 0.315, d)
    const strength = (0.5 * draw + 0.5 * fire) * (1 - shed)
    const past = min(1.31, p.past + 0.15)
    for (let j = -2; j <= 2; j++) {
      const wing = abs(j),
        dir = Math.sign(j)
      const start = wing === 0 ? 0.5 : wing === 1 ? 1.33 : 0.83
      const len =
        wing === 0
          ? 1.82 + past * fire + 0.03 * snap
          : wing === 1
            ? 1.04 + 0.51 * fire
            : 0.81 + 0.53 * fire
      grid(22, 8)
      for (let l = 0; l <= 22; l++) {
        const t = l / 22,
          bend = sin(PI * t)
        const sweep =
          wing === 0
            ? 0
            : dir *
              (0.1 + 0.13 * wing + 0.18 * bend) *
              (0.31 * draw + 0.71 * fire + 0.64 * snap) *
              pow(t, 0.8)
        const w =
          (wing === 0 ? 0.324 : 0.122) *
          pow(bend, 0.64) *
          (1.34 - 0.94 * t) *
          (0.38 * draw + 0.72 * fire) *
          (1 - shed)
        const z = start + len * t + (0.46 + 0.28 * wing) * shed
        for (let q = 0; q <= 8; q++) {
          const v = q / 4 - 1
          const bank = j * 0.49 + 0.34 * t - 0.32 * fire
          const edge = (1 - abs(v)) * w * 0.61
          blade(
            sweep + w * v * cos(bank) - edge * sin(bank),
            0.26 * sweep + edge * cos(bank) + v * w * sin(bank),
            z,
            t,
            v,
            0,
            strength,
          )
        }
      }
    }
  }

  // Mourner: grow a fan of flight feathers from the actual curved blade.
  // Each primary releases at a different angle and twists around its quill.
  function plumage() {
    const open = smooth(-0.34, -0.115, d)
    const cut = smooth(-0.15, 0.056, d)
    const drift = smooth(0.082, 0.425, d)
    const count = quiet ? 8 : 12
    const head = reap(d) + 0.285
    const baseY = frame.elements[13]
    for (let j = 0; j < count; j++) {
      const f = j / (count - 1),
        side = j % 2 ? 1 : -1
      const k =
        smooth(-0.41 + 0.137 * f, -0.22 + 0.13 * f, d) *
        (1 - smooth(0.137 + 0.065 * f, 0.311 + 0.088 * f, d))
      if (k < 0.002) continue
      const sweep = head - (0.07 * open + 1.73 * cut) * f + 0.56 * drift * f
      const reach = 1.72 + 0.91 * open + 0.67 * cut + 0.14 * side - 0.95 * f * f + 0.16 * sin(11 * f)
      const extension = 0.67 + 1.03 * cut + 0.26 * sin(f * 7.4) - 0.62 * f * f
      grid(16, 6)
      for (let l = 0; l <= 16; l++) {
        const t = l / 16,
          curl = sin(PI * t)
        const w = (0.09 + 0.225 * cut) * pow(curl, 0.63) * k
        const r = reach - (1 - t) * extension + 0.43 * drift
        const ang = sweep + 0.16 - (0.07 + 0.47 * cut) * t * t - 0.06 * curl - 0.24 * side * drift
        const lift =
          baseY +
          0.87 * f +
          0.18 * curl +
          0.088 * side * t +
          0.12 * sin(5.1 * f) +
          drift * (0.37 + f * 0.98)
        for (let q = 0; q <= 6; q++) {
          const v = q / 3 - 1
          const cross = v * w
          const X = sin(ang) * r + cos(ang) * cross,
            Z = cos(ang) * r - sin(ang) * cross
          at(
            X,
            lift + 0.52 * cross + 0.37 * w * (1 - abs(v)) - 0.47 * t,
            Z - 2.19,
            t,
            v,
            1,
            k * (0.69 + 0.29 * cut),
          )
        }
      }
    }
  }

  // Headsman: the cheek of the blade spreads into an obsidian wedge.
  // Raised floor stones hinge along two broken banks, never a radial wave.
  function guillotine() {
    const lift = smooth(-0.52, -0.26, d),
      drop = smooth(-0.18, 0, d)
    const fade = 1 - smooth(0.03, 0.228, d)
    if (fade > 0.001) {
      // Follow the forged cutting edge. The solid heel accelerates ahead of
      // the silk-thin trailing edge, then punches down below the floor.
      grid(32, 10)
      for (let l = 0; l <= 32; l++) {
        const t = l / 32
        const h = pow(sin(PI * t), 0.63)
        for (let q = 0; q <= 10; q++) {
          const v = q / 5 - 1
          const back = 0.12 + 0.66 * h + 0.34 * drop * h
          const edge = -0.4 - 0.44 * h - 0.16 * drop
          const y = edge + (1 - v) * 0.5 * (back - edge) * h
          const z = 0.2 + 0.53 * (1 - lift) + t * (1.15 + 0.86 * lift) - 0.46 * h * (1 - v)
          blade((1 - abs(v)) * 0.29 * h, y, z, t, v, 2, lift * fade)
        }
      }
    }
    if (d < -0.018) return
    for (let j = 0; j < 12; j++) {
      const i = j >> 1,
        side = j % 2 ? 1 : -1
      const [r, h, w, b] = bits[j]
      const age = d - 0.009 * abs(i - 2) - r * 0.018
      const toss = smooth(-0.023, 0.072, age)
      const fall = smooth(0.106, 0.426, age)
      const a = toss * (1 - fall)
      if (a < 0.001) continue
      const L = (1.03 + 0.82 * h) * (0.56 + 0.44 * sin(i * 0.59 + 0.3))
      const offset = (0.079 + 0.51 * r + 0.46 * fall) * side
      const z = (i - 2.5) * 0.53 + 0.28 * b
      const width = 0.25 + w * 0.29
      const arch = (0.19 + 0.94 * r) * a
      grid(6, 8)
      for (let row = 0; row <= 6; row++) {
        const s = row / 6
        const ends = 0.64 + 0.46 * sin(PI * s) + 0.17 * sin(18 * s + j)
        for (let l = 0; l <= 8; l++) {
          const v = l / 4 - 1,
            c = abs(v)
          const cut = c === 1 ? 0.21 : 0
          const x =
            offset + side * (L * s * (1 - cut) + 0.24 * v * sin(j * 3.42) + 0.176 * sin(v * 3.7 + j))
          const y = 0.038 + arch * (1 - 0.87 * s + 0.1 * v - 0.041 * c) - cut * 1.94
          at(x, y, z + width * v * ends + s * (w - 0.45) * 1.4, s, v, 3, 1 - fall)
        }
      }
    }
    // Two low billows, cut away at the central blade and softened against opaque depth.
    for (let j = 0; j < 6; j++) {
      const side = j % 2 ? 1 : -1,
        t = d - 0.014 * (j >> 1)
      const k = smooth(0, 0.105, t) - smooth(0.157, 0.534, t)
      if (k < 0.01) continue
      grid(12, 10)
      for (let l = 0; l <= 12; l++) {
        const s = l / 12
        for (let row = 0; row <= 10; row++) {
          const v = row / 5 - 1
          const x = 0.32 + 1.62 * smooth(0, 0.365, t) + 0.56 * s - 0.19 * v * v + 0.35 * sin(PI * s)
          const y = 0.035 + k * s * (1.21 - v * v + 0.13 * cos(7 * v + 5 * j))
          at(side * x, y, ((j >> 1) - 1) * 0.84 + v * (0.71 + 0.4 * s) + t * 0.7, s, v, 6, k)
        }
      }
    }
  }
  // A single heavy dark mass under the polished blade. It builds on the
  // thrust axis, scythe hinge or descending edge, never on the camera.
  function shadow(i) {
    const enter = smooth(-0.148, -0.018, d)
    const fade = 1 - smooth(0.057, 0.282, d)
    if (enter * fade < 0.01) return
    if (i === 1) {
      const edge = reap(d) + 0.285
      grid(40, 10)
      for (let l = 0; l <= 40; l++) {
        const t = l / 40,
          h = pow(sin(PI * t), 0.58)
        for (let j = 0; j <= 10; j++) {
          const v = j / 5 - 1
          const theta = edge + 0.36 * t - 2.12 * enter * (1 - t) - 0.29 * (1 - v) * h
          const r = 0.84 + enter * (1.08 + t * 1.25) + (0.68 * v + 0.14) * h
          at(
            sin(theta) * r,
            0.51 + 0.67 * h + 0.34 * (1 - t) + 0.36 * h * v,
            cos(theta) * r - 2.19,
            t,
            v,
            7,
            enter * fade,
          )
        }
      }
      return
    }
    if (i === 0) {
      for (let side = -1; side <= 1; side += 2) {
        grid(23, 8)
        for (let j = 0; j <= 23; j++) {
          const t = j / 23,
            h = min(t * (3.8 + 0.7 * side), (1 - t) * 1.25)
          const z = min(1.26, p.past) * enter - (1 - t) * (p.range + min(1.25, p.past) + 0.5) - 0.22
          for (let q = 0; q <= 8; q++) {
            const v = q / 4 - 1
            at(
              side * (0.05 + 0.39 * h + 0.16 * v * h) * enter,
              0.81 + 0.19 * side * h + 0.31 * h * v,
              z,
              t,
              v,
              7,
              enter * fade * h,
            )
          }
        }
      }
      return
    }
    const fall = smooth(-0.14, 0.008, d)
    const base = 4 * (1 - fall)
    const collapse = 1 - smooth(0.004, 0.127, d)
    if (collapse < 0.01) return
    for (let side = -1; side <= 1; side += 2) {
      grid(28, 10)
      for (let j = 0; j <= 28; j++) {
        const t = j / 28,
          h = sin(PI * t)
        for (let q = 0; q <= 10; q++) {
          const v = q / 5 - 1
          const x = side * (0.08 + (0.5 + 0.27 * v) * h * enter + 0.51 * pow(1 - t, 4))
          const y = base + 3.8 * t * collapse
          at(x, y, 0.64 - 1.2 * t * t - 0.18 * h * v, t, v, 7, enter * fade * (1 - smooth(0.19, 0.94, t)))
        }
      }
    }
  }
  function bite(i) {
    const spike = smooth(-0.026, 0.017, d) * (1 - smooth(0.03, 0.133, d))
    if (spike < 0.001 || quiet) return
    const n = i === 2 ? 8 : 5
    for (let j = 0; j < n; j++) {
      const [a, b, c, r] = bits[j + 9]
      const dir = j % 2 ? 1 : -1
      const len = (0.92 + 1.32 * a) * (0.57 + 0.43 * spike)
      const dx = i === 0 ? dir * 0.35 : i === 1 ? dir * 0.95 : dir * (0.36 + 0.74 * b)
      const dy = i === 2 ? 0.23 + 1.06 * c : (c - 0.52) * 1.88
      const dz = i === 0 ? 0.83 : i === 1 ? b - 0.5 : r - 0.5
      grid(7, 4)
      for (let l = 0; l <= 7; l++) {
        const s = l / 7,
          w = pow(1 - s, 2) * (0.086 + 0.2 * r)
        const t = len * (s + 0.36 * smooth(0.028, 0.132, d))
        for (let q = 0; q <= 4; q++) {
          const v = q * 0.5 - 1
          at(
            t * dx + w * v * dz,
            (i === 2 ? 0.15 : 0.87) + dy * t + 0.71 * w * v,
            t * dz - w * v * dx,
            s,
            v,
            8,
            spike * (1 - s * s),
          )
        }
      }
    }
  }
  // Directional short-lived fragments. Ejection follows each weapon's
  // tangent, then gravity bends heavier chips down towards the boards.
  function scatter(i) {
    const count = quiet ? 10 : i === 2 ? 28 : 19
    for (let j = 0; j < count; j++) {
      const [a, b, c, r] = bits[j]
      const age = d - 0.045 * a
      const time = 0.205 + 0.213 * r
      if (age < 0 || age > time) continue
      const k = age / time,
        side = j % 2 ? 1 : -1
      const speed = (4.8 + 6.7 * b) * (1 - 0.41 * k)
      const dx = i === 0 ? side * (0.14 + 0.79 * b) : i === 1 ? 0.39 + 0.66 * a : side * (0.44 + 0.37 * a)
      const dz = i === 0 ? 0.74 + 0.34 * a : (b - 0.5) * 1.37
      const dy = i === 2 ? 3.85 + 6.65 * c : (c - 0.39) * 10.3
      const y0 = i === 2 ? 0.11 : 0.92
      const length = (0.049 + 0.074 * r) * (1 - k)
      const w = (i === 2 && j % 3 === 1 ? 0.135 : 0.038) * (0.45 + b) * (1 - k * k)
      grid(4, 4)
      for (let row = 0; row <= 4; row++) {
        const s = row / 4,
          t = age + (s - 0.5) * length
        const y = y0 + t * (dy - 12 * t)
        for (let q = 0; q <= 4; q++) {
          const v = q * 0.5 - 1,
            h = sin(PI * s) * w
          const u = 1 - abs(v)
          at(
            t * dx * speed + v * h * dz,
            y + u * h + v * h * 0.73,
            t * dz * speed - v * h * dx,
            s,
            v,
            i === 2 && j % 3 === 1 ? 3 : i === 1 ? 5 : 4,
            1 - smooth(0.31, 1, k),
          )
        }
      }
    }
  }
  return {
    begin() {
      vertex = tri = 0
      art.visible = false
      geo.setDrawRange(0, 0)
    },
    paint(i, mark, dt, weapon, reduced) {
      if (!weapon || !mark || dt < -0.53 || dt > 0.54) return
      p = mark
      d = dt
      frame = weapon
      quiet = reduced
      shadow(i)
      if (i === 0 && d <= 0.32) lance()
      if (i === 1 && d <= 0.485) plumage()
      if (i === 2) guillotine()
      bite(i)
      if (d >= 0) scatter(i)
    },
    finish() {
      geo.setDrawRange(0, tri)
      art.visible = tri > 0
      if (!tri) return
      for (const buf of [coords, colors, time, index]) {
        buf.clearUpdateRanges()
        buf.addUpdateRange(0, buf === index ? tri : vertex * buf.itemSize)
        buf.needsUpdate = true
      }
    },
  }
}
