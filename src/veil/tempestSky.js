// World directions on the court's existing skydome, also evaluated by
// the wet pavement reflection. Storm clouds curl towards the descending fire.
export const tempestSky = `
uniform vec4 storm;
uniform float stormFlash;
uniform vec2 sealBurst;
vec3 stormLight(vec3 rd){
  float age=storm.x, darken=storm.z;
  vec3 dir=vec3(dot(rd.xz,vec2(cos(storm.w),-sin(storm.w))),rd.y,dot(rd.xz,vec2(sin(storm.w),cos(storm.w))));
  float h=max(0.,dir.y);
  vec3 sun=normalize(vec3(-.44,.084,-1.)+vec3(.00001));
  float s=length(dir-sun);
  float horizon=exp(-h*5.1);
  float rift=smoothstep(10.09,10.91,age)*(1.-smoothstep(11.48,12.48,age));
  vec3 axisSky=normalize(vec3(.78,.56,-.49)+vec3(.00001));
  float arc=length(dir-axisSky);

  vec2 q=dir.xz/(h+.235);
  q-=rift*axisSky.xz/(axisSky.y+.235);
  float radius=length(q);
  float a=1.17*darken/(.53+radius)+age*.059*darken;
  q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
  vec2 uv=q*vec2(.024,.037)+vec2(.293-age*.0019,.44);
  float n=cloud(uv);
  float w=cloud(2.36*uv+.022*n);
  float scallop=cos(arc*57.+4.7*age+n*7.4);
  float roll=radius*6.2+5.6*n+1.9*w-.54*age;
  float f=.64*n+.36*w+.034*rift*scallop+.049*darken*cos(roll);
  float rim=exp(-32.*abs(f-.49));
  float body=smoothstep(.398,.61,f);
  float fire=exp(-s*2.24);
  vec3 hi=vec3(.017,.037,.166);
  vec3 hot=vec3(1.73,.366,.109)+fire*vec3(1.71,.78,.218);
  vec3 sky=mix(hi,hot,horizon);
  vec3 shadow=mix(vec3(.021,.018,.063),vec3(.197,.057,.136),horizon);
  vec3 cloudColor=mix(shadow,vec3(.336,.152,.266),smoothstep(.57,.81,w));
  sky=mix(sky,cloudColor,body*(.93-.19*horizon));
  sky+=vec3(1.63,.423,.145)*rim*(.11+1.86*horizon)*(.38+.99*fire);
  sky+=vec3(3.2,1.88,.73)*((1.-smoothstep(.028,.032,s))+.38*exp(-12.*s)+.16*exp(-61.*abs(dir.y-.08)-3.*s));
  float veins=smoothstep(.27,.74,f+.33*(.49-w));
  vec3 dusk=mix(vec3(.128,.104,.325),vec3(.002,.002,.023),veins);
  dusk+=vec3(.07,.062,.19)*rim+vec3(.067,.038,.18)*w*w;
  float neck=length(dir-vec3(-.18,.82,-.56));
  float backlight=exp(-neck*2.9)+.66*exp(-7.*abs(h-.55));
  dusk+=vec3(.52,.122,1.16)*backlight*(1.11-veins+rim*.65)*(.38+stormFlash*2.7);
  dusk+=vec3(1.76,.91,2.63)*stormFlash*exp(-6.*neck)*(.67+w);
  dusk*=.69+.48*smoothstep(.0,.78,sin(roll+1.45)+n-.31);
  dusk+=vec3(.57,.149,.025)*horizon*horizon;
  dusk+=vec3(.51,.18,1.06)*impact*(1.12-veins);
  dusk*=.72+.37*w;
  dusk+=vec3(1.66,.37,1.17)*rift*exp(-arc*5.7)*max(.0,1.18-veins+.42*scallop);
  dusk+=vec3(4.6,1.16,.49)*rift*exp(-arc*15.);
  sky=mix(sky,dusk,darken*smoothstep(.002,.23,h));
  sky+=vec3(.72,.148,.024)*exp(-s*6.)*(1.-darken*.8);
  float fireball=smoothstep(12.73,12.84,age)*(1.-smoothstep(12.86,13.61,age));
  sky+=fireball*vec3(.84,.175,.069)*exp(-4.2*h)*(1.17-body*.78);
  // Light the clouds above the mountain silhouettes. Below the horizon
  // h is pinned to zero and the cloud projection degenerates into stripes.
  sky+=sealBurst.y*exp(-3.24*h)*(.17+.8*(1.-body)+rim)*vec3(.68,.26,1.39)*smoothstep(.0,.21,h);
  if(dir.y<.18){
    vec2 axis=dir.xz;
    float ridge=.099*cloud(axis*.041)+.039*cloud(axis*.19);
    float near=.058*cloud(axis*.081+.297)+.014*cloud(axis*.43);
    sky=mix(sky,vec3(.164,.06,.167)+.242*fire,1.-smoothstep(ridge-.009,ridge,dir.y+.025));
    sky=mix(sky,vec3(.049,.024,.088)+.071*fire,1.-smoothstep(near-.009,near,dir.y+.02));
    sky=mix(sky,vec3(.041,.019,.071),smoothstep(.018,.19,-dir.y));
  }
  float duskMask=smoothstep(.012,.37,h);
  vec3 twilightBlue=mix(vec3(.027,.045,.16),vec3(.003,.004,.033),body);
  float shaft=exp(-4.6*abs(dir.x))*smoothstep(.0,.22,h);
  twilightBlue+=vec3(.114,.034,.197)*shaft*(.66+.34*w);
  sky=mix(sky*(1.-vec3(.32,.31,.18)*sealBurst.x),twilightBlue+.037*rim,duskMask*sealBurst.x*.94);
  return sky;
}
`
