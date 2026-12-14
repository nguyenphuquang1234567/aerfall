import {
  brocade,
  advection,
  pigments,
  plumage,
  curl,
  relief,
  profile,
  fault,
  canopy,
  cathedral,
  inferno,
} from './lacquer'
import * as T from 'three'
import { V, surface, TAU, rng } from '../mesh'
import { smooth, clamp } from '../combat'
import { waveRadius } from './duel'
import { warning } from './telegraph'
const { PI, sin, cos, abs, max, min, exp, sqrt } = Math
const glsl = `
 uniform vec3 heroView;uniform mat4 projectionMatrix;uniform sampler2D depthMap;uniform float time;uniform vec2 size;
 varying vec3 viewP;varying vec4 dye;varying vec2 st;varying float depth;varying vec3 localP;
 ${advection}
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yxz+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){
   vec2 ip=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(ip),hash(ip+vec2(1.,0.)),f.x),mix(hash(ip+vec2(0.,1.)),hash(ip+1.),f.x),f.y);
 }
 float fbm(vec2 p){return .56*noise(p)+.26*noise(p*2.07)+.13*noise(p*4.23)+.05*noise(p*8.87);}
 float line(float d,float w){return 1.-smoothstep(w,w+max(.002,fwidth(d)),abs(d));}
 void main(){
  float behind=10.8/max(.001,180.-texture2D(depthMap,gl_FragCoord.xy/size).r*179.94);
  float alpha=dye.w*smoothstep(0.,.098,behind-depth)*smoothstep(.36,1.3,depth);
  // Depth-aware cutaway keeps Liora's silhouette clear through foreground pipes.
  vec2 ndc=gl_FragCoord.xy/size*2.-1.;
  vec2 offset=ndc*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
  float distanceToHero=length(offset*vec2(1.,.69));
  float clear=smoothstep(.61,1.62,distanceToHero);
  alpha*=mix(.055+.945*clear,1.,smoothstep(.14,1.65,depth+heroView.z));
  if(alpha<.001)discard;
  float u=st.x,v=st.y,bell=max(0.,sin(3.14159265*u));
  vec3 c=dye.rgb;
  #if FORM==0
    float n=noise(vec2(u*14.-time*4.,v*2.));
    float fold=sin(u*13.+time*4.)*.07;
    float ridge=abs(v-.39-fold-.13*n);
    float stria=noise(vec2(6.*u-7.*time,v*67.+n*5.));
    alpha*=smoothstep(0.,.15,bell)*smoothstep(0.,.22,v)*(1.-smoothstep(.54,.97,v));
    c*=.52+stria*.61+line(ridge,.027)*2.46+line(v-.18,.014);
  #elif FORM==2
    // Prism faces and a moving band of engraved diamonds on each suspended key.
    float facet=fract(u*8.);
    float rim=line(facet-.5,.026)+line(v-.135,.009)+line(v-.87,.024);
    float inlay=line(abs(facet-.5)+abs(v-.35)*3.2-.31,.034);
    c*=.21+rim*.94+inlay*.74+.56*sin(floor(8.*u)*2.+1.4)*.35+.69*pow(max(.0001,1.-v),5.);
    c+=vec3(.37,.246,.15)*line(v-fract(time*.87),.014);
  #elif FORM==3
    float rib=abs(fract(u*9.)-.5);
    float valley=abs(v-.68+.13*cos(56.5487*u));
    float gold=line(rib-.5,.019)+line(valley,.012)+2.*line(v-.91,.017);
    alpha*=.29+gold*.51+.22*(1.-v); c=mix(vec3(.003,.085,.156),c,.24+v*.5);
    c+=gold*vec3(.99,.59,.21);
  #elif FORM==4
    vec3 p=normalize(localP+vec3(.00001));
    float curl=fbm(p.xy*3.7+p.z*2.07-time*.39);
    float detail=fbm(vec2(p.x+p.z,p.y)*8.+curl*7.+vec2(-.84,1.67)*time);
    vec2 ember=flow(vec2(p.x+p.z,p.y)*.68+curl*.21+vec2(.06,-.14)*time,time*.62);
    float cracks=pow(max(.001,1.-abs(detail-.43)*6.),5.);
    float hot=smoothstep(.35,.84,curl*.41+ember.x*.64+detail*.18);
    float horizon=1.-abs(dot(normalize(cross(dFdx(viewP),dFdy(viewP))+vec3(.000001)),normalize(viewP+vec3(.00001))));
    c=mix(vec3(.006,.001,.023),vec3(.53,.009,.021),hot);
    c+=vec3(1.7,.145,.012)*cracks*hot+.13*ember.y*vec3(1.,.04,.03);
    c+=vec3(4.2,1.43,.15)*smoothstep(.39,.89,horizon+.12*ember.x);
  ${pigments}
  #else
    float fold=1.-abs(v-.5)*2.;
    c*=.45+fold*.67+line(v-.5,.047)*.96;
  #endif
  #if FORM!=8
    float contact=(1.-smoothstep(.03,.34,behind-depth))*step(.001,behind-depth);
    c+=contact*min(vec3(1.72),.31*dye.rgb+vec3(.11,.042,.027));
  #endif
  gl_FragColor=vec4(clamp(c,vec3(0.),vec3(6.)),clamp(alpha,0.,1.));
 }`
