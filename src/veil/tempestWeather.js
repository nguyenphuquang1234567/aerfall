import * as T from 'three'
import { TAU, surface } from '../mesh'
import { volume } from './witchfireVolume'
import { stormSight } from './tempestStone'
import { windEnd, windSegments } from './tempest'

function prism() {
  const heights = [0, 0.084, 0.62, 0.77, 1],
    widths = [0.3, 0.83, 1, 0.71, 0.002]
  return surface(4, 6, (u, v, i, j) => {
    const tip = i === 4 ? 1 : 0
    const az = TAU * v + 0.11 * i
    return [
      Math.cos(az) * widths[i] + 0.34 * tip,
      heights[i] + (i === 3 ? 0.058 * Math.cos(az) : 0),
      Math.sin(az) * widths[i] * 0.86 + 0.13 * tip,
    ]
  }).toNonIndexed()
}
export function winter(layer, small) {
  const ice = layer(
    'hoarfrost blades',
    640,
    prism(),
    `
    vec3 p=position;
    p.xz*=at.w;
    p.xz=mat2(cos(arc.w),sin(arc.w),-sin(arc.w),cos(arc.w))*p.xz;
    p.y*=length(arc.xyz);
    world+=aroundY(arc.xyz)*p;
  `,
    `
    uniform sampler2D sceneColor;
    void main(){
      vec3 N=normalize(cross(dFdx(world),dFdy(world))+vec3(.00001));
      vec3 view=normalize(cameraPosition-world+vec3(.00001));
      float edge=1.-abs(dot(N,view));
      float face=abs(dot(N,vec3(-.64,.69,.33)));
      float h=local.y;
      vec3 p=local;
      vec2 uv=p.xz*.13+vec2(.35,.83)*h;
      vec2 e=ink(uv+state.z,.03*clockFire);
      float vein=filament(e.x+.24*e.y-.647,.007);
      float rift=filament(local.y+.11*e.x-.17*local.x-.31,.015);
      float peak=smoothstep(.73,1.,h);
      float facet=.26+.56*face+.37*edge;
      vec2 q=gl_FragCoord.xy/size+.028*(mat3(viewMatrix)*N).xy;
      vec3 reflection=texture2D(sceneColor,clamp(q,.002,.998)).rgb;
      vec3 base=mix(vec3(.012,.041,.169),vec3(.09,.258,.51),smoothstep(.17,.94,facet));
      vec3 c=base*(.42+.75*e.y)+.24*reflection;
      float shine=.46*peak+.41*vein+.16*rift+.91*edge*edge+.63*smoothstep(.88,.97,face);
      shine+=.38*filament(fract(atan(p.z,p.x+.00001)*.95493-.062*h+.5)-.5,.014);
      shine*=.61+.79*e.x;
      float frost=1.-smoothstep(.06,.47,h+.26*e.x);
      c+=vec3(.61,1.08,1.56)*(.42*frost+shine*.69);
      c*=.48+.68*smoothstep(.33,.82,face);
      c+=vec3(.48,.96,1.27)*state.y*(1.-.4*quiet);
      c+=vec3(.43,.68,.86)*smoothstep(.69,.81,e.x)*smoothstep(.21,.74,h);
      c+=vec3(.47,.69,1.2)*(1.-smoothstep(0.,.22,separation()));
      float fade=state.x*mix(sightline(world),1.,state.w);
      paint(c,.945,fade);
    }`,
    { solid: true, side: T.DoubleSide },
  )
  const fog = volume(
    layer,
    'ice vapor and dust',
    34,
    small ? 8 : 14,
    `
    radii*=vec3(1.,params.z,1.);
    center.y+=at.w*.13;
  `,
    stormSight +
      `
    float visibility(vec3 p){
      float cover=state.y<0.?stormSight(p)*clearFloor(p):sightline(p);
      return state.x*mix(cover,1.,state.w);
    }
    vec4 medium(vec3 p){
      vec3 q=p*vec3(.69,.39,.69);
      vec4 e=noiseAt(q+vec3(state.y,-clockFire*.43,.2*clockFire));
      vec4 v=noiseAt(q*1.8+e.gbr*.34+vec3(.33*clockFire,-clockFire*.69,state.y));
      float d=dot(p,p)+.75*e.r+.33*v.b+.29*p.y;
      float density=1.-smoothstep(.03,.78,d);
      vec3 cold=mix(vec3(.168,.37,.69),vec3(1.,1.56,1.92),smoothstep(-.37,.51,p.y+e.r+v.x));
      vec3 dirt=mix(vec3(.012,.006,.018),vec3(.249,.142,.121),smoothstep(-.43,.64,p.y+e.r+v.x));
      return vec4(mix(cold,dirt,step(state.y,0.)),density*(1.-smoothstep(.63,.981,dot(p,p)))*1.82);
    }`,
  )
  return { ice, fog }
}

