import { makeThunder } from './skyweaver/fx.js'
import { glassFX } from './zephyr/fx.js'
import { undertowFX } from './undertow/fx.js'
import { spearFX } from './skymeasure/fx.js'
import { lunarFX } from './lunarch/fx.js'
import { fulmenFX } from './fulmen/fx.js'
import { velaFX } from './vela/fx.js'
import { kasaneFX } from './kasane/fx.js'
import { makeStaffFX } from './aporia/effects.js'
import { impactInk } from './shrineStrike'
import { gateWarp, gateInk, forkWarp, forkInk } from './thunderShrine'
import { cutVertex, cutInk } from './yozoraStrikes'
import { makeYozoraFX, foxFire } from './yozoraFX'
import { yokaiInk, yokaiWarp } from './yozoraShader'
import { makeCinderFX, ember } from './cinderFX'
import { cinderShader } from './cinderShader'
import { makeViridiaFX, venom } from './viridiaFX'
import { viridiaShader } from './viridiaShader'
import { makeVesperFX, iris } from './vesperFX'
import { flutterVertex, vesperShader } from './vesperShader'
import { waterShader } from './waterShader'
import { makeTideFX, ocean } from './tideFX'
import { makeNightFX, violet } from './nightFX'
import * as T from 'three'
import { mesh, surface, V, TAU, sin, cos, rng } from './mesh'
import { moves, smooth, clamp, lerp } from './combat'

const ice = [0x15148d, 0x286aff, 0x72feff],
  wind = [0x064076, 0x00c7bd, 0xbaffda],
  fire = [0xab102a, 0xff5b11, 0xffe780],
  gold = [0xb44014, 0xffb330, 0xffffcb]