const vertex = `
 attribute vec4 paint;uniform float time;
 varying vec3 viewP;varying vec4 dye;varying vec2 st;varying float depth;varying vec3 localP;
 void main(){
   vec3 p=position;
   #if FORM==4
    p*=1.+.022*sin(p.y*12.+time*2.)*cos(p.x*17.+time*4.);
   #endif
   #if FORM==7
     float a=uv.x*6.283185;
     float lip=1.625*uv.y-.93+.58*sin(uv.y*4.16-2.04);
     lip+=.31*uv.y*sin(11.*a+time*4.);
     p.xz*=1.+lip/max(.53,length(instanceMatrix[0].xyz));
     p.y*=.89+.16*sin(a*9.+time*5.)+.12*sin(a*22.-8.*time);
   #elif FORM==6
     p.z+=.064*uv.x*uv.x*sin(6.*uv.x+time*6.);
   #elif FORM==8
     p.xz*=.92+.11*cos(time*4.+uv.y*8.);
   #elif FORM==13
     p.x+=uv.y*(.053*sin(uv.y*16.+time*11.)+.043*sin(uv.x*7.+time*8.));
   #endif
   vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   viewP=mv.xyz;depth=-mv.z;st=uv;dye=paint;localP=p;
 }`
const gold = [1.94, 0.89, 0.19],
  ivory = [2.43, 1.85, 0.84],
  rose = [1.78, 0.079, 0.124],
  wine = [0.54, 0.018, 0.08],
  ice = [0.21, 1.14, 1.85],
  jade = [0.044, 1.71, 1.26],
  sun = [2.87, 0.33, 0.041],
  violet = [0.63, 0.25, 1.53]
const arch = (w, span = TAU) =>
  surface(88, 9, (u, v) => {
    const a = (u - 0.5) * span,
      r = 1 - (span < TAU ? sin(PI * u) : 1) * v * w
    return [r * sin(a), 0.099 * sin(v * PI) + 0.046 * cos(a * 5), r * cos(a)]
  })
