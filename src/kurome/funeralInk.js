import * as T from 'three'
import { layer, haze } from './inkwake'
import { frequency } from './funeral'
import { clamp, smooth } from '../combat'

// Every edge comes from the same locked frame as funeral.inside.
// Noise erodes the trailing pigment, never the location of a live edge.
const print =
  haze +
  `
 uniform vec2 origin,axis;
 uniform float kind,r,bend,span,age,progress,front;
 float rule(float d,float w){
  float aa=clamp(.7*fwidth(d),.006,.078);
  return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,1.7*w/aa);
 }
 float strip(vec2 p){
   return max(abs(p.x-bend*sin(${frequency}*p.y))-r,abs(p.y)-span);
 }
 void main(){
   vec2 q=P.xz-origin;
   vec2 p=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
   float z=gap();
   if(length(P.xz)>13.88||z<-.01)discard;
   float c=noise(P.xz*.31+clock*.024);
   float hush=smoothstep(-.19,-.11,age)*(1.-smoothstep(-.066,-.02,age));
   float slam=smoothstep(-.035,.0,age)*(1.-smoothstep(.035,.18,age))*mix(1.,.23,quiet);
   float d=strip(p);
   if(kind>.5) {
     float twin=strip(vec2(-p.y,p.x));
     if(kind<1.5 && twin<d){p=vec2(-p.y,p.x);d=twin;}
   }
   bool wall=kind>1.5, shelter=kind>1.5 && kind<2.5;
   if(wall)d=abs(p.x)-r;
   bool safe=shelter && d<0.;
   float edge=abs(d);
   float inRed=shelter?smoothstep(-.021,.021,d):1.-smoothstep(-.021,.021,d);
   float space=wall?p.x:p.x-bend*sin(${frequency}*p.y);
   float a=abs(space);
   float trim=rule(d,.056);
   float seam=rule(edge-.117,.017);
   float k=fract(p.y*.88+.5)-.5;
   float barb=rule(abs(k)+.64*abs(edge-.28)-.18,.025);
   float line=rule(k-.39*(a-.27),.033)*(1.-smoothstep(.18,.49,a));
   float saw=rule(abs(k-.17*a)+abs(a-.57)*.96-.271,.037);
   float silk=smoothstep(.38,.75,noise(vec2(.6*a+.018*clock,p.y*.19+clock*.086)));
   float ribs=wall?rule(abs(fract((a-r)/2.)-.5)-.39,.017):line+.54*saw;
   float border=trim+.36*seam+.49*barb;
   float pulse=.42+.58*smoothstep(.55,.96,progress);
   vec3 shade=mix(vec3(.105,.002,.018),vec3(.78,.009,.053),.36*c+.24*silk+.28*pulse);
   shade+=inRed*vec3(.89,.037,.043)*(ribs*.45+.21*exp(-edge*2.4));
   float a0=(wall?.26:.64)+.11*silk;
   // Drop silhouettes into the lacquer as each case crosses the lip.
   float v=p.y-front;
   float shadowInk=wall ? exp(-v*v*.94)*inRed*(.79+.16*cos(edge*3.3)):
             exp(-space*space*.79)*(1.-smoothstep(front,front+1.36,p.y));
   shade*=1.-.66*shadowInk;
   float alpha=max((a0+.28*shadowInk)*inRed,max(trim,max(.77*seam,barb*.66)));
   if(safe){
     float key=rule(a+.74*abs(k)-.236,.035)+.29*rule(a-.46,.023);
     shade=mix(vec3(.032,.183,.18),vec3(.37,.693,.56),.59*silk+.34*c);
     shade+=vec3(1.17,1.22,.88)*(key+.52*seam);
     alpha=max(alpha,.74);
   }
   vec3 metal=shelter?vec3(1.86,1.88,1.26):vec3(2.54,.337,.22);
   shade+=metal*border*(.42+.48*pulse)+vec3(1.26,.83,.59)*trim*.37;
   shade+=vec3(1.75,.47,.24)*slam*(.46*trim+inRed*(.12+.31*c)*exp(-edge*.71));
   shade*=1.-.39*hush;
   float torn=1.-smoothstep(.033,.26,age+.06*(.5-c));
   gl_FragColor=vec4(min(shade,vec3(4.6)),alpha*torn*smoothstep(0.,.071,progress)*smoothstep(-.01,.024,z));
 }`

