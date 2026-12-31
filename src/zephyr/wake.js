// Geometry, flow UVs and the breaking wave's poses come from wake.py.
// Mesh-local coordinates are intentional. The Blender display offsets stay in the library.
import * as T from 'three'
import { V } from '../mesh.js'
import { wash, history } from '../lunarch/sumi.js'
import { s } from './moves.js'
import { spray } from './spray.js'
import { breakerVertex } from './breaker.js'

const { min, max, cos, sin } = Math
const common = /*glsl*/ `
uniform float clock;
uniform vec3 heroView;
uniform sampler2D plate;
varying vec3 posVS;
varying vec3 cue;
vec2 glassUV(vec2 d){
 return clamp(gl_FragCoord.xy/max(resolution,vec2(1.))+d,.002,.998);
}
vec3 faceNormal(){
 vec3 n=cross(dFdx(posVS),dFdy(posVS));
 return n/max(.0000001,length(n));
}
float cover(){
 vec2 delta=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
 return 1.-.92*(1.-smoothstep(.24,.83,length(delta*vec2(1.,.59))))*
       smoothstep(-.12,.24,posVS.z-heroView.z);
}
vec2 flowing(vec2 p,float t){
 vec2 d=texture2D(atlas,p*.71).ba-.5;
 float k=fract(t),j=fract(t+.5);
 return mix(texture2D(atlas,p-.13*d*k).rg,texture2D(atlas,p-.13*d*j).rg,abs(2.*k-1.));
}
const vec3 deep=vec3(.003,.006,.084), blue=vec3(.018,.083,.82);
const vec3 surf=vec3(.005,.83,1.81), jade=vec3(.089,1.84,1.98);
const vec3 pearl=vec3(3.42,3.67,3.89), gold=vec3(2.81,1.62,.54);
`
const sweep =
  common +
  /*glsl*/ `
void main(){
 // This is the physical sweep. It only catches light at the moving
 // end of the sword. The released cut has its own world-space geometry.
 float u=st.x, v=st.y;
 float head=1.-smoothstep(.08,.78,u);
 float lip=.88-v;
 float apex=max(0.,1.-abs((u-.19)*2.43));
 float breadth=.31*head*cue.z*(.17+.83*apex);
 float face=1.-smoothstep(breadth-.009,breadth+.018,abs(lip-.68*breadth));
 float edge=line(lip,.018+.028*head);
 float light=exp(-16.*abs(lip));
 float tine=1.-smoothstep(.001,.016,abs(lip-.52+.74*u)-.058*apex);
 float spark=tine*(1.-smoothstep(.21,.55,u));
 float fade=smoothstep(0.,.064,u)*head;
 vec3 tint=mix(vec3(.0,.64,2.31),vec3(2.27,.82,.19),cue.y*smoothstep(.12,.73,u));
 vec3 col=blue*.35+tint*(.18+.58*face+.39*light+.36*spark);
 col+=pearl*(.85*edge+.13*face*apex+.23*spark);
 float alpha=.88*edge+.72*face+.37*light+.54*spark;
 paint(col,alpha*cue.x*cover()*fade,.041);
}`
const fissure =
  common +
  /*glsl*/ `
void main(){
 float u=st.x, v=st.y, t=clock+cue.z;
 vec2 p=vec2(.64*u-.52*clock,.29*v+cue.z);
 vec2 n=flowing(p,t*1.3);
 float g=texture2D(atlas,p*vec2(.61,2.39)+.043*n).g;
 float burn=smoothstep(.26,.77,g+.24*n.r);
 float counter=step(10.,cue.z);
 float cut=v-.525+.016*(g-.5);
 float fibre=texture2D(atlas,vec2(p.x*1.28,v*4.9+.12*n.g)).g;
 float tip=4.*u*(1.-u);
 float ripple=(g-.5)*.44+.54*(n.x-.5)+.27*(fibre-.5);
 vec3 refr=texture2D(plate,glassUV(vec2(.025,-.063)*sign(cut)*burn)).rgb;
 vec3 col;
 // The two cuts in Still Water should read as tears through a liquid
 // surface. The shadow stays straight while the illuminated banks boil.
 if(counter>.5){
   float back=step(11.,cue.z);
   float side=2.*back-1.;
   float slide=(u-.5)*side;
   float f=clock*60.;
   float age=clamp((f-mix(46.,56.,back))/26.,0.,1.);
   float hot=smoothstep(.04,.34,age)*(1.-smoothstep(.52,.94,age));
   vec2 drift=vec2(2.31*slide+.77*age,1.62*cut+.54*back-.18*age);
   vec2 wind=texture2D(atlas,drift).ba-.5;
   vec2 billow=flowing(drift+wind*.143,clock*1.27);
   vec2 grit=texture2D(atlas,drift*vec2(2.84,1.79)+.38*billow).rg;
   float curl=.53*billow.r+.29*grit.r+.18*grit.g;
   float chisel=.42*abs(fract(6.8*slide+.67*age+.49*wind.y)-.5);
   float streak=abs(cut+.017*wind.x)-.11+.59*(curl-.54)+.29*chisel;
   float ribbon=1.-smoothstep(-.055,.149,streak);
   float foam=(1.-smoothstep(.002,.044,abs(streak)))*smoothstep(.25,.71,billow.g);
   float core=cut+.009*wind.y;
   float jet=exp(-19.*abs(core))*(.41+1.47*hot);
   float trough=abs(core)-(.017+.016*back+.009*hot)*(.24+.84*tip);
   float ocean=1.-smoothstep(.0,.009,trough);
   float recede=smoothstep(.61,.96,age);
   float troughEdge=line(trough-.013,.005);
   float ridge=core-.048*side+.024*(grit.r-.31);
   float needle=exp(-69.*abs(ridge));
   float angle=core+.121*side+.048*sin(9.*slide+3.*age)+.137*wind.y;
   float flash=line(angle,.005)*smoothstep(.33,.63,grit.r+.12);
   float stria=exp(-60.*abs(angle-.022))*smoothstep(.28,.61,curl);
   float cutout=exp(-11.*abs(streak))*(.21+grit.r);
   vec3 iceBlue=mix(vec3(.01,.37,1.31),vec3(.22,.081,1.37),.23+.55*back);
   vec3 white=mix(vec3(.05,1.57,1.91),vec3(.8,.6,1.83),.23+.39*back);
   col=.086*refr+iceBlue*(.12+.34*ribbon+cutout*.47);
   col+=white*(.43*jet+.69*foam+.48*stria)+surf*needle;
   col+=mix(pearl,vec3(1.94,1.47,1.19),back)*(.54*needle+.37*troughEdge+.41*flash);
   col+=vec3(.22,.58,.93)*hot*cutout*cutout;
   col*=mix(vec3(1.),vec3(.38,.31,.78),recede);
   col=mix(col,vec3(.0,.007,.062)+vec3(.006,.052,.35)*grit.r,ocean);
   float sleeve=exp(-9.*abs(core))*(.28+.91*hot);
   float opacity=min(1.,max(ocean,.47*ribbon+.33*cutout+foam+1.23*jet+flash+.43*stria+sleeve));
   float ends=smoothstep(.0,.29,tip)*(1.-smoothstep(.26,.46,abs(cut)));
   paint(col,opacity*ends*cue.x*cover(),.061);
   return;
 }
 float seam=cut-.19*ripple;
 float scar=line(seam,.048+.021*burn);
 float edge=exp(-13.*abs(seam-.088));
 float ice=exp(-11.*abs(seam+.093));
 float turn=smoothstep(.4,.72,fibre+.17*n.g);
 float ridge=line(seam-.101,.013+.039*turn);
 float lace=line(seam+.096,.015);
 float flakes=texture2D(atlas,vec2(2.44*u-clock,v*.61+cue.z)+.13*n).r;
 float tear=abs(cut)+ripple*.83+.42*(flakes-.5);
 float veins=exp(-66.*abs(tear-.24))*smoothstep(.38,.69,fibre);
 float web=line(tear-.31,.012)*turn;
 float chip=line(cut+.24+.17*(g-.5)+.08*sin(8.*u),.016)*smoothstep(.33,.71,fibre);
 vec3 dusk=mix(vec3(.008,.021,.24),vec3(.093,.009,.38),cue.y);
 vec3 glint=mix(vec3(.019,.47,1.99),vec3(.33,.097,1.73),cue.y);

 col=dusk+refr*.09+glint*(.037*burn+.18*turn+.49*edge+.29*ice);
 col+=vec3(.024,1.39,1.67)*edge*(.18+.66*turn)+vec3(.52,.47,1.28)*ice*.6;
 col+=mix(pearl,vec3(2.63,2.01,1.16),cue.y*.53)*(.74*ridge+.59*lace+.33*web+.4*chip+.46*veins);
 col=mix(col,deep*.39,scar);
 float alpha=1.-smoothstep(.077,.32,tear+.27*(1.-burn));
 alpha+=ridge+lace+scar+web+chip+veins+.89*edge+.52*ice;
 alpha*=(1.-smoothstep(.35,.49,abs(cut)))*smoothstep(.0,.21,tip);
 paint(col,alpha*cue.x*cover(),.062);
}`
const vane =
  common +
  /*glsl*/ `
void main(){
 float u=st.x,v=st.y,t=clock+cue.z;
 vec3 norm=faceNormal();
 vec2 p=vec2(u*.76-clock*.23,v*.32+cue.z);
 vec2 n=flowing(p,t);
 float g=texture2D(atlas,p*vec2(.87,3.51)+.099*n).g;
 float streak=texture2D(atlas,p*vec2(1.87,6.)+.051*n).g;
 float rail=v-.78+.31*u+.18*(n.r-.5)+.12*(g-.5);
 float split=smoothstep(.27,.84,g+.26*streak);
 float bevel=line(rail,.014)+.44*line(rail+.13,.006);
 float fringe=line(v-.906+.12*(streak-.5),.014);
 float web=exp(-9.*abs(rail));
 float fade=smoothstep(.09,.72,v+.38*n.r-.41*u+.26*g);
 float grazing=1.-abs(norm.z);
 float lustre=smoothstep(.33,.72,abs(norm.x*.44+norm.y*.84)+.34*n.r);
 vec3 color=mix(deep,vec3(.089,.016,.43),cue.y);
 vec3 rim=mix(surf,vec3(.36,.33,1.62),cue.y);
 vec3 scene=texture2D(plate,glassUV(norm.xy*.051+.019*(n-.5))).rgb;
 color+=.083*min(scene,vec3(1.1))+rim*(.08*split+.39*web+.19*lustre+.14*grazing);
 color+=mix(jade,pearl,split)*(bevel*.38+fringe*.21)*(.24+.76*split);
 color+=vec3(.11,.62,.95)*split*lustre*web;
 color+=gold*line(rail+.3,.009)*smoothstep(.29,.74,g)*cue.y;
 float alpha=(.23+.44*split+.25*lustre)*fade+bevel+.54*fringe;
 alpha*=(1.-smoothstep(.87,1.,v)) * smoothstep(.005,.19,u)*(1.-smoothstep(.77,1.03,u+.19*(1.-split)));
 paint(color,alpha*cue.x*cover(),.073);
}`