// A waning funnel of cloud. Its rising material is stretched ALONG the
// helix. Sampling the angular coordinate on a circle keeps the seam closed.
const vortex = `
uniform vec3 shear;
vec2 spine(float h,float t){
  // A travelling kink rolls up the column while the base stays pinned.
  float s=smoothstep(.035,.59,h);
  vec2 bend=vec2(sin(8.6*h-4.1*t),cos(9.1*h-3.6*t));
  float lean=.17*sin(t*3.47+4.81*h)-.045;
  float kink=sin(11.4*h-5.16*t)*smoothstep(0.,.21,h)*(1.-smoothstep(.38,.81,h));
  return shear.xz*s + smoothstep(.0,.26,h)*(.095+.077*h)*bend
        + lean*s*vec2(1.,.48) + .163*kink*vec2(1.,-.36);
}
float widthAt(float h){
  return .084+.37*h+1.18*h*h+.067*exp(-29.*h);
}
float pitchAt(float h){return 22.*log(1.+1.82*h);}
`

export function cyclone(layer, small) {
  const funnel = volume(
    layer,
    'driven storm cloud',
    1,
    small ? 27 : 49,
    `
    center.y+=at.w*1.21;
    radii*=vec3(1.9,2.09,1.9);
    `,
    vortex +
      stormSight +
      `
    float visibility(vec3 p){return state.x*mix(stormSight(p),1.,state.w);}
    vec4 medium(vec3 p){
      float t=clockFire;
      float h=clamp((p.y*2.09+1.21)/2.65,0.,1.);
      vec2 v=p.xz*1.9-spine(h,t);
      float radius=widthAt(h);
      float r=length(v);
      float a=atan(v.y,v.x+.00001);
      float pitch=pitchAt(h);
      float turn=a+pitch+4.46*t;
      // At each height, successive eddies turn at different velocities.
      // A slower bulge of moisture crosses the faster bands of spindrift.
      vec2 chord=vec2(cos(turn),sin(turn));
      vec2 cir=vec2(cos(a+4.12*t),sin(a+4.12*t));
      vec4 n=noiseAt(vec3(.46*chord+.17*cir,h*2.71-.38*t));
      vec4 f=noiseAt(vec3(chord*.92+cir*.23,h*6.3-.95*t)+n.zwy*.36);
      float streak=sin(turn*2.+1.63*n.g+1.27*f.x);
      float cloud=r-radius*(1.02+.37*n.r+.14*f.y+.072*streak);
      float rim=exp(-15.*abs(cloud));
      float shadow=smoothstep(-.21,.36,n.r+.71*f.z+.26*streak);
      float light=smoothstep(-.12,.33,-v.x+.17*n.b);
      vec3 ash=mix(vec3(.004,.003,.016),vec3(.044,.038,.073),shadow);
      ash+=vec3(.14,.126,.171)*rim*shadow*shadow;
      ash+=vec3(.12,.063,.041)*rim*light*(.24+.89*shadow);
      vec3 dust=vec3(.108,.059,.052)*(.64+n.g);
      vec3 smoke=mix(dust,ash,smoothstep(.013,.161,h));
      float fog=(1.-smoothstep(-.061,.099,cloud))*(1.-smoothstep(.74,.992,dot(p,p)));
      return vec4(smoke,15.8*fog);
    }`,
  )
  // Moisture swept up the flank. Broken bands reveal noisier layers at
  // depth, with gaps changing shape as different altitudes overtake.
  const wall = layer(
    'wind shear',
    1,
    surface(small ? 88 : 135, small ? 42 : 66, (u, v) => [Math.cos(TAU * v), u, Math.sin(TAU * v)]),
    `
    float h=position.y;
    float a=atan(position.z,position.x+.00001);
    float t=clockFire, phase=a+pitchAt(h)+4.46*t;
    float fold=sin(phase*2.+.36*cos(5.*a+16.*h))+sin(4.*phase+12.*h)*.42;
    float r=widthAt(h)*(1.04+.073*fold+.051*sin(7.*a+5.34*t+h*32.));
    world.xz+=at.w*(spine(h,t)+r*position.xz);
    world.y+=at.w*2.65*h;
    `,
    `
    uniform highp sampler3D gasField;
    ` +
      vortex +
      `
    void main(){
      float t=clockFire,h=local.y;
      float a=atan(local.z,local.x+.00001);
      float phase=a+pitchAt(h)+4.46*t;
      vec2 s=vec2(cos(phase),sin(phase));
      vec2 b=vec2(cos(a+3.31*t),sin(a+3.31*t));
      vec3 p=vec3(s*.41+b*.11,h*2.5-.39*t);
      vec4 n=texture(gasField,p)-.5;
      vec4 q=texture(gasField,p*2.93+n.rga*.37)-.5;
      float torn=phase*2.+1.6*n.x+.93*q.y;
      float crest=smoothstep(.3,1.,sin(torn)+.36*q.r);
      float strand=sin(6.*torn+4.*n.a+h*39.)*.5+.5;
      float vapor=clamp(.47+1.53*n.b+.61*q.g,0.,1.);
      float light=(.34+.51*strand+.44*crest)*vapor;
      vec3 ash=mix(vec3(.018,.012,.035),vec3(.154,.132,.198),light);
      ash+=vec3(.19,.094,.052)*pow(max(.0001,-local.x),3.)*vapor;
      float dissolve=smoothstep(.012,.21,h)*(1.-smoothstep(.69,1.,h));
      float fade=state.x*dissolve*(.13+.46*crest+.25*strand);
      paint(ash,.73,fade*mix(sightline(world),1.,state.w));
    }`,
    { declarations: vortex, side: T.BackSide },
  )
  // Sample the lowest two metres in their own, much tighter hull. The
  // large cloud's step size would skip the thin layer sliding on the floor.
  const scour = volume(
    layer,
    'ground vortex',
    1,
    small ? 14 : 25,
    `
    center.y+=at.w*.18;
    radii*=vec3(.72,.46,.72);
    `,
    vortex +
      stormSight +
      `
    float visibility(vec3 p){return state.x*mix(stormSight(p),1.,state.w);}
    vec4 medium(vec3 p){
      float t=clockFire;
      float y=max(0.,p.y*.46+.18);
      float h=(y+.027)/2.65;
      vec2 v=p.xz*.72-spine(h,t);
      float r=length(v);
      float phase=atan(v.y,v.x+.00001)+pitchAt(h)+4.46*t;
      // Material converges at the surface, then accelerates up the wall.
      float twist=phase-4.1*r*exp(-9.*y);
      vec2 dir=vec2(cos(twist),sin(twist));
      vec3 flow=vec3(dir*(.24+.87*r),y*1.89+r-.54*t);
      vec4 n=noiseAt(flow);
      vec4 q=noiseAt(flow*2.62+.34*n.bgr+vec3(0.,0.,-.57*t));
      vec4 f=noiseAt(vec3(v*2.75,y*2.96-.84*t)+.34*q.rga+.12*n.rgb);
      float fold=sin(2.*twist+3.12*n.r+2.26*q.b+1.61*f.b);
      float ridge=.5+.5*fold;
      float grit=.68*n.g+.51*q.a+.68*f.r;
      float skirt=(.29+.21*ridge+.42*grit)*exp(-8.5*y);
      float edge=r-widthAt(h)-.051-.068*fold-.21*grit-skirt;
      float sheet=1.-smoothstep(-.065,.056,edge);
      float contact=exp(-24.*y)*(1.-smoothstep(.29,.61,r));
      float band=sin(4.*twist+5.6*n.g+3.4*q.x+3.*f.y);
      float lit=smoothstep(-.18,.99,.33*ridge+.26*band+grit-.97*v.x);
      vec3 earth=mix(vec3(.012,.006,.021),vec3(.253,.117,.099),lit);
      vec3 cloud=mix(vec3(.014,.012,.03),vec3(.25,.208,.31),lit);
      vec3 c=mix(earth,cloud,smoothstep(.025,.28,y+.19*n.r+.096*f.z));
      c+=vec3(.29,.106,.053)*lit*exp(-13.*abs(edge));
      float density=sheet*(1.21+2.95*ridge+1.32*grit)+3.2*contact;
      density*=1.-smoothstep(.51,.986,dot(p,p));
      return vec4(c,density);
    }`,
  )
  // Fibres coiling up the near and far flanks, with a separate small
  // radius while the gust is still attached to Veyra's spinning sleeve.
  const stream = layer(
    'entrained cloud ribbons',
    56,
    surface(small ? 27 : 49, 6, (u, v) => [u, Math.sin(v * TAU), Math.cos(v * TAU)]),
    `
    float f=position.x,t=clockFire;
    float h=params.y+(.147+.09*params.y)*f;
    float a=arc.x-arc.z*f-4.46*t;
    float k=sin(f*3.141593);
    float strand=(.029+.041*h)*params.z*k;
    float offset=strand*position.y;
    float r=widthAt(h)+arc.y+.038+offset*.37+strand*.86*position.z;
    float lift=.009*sin(3.*a+8.*t+arc.x)+.005*sin(6.*a+11.*t+h*13.);
    world.xz+=at.w*(spine(h,t)+r*vec2(cos(a),sin(a)));
    world.y+=at.w*(2.65*(h+lift)+offset*1.39);
    vec2 view=normalize(cameraPosition.xz-world.xz+vec2(.00001));
    local.z=dot(vec2(cos(a),sin(a)),view);
    state.z=arc.y;
    `,
    `
    void main(){
      vec2 q=ink(vec2(.47*local.x-clockFire*.81,.18*local.y+state.y),clockFire*.31);
      float edge=1.-smoothstep(.02,1.,abs(local.y+.41*(q.y-.5)));
      float wind=sin(3.14159*local.x)*(.12+q.y)*smoothstep(.15,.73,q.x+.17*q.y);
      float visible=smoothstep(-.24,.34,local.z);
      float power=edge*wind*state.x*mix(visible,1.,step(.42,state.z));
      vec3 vapor=mix(vec3(.202,.149,.185),vec3(.31,.287,.421),smoothstep(.0,.14,state.y));
      float gleam=.58+.67*q.y+.33*smoothstep(.55,.72,q.x);
      paint(vapor*gleam,.77,power*mix(sightline(world),1.,state.w));
    }`,
    { declarations: vortex, side: T.DoubleSide },
  )
  // Draw only the remaining route. Each cross-section is perpendicular
  // to the tangent of windPoint(), even as the funnel swings past its target.
  const path = layer(
    'wind corridor',
    1,
    surface(windSegments, 4, (u, v) => [u, v * 2 - 1, 0]),
    `
    float u=max(params.y,position.x*${windEnd});
    float j=u*${windSegments}.0/${windEnd};
    int i=min(${windSegments - 1},int(j));
    vec4 p=mix(windRoute[i],windRoute[i+1],j-float(i));
    world.xz+=p.xy+at.w*p.zw*position.y;
    local.z=u;
    `,
    `
    void main(){
      float u=local.z;
      float d=abs(local.y);
      float edge=filament(d-.967,.02);
      float line=fract(u*4.86+.19*d-clockFire*1.91);
      float arrow=(1.-smoothstep(.028,.081,abs(line-.55)))*(1.-smoothstep(.22,.53,d));
      float taper=1.-smoothstep(1.32,${windEnd},u);
      vec3 c=vec3(1.64,.063,.091)*(.47*edge+.51*arrow+.058);
      paint(c,.176+.4*edge,state.x*taper*clearFloor(world)*sightline(world));
    }`,
    { declarations: `uniform vec4 windRoute[${windSegments + 1}];`, side: T.DoubleSide },
  )
  return { funnel, wall, scour, stream, path }
}