// Instanced, pleated strips of silk peel up from the *same* spine as the
// tripwire. A blade of ivory outruns the red fabric and dies out first.
const silkVS = `
 varying vec3 view,P;
 varying vec2 cloth;
 uniform float age,bend,span,r,kind,quiet;
 uniform vec2 origin,axis;
 void main(){
   float side=mod(float(gl_InstanceID),2.)<.5?-1.:1.;
   bool second=gl_InstanceID>=2;
   float x=uv.x,y=uv.y;
   float t=clamp((age+.148)/.61,0.,1.);
   float v=(2.*x-1.)*(kind>1.5?12.:span);
   float fold=sin(12.*v+7.*t)+.33*cos(5.1*v-9.*t);
   float u=kind>1.5?0.:bend*sin(${frequency}*v);
   float reach=sin(t*3.14159);
   float tall=(.45+.55*sin(3.14159*x))*(1.98+.54*fold+.46*cos(v*2.4))*mix(1.,.62,quiet);
   float stretch=y*(.82+.18*sin(7.*v+6.*y));
   u+=side*(r+reach*stretch*(.55+.29*fold)+max(0.,age)*1.87);
   vec2 local=second?vec2(v,-u):vec2(u,v);
   vec2 world=origin+axis*local.x+vec2(-axis.y,axis.x)*local.y;
   P=vec3(world.x,.016+reach*(tall*stretch+.11*fold*y*y)+t*t*.64,world.y);
   cloth=uv;
   view=(modelViewMatrix*vec4(P,1.)).xyz;
   gl_Position=projectionMatrix*vec4(view,1.);
 }`
const silkFS =
  haze +
  `
 varying vec2 cloth; uniform float age,kind;
 void main(){
   float z=gap(); if(z<0.||length(P.xz)>13.97)discard;
   float x=cloth.x, y=cloth.y;
   float c=noise(vec2(11.3*x+.11*age,.32*y-.61*age));
   float dry=noise(vec2(x*21.7,y*.84-age*.83));
   float edge=y+.47*(1.-c)+.4*smoothstep(.067,.44,age);
   float torn=(1.-smoothstep(.84,.91,edge))*(.44+.56*dry);
   float blade=1.-smoothstep(.013,.046,abs(edge-.857));
   float lip=1.-smoothstep(.022,.089,y);
   float pin=smoothstep(.63,.79,dry);
   float fade=smoothstep(-.148,-.046,age)*(1.-smoothstep(.031,.44,age));
   float touch=1.-smoothstep(.0,.22,z);
   vec3 color=mix(coal,vec3(1.5,.016,.068),.26+.48*dry+.24*pin);
   color+=vec3(2.96,1.74,1.29)*(blade*.59+lip*.94+touch*.29);
   float a=max(torn,blade*.93+lip*.79)*fade*smoothstep(.0,.08,z)*clearSight();
   gl_FragColor=vec4(min(color,vec3(4.7)),min(.93,a)*(.67+.33*torn));
 }`

export function imprint(root, pipe, grain) {
  const u = {
    clock: { value: 0 },
    quiet: { value: 0 },
    depthMap: pipe.depth,
    viewport: pipe.size,
    heroView: pipe.heroView,
    grain: { value: grain },
    origin: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    kind: { value: 0 },
    age: { value: 0 },
    bend: { value: 0 },
    r: { value: 0 },
    span: { value: 0 },
    progress: { value: 0 },
    front: { value: 0 },
  }
  const floor = layer(
    root,
    new T.PlaneGeometry(28, 28).rotateX(-Math.PI / 2).translate(0, 0.044, 0),
    u,
    print,
  )
  floor.name = 'Locked cut'
  floor.renderOrder = 1
  const plane = new T.PlaneGeometry(1, 1, pipe.touch ? 68 : 120, 9)
  const strips = new T.InstancedBufferGeometry()
  strips.index = plane.index
  for (const k of ['position', 'uv']) strips.setAttribute(k, plane.getAttribute(k))
  const fabric = layer(root, strips, u, silkFS)
  fabric.material.vertexShader = silkVS
  fabric.renderOrder = 3
  fabric.name = 'Split shrouds'
  return (p, t, reduced) => {
    const age = p ? t - p.time : 10
    floor.visible = age < 0.29
    fabric.visible = age > -0.148 && age < 0.445
    if (!p || age > 0.45) return
    strips.instanceCount = p.double ? 4 : 2
    u.clock.value = t
    u.quiet.value = +reduced
    u.origin.value.set(p.x, p.z)
    u.axis.value.set(p.c, -p.s)
    u.kind.value = p.wall ? (p.shut ? 3 : 2) : p.double ? 1 : 0
    u.bend.value = p.bend || 0
    u.r.value = p.r
    u.span.value = p.span || 0
    u.front.value = p.wall
      ? (p.shut ? -5.01 : -7.92) * (1 - smooth(-0.198, 0.011, age))
      : 0.39 + 5.46 * smooth(-0.214, 0.037, age)
    u.age.value = age
    u.progress.value = clamp((t - p.start) / p.lead)
  }
}
