import { dancer } from './duel'
import { gallery } from './theatre'
import * as T from 'three'
import { mesh, rng, surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const { sin, cos, PI, pow } = Math
// Batch ornamented wooden architecture into a single coloured shell.
export function builder() {
  const parts = []
  function shape(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const color = new T.Color(c),
      a = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < a.length; i += 3) color.toArray(a, i)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z)
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    parts.push(g)
  }
  const bar = (x, y, z, w, h, d, c, rz = 0, rx = 0, ry = 0) =>
    shape(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz)
  const post = (x, y, z, r, h, c, t = 1, n = 10) =>
    shape(new T.CylinderGeometry(r * t, r, h, n), c, x, y, z)
  function finish() {
    const g = mergeGeometries(parts)
    for (const p of parts) p.dispose()
    return g
  }
  return { shape, bar, post, finish }
}
function tower(levels) {
  const { bar, post, shape, finish } = builder()
  for (let i = 0; i < levels; i++) {
    const w = 4.38 - i * 0.48,
      y = i * 3
    bar(0, y, 0, w * 1.46, 2.76, w * 1.46, 0x291e33)
    for (let j = -3; j <= 3; j++) {
      bar(j * w * 0.183, y + 0.21, w * 0.74, w * 0.128, 1.53, 0.14, 0xff9752)
      for (let k = 0; k < 3; k++)
        bar(j * w * 0.183, y - 0.23 + 0.43 * k, w * 0.76, w * 0.15, 0.058, 0.08, 0x472132)
    }
    for (const s of [-1, 1]) {
      post(s * w * 0.65, y, w * 0.74, 0.21, 2.82, 0x92323b)
      bar(0, y + s * 1.02, w * 0.76, w * 1.57, 0.19, 0.16, 0xaf553a)
    }
    for (let j = 0; j < 4; j++) {
      const roof = surface(6, 16, (u, v) => {
        const k = v * 2 - 1,
          d = w * (1.26 - u * 0.92)
        return [k * d, y + 1.09 + 1.62 * u * u + 0.89 * k ** 6 * (1 - u), d]
      })
      shape(roof, 0x1b2538, 0, 0, 0, 0, (j * PI) / 2)
      shape(
        surface(1, 16, (u, v) => [
          (v * 2 - 1) * w * 1.26,
          y + 1.09 + 0.89 * (v * 2 - 1) ** 6 - u * 0.19,
          w * 1.26,
        ]),
        0xbb7651,
        0,
        0,
        0,
        0,
        (j * PI) / 2,
      )
    }
  }
  post(0, levels * 3 + 0.93, 0, 0.26, 3.1, 0x8c5c4e, 0.08)
  for (let i = 0; i < 5; i++)
    post(0, levels * 3 + 0.4 + i * 0.3, 0, 0.52 - i * 0.06, 0.15, 0xf3b767, 0.69)
  return finish()
}
function lamp() {
  const { shape, post, bar, finish } = builder()
  post(0, 0.82, 0, 0.08, 2.2, 0x2e2030)
  for (const y of [0.19, 1.59, 1.72, 2.64]) post(0, y, 0, 0.14, 0.075, 0xe39456)
  shape(
    surface(12, 12, (u, v) => {
      const r = 0.26 + 0.145 * sin(PI * u)
      return [r * sin(v * TAU), 1.79 + 0.87 * u, r * cos(v * TAU)]
    }),
    0xff994b,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    bar(0.354 * sin(a), 2.22, 0.354 * cos(a), 0.031, 0.88, 0.031, 0x6d2525)
  }
  post(0, 2.72, 0, 0.55, 0.3, 0x391c32, 0.19)
  post(0, 2.98, 0, 0.09, 0.27, 0xffbd74, 0.05)
  return finish()
}
export function harbour(scene, assets) {
  const world = new T.Group()
  scene.add(world)
  const time = { value: 0 },
    wake = { value: 0 },
    night = { value: 0 },
    sun = { value: 0 }
  const hush = { value: 0 },
    uniforms = { time, wake, night, sun, hush }
  const sky = mesh(
    new T.SphereGeometry(113, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform float time,wake,night,sun,hush;
 float hash(vec2 p){return fract(sin(dot(p,vec2(31.7,147.3)))*34982.6);}
 float noise(vec2 p){vec2 i=floor(p),q=smoothstep(0.,1.,fract(p));return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);}
 void main(){
 vec3 a=normalize(d+1.e-5);float y=max(0.,a.y),ang=atan(a.x,-a.z);
 float l=length(a-normalize(vec3(.36,.183,-1.)));
 vec2 h=vec2(ang*3.+time*.012,y*25.);
 float n=noise(h)*.61+noise(h*2.9)*.24+noise(h*7.)*.15;
 vec3 horizon=mix(vec3(.89,.317,.267),mix(vec3(.702,.041,.075),vec3(.173,.063,.237),wake),night);
 vec3 c=mix(horizon,vec3(.053,.081,.204),smoothstep(.01,.67,y+n*.16));
 c=mix(c,vec3(.157,.105,.241),.54*smoothstep(.4,.74,n+.12*y));
 c+=vec3(1.,.32,.08)*(.5*exp(-l*5.)+sun*.46);
 c+=mix(vec3(2.5,1.6,.71),vec3(1.8,.22,.076),night)*(1.-smoothstep(.115,.118,l))*(1.-.56*smoothstep(.53,.7,n));
 for(int i=0;i<4;i++){
 float f=float(i),v=ang*5.+f*72.;
 float ridge=(noise(vec2(v,2.))*.18+noise(vec2(v*3.,2.))*.077+noise(vec2(v*21.,5.))*.014)*(1.-f*.144)-f*.019;
 c=mix(c,mix(vec3(.43,.184,.222),vec3(.051,.057,.135),f*.31),1.-smoothstep(ridge,ridge+.003,a.y));}
 vec3 velvet=mix(vec3(.064,.026,.079),vec3(.027,.011,.036),wake);
 c=mix(c,velvet*exp(-1.78*y)+vec3(.09,.034,.048)*n,night);
 gl_FragColor=vec4(c*(1.-night*.31),1.);}`,
    }),
    world,
  )
  sky.renderOrder = -8
  const river = mesh(
    new T.CircleGeometry(99, 128),
    new T.ShaderMaterial({
      uniforms,
      vertexShader:
        'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float time,wake,night,sun,hush;
 void main(){float y=p.y+sin(p.x*3.+time)*.055+time*.42;float glint=sin(12.*y+cos(5.*y+p.x*1.4))*sin(y*7.+p.x);
 float shine=exp(-abs(p.x-p.y*.36)*.22);
 vec3 c=mix(vec3(.026,.054,.101),vec3(.66,.208,.121),shine*.8+.06*glint);
 c+=vec3(1.5,.63,.15)*shine*smoothstep(.83,.99,glint)+wake*vec3(.01,.112,.142)*(.6+glint*.4);
 c=mix(c,c*vec3(.17,.056,.105)+vec3(.017,.005,.019),night);
 gl_FragColor=vec4(c*(1.-.43*hush),1.);}`,
    }),
    world,
  )
  river.rotation.x = -PI / 2
  river.position.y = -0.89
  const deck = mesh(
    new T.CircleGeometry(14.25, 128),
    new T.ShaderMaterial({
      uniforms: {
        ...uniforms,
        waltz: { value: new T.Vector3() },
        stone: { value: assets.stone },
        feet: { value: new T.Vector4() },
        shade: { value: new T.Vector4() },
      },
      vertexShader:
        'varying vec2 v;void main(){v=position.xy*vec2(1,-1);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D stone;uniform vec4 feet,shade;uniform vec3 waltz;uniform float time,wake,sun,night,hush;
 float line(float d,float w){float a=max(.006,fwidth(d)*.69);return 1.-smoothstep(w-a,w+a,abs(d));}
 void main(){
 float r=length(v),a=atan(v.x,v.y),s=floor(v.x*1.6);
 vec2 cell=fract(vec2(v.x*1.6,v.y*.22+s*.327));
 float seam=max(line(min(cell.x,1.-cell.x),.014),line(min(cell.y,1.-cell.y),.0024));
 vec3 wood=texture2D(stone,v*vec2(.31,.055)).rgb;
 vec3 c=(.82+.23*fract(s*.287)+.32*wood.r)*vec3(.117,.111,.153)*(1.-.55*seam);
 float grain=fract(wood.b*1.92+sin(v.x*34.+wood.g*7.+s)*.079);
 c*=.86+.15*grain+.047*sin(143.*v.x+cos(v.y*2.)+wood.g*4.);
 float rivet=length(vec2(abs(cell.x-.5)-.31,3.5*(min(cell.y,1.-cell.y)-.041)));
 c+=vec3(.14,.065,.024)*(1.-smoothstep(.015,.047,rivet));
 float dist=abs(fract(a*3.81972)-.5),petal=11.31+1.36*cos(a*12.);
 float k=line(r-13.73,.26)+line(r-13.16,.028)+line(r-9.79,.036)+line(r-9.58,.012)+line(r-petal,.027)+line(r-11.33+1.36*cos(a*12.),.024);
 k+=line(abs(r-11.34)+dist*2.7-.65,.026)+line(r-(2.41+.85*cos(8.*a)),.056)+line(r-(2.+.69*cos(8.*a)),.022);
 float sector=fract((a+.19635)*1.27324)-.5;
 float lateral=r*sin(sector*.785398),along=r*cos(sector*.785398);
 float leaf=abs(abs(lateral)-.51*cos((along-6.92)*.82));
 k+=.48*line(leaf,.02)*step(5.,along)*step(along,8.82);
 k+=.46*line(abs(lateral)+.81*abs(along-7.14)-.46,.018);
 k+=.28*line(abs(abs(lateral)-.79)-.24*sin((along-5.42)*1.96),.017)*step(5.42,along)*step(along,8.56);
 k+=line(r-4.55,.027)+line(r-4.44,.012)+line(abs(v.x)-.078,.016)*smoothstep(4.52,4.61,r);
 c=mix(c,vec3(.76,.403,.164),clamp(k,0.,1.)*(.56+.24*wood.g));
 float water=smoothstep(.28,.92,wake)*(.6+.27*sin(r*4.-time*4.+sin(a*9.)));
 c=mix(c,vec3(.072,.038,.116),water*.62);
 c+=vec3(.15,.058,.025)*smoothstep(6.,14.,r)*(.55+.45*cos(a*24.))+sun*.15*vec3(1.,.23,.08);
 float oct=abs(fract(a*1.273239545+.5)-.5);
 float lancet=abs(oct*9.3-3.55*sin(clamp((r-3.3)*.316,0.,3.14159)));
 float damask=line(lancet,.043)+line(lancet-.14,.026)+line(abs(oct-.11)*3.1+abs(r-11.)*.68-.59,.05);
 c=mix(c,vec3(.089,.025,.067)+.11*c+vec3(.26,.126,.051)*damask*smoothstep(3.3,4.,r)+.14*k,night*.81);
 c+=vec3(.31,.135,.06)*night*damask*smoothstep(3.,6.,r);
 float shafts=pow(max(.001,cos(8.*a-1.55)),14.)*smoothstep(1.,14.,r);
 vec3 floorTint=mix(vec3(.044,.021,.051),vec3(.021,.012,.032),wake);
 c=mix(c,floorTint+vec3(.21,.104,.046)*k*.74+vec3(.061,.031,.057)*shafts+.026*grain+vec3(.25,.083,.049)*sun,night);
 c*=1.-hush*.43;
 if(waltz.x>.0){
   float da=a-waltz.y;
   float fluted=pow(max(.001,.5+.5*cos(8.*da+wood.r*.5)),4.);
   float wick=exp(-abs(r-3.94)*1.88)+.7*exp(-abs(r-2.61)*1.56);
   float trace=exp(-abs(r-6.14)*.42)*(.09+fluted*.41);
   c+=vec3(1.38,.512,.117)*waltz.x*(.46*wick*fluted+trace*waltz.z)*(.53+.49*grain);
 }
 vec2 caster=v-feet.xy;
 float shadeBoss=.61*exp(-3.*dot(caster,caster));
 if(shade.w>0.){
   vec2 q=vec2(abs(dot(caster,shade.xy)),dot(caster,vec2(-shade.y,shade.x)));
   vec2 lobe=vec2((q.x-2.58*shade.z)/(.67+shade.z),q.y+.29*q.x-.25);
   float overhang=.42*exp(-dot(lobe,lobe))+.26*exp(-dot(caster,caster)*.41);
   shadeBoss=mix(shadeBoss,overhang,shade.w);
 }
 c*=1.-max(shadeBoss,.61*exp(-3.*dot(v-feet.zw,v-feet.zw)));
 gl_FragColor=vec4(c,1.);}`,
    }),
    world,
  )
  deck.rotation.x = -PI / 2
  const lantern = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      emissive: 0x210b0c,
    }),
    stone = new T.MeshLambertMaterial({ color: 0x252033 })
  mesh(new T.CylinderGeometry(14.25, 13.98, 1.3, 128), stone, world).position.y = -0.66
  const random = rng(825),
    o = new T.Object3D()
  function scatter(geo, n, fn) {
    const m = new T.InstancedMesh(geo, lantern, n)
    world.add(m)
    for (let i = 0; i < n; i++) {
      const [a, r, h, k, yaw = PI + a] = fn(i)
      o.rotation.set(0, yaw, 0)
      o.position.set(r * sin(a), h, r * cos(a))
      o.scale.setScalar(k)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    return m
  }
  for (let j = 0; j < 3; j++)
    scatter(tower(2 + j), 10, (i) => [
      ((i + j * 0.32) * TAU) / 10,
      33 + j * 9 + random() * 19,
      -1,
      0.65 + 0.68 * random(),
    ])
  const lamps = scatter(lamp(), 32, (i) => [(TAU * i) / 32, 15.2, -0.76, 0.82 + 0.24 * (i % 2)])
  // On the pursuit camera the player can run all the way to the rim.
  // Lower only the lamps between the lens and the deck's tangent plane,
  // restoring the authored transforms as soon as the shot clears them.
  const lampPose = lamps.instanceMatrix.array
  const lift = new Float32Array(lamps.count)
  let parked = false
  for (let i = 0; i < lamps.count; i++) lift[i] = lampPose[i * 16 + 13]
  function sightline(f, camera) {
    const close = f.cast?.id === 'heir'
    if (!close && !parked) return
    const x = camera.position.x + f.ox,
      z = camera.position.z + f.oz
    let dirty = false
    parked = false
    for (let i = 0; i < lamps.count; i++) {
      const j = i * 16 + 12
      const distance = (lampPose[j] * x + lampPose[j + 2] * z) / 15.2
      const lower = close ? smooth(12.4, 14.58, distance) : 0
      const y = Math.fround(lift[i] - 3.75 * lower)
      if (lower > 0) parked = true
      if (lampPose[j + 1] !== y) {
        lampPose[j + 1] = y
        dirty = true
      }
    }
    if (dirty) lamps.instanceMatrix.needsUpdate = true
  }
  const pier = builder()
  for (let j = -4; j <= 4; j++) {
    pier.post(j * 1.44, 0, 0, 0.19, 4.86, 0x622531)
    pier.post(j * 1.44, 2.42, 0, 0.21, 0.24, 0xe6af78)
  }
  for (const y of [0.88, 1.71, 2.04]) pier.bar(0, y, 0, 12, 0.18, 0.32, 0x9c3f39)
  scatter(pier.finish(), 14, (i) => [(TAU * i) / 14, 26.8, -0.5, 1])
  const floaters = scatter(lamp(), 64, (i) => [random() * TAU, 17 + random() * 13, -1.57, 0.44])
  const stage = gallery(world)
  const fog = (scene.fog = new T.FogExp2(0x80556c, 0.024))
  const fill = new T.HemisphereLight(0xffefec, 0xc6c3ff, 1.75),
    key = new T.DirectionalLight(0xffc194, 2.71)
  key.position.set(6, 8, -7)
  scene.add(key, fill)
  return (f, u, impact, camera) => {
    sightline(f, camera)
    world.position.set(-f.ox, 0, -f.oz)
    time.value = f.clock
    const a = f.cast,
      mark = f.current || a?.marks[a.fired - 1]
    const age = mark ? a.t - mark.time : 10
    hush.value =
      mark && !mark.canceled && a.id !== 'heir' && a.id !== 'moth'
        ? smooth(-0.63, -0.096, age) * (1 - smooth(0.014, 0.59, age))
        : 0
    lantern.color.setScalar(1 - 0.974 * u - 0.19 * (1 - u) * hush.value)
    lantern.emissiveIntensity = 1 - 0.95 * u
    night.value = u
    sun.value = impact
    stage(f, u, impact)
    deck.rotation.z = f.cast?.id === 'ball' ? (dancer(f.cast, f.cast.t) - f.cast.yaw) * u : 0
    const phase = deck.rotation.z
    const co = Math.cos(phase),
      si = sin(phase)
    fog.density = 0.024 - u * 0.019
    const t = a?.id === 'ball' ? a.t : 0
    const fall = smooth(18.97, 19.32, t)
    deck.material.uniforms.waltz.value.set(
      smooth(14, 18.33, t) * (1 - smooth(19.85, 21.3, t)),
      t * 0.44 + 0.61 * fall + 0.58 * smooth(19.312, 19.88, t) - phase,
      fall,
    )
    deck.material.uniforms.feet.value.set(
      f.ox * co - f.oz * si,
      f.oz * co + f.ox * si,
      f.x * co - f.z * si,
      f.z * co + f.x * si,
    )
    // Soften the contact shadow and project the outstretched pair on
    // the wood, beneath the warnings, without a second shadow map.
    const shade = deck.material.uniforms.shade.value
    shade.w = 0
    if (a?.moth) {
      let spread = 0.91
      for (let i = 0; i < a.beats.length; i++) {
        const d = a.t - a.beats[i]
        const beat = smooth(-0.2, 0, d) - smooth(0.08, 0.47, d)
        spread += beat * (i % 2 ? -0.49 : 0.2)
      }
      shade.set(cos(f.yaw), -sin(f.yaw), spread, smooth(0.54, 1.06, a.t) - smooth(5.39, 5.97, a.t))
    }
    floaters.rotation.y = f.clock * 0.021
    floaters.position.y = 0.076 * sin(f.clock * 2) + wake.value * 0.7
    lamps.position.y = -u * (1.18 + 3.07 * smooth(0, 0.85, t) * (1 - smooth(20.94, 21.8, t)))
    fog.color.setRGB(0.18 - 0.115 * u, 0.048 - 0.034 * u, 0.095 - 0.044 * u + 0.05 * wake.value)
    const bond = a?.id === 'sisters' ? u : 0
    const bright = bond * smooth(1.22, 1.8, a?.t || 0) * (1 + impact * 0.71)
    key.intensity = 2.71 + impact * 2.3 + bright * 1.25
    fill.intensity = 1.75 - 0.42 * u + bright * 1.04
    lantern.emissive.setRGB(0.106 + impact * 0.28, 0.018 + wake.value * 0.064, 0.025 + wake.value * 0.061)
  }
}