function plume(u, v) {
  const a = (u - 0.5) * TAU,
    r = sin(PI * v) * 0.14
  return [r * cos(a), v, r * sin(a)]
}
function wing(u, v) {
  const w = sin(PI * u) ** 0.76
  return [w * (v - 0.5) * 0.69, u - 0.5, w * (0.21 - 0.13 * abs(2 * v - 1))]
}
function sphere(u, v) {
  const a = u * TAU,
    r = sin(PI * v)
  return [r * cos(a), cos(PI * v), r * sin(a)]
}
function arcLine(u, v) {
  const a = 1.3 * u + v * 0.06,
    r = (0.27 + 0.53 * u) * u
  return [r * sin(a), u - 0.27 * u * u + sin(PI * u) * (v - 0.5) * 0.12, r * cos(a)]
}
function filament(u, v) {
  const a = TAU * u,
    r = 1 + (0.12 + 0.04 * sin(8 * a)) * v
  return [sin(a) * r, 0.053 * sin(3 * a) + 0.046 * v, r * cos(a)]
}
function string(u, v) {
  return [(v - 0.5) * sin(PI * u), 0.056 * sin(PI * 6 * u) + 0.17 * sin(PI * v), u - 0.5]
}
export function overture(effects, scene, pipe) {
  const touch = matchMedia('(pointer:coarse)').matches
  const cloth = { value: brocade(touch) }
  const mark = warning(scene),
    pools = [],
    clock = { value: 0 },
    tmp = new T.Object3D()
  const random = rng(178),
    seeds = Array.from({ length: 172 }, () => [random(), random(), random(), random()])
  function pool(name, geo, count, form, solid = false) {
    const data = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute('paint', data)
    const material = new T.ShaderMaterial({
      defines: { FORM: form },
      uniforms: { cloth, time: clock, heroView: pipe.heroView, depthMap: pipe.depth, size: pipe.size },
      vertexShader: vertex,
      fragmentShader: glsl,
      depthTest: false,
      depthWrite: false,
      side: form === 4 ? T.FrontSide : T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      blending: solid ? T.NormalBlending : T.AdditiveBlending,
    })
    const batch = new T.InstancedMesh(geo, material, count)
    batch.name = 'RiftFX.' + name
    batch.renderOrder = form === 8 ? 0 : solid ? 1 : 2
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.frustumCulled = false
    batch.count = 0
    batch.visible = false
    effects.add(batch)
    pools.push(batch)
    return (x, y, z, sx, sy, sz, yaw, tilt, bank, color, alpha) => {
      if (!(alpha > 0.002) || batch.count >= count) return
      tmp.position.set(x, y, z)
      tmp.rotation.set(tilt, yaw, bank, 'YXZ')
      tmp.scale.set(sx, sy, sz)
      tmp.updateMatrix()
      batch.setMatrixAt(batch.count, tmp.matrix)
      data.setXYZW(batch.count++, ...color, alpha)
    }
  }
  const slice = pool('Silk', arch(0.47, 2.82), 9, 0)
  const wave = pool('Curl', surface(144, 20, curl), 4, 7, true)
  const thread = pool('Wire', surface(62, 6, string), 21, 0)
  const ring = pool('Coronet', surface(104, 8, filament), 20, 0)
  const shard = pool('Porcelain', surface(4, 4, wing), 310, 5)
  const spark = pool('Harmonics', surface(8, 3, plume), 140, 5)
  const key = pool(
    'Key',
    profile(
      [
        [0.001, 0],
        [0.26, 0.086],
        [0.42, 0.147],
        [0.38, 0.19],
        [0.45, 0.205],
        [0.48, 0.24],
        [0.32, 0.32],
        [0.24, 0.48],
        [0.19, 0.58],
        [0.24, 0.63],
        [0.25, 0.7],
        [0.18, 0.78],
        [0.06, 0.81],
        [0.019, 0.98],
        [0.001, 1],
      ],
      12,
    ),
    6,
    2,
    true,
  )
  const bell = pool(
    'Belfry',
    profile(
      [
        [0, 0.001],
        [0.25, 0.103],
        [0.26, 0.21],
        [0.17, 0.24],
        [0.14, 0.31],
        [0.36, 0.31],
        [0.87, 0.18],
        [1, 0.21],
        [0.94, 0.26],
        [0.81, 0.29],
        [0.67, 0.39],
        [0.57, 0.59],
        [0.49, 0.7],
        [0.31, 0.77],
        [0.21, 0.79],
        [0.23, 0.83],
        [0.15, 0.89],
        [0.07, 0.96],
        [0, 1],
      ],
      24,
    ),
    32,
    9,
    true,
  )
  const lancet = pool('Lancet', surface(10, 22, cathedral), 56, 12, true)
  const feather = pool('Quill', surface(17, 7, plumage), 142, 6, true)
  const dust = pool('Silt', surface(14, 8, relief), 60, 8, true)
  const scar = pool('Fault', surface(45, 6, fault), 74, 11, true)
  const flare = pool('Fire', surface(11, 17, inferno), 44, 13, true)
  const ink = pool('Scarlet', arch(0.48, 2.88), 5, 10, true)
  const shield = pool('Canopy', surface(108, 17, canopy), 3, 3)
  const branch = pool('Stem', surface(26, 6, arcLine), 42, 0)
  const orb = pool('Sun', surface(108, 62, sphere), 1, 4, true)
  const lantern = new T.PointLight(0xff9b44, 0, 12, 1.55)
  if (!touch) scene.add(lantern)
  function burst(x, y, z, t, c, n, range = 3, h = 1) {
    if (t < 0 || t > 0.96) return
    for (let i = 0; i < n; i += touch ? 2 : 1) {
      const [a, b, d, k] = seeds[i],
        u = t / (0.48 + 0.46 * k)
      if (u > 1) continue
      const angle = TAU * a,
        w = 0.83 * (1 - (1 - u) ** 3) * range * (0.28 + b)
      const size = (0.079 + 0.22 * d) * (1 - u * u)
      shard(
        x + sin(angle) * w,
        y + u * (1 - u) * h * (1 + 6 * d),
        z + cos(angle) * w,
        size,
        size * (1.5 + k * 3.4),
        size,
        angle,
        t * 12 + d,
        u * 6 + k,
        i % 3 ? c : ivory,
        1 - u ** 3,
      )
    }
  }
  // A fan paints a swept ruled surface between the pin and the outer edge.
  // Retain previous poses even during the hold, so the tail catches the downbeat.
  function trail() {
    const geo = surface(16, 7, () => [0, 0, 0])
    const emit = pool('Sweep', geo, 1, 10, true)
    const pos = geo.attributes.position
    pos.setUsage(T.DynamicDrawUsage)
    const history = Array.from({ length: 17 }, () => ({ t: 0, a: new V(), b: new V() }))
    let last = -1,
      previous = null
    return (fan, cast, t, level, color) => {
      if (cast !== previous || last > t || t - last > 0.11) {
        for (let j = 0; j < 17; j++) {
          const r = history[j]
          r.t = t
          r.b.copy(fan.socket)
          r.a.copy(fan.pin)
        }
        previous = cast
      } else if (last !== t) {
        for (let k = 16; k > 0; k--) {
          const h = history[k],
            p = history[k - 1]
          h.a.copy(p.a)
          h.b.copy(p.b)
          h.t = p.t
        }
        history[0].a.copy(fan.pin)
        history[0].b.copy(fan.socket)
        history[0].t = t
      }
      last = t
      if (!cast || level < 0.01) return
      for (let j = 0; j < 17; j++) {
        const h = history[16 - j],
          w = smooth(0, 0.208, t - h.t)
        for (let k = 0; k < 8; k++) {
          const v = 0.067 + 0.51 * w + (((1 - w) * k) / 7) * 0.933
          pos.setXYZ(
            j * 8 + k,
            h.a.x + (h.b.x - h.a.x) * v,
            h.a.y + (h.b.y - h.a.y) * v,
            h.a.z + (h.b.z - h.a.z) * v,
          )
        }
      }
      pos.needsUpdate = true
      emit(0, 0, 0, 1, 1, 1, 0, 0, 0, color, level)
    }
  }
  const trails = [trail(), trail()]
  function smoke(x, z, t, radius, count, color, height) {
    if (t < 0 || t > 1.4) return
    for (let i = 0; i < count; i += touch ? 2 : 1) {
      const seed = seeds[i + 67],
        u = clamp((t - 0.072 * seed[2]) / (0.68 + seed[1] * 0.68))
      if (u <= 0 || u >= 1) continue
      const a = ((i + 0.34 * seed[0]) * TAU) / count,
        r = (0.26 + 0.76 * seed[0]) * radius * (1 - (1 - u) ** 4)
      const size = height * (0.38 + 0.72 * seed[3]) * (0.41 + u)
      dust(
        x + sin(a) * r,
        0.012 + u * 0.35,
        z + cos(a) * r,
        size * 1.66,
        size * 0.77,
        size,
        a,
        0.16,
        0.2,
        color,
        sin(PI * Math.sqrt(u)) * 0.59,
      )
    }
  }
  function fracture(x, z, t, n, radius, color) {
    const age = smooth(0.01, 0.135, t),
      fade = 1 - smooth(0.33, 1.21, t)
    if (age <= 0 || fade <= 0) return
    for (let i = 0; i < n; i++) {
      const v = ((i + seeds[i][2] * 0.44) * TAU) / n
      scar(
        x,
        0.015,
        z,
        0.9 + seeds[i][1],
        1,
        age * (0.52 + 0.73 * seeds[i][3]) * radius,
        v,
        0,
        0,
        color,
        fade * 0.87,
      )
    }
  }
  function wake(x, z, r, h, c, o, t, y = 0.024) {
    if (r > 1.45) wave(x, y, z, r, h, r, t * 0.29, 0, 0, c, o)
    ring(x, y + 0.07, z, r * 0.94, 1, r * 0.94, t * 0.41, 0, 0, c, o * 0.59)
  }
  function light(x, y, z, intensity, c) {
    if (touch || intensity <= lantern.intensity) return
    lantern.position.set(x, y, z)
    lantern.color.setRGB(...c)
    lantern.intensity = intensity
  }
  function animate(g, ilyra) {
    const f = g.field,
      a = f.cast,
      t = a?.t ?? f.clock
    // Dust, suspended maple seeds and drifting gilt flakes share one draw call.
    for (let i = 0; i < 62; i++) {
      const [x, y, z, w] = seeds[i],
        q = f.clock,
        s = 0.029 + 0.066 * w
      shard(
        (x - 0.5) * 22 + 0.59 * sin(q + x * 24),
        8 * ((y + q * (0.048 + w * 0.029)) % 1) - 0.4,
        (z - 0.5) * 22,
        s,
        s * 1.48,
        s,
        q + x,
        q * 1.6 - 3 * y,
        q * 1.2 + w * 4,
        i % 3 ? gold : rose,
        0.75,
      )
    }
    if (f.state === 'intro') {
      const v = f.intro - 5.46
      burst(0, 1, 0, v, gold, 70, 3.3, 1.1)
      if (v > -0.29 && v < 1.14)
        wake(0, 0, 1 + max(0, v) * 10, 1.79, gold, 0.62 * (1 - smooth(0.13, 1.14, v)), v)
      light(0, 1.77, 1, 3.4 * exp(-abs(v) * 4), gold)
    }
    if (f.flightPlan) {
      const p = f.flightPlan,
        q = p.t
      const x = p.x - f.ox,
        z = p.z - f.oz
      wake(x, z, 0.3 + q * 2.3, 0.56, rose, 1 - smooth(0.12, 0.6, q), q)
      burst(x, 0.06, z, q - 0.11, rose, 27, 1.7, 0.59)
      burst(0, 0.065, 0, q - 0.75, ivory, 16, 1.72, 0.68)
    }
    if (!a) return
    const m = a.id,
      Y = a.yaw,
      c = cos(Y),
      s = sin(Y),
      X = a.x - f.ox,
      Z = a.z - f.oz
    for (let i = 0; i < a.beats.length; i++) {
      const age = t - a.beats[i]
      if (age < -0.12 || age > 0.54) continue
      const p = a.spots[i]
      const x = m === 'keys' && p ? p.x - f.ox : X,
        z = m === 'keys' && p ? p.z - f.oz : Z
      pipe.focusImpact(x, 0.67, z, age, a.ultimate ? 1.12 : 0.59, m === 'eclipse')
      light(
        x,
        1.69,
        z,
        (a.ultimate ? 15 : 5) * exp(-abs(age) * 6),
        m === 'surge' ? ice : m === 'eclipse' ? sun : gold,
      )
    }
    if (m === 'reprise') {
      for (let i = 0; i < 2; i++) {
        const d = t - a.beats[i],
          k = i ? -1 : 1
        if (d < -0.41 || d > 0.85) continue
        const u = smooth(-0.222, 0.024, d),
          fade = 1 - smooth(0.044, 0.53, d),
          yaw = Y + k * (0.44 + 1.41 * (u - 1) + 0.25 * d)
        // A pleated fan unfurls along the swing. Each quill leads into the
        // next, then detaches after impact and falls under gravity.
        const radius = 0.59 + 4.19 * u
        ink(0, 0.89, 0, radius, 1.38, radius, yaw, 0.084, k * 0.147, rose, fade * u)
        slice(
          0,
          1.024,
          0,
          radius * 0.98,
          0.57,
          radius * 0.98,
          yaw + 0.065 * k,
          0.065,
          k * 0.14,
          gold,
          fade * u * 0.26,
        )
        for (let j = 0; j < 22; j++) {
          const h = j / 21,
            b = d + 0.29 - h * 0.22,
            r = smooth(0.0, 0.168, b),
            curl = smooth(0.26, 0.78, b)
          const v = Y + k * (0.44 + (h - 0.5) * 2.76 + 0.34 * curl)
          const dist = 1.1 + 1.93 * r + 1.22 * curl,
            size = 0.27 + 0.73 * r
          const lift = 0.65 + 0.71 * sin(PI * h) + 0.59 * cos(h * 7.1)
          feather(
            sin(v) * dist,
            0.21 + lift * r - 0.48 * curl,
            cos(v) * dist,
            0.82 * size,
            (1.62 + 0.37 * sin(j * 4)) * size,
            0.66,
            v,
            1.12 + 0.7 * curl,
            -k * 0.41,
            j % 3 === 0 ? gold : rose,
            r * (1 - smooth(0.33, 0.87, b)),
          )
        }
        burst(s * 3.12, 0.46, c * 3.12, d, rose, 36, 2.79, 0.74)
        smoke(s * 3.2, c * 3.2, d, 2.04, 9, wine, 0.54)
      }
    }
    if (m === 'strings' || m === 'cathedral') {
      const great = m === 'cathedral'
      for (let i = 0; i < a.beats.length; i++) {
        const age = t - a.beats[i],
          duration = i === 0 ? (great ? 2.6 : 1.21) : great ? 1.35 : 0.91
        if (age < -duration || age > 1.19) continue
        const tension = smooth(-duration, -0.09, age),
          release = smooth(-0.096, 0.054, age),
          fade = 1 - smooth(0.055, 0.56, age)
        const yaw = Y + (!great && i ? PI / 2 : 0),
          ax = cos(yaw),
          az = -sin(yaw)
        const count = great ? 3 : 1
        for (let j = -count; j <= count; j++) {
          const off = j * (great ? 5 : 4.6) + (great && i === 1 ? 2.5 : 0)
          const x = X + ax * off,
            z = Z + az * off
          const lateral = (x + f.ox) * ax + (z + f.oz) * az
          if (abs(lateral) > 14.39) continue
          const along = (x + f.ox) * sin(yaw) + (z + f.oz) * cos(yaw)
          const xx = x - sin(yaw) * along,
            zz = z - cos(yaw) * along
          const width = sqrt(max(0.01, 14.1 ** 2 - lateral ** 2))
          if (!great) {
            // The tuning strings bend toward one another, collide at the marked
            // centreline and send a serrated crack down the marble.
            for (let l = -1; l <= 1; l++) {
              const dx = l * 1.04 * (1 - release),
                rise = tension * (1 - release)
              thread(
                xx + ax * dx,
                0.13 + rise * (0.93 + l * 0.59),
                zz + az * dx,
                0.071 + 0.26 * release,
                0.42,
                width * 2,
                yaw,
                0,
                t * 0.58 + l * 0.74,
                l === 0 ? ivory : rose,
                tension * fade * (l ? 0.37 : 0.62),
              )
            }
            const r = smooth(-0.2, 0.08, age)
            for (let k = 0; k < 10; k++) {
              const delta = 2 * width * (k / 10 - 0.45)
              const px = xx + delta * sin(yaw),
                pz = zz + delta * cos(yaw)
              for (let side = -1; side <= 1; side += 2) {
                const offset = side * 0.95 * (1 - r),
                  h = (0.75 + sin(k * 0.86) * 0.36) * tension
                feather(
                  px + ax * offset,
                  0.09,
                  pz + az * offset,
                  0.53,
                  (0.69 + r * 2.43) * h,
                  1.13,
                  yaw + 0.46 * side,
                  0.36,
                  -side * (0.61 + 0.19 * r),
                  side > 0 ? violet : rose,
                  tension * fade * 0.89,
                )
              }
            }
            if (age >= 0) {
              scar(
                xx - sin(yaw) * width,
                0.032,
                zz - cos(yaw) * width,
                2,
                1,
                width * 2,
                yaw,
                0,
                0,
                rose,
                1 - smooth(0.12, 0.96, age),
              )
              const end = width * smooth(-0.01, 0.29, age)
              for (let k = -1; k <= 1; k += 2)
                light(xx + k * end * sin(yaw), 1, zz + k * end * cos(yaw), fade * 7, rose)
            }
          } else {
            // Monumental paired lancets continue the opera house vertically.
            // Suspended bells hang clear of the stage until the actual toll.
            const descent = smooth(-0.41, 0.002, age)
            const veil = smooth(-duration, -duration + 0.31, age) * (1 - smooth(0.14, 0.78, age))
            const height = 3.43 + 1.27 * sin(j * 2.7) + 1.06 * (1 - tension)
            for (let l = -1; l <= 1; l += 2) {
              const offset = 1.28 * l
              thread(
                xx + ax * offset,
                0.14,
                zz + az * offset,
                0.081,
                0.52,
                width * 2,
                yaw,
                0,
                0,
                gold,
                0.68 * veil,
              )
            }
            for (let k = -2; k <= 2; k++) {
              const v = k * 5.22
              if (abs(v) > width) continue
              const px = xx + sin(yaw) * v,
                pz = zz + cos(yaw) * v
              const h = height + 0.63 * sin(k + j + 2 * t)
              const base = (1 - descent) * h
              const w = 0.68 + 0.29 * tension + 0.14 * descent
              bell(
                px,
                base,
                pz,
                w,
                2.21 * w,
                w,
                yaw + 0.2 * t,
                0,
                0.16 * sin(3 * t + j + k) * (1 - descent),
                gold,
                veil * 0.96,
              )
              // The apse at the far edge is taller. Keep the player's feet visible.
              const scale = 2.68 + 2.63 * (0.5 + 0.5 * sin(k * 11.6 + j * 1.57))
              for (let side = -1; side <= 1; side += 2) {
                const radius = 0.83 + descent * 0.3
                const x0 = px + ax * side * radius,
                  z0 = pz + az * side * radius
                lancet(
                  x0,
                  base + 0.41,
                  z0,
                  1.7,
                  scale + 3 * descent,
                  1,
                  yaw + side * 0.81,
                  -0.054,
                  -side * 0.104,
                  k % 2 === 0 ? violet : rose,
                  veil * 0.88,
                )
              }
              if (age > -0.057) {
                const plume = sin(PI * clamp((age + 0.057) / 0.61))
                spark(px, 0.04, pz, 1.76, plume * 6.8, 1.76, yaw, 0, 0.09 * sin(k), ivory, plume * 0.66)
                const b = 1 - smooth(0.047, 0.92, age)
                const t0 = 1.19 * (1 - b)
                for (let l = 0; l < 4; l++) {
                  const a0 = l * 1.571 + t0,
                    r = 0.33 + t0 * 0.74
                  feather(
                    px + r * sin(a0),
                    0.08,
                    pz + r * cos(a0),
                    0.79,
                    2.66 * b,
                    0.71,
                    a0,
                    t0,
                    0.32,
                    l % 2 ? rose : gold,
                    b * 0.94,
                  )
                }
              }
            }
            if (age >= 0) {
              const power = 1 - smooth(0.16, 1.16, age)
              scar(
                xx - sin(yaw) * width,
                0.03,
                zz - cos(yaw) * width,
                2.51,
                1,
                2 * width,
                yaw,
                0,
                0,
                gold,
                power,
              )
              smoke(xx, zz, age, 3, 5, gold, 1.83)
            }
          }
          if (age >= 0)
            for (let k = -2; k <= 2; k++) {
              const d = width * k * 0.39
              burst(
                xx + d * sin(yaw),
                0.048,
                zz + d * cos(yaw),
                age,
                great ? gold : violet,
                7,
                1.56,
                great ? 2 : 0.8,
              )
            }
        }
      }
    }
    if (m === 'keys') {
      for (let i = 0; i < a.spots.length; i++) {
        const p = a.spots[i],
          d = t - a.beats[i]
        if (d > 1.29) continue
        const u = smooth(-0.28, 0.008, d),
          fade = 1 - smooth(0.058, 0.54, d),
          lock = smooth(-0.98, -0.65, d)
        const x = p.x - f.ox,
          z = p.z - f.oz,
          high = 4.91 * (1 - u),
          w = 0.96 + u * 0.46
        // A hinged violet chrysalis closes around the descending cut-glass key.
        key(x, high, z, w, 4.2, w, Y + t * 1.35, 0, 0, ivory, fade * lock)
        for (let k = 0; k < 9; k++) {
          const theta = (TAU * k) / 9 + t * 1.31,
            r = 0.55 + 0.63 * (1 - u)
          const qx = x + r * sin(theta),
            qz = z + r * cos(theta)
          feather(
            qx,
            high + 0.49,
            qz,
            1.03,
            1.96 + 0.26 * sin(k * 5),
            1.62,
            theta,
            0.58 - 0.97 * u,
            0,
            violet,
            fade * lock,
          )
          if (k % 3 === 0)
            thread(qx, high * 0.5, qz, 0.11, 0.34, high, theta, PI * 0.5, 0, ivory, fade * lock * 0.73)
        }
        for (let j = 0; j < 12; j++) {
          const v = (j * TAU) / 12 - i,
            burstAge = clamp((d + 0.058) / 0.85),
            l = sin(PI * sqrt(burstAge)),
            r = 1.1 + 0.97 * burstAge
          if (l > 0)
            feather(
              x + sin(v) * r,
              0.02,
              z + cos(v) * r,
              1.22,
              l * (1.72 + 1.36 * seeds[j][1]),
              0.86,
              v,
              0.23 + burstAge,
              0.17,
              j % 3 ? violet : gold,
              l,
            )
        }
        fracture(x, z, d, 9, 2.48, violet)
        smoke(x, z, d, 2.24, 10, violet, 1.13)
        burst(x, 0.09, z, d, ivory, 31, 2.3, 1.16)
      }
    }
    if (m === 'surge') {
      const d = t - a.beats[0],
        r = max(0.44, waveRadius(a)),
        fade = 1 - smooth(2.21, 2.56, d)
      if (d < 0)
        for (let i = 0; i < 22; i++) {
          const v = (i * TAU) / 22 + 1.07 * t,
            q = 0.63 + -d * (3.92 + seeds[i][0] * 2.6)
          feather(
            q * sin(v),
            0.094,
            q * cos(v),
            0.89,
            1.71 + 0.44 * sin(v * 3),
            1.06,
            v + 1.45,
            0.61 + t * 0.58,
            0,
            ice,
            smooth(-1.21, -0.52, d),
          )
        }
      if (d > -0.04) {
        wave(0, -0.14, 0, r, 2.23, r, t * 0.29, 0, 0, ice, fade * 0.91)
        wave(0, -0.09, 0, r * 0.91, 1.08, r * 0.91, -t * 0.27, 0, 0, jade, fade * 0.6)
        for (let j = 0; j < 32; j++) {
          const v = (j * TAU) / 32,
            h = 1.1 + 0.64 * sin(4 * v + t * 7)
          const x = r * sin(v),
            z = r * cos(v)
          branch(x, 0.31, z, 0.86, h * 1.62, 1.16, v - t * 0.44, 0.43, 0.08, ivory, 0.67 * fade)
          if (j % 2 === 0) feather(x, 0.41, z, 1.11, h * 1.66, 1.1, v, 0.72, 1.07, ice, 0.86 * fade)
        }
        burst(0, 0.16, 0, d, jade, 37, 3, 0.81)
        smoke(0, 0, d, r, 17, ice, 0.96)
      }
    }
    if (m === 'eclipse') {
      const d = t - a.beats[0],
        u = smooth(0.09, 3.6, t),
        plunge = smooth(-0.61, 0.038, d)
      const r = 0.22 + u * 3.46,
        high = 4.23 + u * 4.37 - plunge * 9.7
      const fade = 1 - smooth(-0.089, 0.21, d)
      if (d < 0.31) {
        orb(0, high, 0, r, r, r, t * 0.22, -0.23, 0, rose, fade)
        // Two wings grow out of the eclipsed core. The primaries fold
        // inward on the last upbeat and shatter into a crown at release.
        const span = smooth(0.31, 1.94, t) * (1 - smooth(-0.83, -0.24, d))
        const face = Y
        const fold = 1 - smooth(-1.07, -0.91, d) + smooth(-0.91, -0.31, d)
        const wing = sin(t * 2.13) * 0.15
        for (let k = 0; k < 2; k++) {
          const s = k === 0 ? -1 : 1
          for (let j = 0; j < 25; j++) {
            const f = j / 24,
              dist = span * (r * 0.69 + 1.86 * sin(PI * f))
            const x = dist * s * cos(face),
              z = -dist * s * sin(face)
            const length = span * (3.82 + 2.8 * (1 - f) + 1.16 * sin(j * 1.86) + 0.31 * sin(j + t * 3.2))
            const angle =
              (1.06 + f * 1.42 + wing * cos(3 * f) + 0.097 * sin(7 * f + t * 3.1) + (1 - fold) * 0.29) * s
            feather(
              x,
              high + 0.27 * r - 1.64 * f,
              z,
              span * (1.55 + 0.79 * f),
              length,
              1.43 * span,
              face,
              -0.13 - f * 0.3 + 0.14 * sin(1.67 * j + t),
              -angle,
              j < 3 ? gold : j % 3 ? sun : rose,
              span * fade,
            )
          }
        }
        for (let j = 0; j < 18; j++) {
          const v = (j * TAU) / 18 + t * 0.28
          const w = r * (0.88 + 0.12 * cos(j * 3 + t))
          flare(
            w * sin(v),
            high - r * 0.46,
            w * cos(v),
            0.83 * r,
            r * (1.11 + 0.53 * seeds[j][0]),
            r * 0.51,
            v,
            0.25 + 0.48 * u,
            0.29 * sin(j + t),
            sun,
            fade * 0.44,
          )
        }
        // Only a thin sliver of the accretion disk is white hot.
        ring(0, high, 0, r * 1.17, r, r * 1.17, face, 0.095, 0.34, gold, fade * 0.64)
        light(0, high, 0, u * 26 * fade, sun)
      }
      for (const p of a.spots) {
        const x = p.x - f.ox,
          z = p.z - f.oz
        const grow = smooth(0.16, 1.25, t) * (1 - smooth(0.77, 1.6, d))
        shield(x, 0, z, 2.38 * grow, 3.24 * grow, 2.38 * grow, t * 0.19, 0, 0, jade, 0.57 * grow)
        for (let i = 0; i < 9; i++) {
          const v = (i * TAU) / 9 + t * 0.19
          const w = 2.33 * grow
          spark(
            x + sin(v) * w,
            0.12,
            z + cos(v) * w,
            0.17,
            2.29 * grow,
            0.17,
            v,
            -0.04,
            0,
            jade,
            grow * 0.7,
          )
        }
        ring(x, 0.21, z, 2.26, 1, 2.26, t, 0, 0, jade, grow)
        if (d >= 0) burst(x, 2.31, z, d, jade, 27, 1.91, 0.69)
      }
      if (d >= 0) {
        const rad = 1 + 16 * (1 - exp(-d * 3)),
          tail = 1 - smooth(0.22, 1.98, d)
        const bloom = smooth(0, 0.28, d) * (1 - smooth(0.52, 1.72, d))
        const reach = 1 + 6.4 * smooth(-0.17, 0.61, d)
        for (let i = 0; i < 22; i++) {
          const v = (i * TAU) / 22
          const h = bloom * (4.9 + 5.21 * seeds[i][1]),
            r = rad * (0.68 + 0.24 * seeds[i][0])
          flare(r * sin(v), 0.09, r * cos(v), 4.7, h, 4.4, v, 0.39, 0.11, i % 3 ? sun : gold, tail * 0.93)
          feather(
            reach * 0.29 * sin(v),
            0.05,
            reach * 0.29 * cos(v),
            bloom * 3.6,
            reach * bloom * 1.58,
            2.41,
            v,
            0.43 + 0.99 * smooth(0.04, 0.79, d),
            -0.096,
            i % 3 ? rose : gold,
            tail,
          )
        }
        fracture(0, 0, d, 24, 12.7, sun)
        smoke(0, 0, d, rad * 0.74, 24, wine, 2.74)
        if (d > 0.34) smoke(0, 0, d - 0.34, rad * 0.59, 19, rose, 1.5)
        burst(0, 0.61, 0, d, sun, 158, 12, 3.6)
        wake(0, 0, rad, 2.6, gold, tail * 0.38, t)
      }
    }
  }
  return (g, ilyra, reverse, reduced) => {
    for (const b of pools) b.count = 0
    clock.value = g.field.clock
    lantern.intensity = 0
    const active = !reverse && g.action?.id !== 'r'
    mark(g.field, active)
    const f = g.field,
      cast = active ? f.cast : null
    let wind = 0,
      charge = 0
    if (cast)
      for (let i = 0; i < cast.beats.length; i++) {
        const age = cast.t - cast.beats[i]
        wind = max(wind, smooth(-0.31, -0.087, age) * (1 - smooth(0.055, 0.36, age)))
        charge = max(charge, smooth(-0.86, -0.17, age) * (1 - smooth(-0.102, 0.011, age)))
      }
    const hue =
      cast?.id === 'keys' ? violet : cast?.id === 'surge' ? ice : cast?.id === 'reprise' ? rose : gold
    for (let j = 0; j < 2; j++) {
      const hand = ilyra.limbs[j].fan
      trails[j](hand, cast, f.clock, wind * (reduced ? 0.34 : 0.96), hue)
      if (charge > 0.01) {
        const p = hand.socket
        for (let k = 0; k < 10; k++) {
          const u = (f.clock * 1.7 + seeds[k][0]) % 1,
            theta = k * 2.4 + u * 3.4 + j * PI
          const r = 0.053 + (0.73 + 0.49 * seeds[k][1]) * u * u * charge
          feather(
            p.x + sin(theta) * r,
            p.y + (0.5 - seeds[k][2]) * r,
            p.z + cos(theta) * r,
            0.15,
            0.29 * (1 - u),
            0.094,
            theta,
            0.44,
            1.13,
            hue,
            charge * (1 - u * u),
          )
        }
        light(p.x, p.y, p.z, 0.81 * charge, hue)
      }
    }
    if (active) animate(g, ilyra)
    for (const b of pools) {
      b.visible = b.count > 0
      if (!b.visible) continue
      b.instanceMatrix.needsUpdate = b.geometry.attributes.paint.needsUpdate = true
    }
  }
}
