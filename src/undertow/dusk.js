// A storm over open water. The distant plate replaces only distant opaque
// pixels. The hero, anchor, rigging and lit foam are independent 3D objects.
export const squall = /* glsl */ `
uniform vec4 utStorm;
float utFeather(float x){return smoothstep(-.002,.002,x);}
float utNoise(vec2 p){return texture2D(apAtlas,p).r;}
vec3 utSky(vec3 rgb,float depth,float outline){
  if(utStorm.x<.001) return rgb;
  float f=utStorm.x,t=f*.016667;
  float mixIn=smoothstep(0.,11.,f)*(1.-smoothstep(212.,233.,f));
  float focus=utStorm.y;
  vec2 xy=(v-.5)*vec2(size.x/max(1.,size.y),1.);
  float farfield=smoothstep(focus+1.58,focus+4.6,depth);
  float squall=smoothstep(32.,67.,f)-smoothstep(124.,171.,f);
  float horizon=-.196-.23*squall+.11*smoothstep(150.,175.,f);
  float height=xy.y-horizon;
  float surface=1.-utFeather(height);
  float sunX=-.252+.04*t+.44*squall;
  float x=xy.x-sunX;
  float y=abs(height);
  vec2 pos=vec2(x,y);
  vec2 uv=pos*vec2(.54,1.13)+vec2(.036*t,.19);
  vec4 flow=texture2D(apAtlas,uv);
  float n=utNoise(uv*1.47+.03*flow.ba)+.33*utNoise(uv*3.3-.019*t);
  float swell=utNoise(vec2(x*.28,3.5*y+.046*t));
  float wave=(.62*flow.g+.38*swell-.53);
  pos.y+=surface*wave*.156;
  pos.x+=surface*(.29+.27*y)*wave;
  vec2 moon=pos-vec2(0.,.32+.067*squall);
  float d=length(moon);
  float mist=exp(-y*4.69),corona=exp(-3.9*d);
  float clouds=n+flow.g*.48+.13*sin(9.*y+4.*x)-y*.32;
  vec3 sky=mix(vec3(.015,.004,.078),vec3(.213,.065,.409),mist+corona*.54);
  sky+=vec3(1.15,.193,.16)*corona+vec3(.79,.16,.053)*mist*exp(-abs(x)*2.18);
  vec2 grid=xy*139.;
  vec2 dotUV=fract(grid)-.5;
  float noise=fract(52.982*fract(dot(floor(grid),vec2(.06711,.005837))));
  sky+=vec3(1.92,1.28,.62)*step(.978,noise)*exp(-dot(dotUV,dotUV)*71.)*(.64+.35*sin(noise*513.+4.*t));
  float radius=.204+.098*squall;
  float disc=1.-utFeather(d-radius);
  vec3 day=mix(vec3(1.16,.193,.125),vec3(1.32,1.04,.69),smoothstep(.06,.68,pos.y+.19*n));
  day+=.18*vec3(1.,.7,.44)*step(.67,n);
  sky=mix(sky,day,disc);
  float band=clouds-.14*disc;
  vec3 shadow=mix(vec3(.052,.009,.11),vec3(.235,.062,.259),.56*n+.22*mist);
  vec3 cloud=mix(shadow,vec3(.67,.107,.22),.7*corona+.28*mist);
  sky=mix(sky,mix(cloud,sky,.23),smoothstep(.72,.78,band));
  sky+=vec3(1.,.49,.24)*(.35+corona)*smoothstep(.686,.72,band)*(1.-smoothstep(.72,.749,band));
  sky=mix(sky,shadow*.31,smoothstep(.92,.99,band));
  float w=utNoise(vec2(.21*x-.027*t,2.6*y+.045*t))*.6+.4*texture2D(apAtlas,vec2(.69*x,6.1*y+.12*t)).g;
  vec3 water=mix(vec3(.013,.003,.055),vec3(.31,.117,.52),w*w);
  water=mix(water,sky,smoothstep(.385,.612,w)*.85);
  water+=vec3(.88,.56,.99)*smoothstep(.618,.665,w)*(.28+corona);
  sky=mix(sky,water,surface);
  sky+=vec3(.94,.31,.19)*exp(-abs(height)*133.);
  float edge=smoothstep(.39,.97,length(xy*vec2(.9,1.1)));
  vec3 subject=rgb*vec3(1.05,.84,1.13)+vec3(.042,.002,.074)*outline;
  float mask=smoothstep(137.,154.,f)*(1.-smoothstep(166.,177.,f));
  vec3 col=mix(subject,sky,farfield)*(1.-.47*edge);
  col*=1.-mask*.48;
  return mix(rgb,col,mixIn);
}`

// One hard etching of the real composite on the anchor collision. The
// timer advances through hitstop, so slow machines don't get a long flash.
export const engraving = /* glsl */ `
 if(utStorm.z>.001){
   vec2 dir=(v-pulse.xy)*vec2(size.x/max(1.,size.y),1.);
   float d=length(dir);
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   float tooth=fract(23.51*fract(sin(floor(atan(dir.y+.0001,dir.x+.0001)*82.))*771.13));
   float l=dot(col,vec3(.299,.587,.114));
   vec3 etch=mix(vec3(1.42,1.25,1.05),vec3(.011,.003,.033),smoothstep(.093,.218,l+.07*grain));
   etch=mix(etch,vec3(.93,.014,.056),smoothstep(.69,1.32,col.r-1.5*col.g));
   etch=mix(etch,vec3(.009,.003,.019),smoothstep(.34,.64,d+(tooth-.42)*.58)*step(.6,tooth));
   col=mix(col,etch,utStorm.z);
 }`
