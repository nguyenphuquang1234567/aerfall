// A painted storm horizon beyond the arena. The foreground, bell and raptor
// stay in world space. A brief negative exposure precedes the last discharge.
export const skybellGLSL = `
uniform sampler2D fuSky;
uniform vec4 fuStorm,fuStrike;
uniform mat4 fuWorld;
vec3 skybell(vec3 col, float z, float ink) {
  float weight=fuStorm.x;
  if(weight<.001)return col;
  float t=fuStorm.y;
  // Cool the arena beyond the fight. Bright metal retains its highlights.
  if(t<0.) {
    float edge=smoothstep(.11,.63,length(v-.5));
    float shade=.84*edge+.43*smoothstep(4.,14.,z);
    float body=1.-smoothstep(.61,1.96,max(col.r,max(col.g,col.b)));
    vec3 tint=vec3(.067,.214,.53)+.036*ink;
    return mix(col,col*tint,clamp(shade*body*weight*fuStorm.w,0.,.79));
  }
  float aspect=size.x/max(size.y,1.);
  vec2 uv=(v-.5)*vec2(min(1.,aspect*.5625),min(1.,1.778/max(.1,aspect)))+.5;
  vec3 sky=texture2D(fuSky,uv).rgb;
  float dip=smoothstep(3.78,3.949,t)*(1.-smoothstep(4.011,4.147,t));
  float dawn=smoothstep(4.177,4.56,t);
  float blink=fuStorm.w*(.54*exp(-abs(t-1.38)*14.)+.49*exp(-abs(t-2.58)*14.)+.62*exp(-abs(t-4.132)*12.));
  float glint=clamp(dot(sky,vec3(.28,.54,.18))*2.,0.,1.);
  vec3 fire=mix(vec3(.08,.016,.087),vec3(1.61,.61,.13),glint);
  sky=mix(sky*.74,fire,.74*dawn);
  sky+=vec3(.068,.125,.21)*blink+sky*blink*.52;
  float fog=smoothstep(fuStorm.z+1.42,fuStorm.z+5.1,z);
  vec3 stage=col*mix(vec3(.35,.51,.91),vec3(1.22,.57,.32),dawn);
  stage+=vec3(.23,.49,.81)*ink*(.5+blink);
  stage+=col*.57*blink;
  if(t<=3.25)return mix(col,mix(stage,sky,fog),weight);
  vec3 world=(fuWorld*vec4((v*2.-1.)*z,-z,1.)).xyz;
  vec2 floorPos=vec2(dot(world.xz,vec2(fuStrike.x,-fuStrike.y)),dot(world.xz,fuStrike.yx));
  float radius=length(floorPos);
  float age=t-3.985, hit=max(0.,age);
  float charge=smoothstep(-.38,-.06,age);
  float discharge=smoothstep(-.012,.0,age);
  float falloff=exp(-hit*5.);
  float chalk=dip*fuStorm.w;
  float air=smoothstep(3.43,3.96,t)*(1.-smoothstep(4.16,4.61,t));
  // The silhouette stays in the opaque image. Protect the highlights
  // on the head and the fighter's rim while the distant sky goes dark.
  float edge=smoothstep(.47,1.72,max(col.r,max(col.g,col.b)));
  stage*=mix(vec3(1.),vec3(.021,.047,.118),chalk*(1.-edge));
  sky*=1.-.87*chalk;
  vec3 lit=mix(stage,sky,fog);
  vec3 cold=vec3(.031,.43,1.23);
  float seam=abs(abs(floorPos.x)-1.88);
  float height=world.y;
  float clear=1.-smoothstep(.02,.35,abs(height));
  float below=exp(-.42*radius);
  float surf=texture2D(apAtlas,world.xz*vec2(.31,.57)).r;
  float mirror=exp(-seam*1.84)*(1.-smoothstep(.6,6.,abs(floorPos.y)));
  float spill=air*exp(-.54*abs(height))*(below+.41*mirror);
  float ground=discharge*(1.-smoothstep(0.,.47,hit))*clear;
  float flare=charge*(.21+falloff*discharge*1.58)*fuStrike.w;
  float reflectance=clamp(.38+.79*surf+.72*col.g,0.,1.45);
  lit+=cold*(spill*flare*reflectance*mix(.29,1.,clear)+ground*(.14+mirror*.86)*reflectance);
  lit+=vec3(.29,1.61,3.24)*clear*below*fuStrike.z;
  lit+=vec3(.092,.48,.91)*ink*air*discharge*falloff*(1.-fog);
  // Short, irregular sheet flash high behind the return stroke.
  float distanceToHit=length((v-.5)*vec2(aspect,.95));
  float flash=exp(-3.53*distanceToHit);
  lit+=cold*flash*(.18+glint)*fog*discharge*falloff*fuStorm.w;
  lit+=vec3(.36,.88,1.34)*flash*fuStrike.z*(fog+.089*edge);
  return mix(col,lit,weight);
}`
