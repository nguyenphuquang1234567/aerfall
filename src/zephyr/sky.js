import { s } from './moves.js'

// x is the R clock. y is the arena exposure envelope. z is the real
// time ink impulse. w selects the isolated sky stage. Projected glints
// follow either the hand-set stone or the actual point of impact.
export function expose(g, camera, rig, stage, lens, focus, reduced, age, incoming) {
  stage.set(0, 0, 0, 0)
  lens.set(0.5, 0.5, 0, 0)
  const a = g.action
  if (!a?.glass || g.bare || !rig || !rig.blade.visible) return
  const f = a.t * 60,
    r = a.id === 'r',
    end = a.move.length * 60
  const frame = r && !reduced && f >= 12 && f < 201
  const dark = s(0, r ? 12 : 7, f) * (1 - s(end - (r ? 51 : 15), end, f))
  let stress = 0,
    light = 0
  for (let i = 0; i < a.move.hit.length; i++) {
    const d = f - a.move.hit[i] * 60
    const pulse = s(-5, -1, d) * (1 - s(1, 13, d))
    stress = Math.max(stress, pulse)
    if (a.confirmed & (1 << i)) light = Math.max(light, (1 - s(0, 8, d)) * (d >= 0 ? 1 : 0))
  }
  const ink =
    r && !incoming && !reduced && f >= 208 && f < 218 && a.confirmed & 2
      ? (age < 0.051 ? 1 : -1) * (1 - s(0.066, 0.111, age))
      : 0
  stage.set(r ? f : 0, dark * (r ? 1 : a.id === 'dash' ? 0.13 : 0.39 + 0.36 * stress), ink, frame ? 1 : 0)
  if (frame) {
    const into = s(130, 155, f)
    focus.copy(rig.gem).lerp(rig.tip, into)
    light =
      0.09 +
      0.68 * (s(14, 22, f) - s(27, 42, f)) +
      0.5 * (s(65, 101, f) - s(108, 121, f)) +
      1.15 * (s(125, 144, f) - s(150, 159, f)) +
      1.32 * (s(160, 164, f) - s(164, 176, f)) +
      0.84 * (s(169, 177, f) - s(183, 198, f))
    stress = 0.79 * (s(151, 160, f) - s(165, 180, f)) + 0.56 * s(187, 200, f)
  } else {
    focus.set(0, r ? 1.14 : 1.05, 0)
    if (r) {
      light += 0.26 * (s(197, 207, f) - s(211, 229, f))
      stress = Math.max(stress, 0.88 * (s(196, 201, f) - s(206, 208, f)))
    }
  }
  focus.project(camera)
  if (focus.z > -1 && focus.z < 1)
    lens.set(
      0.5 + 0.5 * focus.x,
      0.5 + 0.5 * focus.y,
      light * (reduced ? 0.23 : 1),
      reduced ? 0 : stress * (r ? 1 : 0.56),
    )
}

