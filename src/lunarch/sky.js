// Pull the distant islands into an ink landscape. The courtyard keeps
// its depth and original silhouettes throughout the five steerable hits.
export const lunarSky = /* glsl */ `
uniform vec3 lunation;
float ridge(vec2 p,float fine) {
  float crest=texture2D(apAtlas,p*vec2(1.32,.21)).r;
  float crag=texture2D(apAtlas,p*vec2(3.84,.59)).r;
  float slope=.52*crest+.39*crag+.09*fine;
  float summit=.42*pow(max(.0001,slope),1.83);
  return summit-p.y;
}
vec3 lunarGrade(vec3 col, float z){
 float t=lunation.x;
 if(t<=0.)return col;
 float dawn=smoothstep(.38,2.22,t)*(1.-smoothstep(10.84,12.62,t));
 float night=smoothstep(4.53,6.42,t)*(1.-smoothstep(10.75,12.16,t));
 float horizon=smoothstep(43.,79.,z);
 float skyMask=smoothstep(62.,103.,z);
 float l=dot(col,vec3(.23,.65,.12));
 float steel=smoothstep(.42,1.06,l);
 float fall=smoothstep(8.59,10.38,t);
 float burn=smoothstep(8.24,9.86,t)*(1.-smoothstep(10.47,11.68,t));
 vec2 uv=vec2((v.x-.5)*size.x/size.y,v.y-.5);
 vec3 paper=vec3(.95,.81,.66);
 vec3 carbon=vec3(.007,.006,.015);
 vec3 soot=mix(carbon,vec3(.204,.195,.23),smoothstep(.11,.65,l));
 vec3 stone=soot+paper*smoothstep(.31,.99,l)*.57;
 vec3 ink=mix(col,stone,.9);
 ink=mix(ink,ink*.25+vec3(.031,.01,.012)*l,night*(1.-steel*.58));
 ink=mix(ink,paper*.69,horizon*.64);
 vec3 painted=mix(col,ink,dawn*(.78+.21*horizon)*(1.-.87*steel*(1.-horizon)));
 if(skyMask>0.){
   float trace=texture2D(apAtlas,uv*6.81).r;
   vec2 point=vec2(uv.x,uv.y-.15*fall+.031*sin(.54*t));
   vec2 sky=point*vec2(.64,1.66)+vec2(-t*.019,.027*t);
   vec2 curl=texture2D(apAtlas,sky*.54).ba-.5;
   vec2 q=sky+curl*.086;
   float wet=texture2D(apAtlas,q*.49).r;
   float wash=.45*wet+.37*texture2D(apAtlas,q*1.31).r+.18*texture2D(apAtlas,q*3.32).r;
   float vapor=texture2D(apAtlas,q*vec2(.72,.49)+.056*wash).g;
   float bank=wash+.27*(vapor-.5)+.12*(trace-.5);
   float dark=smoothstep(.27,.78,bank+.19*uv.y);
   vec3 cloud=mix(paper,vec3(.14,.136,.16),.77*dark);
   cloud=mix(cloud,carbon,.94*smoothstep(.56,.84,bank+.19*uv.y));
   float flare=exp(-4.18*length(vec2(uv.x*.64,uv.y-.1)));
   cloud+=paper*(.11*trace+.68*flare)*(.61+.39*vapor);
   float thin=smoothstep(.24,.64,bank);
   cloud=mix(cloud,vec3(.35,.008,.023),burn*thin*.71);
   float escarpment=.154*abs(uv.x)+.047*sin(uv.x*4.);
   float range=ridge(point+vec2(-.017*t,.36-escarpment),trace);
   float nearRange=ridge(point*vec2(1.34,1.)+vec2(.72-.024*t,.586-escarpment*1.35),trace);
   float cloudline=clamp(wash+vapor*.27-.19,0.,1.);
   float valley=1.-smoothstep(.025,.28,range+.094*cloudline);
   vec3 mountain=mix(carbon,vec3(.17,.16,.18),vapor*trace);
   cloud=mix(cloud,mountain,smoothstep(-.005,.009,range)*(.29+.42*valley));
   cloud=mix(cloud,mountain*.41,smoothstep(-.004,.005,nearRange)*(.8+.17*cloudline));
   cloud*=.88+.17*trace;
   painted=mix(painted,cloud+col*.016,skyMask*(.6*dawn+.4*night));
 }
 return painted*(1.-lunation.y*.81);
}`
