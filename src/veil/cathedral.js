import * as T from 'three'
import { surface } from '../mesh'
import { smooth } from '../combat'
import { brush, contact } from './filigree'
import { chapel, greatBell } from './nave'
import { pillarLock } from './duel'
import { requiem } from './requiem'

const { sin, cos, abs, min, max, PI, exp } = Math
const fade = (v, a, b, c, d) => smooth(a, b, v) * (1 - smooth(c, d, v))
const seed = (j) => 0.5 + 0.5 * sin(71.82 * j + sin(4.24 * j))
const shared = `
uniform float ritual, pulse, strike, toll, crash;
varying vec3 world, local, n;
varying vec4 info;
varying float live, fracture, burn;
`
const vaultVert = `
attribute vec4 stamp;
attribute vec3 pivot;
uniform float quiet;
${shared}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  local=position;
  vec3 p=position;
  float r=stamp.y;
  n=normal;
  live=1.;
  fracture=0.;
  burn=0.;
  info=stamp;
  #ifdef USE_INSTANCING
   vec3 radial=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*vec3(0.,0.,1.));
   vec3 eye=cameraPosition-modelMatrix[3].xyz;
   float nearBay=dot(radial.xz,normalize(eye.xz+vec2(.000001)));
   float bay=fract(.41*float(gl_InstanceID)+.3);
   float breakTime=mix(strike-.19,crash-.68,mod(float(gl_InstanceID),2.));
   float begin=.38*bay+.41*pivot.y/19.;
   float appear=smoothstep(begin,begin+.81,ritual);
   float shut=smoothstep(.0,.14,ritual-crash);
   live=(1.-smoothstep(.12,.54,nearBay)*(1.-.34*shut))*smoothstep(.02,.65,appear);
   if(live<.003){gl_Position=vec4(2.,2.,2.,1.);return;}
   p.y-=pow(1.-appear,2.)*(6.+.54*pivot.y);
   burn=4.*appear*(1.-appear);
   float f=ritual-breakTime-.115*r;
   if(stamp.x==4.){
      // Tangible cone around each rose, contracting with the window's last breath.
      live*=1.-smoothstep(-.13,.05,f);
      burn+=smoothstep(-.49,0.,f);
   }else if(stamp.x==3.){
      // Even bays fire through the three marked diameters. The intervening
      // panes stay lit until pressure from the failing roof reaches them.
      float u=max(0.,f);
      fracture=smoothstep(0.,.21,u);
      p-=pivot;
      p.xz=rot((r-.5)*15.*u)*p.xz;
      p.xy=rot((bay-r)*11.*u)*p.xy;
      p*=1.-.61*fracture;
      p+=pivot;
      p.z-=(6.+r*11.)*u;
      p.x+=u*(r-.5)*3.;
      p.y+=u*(4.*r-24.*u);
      live*=1.-smoothstep(.14,.56,u);
      burn+=smoothstep(-.36,0.,f)*(1.-smoothstep(0.,.29,f));
   }else{
      // The capital buckles first. Each gable tips inwards rigidly
      // with its rose and archivolts. The lower arcade shears underneath.
      float d=ritual-crash;
      float hit=d-.113*(bay-.53);
      float t=clamp((hit+.86)/.86,0.,1.);
      float flight=max(.0,hit);
      float fall=t*t;
      float tilt=1.57*fall-.09*sin(19.*flight)*exp(-6.*flight);
      float kick=1.-exp(-flight*5.3);
      float z=p.z-15.48;
      float top=step(7.48,pivot.y);
      if(stamp.x==13.){
        // Ribs from the ceiling drop first and break clear of the tower.
        p.y-=18.*fall;
        p.x*=1.-.36*fall;
        live*=1.-smoothstep(-.49,-.06,hit);
      }else if(pivot.y>15.18&&stamp.x<10.){
        p.z+=7.*fall;
        p.y-=10.*fall;
        live*=1.-smoothstep(-.52,-.09,hit);
      }else if(top>.5){
        vec2 q=vec2(z,p.y-7.48);
        q=rot(tilt)*q;
        p.z=15.48+q.x-.27*fall;
        p.y=7.48+q.y-7.52*fall;
        p.x*=1.-.31*fall;
        p.x+=.38*sin(bay*19.)*fall;
        // Pin the pointed crowns to the outside of the safe nave.
        p.z=max(p.z,6.47+.23*abs(p.x));
        p.y+=.47*sin(bay*32.)*fall;
        p.z+=.43*kick*(r-.5);
        p.x+=kick*(r-.53)*1.29;
        p.y+=flight*(r*4.4-10.1*flight);
        n.zy=rot(tilt)*n.zy;
        live*=1.-smoothstep(.23,.61+.21*r,hit);
      }else{
        vec2 q=rot(fall*1.41)*vec2(z,p.y);
        p.y=q.y-.4*fall-6.*flight*flight;
        p.z=15.48+q.x-.48*fall;
        p.x*=1.-.33*fall;
        n.zy=rot(fall*1.41)*n.zy;
        live*=1.-smoothstep(.06,.39,hit);
      }
      fracture=smoothstep(-.025,.19,hit);
      burn+=smoothstep(-1.53,-.28,d)*(1.-smoothstep(.0,.17,d));
   }
   n=mat3(instanceMatrix)*n;
   p=(instanceMatrix*vec4(p,1.)).xyz;
  #else
   float form=smoothstep(.27,1.34,ritual);
   float drop=clamp((toll+.51)/.51,0.,1.);
   float sway=.48*sin(4.91*(ritual-.94))*exp(-.81*abs(ritual-1.26))
        +.38*sin(4.9*(ritual-9.08))*exp(-1.45*abs(ritual-9.37));
   sway*=1.-.65*quiet;
   if(stamp.x==8.){p.y-=3.71;p.xy=rot(-1.96*sway)*p.xy;p.y+=3.71;}
   p.y-=5.66;
   p.xy=rot(sway)*p.xy;
   p.y+=5.66;
   float post=max(0.,toll);
   float split=1.-exp(-max(.0,post-.034)*6.4);
   if(stamp.x==9.){
     live=1.-smoothstep(-.49,-.14,toll);
     p.xz*=1.+(1.-live)*.41;
   }else{
     vec3 offset=vec3(pivot.x,0.,pivot.z);
     if(length(offset)<.001)offset=vec3(.2,0.,0.);
     vec3 axis=normalize(offset);
     p-=pivot;
     p.xy=rot(split*(r-.5)*4.7)*p.xy;
     p.yz=rot(split*(.58-r)*6.7)*p.yz;
     p*=1.-.78*smoothstep(.16,1.06,post);
     p+=pivot+axis*split*(2.02+1.09*r);
     p.y+=post*(2.66+6.*r-19.*post);
   }
   p*=.84+.19*form+.21*drop;
   p.y+=mix(16.,6.17,form)+1.92*smoothstep(1.41,2.94,ritual)+.32*sin(ritual*2.)+2.04*smoothstep(8.64,10.81,ritual);
   p.y-=9.95*drop*drop;
   live*=form*(1.-smoothstep(.42,.96,post));
   burn=smoothstep(-.99,-.04,toll)+.54*pulse;
   fracture=split;
  #endif
  world=(modelMatrix*vec4(p,1.)).xyz;
  n=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const vaultFrag = `
