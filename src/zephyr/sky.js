import { fractureFrame, s } from './moves.js'

// x is the R clock, or the inverted F clock. y is the arena exposure envelope. z is the real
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
  const rise = s(0, r ? 12 : 8, f)
  const dark = (rise + (1 - rise) * (a.entryLight || 0)) * (1 - s(end - (r ? 51 : 15), end, f))
  let stress = 0,
    light = 0
  for (let i = 0; i < a.move.hit.length; i++) {
    const d = f - a.move.hit[i] * 60
    const pulse = s(-5, -1, d) * (1 - s(1, 13, d))
    stress = Math.max(stress, pulse)
    if (a.confirmed & (1 << i) && d >= 0) {
      const heavy = r || ((a.id === 'e' || a.id === 'f') && i === a.move.hit.length - 1)
      const peak = heavy ? 1.82 : 1.12
      light = Math.max(light, peak * (1 - s(0.6, heavy ? 12 : 7, d)))
    }
  }
  const ink =
    r && !incoming && !reduced && f >= 208 && f < 218 && a.confirmed & 2
      ? (age < 0.051 ? 1 : -1) * (1 - s(0.066, 0.111, age))
      : 0
  const counter = a.id === 'f'
  stage.set(
    r ? f : counter ? -f : 0,
    dark * (r ? 1 : a.id === 'dash' ? 0.13 : 0.78 + 0.18 * stress),
    ink,
    frame ? 1 : 0,
  )
  const normal = a.id === 'a' || a.id === 'b' || a.id === 'c'
  if (normal || a.id === 'q' || a.id === 'e') {
    // Leave the windup intact. Optical displacement and the camera start
    // together on a confirmed contact, and recover even during hitstop.
    const i = 31 - Math.clz32(a.confirmed)
    stress = 0
    if (i >= 0 && !incoming) {
      const d = f - a.move.hit[i] * 60
      const end = i === a.move.hit.length - 1
      const needle = !end && (a.id === 'c' || (a.id === 'e' && i >= 3))
      const amount = normal
        ? needle
          ? 0.23
          : a.id === 'c'
            ? 1.1
            : 0.64
        : end
          ? a.id === 'q'
            ? 1.37
            : 1.81
          : needle
            ? 0.39
            : 0.86
      if (d >= 0 && d < 10) stress = amount * (1 - s(0.016, end ? 0.145 : needle ? 0.062 : 0.089, age))
    }
  }
  if (counter && f >= 180) {
    // The two downstrokes have different hold durations. The prism
    // recedes in real time while the sword and its shadow are held.
    const i = f < 216 ? 8 : 9
    const d = f - 60 * a.move.hit[i]
    const strike = d >= 0 && d < 16 && !incoming && a.confirmed & (1 << i)
    const pulse = strike ? 1 - s(0.026, i === 8 ? 0.138 : 0.18, age) : 0
    stress = 0.35 * stress + 1.58 * pulse
    if (i === 8) light = Math.max(light, pulse * 1.61)
    else {
      const t = fractureFrame(a, g.stop)
      stage.x = -229 - t
      // Clear the centre within two frames so the silhouettes read as
      // they erupt. Only the outer image carries the pressure wave.
      const burst = strike ? s(0.019, 0.057, age) * (1 - s(0.057, 0.132, age)) : 0
      stress += 0.69 * burst
      light *= 0.37 + 0.63 * (1 - s(0.25, 2.5, t))
      light = Math.max(light, pulse * 1.24)
    }
  }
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
    stress = 0.79 * (s(151, 160, f) - s(165, 180, f)) + (a.confirmed & 1 ? 0.56 * s(187, 200, f) : 0)
  } else {
    focus.set(0, r ? 1.14 : 1.05, 0)
    if (r) {
      light += 0.26 * (s(197, 207, f) - s(211, 229, f))
      const crest = a.confirmed & 2 ? s(208, 212, f) * (1 - s(228, 248, f)) : 0
      const returnWave = a.confirmed & 4 ? s(244, 247, f) * (1 - s(251, 268, f)) : 0
      light += 1.04 * crest + 0.54 * returnWave
      stress = Math.max(
        stress,
        a.confirmed & 1 ? 0.88 * (s(196, 201, f) - s(206, 208, f)) : 0,
        0.73 * crest,
        0.42 * returnWave,
      )
    }
  }
  if (r && f >= 191 && f < 208 && (!(a.confirmed & 1) || incoming)) stress = 0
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
// Seen from below, the ridges of a breaking sea hang like storm clouds.
// Each bank is sampled along the eye ray, then again towards the light.
// A lit lip, dark interior and fine spray are separate density intervals.
vec3 stratus(vec3 rd,float f){
  float t=f/60.;
  float crest=smoothstep(29.,64.,f)*(1.-smoothstep(141.,158.,f));
  float profile=step(164.,f);
  float breach=smoothstep(163.,172.,f)*(1.-smoothstep(181.,198.,f));
  float day=crest+breach;
  vec3 av=normalize(zkOrigin+vec3(1e-5));
  vec3 span=vec3(av.z,0.,-av.x);
  float angle=f<43.?-.5:f<70.?.53:f<116.?-.51:f<164.?-.054:1.87;
  vec3 up=vec3(0.,1.,0.);
  vec3 axis=-cos(angle)*av-sin(angle)*span;
  vec3 lateral=cross(axis,up);
  float height=f<43.?.44:f<70.?.74:f<116.?.68:f<164.?.71:.56;
  vec3 light=normalize(axis+up*height+lateral*(.12+.061*profile)+1e-5);
  vec3 vertical=cross(lateral,light);
  vec2 pos=vec2(dot(rd,lateral),dot(rd,vertical));
  float d=length(rd-light);
  float lightFall=exp(-4.2*d);
  float noon=exp(-14.*d);
  vec3 sky=vec3(.003,.012,.074)+vec3(.067,.31,.88)*(.29+.8*lightFall);
  sky+=vec3(.034,.43,.9)*lightFall*(.46+1.37*day);
  sky+=vec3(.53,1.35,1.72)*noon*day;
  float depth=1.-smoothstep(40.,72.,f);
  vec2 advect=vec2(dot(zkEye,lateral),zkEye.y)*.012;
  float track=.08*t;
  float swirl=.93*exp(-1.6*d)+.17*track;
  vec2 wind=mat2(cos(swirl),-sin(swirl),sin(swirl),cos(swirl))*pos;
  vec2 bias=texture2D(apAtlas,wind*.41+vec2(track,-track)).rg-.5;
  float shoal=mist(pos*.41+advect*.43+vec2(.13,-.018*t));
  float under=mist(pos*.81+advect*.57+shoal*.14);
  // Broad shelves shade the lower hemisphere. The open channel is
  // torn across the current, narrower underneath than at its mouth.
  float bay=length(vec2(pos.x*.75,pos.y*1.47))+.25*(shoal-.5)+.17*(under-.5);
  float cover=smoothstep(.091,.32,bay);
  for(int i=0;i<6;i++){
    float h=float(i)*.2;
    vec2 q=wind*(.38+.31*h)+advect*h+vec2(.011*t+h*.046,.17*h-.013*t);
    q+=bias*.022+.044*wind.yx*vec2(-h,h);
    float large=mist(q);
    vec2 swell=q+vec2(.053,-.036)*(large-.45);
    float middle=mist(swell*2.89);
    float spray=mist(7.38*swell+vec2(.1*middle,.24*h));
    float fold=mist(15.1*swell+.08*spray);
    float vapour=.61*large+.24*middle+.109*spray+.041*fold;
    float hole=.034+.056*day+h*.097;
    float cloud=vapour-.52+.24*min(.6,d)-.19*max(0.,hole-d);
    float radial=bay-hole+(.48-vapour)*.88;
    float edge=min(radial,cloud*1.42);
    float density=smoothstep(-.004,.036,edge);
    vec2 dir=wind/max(.01,length(wind));
    float nearSun=mist(swell*2.89-dir*.041);
    float facing=smoothstep(-.08,.18,middle-nearSun+.08*spray);
    float rim=exp(-max(0.,edge)*18.4)*(.17+facing*.83);
    float crestFoam=exp(-max(0.,edge)*63.)*smoothstep(.22,.66,spray+.2*fold);
    vec3 shadow=mix(vec3(.0007,.0019,.015),vec3(.008,.021,.073),facing);
    vec3 bank=shadow+vec3(.012,.051,.21)*facing*(.27+.52*spray);
    bank+=vec3(.067,.29,.81)*rim*(.16+2.21*lightFall);
    bank+=vec3(.69,.92,1.46)*crestFoam*(.064+2.94*lightFall);
    bank*=.34+.64*day+.34*facing;
    sky=mix(sky,bank,density);
  }
  // Reflected sunlight travels through the opening along the flow.
  vec2 hit=wind+advect+bias*.079;
  float fleck=mist(hit*1.13+.037*t);
  float mistbank=mist(hit*2.13+fleck*.24);
  float glimmer=exp(-116.*abs(fleck+.21*mistbank-.64));
  float shaft=mist(vec2(pos.x*1.44-.031*t,pos.y*.137+.19*fleck));
  float shaftB=mist(vec2(pos.x*4.68+.12*fleck,pos.y*.27));
  float beam=smoothstep(.38,.73,.57*shaft+.43*shaftB);
  vec3 scatter=vec3(.011,.136,.44)*beam*(.21+.35*depth+1.23*lightFall);
  sky*=vec3(.47,.56,.81)*(.71+.25*under);
  sky+=vec3(.002,.31,.73)*lightFall*(.14+.54*day);
  sky+=vec3(.27,.61,1.04)*day*exp(-27.*abs(bay-.163))*(.11+.67*fleck)*lightFall;
  sky+=vec3(.025,.33,.7)*day*(1.-cover)*(.43+mistbank*.67);
  sky+=vec3(.47,1.07,1.76)*noon*day*(.13+1.62*mistbank);
  sky+=vec3(.054,.48,1.03)*(.24*fleck+.41*glimmer)*lightFall*(.4+day);
  sky+=scatter*.58;
  float calm=1.-smoothstep(41.,69.,f);
  sky=mix(sky,vec3(.002,.012,.061)+scatter*.53+vec3(.004,.061,.21)*mistbank*beam,calm*.96);
  float shutter=smoothstep(139.,159.,f)*(1.-smoothstep(162.,171.,f))+smoothstep(183.,199.,f);
  return sky*(1.-.92*shutter)*mix(vec3(.91,.91,1.),vec3(.67,.75,1.),profile);
}
vec3 underGlass(vec3 c,float z,float ink){
  if(zkStage.y<.001)return c;
  float f=max(0.,zkStage.x);
  vec3 wp=(utWorld*vec4((v*2.-1.)*z,(180.06*z-21.6)/179.94,z)).xyz;
  vec3 rd=normalize(wp-zkEye+vec3(1e-5));
  float grey=dot(c,vec3(.21,.71,.08));
  if(zkStage.w>.5){
    if(z>145.)return stratus(rd,f);
    // Keep the actor in the ink pass. A blue rim leads the red scarf.
    float gain=.71+.07*smoothstep(64.,79.,f)-.55*smoothstep(142.,158.,f)+.39*smoothstep(163.,174.,f);
    c=c*vec3(.69,.81,1.13)*gain+.105*grey*vec3(.32,.58,1.);
    float crown=smoothstep(29.,48.,f)-smoothstep(131.,155.,f);
    float reef=smoothstep(163.,173.,f)-smoothstep(187.,196.,f);
    c+=ink*vec3(.058,.21,.41)*(.34+.79*crown)+ink*vec3(.71,.032,.092)*reef;
    c+=vec3(.116,.26,.54)*smoothstep(.55,.92,grey)*crown*.64;
    return c;
  }
  float shade=zkStage.y;
  float farAway=smoothstep(4.,17.,z);
  float stone=(1.-smoothstep(.025,.55,abs(wp.y)))*(1.-smoothstep(11.,19.,z));
  float actor=smoothstep(.12,.58,wp.y)*(1.-smoothstep(5.7,14.,z));
  vec3 cool=mix(c,vec3(grey),.18)*mix(vec3(.16,.25,.54),vec3(.025,.051,.142),farAway);
  float ordinary=1.-step(.1,f);
  cool+=ordinary*stone*c*vec3(.57,.73,.82);
  // The distant trees and buildings fall into blue shade while reflected
  // light runs across the terrace. Preserve the contrast in both actors.
  cool*=1.-ordinary*.62*smoothstep(7.,15.,z);

  cool+=vec3(.002,.004,.026)+vec3(.001,.005,.022)*farAway;
  cool+=actor*c*vec3(.41,.36,.38);
  float impact=(smoothstep(202.,209.,f)-smoothstep(210.,237.,f))+
               .85*(smoothstep(235.,244.,f)-smoothstep(245.,283.,f));
  vec2 p=wp.xz;
  vec2 curl=texture2D(apAtlas,p*.073).ba-.5;
  float rays=mist(p*.167+curl*.055+f*.001);
  float scatter=exp(-.37*length(p));
  float pools=stone*scatter*(.09+.69*rays)*(1.15+2.9*impact);
  cool+=vec3(.029,.27,.59)*pools;
  float glass=1.-smoothstep(.008,.085,abs(rays-.54));
  cool+=vec3(.031,.39,.63)*glass*stone*scatter*(.52+impact);
  if(zkStage.x<0.){
    float t=-zkStage.x;
    float frost=smoothstep(186.,194.,t)-smoothstep(198.,209.,t);
    float surge=smoothstep(228.,232.,t)-smoothstep(243.,265.,t);
    float crack=exp(-21.*abs(.46-mist(p*.25+curl*.12)));
    float splash=exp(-.28*length(p))*stone*(.56+1.41*rays+.61*crack);
    cool+=vec3(.26,.56,1.18)*(frost+surge)*splash;
    cool+=vec3(.74,.72,.94)*surge*exp(-.74*length(p))*stone;
    cool*=1.-.51*farAway*(smoothstep(111.,138.,t)-smoothstep(244.,269.,t));
  }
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
   float halo=exp(-dist*23.);
   float beam=exp(-abs(pRay.y)*745.-abs(pRay.x)*6.7);
   float spark=exp(-abs(pRay.x+.24*pRay.y)*242.-abs(pRay.y)*20.);
   float point=exp(-dist*41.);
   float heavy=smoothstep(1.08,1.74,gloss);
   float column=exp(-abs(pRay.x)*618.-abs(pRay.y)*6.1);
   vec3 haloColor=mix(vec3(.054,.27,.89),vec3(.0,.64,1.),heavy);
   col+=gloss*(haloColor*(.13*fall+halo*.84)+
           vec3(.84,1.12,1.24)*point*(.87+.88*heavy)+
           vec3(1.31,.96,.76)*(beam+.48*spark+column*(.19+heavy*.82)));
   if(gloss>.01 && (f<.1 || f>211.)){
     vec2 q=abs(pRay+vec2(pRay.y,-pRay.x)*.085);
     float kite=sqrt(q.x+.00001)+sqrt(q.y+.00001);
     float core=1.-smoothstep(.151,.201,kite/max(.26,min(1.37,gloss)));
     float ray=exp(-205.*min(q.x,q.y)-11.*max(q.x,q.y));
     float caustic=exp(-38.*abs(q.x-q.y)-14.*dist);
     col+=vec3(.39,.89,1.42)*(.21*caustic+.26*ray)*gloss;
     col+=vec3(1.77,1.5,1.17)*core;
     col+=vec3(.0,.22,.59)*exp(-10.*dist)*gloss;
   }
   col*=1.-.26*zkStage.y*smoothstep(.27,.81,length((v-.5)*vec2(1.23,1.)));
   if(f< -181.){
     float shock=zkLens.w*smoothstep(.32,1.,gloss);
     float flare=exp(-abs(pRay.x)*24.-abs(pRay.y)*1.64);
     float noon=smoothstep(228.,234.,-f)-smoothstep(240.,261.,-f);
     float veil=exp(-6.*abs(pRay.y-.35)-2.*abs(pRay.x));
     col+=shock*(vec3(.13,.47,1.21)*flare+.27*vec3(.056,.39,.91)*fall);
     float hush=smoothstep(219.,226.,-f)-smoothstep(229.,231.,-f);
     col=mix(col,vec3(.26,.38,.69)*col,hush);
     col*=1.-noon*.49*smoothstep(.3,.74,abs(pRay.x))*(1.-smoothstep(.12,.74,-pRay.y));
     col+=noon*(vec3(.124,.27,.76)*veil+vec3(.56,.37,.51)*flare);
     // A streak of sunlight caught by the underside as it folds open.
     float gleam=exp(-51.*abs(pRay.y+.048*pRay.x-.37)-4.*abs(pRay.x));
     col+=vec3(1.07,.86,.43)*gleam*noon;
     col+=vec3(.46,.39,.86)*noon*exp(-33.*abs(pRay.x)-7.*abs(pRay.y-.38));
   }
   float dip=smoothstep(195.,201.,f)*(1.-smoothstep(206.,208.,f));
   col*=1.-dip*.81*zkLens.w;
   if(f>=201. && f<208. && zkLens.w>.001){
     float light=dot(col,vec3(.26,.64,.1));
     float bend=pRay.x+.56*pRay.y;
     float inkBlade=1.-smoothstep(.002,.005+.019*dist,abs(bend));
     col=mix(col,vec3(.001,.003,.009)+vec3(.83,.94,1.)*max(inkBlade,smoothstep(.11,.63,light)),.98);
   }
   // Light carried through the spray along the two opposing cuts.
   if(f>=208. && zkLens.w>.01 && gloss>.01){
     float back=step(244.,f);
     vec2 axis=vec2(pRay.x,pRay.y-mix(.59,.19,back)*pRay.x);
     vec2 uv=axis*vec2(1.,3.)-vec2(.023,.017)*f;
     vec2 wind=texture2D(utNoiseMap,uv).ba-.5;
     float mist=texture2D(utNoiseMap,uv*1.41+.14*wind).r;
     float scatter=exp(-3.9*abs(axis.x)-8.3*abs(axis.y+.066*wind.x));
     float wash=zkLens.w*min(gloss*2.,1.)*scatter*(.29+mist*1.49);
     col+=vec3(.009,.72,1.27)*wash;
     // In the trough a warm reflection splits into two cooler bands.
     float arc=axis.y+.085-.54*axis.x*axis.x+.023*wind.y;
     float fringe=exp(-14.*abs(arc))*scatter;
     col+=vec3(.057,.43,.97)*gloss*fringe*(.26+mist);
     col+=vec3(1.24,.69,.28)*exp(-119.*abs(arc+.062))*scatter*gloss;
   }
   if(f>191. && f<208. && zkLens.w>.001 && zkStage.w>.5){
     float u=smoothstep(191.,201.,f);
     float intensity=dot(col,vec3(.28,.62,.1));
     float cut=abs(pRay.x+.27*pRay.y);
     float linework=smoothstep(.115,.49,intensity);
     float edge=exp(-107.*cut/(.34+abs(pRay.y)));
     col=mix(col,vec3(.001,.002,.008)+vec3(.78,.88,1.)*max(linework,edge),u);
   }
   if(abs(zkStage.z)>.001){
     float grain=texture2D(utNoiseMap,v*vec2(6.,5.)).r;
     float slope=pRay.y+1.14*pRay.x;
     float tooth=texture2D(utNoiseMap,vec2(slope*7.,pRay.x*1.67)).g;
     float wood=texture2D(utNoiseMap,vec2(slope*19.,pRay.x*2.1)).r;
     float light=dot(col,vec3(.21,.69,.1));
     float sumi=smoothstep(.26,.41,light+.23*(grain-.5));
     float cut=1.-smoothstep(.001,.008+.063*tooth*dist,abs(slope+.012*(wood-.5)));
     float echo=1.-smoothstep(.002,.008,abs(pRay.y-.43*pRay.x));
     float jets=smoothstep(.57,.84,tooth)*smoothstep(.11,.51,-pRay.x)*
                (1.-smoothstep(.1,.47,abs(slope)));
     sumi=max(sumi,cut+jets+echo);
     if(zkStage.z<0.)sumi=1.-sumi;
     col=mix(col,mix(vec3(.001,.001,.007),vec3(1.65,1.78,1.95),clamp(sumi,0.,1.)),abs(zkStage.z));
   }
 }
`
export const prism = /*glsl*/ `
 if(zkLens.w>.01){
   vec2 mv=(p-zkLens.xy);
   float k=smoothstep(.009,.69,length(mv))*zkLens.w;
   if(zkStage.x<=-229. && zkStage.x> -240.){
     float blast=smoothstep(.43,1.21,zkLens.w);
     float radius=length(mv*vec2(size.x/size.y,1.));
     float travel=(-zkStage.x-229.)*.128;
     float front=1.-smoothstep(.04,.37,abs(radius-travel));
     float shock=blast*front*smoothstep(.11,.56,radius);
     p=clamp(p-mv*shock*.105,.001,.999);
     col=texture2D(base,p).rgb;
     k=min(1.44,k+.55*shock);
   }
   vec2 delta=mv*k*.072;
   vec3 echo=texture2D(base,p-delta*.34).rgb+texture2D(base,p-delta*.7).rgb+texture2D(base,p-delta).rgb;
   col=mix(col,echo*.3333,k*.63);
   col.rb=mix(col.rb,vec2(texture2D(base,p+delta*.104).r,texture2D(base,p-delta*.13).b),k*.83);
 }
`