const quill =
  common +
  /*glsl*/ `
void main(){
 // The quill has two unequal facets. Reflections sweep across the
 // bevels in succession as the leading edge rotates towards the eye.
 float u=st.x,v=st.y;
 float spine=v-.625;
 float plane=smoothstep(-.012,.012,spine);
 float t=clock*1.76+.18*cue.z;
 vec3 N=faceNormal();
 vec2 ice=texture2D(atlas,vec2(.61*u-.11*clock,.24*v+cue.z)).rg;
 float light=clamp(.5+dot(N,vec3(.21,.57,-.16))+.19*plane,0.,1.);
 float glint=fract(.61*u-.103*v-.4*t+.4);
 float flash=exp(-17.*abs(glint-.48));
 float back=1.-smoothstep(.0,.31,v);
 float blade=smoothstep(.83,.98,v);
 float ridge=line(spine,.009);
 float slant=u-.34*v+.08*ice.y;
 float inset=smoothstep(.62,.64,slant)*(1.-smoothstep(.68,.69,slant));
 float pearlEdge=line(1.-v,.023)+line(v,.014);
 vec3 enamel=mix(vec3(.001,.006,.093),vec3(.021,.003,.096),cue.y);
 vec3 fire=mix(vec3(.002,.83,1.74),vec3(.38,.14,1.73),cue.y);
 vec3 sky=texture2D(plate,glassUV(.091*N.xy+vec2(.08*spine,.01*plane))).rgb;
 float lit=light*light*(.03+.65*plane)+.11*ice.x+.21*flash;
 float gleam=.64*blade+.26*back+.17*inset+.13*ridge;
 float vein=exp(-27.*abs(slant-.27-.054*ice.x));
 float pool=smoothstep(.08,.81,u+.17*ice.y-.24*plane);
 vec3 color=enamel*(.48+ice.y)+sky*vec3(.08,.11,.19);
 color+=fire*(.43*lit+gleam+.19*u*u+.097*flash+.24*vein)*(.19+.81*pool);
 color+=pearl*(.11*flash*plane+.14*light*blade+.19*ridge*light+
                pearlEdge*(.18+.34*flash+.17*u)+.29*smoothstep(.89,1.,u));
 color+=gold*(.47*ridge+.24*inset)*flash;
 paint(color,cover()*cue.x*(.85+.13*light+.3*gleam),.058);
}`

