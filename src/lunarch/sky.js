// Shared by the distant waxing moon and the two physical lobes at Moonfall.
// Ink pools in the shaded maria. The same veins persist when the halves part.
export const lunarSurface = /* glsl */ `
vec3 vermilion(vec2 p, sampler2D paper, float light) {
  float r=length(p);
  vec2 q=p*.32+vec2(.36,.72);
  vec2 flow=texture2D(paper,q*.83).ba-.5;
  vec2 veins=q+.09*flow;
  float grain=texture2D(paper,veins*5.24).r;
  float mountains=texture2D(paper,veins).r*.51+texture2D(paper,veins*2.6).r*.31+grain*.18;
  float s=clamp(mountains+.16*p.x-.17*p.y+.026*grain,0.,1.);
  vec3 shade=mix(vec3(.094,.001,.022),vec3(.71,.003,.027),smoothstep(.12,.56,s));
  vec3 body=mix(shade,vec3(1.93,.095,.036),smoothstep(.34,.78,s));
  body+=vec3(.39,.084,.026)*smoothstep(.66,.75,s)*grain;
  float shore=1.-smoothstep(.0,.024,abs(s-.424));
  body+=vec3(.44,.037,.012)*shore*grain;
  float frost=smoothstep(.78,1.,r);
  body+=vec3(.85,.19,.076)*frost*frost;
  float brass=smoothstep(.974,.998,r+.009*(grain-.5));
  body=mix(body,vec3(3.8,1.97,.69),brass);
  return mix(body,vec3(2.26,1.53,.77)*(.44+.67*mountains),light);
}`

export const lunarSky = /* glsl */ `
uniform vec3 lunation;
uniform vec2 moonPhase;
${lunarSurface}
float karst(vec2 p){
  float cliff=texture2D(apAtlas,p*vec2(.66,.056)).r;
  float crest=texture2D(apAtlas,p*vec2(2.49,.31)).r;
  float ridge=.71*cliff+.29*crest;
  return .35*pow(max(.0001,ridge),1.86)-p.y;
}
vec3 lunarGrade(vec3 col, float z){
  float dawn=lunation.x;
  if(dawn<=0.)return col;
  float charge=moonPhase.x, descent=moonPhase.y;
  float t=time*.19;
  vec2 uv=(v-.5)*vec2(size.x/max(size.y,1.),1.);
  float l=dot(col,vec3(.23,.65,.12));
  float chroma=max(max(col.r,col.g),col.b)-min(min(col.r,col.g),col.b);
  float tell=max(smoothstep(.23,.66,chroma),smoothstep(.6,1.2,l));
  float distanceFade=smoothstep(8.,23.,z);
  float night=.65+.16*charge+.15*descent;
  vec3 ink=vec3(.004,.004,.018)+vec3(.195,.253,.47)*l;
  vec3 lit=mix(col,ink,night*(.72+.28*distanceFade)*(1.-.87*tell*(1.-distanceFade)));
  lit*=1.-(.32+.47*descent+.16*distanceFade)*(1.-.92*tell*(1.-distanceFade));
  float mist=smoothstep(13.,36.,z);
  float skyMask=smoothstep(24.,67.,z);
  lit=mix(lit,vec3(.036,.014,.054),mist*.71);
  if(mist>0.){
    vec2 q=uv+vec2(-.052*t,.016*t);
    vec2 wind=texture2D(apAtlas,q*.43).ba-.5;
    vec2 w=q*vec2(.42,1.21)+.054*wind;
    float wash=texture2D(apAtlas,w).r*.64+texture2D(apAtlas,w*2.19).r*.36;
    float dry=texture2D(apAtlas,q*3.46).r;
    float mistLine=texture2D(apAtlas,w*vec2(.97,.85)+wash*.059).g;
    float bank=.57*wash+.38*mistLine+.05*dry;
    float horizon=exp(-3.9*abs(uv.y-.11));
    vec3 cloud=mix(vec3(.005,.007,.031),vec3(.115,.058,.132),horizon);
    cloud+=mix(vec3(.27,.057,.083),vec3(.71,.113,.067),charge)*horizon*smoothstep(.32,.77,bank);
    vec2 cell=uv*78.;
    vec2 seed=floor(cell);
    float pin=fract(sin(dot(seed,vec2(37.54,23.47)))*2146.7);
    vec2 offset=fract(cell)-.5;
    cloud+=vec3(1.6,.85,.41)*smoothstep(.972,1.,pin)*exp(-dot(offset,offset)*34.)*(.35+.34*dry);
    // The terminator retreats at every confirmed forge. Extinguish the
    // distant moon as its solid counterpart arrives inside the arena.
    vec2 p=(uv-vec2(min(.416,.288*size.x/max(size.y,1.)),.28))/(.123+.066*charge);
    float r=length(p);
    float edge=1.-smoothstep(.986,1.,r);
    float terminator=length(p-vec2(.42+1.76*charge,-.18));
    float face=smoothstep(.936,.966,terminator);
    float corona=exp(-4.1*abs(r-1.))*(.38+.59*face);
    vec3 moon=mix(vec3(.029,.004,.029),vermilion(p,apAtlas,0.),face);
    vec3 halo=cloud+vec3(.67,.015,.032)*corona;
    cloud=mix(cloud,mix(halo,moon,edge),1.-descent);
    float fog=smoothstep(.49,.72,bank-.23*uv.y);
    cloud=mix(cloud,vec3(.64,.206,.123)*(.67+.41*mistLine),.88*fog);
    float left=.11*abs(uv.x)+.035*sin(uv.x*4.);
    float high=karst(uv+vec2(-.033*t,.067-left));
    float low=karst(uv+vec2(.36-.057*t,.17-left*.86));
    cloud=mix(cloud,vec3(.031,.009,.037)+vec3(.122,.087,.124)*mistLine,
      .83*smoothstep(-.006,.004,high+.013*dry));
    cloud=mix(cloud,vec3(.008,.007,.023)+.053*wash*mistLine,smoothstep(-.002,.004,low));
    lit=mix(lit,cloud,(.43*mist+.57*skyMask));
  }
  return mix(col,lit,dawn)*(1.-lunation.y*.83);
}`
