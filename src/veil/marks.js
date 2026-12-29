import { windBeat, sealBeat, pillarShot } from './tempest'
import * as T from 'three'
import { mesh } from '../mesh'
import { brush, markDistance } from './filigree'
import { seamInk } from './seamInk'
import { locks, handoff } from './duel'
import { smooth } from '../combat'
// Distances use the palace axes in duel.signed. No rescaling of a mark at
// the edge of the court. Only the visible piece is clipped by the floor.
const ink = `
${brush}
uniform vec3 hue;
uniform float quiet,totality,orrery,flame;
uniform float cutIndex,mirrorLine;
uniform vec4 direction[9],box[9];
uniform int count;
uniform float inverseMark,age,progress,opacity,teeth,ultimate;
varying vec2 x;
float border(float q,float w){return 1.-smoothstep(w,w+max(fwidth(q),.004),abs(q));}
vec2 hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);
}
float fractures(vec2 p){
 vec2 id=floor(p),u=fract(p);
 float a=6.,b=6.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 g=vec2(float(i),float(j)),v=g+hash(g+id)*.83-u;
   float d=dot(v,v);b=min(b,max(d,a));a=min(a,d);
 }
 return 1.-smoothstep(.0,.035,b-a);
}
${markDistance}
${seamInk}
void main(){
 float radius=length(x);
 if(radius>13.73)discard;
 float d=-100.;
 int nearest=0;
 vec4 mark=direction[0];
 for(int i=0;i<9;i++)if(i<count){
   float delta=distMark(x,direction[i],box[i]);
   if(delta>d){d=delta;mark=direction[i];nearest=i;}
 }
 d=mix(d,-d,inverseMark);
 float inside=smoothstep(-.026,.026,d);
 // The damage edge remains exact even when the interior erodes.
 float hit=smoothstep(-.037,.0,age)*(1.-smoothstep(.07,.47,age));
 float hold=smoothstep(-.118,-.068,age)*(1.-smoothstep(-.043,-.008,age));
 float burst=smoothstep(-.009,.0,age)*(1.-smoothstep(.021,.087,age))*(1.-.78*quiet);
 float hurry=smoothstep(.34,.96,progress);
 float trim=border(d,.042)+.51*border(d-.172,.009);
 vec2 delta=x-mark.xy;
 vec2 local=vec2(dot(delta,vec2(mark.z,-mark.w)),dot(delta,mark.wz));
 // Inversion changes which side burns. Keep the actual hit boundary free of noise.
 if(orrery>.5){
   // Both faces remain legible before impact. The intersection uses
   // distMark(kind 6), the two red lobes use the union of the final discs.
   vec2 q=x-direction[0].xy;
   vec2 along=vec2(direction[0].z,-direction[0].w);
   vec2 apart=along*box[0].y;
   if(inverseMark<.5){
     apart=.5*(direction[1].xy-direction[0].xy);
     q-=apart;
   }
   float w=box[0].x;
   float r1=length(q-apart)-w,r2=length(q+apart)-w;
   float edge=min(abs(r1),abs(r2)),rings=border(edge,.033);
   float presage=exp(-6.*edge);
   float limb=smoothstep(-.065,.065,-min(r1,r2));
   float overlap=(1.-inside)*inverseMark;
   float angle=atan(q.y,q.x+.00001);
   float hand=abs(fract(angle*11.459+.5)-.5);
   float tooth=border(edge-.18,.066)*border(hand,.047);
   float lock=exp(-5.*abs(edge-w*(1.-progress)));
   vec2 dust=ink(x*.186,age*.21);
   vec3 ruby=vec3(1.42,.052,.143),silver=vec3(.39,1.65,1.94);
   vec3 backing=vec3(.052,.003,.035)+ruby*(.037+.037*dust.x);
   vec3 gloom=mix(vec3(.09,.011,.098),vec3(.38,.014,.054),.4+.48*dust.x);
   vec3 color=mix(backing,gloom,limb);
   color+=ruby*(.16*lock+.16*presage+.26*hit+.07*progress);
   color=mix(color,vec3(.013,.223,.34)+silver*(.1+.22*dust.x+.28*presage+.16*lock),overlap);
   color+=mix(ruby,silver,overlap)*(.59*rings+.41*tooth);
   color+=vec3(1.69,.98,.43)*border(edge,.015);
   color+=mix(vec3(2.1,.31,.07),silver,inverseMark)*border(d,.07);
   color+=vec3(.36,.17,.63)*burst*inside*limb;
   float v=mix(.26,.74,limb)*inside+.91*overlap;
   float amount=max(v,max(trim,rings));
   gl_FragColor=vec4(color*(1.-.41*hold),opacity*min(1.,amount));
   return;
 }
 if(flame>1.5){
   // The spent meteor is still visible through the water. Preserve the
   // true edge of the refuge as the surrounding ground catches light.
   vec2 flow=ink(.153*x-vec2(.032,.17)*age,.32*age);
   float caustic=filament(flow.x+.21*flow.y-.61,.012);
   float lip=exp(-2.7*abs(d));
   float thread=border(d,.042)+.43*border(d+.14,.015);
   float fuse=exp(-13.*abs(d+.09+box[nearest].x*(1.-progress)));
   vec3 ice=vec3(.13,1.04,1.83);
   vec3 deep=vec3(.011,.092,.23)+ice*(.14+.29*flow.x+.127*caustic+.21*fuse);
   vec3 fire=mix(vec3(.047,.005,.096),vec3(.51,.027,.155),flow.y*flow.y+.12*caustic);
   vec3 base=mix(deep,fire,inside);
   base+=ice*(.47*lip+.27*fuse+.31*hit)*(1.-inside);
   base+=vec3(.34,.061,.79)*(.22*hit+.49*burst)*inside*(.21+.79*caustic);
   base+=thread*vec3(.98,1.91,2.32)+vec3(.031,.58,.81)*lip;
   float wet=mix(.58+.24*flow.y,.21+.079*progress+.11*flow.x,inside);
   gl_FragColor=vec4(base,opacity*min(1.,wet+thread+.27*lip));
   return;
 }
 if(flame>.5){
   // The same distance to the nearest capsule drives both phases.
   float silver=inverseMark;
   float edge=exp(-2.3*abs(d));
   float r=1.-abs(d)/max(.01,box[nearest].x);
   vec2 soot=ink(.128*x-vec2(.036,.13)*age,.52*age);
   float cut=filament(d-.16,.011)*.41+border(d,.039);
   float crack=filament(soot.x-.52,.011)*smoothstep(.28,.8,soot.y);
   float fuse=exp(-12.*abs(r-progress));
   float ash=clamp(.12+soot.x*soot.x,.0,1.);
   vec3 rose=vec3(1.75,.048,.11), frost=vec3(.34,1.62,2.12);
   vec3 light=mix(rose,frost,silver);
   vec3 bed=mix(vec3(.092,.001,.047),vec3(.13,.008,.23),silver);
   vec3 col=bed+rose*(.092+.18*ash+.13*progress+.15*crack)*inside;
   col+=mix(rose,frost,silver)*(.26*fuse+.19*edge+.28*hit);
   col+=silver*(1.-inside)*frost*(.44+.3*ash+.22*crack);
   col+=light*cut+vec3(1.4,.83,.71)*border(d,.017);
   col*=1.-hold*.4*inside;
   col+=vec3(.68,.18,1.09)*(burst+.24*hit)*inside*mix(1.,.12,silver);
   float opacityAt=mix(.26*edge+.73*silver,.55+.17*progress-.23*silver,inside);
   gl_FragColor=vec4(col,max(opacityAt,border(d,.08))*opacity);
   return;
 }
 if(cutIndex>.5){
   float w=max(.001,box[0].x);
   if(abs(local.x)>1.64*w)discard;
   gl_FragColor=paintSeam(local,w,trim,hold,hurry,hit);
   return;
 }
 float a=atan(delta.y,delta.x+.00001);
 vec2 flow=ultimate>.5||teeth>.5?vec2(length(delta)*.053,a*.95493):local.yx*vec2(.063,.25);
 vec2 grainUV=ink(flow-vec2(age*.5,.0),.78*age);
 float vein=fractures(x*.51+.095*(texture2D(grain,x*.126).ba-.5));
 float heat=clamp(.71*grainUV.x+.72*grainUV.y-.15,0.,1.);
 float line=filament(heat-.596,.012);
 float lip=exp(-2.16*abs(d));
 float sear=exp(-abs(d-.14)*3.);
 float scar=smoothstep(.027,.26,age);
 vec3 danger=mix(vec3(.21,.002,.028),vec3(.92,.036,.034),heat*.51+.26*hurry);
 danger+=vec3(.52,.052,.016)*(lip+.16*vein+.24*line*hurry);
 if(teeth>.5){
   float g=abs(sin(10.*a+2.93*heat+age*2.1));
   danger=mix(danger,vec3(.022,.001,.037)+vec3(.74,.016,.12)*g*g*g*(.16+lip),.76*hurry);
 }
 vec3 safe=vec3(.033,.19,.29)+vec3(.051,.231,.29)*(heat*.41+.51*lip);
 // Shadow pool, fine etched fractures and a flash of the spell's light.
 float rift=smoothstep(.53,.79,heat);
 vec3 after=vec3(.012,.003,.025)+hue*(.09*heat+.21*rift+.39*line+.65*lip+1.58*vein);
 vec3 base=mix(danger,after,smoothstep(-.042,.053,age));
 base*=1.-.65*hold;
 base+=hit*(hue*(.06+heat*.34+.73*sear)+mix(hue,vec3(1.),.37)*(vein+line*.3));
 base+=burst*(.034+rift*.32+lip*.55)*vec3(1.33,1.04,.84);
 vec3 col=mix(safe,base,inside)+trim*mix(vec3(.36,1.87,1.91),vec3(2.55,.49,.1),inside)*(1.-.79*scar);
 float alpha=max(trim,mix(ultimate*.69,.52+.17*progress+.26*hit,inside));
 alpha*=1.-scar*.57*(1.-vein);
 // At totality the floor turns into a single polished reflection.
 // Keep its three cuts exact and leave the cyan refuge untouched.
 if(totality>.5 && age>-.12){
   float change=smoothstep(-.12,-.049,age);
   float fall=smoothstep(.09,1.02,age);
   float clear=smoothstep(-.012,.024,age);
   float core=exp(-.21*radius);
   float path=exp(-.61*abs(d));
   float fire=clear*(1.-fall);
   float face=clamp(.11+.69*path+.12*heat+.68*core,0.,1.);
   vec3 shade=vec3(.023,.002,.023)+vec3(.49,.018,.008)*face*fire;
   shade+=vec3(1.62,.42,.032)*fire*(face*face+.76*exp(-3.6*abs(d)));
   shade+=vec3(2.83,1.68,.55)*burst*(1.-quiet)*(.18+.71*core+.32*face);
   float freeze=smoothstep(.29,1.49,age);
   float ignition=smoothstep(-.015,.038,age-.0128*radius);
   vec3 molten=mix(vec3(3.15,1.19,.19),vec3(.69,.018,.014),freeze);
   shade*=.69;
   shade+=ignition*(1.-freeze)*molten*(.61+.47*heat);
   vec3 shadow=vec3(.009,.048,.092)+vec3(.03,.42,.52)*path;
   vec3 gleam=mix(shadow,shade,inside)+trim*mix(vec3(.23,1.,1.22),vec3(3.2,1.43,.37),inside);
   col=mix(col,gleam,change);
   alpha=mix(alpha,mix(.66,.92,inside)*(.99-.34*fall),change);
 }
 gl_FragColor=vec4(clamp(col,vec3(.0),vec3(5.8)),clamp(alpha*opacity,0.,1.));
}`
export const hues = {
  dirge: 0xa14aff,
  trace: 0xcf49ff,
  orrery: 0xb290ff,
  hex: 0xa456ff,
  flockfall: 0x20e8dd,
  seam: 0xff3846,
  maw: 0xfb144a,
  vesperal: 0x6a58ff,
  witness: 0xff6a18,
}
export function marks(scene, shared) {
  const batch = Array.from({ length: 3 }, () => {
    const u = {
      flame: { value: 0 },
      orrery: { value: 0 },
      cutIndex: { value: 0 },
      mirrorLine: { value: 0 },
      totality: { value: 0 },
      grain: shared.grain,
      quiet: shared.quiet,
      hue: { value: new T.Color() },
    }
    for (const n of ['age', 'progress', 'opacity', 'count', 'inverseMark', 'teeth', 'ultimate'])
      u[n] = { value: 0 }
    for (const n of ['direction', 'box'])
      u[n] = { value: Array.from({ length: 9 }, () => new T.Vector4()) }
    const o = mesh(
      new T.CircleGeometry(13.74, 144).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: u,
        fragmentShader: ink,
        vertexShader: `
    varying vec2 x;void main(){x=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      }),
      scene,
    )
    o.renderOrder = 1
    o.name = 'MirrorCourt.Mark'
    return { u, o }
  })
  function update(f, a) {
    for (const b of batch) b.o.visible = false
    if (!a || a.id === 'trace') return
    let slot = 0
    for (let i = 0; i < a.beats.length; i++) {
      const list = a.marks[i],
        start =
          a.id === 'vesperal'
            ? a.tells[i]
            : a.id === 'orrery'
              ? i
                ? a.beats[i - 1] + 0.04
                : handoff
              : a.id === 'dirge'
                ? locks[i]
                : i
                  ? a.id === 'hex'
                    ? i === 1
                      ? 0.9
                      : 1.7
                    : a.beats[i - 1] + (a.id === 'seam' ? 0 : 0.13)
                  : 0,
        age = a.t - a.beats[i]
      const bank = a.id === 'seam' && !i && a.bank
      const life =
        a.id === 'vesperal' && i <= windBeat
          ? 0.21
          : a.id === 'orrery'
            ? 0.076
            : a.id === 'dirge'
              ? i === 7
                ? 0.71
                : 0.245
              : bank
                ? a.beats[1] - a.beats[0]
                : a.id === 'witness'
                  ? 1.69
                  : i === a.beats.length - 1
                    ? 0.79
                    : 0.48
      if (!list.length || a.t < start || age > life) continue
      if (a.id === 'vesperal' && i === windBeat && (a.windCaught || age > 0)) continue
      // The crater is spent once the hit resolves. Retire it on the flash
      // so no blue hit marker floats under the sustained column.
      if (a.id === 'vesperal' && i === sealBeat && a.t >= pillarShot) continue
      const { o, u } = batch[slot++]
      o.visible = true
      o.position.set(-f.ox, 0.013 + 0.002 * i, -f.oz)
      // Give Sever time to unfold its shadow before the mark fades.
      // Drop the spent Orrery boundary as the next overlap comes into focus.
      const fadeAt = a.id === 'orrery' ? 0.003 : a.id === 'dirge' ? 0.034 : a.id === 'seam' ? 0.34 : 0.097
      // Retire the first fork as the return stroke locks. Its fading
      // arcs can linger, but never show two sets of red targets at once.
      const firstFork = a.id === 'vesperal' && i === 0
      const fade = firstFork ? smooth(a.beats[0], a.tells[1], a.t) : smooth(fadeAt, life, age)
      u.opacity.value = smooth(start, start + 0.13, a.t) * (1 - fade)
      u.hue.value.setHex(hues[a.id])
      u.count.value = list.length
      u.age.value = age
      u.cutIndex.value = a.id === 'seam' ? i + 1 : 0
      u.mirrorLine.value = 0
      o.renderOrder = 1
      if (a.id === 'seam' && i === 1 && a.reflected) u.mirrorLine.value = 1
      if (bank && age > 0.06) {
        u.mirrorLine.value = 1
        u.opacity.value = 1 - smooth(0, 0.15, a.t - (a.reflected || a.beats[1]))
        o.renderOrder = 2
      }
      u.progress.value = Math.min(1, (a.t - start) / (a.beats[i] - start))
      u.ultimate.value = +!!a.ultimate
      u.inverseMark.value = +!!a.invert[i]
      u.flame.value = a.id === 'vesperal' ? (i === sealBeat ? 2 : 1) : +(a.id === 'dirge')
      u.orrery.value = +(a.id === 'orrery')
      u.totality.value = +(a.id === 'witness')
      u.teeth.value = +(a.id === 'maw')
      for (let j = 0; j < list.length; j++) {
        const p = list[j]
        u.direction.value[j].set(p.x, p.z, p.c, p.s)
        u.box.value[j].set(p.w, p.d, p.kind, p.cut)
      }
    }
  }
  update.dispose = () => {
    for (const { o } of batch) {
      scene.remove(o)
      o.geometry.dispose()
      o.material.dispose()
    }
  }
  return update
}