const ocean =
  common +
  /*glsl*/ `
varying vec4 bank;
varying vec2 washLevel;
void main(){
 float u=abs(st.x), v=st.y, age=cue.y;
 float barrelWeight=smoothstep(.28,.75,bank.x);
 float rear=1.-step(0.,st.x);
 float pitch=smoothstep(.16,.54,age);
 float crash=smoothstep(.58,.76,age);
 float wash=smoothstep(.69,.97,age);
 // The surface current slows at the crown. After release, carry the
 // reflected light down to the floor with the falling water.
 float coast=clamp(age-.32,0.,.2);
 float drift=.76*(min(age,.52)-2.5*coast*coast)+.23*pitch;
 drift+=barrelWeight*.48*max(0.,age-.45)*smoothstep(.45,.62,age);
 vec2 q=vec2(u-drift,v+.22*age+.082*sin(4.8*u-3.*age)+cue.z);
 vec2 tide=flowing(q*vec2(.41,1.67),age+.53*cue.z)-.5;
 vec2 p=q+vec2(.107,.046)*tide;
 vec4 ripples=texture2D(atlas,p*vec2(.93,2.53)+vec2(-.21*age,.0));
 vec2 m=texture2D(atlas,vec2(p.x*1.46-.17*age,p.y*3.82)+.078*ripples.rg).rg-.5;
 vec2 grit=texture2D(atlas,p*vec2(5.74,9.32)+.15*m+.31*tide).rg-.5;
 // Resolve the current around the barrel, from foot to lip. Wider
 // bands move below the surface, narrow combs pull over the crest.
 vec2 turn=vec2(u-.85*drift+.031*grit.x,v+.17*age+.047*sin(9.*u-5.*age));
 vec2 ridge=texture2D(atlas,turn*vec2(1.49,4.22)+.26*m+.17*tide).rg-.5;
 vec2 fine=texture2D(atlas,turn*vec2(3.87,16.57)+.28*ridge+.23*tide).rg-.5;
 float rib=.59*ridge.g+.41*fine.r+.33*m.g;
 vec2 churn=texture2D(atlas,turn*vec2(6.2,22.1)+.32*ridge+.14*grit+.13*fine).rg-.5;
 float frothLine=abs(.57*churn.g+.31*grit.y+.51*ridge.r+.21*fine.g);
 float flecks=smoothstep(.12,.36,.43*ridge.g+.61*fine.g+.46*churn.r);
 float rill=exp(-28.*frothLine)*(.23+.78*flecks);
 float froth=texture2D(atlas,vec2(11.13,16.22)*q+.33*m-.22*grit).r;
 float fold=.58*tide.y+.31*(ripples.g-.5)+.11*m.y;
 float stream=fold+.33*m.x+.23*grit.y;
 float rush=smoothstep(-.09,.23,stream);
 float stria=exp(-17.*abs(stream-.11));
 float lip=u+.36*tide.x+.23*m.x+.127*grit.y;
 float cap=smoothstep(.72,.986,lip+.023*pitch+.062*crash);
 float root=1.-smoothstep(.19,.65,u+.15*tide.x);
 float gap=room();
 float seam=1.-smoothstep(.0,.24,gap);
 // The apex reflects the sky, while the hollow refracts the terrace
 // and the dark underside. Curve the image with the changing slope.
 vec3 N=faceNormal();
 vec2 slope=.66*N.xy+.25*tide+.23*(ripples.ba-.5)+.13*m;
 float rim=1.-abs(N.z);
 float sun=dot(slope,vec2(.39,.91))+.27*stream;
 float sky=smoothstep(-.27,.48,sun);
 float spec=exp(-31.*abs(sun-.31));
 vec2 offset=slope*vec2(.119,.173)+vec2(.045*stream,.082*(u-.43));
 vec3 glass=texture2D(plate,glassUV(offset)).rgb;
 glass.r=texture2D(plate,glassUV(offset*1.11)).r;
 glass.b=texture2D(plate,glassUV(offset*.87)).b;
 // A moving band of transmitted light climbs the wall from the incision.
 // Leave an indigo shadow under the turning shoulder. The thin upper
 // sheet catches the warmer reflection from the arena.
 float through=u-.12-.96*age+.21*fold+.11*m.x;
 float glow=exp(-5.3*abs(through))*(.16+.84*rush)*(1.-crash);
 float caustic=exp(-52.*abs(through+.11*stream))*(.21+.79*rush);
 float hollow=1.-smoothstep(.016,.24,abs(u-.58+.15*stream-.19*pitch));
 float silver=rim*rim*.67+.24*sky+.4*spec;
 float gold=smoothstep(.16,.47,sun+.31*stream)*smoothstep(.33,.72,u);
 vec3 col=mix(vec3(.003,.008,.065),vec3(.033,.052,.31),.23+.39*rush+.33*sky);
 col+=glass/(1.+glass)*vec3(.24,.32,.81)*(.32+.68*sky);
 col+=mix(vec3(.056,.21,.71),vec3(.72,.29,.61),gold)*
      (.24*stria+.36*silver+.43*spec)*(.22+.67*rush);
 col*=1.-.66*hollow;
 col+=vec3(.013,.71,1.24)*glow+vec3(.49,1.86,2.36)*caustic*(1.-crash);
 float wall=smoothstep(.13,.5,u)*(1.-wash);
 float glint=exp(-30.*abs(rib-.085))*(.14+.86*rush);
 float streak=smoothstep(-.04,.25,rib+.29*fold);
 float warm=smoothstep(-.07,.25,stream-.52*ridge.r+.13*fine.g);
 vec3 iridescence=mix(vec3(.003,.19,.71),vec3(.69,.21,.73),warm);
 col+=wall*(iridescence*(.21+1.1*streak)+vec3(.68,.91,1.13)*glint);
 col+=vec3(.12,.63,1.01)*streak*root;
 // Broken seams of reflected sky bend with the water along its length.
 float comb=abs(.67*ridge.r+.37*fine.r+.4*m.x+.11*grit.x);
 float curlLight=exp(-31.*comb)*smoothstep(.02,.26,ridge.g+.5*fine.g);
 col*=mix(vec3(.43,.37,.63),vec3(1.),smoothstep(-.21,.21,fold+.66*fine.r));
 col+=wall*vec3(.61,.76,1.29)*curlLight;
 col*=1.-.35*rear;
 // A sheet of white water splits into irregular tongues with open
 // pockets of air. The white apex falls with the geometry, then foams
 // up at the foot only after that part of the crest has struck.
 float lace=abs(grit.x+.53*m.y+.41*(froth-.5));
 float bubbles=1.-smoothstep(.005,.061,lace);
 float cells=smoothstep(-.21,.24,m.x+.67*grit.y+froth-.54);
 float edge=2.*abs(v-.5);
 float chop=.53*m.y+.38*grit.y+.46*tide.x;
 float fringe=edge+.62*chop+.09*crash;
 float laceEdge=exp(-20.*abs(fringe-.68))*(.19+.81*cells);
 float spray=.19*ridge.r+.23*fine.r+.11*(froth-.5)+.31*grit.y;
 float cut=u+.098*tide.y+.11*m.x+.15*grit.x+.05*edge*edge+.64*spray+.13*churn.r;
 float cusp=exp(-23.*abs(cut-.926));
 float foam=cap*(.033+.22*cells+.26*bubbles)+.32*cusp+.46*laceEdge;
 float spit=smoothstep(.05,.22,stream)*(.37*bubbles+.51*cells);
 foam+=spit*(.07+.31*cap)+crash*(.04+.19*cells)*smoothstep(.32,.79,lip);
 foam*=1.-.71*rear;
 foam+=.36*seam*(.29+cells);
 foam+=cap*(.52*exp(-31.*abs(cut-.891))+.67*smoothstep(.18,.36,spray+.57*ridge.g));
 float plume=smoothstep(.16,.34,age);
 foam*=.36+.64*plume;
 foam+=.43*cap*(flecks+.48*rill)+.18*wall*rill;
 float head=smoothstep(.395,.99,foam+.28*grit.x+.16*fine.r);
 head*=1.-.41*barrelWeight*smoothstep(.46,.61,age)*smoothstep(.63,.86,u);
 col*=mix(vec3(.36,.41,.72),vec3(.84,.92,1.),smoothstep(-.16,.32,rib+.31*ridge.r+.23*grit.y));
 col+=vec3(.83,.36,.48)*wall*smoothstep(.39,.73,warm+.13*churn.r)*(.09+.87*rill+.33*flecks);
 col+=vec3(.44,.93,1.27)*(.41*rill+.13*flecks)*wall;
 col+=vec3(.113,.16,.38)*foam+vec3(1.19,1.69,2.01)*head;
 col+=vec3(.0,.52,.78)*root*(.13+1.13*rush+.43*stria);
 float opacity=.76+.14*rush+.09*rim+.49*foam;
 opacity*=smoothstep(.0,.23,u+.21*tide.x);
 opacity*=(1.-smoothstep(.51,.92,fringe+.24*spray))*(1.-smoothstep(.73,.99,edge));
 // Keep a continuous wet underside as the lip rolls under. The thin
 // outer fingers break away first, followed by the body at contact.
 float sheet=barrelWeight*smoothstep(.34,.53,age)*(1.-smoothstep(.62,.75,age));
 opacity*=1.-smoothstep(.9,1.03,cut-.049*sheet);
 opacity*=1.-smoothstep(.94,1.,u-.021*sheet);
 // Tear the lip in the direction of travel before it hits the floor.
 float torn=(.18*cap+.09*pitch*smoothstep(.58,.86,u))*(1.-.42*sheet)+.16*crash+.36*wash;
 float surge=smoothstep(.28,.47,age)*(1.-smoothstep(.56,.71,age));
 float fingers=smoothstep(.37,.81,.5+chop+.27*grit.x)*cap*surge;
 opacity*=smoothstep(-.12,.074,stream+.33+.16*grit.y+.24*fingers+.21*churn.r-torn);
 // The approaching toe runs almost parallel to the view. Dissolve
 // its last folded rows into the floor film before they turn edge-on.
 float toe=v+.14*(1.-smoothstep(.27,.74,u))+.25*chop+.14*grit.x;
 opacity*=1.-smoothstep(.74,.95,toe)*smoothstep(.07,.31,age);
 opacity*=smoothstep(.07,.36,rush+.29-.32*crash+.16*grit.x);
 opacity*=smoothstep(1.7,4.8,-posVS.z+.51*grit.y);
 if(st.x<0.){
   // The shallow outer slope is visible behind the returning crest.
   // Break up its silhouette before it turns edge-on to the camera.
   float eddy=smoothstep(-.12,.22,.52*chop+.48*spray+.31*ridge.g);
   opacity*=(1.-smoothstep(.52,.75,u))*(1.-smoothstep(.3,.61,age))*(.04+.32*eddy);
 }
 // Follow the collision up the plunging face. Project the froth along
 // the falling water too, so it will not stretch into vertical stripes.
 float landing=smoothstep(.58,.65,age);
 float falling=landing*washLevel.y;
 vec2 bed=bank.zw*vec2(.69,1.47)+vec2(.71*washLevel.x-1.91*bank.y,.36*washLevel.x);
 vec2 boil=texture2D(atlas,bed+.13*grit).rg-.5;
 vec2 frothUV=bed*3.41+.33*boil+.17*churn;
 vec2 frothField=texture2D(atlas,frothUV).rg-.5;
 float frothMask=.8*boil.r+.63*frothField.g+.52*churn.r+.17*grit.y;
 float white=smoothstep(.091,.44,frothMask+.081*cap+.11*seam);
 float fizz=exp(-12.*abs(frothMask-.09))*(.26+.74*cells);
 vec3 whitewater=mix(vec3(.008,.096,.36),vec3(.041,.29,.84),.21+.79*sky);
 whitewater+=vec3(.86,1.24,1.45)*(white+.35*fizz);
 whitewater+=vec3(.29,.37,.57)*flecks;
 // Follow the impact line up the sheet. At the foot, coarser foam
 // replaces the long reflections before the surface settles.
 float breaker=barrelWeight*landing*(1.-smoothstep(.77,.927,age));
 float rushFront=breaker*smoothstep(.42,.84,u+.22*boil.g);
 float sprayEdge=1.-smoothstep(.55,1.73,washLevel.x+.51*boil.g);
 float backwash=breaker*root*(1.-smoothstep(.18,1.45,washLevel.x+.38*boil.r));
 float churned=smoothstep(.04,.94,falling+.41*boil.g+.73*rushFront*sprayEdge+.42*crash+.69*backwash);
 whitewater+=vec3(.12,.33,.49)*rushFront*(.34+1.3*fizz+.68*white);
 col=mix(col,whitewater,churned);
 float crestMask=smoothstep(.07,.45,u)*(1.-smoothstep(.74,1.02,edge+.23*boil.g));
 float patches=smoothstep(-.21,.18,frothMask+.33*boil.g-.29*wash);
 float foamEdge=1.-smoothstep(.78,1.03,u+.25*boil.r+.21*frothField.g-.11*rushFront);
 float brokenWater=crestMask*foamEdge*max(patches,breaker*(.39+.54*white+.49*fizz))*
                   (.45+.36*white+.31*breaker)*(1.-rear);
 brokenWater*=1.-.68*backwash;
 brokenWater*=1.-smoothstep(.65,.97,v+.43*boil.r+.18*frothField.g);
 opacity=mix(opacity,brokenWater,churned)*(1.-smoothstep(.79,.965,age));
 // Keep the secondary swash low and translucent.
 float broken=smoothstep(.06,.49,chop+spray+.47*stream+.2*foam);
 float low=(.13+.81*broken)*smoothstep(.04,.32,gap);
 opacity*=mix(low,1.,barrelWeight*(1.-smoothstep(.69,.92,age)));
 paint(col,cue.x*cover()*opacity*smoothstep(.024,.16,gap),.009);
}`

