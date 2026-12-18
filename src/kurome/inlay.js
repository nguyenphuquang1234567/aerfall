import * as T from 'three'
import { mesh } from '../mesh'
import { dancer } from './duel'
import { tracing } from './shroud'
import { music } from './score'
import { embroidery } from './mortuary'
import { clamp } from '../combat'
// Positive inside the cut. The physical footprint is taken from duel.order,
// including the snapped trail, open half-planes and each individual coffin.
const type = [
  'legacy',
  'close',
  'open',
  'past',
  'future',
  'coffin',
  'revenant',
  'partner',
  'chandelier',
  'hand',
  'suture',
  'thrall',
  'sever',
]
const lifetime = {
  partner: 0.204,
  chandelier: 1.44,
  revenant: 0.6,
  coffin: 0.239,
  close: 0.235,
  open: 0.71,
  past: 0.235,
  future: 0.71,
  hand: 0.23,
  suture: 0.24,
  thrall: 0.18,
  sever: 1.49,
}
export function inlay(parent, crest, stave, plates, noise) {
  const U = {
    impressions: { value: plates },
    grain: { value: noise },
    stave: { value: stave },
    turn: { value: 0 },
    beat: { value: 0 },
    engraving: { value: crest },
    motion: { value: 1 },
    center: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    r: { value: 0 },
    inner: { value: 0 },
    nodes: { value: Array.from({ length: 8 }, () => new T.Vector2()) },
    count: { value: 0 },
    mode: { value: 0 },
    white: { value: -1 },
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
 varying vec2 deck;uniform vec2 center,axis,nodes[8];uniform float time,progress,age,life,r,inner;uniform int count,mode,white;
 float ink(float d,float w){float a=max(.013,fwidth(d)*.7);return 1.-smoothstep(w-a,w+a,abs(d));}
 ${music}
 ${embroidery}
 ${tracing}
 void main(){
   vec2 nearestNode=vec2(0.);
   vec2 q=deck-center;float x=dot(q,axis),z=dot(q,vec2(-axis.y,axis.x)),d=length(q);
   float edge=r-d,altar=-99.;bool refuge=false;
   if(mode==0)edge=min(r-d,d-inner);
   if(mode==1||mode==2){edge=min(.69*z+1.14-abs(x),z+1.1); if(mode==2)edge=-edge;}
   if(mode==7||mode==8)edge=-edge;
   if(mode==3||mode==4||mode==5||mode==6||mode==10||mode==11||mode==12){
    edge=-99.;
    for(int j=0;j<8;j++){
      if(j>=count)break;
      vec2 p=deck-nodes[j];
      float m=r-length(p),a=abs(dot(p,axis)),b=abs(dot(p,vec2(-axis.y,axis.x)));
      if(mode==11)m=r-a;
      if(mode==5||mode==6)m=min(min(r-a,inner-b),r+inner-.77-a-b);
      if(j==white)altar=m;else if(m>edge){edge=m;nearestNode=p;}
    }
    if(mode==4||mode==12)edge=-edge;
   }
   refuge=(mode==4||mode==7||mode==8||mode==12||mode==2)&&edge<0. || (mode==5&&altar>0.);
   float f=max(fwidth(edge),.025);
   float danger=smoothstep(-f,f,edge);
   if((mode>=1&&mode<=4)||(mode>=9&&mode<=11)){
      vec2 delta=vec2(dot(nearestNode,axis),dot(nearestNode,vec2(-axis.y,axis.x)));
      gl_FragColor=shroud(vec2(x,z),delta,edge,danger,refuge);
      return;
   }
   float pulse=smoothstep(.58,.96,progress);
   float di=refuge&&mode==5?altar:edge;
   float trim=ink(di,.046)+.51*ink(abs(di)-.225,.018);
   float stitches=ink(abs(di)-.4,.029)*smoothstep(.18,.36,cos(2.87*(deck.x+deck.y)));
   float grain=.04*cos(3.*deck.y+sin(3.*deck.x+time))+.07*cos(1.45*deck.x+1.25*deck.y);
   vec3 blood=mix(vec3(.22,.003,.04),vec3(.82,.028,.056),.34+.54*pulse+grain);
   vec3 ivory=vec3(.09,.56,.54)+.17*grain;
   float velvet=exp(-abs(di)*1.68);
   vec3 col=mix(blood,ivory,refuge?1.:0.)*(.63+velvet*.53);
   col+=(trim+stitches*.65)*(refuge?vec3(.99,2.03,1.71):vec3(1.99,.72,.37));
   if(mode==12){
     float a=atan(deck.y,deck.x+1e-6)+time*(mode==12?0.:.128);
     float rho=length(deck);
     float scallop=abs(fract(a*1.27323954)-.5);
     float spear=rho*(.31+scallop);
     float ribs=ink(abs(spear-4.74)+.38*abs(rho-8.5)-1.94,.032);
     float relief=.24*sin(8.*a+rho*.48)+.32*cos(spear*4.+time*.37);
     col*=.78+.22*velvet+relief*.33;
     col+=danger*(.72*vec3(.52,.18,.052)*ribs+vec3(.35,.07,.04)*ink(scallop-.21-.12*sin(rho*.96),.004))*smoothstep(4.,10.,rho);
     if(mode==12&&refuge){
       float nearest=100.;
       for(int j=0;j<2;j++){
         vec2 delta=deck-nodes[j];
         vec2 palm=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)));
         nearest=min(nearest,length((palm-vec2(0.,-.5))*vec2(.92,.81))-1.1);
         for(int i=0;i<5;i++){
           float digit=float(i)-2.;
           vec2 foot=vec2(.38*digit,.04),dir=vec2(digit*.34,2.42-.28*abs(digit));
           nearest=min(nearest,length(palm-foot-dir*clamp(dot(palm-foot,dir)/dot(dir,dir),0.,1.))-.21);
         }
       }
       col+=vec3(.53,.65,.47)*(ink(nearest,.055)+.41*(1.-smoothstep(-.03,.012,nearest)));
     }
   }
   float a=max(danger*(.5+.18*pulse),refuge?.55:0.);
   a=max(a,clamp(trim+.48*stitches,0.,1.));
   // A short furl of embroidery along the edge, leaving the interior clear.
   col+=vec3(.7,.37,.21)*ink(di-.11,.024)*smoothstep(.09,.65,sin((x-z)*1.6-4.*time));
   float decay=1.-smoothstep(.02,life,age);
   if(mode>=5&&mode<=8){
     float press=smoothstep(-.028,.01,age)*(1.-smoothstep(.035,.46,age))*mix(.42,1.,motion);
     float hush=smoothstep(-.17,-.093,age)*(1.-smoothstep(-.041,.0,age));
     vec3 fill;
     if(mode<=6){
       vec2 box=vec2(dot(nearestNode,axis),dot(nearestNode,vec2(-axis.y,axis.x)));
       fill=crypt(box,edge,press);
     }else{
       fill=barrel(deck,max(press,beat*mix(.42,1.,motion)),float(mode-7));
     }
     fill*=1.-.63*hush;
     fill+=vec3(.65,.143,.067)*exp(-abs(edge)*1.16);
     fill+=vec3(1.46,.57,.17)*(trim+.41*stitches);
     if(refuge){
        vec2 q=mode==5?deck-nodes[white]:deck-center;
        vec2 p=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
        float mark=ward(p*0.75);
        col=vec3(.021,.225,.279)+vec3(.044,.217,.176)*exp(-abs(di));
        col+=vec3(.57,1.29,1.22)*(trim+.31*stitches+ink(mark,.084));
        col*=.38+.62*smoothstep(-.12,.02,mark);
     }else col=mix(col,fill,danger);
     a=max(a,danger*.893);
     if(refuge)a=max(a,.77);
   }
   if(mode==12){
     // Invert the engraved recesses first. Then ignite only the cut edges.
     float hush=smoothstep(-.11,-.063,age)*(1.-smoothstep(-.012,.015,age));
     float flash=smoothstep(-.022,.009,age)*(1.-smoothstep(.038,.178,age));
     float after=smoothstep(-.021,.026,age)*(1.-smoothstep(.17,.74,age));
     float hot=(.79*flash+.47*after)*mix(.61,1.,motion);
     float shape=exp(-abs(edge)*1.36);
     vec3 printColor=requiem(vec2(x,z),hot,after);
     printColor*=1.-.54*hush;
     printColor+=vec3(.51,.082,.025)*(1.+hot*1.46)*shape;
     printColor+=vec3(1.65,.67,.26)*(trim+.37*stitches);
     col=mix(col,printColor,danger);
     a=max(a,danger*(.73+.2*pulse));
     // Give the next warning priority over the previous embroidery.
     decay=1.-smoothstep(.03,life,age);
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
    // The palm is circular. Orient its engraving with the striking hand,
    // even when Liora baited the imprint off to one side of the stage.
    const axis = p.kind === 'hand' ? a.view : p.yaw
    U.axis.value.set(Math.cos(axis), -Math.sin(axis))
    U.r.value = p.r
    U.inner.value = p.inner || p.long || 0
    if (a.id === 'ball') {
      U.turn.value = dancer(a, a.t)
      const elapsed = a.t - a.beats[Math.max(0, a.fired - 1)]
      U.beat.value = a.fired > 0 ? Math.max(0, 1 - elapsed * 3.03) : 0
    }
    U.time.value = a.t
    U.age.value = a.t - p.time
    U.progress.value = clamp((a.t - p.start) / Math.max(0.01, p.time - p.start))
    U.mode.value = type.indexOf(p.kind)
    U.count.value = p.nodes.length
    U.white.value = p.white ?? -1
    for (let j = 0; j < p.nodes.length; j++) U.nodes.value[j].set(p.nodes[j].x, p.nodes[j].z)
  }
}
