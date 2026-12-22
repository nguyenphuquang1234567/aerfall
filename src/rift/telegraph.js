import { widths, entries } from './lastBow.js'
import * as T from 'three'
import { mesh } from '../mesh'
import { roseGlass } from './cathedral'
import { rim, waveRadius } from './duel'
// Signed distance in stage metres. Negative distances denote the damaging side.
// The position and rotation are latched once by Theatre.conduct, never by the camera.
const ground = `
 ${roseGlass}
 varying vec2 p;
 uniform float yaw,t,wave;
 uniform sampler2D cloth,paper;
 uniform int move;
 uniform vec2 origin,spots[3];
 uniform vec3 beats;
 uniform vec2 pen[2];
 const vec3 pickup = vec3(${entries.join(',')});
 const vec3 span = vec3(${widths.join(',')});
 uniform int locked;
 float bar(float q,float w){return 1.-smoothstep(w,w+max(.009,fwidth(q)),abs(q));}
 void main(){

   vec2 d=p-origin;
   vec2 uv=vec2(dot(d,vec2(cos(yaw),-sin(yaw))),dot(d,vec2(sin(yaw),cos(yaw))));
   float r=length(d);
   float az=atan(uv.x,uv.y+.0001);
   vec3 color=vec3(0.);
   float alpha=0.;
   for(int i=0;i<3;i++){
     float left=beats[i]-t;
     if(beats[i]<0.|| (left<-.38&&move!=3&&move!=5)) continue;

     float sd=50.,h=0.,duration=1.;
     float scroll=uv.y;
     if(move==0){
       sd=max(r-4.85,(abs(az-(i==1?-.44:.44))-1.41)*r);
       duration=i==0?.91:.67;scroll=r;
       h=abs(r-3.57);
     }else if(move==1){
       float lane=i==0?uv.x:uv.y;
       sd=min(abs(lane),abs(abs(lane)-4.6))-1.16;
       duration=i==0?1.21:.91;scroll=i==0?uv.y:uv.x;
     }else if(move==2){
       if(i>=locked)continue;
       float radius=length(p-spots[i]);
       sd=radius-2.27;
       duration=i==0?1.17:.98;scroll=radius;
       h=abs(radius-max(0.,left)*1.95);
     }else if(move==3){
       sd=abs(r-max(1.,wave))-.78;scroll=r;
       duration=1.22;
     }else if(move==4){
       sd=abs(mod(uv.x+2.5-(i==1?2.5:0.),5.)-2.5)-1.49;
       duration=i==0?beats[0]:beats[i]-beats[i-1];
     }else{
       if(t<pickup[i] || locked<min(i+1,2))continue;
       // A single signed footprint for the entire tutti, including the
       // overlap. The two quiet impressions remain visible until the reprise.
       float d0=abs(dot(p-spots[0],pen[0])),d1=abs(dot(p-spots[1],pen[1]));
       bool right=i==1||(i==2&&d1<d0);
       vec2 normal=right?pen[1]:pen[0];
       vec2 point=p-(right?spots[1]:spots[0]);
       h=dot(point,normal);
       sd=abs(h)-span[i];
       duration=beats[i]-pickup[i];
       scroll=dot(point,vec2(-normal.y,normal.x));
     }
     float u=clamp(1.-left/duration,0.,1.);
     float warn=smoothstep(0.,min(.14,duration*.12),duration-left);
     float close=move==3?1.:smoothstep(-.37,.01,left);
     float beat=1.-smoothstep(.0,.155,abs(left));
     float border=bar(sd,.039)+.46*bar(sd+.137,.013);
     float hatch=bar(fract(scroll*.73-t*1.17+abs(sd)*.69)-.5,.035)*smoothstep(-.76,0.,sd);
     float inside=1.-smoothstep(-.02,.02,sd);
     vec3 col=mix(vec3(.39,.015,.041),vec3(.84,.079,.021),u)+beat*vec3(.19,.054,.013);
     float amp=inside*(.34+.22*u+.11*hatch+.08*beat);
     if(move==2||move==0)border+=.49*bar(h,.018)*inside;
     if(move==3){
       float band=r-1.-(1.22-t)*2.;
       border+=bar(band,.035)*step(t,1.22);
       col=vec3(.015,.21,.37);amp*=.76;
       border*=.56;
       if(left<=0.){
         amp=.37*inside;border*=.28;
         // Diffuse, short-lived wet marble in the trough behind the crest.
         float wake=wave-r-.78;
         vec2 foam=texture2D(cloth,d*.088+vec2(t*.06,-.15*t)).ra;
         float trail=smoothstep(0.,.21,wake)*(1.-smoothstep(.1,3.8,wake));
         float lace=smoothstep(.58,.92,foam.x*.68+foam.y*.32);
         float eddy=bar(foam.x-.5+.18*sin(8.*wake+t*6.),.034);
         amp+=trail*(.22+.37*lace+.31*eddy);
         col+=vec3(.05,.31,.33)*eddy*trail;
         col+=vec3(.32,.63,.74)*trail*lace;
       }
     }
     if(move==4){
       float x=mod(uv.x+2.5-(i==1?2.5:0.),5.)-2.5;
       vec2 pane=vec2(x,mod(uv.y+2.25,4.5)-2.25)*vec2(.68,.45);
       vec3 glass=roseGlass(pane);
       float seal=1.-smoothstep(.89,1.,length(pane));
       float gold=bar(length(pane)-.925,.016)+bar(sd+.18,.021);
       float swell=smoothstep(.28,1.,u);
       col+=glass*seal*.24*swell;
       border+=gold*.48*swell;
       if(left<=0.){
         float flash=exp(left*12.);
         float echo=exp(-abs(abs(x)+left*7.5-1.49)*4.);
         col=vec3(.092,.016,.135)+mix(vec3(.44,.051,.1),glass,seal)*(1.+flash*1.45)
            +vec3(1.62,.85,.25)*(.37*flash+.43*echo+.54*gold);
         amp=.93*inside;
         border*=.52;
       }
     }
     if(left<=0. && move<3){
       float ripple=exp(-abs(sd-left*7.)*4.);
       vec3 tint=move==2?vec3(.45,.093,.91):vec3(.89,.058,.145);
       col=tint*(.36+.67*beat)+vec3(1.14,.61,.16)*(.39*beat+.81*ripple);
       amp=.85*inside;
     }
     if(move==5){
       float age=-left;
       float silk=h/span[i];
       float grain=texture2D(cloth,vec2(scroll*.073,silk*.21)).r;
       float score=texture2D(paper,vec2(scroll/(span[i]*4.85),.5+silk*.535)).r;
       float ink=smoothstep(.4,.73,score);
       float leaf=abs(fract(scroll*.38)-.5)*2.;
       float thorn=bar(abs(silk)-.89+leaf*.12,.009);
       float trim=bar(sd,.044)+.53*bar(sd+.14,.012);
       float closing=bar(abs(silk)-(1.-u)*.96,.021);
       float hot=1.-smoothstep(.025,.24,abs(left));
       col=mix(vec3(.17,.002,.011),vec3(.74,.047,.031),.35*u+.45*grain+hot*.2);
       col+=vec3(.75,.38,.12)*score+.41*vec3(.84,.32,.09)*thorn;
       col=mix(col,vec3(.057,.003,.023),ink*.89);
       border=trim*.66+closing*.27;
       amp=inside*(.55+.21*u+.13*hot);
       close=1.-smoothstep(.14,1.15,age);
       if(age>0.){
         col=mix(vec3(.019,.046,.093),vec3(1.4,.28,.052),hot)+vec3(.87,.51,.19)*score;
         col+=vec3(.74,.37,.12)*hot*(.17+grain);
         if(i==2)col*=.49+.4*score;
         border=(trim+.75*thorn)*(.41+.59*hot);
         if(i<2) close=max(close,.29*(1.-smoothstep(pickup.z,pickup.z+.27,t)));
       }
     }
     float k=warn*close*clamp(amp+border,0.,1.);
     color=mix(color,col+border*(move==5?vec3(1.72,.83,.29):vec3(1.03,.57,.16)),k);
     alpha=mix(alpha,1.,k);
   }
   if(alpha<.001)discard;
   gl_FragColor=vec4(color/alpha,alpha);
 }`
