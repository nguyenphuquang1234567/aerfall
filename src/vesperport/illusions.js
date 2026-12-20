import { cinders } from './cinders.js'
import * as T from 'three'
import { splinter, iris } from '../veil/glass.js'
import { rng } from '../mesh.js'
import { createVfxTextureAtlas } from './ProceduralVfxTextures.ts'
import { smooth } from '../combat.js'
import { craft } from './craft.js'
const { sin, cos, PI, abs, max, min, exp, sqrt } = Math,
  V = T.Vector3,
  tau = 2 * PI
const vs = `
varying vec3 obj,norm;
#ifdef CHURCH
varying vec3 tintStone;
#endif
varying vec2 tex;
varying float z,seed;
uniform float time;
void main(){
  obj=position;tex=uv;
  #ifdef CHURCH
  tintStone=color.rgb;
  #endif
  seed=float(gl_InstanceID)*.723;
  vec3 p=position;
  #ifdef BAT
    p.y+=sin(time*26.+seed)*abs(p.x)*.76;
  #endif
  #ifdef VEIL
    p.z+=sin(uv.x*10.+time*4.+seed)*.04;
  #endif
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
  norm=normalMatrix*mat3(instanceMatrix)*normal;
  gl_Position=projectionMatrix*mv;z=-mv.z;
}`
const fs = `
uniform sampler2D depth,back,noise,flow,puff,star;
uniform vec2 resolution;
uniform float time,envelope,pulse,openEye;
uniform vec3 tone;
varying vec3 obj,norm;
#ifdef CHURCH
varying vec3 tintStone;
#endif
varying vec2 tex;
varying float z,seed;
${iris}
void main(){
 vec2 screen=gl_FragCoord.xy/resolution;
 float scene=10.8/max(.001,180.-texture2D(depth,screen).r*179.94);
 float gap=scene-z;
 float contact=1.-smoothstep(.0,.57,gap);
 float soft=smoothstep(.0,.32,gap);
 vec3 N=normalize(norm+vec3(.00001));
 float edge=1.-abs(N.z);
 vec3 base=vec3(.013,.003,.035),tint=tone*.7+vec3(.21,.095,.31);
 vec3 core=vec3(1.84,1.24,1.)+tone*2.;
 vec3 col=base;
 float alpha=envelope;
 #ifdef GLASS
   vec2 uv=clamp(screen+N.xy*.062,vec2(.002),vec2(.998));
   vec3 mirror=texture2D(back,vec2(1.-uv.x,uv.y)).rgb;
   float seam=1.-smoothstep(.022,.057,abs(obj.z));
   float stripe=smoothstep(.9,1.,cos(obj.y*13.+obj.x*12.+seed+time*4.));
   col=mix(base,mirror*.65+tint*.35,.21+.72*edge);
   col+=seam*(.39+stripe*.75)*core+stripe*.19*tint+contact*tone*1.72;
   alpha*=.92;
 #endif
 #ifdef VEIL
   vec2 st=vec2(tex.x*1.76,tex.y*.58+seed);
   vec2 d=texture2D(flow,st*.6).rg*2.-1.;
   float t=fract(time*.78+seed),u=fract(t+.5);
   float n=mix(texture2D(noise,st-d*t*.32).r,texture2D(noise,st-d*u*.32).r,abs(t*2.-1.));
   float y=abs(tex.y-.5)*2.;
   float border=y+(n-.5)*.53+.035*sin(tex.x*53.+seed);
   float sharp=1.-smoothstep(.0,.19,abs(border-.71));
   float cut=smoothstep(.56,.94,border);
   col=mix(base,tint,.29*n+cut*.73)+sharp*core*(.52+pulse)+contact*tone*1.67;
   alpha*=soft*(1.-smoothstep(.86,1.,border))*smoothstep(.0,.08,tex.x)*(1.-smoothstep(.84,1.,tex.x));
 #endif
 #ifdef BAT
   col=base+tint*(.063+.39*abs(obj.x))+(1.-smoothstep(.0,.064,abs(obj.z)))*tone*.51;
 #endif
 #ifdef EYE
   vec2 q=obj.xy;
   float lid=abs(q.y)/max(.001,openEye)+q.x*q.x;
   if(lid>1.)discard;
   col=sight(q*vec2(2.6,.93),time,1.)*1.56;
   col+=core*(smoothstep(.84,.938,lid)-smoothstep(.958,.983,lid))*.88;
   col+=tint*smoothstep(.56,.8,lid)*.38;
 #endif
 #ifdef CHURCH
   float filigree=smoothstep(.82,1.,sin(16.*obj.y+3.*obj.x));
   col=base+tintStone*(.38+edge*.46+pulse*.86)+tint*(filigree*.18+contact);
 #endif
 #ifdef DUST
   float age=clamp(obj.z,0.,1.);
   vec2 scroll=texture2D(flow,tex*.33+vec2(seed,.16*age)).rg-.5;
   vec4 s=texture2D(puff,tex+.19*scroll*age);
   float cloud=texture2D(noise,tex*.42+scroll*.11+vec2(seed,.19*age)).r;
   col=mix(vec3(.139,.079,.126),vec3(.94,.63,.43),s.r)+tone*contact*.19;
      col*=.55+.74*s.b;
   alpha=s.a*soft*.72*(1.-age)*smoothstep(.14,.48,cloud)*smoothstep(.73,3.5,z);
 #endif
 #ifdef GLINT
   float g=texture2D(star,tex).r;
   alpha*=g*soft;
   col=core;
 #endif
 gl_FragColor=vec4(clamp(col,0.,5.),alpha);
}`
function bat() {
  const g = new T.BufferGeometry(),
    p = []
  for (const s of [-1, 1]) {
    const wing = [
      [0, 0.11, 0],
      [0.36, 0.36, -0.11],
      [1, 0.23, -0.24],
      [0.68, 0.06, 0.015],
      [0.55, -0.26, 0.23],
      [0.29, -0.14, 0.18],
      [0.12, -0.42, 0.37],
      [0, -0.18, 0.15],
    ]
    for (let j = 1; j < wing.length - 1; j++)
      for (const i of [0, j, j + 1]) {
        const [x, y, z] = wing[i]
        p.push(x * s, y, z)
      }
    p.push(0, 0.09, 0, s * 0.07, 0.31, 0, s * 0.12, 0.08, -0.02)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}
function arch() {
  const { rod, gem, lathe, merge } = craft(),
    gold = 0xffc775,
    ink = 0x51216f,
    pearl = 0xbbcfff
  for (const s of [-1, 1]) {
    lathe(2.4 * s, -1.7, 0, 0.21, 0.44, 7.4, ink)
    for (const z of [-0.25, 0.25]) rod(2.4 * s, -5.41, z, 2.4 * s, 2, z, 0.078, gold)
    for (const y of [-5, -4.62, -0.4, 1.92]) lathe(2.4 * s, y, 0, 0.51, 0.52, 0.18, gold)
    gem(2.4 * s, -6, 0, 0.43, 2.4, 0.43, pearl)
    for (let i = 0; i < 8; i++) {
      const x = i / 8,
        b = (i + 1) / 8
      rod(2.4 * s * (1 - x * x), 2 + x * 3.6, 0, 2.4 * s * (1 - b * b), 2 + b * 3.6, 0, 0.124, gold)
      rod(1.98 * s * (1 - x * x), 2 + x * 3.1, 0, 1.98 * s * (1 - b * b), 2 + b * 3.1, 0, 0.061, pearl)
    }
    rod(1.06 * s, 0.12, 0, 1.06 * s, 4.2, 0, 0.051, pearl)
    rod(0, 4.3, 0, 1.06 * s, 2.6, 0, 0.069, gold)
    gem(1.06 * s, 0.09, 0, 0.17, 0.67, 0.17, gold)
  }
  gem(0, 5.43, 0, 0.33, 1.45, 0.33, pearl)
  return merge()
}
function ribbon(rows) {
  const g = new T.BufferGeometry(),
    xyz = new T.BufferAttribute(new Float32Array((rows + 1) * 6), 3),
    uv = [],
    indices = []
  for (let i = 0; i <= rows; i++) {
    uv.push(i / rows, 0, i / rows, 1)
    const k = i * 2
    if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  xyz.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', xyz)
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}
export function illusions(scene, fx, pipe, hero, small) {
  const atlas = createVfxTextureAtlas(small),
    random = rng(451),
    batches = []
  const shared = {
    depth: pipe.depth,
    back: pipe.back,
    resolution: pipe.resolution,
    noise: { value: atlas.noise },
    flow: { value: atlas.flowmap },
    puff: { value: atlas.smokePuff },
    star: { value: atlas.starGlint },
    tone: { value: new T.Color(0xff6a3a) },
    time: { value: 0 },
    pulse: { value: 0 },
    envelope: { value: 0 },
    openEye: { value: 1 },
  }
  const combustion = cinders(scene, fx, shared, small)
  const transform = new T.Object3D()
  function batch(key, geo, count, order) {
    const mat = new T.ShaderMaterial({
      uniforms: shared,
      defines: { [key]: 1 },
      vertexColors: key === 'CHURCH',
      vertexShader:
        key === 'DUST'
          ? vs
              .replace('obj=position', 'obj=vec3(position.xy,instanceMatrix[3][3]-1.)')
              .replace(
                'modelViewMatrix*instanceMatrix*vec4(p,1.)',
                'modelViewMatrix*vec4((instanceMatrix*vec4(p,1.)).xyz,1.)',
              )
          : vs,
      fragmentShader: fs,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    })
    mat.forceSinglePass = true
    const b = new T.InstancedMesh(geo, mat, count)
    b.name = 'Vesperport ' + key
    b.frustumCulled = false
    b.count = 0
    b.renderOrder = order
    b.instanceMatrix.setUsage(T.DynamicDrawUsage)
    fx.add(b)
    batches.push(b)
    return b
  }
  const glass = batch('GLASS', splinter(), 224, 3),
    flock = batch('BAT', bat(), 96, 4)
  const church = batch('CHURCH', arch(), 18, 2),
    eye = batch('EYE', new T.PlaneGeometry(2, 2), 1, 5)
  const dustCards = batch('DUST', new T.PlaneGeometry(), 64, 6),
    stars = batch('GLINT', new T.PlaneGeometry(), 36, 7)
  const stream = Array.from({ length: small ? 4 : 7 }, () => batch('VEIL', ribbon(46), 1, 1))
  const particles = Array.from({ length: 64 }, () => ({
    pos: new V(),
    start: -20,
    vx: random() * 2 - 1,
    vz: random() * 2 - 1,
    scale: random() * 2 + 1.9,
  }))
  const light = new T.PointLight(0, 0, 24, 1.66)
  scene.add(light)
  let ptr = 0,
    now = 0
  const hand = new V(),
    other = new V(),
    tip = new V(),
    mid = new V(),
    from = new V(),
    to = new V(),
    dir = new V(),
    side = new V(),
    up = new V(0, 1, 0),
    vec = new V(),
    p = new V(),
    zaxis = new V(0, 0, 1)
  function dust(pos, big) {
    const n = big ? 8 : 2
    for (let i = 0; i < n; i++) {
      const d = particles[ptr++ % particles.length]
      d.start = now + i * 0.027
      d.pos.copy(pos)
      d.big = big
    }
  }
  function put(b, v, w, h, d, rx = 0, ry = 0, rz = 0) {
    transform.position.copy(v)
    transform.scale.set(max(0.001, w), max(0.001, h), max(0.001, d))
    transform.rotation.set(rx, ry, rz, 'YXZ')
    transform.updateMatrix()
    b.setMatrixAt(b.count++, transform.matrix)
  }
  function card(b, v, size, camera, age = 0) {
    transform.position.copy(v)
    transform.quaternion.copy(camera.quaternion)
    transform.scale.setScalar(max(0.001, size))
    transform.updateMatrix()
    transform.matrix.elements[15] = 1 + age
    b.setMatrixAt(b.count++, transform.matrix)
  }
  function silk(index, start, end, width, curl, phase, roll = 0) {
    if (index >= stream.length) return
    const b = stream[index],
      xyz = b.geometry.attributes.position
    dir.subVectors(end, start).normalize()
    side.crossVectors(dir, up)
    if (side.lengthSq() < 0.001) side.copy(zaxis)
    side.normalize()
    const cross = tip.crossVectors(side, dir).normalize()
    for (let j = 0; j <= 46; j++) {
      const u = j / 46,
        e = sin(PI * u),
        s = phase + u * 5.1
      mid
        .lerpVectors(start, end, u)
        .addScaledVector(side, sin(s) * curl * e)
        .addScaledVector(cross, cos(s) * curl * e)
      const w = width * sqrt(max(0.001, e)) * (0.8 + 0.2 * cos(u * 14 + phase))
      const a = w * cos(roll + 0.6 * sin(s)),
        d = w * sin(roll + 0.6 * sin(s))
      for (let k = 0; k < 2; k++) {
        const sign = k ? 1 : -1
        vec
          .copy(mid)
          .addScaledVector(cross, a * sign)
          .addScaledVector(side, d * sign)
        xyz.setXYZ(j * 2 + k, vec.x, vec.y, vec.z)
      }
    }
    xyz.needsUpdate = true
    b.count = 1
    b.setMatrixAt(0, identity)
  }
  const identity = new T.Matrix4()
  function evaluateAt(a, t, city, camera, reduced) {
    const id = a.i,
      ang = Math.atan2(-a.f.x, -a.f.z),
      hit = a.hit
    const age = t - hit,
      anticipation = smooth(0, hit * 0.49, t),
      hold = 1 - 0.43 * smooth(hit - 0.104, hit - 0.064, t) * (1 - smooth(hit - 0.023, hit, t))
    const end = 1 - smooth(a.length - (id >= 4 && id <= 5 ? 1.1 : 0.32), a.length, t)
    const pulse = exp(-12 * max(0, age)) * Number(age >= 0),
      charge = anticipation * hold * end
    shared.tone.value.set(a.color)
    shared.envelope.value = smooth(0, 0.119, t) * end
    shared.pulse.value = pulse
    hero.castLight.value.copy(shared.tone.value).multiplyScalar((0.23 + 0.41 * pulse) * charge)
    hero.bones[id === 6 ? 'RightHand' : 'LeftHand'].getWorldPosition(hand)
    hero.bones.RightHand.getWorldPosition(other)
    const anchor = charge * (1 - smooth(0.0, 0.34, age))
    for (let j = 0; j < 7; j++) {
      const b = t * 6 + (j * tau) / 7
      p.copy(hand)
        .addScaledVector(a.right, cos(b) * 0.24 * anchor)
        .addScaledVector(up, sin(b) * 0.21 * anchor)
      put(glass, p, 0.089 * anchor, 0.132 * anchor, 0.12 * anchor, b, ang, -b)
    }
    card(stars, hand, anchor * (0.62 + pulse), camera)
    light.color.copy(shared.tone.value)
    light.position.lerpVectors(hand, a.p, smooth(-0.18, 0.01, age))
    light.position.y += 1.27
    light.intensity = charge * (age < 0 ? 8 : 26 + (reduced ? 27 : 146) * pulse)
    if (id === 0) {
      // Opposed silk blades shear on the same tilted plane used by the structure query.
      for (let j = 0; j < 3; j++) {
        const span = (2.4 + anticipation * 5.8) * (1 + j * 0.049)
        from.copy(a.p).addScaledVector(a.right, -span)
        from.y -= span * 0.23
        to.copy(a.p).addScaledVector(a.right, span)
        to.y += span * 0.23
        const off = (j - 1) * (0.56 + smooth(0, 0.31, age) * 1.64)
        from.y += off
        to.y -= off
        from.addScaledVector(a.f, -0.47)
        to.addScaledVector(a.f, -0.27)
        silk(j, from, to, charge * (0.2 + 0.81 * pulse + 0.24 * j), 0.16 + j * 0.11, t * 4 + j)
      }
      for (let j = 0; j < 30; j++) {
        const s = j % 2 ? 1 : -1,
          u = (j * 0.618) % 1,
          l = (u - 0.5) * 14
        p.copy(a.p)
          .addScaledVector(a.right, l)
          .addScaledVector(a.f, -0.42 - max(0, age) * j * 0.37)
        p.y += l * 0.23 + s * (0.16 + max(0, age) * (3 + 7 * u))
        put(
          glass,
          p,
          0.31 * charge,
          (0.21 + 0.89 * u) * charge,
          0.24 * charge,
          s * 0.28,
          ang + t,
          -1.35 + s * u * age,
        )
      }
    } else if (id === 1 || id === 6 || id === 2) {
      const repair = id === 2,
        volley = id === 6,
        n = repair ? 7 : 6
      for (let j = 0; j < n; j++) {
        const b = j * 2.4,
          r = repair ? 6.2 : 3.4
        const cargo = city.held[j],
          dest = repair ? a.captured[j] : null
        if (cargo) to.copy(cargo.pos)
        else if (dest) to.copy(dest.pos)
        else
          to.copy(a.p)
            .addScaledVector(a.right, r * cos(b))
            .addScaledVector(a.f, r * sin(b))
            .addScaledVector(up, repair ? 1 + j * 1.67 : 1.6 + j * 0.51)
        if (repair) {
          from
            .copy(a.p)
            .addScaledVector(a.right, r * sin(b))
            .addScaledVector(a.f, r * cos(b))
          from.y = max(0.12, a.p.y - 3)
          if (dest) from.copy(dest.home)
        } else from.copy(j % 2 ? hand : other)
        if (volley) {
          from.copy(a.o).addScaledVector(a.right, (j % 2 ? 1 : -1) * (3.7 + Math.floor(j / 2) * 1.35))
          from.y += 2 + j * 0.81
          to.lerpVectors(from, a.p, smooth(-0.09, 0.35, age))
        }
        silk(
          j,
          from,
          to,
          (repair ? 0.43 : 0.27) * charge,
          repair ? 2.8 : 1.28,
          b + t * (volley ? 8 : 3),
          0.74,
        )
        for (let k = 0; k < 7; k++) {
          const u = (k / 7 + t * (volley ? 1.54 : repair ? 0.56 : -0.67) + 2) % 1
          p.lerpVectors(from, to, u).addScaledVector(a.right, sin(u * PI) * cos(b + t) * 0.71)
          const l = charge * (repair ? 0.54 : 0.26) * sin(PI * u)
          put(glass, p, l, repair ? l * 2.2 : l, l, 0.4, ang + b + t, repair ? 0 : 1.06)
        }
      }
    } else if (id === 3) {
      const fly = smooth(0.17, 0.93, t)
      for (let j = 0; j < 79; j++) {
        const r = (j * 0.618) % 1,
          u = max(0, min(1, fly * 1.52 - r * 0.54)),
          b = r * 31 + t * 5.6
        const spread = (0.23 + sin(u * PI) * 1.64 + r * 1.16) * charge
        p.lerpVectors(a.o, a.p, u).addScaledVector(a.right, cos(b) * spread)
        p.y += sin(b) * spread + 0.77 * sin(u * PI)
        const l = (0.16 + r * 0.44) * charge
        put(flock, p, l, l, l, 0, ang + sin(b) * 0.45, sin(b) * 0.77)
      }
      for (let j = 0; j < 3; j++) {
        from.lerpVectors(a.o, a.p, max(0, fly - 0.46))
        to.lerpVectors(a.o, a.p, min(1, fly + 0.21))
        silk(j, from, to, charge * 0.45, 1.6, t * 6 + j * 2, 0.7 * j)
      }
    } else if (id === 4) {
      const rise = smooth(0.18, 1.22, t),
        drop = smooth(3.34, 3.62, t)
      const y = rise * (10 + 2 * smooth(1.3, 3, t)) - drop * 10
      for (let i = 0; i < 10; i++) {
        const angle = ang + (i * tau) / 10,
          r = (9 + rise * 1.5) * (1 - 0.37 * drop)
        p.copy(a.p)
        p.x += sin(angle) * r
        p.z += cos(angle) * r
        p.y += y + cos(i * 2.4 + t) * 0.92
        const l = rise * end
        put(church, p, l, l * (1 + 0.13 * sin(i * 3.4)), l, 0, angle, PI)
        for (let j = 0; j < 3; j++) {
          vec.copy(p)
          vec.y -= rise * (6 + j * 1.72)
          put(glass, vec, 0.61 * l, 1.39 * l, 0.48 * l, 0.19, angle + t, 0)
        }
      }
      for (let j = 0; j < 7; j++) {
        const angle = j * 2.4
        from
          .copy(a.p)
          .addScaledVector(a.right, cos(angle) * 7)
          .addScaledVector(a.f, 7 * sin(angle))
        to.copy(a.p)
          .addScaledVector(up, y + 7)
          .addScaledVector(a.right, cos(angle + 1) * 8)
          .addScaledVector(a.f, 8 * sin(angle + 1))
        silk(j, from, to, 0.83 * charge, 2.51, j + t * 1.82, j)
      }
    } else {
      // The lid and the fan of mirror feathers travel above the actual cross-street fold.
      const open = smooth(0.68, 2.32, t) * (1 - smooth(4.28, 4.45, t))
      const scale = charge * (0.89 + 0.15 * open)
      from.copy(a.p).addScaledVector(a.f, 8 + smooth(2.4, 4.4, t) * 8)
      from.y += 10 + 5 * anticipation - 6 * smooth(4.12, 4.41, t)
      from.y = max(from.y, a.o.y + 8.5 * anticipation)
      shared.openEye.value = max(0.012, open)
      put(eye, from, 8.8 * scale, 4.4 * scale, 1, 0, ang, 0)
      for (const s of [-1, 1]) {
        for (let j = 0; j < 24; j++) {
          const u = j / 23,
            w = (3.2 + sin(PI * u) * 5) * scale
          p.copy(from)
            .addScaledVector(a.right, s * (5.8 + u * 13) * scale)
            .addScaledVector(a.f, 1.25 + u * u * 4)
          p.y += scale * (1.64 + sin(u * 3.9) * 4.1 + u * u * 4.81) - 3.86 * (1 - open)
          put(
            glass,
            p,
            w * 0.48,
            w,
            w * 0.46,
            s * 0.16,
            ang + 0.31 * sin(t + j * 0.18),
            -s * (0.52 + u * 1.51 - open * 0.29),
          )
          if (j % 2 === 0) card(stars, p, 0.76 * scale, camera)
          p.y -= 4.7 + u * 3
          put(flock, p, 1.17 * scale, 0.82 * scale, 0.9 * scale, 0.14, ang, s * 0.41)
        }
        to.copy(from).addScaledVector(a.right, s * 17 * scale)
        to.y -= 13
        for (let i = 0; i < 3; i++) {
          p.copy(to).addScaledVector(a.f, i * 6 - 14)
          silk(i + (s === 1 ? 0 : 3), from, p, (1.27 - i * 0.19) * charge, 3.84, t + i + 2 * s, 0.2 * i)
        }
      }
    }
  }
  function update(city, m, camera, reduced) {
    for (const b of batches) b.count = 0
    now = city.time
    shared.time.value = now
    combustion.draw(now, reduced)
    hero.castLight.value.setScalar(0)
    light.intensity = 0
    const a = m.active
    if (!a) shared.envelope.value = 0
    if (a) evaluateAt(a, a.t, city, camera, reduced)
    for (const d of particles) {
      const age = now - d.start
      if (age < 0 || age > 1.62) continue
      p.copy(d.pos)
      p.x += d.vx * age * 2
      p.y += age * 0.92
      p.z += d.vz * age * 2
      card(dustCards, p, (d.big ? 2 : 1) * d.scale * (0.41 + sqrt(age)), camera, age / 1.62)
    }
    for (const b of batches) {
      b.visible = b.count > 0
      if (b.visible) b.instanceMatrix.needsUpdate = true
    }
  }
  function dispose() {
    for (const b of batches) {
      b.dispose()
      b.geometry.dispose()
      b.material.dispose()
    }
    combustion.dispose()
    atlas.dispose()
    scene.remove(light)
  }
  return { eruption: combustion.emit, dust, evaluateAt, update, dispose }
}