const vertex = /*glsl*/ `
uniform float clock;
varying vec2 st;
varying vec3 cue;
varying vec3 posVS;
#ifdef SURGE
varying vec4 bank;
varying vec2 washLevel;
${breakerVertex}
#endif
#ifndef USE_INSTANCING
uniform vec3 brush;
#endif
void main(){
 st=uv;
 vec3 p=position;
 #ifdef USE_INSTANCING
 cue=instanceColor;
 #ifdef QUILL
 st.x=clamp(position.x/2.95,0.,1.);
 #endif
 #ifdef SURGE
 float elapsed=cue.y;
 p=breakWave(cue.y,cue.z,washLevel);
 bank=vec4(instanceMatrix[1].y,elapsed,p.xz);
 #endif
 #ifdef COUNTER
 if(cue.z>10.){
   float u=uv.x*2.-1.;
   float lip=uv.y-.5;
   float bank=sign(cue.z-11.);
   p.y+=bank*(.083*u*u+.047*sin(7.*u)*lip);
   p.z+=.34*u*u+.34*sin(u*3.14+clock*2.)*lip;
 }
 #endif
 p=(instanceMatrix*vec4(p,1.)).xyz;
 #else
 cue=brush;
 #endif
 posVS=(modelViewMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*vec4(posVS,1.);
}`