const order = ['reprise', 'strings', 'keys', 'surge', 'cathedral', 'lastBow']
export function warning(scene, cloth, paper) {
  const uniforms = {
    cloth,
    paper,
    origin: { value: new T.Vector2() },
    spots: { value: Array.from({ length: 3 }, () => new T.Vector2()) },
    beats: { value: new T.Vector3() },
    pen: { value: [new T.Vector2(), new T.Vector2()] },
    locked: { value: 0 },
    wave: { value: 0 },
    t: { value: 0 },
    yaw: { value: 0 },
    move: { value: 0 },
  }
  const target = mesh(
    new T.CircleGeometry(rim, 160).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: ground,
    }),
    scene,
  )
  target.name = 'Rift • stage markings'
  target.visible = false
  return (f, enabled) => {
    const a = f.cast
    target.visible = !!a && !a.extra && enabled
    if (!target.visible) return
    target.position.set(-f.ox, 0.019, -f.oz)
    uniforms.origin.value.set(a.x, a.z)
    uniforms.yaw.value = a.yaw
    uniforms.locked.value = a.spots.length
    for (let i = 0; i < a.spots.length; i++) {
      const p = a.spots[i]
      uniforms.spots.value[i].set(p.x, p.z)
      if (a.id === 'lastBow') uniforms.pen.value[i].set(p.c, -p.s)
    }
    uniforms.beats.value.set(a.beats[0], a.beats[1] ?? -1, a.beats[2] ?? -1)
    uniforms.move.value = order.indexOf(a.id)
    uniforms.t.value = a.t
    uniforms.wave.value = waveRadius(a)
  }
}
