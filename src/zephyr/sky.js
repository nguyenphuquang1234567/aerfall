import { fractureFrame, s, stillFrame, tideFrame } from './moves.js'
import { tideFocus } from './tidelight.js'

// x is the R clock, or the inverted F clock. y is the arena exposure envelope. z is the real
// time ink impulse. Positive w isolates the R sky, negative w tracks the
// E landing in action frames, including the contact hold. Projected glints
// follow either the hand-set stone or the actual point of impact.
export function expose(g, camera, rig, stage, lens, focus, reduced, age, incoming) {
  stage.set(0, 0, 0, 0)
  lens.set(0.5, 0.5, 0, 0)
  const a = g.action
  if (!a?.glass || g.bare || !rig || !rig.blade.visible) return
  const r = a.id === 'r',
    f = r ? tideFrame(a, g.stop) : a.t * 60,
    end = a.move.length * 60
  const frame = r && !reduced && f >= 12 && f < 201
  const rise = s(0, r ? 12 : 8, f)
  const dark = (rise + (1 - rise) * (a.entryLight || 0)) * (1 - s(end - (r ? 32 : 15), end, f))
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
      if (d >= 0 && d < 10 && (end || a.t < a.move.hit[i + 1]))
        stress = amount * (1 - s(0.016, end ? 0.145 : needle ? 0.062 : 0.089, age))
    }
  }
  if (a.id === 'e' && f >= 96 && !reduced) {
    const d = fractureFrame(a, g.stop)
    const landed = !incoming && a.confirmed & (1 << 6) && d >= 0
    if (d < 0 || landed) {
      stage.w = -(104 + d)
      stage.y = Math.max(stage.y, s(-8, -2, d) - s(16, 28, d))
    }
    if (landed) {
      // A short white cut, then the image of the sword pushes back out.
      const strike = 1 - s(0.017, 0.086, age)
      const lift = s(0.038, 0.079, age) * (1 - s(0.086, 0.198, age))
      stress = 2.41 * strike + 1.87 * lift
      light = 1.26 * strike + 0.51 * lift
    }
  }
  if (counter && f >= 109 && f < 180) {
    stage.y = Math.max(stage.y, 0.92 * (s(109, 121, f) - s(169, 180, f)))
  }
  if (counter && f >= 120 && f < 180) {
    // A brief flash per triplet leaves the crossing edges visible.
    const i = 31 - Math.clz32(a.confirmed)
    const hit = !incoming && i >= 4 && i < 8 && f >= a.move.hit[i] * 60
    light = hit ? 0.72 * (1 - s(0.006, 0.073, age)) : 0
    stress = hit ? 1.18 * (1 - s(0.016, 0.096, age)) : 0
  }
  if (counter && f >= 180) {
    // The sword stays in the hand through hitstop. The reflection,
    // terrace light and lens pressure use the same moving clock.
    const phase = stillFrame(a, g.stop)
    stage.x = -phase
    const pin = f < 216
    const i = pin ? 8 : 9
    const d = f - 60 * a.move.hit[i]
    const strike = d >= 0 && d < 15 && !incoming && a.confirmed & (1 << i)
    const pulse = strike ? 1 - s(0.022, pin ? 0.151 : 0.175, age) : 0
    const draw =
      f < 229 && !incoming && a.confirmed & (1 << 8) ? s(222, 228, phase) * (1 - s(228, 230, phase)) : 0
    const release = strike && !pin ? s(0.034, 0.073, age) * (1 - s(0.079, 0.167, age)) : 0
    stress = pin ? 1.76 * pulse : Math.max(1.83 * draw, 2.04 * pulse + 0.57 * release)
    light = pin ? pulse * 1.33 : pulse * 1.58 + 0.39 * release
    if (!reduced) stage.y = Math.max(stage.y, 0.89 * (s(179, 194, f) - s(245, 269, f)))
  }
  if (frame) {
    const into = s(130, 155, f)
    focus.copy(rig.gem).lerp(rig.tip, into)
    const lift = s(38, 43, f) - s(44, 53, f)
    light =
      0.09 +
      1.69 * lift +
      0.68 * (s(14, 22, f) - s(27, 42, f)) +
      0.5 * (s(65, 101, f) - s(108, 121, f)) +
      1.15 * (s(125, 144, f) - s(150, 159, f)) +
      1.32 * (s(160, 164, f) - s(164, 176, f)) +
      0.84 * (s(169, 177, f) - s(183, 198, f)) +
      0.92 * (s(181, 192, f) - s(193, 200, f))
    stress =
      1.37 * lift +
      0.79 * (s(151, 160, f) - s(165, 180, f)) +
      (a.confirmed & 1 ? 0.56 * s(182, 197, f) : 0)
  } else {
    focus.set(0, r ? 1.14 : 1.05, 0)
    if (r) {
      light += 0.26 * (s(197, 207, f) - s(211, 229, f))
      const crest = a.confirmed & 2 ? s(208, 214, f) * (1 - s(222, 237, f)) : 0
      const returnWave = a.confirmed & 4 ? s(244, 249, f) * (1 - s(254, 273, f)) : 0
      light += 1.22 * crest + 1.18 * returnWave
      if (a.confirmed & 1) stress = Math.max(stress, 0.88 * (s(196, 201, f) - s(206, 208, f)))
    }
  }
  if (r) {
    // The collapse is in the sky. At the next two contacts the lens
    // follows the water and the projection of the target on the ground.
    if (f >= 208) {
      tideFocus(focus, a.dir, f)
      const back = f >= 244
      const contact = !incoming && a.confirmed & (back ? 4 : 2)
      const swell = back ? 1 - s(0.024, 0.184, age) : s(0.047, 0.096, age) * (1 - s(0.107, 0.218, age))
      stress = contact ? (back ? 0.28 + 0.92 * swell : 0.31 + 1.22 * swell) * (1 - s(0.18, 0.36, age)) : 0
      if (contact) light *= 0.82 + 0.19 * swell
    } else if (f >= 164) {
      if (!(a.confirmed & 1) || incoming) stress = 0
      else if (f < 184) stress += 0.78 * (1 - s(0.024, 0.16, age))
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
  // The opening sweeps behind the upraised hand, crests on the
  // reflected hilts, then closes before the wings take the light.
  float windowLight=smoothstep(68.,82.,f)-smoothstep(85.,107.,f);
  float lip=pos.y+.22-.64*pos.x*pos.x+.066*(under-.5)+.023*(shaft-.5);
  float seam=exp(-12.*abs(lip)-2.4*abs(pos.x));
  float opening=exp(-3.84*d)*(.14+.57*mistbank+.66*beam);
  sky*=mix(vec3(.71,.66,.91),vec3(.91,.97,1.04),clamp(day,0.,1.));
  sky+=windowLight*(vec3(.032,.37,1.08)*opening+vec3(.28,1.39,2.06)*seam*(.29+beam));
  sky+=vec3(.89,1.57,2.04)*windowLight*exp(-8.4*d)*(.19+mistbank+seam);
  sky+=breach*vec3(.19,.13,.51)*(.31*mistbank+.67*lightFall);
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
    float lit=smoothstep(68.,82.,f)-smoothstep(87.,112.,f);
    c+=vec3(.116,.26,.54)*smoothstep(.55,.92,grey)*crown*.64;
    c+=lit*vec3(.17,.39,.83)*(.91*ink+.43*smoothstep(.12,.82,grey));
    c+=lit*vec3(.096,.16,.28)*smoothstep(.21,.77,v.y);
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
  if(f>200. && f<283.){
    // Broken pools of light projected from the splash along the
    // cast bearing. World coordinates keep them fixed beneath the boots.
    float into=dot(p,zkOrigin.xz);
    float crosswise=dot(p,vec2(zkOrigin.z,-zkOrigin.x));
    vec2 flow=vec2(into+.078*(f-208.),crosswise);
    vec2 facets=texture2D(apAtlas,flow*vec2(.19,.43)+.13*curl).rg-.5;
    float chop=mist(flow*vec2(.67,1.57)+facets*.27);
    float width=.38-.18*into+.48*facets.x;
    float cut=abs(crosswise+.31*curl.x+.27*(rays-.5)+.11*facets.y);
    float edge=into+.49*chop+.96*facets.y;
    float falloff=smoothstep(-5.93,-3.47,edge)*(1.-smoothstep(.18,1.6,into));
    float pool=1.-smoothstep(.63,1.08,cut/max(.1,width));
    float sliver=1.-smoothstep(.006,.047,abs(cut-width*.89));
    float shadow=1.-smoothstep(.07,.27,abs(crosswise-.087*into-.37+.13*facets.x));
    float tide=smoothstep(204.,216.,f)-smoothstep(244.,278.,f);
    float gleam=max(tide*.91,impact);
    float caustics=falloff*gleam*stone;
    cool*=1.-gleam*(.54*stone+.47*farAway);
    cool*=mix(vec3(1.),vec3(.49,.53,.91),gleam);
    float shard=smoothstep(.32,.62,rays+.47*facets.y+.19*(chop-.5));
    float turn=smoothstep(231.,260.,f);
    cool+=caustics*(vec3(.004,.51,1.23)*pool*(.19+.69*shard)*(1.-.94*shadow)*(1.-.73*turn)
                   +vec3(.09,.98,1.46)*sliver*(.09+.65*glass+.41*shard));
    // Split sky light on the wet stone and the silhouette facing the cut.
    float wet=exp(-.53*cut)*(.31+.49*rays+.37*glass);
    float slope=abs(crosswise+.28*into+.33*curl.y+.16*(rays-.5));
    float fleck=exp(-9.4*slope)*(.46+rays);
    cool+=tide*stone*scatter*(vec3(.014,.22,.84)*wet+vec3(.06,.62,1.12)*fleck);
    cool+=vec3(.18,.68,1.57)*gleam*actor*ink;
    float rim=smoothstep(1.12,1.65,wp.y)*smoothstep(.42,.87,grey);
    cool+=vec3(.42,.49,.89)*tide*actor*(.49+.43*glass)*rim;
    float release=smoothstep(249.,266.,f)-smoothstep(266.,283.,f);
    float light=exp(-.39*abs(into-.39*(f-258.)))*exp(-1.23*cut);
    cool+=vec3(.24,.98,1.67)*release*stone*light*(.66+.4*rays+.61*glass);
  }
  if(zkStage.w<0.){
    float d=-zkStage.w-104.;
    float shade=smoothstep(-8.,-1.,d)-smoothstep(15.,27.,d);
    float hit=smoothstep(-.5,.5,d)-smoothstep(2.,8.,d);
    float returnLight=smoothstep(9.,15.,d)-smoothstep(17.,26.,d);
    // Give the white facets a dark blue surround. Keep the actor's
    // silhouette clear of the moving reflection across the stone.
    cool*=mix(vec3(1.),vec3(.14,.16,.35),shade*(1.-.72*actor));
    cool*=1.-.57*stone*shade;
    float light=exp(-.47*length(p))*(.36+.86*rays);
    cool+=vec3(.023,.42,1.49)*stone*light*(hit+returnLight);
    cool+=vec3(.054,.44,.93)*ink*actor*shade;
  }
  if(zkStage.x<0.){
    float t=-zkStage.x;
    // Cold spill on the victim and the glass under the crossing.
    float crossLight=smoothstep(117.,133.,t)-smoothstep(171.,185.,t);
    cool+=vec3(.024,.14,.52)*crossLight*scatter*(.24+.74*rays)*(actor+.65*stone);
    cool+=vec3(.11,.36,.78)*crossLight*ink*actor;
    float dip=smoothstep(182.,194.,t)-smoothstep(246.,269.,t);
    float frost=smoothstep(191.,194.,t)-smoothstep(197.,207.,t);
    float surge=smoothstep(229.,232.,t)-smoothstep(251.,270.,t);
    float crack=exp(-28.*abs(.46-mist(p*.25+curl*.12)));
    float r=length(p);
    // The flash reflects in a narrow diamond under the blade. Darken
    // the rest of the stone so the scattered light has somewhere to go.
    float distanceToEdge=abs(p.x+.06*curl.x)+abs(p.y+.08*curl.y);
    float pool=exp(-1.31*distanceToEdge)*stone;
    float splash=exp(-.57*r)*stone*(.35+.79*rays+.76*crack);
    cool*=mix(vec3(1.),vec3(.51,.45,.71),dip*stone);
    cool*=mix(vec3(1.),vec3(.23,.22,.58),dip*farAway);
    cool+=vec3(.037,.53,1.76)*(frost+surge)*splash;
    // The overhead mirror casts light back onto the existing paving.
    // Push the bright edge out ahead of the water, then fade the bounce.
    float rim=exp(-4.3*abs(r-.31*(t-230.)+.21*curl.y));
    cool+=vec3(.24,1.05,1.94)*surge*stone*exp(-.29*r)*(.21+.39*rays+.61*rim+.51*crack);
    cool+=vec3(.68,1.31,2.31)*pool*(.81*frost+1.64*surge);
    cool+=vec3(.07,.24,.71)*surge*ink*actor*(.39+.61*scatter);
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
   // Keep the contact flash. As the two sheets separate the background
   // must darken quickly enough to see the drops cross the target.
   if(f>=208.) gloss*=1.-.68*smoothstep(3.,10.,f-(f>=244.?244.:208.));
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
   if(f>=208. && gloss>.003){
     // The splash scatters the moving light along the cut.
     float t=(f-208.)/60.;
     float wet=smoothstep(208.,216.,f)-smoothstep(251.,272.,f);
     float power=min(1.54,gloss)*wet;
     vec2 q=pRay;
     float h=q.y-.69*q.x;
     float along=q.x+.69*q.y;
     vec2 n=texture2D(utNoiseMap,vec2(.79*along-.41*t,2.3*h)).rg-.5;
     float spread=exp(-2.93*abs(along)-5.7*abs(h+.096*n.x));
     float pool=exp(-4.2*dist);
     float slope=(q.x-.18*q.y)/max(.21,q.y+.37);
     vec2 uv=vec2(slope+.056*t+.021*n.y,.41*q.y-.15*t);
     float shaft=texture2D(utNoiseMap,uv).g;
     float sun=texture2D(utNoiseMap,uv*vec2(3.43,1.41)).r;
     float fan=smoothstep(.4,.78,shaft*.63+.37*sun)*smoothstep(-.23,.12,q.y);
     float light=exp(-3.9*abs(q.x-.21*q.y)-2.3*abs(q.y));
     col+=vec3(.072,.12,.53)*power*pool*(.64+.5*n.y);
     col+=vec3(.017,.48,.89)*power*spread*(.36+.43*n.x);
     col+=vec3(.25,.63,1.21)*power*light*fan*.53;
     vec2 tw=q-vec2(.071+.064*t,.246-.078*t);
     float band=tw.y+.47*tw.x*tw.x+.035*n.y;
     float arc=exp(-14.*abs(tw.x)-14.*abs(band));
     float flint=exp(-37.*abs(tw.x)-7.*abs(band));
     vec3 tint=mix(vec3(.27,.67,1.23),vec3(1.31,.41,.24),smoothstep(-.049,.019,band));
     col+=tint*power*(.49*arc+.36*flint)*(.57+sun);
     col+=vec3(.33,.29,.41)*power*exp(-56.*abs(tw.y-.11*tw.x)-5.*abs(tw.x))*(.44+fan);
   }
   if(zkStage.w<0.){
     float d=-zkStage.w-104.;
     float strike=smoothstep(-.46,.12,d)*(1.-smoothstep(1.7,6.,d));
     float flash=exp(-abs(pRay.x)*9.-dist*1.07);
     float updraft=exp(-abs(pRay.x)*6.9)*smoothstep(-.19,.23,pRay.y);
     float reflection=smoothstep(3.,8.,d)*(1.-smoothstep(15.,24.,d));
     float rebound=smoothstep(10.,15.,d)*(1.-smoothstep(16.,23.,d));
     col+=vec3(.014,.25,.93)*reflection*updraft;
     col+=vec3(.013,.54,1.18)*rebound*exp(-9.*abs(pRay.x)-4.*abs(pRay.y+.15));
     col+=vec3(.61,1.48,2.5)*strike*flash*(.91+.47*updraft);
     col+=vec3(.042,.26,.93)*exp(-3.8*dist)*strike;
     // A feather of air peels away on either side of the mirror.
     // Keep it low and outside the actor silhouettes as the tips emerge.
     vec2 gust=vec2(abs(pRay.x),pRay.y+.14);
     float curl=gust.y-.32*gust.x*gust.x+.069*sin(6.*gust.x-.15*d+2.*pRay.y);
     vec2 flow=texture2D(utNoiseMap,vec2(gust.x-.034*d,curl*2.3+.21*sign(pRay.x))).rg;
     float thread=abs(curl+.28*(flow.r-.5));
     float wisp=exp(-14.*thread)*(.16+.91*flow.g)+.28*exp(-110.*thread);
     float travel=exp(-6.*abs(gust.x-.28-.022*d));
     col+=vec3(.22,.36,.64)*wisp*travel*reflection*smoothstep(.19,.47,gust.x);
   }
   if(f< -181.){
     float t=-f;
     float charge=smoothstep(222.,227.,t)-smoothstep(229.,232.,t);
     float burst=smoothstep(229.,230.4,t)-smoothstep(231.,237.,t);
     float pin=smoothstep(192.,194.,t)-smoothstep(196.,203.,t);
     float sky=smoothstep(230.,236.,t)-smoothstep(248.,267.,t);
     float flare=exp(-abs(pRay.x)*37.-abs(pRay.y)*3.81);
     float dim=1.-smoothstep(.11,.71,dist);
     col*=mix(vec3(1.),vec3(.53,.52,.78),charge*(1.-.61*dim));
     col*=1.-.27*sky*smoothstep(.4,.78,abs(pRay.x));
     col+=vec3(.018,.93,2.05)*(.58*pin+.82*burst)*flare;
     col+=vec3(.037,.15,.84)*sky*exp(-6.*abs(pRay.y-.429)-2.6*abs(pRay.x));
     // Short radial caustics in the lens, strongest on the exposed
     // shoulder of the blast. Keep the axis of the sword sharp.
     float light=zkLens.w*(.43*pin+burst);
     if(light>.003){
       vec2 uv=pRay/max(.02,dist);
       float beam=texture2D(utNoiseMap,vec2(uv.x*1.51,uv.y*.84+.008*t)).r;
       float shaft=smoothstep(.53,.83,beam)*exp(-4.7*dist);
       col+=vec3(.39,.62,1.25)*shaft*light*.61;
     }
   }
   float dip=smoothstep(195.,201.,f)*(1.-smoothstep(206.,208.,f));
   col*=1.-dip*.81*zkLens.w;
   if(f>=201. && f<208. && zkLens.w>.001){
     float light=dot(col,vec3(.26,.64,.1));
     float bend=pRay.x+.56*pRay.y;
     float inkBlade=1.-smoothstep(.002,.005+.019*dist,abs(bend));
     float scratch=texture2D(utNoiseMap,vec2(bend*4.,pRay.y*.93)).g;
     float drag=1.-smoothstep(.002,.018,abs(bend+.069+.028*scratch));
     float etch=smoothstep(.031,.22,light)*(.53+.58*scratch);
     col=mix(col,vec3(.001,.003,.009)+vec3(.83,.94,1.)*max(inkBlade+.63*drag,etch),.98);
   }
   // Light carried through the spray along the two opposing cuts.
   if(f>=208. && zkLens.w>.01 && gloss>.01){
     float back=step(244.,f);
     vec2 axis=vec2(pRay.x,pRay.y-mix(.59,.19,back)*pRay.x);
     vec2 uv=axis*vec2(1.,3.)-vec2(.023,.017)*f;
     vec2 wind=texture2D(utNoiseMap,uv).ba-.5;
     float mist=texture2D(utNoiseMap,uv*1.41+.14*wind).r;
     float scatter=exp(-3.9*abs(axis.x)-8.3*abs(axis.y+.066*wind.x));
     float wash=zkLens.w*min(gloss*1.26,1.)*scatter*(.19+mist*.82);
     col+=vec3(.009,.72,1.27)*wash;
     // In the trough a warm reflection splits into two cooler bands.
     float arc=axis.y+.085-.54*axis.x*axis.x+.023*wind.y;
     float fringe=exp(-14.*abs(arc))*scatter;
     col+=vec3(.057,.43,.97)*gloss*fringe*(.26+mist);
     col+=vec3(1.24,.69,.28)*exp(-119.*abs(arc+.062))*scatter*gloss;
   }
   if(f>163. && f<198. && zkStage.w>.5 && zkLens.w>.001){
     // Streaks inside the spray converge along the blade's bearing.
     float reach=smoothstep(164.,174.,f)-smoothstep(190.,198.,f);
     float fold=smoothstep(179.,194.,f);
     vec2 arm=normalize(vec2(-.86+.53*fold,.55+.48*fold));
     float along=dot(pRay,arm),across=dot(pRay,vec2(arm.y,-arm.x));
     float bevel=across/max(.104,along+.094);
     float fibre=texture2D(utNoiseMap,vec2(.19*along-.016*f,bevel*2.1)).r;
     float core=exp(-abs(bevel)*mix(4.,17.,fold));
     float veil=smoothstep(.0,.086,along)*(1.-smoothstep(.39,.96,along));
     col+=vec3(.057,.41,1.28)*reach*veil*core*(1.82*fibre+.26);
     col+=vec3(1.52,1.61,1.73)*reach*veil*core*fold*(.51+1.7*fibre);
   }
   if(f>184. && f<201. && zkLens.w>.001 && zkStage.w>.5){
     // Hold the collapsing blade in silhouette across the cut back
     // to the arena. Let the thin highlights survive the dark interval.
     float u=smoothstep(184.,195.,f);
     float intensity=dot(col,vec3(.28,.62,.1));
     float cut=abs(pRay.x-.16*pRay.y);
     float linework=smoothstep(.14,.52,intensity);
     float edge=exp(-157.*cut/(.34+abs(pRay.y)));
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
   if(zkStage.w<0.){
     float d=-zkStage.w-104.;
     vec2 q=mv*vec2(size.x/size.y,1.);
     float r=length(q);
     // The pressure front leaves the base first. Bend the terrace and
     // background vertically, with the blade itself in the quiet centre.
     float wave=abs(q.x)+.28*abs(q.y+.19);
     float delta=wave-.16-.073*d-.064*sin(8.*q.y-.77*d);
     float front=exp(-54.*delta*delta);
     float power=min(1.,zkLens.w)*smoothstep(.07,.49,r);
     float bend=power*(.14+.86*smoothstep(-.26,.01,q.y));
     vec2 warp=mv*(.14*front+.039)*bend;
     warp.y+=.021*bend*front*cos(q.y*14.-.44*d);
     p=clamp(p-warp,.001,.999);
     vec2 drag=mv*power*.12;
     vec3 smear=texture2D(base,p-drag*.27).rgb+texture2D(base,p-drag*.62).rgb+texture2D(base,p-drag).rgb;
     col=mix(texture2D(base,p).rgb,smear*.333,power*.58);
     col+=vec3(.042,.13,.51)*bend*front;
     k=min(.8,k+.41*front*power);
   }
   if(zkStage.x>37. && zkStage.x<54.){
     // The light contracts around the gem as the view snaps back. Keep
     // the grip in focus and pull the periphery into the same vanishing point.
     float power=smoothstep(.0,1.36,zkLens.w);
     float r=length(mv*vec2(size.x/size.y,1.));
     vec2 dir=mv*power*.23;
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
     vec3 trail=vec3(0.);
     for(int i=0;i<10;i++){
       trail+=texture2D(base,p-dir*((float(i)+jitter)*.1)).rgb;
     }
     col=mix(col,trail*vec3(.096,.116,.128),power*smoothstep(.05,.42,r)*.78);
     col+=power*vec3(.18,.84,1.22)*exp(-7.*r);
     k*=.39;
   }
   if(zkStage.x<=-193. && zkStage.x> -243.){
     float t=-zkStage.x;
     float d=t<218.?t-194.:t-229.;
     float radius=length(mv*vec2(size.x/size.y,1.));
     float skirt=smoothstep(.074,.64,radius);
     float rush=smoothstep(.08,1.04,zkLens.w);
     // Squeeze toward the point, then send a bent front through the
     // outside of the image. Preserve the target at the optical centre.
     float travel=d*.113;
     float front=1.-smoothstep(.012,.29,abs(radius-travel));
     float shock=rush*front*skirt;
     float pinch=smoothstep(223.,228.,t)*(1.-smoothstep(229.,230.,t));
     float strength=(t<218.?.68:.89)*rush*skirt;
     vec2 warp=mv*(.168*shock+(.046-.152*pinch)*strength);
     p=clamp(p-warp,.001,.999);
     vec2 streak=mv*strength*(.17+.066*pinch);
     vec3 smear=texture2D(base,p-streak*.19).rgb+texture2D(base,p-streak*.44).rgb;
     smear+=texture2D(base,p-streak*.71).rgb+texture2D(base,p-streak).rgb;
     col=mix(texture2D(base,p).rgb,smear*.25,.71*strength);
     k=min(1.18,k+.61*strength);
   }
   if(zkStage.x>=208. && zkStage.x<256.){
     // A narrow rush out of the ink. Keep the core and the wielder
     // readable, then sweep the refraction across the return blade.
     float back=step(244.,zkStage.x);
     float power=smoothstep(.42,1.47,zkLens.w);
     float r=length(mv*vec2(size.x/size.y,1.));
     float pull=power*smoothstep(.02,.41,r);
     vec2 axis=mix(mv,vec2(mv.x,.22*mv.y+.09*mv.x),back);
     vec2 dir=axis*pull*mix(.206,.105,back);
     vec3 trail=texture2D(base,p-dir*.2).rgb+texture2D(base,p-dir*.4).rgb;
     trail+=texture2D(base,p-dir*.6).rgb+texture2D(base,p-dir*.8).rgb+texture2D(base,p-dir).rgb;
     col=mix(col,trail*vec3(.18,.24,.29),pull*.79);
     k=min(k,.73);
   }
   if(zkStage.w>.5 && zkStage.x>160.)k*=.42;
   vec2 delta=mv*k*.072;
   vec3 echo=texture2D(base,p-delta*.34).rgb+texture2D(base,p-delta*.7).rgb+texture2D(base,p-delta).rgb;
   col=mix(col,echo*.3333,k*.63);
   col.rb=mix(col.rb,vec2(texture2D(base,p+delta*.104).r,texture2D(base,p-delta*.13).b),k*.83);
 }
`
