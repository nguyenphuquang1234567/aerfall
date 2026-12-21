// A painted storm horizon beyond the arena. The foreground, bell and raptor
// stay in world space. A brief negative exposure precedes the last discharge.
export const skybellGLSL = `
uniform sampler2D fuSky;
uniform vec4 fuStorm;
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
  float dip=smoothstep(3.79,3.912,t)*(1.-smoothstep(3.957,3.986,t));
  float dawn=smoothstep(3.982,4.27,t);
  float blink=fuStorm.w*(.54*exp(-abs(t-1.38)*14.)+.49*exp(-abs(t-2.58)*14.)+1.4*exp(-abs(t-4.01)*11.));
  float glint=clamp(dot(sky,vec3(.28,.54,.18))*2.,0.,1.);
  vec3 fire=mix(vec3(.08,.016,.087),vec3(1.61,.61,.13),glint);
  sky=mix(sky*.74,fire,.74*dawn);
  sky+=vec3(.068,.125,.21)*blink+sky*blink*.52;
  float fog=smoothstep(fuStorm.z+1.42,fuStorm.z+5.1,z);
  vec3 stage=col*mix(vec3(.35,.51,.91),vec3(1.22,.57,.32),dawn);
  stage+=vec3(.23,.49,.81)*ink*(.5+blink);
  stage+=col*.57*blink;
  return mix(col,mix(stage,sky,fog)*(1.-.79*dip*fuStorm.w),weight);
}`