export const glassSky = /*glsl*/ `
uniform vec4 zkStage;
uniform vec3 zkEye, zkOrigin;
float mist(vec2 u){
  return texture2D(apAtlas,u).r;
}
// Multiple wind-sheared strata around a torn opening. Trace the view
// through the layers in world space, with an offset density sample for
// backlighting the silver edges of the banks.
vec3 stratus(vec3 rd,float f){
  float t=f/60.;

  float zenith=smoothstep(-.43,.89,rd.y);
  vec2 uv=rd.xz/(.64+abs(rd.y))+.02*zkEye.xz;
  float beam=mist(vec2(uv.x*.58,uv.y*.52+t*.017));
  vec3 dark=vec3(.002,.004,.029);
  vec3 sky=mix(vec3(.008,.009,.045),vec3(.025,.27,.76),zenith);
  float day=smoothstep(31.,80.,f)*(1.-smoothstep(145.,160.,f));
  // In profile the backlight moves behind the sword hand as the sea folds.
  float plunge=step(164.,f);
  float breach=plunge*smoothstep(164.,173.,f)*(1.-smoothstep(183.,198.,f));
  day+=breach*.85;
  float opening=.175+.138*day+.147*breach;
  // Centre the eye of the storm behind the caster in the reverse shot.
  vec3 av=normalize(zkOrigin+vec3(1e-5));
  vec3 light=normalize(vec3(-av.x,.57+.19*day,-av.z)+vec3(1e-5));
  vec3 span=vec3(av.z,0.,-av.x);
  light=mix(light,normalize(-span+.23*av+vec3(0.,.19,0.)),plunge);
  float d=length(rd-light);
  float lit=exp(-d*2.53);
  sky+=vec3(.14,.57,1.36)*lit*(.15+1.07*day);
  vec2 vorticity=vec2(dot(rd,vec3(av.z,0.,-av.x)),rd.y-light.y);
  vec2 wind=mix(vorticity,vec2(-dot(rd,av),rd.y),smoothstep(.81,1.13,d))*.82+.017*zkEye.xz;
  wind=mix(wind,vec2(dot(rd,av),rd.y-.18)*.96+vec2(.07,-.139)*(f-164.)/33.,plunge);
  vec2 shear=texture2D(apAtlas,wind*.52+.008*t).ba-.5;
  float cloud=0.;
  vec3 bank=dark;
  for(int i=0;i<5;i++){
    float h=float(i)*.19;
    vec2 p=wind*(.45+.21*h)+.063*shear+vec2(.012*t,-.054*h)+.026*h*wind.yx*vec2(-1.,1.);
    float l=mist(p);
    vec2 fold=p+vec2(.061,-.13)*l;
    float detail=mist(3.1*fold);
    float mass=l+.28*detail+.105*mist(fold*9.1)-.65;
    float edge=d-opening+.38*mass-.041*h;
    float k=smoothstep(-.014,.135,edge)*smoothstep(-.14,.157,mass+.028*h+.051);
    float shade=clamp(.42+(mist(p-.021*wind)-l)*5.+.85*detail-1.7*mass,0.,1.);
    float crest=exp(-9.*max(0.,edge))+.64*max(0.,l-mist(p+.016))*3.;
    vec3 c=mix(dark,vec3(.033,.082,.279),shade);
    c+=vec3(.14,.41,.91)*crest*(.19+.85*shade)*(.11+1.47*lit);
    c+=vec3(.42,.67,1.33)*exp(-57.*abs(edge-.041))*(.16+.96*day);
    c+=vec3(.053,.41,.81)*breach*exp(-16.*abs(edge-.083))*smoothstep(.31,.86,detail);
    bank=mix(bank,c,k);
    cloud+=k*(1.-cloud);
  }
  sky=mix(sky,bank,cloud*.98);
  float shaft=mist(vec2(uv.x*1.4+.013*t,uv.y*.5));
  float threads=mist(vec2(uv.x*5.13+.008*t,uv.y*2.1));
  float air=smoothstep(.37,.81,shaft+.13*threads);
  float deep=1.-smoothstep(40.,85.,f);
  sky+=vec3(.015,.14,.37)*air*(.23+zenith)*(.12+.65*deep+lit);
  sky+=vec3(.024,.16,.46)*lit*(.28+.58*beam);
  sky+=vec3(.17,.61,1.12)*exp(-d*8.)*day;
  // Wind-scoured cloud wisps pass between the lit opening and the blade.
  vec2 gust=wind*vec2(1.6,3.3)+shear*.24+vec2(.17*t,-.043*t);
  float wisps=mist(gust)+.31*mist(gust*2.39+shear*.63);
  sky=mix(sky,sky*vec3(.26,.52,.76),smoothstep(.49,.94,wisps)*lit*.77*day);
  sky+=vec3(.043,.21,.36)*exp(-39.*abs(wisps-.64))*lit*breach;
  sky*=mix(vec3(.31,.41,.67),vec3(.75,.82,1.),day);
  float shutter=smoothstep(144.,159.,f)*(1.-smoothstep(163.,172.,f))+smoothstep(183.,200.,f);
  return mix(sky,sky*vec3(.049,.071,.17),shutter);
}
vec3 underGlass(vec3 c,float z,float ink){
  if(zkStage.y<.001)return c;
  float f=zkStage.x;
  vec3 wp=(utWorld*vec4((v*2.-1.)*z,(180.06*z-21.6)/179.94,z)).xyz;
  vec3 rd=normalize(wp-zkEye+vec3(1e-5));
  float grey=dot(c,vec3(.21,.71,.08));
  if(zkStage.w>.5){
    if(z>145.)return stratus(rd,f);
    // Keep the actor in the ink pass. A blue rim leads the red scarf.
    float gain=.9+.16*smoothstep(64.,79.,f)-.61*smoothstep(142.,158.,f)+.47*smoothstep(163.,174.,f);
    c=c*vec3(.69,.81,1.13)*gain+.105*grey*vec3(.32,.58,1.);
    c+=ink*vec3(.02,.12,.22);
    return c;
  }
  float shade=zkStage.y;
  float farAway=smoothstep(4.,17.,z);
  float stone=1.-smoothstep(.025,.55,abs(wp.y));
  float actor=smoothstep(.12,.58,wp.y)*(1.-smoothstep(5.7,14.,z));
  vec3 cool=mix(c,vec3(grey),.28)*mix(vec3(.2,.32,.58),vec3(.051,.108,.26),farAway);
  cool+=vec3(.008,.009,.047)+vec3(.003,.023,.041)*farAway;
  cool+=actor*c*vec3(.29,.29,.38);
  float impact=(smoothstep(202.,209.,f)-smoothstep(210.,237.,f))+
               .85*(smoothstep(235.,244.,f)-smoothstep(245.,283.,f));
  vec2 p=wp.xz;
  vec2 curl=texture2D(apAtlas,p*.073).ba-.5;
  float rays=mist(p*.167+curl*.055+f*.001);
  float scatter=exp(-.37*length(p));
  float pools=stone*scatter*(.09+.69*rays)*(1.15+2.9*impact);
  cool+=vec3(.029,.27,.59)*pools;
  return mix(c,cool,shade);
}
`