const vertex = `
#if MODE == 94
 attribute vec4 originAge, strikeData;
#endif
#ifdef FOX_SPINE
 uniform mat4 chestPose;
#endif
#if MODE == 93
 uniform float tailCenter;
 attribute vec4 tailBend;
#endif
#if MODE == 91 || MODE == 96 || MODE == 99
 attribute vec3 color;
 varying vec3 coatTint;
#endif
uniform float phase, heat;
varying vec2 v; varying vec3 n; varying vec3 localP; varying float seed;
void main(){
 #if MODE == 91 || MODE == 96 || MODE == 99
  coatTint=color;
 #endif
 v=uv;localP=position;vec4 p=vec4(position,1.);vec3 norm=normal;
 seed=.32;
 #ifdef USE_INSTANCING
  seed=fract(float(gl_InstanceID)*.75489);
  ${flutterVertex}
  ${yokaiWarp}
  ${cutVertex}
  ${gateWarp}
  ${forkWarp}
  p=instanceMatrix*p;norm=mat3(instanceMatrix)*norm;
 #endif
 n=normalMatrix*norm;
 gl_Position=projectionMatrix*modelViewMatrix*p;
}`
const fragment = `
#if MODE == 91 || MODE == 96 || MODE == 99
 varying vec3 coatTint;
#endif
uniform sampler2D swordMap;uniform sampler2D depthMap; uniform vec2 size;
uniform float clock,opacity,phase,heat;
uniform vec3 shade,body,edge;
varying vec2 v; varying vec3 n; varying vec3 localP; varying float seed;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float linearD(float d){return .06*180./max(.0001,180.-d*(180.-.06));}
void main(){
 float sceneZ=linearD(texture2D(depthMap,gl_FragCoord.xy/size).x);
 float gap=sceneZ-linearD(gl_FragCoord.z);if(gap<-.003)discard;
 float contact=1.-smoothstep(.005,.18,gap);
 vec3 normal=normalize(n+vec3(.00001));
 float u=v.x,y=v.y;
 float a=1.;vec3 col;
 #if MODE == 0
  // Wind shear. The outside edge stays solid while the inside splits into strands.
  float curl=sin(12.*u+clock*8.)*.054+noise(vec2(6.*u-clock*3.,y*6.))*.16;
  float bands=noise(vec2(7.*u-clock*5.,36.*(y+curl)))+.3*noise(vec2(21.*u-clock*6.,94.*y));
  float f=y+.20*bands+.34*curl;
  float luminous=smoothstep(.69,.93,f);
  col=mix(shade,body,smoothstep(.15,.76,f));
  col=mix(col,edge*2.13,luminous);
  col+=edge*1.3*smoothstep(.87,1.04,bands);
  col=mix(col,vec3(3.8,3.7,2.8),smoothstep(.925,.96,y));
  a=smoothstep(.23,.67,f)*(1.-smoothstep(.975,1.,y));
  a*=smoothstep(0.,.14,u)*(1.-smoothstep(.91,1.,u));
  a*=smoothstep(phase-.14,phase+.025,u+bands*.086);
 #elif MODE == 1
  // Folded crystal: hard ridges, striations and bright refracting tips.
  float facet=dot(normal,normalize(vec3(.3,.7,.4)))*.34+.53;
  float veins=noise(vec2(u*6.-clock*2.,y*29.+seed));
  float k=.4*u+.55*facet+.24*veins;
  float fres=pow(max(.0001,1.-abs(normal.z)),2.);
  col=mix(shade,body,smoothstep(.14,.61,k));
  col=mix(col,edge*1.7,smoothstep(.56,.95,k));
  col+=edge*(1.8*smoothstep(.79,.98,u)+.89*fres+1.35*step(.965,fract(y*6.+.02)));
  col*=.51+heat*.40;col.r*=.78;col.g*=.81;
  a=.80+.18*fres;
 #elif MODE == 2
  float crossV=abs(y*2.-1.);
  float cut=fract(u*18.-crossV*.73+seed*8.);
  float stria=noise(vec2(u*19.-clock*6.,y*8.+seed*7.));
  float center=1.-smoothstep(.015,.095,crossV);
  float rim=smoothstep(.67,.95,crossV);
  col=mix(shade,body,.3+stria*.54+u*.26);
  col=mix(col,edge*1.65,smoothstep(.57,1.,u+.34*stria-.21*crossV));
  col+=edge*(center*1.6+rim*.88+.35*cut+1.29*pow(max(0.001,u),6.));
  col*=.63+.26*heat;
  col.g*=.72+.25*crossV;
  col.b*=.73;
  col*=.61+.39*smoothstep(.03,.7,crossV);
  a=1.-smoothstep(.90,1.,cut)*smoothstep(.44,.92,crossV);
 #elif MODE == 3
  col=mix(body,edge*3.,smoothstep(.0,.78,u+.5*seed))*heat;
  col+=vec3(2.7,2.3,2.1)*smoothstep(.74,.98,seed);
 #elif MODE == 5
  vec3 enamel=texture2D(swordMap,v).rgb;
  float band=localP.y+noise(vec2(localP.x*13.+seed,localP.y*8.-clock*4.))*.16;
  float line=fract(band*.81-.82*clock+seed);
  float rim=pow(max(.0001,1.-abs(normal.z)),2.);
  col=mix(shade,body,.12+enamel.b*.56)+enamel*(.92+.6*heat);
  col+=edge*(.72*rim+1.3*smoothstep(.81,.99,line)+.23*heat);
  col*=.65+.3*heat;
  a=.92;
 #elif MODE == 6
  float across=abs(2.*y-1.);
  float fold=smoothstep(.7,1.,across)+1.-smoothstep(.0,.065,across);
  float fiber=noise(vec2(u*4.-clock*2.,y*27.+u*4.+seed));
  float filigree=pow(max(.0001,.5+.5*cos(37.*across-13.*u+fiber*2.)),7.);
  float b=u*.75+across*.19+fiber*.18;
  col=mix(shade,body,smoothstep(.08,.69,b));
  col=mix(col,edge*1.45,smoothstep(.64,1.,b));
  col+=edge*(fold*.75+filigree*.21+1.48*smoothstep(.88,.99,u))*heat;
  a=(.49+.38*across+.1*fiber)*smoothstep(phase-.18,phase+.12,1.-u+fiber*.12);
 #elif MODE == 7
  // A ribbed solar corona and dark umbra on the same closed, convex shell.
  float a0=atan(localP.y,localP.x+.000001);
  float r=length(localP.xy);
  vec2 orbit=vec2(cos(a0),sin(a0));
  float jet=noise(orbit*7.+vec2(clock*1.8,r*5.));
  float fleck=noise(orbit*45.+vec2(clock*3.,r*8.));
  float disk=.695+.022*jet+.016*fleck;
  float power=exp(-abs(r-disk)*23.);
  float filament=exp(-abs(r-disk)*135.);
  col=mix(shade*.13,body*.13,smoothstep(.32,.706,r)*jet);
  col+=body*pow(max(.0001,r),4.)*(.2+fleck*.34);
  col+=edge*(power*1.34+filament*3.2)+body*2.48*power;
  col+=vec3(1.,.58,.17)*pow(max(.001,.5+.5*cos(a0*5.+clock*2.)),12.)*power*2.;
  // The stellar wind breaks the limb into bright jets. Its flow counter-rotates
  // against the crown of summoned swords.
  float storm=noise(orbit*22.+vec2(4.*clock,r*11.));
  float plume=pow(max(.0001,jet*.5+fleck*.35+storm*.45),3.)*smoothstep(.58,.77,r);
  col+=mix(vec3(1.85,.36,.046),edge,storm)*plume*1.39;
  vec2 flow=localP.xy*3.+orbit*fleck*.23;
  float wisps=noise(flow-vec2(.44,.31)*clock)*noise(flow*4.+clock*.6);
  vec2 cell=localP.xy*19.;
  float pin=1.-smoothstep(.012,.081,length(fract(cell)-.5));
  col+=body*wisps*.24+pin*edge*step(.90,hash(floor(cell)));
  float tail=smoothstep(.0,.28,r-disk);
  a=1.-smoothstep(.02,.37,tail*(1.04-.59*jet-.51*fleck-.24*plume));
 #elif MODE == 8
  float z=abs(y-.5)*2.;
  float tear=noise(vec2(u*29.-clock*3.,y*2.));
  float f=z/(.78+.44*tear);
  col=mix(shade,body,smoothstep(.04,.28,f));
  col=mix(col,edge*2.6,1.-smoothstep(.04,.19,abs(f-.25)));
  col+=edge*1.7*(1.-smoothstep(.0,.034,f));
  col+=body*1.4*smoothstep(.61,.94,tear);
  a=(1.-smoothstep(.31,.94,f))*smoothstep(.0,.105,u)*(1.-smoothstep(.91,1.,u));
 #elif MODE == 9
  float w=noise(vec2(6.*u-6.*clock,37.*y+2.*sin(7.*u)));
  float pigment=y+.14*w;
  col=mix(shade,body,smoothstep(.16,.74,pigment));
  col=mix(col,edge*1.65,smoothstep(.72,.94,pigment));
  col+=vec3(2.2,1.74,.93)*smoothstep(.93,.97,y);
  col+=edge*.9*smoothstep(.81,.97,w);
  a=smoothstep(.04,.39,pigment)*smoothstep(phase-.07,phase+.33,u)*(1.-smoothstep(.98,1.,y));
 ${waterShader}
 ${vesperShader}
 ${viridiaShader}
 ${cinderShader}
 ${yokaiInk}
 ${cutInk}
 ${gateInk}
 ${forkInk}
 ${impactInk}
 #else
  float turbulence=noise(vec2(u*14.-clock*4.,y*6.+clock*.81));
  float thin=abs(y-.5);
  col=mix(body,edge*3.,1.-smoothstep(.0,.34,thin));
  a=(1.-smoothstep(.2,.5,thin))*smoothstep(.0,.10,u)*(1.-smoothstep(.88,1.,u))*(.6+.4*turbulence);
 #endif
 col+=edge*contact*.79;
 a*=smoothstep(-.003,.035,gap)*opacity;
 if(!(a>.018)||any(isnan(col)))discard;
 gl_FragColor=vec4(col,a);
}`
const up = new V(0, 1, 0),
  dir = new V(),
  obj = new T.Object3D()
