// Angular sky coordinates stay fixed when the player orbits. A layered
// gouache horizon gives the islands a vanishing point below the arena.
export const heavens = `
uniform vec4 fable;
float fleck(vec2 p){
 vec3 s=fract(p.xyx*vec3(.123,.173,.197));
 s+=dot(s,s.yzx+19.17);
 return fract((s.x+s.y)*s.z);
}
float skyNoise(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(fleck(a),fleck(a+vec2(1.,0.)),b.x),mix(fleck(a+vec2(0.,1.)),fleck(a+1.),b.x),b.y);
}
float sparks(vec2 p,float t){
 vec2 id=floor(p); float k=fleck(id);
 vec2 d=abs(fract(p)-.22-.56*vec2(k,fleck(id+5.)));
 float s=.022+.118*max(0.,k-.66);
 float b=length(d)+min(d.x,d.y)*4.6;
 return smoothstep(.51,.85,k)*(1.-smoothstep(s*.26,s+min(.093,fwidth(b)),b))*(.62+.38*cos(41.*k+3.*t));
}
vec3 beyond(vec3 n){
 float t=fable.y,dawn=fable.z;
 vec2 p=vec2(atan(n.x,-n.z+.00001)*.63662,n.y);
 float h=skyNoise(5.*p+vec2(.017*t,0.))*.61+.26*skyNoise(13.*p)+.13*skyNoise(p*36.);
 float river=p.y-.22-.29*sin(p.x*3.14+.51)+.22*(h-.5);
 float nebula=exp(-6.*abs(river))*(.3+.7*h);
 vec3 dark=vec3(.009,.015,.077);
 vec3 c=mix(vec3(.13,.078,.32),dark,smoothstep(-.17,.43,p.y+.25*h));
 c+=nebula*mix(vec3(.045,.34,.62),vec3(.52,.106,.44),h);
 c+=vec3(.02,.056,.13)*h;
 float aurora=p.y-.27+.23*cos(p.x*3.14159+.9)+.038*sin(p.x*12.566+t*.48);
 float veil=exp(-abs(aurora)*8.)*(.23+.6*h+.061*sin(p.x*129.+t*2.1));
 c+=vec3(.044,.34,.36)*veil;
 c+=vec3(.27,.066,.19)*exp(-abs(aurora-.105)*14.)*h;
 float up=1.-smoothstep(-.32,.26,p.y-.18*h);
 c=mix(c,vec3(1.,.32,.39),dawn*.77*up);
 float light=sparks(p*vec2(34.,45.),t)+.4*sparks(p*vec2(69.,91.),-t);
 c+=vec3(1.75,1.48,1.37)*light;
 float mist=p.y+.24+.091*sin(6.283*p.x)+.29*(h-.5);
 c=mix(c,mix(vec3(.88,.42,.55),vec3(1.62,.87,.37),dawn),.75*exp(-abs(mist)*8.));
 float a=skyNoise(vec2(13.*p.x+t*.031,p.y*9.))*.6+.28*skyNoise(p*31.)+.12*skyNoise(p*67.);
 float cloud=p.y+.33+.29*(a-.47);
 c=mix(c,mix(vec3(.34,.29,.63),vec3(1.,.68,.75),a),1.-smoothstep(-.045,.008,cloud));
 c+=vec3(.57,.37,.23)*exp(-abs(cloud)*75.);
 c=mix(c,mix(vec3(.034,.058,.224),vec3(.45,.2,.35),dawn),1.-smoothstep(-.97,-.33,p.y));
 float horizon=fable.z*(1.-smoothstep(-.24,.65,p.y));
 c=mix(c,vec3(1.41,.67,.336),horizon*(.62+.21*h));
 c+=vec3(.34,.19,.064)*exp(-4.*abs(p.y-.039))*horizon;
 float midnight=smoothstep(12.79,14.71,t)*(1.-dawn);
 c*=mix(vec3(1.),vec3(.41,.46,.74),midnight);
 c+=vec3(.46,.75,1.)*midnight*light;
 return c;
}`

// A gilded double-page spread. Keep the print low-contrast under the
// much brighter, coral danger masks. No radial timer or shockwave.
export const endpaper = `
uniform vec4 fable;
vec3 endLeaf(vec2 p,float noise){
 float t=fable.y;
 vec2 q=vec2(dot(p,vec2(cos(fable.w),-sin(fable.w))),dot(p,vec2(sin(fable.w),cos(fable.w))));
 float u=abs(q.x),v=q.y;
 float edge=13.31-length(q),spine=abs(u-.26);
 float light=exp(-u*1.8);
 float atlas=sin(1.21*v+.46*u+2.*sin(.43*u))+sin(.93*u-.45*v+.62*sin(v));
 float band=abs(v-4.*sin(.3*u)-.39*atlas);
 vec3 ink=mix(vec3(.019,.028,.132),vec3(.066,.222,.37),(.56+.22*atlas)*(.4+.6*noise));
 ink+=vec3(.13,.086,.21)*exp(-band*.57);
 ink*=.58+.47*smoothstep(.0,1.22,u);
 float gild=line(edge-.17,.044)+.64*line(edge-.34,.017)+line(spine,.023);
 vec2 rep=vec2((u+.55*sin(floor((v+18.)/3.)))*.39,(v+18.)/3.);
 vec2 d=abs(fract(rep)-.5);
 float star=max(d.x,d.y)+2.8*min(d.x,d.y);
 float point=1.-smoothstep(.033,.063,star);
 float trim=line(edge-.76-.21*sin(24.*atan(q.x,q.y+.00001)),.018);
 vec3 gold=vec3(1.51,.871,.384);
 ink+=gold*(.62*gild+.37*trim+point*(.48+.36*sin(t*1.35+v*7.))+.17*light);
 ink+=vec3(.26,.19,.31)*(.61+.25*noise)*fable.z;
 return ink;
}`
