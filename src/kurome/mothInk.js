import * as T from 'three'
import { haze, layer } from './inkwake'
import { aspect, eyeOffset } from './moth'
import { clamp } from '../combat'

// The pigment moves inside the stencil. The signed edge stays still,
// including through hit-stop and the reversal of a previous print.
const ink =
  haze +
  `
 uniform vec2 centre,axis;
 uniform float radius,kind,age,write;
 float rule(float d,float w){
   float aa=clamp(.62*fwidth(d),.008,.087);
   return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,w*1.63/aa);
 }
 void main(){
   float dz=gap();
   if(length(P.xz)>13.85||dz<-.01)discard;
   vec2 q=P.xz-centre;
   vec2 p=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
   float x=abs(p.x),v=p.y;
   bool wing=kind<.5, eye=kind>1.5 && kind<2.5, end=kind>3.5;
   bool refuge=wing||eye;
   float waist=.54*(1.-exp(-.069*v*v));
   vec2 oval=vec2(x-${eyeOffset},v/${aspect});
   float dist=kind<1.5 ? x-waist : length(oval);
   float d=dist-radius;
   if(refuge)d=-d;
   if(end){
     d=min(length(vec2(.72*x,v))-2.23,
       min(length(vec2((x-2.28)*.75,v+.46+.33*x))-1.92,
       length(vec2(x-1.83,v-1.07-.34*x))-1.61));
   }
   if(d>.84&&!refuge)discard;
   float hot=smoothstep(-.025,0.,age)*(1.-smoothstep(.031,.24,age))*(1.-.72*quiet);
   float vow=smoothstep(-.22,-.14,age)*(1.-smoothstep(-.073,-.021,age));
   float satin=noise(vec2(x*.11,v*.17)+.043*clock);
   float ripple=sin(2.14*x+.81*v+.88*satin);
   float streak=noise(vec2(x*.38+.06*clock,v*.049+.08*satin));
   float thread=abs(fract((v+.25*sin(.6*x))*.72)-.5);
   float thorn=abs(d+.47*thread+.19)-.094;
   float gold=rule(d,.06)+.48*rule(abs(d)-.144,.023)+.54*rule(thorn,.027);
   float flame=.41*exp(-abs(d)*2.63);
   float tint=.36*satin+.32*streak+.18*ripple;
   float veins=rule(abs(fract(.49*x+.18*v+sin(.37*v))-.5),.014);
   float red=1.-smoothstep(-.03,.03,d);
   float pulse=smoothstep(.21,.94,write);
   vec3 ivory=vec3(2.36,1.93,1.28),bright=vec3(2.84,.21,.16);
   vec3 tone=mix(vec3(.089,.001,.024),vec3(.86,.014,.043),.43*tint+.39*pulse+flame);
   tone+=vec3(.35,.072,.031)*(veins+.23*tint);
   float opacity=(refuge?.26+.34*exp(-abs(d)*.45):.67)*red;
   if(refuge&&d>=0.){
     tone=mix(vec3(.042,.181,.155),vec3(.71,.83,.69),.72*tint+.23*flame);
     float gem=rule(x+.86*thread-.37,.035);
     if(eye)gem=rule(length(oval)-.63,.041)+rule(abs(oval.x)+.47*abs(oval.y)-.31,.038);
     tone+=ivory*(.48*gem+.29*flame);
     opacity=.76;
   }
   if(kind>2.5&&!end){
      float iris=length(oval*vec2(1.,1.08));
      float slit=abs(oval.x)*1.64+.55*abs(oval.y);
      tone*=.32+.68*smoothstep(.35,.61,slit);
      tone+=ivory*(rule(iris-.97,.058)*.37+rule(slit-.21,.056)*.59);
   }
   if(end){
     float ribs=rule(abs(fract(2.74*atan(v,.24+x)+.06*x)-.5),.021);
     vec2 socket=vec2(x-2.91,v+1.61+.34*(x-2.91));
     float eyelet=length(socket);
     float slit=abs(socket.x)+.46*abs(socket.y);
     float barbs=rule(d+.44+.11*cos(12.*x-3.*v),.024);
     tone*=.41+.59*smoothstep(.21,.66,eyelet);
     tone+=bright*(.24*ribs+.36*rule(eyelet-.78,.046)+.37*barbs);
     tone+=ivory*(.43*rule(eyelet-.54,.032)+.67*rule(slit-.15,.049));
     tone+=ivory*.59*rule(x,.049)*smoothstep(-1.,1.,v+1.);
   }
   float shine=.49+.36*pulse+.34*hot;
   tone+=(refuge?ivory:bright)*(gold*shine+.39*flame)+ivory*.36*rule(d,.018);
   tone+=hot*vec3(2.67,.43,.16)*red*(.21+.36*tint+.47*exp(-abs(d)));
   tone*=1.-.39*vow;
   opacity=max(opacity,max(.98*gold,.59*flame));
   // The flooded colour retracts first, leaving only the singed trim.
   float torn=1.-smoothstep(.025,.221,age+.094*(.48-satin));
   opacity*=torn*smoothstep(0.,.083,write)*smoothstep(-.01,.025,dz);
   gl_FragColor=vec4(clamp(tone,vec3(0.),vec3(4.3)),clamp(opacity,0.,1.));
 }`
export function print(root, shared, id) {
  const u = {
    ...shared,
    centre: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    kind: { value: 0 },
    radius: { value: 0 },
    age: { value: 0 },
    write: { value: 0 },
  }
  const mark = layer(
    root,
    new T.PlaneGeometry(28, 28).rotateX(-Math.PI / 2).translate(0, 0.044, 0),
    u,
    ink,
  )
  mark.renderOrder = id + 1
  mark.name = 'Silk · impression ' + id
  return (p, t) => {
    mark.visible = !!p && t - p.time < 0.27
    if (!mark.visible) return
    u.axis.value.set(p.c, -p.s)
    u.centre.value.set(p.x, p.z)
    u.radius.value = p.r
    u.age.value = t - p.time
    u.kind.value = p.index
    u.write.value = clamp((t - p.start) / p.lead)
  }
}
