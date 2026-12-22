import * as T from 'three'
import { mesh, surface, TAU, rng } from '../mesh'
import { smooth } from '../combat'
import { temple } from './temple'
const { sin, cos, PI } = Math
const hash = `
 float h(vec2 p){ vec3 q=fract(p.xyx*vec3(.1271,.119,.137));q+=dot(q,q.yzx+21.23);return fract(q.x*q.y+q.z);}
 float line(float v,float r){return 1.-smoothstep(r,r+max(.001,fwidth(v)),abs(v));}
`
const sky = `
 varying vec3 ray;uniform vec3 printSky;uniform sampler2D clouds;uniform float eclipse,storm,tick,pulse;
 void main(){
  vec3 d=normalize(ray);
  float v=asin(d.y),u=atan(d.x,-d.z);
  vec3 c=texture2D(clouds,vec2(.5+u/3.14159,.444+.72*v)).rgb;
  c=mix(c,vec3(.008,.017,.064),smoothstep(.58,.83,v));
  c=mix(vec3(.009,.036,.1),c,smoothstep(-.63,-.31,v));
  c*=vec3(.69,.76,.86);
  c=mix(c,vec3(.24,.022,.052)*(.51+c.b),.87*eclipse);
  c*=1.-.7*storm;
  vec2 q=vec2(u-.189,v-.207);
  float seam=q.x+.32*q.y+.006*sin(q.y*124.);
  q.x-=sign(seam)*eclipse*.028;
  float r=length(q);
  vec3 light=mix(vec3(.48,.8,1.),vec3(1.,.145,.063),eclipse);
  c+=light*(.36*exp(-5.4*r)+.56*exp(-14.*r));
  float relief=texture2D(clouds,q*1.94+vec2(.36,.641)).g;
  vec3 face=light*(1.63+relief*.67+.6*pulse);
  c=mix(c,face,(1.-smoothstep(.132,.134,r))*mix(1.,smoothstep(.002,.013,abs(seam)),eclipse));
  float mist=1.-smoothstep(.02,.72,abs(v-.23));
  vec3 vellum=mix(vec3(.021,.009,.024),vec3(.21,.038,.024),mist);
  c=mix(c,.21*c+vellum*(.31+.74*c.b),printSky.x);
  c=mix(c,vec3(1.46,.78,.31)*(.47+mist*.66),printSky.y);
  gl_FragColor=vec4(c,1.);
 }`