export const glassPrint = /*glsl*/ `
 if(zkStage.y>.001){
   float f=zkStage.x;
   vec2 pRay=(v-zkLens.xy)*vec2(size.x/size.y,1.);
   float dist=length(pRay);
   float gloss=zkLens.z;
   float fall=exp(-dist*6.2);
   float halo=exp(-dist*19.);
   float beam=exp(-abs(pRay.y)*690.-abs(pRay.x)*3.1);
   float spark=exp(-abs(pRay.x+.24*pRay.y)*242.-abs(pRay.y)*20.);
   col+=.67*gloss*(vec3(.032,.161,.44)*fall+vec3(.31,.66,1.06)*halo+
               vec3(.94,.84,.81)*(beam+.57*spark));
   col*=1.-.26*zkStage.y*smoothstep(.27,.81,length((v-.5)*vec2(1.23,1.)));
   float dip=smoothstep(198.,204.,f)*(1.-smoothstep(206.,208.,f));
   col*=1.-dip*.81*zkLens.w;
   if(abs(zkStage.z)>.001){
     float grain=texture2D(utNoiseMap,v*vec2(6.,5.)).r;
     float slope=pRay.y+.56*pRay.x;
     float tooth=texture2D(utNoiseMap,vec2(slope*2.,pRay.x*4.)).g;
     float wood=texture2D(utNoiseMap,vec2(slope*12.,pRay.x*1.2)).r;
     float light=dot(col,vec3(.21,.69,.1));
     float sumi=smoothstep(.185,.29,light+.22*(grain-.5));
     float cut=1.-smoothstep(.002,.044+tooth*.041,abs(slope+.033*(wood-.5)));
     float rays=texture2D(utNoiseMap,vec2(atan(pRay.y+1e-5,pRay.x+1e-5)*8.,dist*.35)).g;
     sumi=max(sumi,cut+smoothstep(.61,.77,rays)*smoothstep(.18,.69,dist));
     if(zkStage.z<0.)sumi=1.-sumi;
     col=mix(col,mix(vec3(.001,.001,.007),vec3(1.65,1.78,1.95),clamp(sumi,0.,1.)),abs(zkStage.z));
   }
 }
`
export const prism = /*glsl*/ `
 if(zkLens.w>.01){
   vec2 mv=(p-zkLens.xy);
   float k=smoothstep(.037,.81,length(mv))*zkLens.w;
   vec2 delta=mv*k*.072;
   vec3 echo=texture2D(base,p-delta*.34).rgb+texture2D(base,p-delta*.7).rgb+texture2D(base,p-delta).rgb;
   col=mix(col,echo*.3333,k*.63);
   col.rb=mix(col.rb,vec2(texture2D(base,p+delta*.104).r,texture2D(base,p-delta*.13).b),k*.83);
 }
`