${brush}
${contact}
${shared}
void main(){
 float gap=separation();
 if(live<.015||gap<-.03||world.y<.005)discard;
 vec3 N=normalize(n+vec3(.000001));
 vec3 V=normalize(cameraPosition-world+vec3(1e-5));
 float rim=pow(1.-min(1.,abs(dot(N,V))),3.);
 float key=max(0.,dot(N,normalize(vec3(-.44,.61,-.64))));
 float spec=pow(abs(dot(N,normalize(V+vec3(.32001,.79001,-.60999)))),16.);
 float s=info.x;
 vec2 uv=info.zw;
 vec2 noise=texture2D(grain,local.xy*.34+local.z*.07).rg;
 float hot=burn*(1.-.49*quiet);
 float a=live;
 vec3 gold=vec3(1.,.46,.158);
 vec3 ruby=vec3(1.,.027,.144);
 vec3 c=vec3(.018,.007,.047)+vec3(.062,.028,.092)*key;
 c+=vec3(.29,.138,.33)*(spec+.6*rim);
 c*=.61+.66*noise.x;
 if(s==10.){
    float mortar=filament(uv.x-.5,.011)*.16;
    c=vec3(.022,.008,.042)+vec3(.21,.106,.189)*(.17+.5*key+.39*spec+.24*rim+noise.y*.38-mortar);
 }else if(s==12.){
    c=vec3(1.31,.026,.117)*(.29+.68*hot+.42*noise.y);
 }else if(s==4.){
   float k=uv.y;
   float facing=abs(dot(N,V));
   float dust=texture2D(grain,vec2(uv.x*2.,uv.y*.04-ritual*.06)).g;
   float lead=pow(.5+.5*sin(50.2655*uv.x),5.);
   a*=smoothstep(.0,.39,facing)*k*k*(.05+.21*dust+.18*lead)*(.66+hot);
   c=mix(vec3(.32,.021,.33),vec3(1.24,.21,.088),dust)*(.81+pulse);
 }else if(s==1.||s==6.||(s>=8.&&s<=9.)||s==11.){
   c=gold*(.12+.36*key+.48*rim+.68*spec+.4*hot+.18*noise.y)+vec3(.46,.21,.39)*spec;
 }else if(s==2.||s==7.){
   c=mix(ruby,vec3(1.5,.78,.42),s==7.?.57:.14)*(.76+1.22*hot+.46*noise.y+1.06*pulse);
 }else if(s==3.){
   // A rose of garnets and amethysts in dark solder. Design stays in
   // glass-local coordinates after the window bursts into flying jewels.
   vec2 v=local.xy-vec2(0.,10.91);
   float phi=atan(v.y,v.x+.00001), d=length(v);
   float rose=1.-smoothstep(2.41,2.57,d);
   vec2 lead=abs(uv-.5);
   float solder=filament(max(lead.x,lead.y)-.5,.014);
   float facet=abs(fract(local.y*.43+abs(local.x)*.52)-.5);
   float quill=abs(fract(local.y*.43-abs(local.x)*.52)-.5);
   float petal=abs(sin(4.*phi))*d-.91*sin(d*1.32);
   float fire=filament(petal,.069)*rose;
   float jewel=filament(min(facet,quill),.036);
   float m=.45+.35*sin(local.y*.94+2.*abs(local.x))+.25*sin(13.*info.y);
   c=mix(vec3(.099,.021,.55),ruby,smoothstep(.16,.89,m));
   c=mix(c,mix(vec3(.84,.009,.047),vec3(1.,.41,.083),max(fire,1.-smoothstep(.2,.84,d))),rose);
   c*=.39+noise.x*.74+noise.y*.35;
   c+=gold*(.17*jewel+.72*fire);
   c*=1.-.69*solder;
   c*=.41+1.66*hot+.21*pulse;
   c+=fracture*vec3(1.18,.368,.23)*(solder+noise.x*.18);
 }else if(s==5.){
   float angle=atan(local.z,local.x+.00001);
   float scroll=abs(fract((local.y+.17*cos(angle*24.))*5.)-.5);
   float etch=filament(scroll,.064)*smoothstep(1.32,1.74,local.y)*(1.-smoothstep(3.2,3.69,local.y));
   float shine=pow(.5+.5*cos(angle*6.+.72*local.y+sin(ritual*2.)),6.);
   c*=.54;
   c+=gold*(.036+.16*shine+.082*etch)+ruby*(.09+hot)*(.06+rim+.25*etch);
   c+=vec3(2.6,.92,.6)*smoothstep(-.08,.022,toll)*(1.-smoothstep(.02,.27,toll))*(rim+.48*etch+.21);
   c+=gold*smoothstep(.8,1.,1.-local.y*.61)*(.42+2.*hot);
 }
 #ifdef USE_INSTANCING
 if(s!=3.&&s!=4.){
   float d=ritual-crash;
   if(d>-.16){
     float ash=texture2D(grain,world.xz*.147+local.xy*.094).x;
     float edge=ash+.25*noise.y-1.18*smoothstep(.068,.58,d);
     if(edge<0.)discard;
     c+=vec3(1.39,.017,.081)*(1.-smoothstep(.028,.093,edge));
     a*=1.-.89*smoothstep(.026,.34,d);
   }
   float hush=smoothstep(-.96,-.16,d)*(1.-smoothstep(.0,.17,d));
   c*=1.-.54*hush;
   c+=vec3(.91,.051,.154)*hush*(.34*rim+.014);
   c+=vec3(1.68,.62,.33)*exp(-12.*abs(d))*rim*(1.-.63*quiet);
   c*=1.-.52*fracture;
 }
 #else
 float seal=abs(fract(atan(local.z,local.x+.0001)*1.909859+.055*sin(11.*local.y)+.032*sin(local.y*22.)+.5)-.5);
 float split=filament(seal,.012)*smoothstep(-.83,-.19,toll);
 c*=1.-.66*smoothstep(-.92,-.12,toll);
 c+=split*vec3(2.09,.19,.073)+ruby*.49*rim*hot;
 #endif
 c+=hot*(.02+.13*rim)*ruby+vec3(.27,.03,.075)*pulse*(.1+.53*rim);
 c*=1.-.69*smoothstep(28.,44.,distance(cameraPosition,world));
 a*=sightline(world)*smoothstep(-.04,.13,gap);
 if(a<.003)discard;
 gl_FragColor=vec4(clamp(c,vec3(0.),vec3(4.8)),a);
}`

const gold = 0xffaf58,
  cerise = 0xff1c54,
  pearl = 0xffecce,
  violet = 0xb073ff
function windowLight(small) {
  const g = surface(1, small ? 16 : 32, (v, u) => {
    const r = 2.44 + 1.26 * (1 - v)
    return [
      r * sin(2 * PI * u),
      0.42 + 10.49 * v + r * 0.65 * cos(2 * PI * u),
      6.9 + 8.22 * v - r * 0.45 * cos(2 * PI * u),
    ]
  })
  const uv = g.getAttribute('uv'),
    stamps = [],
    centres = []
  for (let i = 0; i < uv.count; i++) {
    stamps.push(4, 0, uv.getY(i), uv.getX(i))
    centres.push(0, 10.91, 15.41)
  }
  g.setAttribute('stamp', new T.Float32BufferAttribute(stamps, 4))
  g.setAttribute('pivot', new T.Float32BufferAttribute(centres, 3))
  return g
}
export function cathedral(effects, draw, boss, pipe, small, chips) {
  const group = new T.Group()
  group.name = 'Vespers of Ruin'
  group.visible = false
  effects.add(group)
  const uniforms = {
    ...draw.uniforms,
    ritual: { value: 0 },
    pulse: { value: 0 },
    strike: { value: 0 },
    toll: { value: 0 },
    crash: { value: 0 },
  }
  function mesh(name, geometry, count = 0) {
    const mat = new T.ShaderMaterial({
      vertexShader: vaultVert,
      fragmentShader: vaultFrag,
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
    const m = count ? new T.InstancedMesh(geometry, mat, count) : new T.Mesh(geometry, mat)
    m.name = name
    m.frustumCulled = false
    m.renderOrder = 3
    group.add(m)
    return m
  }
  const church = mesh('Chancels', chapel(small), 12)
  const mat = new T.Matrix4()
  for (let i = 0; i < 12; i++) church.setMatrixAt(i, mat.makeRotationY((i * PI) / 6))
  const rays = mesh('Stained light', windowLight(small), 12)
  rays.material.depthWrite = false
  rays.material.blending = T.AdditiveBlending
  rays.material.side = T.FrontSide
  rays.renderOrder = 4
  for (let i = 0; i < 12; i++) rays.setMatrixAt(i, mat.makeRotationY((i * PI) / 6))
  const bell = mesh('Passing bell', greatBell(small))
  bell.renderOrder = 4
  const attacks = requiem(group, uniforms, small)
  const hand = new T.Vector3()
  function strikeHands(f, t, k) {
    for (let i = 0; i < 2; i++) {
      const b = i ? boss.bones.LeftHand : boss.bones.RightHand
      b.getWorldPosition(hand)
      const x = hand.x + f.ox,
        z = hand.z + f.oz,
        y = hand.y
      const h = 0.116 + 0.079 * k
      draw.shard(x, y + 0.06, z, t * 2, t, t * 0.7, h, h * 1.41, h, i ? cerise : gold, 1, 2 + k, 2)
      for (let j = 0; j < 3; j++) {
        const a = j * 2.0944 + t * 2.7
        const r = 0.19 + 0.09 * k
        draw.shard(
          x + r * sin(a),
          y + 0.14 * sin(t * 4 + j),
          z + r * cos(a),
          a,
          t,
          t,
          0.026,
          0.071,
          0.028,
          pearl,
          1,
          1.35,
          1,
        )
      }
    }
  }
  function strike(p, i, d, quiet) {
    const lock = fade(d, -pillarLock, -0.56, -0.26, 0.012)
    if (lock > 0) {
      for (let j = 0; j < 8; j++) {
        const theta = p.yaw + ((j + 0.5) * PI) / 4,
          x = sin(theta),
          z = cos(theta)
        const r = p.w * 1.063
        const y = 0.32 + 1.07 * lock
        draw.shard(
          p.x + x * r,
          y,
          p.z + z * r,
          0,
          theta,
          0,
          0.17 * lock,
          0.68 * lock,
          0.11 * lock,
          j % 2 ? gold : cerise,
          lock,
          0.91,
          j,
        )
      }
    }
    if (d < -0.02 || d > 1.15) return
    chips(p.x, 0.13, p.z, d, 3.03, 2.37, i ? 18 : 36, i ? cerise : gold)
    if (!quiet && !i && d < 0.3) pipe.focusImpact(p.x, 0.4, p.z, d, 0.74, false)
  }
  function update(f, camera, quiet) {
    const a = f.cast
    group.visible = a?.id === 'vespers'
    if (!group.visible) return
    const t = a.t,
      b = a.beats,
      crash = t - b[4],
      toll = t - b[5]
    let power = 0
    for (let j = 0; j < b.length; j++) {
      const d = t - b[j]
      power = max(power, fade(d, -0.055, 0, 0.051, 0.42))
    }
    group.position.set(-f.ox, 0, -f.oz)
    church.rotation.y = rays.rotation.y = a.yaw
    rays.visible = crash < -0.14
    church.visible = crash < 1.39
    bell.rotation.y = a.yaw + 0.042 * sin(2 * t)
    bell.visible = toll < 1.33
    attacks(a, camera, crash, toll)
    uniforms.ritual.value = t
    uniforms.strike.value = b[0]
    uniforms.crash.value = b[4]
    uniforms.toll.value = toll
    uniforms.pulse.value = (power + 0.74 * fade(t, 1.18, 1.26, 1.35, 1.94)) * (quiet ? 0.42 : 1)
    if (t > 0.41 && toll < 0.44) strikeHands(f, t, power)
    if (!quiet && abs(t - b[0]) < 0.23) pipe.focusImpact(0, 0.68, 0, t - b[0], 0.53, false)
    for (let i = 1; i <= 3; i++) {
      const d = t - b[i]
      if (d < -pillarLock || d > 0.73) continue
      for (let j = 0; j < i; j++) strike(a.marks[i][j], j, d, quiet)
    }
    if (!quiet && abs(crash) < 0.3) pipe.focusImpact(0, 1.1, 0, crash, 0.98, false)
    if (!quiet && abs(toll) < 0.3) pipe.focusImpact(0, 1.13, 0, toll, 1.26, false)
    if (toll >= 0 && toll < 1.2) chips(0, 0.22, 0, toll, 6.72, 6.13, 42, gold)
  }
  update.dispose = () => {
    effects.remove(group)
    const geometries = new Set()
    for (const m of group.children) {
      m.material.dispose()
      if (m.isInstancedMesh) m.dispose()
      geometries.add(m.geometry)
    }
    for (const geometry of geometries) geometry.dispose()
  }
  return update
}