export function wake(root, pipe, rig, clock) {
  const brush = { value: new V() }
  const batches = []
  function surface(name, shader, order, limit) {
    const src = rig.library.getObjectByName(name)
    // The library can be reused on a renderer restart. Only the foil's
    // positions change at runtime. The other buffers are read-only.
    const geo = new T.BufferGeometry().setIndex(src.geometry.index)
    const { position, uv } = src.geometry.attributes
    geo.setAttribute('position', name === 'Foil' ? position.clone() : position)
    geo.setAttribute('uv', uv)
    if (name === 'Breaker') {
      // Per-instance timing, no per-copy morph texture or AnimationMixer.
      const morph = src.geometry.morphAttributes.position
      geo.setAttribute('barrel', morph[src.morphTargetDictionary.Barrel])
      geo.setAttribute('impact', morph[src.morphTargetDictionary.Impact])
      geo.setAttribute('runout', morph[src.morphTargetDictionary.Runout])
    }
    const mesh = wash(
      root,
      pipe,
      pipe.staffAtlas,
      name,
      order,
      geo,
      shader,
      { clock, plate: pipe.sceneColor, brush },
      vertex,
      limit,
    )
    if (name === 'Breaker') mesh.material.defines.SURGE = 1
    if (limit) {
      mesh.count = 0
      mesh.setColorAt(0, new T.Color())
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      batches.push(mesh)
    }
    return mesh
  }
  const foil = surface('Foil', sweep, 54, 0)
  const cuts = surface('Rift', fissure, 56, 14)
  cuts.material.defines.COUNTER = 1
  const pinion = surface('Plume', vane, 48, pipe.touch ? 25 : 48)
  // R keeps its translucent, articulated wings. The shorter E and F
  // accents have a closed profile and can cull their back faces.
  const barb = surface('Quill', quill, 48, 12)
  barb.material.defines.QUILL = 1
  barb.material.side = T.FrontSide
  const waves = surface('Breaker', ocean, 45, pipe.touch ? 5 : 8)
  const foam = spray(root, pipe, waves.geometry)
  const color = new T.Color(),
    m = new T.Matrix4(),
    x = new V(),
    y = new V(),
    z = new V()
  const scale = new V()
  const pivot = new V()
  function put(mesh, at, opacity, tint, key) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    mesh.setMatrixAt(mesh.count, m.makeBasis(x, y, z).scale(scale).setPosition(at))
    mesh.setColorAt(mesh.count++, color.setRGB(opacity, tint, key))
  }
  function ray(a, b, width, dye, alpha, key = 0, counter = false) {
    // Encode the two counter cuts in a reserved band of the instance
    // seed, so both slopes can deform inside the existing Rift draw.
    if (counter) key += 10
    if (alpha < 0.006) return
    const dist = x.subVectors(b, a).length()
    if (dist < 0.02) return
    x.multiplyScalar(1 / dist)
    // The two bevels stay legible even if the line points at the eye.
    z.copy(pipe.spearCamera.position)
      .sub(a)
      .addScaledVector(x, -dist * 0.5)
    if (y.crossVectors(z, x).lengthSq() < 1e-6) return
    y.normalize().applyAxisAngle(x, 0.19 * sin(key * 3.1))
    z.crossVectors(x, y)
    scale.set(dist / 3.6, width * 1.68, width * 1.54)
    put(cuts, a, alpha, dye, key)
  }
  function feather(mesh, a, b, across, width, roll, dye, alpha, key) {
    if (alpha < 0.006 || width < 0.006) return
    const dist = x.subVectors(b, a).length()
    if (dist < 0.035) return
    x.multiplyScalar(1 / dist)
    if (z.crossVectors(x, across).lengthSq() < 1e-6) return
    z.normalize().applyAxisAngle(x, roll)
    y.crossVectors(z, x)
    scale.set(dist / 2.95, width, width * 0.93)
    put(mesh, a, alpha, dye, key)
  }
  function crest(at, axis, lateral, angle, age, reach, height, span, key, strength = 1) {
    if (age <= 0 || age >= 1) return
    const fade = height > 2 ? s(0.84, 1, age) : s(0.54, 0.93, age)
    const alpha = s(0, 0.093, age) * (1 - fade) * strength
    x.copy(axis).multiplyScalar(cos(angle)).addScaledVector(lateral, sin(angle))
    y.set(0, 1, 0)
    // Reverse the cross section for the other slash, keeping positive
    // Flow V toward the caster so both crests break away from the blade.
    z.crossVectors(y, x)
    if (angle < 0) z.negate()
    pivot.copy(at)
    pivot.y -= 1.03
    scale.set(reach / 2.66, height / 3.63, span / 3.8)
    if (waves.count >= waves.instanceMatrix.count) return
    put(waves, pivot, alpha, age, key)
    foam.release(m, x, z, age, reach, height, span, key, strength)
  }

  const tip = history(),
    heel = history()
  const geo = foil.geometry,
    uv = geo.attributes.uv,
    pos = geo.attributes.position
  const radial = new Float32Array(pos.count),
    bank = new Float32Array(pos.count)
  // One station per longitudinal row of the Blender foil. Index by Flow.u,
  // independent of any vertex reordering in the glTF exporter.
  const n = 64
  const row = new Uint8Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i)
    row[i] = Math.round(u * n)
    radial[i] = pos.getY(i) - 2.9 * u * (1 - u)
    bank[i] = pos.getZ(i)
  }
  pos.setUsage(T.DynamicDrawUsage)
  const path = () => Array.from({ length: n + 1 }, () => new V())
  const spine = path(),
    axis = path(),
    keel = path(),
    smooth = path()
  function trace(t) {
    heel.push(t, rig.gem)
    return tip.push(t, rig.tip)
  }
  function swipe(start, end, strength, warm, heat, size) {
    if (strength < 0.008 || end - start < 0.006) return
    let dist = 0
    for (let j = 0; j <= n; j++) {
      const time = end - (end - start) * (j / n)
      tip.at(time, spine[j])
      heel.at(time, pivot)
      axis[j].subVectors(spine[j], pivot).normalize()
      if (j) dist += spine[j - 1].distanceTo(spine[j])
    }
    if (dist < 0.066) return
    for (let j = 0; j <= n; j++) {
      // Ease the wrist reversal without moving either endpoint. Do not
      // recompute the radial direction by projecting against the tangent.
      const d = min(j, n - j, 8)
      smooth[j]
        .copy(spine[j])
        .multiplyScalar(0.28)
        .addScaledVector(spine[j - d], 0.135)
        .addScaledVector(spine[j + d], 0.135)
        .addScaledVector(spine[j - (d >> 1)], 0.225)
        .addScaledVector(spine[j + (d >> 1)], 0.225)
      x.subVectors(spine[min(n, j + 2)], spine[max(0, j - 2)])
      z.crossVectors(x, axis[j]).normalize()
      if (j && z.dot(keel[j - 1]) < 0) z.negate()
      keel[j].copy(z)
    }
    const wide = size * (0.32 + 0.68 * s(0.25, 1.6, dist))
    for (let i = 0; i < pos.count; i++) {
      const j = row[i]
      pivot
        .copy(smooth[j])
        .addScaledVector(axis[j], wide * radial[i])
        .addScaledVector(keel[j], wide * bank[i])
      pos.setXYZ(i, pivot.x, pivot.y, pivot.z)
    }
    pos.needsUpdate = true
    brush.value.set(strength * s(0.066, 0.51, dist), warm, heat)
    foil.visible = true
    foam.skim(smooth, axis, brush.value.x, wide)
  }
  return {
    ray,
    plume: feather.bind(null, barb),
    wing: feather.bind(null, pinion),
    crest,
    trace,
    tipAt: tip.at,
    swipe,
    forget() {
      tip.reset()
      heel.reset()
    },
    clear() {
      foil.visible = false
      foam.clear()
      for (const mesh of batches) {
        mesh.visible = false
        mesh.count = 0
      }
    },
    draw() {
      foam.draw()
      for (const mesh of batches) {
        mesh.visible = mesh.count > 0
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
      }
    },
  }
}
