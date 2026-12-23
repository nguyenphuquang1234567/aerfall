import { combAngle, combOffset, pitch, toothWidth, noteIndex, plumeSize, lockPlume } from './keepsake'
import * as T from 'three'
import {
  opening,
  measure,
  buttress,
  towerLock,
  towerRadius,
  coverWidth,
  shadowStart,
  shadowEnd,
  thrustRange,
  foilWidth,
  cutRadius,
  sealRadius,
  lockLead,
} from './duel'
import { smooth } from '../combat'
export const depthGLSL = `
 uniform sampler2D zBuffer;
 uniform vec2 pixels;
 float zView(float z){return 10.8/max(.001,180.-z*179.94);}
 float clearance(){
  return zView(texture2D(zBuffer,gl_FragCoord.xy/max(pixels,vec2(1.))).x)-zView(gl_FragCoord.z);
 }`
export const names = ['foil', 'rose', 'well', 'moth', 'palace', 'verdict', 'waltz', 'swan']
// The symbol is also the hit area. Use signed distances, negative on the
// dangerous side, in the same fixed court coordinates as danger().
export function inlay(group, pipe) {
  const u = {
    zBuffer: pipe.depth,
    pixels: pipe.size,
    lock: { value: 0 },
    mode: { value: 0 },
    beat: { value: 0 },
    rem: { value: 0 },
    force: { value: 0 },
    clock: { value: 0 },
    extent: { value: 0 },
    halfSpan: { value: foilWidth },
    limits: { value: new T.Vector2(shadowStart, shadowEnd) },
    origin: { value: new T.Vector2() },
    normal: { value: new T.Vector2() },
    p: { value: Array.from({ length: 3 }, () => new T.Vector3()) },
  }
  const plane = new T.Mesh(
    new T.PlaneGeometry(28, 28).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 plan;void main(){plan=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${depthGLSL}
 uniform int mode,beat;
 uniform vec3 p[3];
 uniform vec2 origin,normal,limits; uniform float halfSpan;
 uniform float rem,force,extent,clock,lock;
 varying vec2 plan;
 float line(float r,float w){return 1.-smoothstep(w,w+max(.009,min(.12,fwidth(r))),abs(r));}
 void main(){
 vec2 v=plan-origin;
 float d=length(v),x=dot(v,normal),y=dot(v,vec2(-normal.y,normal.x));
 float h=13.46-length(plan);
 float z=clearance();
 if(h<0.||z<0.)discard;
 float r=0.,show=1.,dec=0.,a=atan(v.y,v.x+.0001);
 float tick=1.-smoothstep(0.,.94,rem);
 bool home=false;
 if(mode==0){
   r=beat==2? d-5.12:max(abs(x)-halfSpan,max(-y-1.26,y-extent));
   if(beat<2){
    dec=line(fract((y+abs(x)*.69)*.41-2.8*clock)-.5,.018);
    dec+=2.1*line(y+abs(x)*.67-extent+.12,.045);
   }
 }else if(mode==1){
   r=d-2.32;
   if(beat==3)r=min(length(plan-p[2].xy),min(length(plan-p[0].xy),length(plan-p[1].xy)))-4.29;
   dec=line(sin(a*5.+d*.21)*.86+d-1.37,.033);
 }else if(mode==2){
   home=beat==1;r=(d-extent)*(home?-1.:1.);
   dec=line(fract(d*.66+.16*sin(a*12.)+(home?1.:-1.)*clock*1.93)-.5,.013);
 }else if(mode==3){
   r=y-d*cos(.55); home=true;
   dec=line(fract(atan(x,y+.00001)*6.366)-.5,.014);
 }else if(mode==4){
   if(beat<3){
    r=d-extent;
    dec=line(max(abs(x),abs(y))-.94,.043)+line(abs(x)+abs(y)-1.33,.043);
   }else{
    // An umbra starts at the foot of the lit tower, away from the window.
    r=min(extent-abs(x),min(y-limits.x,limits.y-y));
    home=true;
    dec=(line(fract(.62*(y+.8*abs(x))-clock*.96)-.5,.023)+.24)*(r>0.?1.:0.);
   }
 }else if(mode==6){
   float across=abs(mod(x-extent+${pitch / 2},${pitch})-${pitch / 2});
   r=across-${toothWidth};
   float inlay=max(0.,1.-across*1.13);
   float key=abs(fract(y*.39+.5)-.5);
   dec=line(key+.36*across-.38,.023)*inlay+.6*line(across-.86,.028);
   dec+=line(fract((y+across*.59)*.42-clock*2.4)-.5,.022)*inlay;
 }else if(mode==7){
   home=beat>=3;
   float contour=abs(y)/1.24+x*x/max(.01,extent)-extent;
   r=home?-contour:contour;
   float rachis=x-.15*sin(1.7*y);
   float vane=fract((y-abs(rachis)*.91)*1.72);
   dec=(line(rachis,.036)+.45*line(vane-.54,.042))*(1.-smoothstep(-.67,-.21,contour));
 }else{
   r=d-extent;
   if(beat<3){
    for(int i=0;i<3;i++){
      vec2 q=plan-p[i].xy;
      float m=length(q),b=atan(q.x,q.y+.0001),j=abs(sin(4.*b));
      float filigree=line(m-(1.52+.36*j),.032)+line(m-(1.07-.74*j),.034)+line(m-2.21,.026);
      float token=(filigree+exp(-m*m*.64)*.44+.24*line(m-1.99,.08))*p[i].z;
      dec+=token;
    }
   }
 }
 float danger=1.-smoothstep(-.045,.045,r);
 float fall=home?1.:1.-smoothstep(.08,1.24,r);
 float hair=line(r,.024)+.59*line(r+.207,.012);
 float blaze=exp(-abs(r)*3.82);
 float wave=line(r+max(0.,rem)*2.66,.044);
 float pattern=.5+.5*cos(plan.x*9.+plan.y*8.+sin(a*4.+clock)*2.);
 float textureA=sin(6.3*plan.y+clock*2.3+sin(plan.x*7.2))*sin(plan.x*3.9+plan.y);
 vec3 ink=mix(vec3(.078,.002,.036),vec3(.76,.029,.068),(.18+.38*tick+.25*pattern+.12*textureA));
 if(mode==5&&beat<3&&lock<.5)ink=mix(ink,vec3(.24,.052,.018),.66);
 vec3 gold=vec3(1.76,.69,.22);
 vec3 ok=vec3(.018,.57,.69)*(.56+.2*textureA+.22*pattern);
 vec3 tint=mix(ok,ink,danger);
 if(mode==4&&beat>=3){
  tint=mix(vec3(.014,.62,.84),vec3(.29,.015,.052)+.29*ink,danger);
 }
 if(mode==7&&home){
   tint=mix(vec3(.008,.64,1.06),vec3(.12,.009,.063)+ink*.13,danger);
 }
 if(mode!=5)tint+=dec*mix(vec3(.11,.51,.78),vec3(.46,.12,.054),danger);
 tint+=mix(vec3(.22,1.24,1.49),gold,smoothstep(-.046,.006,-r))*(hair+blaze*(.19+tick*.48)+wave*.42);
 float alpha=max((.53+.15*tick)*mix(home?.45:.0,1.,danger),min(1.,hair+blaze*.63+wave*.71))*fall;
 if(mode==4&&beat>=3)alpha=max(alpha,.69-.32*danger);
 if(mode==7&&home)alpha=max(alpha,.81-.44*danger);
 if(mode==5&&lock<.5)alpha*=.47;
 if(mode==5&&dec>.0){
  tint+=dec*vec3(1.64,.93,.19);
  alpha=max(alpha,min(.92,dec*2.25));
 }
 gl_FragColor=vec4(tint,alpha*force*smoothstep(.0,.13,h)*smoothstep(0.,.041,z));
 }`,
    }),
  )
  plane.name = 'Court warning'
  plane.renderOrder = -10
  group.add(plane)
  const preview = {}
  return (a, f) => {
    const i = a?.fired ?? 0,
      m = names.indexOf(a?.id)
    plane.visible = !!a && i < a.beats.length && !(m === 5 && i === 4) && !f.cueing
    if (!plane.visible) return
    const p = a.spots[i],
      rem = a.beats[i] - a.t
    let x = a.x,
      z = a.z,
      yaw = a.yaw,
      ext = 0
    if (m === 0 || (m === 1 && i < 3) || (m === 5 && i < 3)) {
      x = p?.x ?? f.x
      z = p?.z ?? f.z
      if (m === 0) {
        x = p?.x ?? f.ox
        z = p?.z ?? f.oz
        yaw = p?.yaw ?? Math.atan2(f.x - x, f.z - z)
        ext = p?.range ?? thrustRange(x, z, Math.sin(yaw), Math.cos(yaw), Math.hypot(f.x - x, f.z - z))
      }
    }
    if (m === 1 && i === 3)
      for (let j = 0; j < 3; j++) {
        const b = a.spots[j]
        u.p.value[j].set(b.x, b.z, 1)
      }
    if (m === 5) {
      ext = i === 3 ? 5.62 : cutRadius
      for (let j = 0; j < 3; j++) {
        const b = a.seals[j]
        u.p.value[j].set(b.x, b.z, b.cut || i === 3 ? 0 : sealRadius / 2.28)
      }
    }
    if (m === 6) {
      yaw = combAngle(a, i)
      ext = combOffset(i)
    }
    if (m === 7) {
      const j = noteIndex(i),
        note = a.spots[j]
      x = note?.x ?? f.x
      z = note?.z ?? f.z
      yaw = note?.yaw ?? a.yaw + a.side * (j - 1) * 0.64
      ext = plumeSize(i)
    }
    if (m === 2) ext = measure(a, i)
    if (m === 3) yaw = opening(a, i)
    if (m === 4) {
      const b = a.spots[i % 3] ?? buttress(a, i, f.x, f.z, preview)
      x = b.x
      z = b.z
      yaw = Math.atan2(b.s, b.c)
      ext = i < 3 ? towerRadius : coverWidth(i)
    }
    const active =
      (m === 7 && i < 3 && rem > lockPlume) ||
      (m === 4 && i < 3 && rem > towerLock) ||
      (m === 0 && !p) ||
      (m === 1 && i < 3 && !p) ||
      (m === 5 && i < 3 && rem > lockLead)
    u.lock.value = active ? 0 : 1
    u.mode.value = m
    u.beat.value = i
    u.rem.value = rem
    u.clock.value = a.t
    u.force.value =
      smooth(0, 0.13, a.t - (i ? a.beats[i - 1] : a.prologue)) * (active && m !== 5 ? 0.44 : 1)
    u.origin.value.set(x, z)
    u.normal.value.set(Math.cos(yaw), -Math.sin(yaw))
    u.extent.value = ext
    plane.position.set(-f.ox, 0.039, -f.oz)
  }
}