function put(batch, i, x, y, z, dx, dy, dz, w, h, d, twist = 0) {
  obj.position.set(x, y, z)
  dir.set(dx, dy, dz)
  if (dir.lengthSq() < 1e-10) dir.copy(up)
  obj.quaternion.setFromUnitVectors(up, dir.normalize())
  if (twist) obj.rotateY(twist)
  obj.scale.set(w, h, d)
  obj.updateMatrix()
  batch.setMatrixAt(i, obj.matrix)
}
const ease = (t) => 1 - (1 - clamp(t)) ** 3
const range = (a, b, t) => clamp((t - a) / (b - a))
export function makeFX(scene, world, hero, pipe, singleLight = false) {
  const clock = { value: 0 },
    hand = new V(),
    left = new V(),
    R = rng(3911),
    sfx = []
  function mat(mode, colors) {
    const uni = {
      clock,
      depthMap: pipe.depth,
      swordMap: { value: hero.blade.sword.material.map },
      size: pipe.size,
      phase: { value: 0 },
      opacity: { value: 1 },
      heat: { value: 1 },
    }
    for (let [i, n] of ['shade', 'body', 'edge'].entries()) uni[n] = { value: new T.Color(colors[i]) }
    const m = new T.ShaderMaterial({
      defines: { MODE: mode },
      uniforms: uni,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
    m.forceSinglePass = true
    return m
  }
  function make(geo, mode, palette, count = 0, order = 1) {
    let m = mat(mode, palette),
      o = count ? new T.InstancedMesh(geo, m, count) : new T.Mesh(geo, m)
    scene.add(o)
    o.visible = false
    o.frustumCulled = false
    o.renderOrder = order
    if (count) o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.on = (alpha = 1, phase = 0, heat = 1) => {
      o.visible = alpha > 0.006
      o.material.uniforms.opacity.value = alpha
      o.material.uniforms.phase.value = phase
      o.material.uniforms.heat.value = heat
      if (count) o.instanceMatrix.needsUpdate = true
    }
    o.palette = (colors) => {
      for (let i = 0; i < 3; i++) m.uniforms[['shade', 'body', 'edge'][i]].value.set(colors[i])
    }
    sfx.push(o)
    return o
  }
  const gem = surface(6, 6, (u, v, i, j) => {
    let a = v * TAU + 0.19 * u,
      w = [0.1, 0.61, 0.85, 0.94, 1, 0.51, 0.001][i] * (j % 2 ? 0.73 : 1)
    return [w * cos(a) + u * u * 0.36, u, w * sin(a)]
  }).toNonIndexed()
  gem.computeVertexNormals()
  const plume = surface(34, 6, (u, v, i, j) => {
    let w =
      Math.pow(Math.max(0.00001, Math.sin(Math.PI * u)), 0.73) *
      (0.63 + u * 0.59) *
      (i % 5 === 1 ? 0.79 : 1)
    let side = v * 2 - 1
    return [w * side + u * u * 0.68, u, (1 - Math.abs(side)) * 0.53 * w + u * u * 0.48]
  })
  const arcGeo = surface(72, 9, (u, v) => {
    let a = (u - 0.5) * 3.97,
      w = sin(u * Math.PI) ** 0.69,
      r = 0.83 + (v - 0.69) * w * 0.66
    return [sin(a) * r, (v - 0.62) * w * (0.17 + 0.3 * sin(u * 5.2)) + 0.108 * sin(u * 6.28), cos(a) * r]
  })
  const filament = surface(60, 4, (u, v) => {
    let a = (u - 0.5) * 4.17,
      r = 1 + (v - 0.5) * 0.025 * sin(Math.PI * u)
    return [sin(a) * r, 0.12 * sin(u * TAU) + (v - 0.5) * 0.024, cos(a) * r]
  })
  const waveGeo = surface(112, 10, (u, v) => {
    let a = u * TAU,
      r = 0.68 + 0.32 * v + 0.033 * sin(23 * a + 1.9 * v) + 0.039 * cos(11 * a - 2 * v)
    return [
      cos(a) * r,
      (1 - v) ** 2 * (0.58 + 0.3 * cos(a * 23) + 0.12 * sin(a * 41)) + 0.013,
      sin(a) * r,
    ]
  })
  const spiral = surface(86, 6, (u, v) => {
    const a = TAU * 1.22 * u,
      r = 0.23 + 0.77 * u + (v - 0.5) * sin(u * Math.PI) * 0.26
    return [cos(a) * r, u ** 1.7 + (v - 0.5) * 0.15 * sin(u * Math.PI), sin(a) * r]
  })
  const flashLight = new T.PointLight(0x59fbff, 0, 7, 1.6)
  world.add(flashLight)
  const arcs = Array.from({ length: 3 }, () => ({
    body: make(arcGeo, 0, wind, 0, 4),
    thread: make(filament, 4, gold, 0, 5),
    life: 9,
  }))
  let arcIndex = 0
  function swing(a, g, step) {
    let slot = arcs[arcIndex++ % 3],
      sup = a.id === 'q',
      fin = a.id === 'c',
      other = step || a.id === 'b'
    slot.life = 0
    slot.duration = sup ? 0.53 : fin ? 0.46 : 0.35
    slot.spin = other ? -1 : 1
    slot.r = sup ? 2.76 : fin ? 2.75 : 2.36
    slot.x = g.x
    slot.z = g.z
    slot.yaw = a.dir
    slot.tilt = (sup ? 0.61 : fin ? 0.24 : 0.4) * slot.spin
    slot.body.palette(fin ? gold : wind)
  }
  const shards = Array.from({ length: 4 }, () => ({ o: make(gem, 3, gold, 88, 12), t: 8 }))
  const sparks = Array.from({ length: 128 }, () => {
    const a = R() * TAU,
      b = R() * 1.9 - 0.46,
      l = cos(b)
    return [sin(a) * l, sin(b), cos(a) * l, R(), R()]
  })
  let count = 0,
    impactAge = 10,
    impactScale = 0
  function burst(power, palette, x, y, z) {
    let s = shards[count++ % shards.length]
    s.o.palette(palette)
    s.t = 0
    s.x = x
    s.y = y
    s.z = z
    s.power = power
  }
  const surge = make(plume, 2, wind, 29, 7),
    swirl = make(spiral, 0, ice, 4, 6)
  const outer = make(waveGeo, 0, wind, 0, 6),
    inner = make(waveGeo, 0, gold, 0, 7)
  const frost = make(gem, 1, ice, 33, 3),
    blossom = make(plume, 2, wind, 15, 4)
  const hail = make(gem, 1, ice, 96, 8),
    rain = make(plume, 2, fire, 7, 4),
    streaks = make(gem, 3, gold, 21, 5)
  const fans = make(plume, 2, fire, 82, 5),
    bones = make(gem, 3, gold, 30, 6),
    comets = make(spiral, 0, fire, 5, 4)
  const flares = make(gem, 3, gold, 48, 11),
    embers = make(plume, 2, fire, 96, 7)
  // Splayed filaments curl away from the blast, then decay into little falling plumes.
  const petalTrail = surface(48, 6, (u, v) => {
    let d = sin(Math.PI * u) ** 0.75
    return [
      sin(u * 4.6) * d * 0.17 + (v - 0.5) * d * 0.22,
      u * (1.56 - 0.92 * u) + (v - 0.5) * d * 0.057,
      u ** 1.2,
    ]
  })
  const curls = make(petalTrail, 0, fire, 20, 9),
    after = make(plume, 2, fire, 108, 10)
  const sun = make(gem, 1, fire, 49, 5)
  const sparksRain = make(plume, 2, gold, 56, 8)
  const splinter = make(gem, 3, wind, 54, 9)
  const rush = make(plume, 2, wind, 13, 4)
  const scar = make(gem, 1, fire, 36, 2)
  // A pair of physical wrist trails, sampled in world space and rebuilt along the motion path.
  const hands = [hand, left].map((v, j) => {
    let o = make(
      surface(17, 3, () => [0, 0, 0]),
      0,
      j ? gold : wind,
      0,
      9,
    )
    return { o, v, prev: Array.from({ length: 18 }, () => new V()), primed: false }
  })
  const glow = new T.PointLight(0x70fffa, 0, 3.2, 1.8)
  if (!singleLight) world.add(glow)
  function wave(o, time, duration, radius, h, palette) {
    const u = time / duration
    if (u < 0 || u > 1) return
    const r = radius * (0.04 + 0.96 * ease(u))
    o.scale.set(r, h * (1 - u), r)
    o.position.y = 0.03
    o.rotation.y = u * 0.72
    o.palette(palette)
    o.on((1 - smooth(0.15, 1, u)) * 0.9)
  }
  function spread(o, n, t, rise, radius, height, alpha) {
    for (let i = 0; i < n; i++) {
      obj.position.set(0, 0.11, 0)
      obj.rotation.set(0, t * 3.4 + (i * TAU) / n, 0.06 * sin(i * 38 + t * 4))
      const d = radius * (0.87 + i * 0.09)
      obj.scale.set(d, height * (1 + 0.21 * sin(i * 4 + rise)), d)
      obj.updateMatrix()
      o.setMatrixAt(i, obj.matrix)
    }
    o.on(alpha)
  }
  function crystals(t) {
    if (t < 0.03 || t > 1.92) return
    const charge = smooth(0.03, 0.41, t),
      open = ease(range(0.49, 0.82, t)),
      dying = smooth(0.93, 1.78, t)
    spread(
      swirl,
      4,
      t,
      charge,
      1.07 + open * 2.55,
      charge * (1.35 + open * 1.52),
      charge * (1 - smooth(0.58, 1.25, t)) * 0.8,
    )
    for (let i = 0; i < 33; i++) {
      const a = i * 2.4,
        r = 0.42 + (i % 4) * 0.32,
        s = 0.58 + 0.45 * sin(i * 41),
        d = t - 0.486 - 0.085 * (i % 4)
      const h = (0.75 + 2.68 * s) * ease(d / 0.19) * (1 - smooth(0.72, 1.06, d))
      const w = h * (0.083 + 0.05 * s)
      put(
        frost,
        i,
        r * cos(a),
        -0.11,
        r * sin(a),
        (0.15 + r * 0.58) * cos(a),
        0.88,
        (0.15 + r * 0.58) * sin(a),
        w,
        h,
        w * 0.9,
        i * 52,
      )
    }
    frost.on(open * (1 - dying), 0, 1 - dying)
    for (let i = 0; i < 15; i++) {
      const a = (TAU * i) / 15 + t * 0.17,
        h = (i % 2 ? 2.56 : 3.34) * open
      put(
        blossom,
        i,
        0.19 * cos(a),
        0.04,
        0.19 * sin(a),
        cos(a),
        0.93 - 0.72 * open + dying,
        sin(a),
        0.44 * open,
        h * (1 - dying),
        0.29,
        a,
      )
    }
    blossom.on(open * (1 - dying) * 0.92)
    for (let i = 0; i < 96; i++) {
      const [x, y, z, v, j] = sparks[i],
        age = t - 0.52 - v * 0.42,
        r = 1.24 + ease(age / 0.7) * 3.09
      const h = Math.max(
        0.00001,
        (0.035 + 0.34 * v) * smooth(0, 0.08, age) * (1 - smooth(0.46, 0.94, age)),
      )
      put(
        hail,
        i,
        x * r,
        Math.max(0.012, (1.6 + j * 6) * age - 5.4 * age * age + v),
        z * r,
        x,
        1 - age * 4,
        z,
        h * 0.31,
        h,
        h * 0.34,
        age * 5,
      )
    }
    hail.on(open * (1 - smooth(1.35, 1.88, t)))
    for (let i = 0; i < 54; i++) {
      let [x, y, z, k, j] = sparks[i],
        u = range(0.41 + j * 0.24, 1.43 + k * 0.37, t),
        r = 2.42 + ease(u) * 2.37
      const h = sin(u * Math.PI) * (0.08 + 0.4 * k)
      put(
        splinter,
        i,
        x * r,
        0.26 + Math.sin(Math.PI * u) * (1.41 + j * 1.9),
        z * r,
        x,
        1.07 - u * 1.93,
        z,
        h * 0.082,
        h,
        h * 0.082,
        t,
      )
    }
    splinter.on(open * 0.79)
    wave(outer, t - 0.515, 0.84, 5, 0.74, ice)
    wave(inner, t - 0.77, 0.67, 3.77, 0.45, wind)
  }
  function shower(t) {
    if (t < 0.01) return
    let hits = moves.f.hit
    for (let i = 0; i < 7; i++) {
      const age = t - hits[i],
        a = i * 2.4,
        r = i === 6 ? 0 : 1.55
      const x = cos(a) * r,
        z = sin(a) * r,
        s = 1 - smooth(-0.32, 0, age)
      const l = (i === 6 ? 4.7 : 2.4) * smooth(-0.58, -0.34, age) * (1 - smooth(0.01, 0.33, age))
      const Y = s * (5 + (i % 3)) + 0.12
      put(
        rain,
        i,
        x * (s * 1.51 + 0.23),
        Y,
        z * (s * 1.51 + 0.23),
        x * 0.25,
        1,
        z * 0.25,
        l * 0.092,
        l,
        l * 0.07,
        1 + t * 3 + i,
      )
      for (let j = 0; j < 3; j++)
        put(
          streaks,
          i * 3 + j,
          x * (s * 1.51 + 0.23) + cos(j * 2) * 0.22,
          Y + 0.1,
          z * (s * 1.51 + 0.23) + sin(j * 2) * 0.22,
          x * 0.25,
          1,
          z * 0.25,
          l * 0.012,
          l * (1.12 + j * 0.6),
          l * 0.012,
          j,
        )
    }
    rain.on(1)
    streaks.on(0.78)
    for (let i = 0; i < 56; i++) {
      const n = i % 7,
        dt = t - hits[n]
      const [x, y, z, k, j] = sparks[i],
        u = clamp(dt / 0.52),
        s = Math.sin(u * Math.PI)
      const h = (0.1 + 0.54 * j) * s,
        r = 0.4 + ease(u) * (1.27 + 1.38 * k)
      put(
        sparksRain,
        i,
        x * r,
        0.07 + s * (0.36 + 1.47 * j),
        z * r,
        x,
        0.78 - u * 1.6,
        z,
        h * 0.12,
        h,
        h * 0.07,
        4 * u + i,
      )
    }
    sparksRain.on(0.85)
    for (let i = 0; i < 49; i++) {
      const dt = t - hits[i % 7],
        angle = i * 2.37,
        k = sin(i * 2.3) * 0.33 + 0.89,
        r = 0.6 + k * 0.42
      const h = ease(dt / 0.08) * (1 - smooth(0.09, 0.47, dt)) * (i % 7 === 6 ? 1.6 : 0.73)
      put(
        sun,
        i,
        r * cos(angle),
        0.017,
        r * sin(angle),
        cos(angle),
        0.55 + k,
        sin(angle),
        h * 0.109,
        h * k,
        h * 0.066,
        angle,
      )
    }
    sun.on(0.86)
    spread(swirl, 4, t, 1, 2, 1.24, smooth(0, 0.23, t) * (1 - smooth(1.29, 1.73, t)) * 0.46)
    swirl.palette(gold)
    wave(outer, t - 1.46, 0.56, 4.92, 1.14, fire)
  }
  function heaven(t, a, g) {
    const lift = smooth(0.42, 1.31, t),
      dive = smooth(1.94, 2.31, t)
    const grow = lift * smooth(0.77, 1.1, t) * (1 - smooth(2.225, 2.44, t)),
      reach = 4.0 * grow
    const fly = sin(t * 5) * 0.22 + smooth(1.38, 1.95, t) * 0.72 - dive * 1.68
    const x = g.x * (1 - dive),
      z = g.z * (1 - dive),
      height = lerp(1.54 + 1.49 * lift, 1.04, dive)
    // Three interleaved feather tracts on each wing, swept back at the leading edge.
    for (let s of [-1, 1]) {
      const side = (s + 1) * 0.5,
        angle = a.dir,
        fx = sin(angle),
        fz = cos(angle)
      for (let i = 0; i < 41; i++) {
        const row = i < 17 ? 0 : i < 31 ? 1 : 2,
          k = i - (row === 0 ? 0 : row === 1 ? 17 : 31),
          u = k / [16, 13, 9][row]
        const span = (0.026 + u * 0.55) * (1 - row * 0.086),
          origin = s * reach * span
        const back = (0.04 + 1.05 * u - 0.1 * row) * grow
        const y = height + reach * (0.02 + 0.25 * Math.sin(u * 1.55) + 0.15 * u * fly - 0.067 * row)
        const feather = reach * (0.315 + 0.26 * u) * (1 - row * 0.19) * (1 - 0.16 * (i % 2))
        const dx = (0.43 + u * 0.69) * s,
          dy = -0.98 + 1.45 * u + fly * 0.72 + row * 0.17 + 0.068 * sin(i * 23 + t * 6)
        const dz = -0.32 + 0.15 * sin(u * 3 + t * 3) - dive * 0.62
        put(
          fans,
          41 * side + i,
          x + fz * origin - fx * back,
          y,
          z - fx * origin - fz * back,
          dx * fz + dz * fx,
          dy,
          dz * fz - dx * fx,
          feather * 0.131,
          feather,
          feather * 0.094,
          angle + s * (0.57 - u * 0.63),
        )
      }
      for (let i = 0; i < 15; i++) {
        let u = i / 15,
          offs = reach * s * (0.029 + 0.55 * u),
          back = (0.055 + u * 1.01) * grow
        put(
          bones,
          15 * side + i,
          x + fz * offs - fx * back,
          height + reach * (0.023 + 0.25 * sin(u * 1.55) + 0.15 * u * fly),
          z - fx * offs - fz * back,
          fz * s,
          0.86 * cos(u * 1.55) + fly * 0.18,
          -fx * s,
          0.054 * grow,
          0.41 * grow,
          0.07 * grow,
        )
      }
    }
    fans.on(grow, 0, 1.1)
    bones.on(grow * 0.68)
    const p = range(0.4, 2.32, t)
    for (let i = 0; i < 96; i++) {
      const [a, b, c, j, k] = sparks[i],
        u = (j + p) % 1,
        r = 0.88 + (1 - u) * 5.69
      const l = (0.11 + k * 0.66) * grow * sin(u * Math.PI)
      put(
        embers,
        i,
        x + a * r,
        height - 1 + b * r + u * 1.6,
        z + c * r,
        c,
        0.65 + cos(5 * t + i),
        -a,
        l * 0.19,
        l,
        l * 0.09,
        t * 6 + i,
      )
    }
    embers.on(grow)
    const blast = ease(range(2.26, 2.59, t)),
      cool = 1 - smooth(2.64, 3.74, t)
    spread(
      comets,
      5,
      t,
      blast,
      1.32 + blast * 3.7,
      3.65 + blast * 4.95,
      smooth(1.67, 2.24, t) * cool * 0.9,
    )
    for (let i = 0; i < 48; i++) {
      const [x, y, z, v, j] = sparks[i],
        size = blast * cool * (0.67 + j * 1.9)
      put(
        flares,
        i,
        x * 0.97,
        0.31,
        z * 0.97,
        x * 0.85,
        0.26 + v,
        z * 0.85,
        0.034 * size,
        size * (1.77 + 1.6 * j),
        0.031 * size,
        t + i,
      )
    }
    flares.on(blast * cool, 0.0, 1.64)
    for (let i = 0; i < 36; i++) {
      const a = (i * TAU) / 36,
        l = (1 + sparks[i][3] * 4.7) * blast * cool
      put(scar, i, cos(a) * 0.44, 0.025, sin(a) * 0.44, cos(a), 0.033, sin(a), 0.063 * l, l, 0.036 * l, i)
    }
    scar.on(cool * blast)
    for (let i = 0; i < 20; i++) {
      const k = sparks[i][3],
        u = range(2.27 + 0.12 * k, 3.27 + 0.34 * k, t)
      const l = (3.09 + 3.23 * k) * ease(u),
        a = (i * TAU) / 20 + u * 0.54
      obj.position.set(0.43 * cos(a), 0.07, 0.43 * sin(a))
      obj.rotation.set(-0.03, a, 0.16 * sin(a * 4), 'YXZ')
      obj.scale.set(l * (1 - u), l * (1.1 - u) * (0.38 + 0.99 * sparks[i][4]), l)
      obj.updateMatrix()
      curls.setMatrixAt(i, obj.matrix)
    }
    curls.on(blast * (1 - smooth(2.79, 3.49, t)) * 0.77, smooth(2.62, 3.45, t))
    for (let i = 0; i < 108; i++) {
      const [x, y, z, j, k] = sparks[i],
        u = range(2.3 + j * 0.28, 3.36 + k * 0.45, t)
      const l = (0.09 + j * 0.56) * sin(Math.PI * u) ** 0.64,
        r = 0.68 + ease(u) * (2.76 + 3.64 * k)
      put(
        after,
        i,
        x * r,
        0.32 + Math.sin(Math.PI * u) * (1.3 + 3.55 * j),
        z * r,
        x + 0.18 * cos(u * 4 + i),
        0.88 - u * 1.97,
        z,
        l * 0.2,
        l,
        l * 0.13,
        t * 4 + i,
      )
    }
    after.on(blast * (1 - smooth(3.31, 3.81, t)))
    wave(outer, t - 2.29, 1.08, 8.8, 1.86, fire)
    wave(inner, t - 2.72, 0.84, 6.1, 1.12, gold)
  }
  let old = null,
    actions = []
  const nightFX = makeNightFX({
    make,
    put,
    hero,
    wave,
    waveGeo,
    filament,
    arcGeo,
    gem,
    burst,
    gold,
    glow,
  })
  const thunder = makeThunder(scene, pipe, hero, singleLight ? flashLight : glow)
  const hammerFX = fulmenFX(scene, pipe, hero, glow)
  const bowFX = velaFX(scene, pipe, hero, glow)
  const prisms = glassFX(scene,pipe,hero,glow)
  const tideLine = undertowFX(scene, pipe, hero)
  const poleFX = spearFX(scene, pipe, hero)
  const moonFX = lunarFX(scene, pipe, hero.moon)
  const twinFX = kasaneFX(scene, pipe, hero, glow)
  const staffFX = makeStaffFX(scene, pipe, hero, glow)
  const yozoraFX = hero.yozora && makeYozoraFX({ make, put, hero, world, glow, gem })
  const cinderFX = makeCinderFX({ make, put, hero, glow, gem })
  const viridiaFX = makeViridiaFX({ make, put, hero, world, glow, wave, waveGeo, gem })
  const vesperFX = makeVesperFX({ make, put, hero, wave, waveGeo, gem, gold, glow })
  const tideFX = makeTideFX({ make, put, world, hero, wave, waveGeo, gem, gold, glow })
  function update(g, dt) {
    const a = g.action,
      t = a?.t || 0,
      // All kits use the same input IDs. Only the original dash shares Skyweaver's trails.
      id = g.kit === 'skyweaver' || (a?.id === 'dash' && g.moves.dash === moves.dash) ? a?.id : null,
      sim = g.time
    clock.value = sim
    sfx.forEach((o) => (o.visible = false))
    hero.nodes.RightHand.getWorldPosition(hand)
    hero.nodes.LeftHand.getWorldPosition(left)
    if (a !== old) {
      if (id === 'e' || id === 'f') actions.push({ id, start: g.time - t })
      old = a
    }
    if (id) {
      const hits = moves[id].hit
      if (['a', 'b', 'c', 'q'].includes(id))
        hits.forEach((mark, i) => {
          if (!a['swing' + i] && t > mark - 0.095) {
            a['swing' + i] = true
            swing(a, g, i)
          }
        })
      if (id === 'q' || id === 'dash') {
        let f = smooth(0.02, 0.16, t) * (1 - smooth(0.23, 0.51, t))
        for (let i = 0; i < 13; i++) {
          let [x, y, z, v] = sparks[i],
            d = f * (0.68 + v * 3.02)
          put(
            rush,
            i,
            g.x + 0.47 * x,
            (g.field?.elevation ?? 0) + 0.15 + v * 1.29,
            g.z + z * 0.45,
            -sin(a.dir),
            0.08 * y,
            -cos(a.dir),
            0.05 * f,
            d,
            0.046 * f,
            i,
          )
        }
        rush.on(f * 0.83)
      }
      if (id === 'r') heaven(t, a, g)
    }
    for (let action of actions) {
      let age = g.time - action.start
      if (action.id === 'e') {
        swirl.palette(ice)
        crystals(age)
      } else shower(age)
    }
    if (actions.length && g.time - actions[0].start > 2.06) actions.shift()
    const charging =
      id === 'r'
        ? smooth(0, 0.28, t) * (1 - smooth(1.72, 2.26, t))
        : id === 'e'
          ? smooth(0, 0.17, t) * (1 - smooth(0.42, 0.55, t))
          : id === 'f'
            ? smooth(0, 0.14, t) * (1 - smooth(0.44, 0.56, t))
            : id === 'q'
              ? smooth(0, 0.1, t) * (1 - smooth(0.22, 0.29, t))
              : 0
    if (charging > 0.01) {
      surge.palette(id === 'r' || id === 'f' ? gold : wind)
      for (let i = 0; i < 29; i++) {
        const origin = i % 2 ? hand : left,
          [x, y, z, w, j] = sparks[i],
          u = (sim * 1.65 + j) % 1,
          r = (1 - u) ** 2 * (id === 'r' ? 2.52 : 1.15)
        put(
          surge,
          i,
          origin.x + x * r,
          origin.y + y * r,
          origin.z + z * r,
          -x,
          -y,
          -z,
          0.023,
          0.24 * w * sin(Math.PI * u),
          0.013,
          w * TAU,
        )
      }
      surge.on(charging)
      glow.position.copy(hand)
    }
    glow.intensity = charging * 2.26
    glow.color.set(id === 'r' || id === 'f' ? 0xffa43c : 0x70fffa)
    for (const trail of hands) {
      let { o, v, prev } = trail
      if (dt > 0) {
        for (let k = prev.length - 1; k > 0; k--) prev[k].copy(prev[k - 1])
        prev[0].copy(v)
      }
      if (!trail.primed) {
        prev.forEach((p) => p.copy(v))
        trail.primed = true
      }
      if (id && id !== 'g' && (id !== 'r' || t > 1.01) && prev[0].distanceTo(prev[6]) > 0.072) {
        let attr = o.geometry.attributes.position
        for (let i = 0; i < 18; i++)
          for (let j = 0; j <= 3; j++) {
            let p = prev[17 - i],
              w = (j / 3 - 0.5) * 0.175 * (i / 17)
            attr.setXYZ(i * 4 + j, p.x + w * cos(g.yaw), p.y + w, p.z - w * sin(g.yaw))
          }
        attr.needsUpdate = true
        o.on(id === 'r' ? 0.45 : 0.71)
      }
    }
    for (const slot of arcs) {
      if (slot.life > 0.56) continue
      slot.life += dt
      let u = slot.life / slot.duration
      if (u > 1) continue
      let alpha = smooth(0, 0.16, u) * (1 - smooth(0.44, 1, u)),
        size = slot.r * (0.63 + 0.5 * ease(u))
      for (let o of [slot.body, slot.thread]) {
        let f = o === slot.thread
        o.position.set(slot.x, 1.06 + (f ? 0.12 : 0) + 0.13 * u, slot.z)
        o.rotation.set(0.08, slot.yaw + slot.spin * (u * 1.85 - 0.94), slot.tilt + (f ? -0.08 : 0), 'YZX')
        o.scale.setScalar(size * (f ? 1.083 : 1))
        o.on(alpha, u * 0.89)
      }
    }
    for (const s of shards) {
      s.t += dt
      if (s.t > 1.77) continue
      const lifespan = 0.38 + 0.67 * s.power
      if (s.t > lifespan) continue
      for (let i = 0; i < 88; i++) {
        const [x, y, z, j, k] = sparks[i],
          u = clamp(s.t / (lifespan * (0.51 + 0.49 * k)))
        const d = (0.37 + 3.43 * j) * s.power * ease(u),
          w = (1 - u) * (0.013 + k * 0.034) * s.power
        put(
          s.o,
          i,
          s.x + d * x,
          Math.max(0.05, s.y + d * y - 2.7 * u * u),
          s.z + d * z,
          x,
          y - 1.38 * u,
          z,
          w,
          w * (2.2 + 16 * (1 - u) ** 3),
          w * 0.74,
          i + u * 21,
        )
      }
      s.o.on(1 - smooth(0.62, 1, s.t / lifespan))
    }
    if (g.sword) nightFX(g, dt)
    tideFX(g, dt)
    vesperFX(g)
    viridiaFX(g)
    cinderFX(g)
    yozoraFX?.(g)
    staffFX.update(g)
    twinFX.update(g, dt)
    moonFX.update(g)
    tideLine.update(g)
    poleFX.update(g)
    hammerFX.update(g, dt)
    bowFX.update(g, dt)
    prisms.update(g)
    impactAge += dt
    flashLight.intensity = impactScale * 32 * Math.exp(-impactAge * 11)
    thunder.update(g)
  }
  return {
    update,
    hold(g) {
      const a = g.action
      if (!a?.glass) return
      // Keep released water and glass moving while the sword is held.
      const tide = a.id === 'r' || (a.id === 'f' && a.t < 97 / 60)
      const mirrors = (a.id === 'e' && (a.confirmed & (1 << 6))) ||
        (a.id === 'f' && (a.confirmed & ((1 << 8) | (1 << 9))))
      if ((tide && (a.confirmed & 6)) || mirrors) prisms.update(g)
    },
    dispose() {
      thunder.dispose()
      hammerFX.dispose()
      bowFX.dispose()
      twinFX.dispose()
      moonFX.dispose()
      prisms.dispose()
      tideLine.dispose()
      poleFX.dispose()
      staffFX.dispose()
      for (const o of sfx) {
        o.geometry.dispose()
        o.material.dispose()
        if (o.isInstancedMesh) o.dispose()
      }
    },
    async warmup(camera, renderer) {
      sfx.forEach((o) => (o.visible = true))
      thunder.warm()
      prisms.warm()
      tideLine.warm()
      poleFX.warm()
      hammerFX.warm()
      bowFX.warm()
      twinFX.warm()
      await renderer.compileAsync(scene, camera)
      const instances = sfx.filter((o) => o.isInstancedMesh)
      const counts = instances.map((o) => o.count)
      try {
        instances.forEach((o) => (o.count = 1))
        pipe.primeEffects()
      } finally {
        thunder.reset()
        prisms.reset()
        tideLine.reset()
        poleFX.reset()
        hammerFX.reset()
        bowFX.reset()
        twinFX.reset()
        instances.forEach((o, i) => (o.count = counts[i]))
        sfx.forEach((o) => (o.visible = false))
      }
    },
    hit(data, g) {
      const { a, big, rapid, i } = data
      if (a.id === 'g' || a.corsair || a.glass) return
      if (a.spear) return poleFX.hit(data)
      if (a.lunar) return moonFX.hit(data, g)
      if (a.hammer || a.twin || a.bow || a.staff) return
      impactAge = 0
      impactScale = big ? 1.75 : rapid ? 0.34 : 0.73
      const palette = a.yozora
        ? foxFire
        : a.cinder
          ? ember
          : a.viridia
            ? venom
            : a.vesper
              ? iris
              : a.tide
                ? ocean
                : a.sword
                  ? violet
                  : a.id === 'r' || a.id === 'f'
                    ? fire
                    : a.id === 'e'
                      ? ice
                      : gold
      flashLight.position.set(-sin(a.dir) * 0.55, 1.35, -cos(a.dir) * 0.55)
      flashLight.color.set(palette[1])
      burst(impactScale, palette, -sin(a.dir) * 0.44, 1.12, -cos(a.dir) * 0.44)
      if (big) burst(2.28, gold, 0, 0.21, 0)
    },
    reset() {
      thunder.reset()
      hammerFX.reset()
      bowFX.reset()
      twinFX.reset()
      staffFX.reset()
      moonFX.reset()
      prisms.reset()
      tideLine.reset()
      poleFX.reset()
      old = null
      actions = []
      arcs.forEach((s) => (s.life = 9))
      shards.forEach((s) => (s.t = 9))
      hands.forEach((o) => (o.primed = false))
      impactScale = 0
    },
  }
}