const slate = `
 uniform vec2 player,boss;uniform vec3 printSky; uniform vec2 castAxis;
 uniform vec3 scar;
 uniform sampler2D stone,clouds;
 uniform float rain,storm,eclipse,pulse,lift;
 varying vec2 p;
 ${hash}
 void main(){
  float r=length(p),a=atan(p.x,p.y+.0001);
  vec2 tile=p*vec2(.464,.963);
  tile.x+=.5*mod(floor(tile.y),2.);
  float id=h(floor(tile));
  vec2 g=(.5-abs(fract(tile)-.5))*vec2(2.08,1.);
  float edge=min(g.x,g.y);
  vec3 t=texture2D(stone,p*.11+vec2(.22)*id).rgb;
  vec3 c=mix(vec3(.044,.076,.142),vec3(.134,.206,.299),id*.34+t.g*.63);
  c+=.034*line(edge-.028,.007);
  c*=.35+.65*smoothstep(.002,.022,edge);
  vec2 cells=p*1.06;
  float f=h(floor(cells));
  float age=fract(.73*rain+f*7.);
  float d=length(fract(cells)-.5+.18*vec2(f-.5,h(floor(cells)+.147)-.5));
  float splash=(line(d-.4*age,.002)+.42*line(d-.4*age+.066,.003))*pow(1.-age,2.);
  vec3 q=cameraPosition-vec3(p.x-boss.x,0.,p.y-boss.y);
  vec3 dir=normalize(vec3(-q.x,q.y,-q.z));
  vec2 uv=vec2(atan(dir.x,-dir.z+.0001),asin(dir.y));
  uv.y+=.021*sin(p.y*57.+rain)*t.r+.037*t.g;
  float wet=smoothstep(.25,.74,texture2D(stone,p*.063).g+.15*id);
  vec3 sheen=texture2D(clouds,vec2(.5+uv.x/3.14159,.444+.72*uv.y)).rgb;
  c+=.26*wet*sheen+.26*vec3(.6,.81,1.)*exp(-7.*length(uv-vec2(.189,.207)))*(.47+wet);
  c+=vec3(.12,.21,.26)*splash;
  float border=abs(r-13.);
  float petals=abs(r-(12.71+.61*abs(sin(a*16.))));
  float inlay=line(border-.48,.021)+line(border-.54,.008)+line(petals,.017)+line(r-11.94,.017);
  vec2 k=vec2(sin(a*4.)*r,cos(a*4.)*r);
  inlay+=line(length(k-vec2(0.,2.22))-1.51,.021)*smoothstep(.65,2.,r)+line(r-4.02,.023);
  inlay+=line(r-3.92,.01)+line(length(p)-1.53,.023)*smoothstep(1.42,1.46,length(p-vec2(.4,.33)));
  c=mix(c,vec3(.61,.322,.094)*(.54+t.g),clamp(inlay,0.,1.));
  c*=1.-.38*storm;
  c=mix(c,c*vec3(1.68,.43,.61),eclipse);
  // A short-lived fault in the glaze. Use stage coordinates so the cracks
  // stay on the original tiles while the opponent moves or the camera turns.
  if(scar.z>0.){
   vec2 v=p-scar.xy;
   float sec=scar.z;
   float radius=length(v);
   float theta=atan(v.x,v.y+.00001);
   float norm=radius/3.14;
   float reach=smoothstep(.0,.25,sec);
   float jitter=.32*(t.b-.5)+.052*sin(radius*21.+1.2*sin(radius*11.));
   float seam=theta*2.22817+.16*sin(theta*5.)+jitter;
   float cut=abs(fract(seam)-.5);
   float ridges=abs(fract(seam+.27*sin(radius*3.))-.5);
   float life=(1.-smoothstep(.21,1.22,sec))*(1.-smoothstep(.46,1.,norm/(reach+.001)));
   float vein=min(cut,ridges+.029);
   float rim=line(vein-.027,.009);
   float heat=exp(-2.2*sec)*(.51+.74*t.r);
   vec3 tint=vec3(.36,1.12,2.04);
   c*=1.-.84*life*(.38+.62*line(vein,.046));
   c+=life*heat*tint*(.23+rim+.38*exp(-25.*vein));
  }
  c+=vec3(.82,.27,.078)*exp(-2.3*abs(r-13.69))*pow(max(0.,cos(16.*a-2.0944)),8.)*(1.-eclipse);
  if(printSky.x>0.){
    vec2 local=vec2(dot(p-boss,castAxis),dot(p-boss,vec2(-castAxis.y,castAxis.x)));
    float reflection=exp(-.106*abs(local.y+12.))*(.32+wet+.43*t.r);
    float leaves=cos(local.x*1.48+3.*t.b+1.3*wet);
    vec3 lacquer=c*vec3(.35,.19,.18);
    lacquer+=reflection*vec3(.54,.19,.027)*(.81+.24*leaves);
    lacquer+=printSky.y*vec3(.41,.119,.032)*(.19+wet);
    float shadeTrail=exp(-.48*local.x*local.x)*smoothstep(.0,1.2,-local.y);
    float stain=length(vec2(local.x*.42,(local.y+printSky.z)*.77))+.6*t.g;
    shadeTrail+=.85*(1.-smoothstep(.14,1.85,stain));
    c=mix(c,lacquer*(1.-.56*shadeTrail),printSky.x);
  }
  c*=1.-.79*exp(-2.86*dot(p-boss,p-boss)/(1.+lift))/(1.+.42*lift);
  c*=1.-.71*exp(-3.15*dot(p-player,p-player));
  gl_FragColor=vec4(c,1.);
 }`
