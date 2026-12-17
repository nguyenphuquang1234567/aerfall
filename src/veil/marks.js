import * as T from 'three'
import { mesh } from '../mesh'
import { brush, markDistance } from './filigree'
import { seamInk } from './seamInk'
import { ashTime } from './duel'
import { smooth } from '../combat'
// Distances use the palace axes in duel.signed. No rescaling of a mark at
// the edge of the court. Only the visible piece is clipped by the floor.
const ink = `
${brush}
uniform vec3 hue;
uniform float quiet,totality,vespers,imprint;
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
 if(box[0].z==5.){
   float a=atan(local.x+.00001,local.y);
   float r=length(delta)/box[0].x;
   float petal=cos(6.*a);
   float fold=abs(sin(a*3.));
   float rad=r/(.91+.09*petal);
   float centre=1.-smoothstep(.96,1.,rad);
   vec2 n=ink(.116*x-vec2(.042,.18)*age,.58*age);
   float soot=.61*n.x+.39*n.y;
   float heat=smoothstep(.39,.76,soot+.16*sin(1.1*length(x)-age*4.+n.x*6.));
   float fire=filament(heat-.52,.043);
   float stem=filament(fold*r,.012)+filament((fold-.7+.66*r)*r,.009);
   float carving=filament(rad-.937,.007)+filament(r-.46-.39*petal,.012)+.4*filament(r-.414-.39*petal,.004);
   float wick=1.-smoothstep(progress,progress+.055,rad);
   float pulse=exp(-6.*abs(d));
   float brim=exp(-1.35*abs(d));
   vec3 coal=vec3(.023,.002,.021)+vec3(.285,.007,.03)*(.35+heat+.61*progress+brim);
   coal+=vec3(.59,.012,.029)*(.38*fire+.68*brim+.93*hit*heat);
   coal=mix(coal,vec3(.009,.001,.018)+vec3(.32,.004,.03)*heat,smoothstep(.05,.39,age));
   vec3 ash=vec3(.012,.096,.17)+vec3(.17,.47,.57)*(.36*heat+.57*brim);
   vec3 tint=mix(vec3(.37,1.8,2.3),vec3(2.84,.16,.13),inside);
   vec3 col=mix(ash,coal,inside);
   vec3 lines=nearest<2?vec3(1.5,.58,.41):vec3(.88,.08,.05);
   // Burn away the red engraving on impact. Preserve the exact warning
   // edge and both silver refuges through the last ember.
   float burn=(1.-inverseMark)*smoothstep(-.01,.14,age);
   col+=centre*(1.-burn)*(.16+.54*wick+.39*hit)*(carving+stem*.57)*mix(lines,vec3(.62,1.56,2.),inverseMark);
   col+=burn*centre*vec3(.63,.006,.045)*heat*(.25+.64*fire);
   col+=tint*(border(d,.039)+.21*pulse)+vec3(1.6,1.31,.84)*border(d,.018);
   col*=1.-hold*.58*inside;
   col+=vec3(1.3,.76,.53)*inside*(burst*(.25+.85*heat)+.39*hit*fire);
   float alpha=mix(.12+.21*brim+.47*inverseMark,.72+.16*progress,inside);
   gl_FragColor=vec4(col,max(alpha,border(d,.05))*opacity);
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
 if(imprint>.5){
   float mercury=clamp(.36+.44*sin(9.*heat+4.*d+age*3.)+.18*line,0.,1.);
   col=mix(vec3(.045,.004,.063)+vec3(.53,.013,.14)*mercury+vec3(.29,.42,.62)*pow(mercury,7.),col,.35+.65*hit);
   col+=trim*vec3(1.62,.15,.038);
   alpha=max(alpha,.82*inside);
 }
 if(vespers>.5){
   // Leaded lancets in the floor converge on the actual collision boundary.
   float along=box[0].z==0.?local.y:atan(local.y,local.x+.0001)*3.81972;
   float lead=abs(fract(along*.5+.5)-.5);
   float leaf=border(lead-.43*sqrt(clamp(1.-abs(d-.57)*2.,0.,1.)),.013);
   float arc=border(d-.57,.017)*smoothstep(.33,.43,lead);
   float moving=border(d-(1.-progress)*1.82,.034);
   vec3 scarlet=mix(vec3(.079,.001,.029),vec3(.79,.008,.049),heat+.19*hurry);
   float strikeFade=smoothstep(-.025,.067,age);
   float compress=1.-.74*smoothstep(-.122,-.076,age)*(1.-strikeFade);
   scarlet*=compress;
   scarlet+=vec3(.63,.012,.053)*hit+vec3(.48,.066,.082)*moving;
   col=scarlet+vec3(.77,.29,.087)*(leaf+arc)*step(.07,d)*step(d,1.07)
      +trim*vec3(2.87,1.17,.58)*(1.+hit);
   alpha=max(trim,inside*(.69+.24*progress+.06*hit));
   alpha*=1.-.85*strikeFade;
   if(box[0].z==3.){
     float stone=smoothstep(-.018,.039,age);
     float bearing=atan(local.y,local.x+.0001);
     float ribs=pow(abs(cos(bearing*4.)),9.);
     vec2 soot=ink(.31*local,age);
     float press=stone*inside;
     vec3 scar=vec3(.007,.001,.019)+vec3(.26,.004,.043)*ribs*(.18+.9*soot.y);
     col=mix(col,scar,stone);
     alpha=max(alpha,press*(.84+.16*soot.x));
   }
   if(box[0].z==4.){
     float dusk=smoothstep(-.03,.086,age);
     alpha*=1.-.93*dusk;
   }
 }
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
  dirge: 0xff4067,
  trace: 0x75e6ff,
  vespers: 0xff2455,
  hex: 0xa456ff,
  flockfall: 0x20e8dd,
  seam: 0xff3846,
  maw: 0xfb144a,
  vesperal: 0x6a58ff,
  witness: 0xff6a18,
}
export function marks(scene, shared) {
  const batch = Array.from({ length: 2 }, () => {
    const u = {
      vespers: { value: 0 },
      cutIndex: { value: 0 },
      mirrorLine: { value: 0 },
      imprint: { value: 0 },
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
    batch[0].o.visible = batch[1].o.visible = false
    if (!a) return
    let slot = 0
    for (let i = 0; i < a.beats.length; i++) {
      const list = a.marks[i],
        start =
          a.id === 'vespers'
            ? i
              ? a.beats[i - 1] + 0.04
              : 0.89
            : i && a.id === 'dirge'
              ? ashTime
              : i
                ? a.id === 'hex'
                  ? i === 1
                    ? 0.9
                    : 1.7
                  : a.id === 'trace'
                    ? 2.1
                    : a.beats[i - 1] + (a.id === 'seam' ? 0 : 0.13)
                : 0,
        age = a.t - a.beats[i]
      const bank = a.id === 'seam' && !i && a.bank
      const life =
        a.id === 'vespers'
          ? 0.36
          : a.id === 'dirge'
            ? i
              ? a.length - a.beats[1] - 0.18
              : ashTime - a.beats[0]
            : bank
              ? a.beats[1] - a.beats[0]
              : a.id === 'witness'
                ? 1.69
                : i === a.beats.length - 1
                  ? 0.79
                  : 0.48
      if (!list.length || a.t < start || age > life) continue
      const { o, u } = batch[slot++]
      o.visible = true
      o.position.set(-f.ox, 0.013 + 0.002 * i, -f.oz)
      // Give Sever time to unfold its shadow before the mark fades.
      const fadeAt = a.id === 'dirge' ? (i ? 1.82 : 1.18) : a.id === 'seam' ? 0.34 : 0.097
      u.opacity.value = smooth(start, start + 0.13, a.t) * (1 - smooth(fadeAt, life, age))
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
      u.vespers.value = +(a.id === 'vespers')
      u.imprint.value = +(a.id === 'trace')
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
