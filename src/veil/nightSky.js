import { openFloor } from './fault'

// Unfold the existing court into an ocean of fractured basalt. World-space
// sampling keeps the light coherent across the floor reflection and the sky.
export const nightSky = `
uniform vec3 midnight;
vec2 cellKey(vec2 x){
  vec3 p=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.xx+p.yz)*p.zy);
}
vec2 cleavage(vec2 x){
  vec2 k=floor(x),f=fract(x);
  float d=10.,e=10.,id=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 g=vec2(float(i),float(j)),p=cellKey(k+g);
    vec2 r=g+.84*p-f;
    float b=dot(r,r);
    if(b<d){id=p.y;e=d;d=b;}else e=min(e,b);
  }
  return vec2(e-d,id);
}
float stars(vec2 uv,float scale,float t){
  vec2 p=uv*scale,k=floor(p),s=cellKey(k),d=fract(p)-.72*s-.14;
  float l=length(d);
  float lum=smoothstep(.906,1.,s.y)*(.65+.35*sin(s.x*40.+t));
  float flare=exp(-58.*min(abs(d.x),abs(d.y))-12.*l);
  float aa=clamp(length(fwidth(p)),.01,.7);
  return lum*(1.-smoothstep(.103,.25,l))*(.06/(.03+aa+13.*l*l)+1.87*flare*step(.985,s.y));
}
vec3 firmament(vec3 rd,vec3 outside){
  float t=midnight.x, m=midnight.y;
  vec2 p=vec2(atan(rd.x,-rd.z+.000001),asin(clamp(rd.y,-1.,1.)));
  p.x=mod(p.x-midnight.z+3.141593,6.283186)-3.141593;
  vec2 uv=p+vec2(.004*t,.032*sin(4.*p.x+.17*t));
  float n=cloud(.009*uv+vec2(.127,.017));
  float r=cloud(uv*.021+vec2(.006*n,.003*cos(1.9*n)+t*.00037));
  float a=cloud(uv*.075+vec2(.024*r,.02*n));
  float dust=clamp(.44*n+.38*r+.18*a,0.,1.);
  float line=exp(-abs(uv.y+.145-.13*(n-.55))*6.);
  float galaxy=exp(-abs(.21+.31*uv.x-uv.y+.49*(r-.54))*4.6);
  float misty=smoothstep(.32,.8,dust);
  vec3 c=mix(vec3(.002,.001,.011),vec3(.02,.008,.062),misty);
  c+=(.29+misty)*galaxy*vec3(.117,.062,.38)*misty*misty;
  c+=line*vec3(.32,.138,.64)*(.35+misty*1.6);
  c+=vec3(.41,.26,.75)*smoothstep(.52,.83,r+.14*a)*misty*(line+galaxy)*.75;
  c=mix(c,vec3(.012,.004,.042),.79*smoothstep(.6,.78,n+.18*r));
  c+=vec3(.23,.095,.47)*smoothstep(.12,.8,-rd.y)*(.09+1.16*misty*misty);
  c+=vec3(.95,.81,1.45)*(stars(p,43.,t*1.65)+.57*stars(p+vec2(.2,.6),108.,-t*.78));
  c+=vec3(.77,.47,1.31)*line*(.035+.074*impact);
  c*=.65-.39*smoothstep(3.44,4.95,t)*(1.-smoothstep(6.27,7.54,t));
  float white=1.-smoothstep(1.41,1.97,t);
  if(white>.0){
    vec2 q=p+vec2(0.,.17);
    vec2 cell=cleavage(3.5*q+vec2(.07,.16)*a);
    float seam=1.-smoothstep(.002,.019,cell.x);
    float radius=length(q)+.051*a;
    float split=smoothstep(1.05,1.59,t)*(1.-smoothstep(.02,.61,radius-1.48*(t-1.04)));
    vec3 ivory=vec3(1.25,1.13,1.37)-cell.y*.24*split;
    ivory=mix(ivory,vec3(.076,.031,.17),seam*split);
    c=mix(c,ivory,smoothstep(.01,.45,white+.38*cell.y-.38));
  }
  return mix(outside,c,m);
}
`

export const obsidian = `
 if(midnight.y>.001){
   float t=midnight.x;
   vec2 warp=vec2(sin(.56*x.y+.15*x.x),sin(.71*x.x-.83*x.y));
   vec2 q=x*.477+vec2(.087,.233)+.15*grain.rb+.14*warp;
   vec2 cell=cleavage(q);
   float split=1.-smoothstep(.002,.028+.015*fleck,cell.x);
   float lip=exp(-10.*cell.x);
   float arc=exp(-3.2*abs(r-25.*(t-8.03)));
   float chill=1.-smoothstep(1.46,1.98,t);
   vec3 rock=vec3(.013,.008,.034)+vec3(.042,.026,.079)*(cell.y*.62+.31*fleck);
   rock+=.195*sky*(.34+.64*cell.y)*(.53+.66*fleck);
   // Grazing highlights break over chipped edges, with only intermittent
   // light between blocks. Reserve the highest values for fresh breaks.
   float chip=smoothstep(.28,.68,.48*grain.g+.39*cell.y+.21*grain.r);
   rock*=max(.05,.67+.44*chip-.79*split-.12*lip);
   rock+=vec3(.37,.19,.82)*(.11*lip+split*(.083+.28*impact+arc))*chip*chip;
   ${openFloor}
   rock+=vec3(.75,.4,1.52)*arc*(.27+lip);
   rock=mix(rock,vec3(.97,.86,1.07)-.77*split*smoothstep(.94,1.53,t),chill);
   col=mix(col,rock,midnight.y);
 }
`
