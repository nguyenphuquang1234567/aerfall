// Let ink mountains replace only the far plane. Saturated warning colours
// on the floor survive the change in light, even on a night stage.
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
 float dawn=lunation.x;
 if(dawn<=0.)return col;
 float night=dawn*.72;
 float t=time*.52;
 float horizon=smoothstep(43.,79.,z);
 float skyMask=smoothstep(62.,103.,z);
 float l=dot(col,vec3(.23,.65,.12));
 float steel=smoothstep(.42,1.06,l);
 float fall=.4;
 float burn=.52;
 vec2 uv=vec2((v.x-.5)*size.x/size.y,v.y-.5);
 vec3 paper=vec3(.95,.81,.66);
 vec3 carbon=vec3(.007,.006,.015);
 vec3 soot=mix(carbon,vec3(.204,.195,.23),smoothstep(.11,.65,l));
 vec3 stone=soot+paper*smoothstep(.31,.99,l)*.57;
 vec3 ink=mix(col,stone,.9);
 ink=mix(ink,ink*.25+vec3(.031,.01,.012)*l,night*(1.-steel*.58));
 ink=mix(ink,paper*.69,horizon*.64);
 float chroma=max(max(col.r,col.g),col.b)-min(min(col.r,col.g),col.b);
 float tell=smoothstep(.33,.8,chroma);
 vec3 painted=mix(col,ink,dawn*(.71+.24*horizon)*(1.-.78*max(steel,tell)*(1.-horizon)));
 painted*=mix(vec3(1.),vec3(.85,.73,.94),dawn*(1.-.85*tell));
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
   vec2 lunar=uv-vec2(.23,.298);
   float d=length(lunar);
   float face=1.-smoothstep(.151,.154,d+.0019*trace);
   float rock=texture2D(apAtlas,lunar*3.1+curl*.11).r;
   float iron=smoothstep(.18,.78,rock*.64+wet*.36+.19*trace);
   vec3 moon=mix(vec3(.132,.001,.018),vec3(1.96,.009,.022),iron);
   float edge=smoothstep(.137,.154,d);
   moon+=edge*vec3(1.5,.32,.15);
   float slit=abs(lunar.y-.38*lunar.x+.013);
   moon=mix(moon,vec3(.014,.002,.019),1.-smoothstep(.003,.005,slit));
   moon+=vec3(2.1,.61,.18)*(1.-smoothstep(.001,.003,abs(slit-.005)));
   cloud+=vec3(.85,.011,.014)*exp(-9.*abs(d-.15));
   cloud=mix(cloud,moon,face*(1.-.83*smoothstep(.55,.82,bank-.46*lunar.y)));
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
