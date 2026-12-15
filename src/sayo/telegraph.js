import * as T from 'three'
import {rim as arenaRadius} from '../rift/duel'
import { mesh } from '../mesh'
import { arts, gap, front, wave, featherPass, holdTime, dodgeRadius } from './duel'
const ids = Object.keys(arts)
// Exact transverse and longitudinal projections also used in danger().
// Feather walls have a soft preview extending to the back edge of the arena.
const code = `
 varying vec2 p;
 uniform vec2 origin,aim,heel;
 uniform float heading,time,reach,age,shift,crest,progress,watch,failed;
 uniform int mode,second;
 float line(float x,float w){return 1.-smoothstep(w,w+max(.009,fwidth(x)),abs(x));}
 void main(){
  if(mode>=2 && mode<=4 && length(p)>${arenaRadius})discard;
  vec2 d=p-origin,t=vec2(cos(heading),-sin(heading));
  float u=dot(d,t), v=dot(d,vec2(-t.y,t.x)),r=length(d);
  float sd=200.,preview=0.,safe=200.,accent=0.;
  if(mode==0){
    sd=max(max(-.85-v,v-reach-1.13),second==0?abs(u)-1.14:abs(abs(u)-2.96)-1.24);
  }else if(mode==1){
    sd=max(r-(second==0?4.3:5.13),(second==0?-v:v)-.27*r);
  }else if(mode==2){
    sd=second==0?min(abs(u),abs(abs(u)-4.2))-.68:abs(u)-2.95;
  }else if(mode==3){
    float dist=length(p-aim);
    sd=age<.26?dist-3.2:abs(dist-crest)-.64;
  }else if(mode==4){
    if(second==1){
      sd=2.89-abs(u);
      safe=-sd;
    }else{
      safe=abs(u-shift)-2.18;
      sd=max(-safe,abs(v-crest)-1.04);
      preview=step(0.,safe)*step(crest-1.04,v)*(.9+.1*sin(4.*v-16.*time));
    }
  }else{
   sd=length(p-aim)-${dodgeRadius};
   if(watch>.5){
    if(failed>.5){preview=.81;sd=min(sd,length(p-heel)-.58);}
    else if(sd>0.)safe=length(p-heel)-.59;
   }
   accent=line(sd-(1.-progress)*4.3,.023);
  }
  float rim=line(sd,.041)+.59*line(sd+.143,.015);
  float ink=.5+.5*sin(8.*abs(sd)-15.*time+2.*sin(v*4.+u*2.2));
  float brush=line(fract(1.48*sd-time*.61+.14*sin(u+v))-.5,.024);
  float hit=1.-smoothstep(.0,.14,abs(age));
  float inside=1.-smoothstep(-.013,.014,sd);
  float alpha=max(.31*preview,inside*(.37+.24*progress+.081*ink+.12*brush));
  alpha=clamp(alpha+.79*rim+.38*accent,0.,1.);
  vec3 c=mix(vec3(.61,.015,.045),vec3(.98,.104,.041),progress)+rim*vec3(1.16,.79,.29)+hit*vec3(.19,.04,.041);
  if(safe<.043&&sd>=0.){
   float glint=line(safe,.048)+.47*line(safe+.136,.019);
   c=vec3(.43,.81,1.)+glint*.97;
   alpha=max(alpha,.21+.64*glint);
  }
  if(alpha<.002)discard;
  gl_FragColor=vec4(c,alpha);
 }`
export function stencil(scene) {
  const U = {
    origin: { value: new T.Vector2() },
    aim: { value: new T.Vector2() },
    heel: { value: new T.Vector2() },
  }
  for (const k of [
    'heading',
    'time',
    'mode',
    'reach',
    'age',
    'shift',
    'crest',
    'progress',
    'watch',
    'failed',
    'second',
  ])
    U[k] = { value: 0 }
  const ground = mesh(
    new T.CircleGeometry(13.81, 128).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: U,
      depthWrite: false,
      transparent: true,
      vertexShader:
        'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: code,
    }),
    scene,
  )
  ground.name = 'Sayo · dry ink'
  return (f) => {
    const a = f.cast
    ground.visible = false
    if (!a || a.extra) return
    const { id, t, beats } = a
    let i = beats.findIndex((b) => t < b)
    if (id === 'wire' && t < 2.35) i = 0
    if (id === 'dive' && t < a.length) i = 0
    if (id === 'murder') i = featherPass(a)
    if (i < 0) return
    const m = a.marks[i]
    if (id === 'silence' && !m) return
    const age = t - beats[i]
    ground.visible = true
    ground.position.set(-f.ox, 0.019, -f.oz)
    U.time.value = t
    U.age.value = age
    U.mode.value = ids.indexOf(id)
    U.heading.value = a.yaw
    U.origin.value.set(a.x, a.z)
    U.aim.value.set(m?.x ?? a.endX ?? 0, m?.z ?? a.endZ ?? 0)
    U.heel.value.set(m?.px ?? 0, m?.pz ?? 0)
    U.reach.value = a.reach || 0
    U.shift.value = gap(a, i)
    U.watch.value = Number(!!m?.watch)
    U.failed.value = Number(!!m?.moved)
    U.crest.value = id === 'murder' ? front(age) : wave(Math.max(0.39, age))
    U.second.value = +(id === 'murder' ? i === 3 : i > 0)
    const start = id === 'wire' && i ? 2.35 : i ? beats[i - 1] : 0
    U.progress.value = Math.min(1, (t - start) / (beats[i] - start - (m ? holdTime : 0)))
  }
}
