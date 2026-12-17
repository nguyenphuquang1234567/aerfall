import { compass } from './ending.js'

// The same octant fold as starRadius. The empty half of the ink block
// changes sides, without moving a point of the compass during the inversion.
const { squeeze, valley, slope, diagonal } = compass
export const scriptInk = `
uniform float turnSide;
float paperStars(vec2 q,float t){
 vec2 cell=floor(q);
 vec3 k=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
 k+=dot(k,k.yzx+33.33);
 vec2 r=fract((k.xx+k.yz)*k.zy);
 vec2 b=abs(fract(q)-.2-.6*r);
 float spark=length(b)+2.3*min(b.x,b.y);
 float radius=.025+.096*smoothstep(.58,.85,r.x);
 return (1.-smoothstep(radius*.24,radius+.066,spark))*smoothstep(.31,.84,r.y)*(.7+.3*sin(9.*r.y+3.*t));
}
vec4 chart(vec2 p,bool wings,float size,float progress){
 vec2 local=p*vec2(${squeeze},1.);
 vec2 ab=abs(local);
 float x=max(ab.x,ab.y),y=min(ab.x,ab.y);
 float mainRay=x+${slope}*y;
 float shortRay=${2 + diagonal}*x-${diagonal}*y;
 float r=y<${valley}*x?mainRay:shortRay;
 float d=(r-size)*.38462;
 bool inside=d<=0.;
 bool hit=hitAge>=0.,safe=wings?d<0.:!inside;
 if(safe&&(hit||!wings))discard;
 float fade=smoothstep(0.,.09,progress);
 float hold=smoothstep(.74,.973,progress);
 float a=atan(local.y,local.x+.0001);
 float vein=min(y,(x-y)*.7071);
 float split=abs(${valley}*x-y);
 float kite=abs(x-5.8)+y*3.2;
 float thin=edge(vein,.024)+.46*edge(split,.018);
 float gilt=edge(d,.063)+.66*edge(abs(d)-.226,.022);
 float facet=.5+.5*sin(8.*a);
 float score=edge(kite-2.39,.033)+.46*edge(kite-1.92,.025);
 float stars=paperStars(p*1.78,clock)+.4*paperStars(p*3.9,clock);
 float glint=exp(-1.24*abs(d))*smoothstep(.52,1.,cos(8.*a));
 float threads=thin+score+.46*edge(r-.62*size,.062);
 vec3 foil=vec3(1.99,1.15,.46);
 vec3 printColor;
 if(hit){
   float flash=1.-smoothstep(.028,.152,hitAge);
   float dust=mix(.5+.5*sin(1.32*p.x+.91*p.y+sin(p.y*.7)),.55+.35*cos(p.x*.4-p.y*.7),.64);
   if(wings){
     // Moonlight exposes the night between the eight points.
     float ribbon=sin(.62*p.y+.35*local.x+2.8*dust-hitAge*2.);
     float nebula=exp(-3.2*abs(ribbon+.16*sin(2.*p.x-p.y)));
     printColor=mix(vec3(.011,.013,.09),vec3(.079,.26,.63),dust);
     printColor+=vec3(.046,.46,.57)*nebula*(.52+dust);
     printColor+=vec3(.43,.15,.39)*dust*dust+vec3(.52,.91,1.5)*(stars+.16*threads);
     printColor+=vec3(.51,.91,1.19)*(flash*(.29+.68*facet)+.4*glint);
   }else{
     printColor=mix(vec3(.098,.015,.123),vec3(.44,.095,.23),facet);
     printColor+=vec3(1.39,.83,.28)*(flash*.65+stars+.21*threads+.23*glint);
   }
   return vec4(printColor+foil*gilt*(wings?1.:.26+.65*flash),.96*(1.-smoothstep(.19,.76,hitAge)));
 }
 if(safe){
   vec3 azure=mix(vec3(.019,.194,.398),vec3(.043,.65,.861),facet);
   azure+=vec3(.61,1.38,1.77)*(.18*threads+.6*stars+.34*glint+.81*gilt);
   return vec4(azure,fade*min(1.,.69+.39*gilt));
 }
 float rise=.34*progress+.35*hold;
 vec3 red=mix(vec3(.47,.018,.071),vec3(1.28,.067,.062),rise+.16*facet);
 red+=foil*(.82*gilt+stars*.47+.102*threads+glint*(.13+.42*hold));
 return vec4(red,fade*min(1.,.66+.23*rise+.37*gilt));
}
vec4 chapter(vec2 p,float k,float width,float shift,float progress){
 if(k>=7.)return chart(p,k==7.,width,progress);
 float u=p.x, v=p.y;
 bool stars=k==6.;
 float water=u-3.16*turnSide*sin(.33*(v-shift));
 vec2 cell=abs(mod(p-shift+3.5,7.)-3.5);
 float d=stars?max(cell.x,cell.y)+1.46*min(cell.x,cell.y)-width
              :abs(water)-width;
 float ink=1.-smoothstep(-.013,.013,d);
 float hair=edge(d+.205,.015);
 float stripe=sin(3.55*(stars?cell.y-cell.x:v)-clock*3.);
 float pulse=smoothstep(.74,.994,progress);
 float letters=stars?edge(min(cell.x,cell.y),.029):edge(1.-abs(stripe),.021);
 float guide=edge(d+.052,.052)+hair*(.32+.68*step(0.,stripe));
 float rib=stars?exp(-1.26*length(cell)):exp(-abs(water)*2.);
 vec3 gilt=vec3(1.76,.96,.39);
 if(hitAge>=0.){
   if(d>0.)discard;
   float t=hitAge;
   float flame=.5+.5*sin(1.87*u+.37*sin(4.2*v)+v*2.2-10.*t);
   vec3 body=mix(vec3(.094,.026,.35),vec3(.03,.55,.83),flame);
   vec3 hot=mix(vec3(1.95,.52,.19),vec3(2.36,1.56,.59),flame);
   vec3 c=mix(body,hot,1.-smoothstep(.02,.21,t)) + gilt*(guide+rib+.35*letters);
   return vec4(c,.94*(1.-smoothstep(.13,.55,t)));
 }
 float thread=.5+.5*sin(5.6*d+1.7*sin(1.7*v)+.42*u+clock*3.);
 vec3 danger=mix(vec3(.67,.026,.092),vec3(1.17,.12,.107),.21*thread+.5*progress+.29*pulse);
 danger+=gilt*(guide+.19*letters*hair+.21*rib+.1*letters*pulse);
 float wash=.56+.16*progress+.12*pulse+.38*guide;
 return vec4(danger,min(1.,wash)*ink*smoothstep(0.,.09,progress));
}`
