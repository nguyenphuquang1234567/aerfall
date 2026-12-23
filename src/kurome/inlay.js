import * as T from 'three'
import { mesh } from '../mesh'
import { dancer } from './duel'
import { music } from './score'
import { clamp } from '../combat'
// The remaining shared inlays are the two movements of the waltz.
const lifetime = {
  partner: 0.204,
  chandelier: 1.44,
}
export function inlay(parent, stave) {
  const U = {
    stave: { value: stave },
    turn: { value: 0 },
    beat: { value: 0 },
    motion: { value: 1 },
    center: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    r: { value: 0 },
    mode: { value: 0 },
    time: { value: 0 },
    age: { value: 0 },
    life: { value: 0 },
    progress: { value: 0 },
  }
  const o = mesh(
    new T.CircleGeometry(14.16, 128),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: U,
      vertexShader: `varying vec2 deck;void main(){deck=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 varying vec2 deck;uniform vec2 center,axis;uniform float time,progress,age,life,r;uniform int mode;
 float ink(float d,float w){float a=max(.013,fwidth(d)*.7);return 1.-smoothstep(w-a,w+a,abs(d));}
 ${music}
 uniform float motion;
 void main(){
   vec2 q=deck-center;float x=dot(q,axis),z=dot(q,vec2(-axis.y,axis.x)),d=length(q);
   float edge=d-r;bool refuge=edge<0.;
   float f=max(fwidth(edge),.025);
   float danger=smoothstep(-f,f,edge);
   float pulse=smoothstep(.58,.96,progress);
   float di=edge;
   float trim=ink(di,.046)+.51*ink(abs(di)-.225,.018);
   float stitches=ink(abs(di)-.4,.029)*smoothstep(.18,.36,cos(2.87*(deck.x+deck.y)));
   float grain=.04*cos(3.*deck.y+sin(3.*deck.x+time))+.07*cos(1.45*deck.x+1.25*deck.y);
   vec3 blood=mix(vec3(.22,.003,.04),vec3(.82,.028,.056),.34+.54*pulse+grain);
   vec3 ivory=vec3(.09,.56,.54)+.17*grain;
   float velvet=exp(-abs(di)*1.68);
   vec3 col=mix(blood,ivory,refuge?1.:0.)*(.63+velvet*.53);
   col+=(trim+stitches*.65)*(refuge?vec3(.99,2.03,1.71):vec3(1.99,.72,.37));
   float a=max(danger*(.5+.18*pulse),refuge?.55:0.);
   a=max(a,clamp(trim+.48*stitches,0.,1.));
   // A short furl of embroidery along the edge, leaving the interior clear.
   col+=vec3(.7,.37,.21)*ink(di-.11,.024)*smoothstep(.09,.65,sin((x-z)*1.6-4.*time));
   float decay=1.-smoothstep(.02,life,age);
   if(mode>=7&&mode<=8){
     float press=smoothstep(-.028,.01,age)*(1.-smoothstep(.035,.46,age))*mix(.42,1.,motion);
     float hush=smoothstep(-.17,-.093,age)*(1.-smoothstep(-.041,.0,age));
     vec3 fill=barrel(deck,max(press,beat*mix(.42,1.,motion)),float(mode-7));
     fill*=1.-.63*hush;
     fill+=vec3(.65,.143,.067)*exp(-abs(edge)*1.16);
     fill+=vec3(1.46,.57,.17)*(trim+.41*stitches);
     if(refuge){
        vec2 q=deck-center;
        vec2 p=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
        float mark=ward(p*0.75);
        col=vec3(.021,.225,.279)+vec3(.044,.217,.176)*exp(-abs(di));
        col+=vec3(.57,1.29,1.22)*(trim+.31*stitches+ink(mark,.084));
        col*=.38+.62*smoothstep(-.12,.02,mark);
     }else col=mix(col,fill,danger);
     a=max(a,danger*.893);
     if(refuge)a=max(a,.77);
   }
   gl_FragColor=vec4(col,a*smoothstep(.0,.088,progress)*decay);
 }`,
    }),
    parent,
  )
  o.rotation.x = -Math.PI / 2
  o.position.y = 0.032
  o.renderOrder = 2
  return (a, p, reduced) => {
    const life = lifetime[p?.kind] ?? 0.29
    U.life.value = life
    U.motion.value = reduced ? 0 : 1
    o.visible = !!p && !p.canceled && a.t - p.time < life
    if (!o.visible) return
    U.center.value.set(p.x, p.z)
    const axis = p.yaw
    U.axis.value.set(Math.cos(axis), -Math.sin(axis))
    U.r.value = p.r
    if (a.id === 'ball') {
      U.turn.value = dancer(a, a.t)
      const elapsed = a.t - a.beats[Math.max(0, a.fired - 1)]
      U.beat.value = a.fired > 0 ? Math.max(0, 1 - elapsed * 3.03) : 0
    }
    U.time.value = a.t
    U.age.value = a.t - p.time
    U.progress.value = clamp((a.t - p.start) / Math.max(0.01, p.time - p.start))
    U.mode.value = p.kind === 'partner' ? 7 : 8
  }
}