export function arena(scene, assets) {
  const roof = new T.Group()
  scene.add(roof)
  const { stone, eaves } = assets
  eaves.colorSpace = T.SRGBColorSpace
  eaves.wrapS = stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.anisotropy = 4
  eaves.anisotropy = 4
  const U = {
    printSky: { value: new T.Vector3() },
    castAxis: { value: new T.Vector2() },
    stone: { value: stone },
    clouds: { value: eaves },
    player: { value: new T.Vector2() },
    boss: { value: new T.Vector2() },
    scar: { value: new T.Vector3() },
  }
  for (const key of ['eclipse', 'storm', 'tick', 'pulse', 'rain', 'lift']) U[key] = { value: 0 }
  const sphere = mesh(
    new T.SphereGeometry(124, 72, 40),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: sky,
    }),
    scene,
  )
  sphere.renderOrder = -5
  mesh(
    new T.CircleGeometry(15.43, 156).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader:
        'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: slate,
    }),
    roof,
  )
  mesh(
    surface(408, 8, (u, v) => {
      const a = TAU * u,
        r = 15.23 + 4.3 * v
      return [r * sin(a), -0.079 - 3.3 * v + 1.66 * v * v + 0.049 * cos(204 * a), r * cos(a)]
    }),
    new T.MeshLambertMaterial({ color: 0x2a4769, side: T.DoubleSide }),
    roof,
  )
  temple(roof, U)
  const random = rng(3217)
  const drops = new T.InstancedMesh(
    surface(3, 3, (u, v) => [
      0.007 * sin(PI * u) * cos(TAU * v),
      u * 0.24,
      0.007 * sin(PI * u) * sin(TAU * v),
    ]),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float rain,storm,eclipse;varying float alpha;
 void main(){
  vec3 p=instanceMatrix[3].xyz;p.y=mod(p.y-rain*(10.+4.*fract(p.x)),14.);
  p.x+=(14.-p.y)*(.11+storm*.19);p+=position;
  p.x-=position.y*(.13+storm*.22);
  vec4 q=modelViewMatrix*vec4(p,1.);
  alpha=.41*smoothstep(1.8,6.,-q.z)*smoothstep(0.,1.,p.y)*(1.-smoothstep(13.,14.,p.y));
  gl_Position=projectionMatrix*q;
 }`,
      fragmentShader: 'varying float alpha; void main(){gl_FragColor=vec4(.59,.81,.99,alpha);}',
    }),
    matchMedia('(pointer:coarse)').matches ? 810 : 2100,
  )
  const m = new T.Matrix4()
  for (let i = 0; i < drops.count; i++)
    drops.setMatrixAt(i, m.makeTranslation(42 * random() - 21, 14 * random(), 38 * random() - 19))
  drops.frustumCulled = false
  roof.add(drops)
  return (f, c, dusk, pulse, lift) => {
    const a = f.cast
    U.rain.value = f.clock
    roof.position.set(-f.ox, 0, -f.oz)
    sphere.position.copy(c.position)
    U.player.value.set(f.x, f.z)
    U.boss.value.set(f.ox, f.oz)
    U.lift.value = lift
    const active = a ?? f.lastStroke
    if (active?.id === 'alibi') {
      const t = active.t
      U.printSky.value.set(
        smooth(0.12, 1.68, t) * (1 - smooth(11.99, 12.94, t)),
        smooth(11.07, 11.26, t) * (1 - smooth(11.59, 12.34, t)),
        13.47 - 4.36 * smooth(7.53, 8.44, t) - 1.82 * smooth(10.98, 11.28, t),
      )
      U.castAxis.value.set(cos(active.yaw), -sin(active.yaw))
    } else U.printSky.value.setScalar(0)
    U.tick.value = f.clock
    U.pulse.value = pulse
    U.storm.value = a?.id === 'murder' ? dusk : 0
    U.eclipse.value = a?.id === 'moonfall' ? dusk : 0
    const scar = U.scar.value
    scar.z = -1
    if (a?.id === 'dive') scar.set(a.endX, a.endZ, a.t - a.beats[0])
  }
}
