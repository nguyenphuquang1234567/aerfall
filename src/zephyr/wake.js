// Geometry, flow UVs and the breaking wave's poses come from wake.py.
// Mesh-local coordinates are intentional. The Blender display offsets stay in the library.
import * as T from 'three'
import { V } from '../mesh.js'
import { wash, history } from '../lunarch/sumi.js'
import { s } from './moves.js'
import { spray } from './spray.js'
import { breakerVertex } from './breaker.js'

const { min, max, cos, sin } = Math
const common = /*glsl*/ `
uniform float clock;
uniform vec3 heroView;
uniform sampler2D plate;
varying vec3 posVS;
varying vec3 cue;
vec2 glassUV(vec2 d){
 return clamp(gl_FragCoord.xy/max(resolution,vec2(1.))+d,.002,.998);
}
vec3 faceNormal(){
 vec3 n=cross(dFdx(posVS),dFdy(posVS));
 return n/max(.0000001,length(n));
}
float cover(){
 vec2 delta=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
 return 1.-.92*(1.-smoothstep(.24,.83,length(delta*vec2(1.,.59))))*
       smoothstep(-.12,.24,posVS.z-heroView.z);
}
vec2 flowing(vec2 p,float t){
 vec2 d=texture2D(atlas,p*.71).ba-.5;
 float k=fract(t),j=fract(t+.5);
 return mix(texture2D(atlas,p-.13*d*k).rg,texture2D(atlas,p-.13*d*j).rg,abs(2.*k-1.));
}
const vec3 deep=vec3(.003,.006,.084), blue=vec3(.018,.083,.82);
const vec3 surf=vec3(.005,.83,1.81), jade=vec3(.089,1.84,1.98);
const vec3 pearl=vec3(3.42,3.67,3.89), gold=vec3(2.81,1.62,.54);
`
const sweep =
  common +
  /*glsl*/ `
void main(){
 // This is the physical sweep. It only catches light at the moving
 // end of the sword. The released cut has its own world-space geometry.
 float u=st.x, v=st.y;
 float head=1.-smoothstep(.08,.78,u);
 float lip=.88-v;
 float apex=max(0.,1.-abs((u-.19)*2.43));
 float breadth=.31*head*cue.z*(.17+.83*apex);
 float face=1.-smoothstep(breadth-.009,breadth+.018,abs(lip-.68*breadth));
 float edge=line(lip,.018+.028*head);
 float light=exp(-16.*abs(lip));
 float tine=1.-smoothstep(.001,.016,abs(lip-.52+.74*u)-.058*apex);
 float spark=tine*(1.-smoothstep(.21,.55,u));
 float fade=smoothstep(0.,.064,u)*head;
 vec3 tint=mix(vec3(.0,.64,2.31),vec3(2.27,.82,.19),cue.y*smoothstep(.12,.73,u));
 vec3 col=blue*.35+tint*(.18+.58*face+.39*light+.36*spark);
 col+=pearl*(.85*edge+.13*face*apex+.23*spark);
 float alpha=.88*edge+.72*face+.37*light+.54*spark;
 paint(col,alpha*cue.x*cover()*fade,.041);
}`
const fissure =
  common +
  /*glsl*/ `
void main(){
 float u=st.x, v=st.y, t=clock+cue.z;
 vec2 p=vec2(.64*u-.52*clock,.29*v+cue.z);
 vec2 n=flowing(p,t*1.3);
 float g=texture2D(atlas,p*vec2(.61,2.39)+.043*n).g;
 float burn=smoothstep(.26,.77,g+.24*n.r);
 float counter=step(10.,cue.z);
 float cut=v-.525+.016*(g-.5);
 float fibre=texture2D(atlas,vec2(p.x*1.28,v*4.9+.12*n.g)).g;
 float tip=4.*u*(1.-u);
 float ripple=(g-.5)*.44+.54*(n.x-.5)+.27*(fibre-.5);
 vec3 refr=texture2D(plate,glassUV(vec2(.025,-.063)*sign(cut)*burn)).rgb;
 vec3 col;
 // The two cuts in Still Water should read as tears through a liquid
 // surface. The shadow stays straight while the illuminated banks boil.
 if(counter>.5){
   float back=step(11.,cue.z);
   float side=2.*back-1.;
   float slide=(u-.5)*side;
   float f=clock*60.;
   float age=clamp((f-mix(46.,56.,back))/26.,0.,1.);
   float hot=smoothstep(.04,.34,age)*(1.-smoothstep(.52,.94,age));
   vec2 drift=vec2(2.31*slide+.77*age,1.62*cut+.54*back-.18*age);
   vec2 wind=texture2D(atlas,drift).ba-.5;
   vec2 billow=flowing(drift+wind*.143,clock*1.27);
   vec2 grit=texture2D(atlas,drift*vec2(2.84,1.79)+.38*billow).rg;
   float curl=.53*billow.r+.29*grit.r+.18*grit.g;
   float chisel=.42*abs(fract(6.8*slide+.67*age+.49*wind.y)-.5);
   float streak=abs(cut+.017*wind.x)-.11+.59*(curl-.54)+.29*chisel;
   float ribbon=1.-smoothstep(-.055,.149,streak);
   float foam=(1.-smoothstep(.002,.044,abs(streak)))*smoothstep(.25,.71,billow.g);
   float core=cut+.009*wind.y;
   float jet=exp(-19.*abs(core))*(.41+1.47*hot);
   float trough=abs(core)-(.017+.016*back+.009*hot)*(.24+.84*tip);
   float ocean=1.-smoothstep(.0,.009,trough);
   float recede=smoothstep(.61,.96,age);
   float troughEdge=line(trough-.013,.005);
   float ridge=core-.048*side+.024*(grit.r-.31);
   float needle=exp(-69.*abs(ridge));
   float angle=core+.121*side+.048*sin(9.*slide+3.*age)+.137*wind.y;
   float flash=line(angle,.005)*smoothstep(.33,.63,grit.r+.12);
   float stria=exp(-60.*abs(angle-.022))*smoothstep(.28,.61,curl);
   float cutout=exp(-11.*abs(streak))*(.21+grit.r);
   vec3 iceBlue=mix(vec3(.01,.37,1.31),vec3(.22,.081,1.37),.23+.55*back);
   vec3 white=mix(vec3(.05,1.57,1.91),vec3(.8,.6,1.83),.23+.39*back);
   col=.086*refr+iceBlue*(.12+.34*ribbon+cutout*.47);
   col+=white*(.43*jet+.69*foam+.48*stria)+surf*needle;
   col+=mix(pearl,vec3(1.94,1.47,1.19),back)*(.54*needle+.37*troughEdge+.41*flash);
   col+=vec3(.22,.58,.93)*hot*cutout*cutout;
   col*=mix(vec3(1.),vec3(.38,.31,.78),recede);
   col=mix(col,vec3(.0,.007,.062)+vec3(.006,.052,.35)*grit.r,ocean);
   float sleeve=exp(-9.*abs(core))*(.28+.91*hot);
   float opacity=min(1.,max(ocean,.47*ribbon+.33*cutout+foam+1.23*jet+flash+.43*stria+sleeve));
   float ends=smoothstep(.0,.29,tip)*(1.-smoothstep(.26,.46,abs(cut)));
   paint(col,opacity*ends*cue.x*cover(),.061);
   return;
 }
 float seam=cut-.19*ripple;
 float scar=line(seam,.048+.021*burn);
 float edge=exp(-13.*abs(seam-.088));
 float ice=exp(-11.*abs(seam+.093));
 float turn=smoothstep(.4,.72,fibre+.17*n.g);
 float ridge=line(seam-.101,.013+.039*turn);
 float lace=line(seam+.096,.015);
 float flakes=texture2D(atlas,vec2(2.44*u-clock,v*.61+cue.z)+.13*n).r;
 float tear=abs(cut)+ripple*.83+.42*(flakes-.5);
 float veins=exp(-66.*abs(tear-.24))*smoothstep(.38,.69,fibre);
 float web=line(tear-.31,.012)*turn;
 float chip=line(cut+.24+.17*(g-.5)+.08*sin(8.*u),.016)*smoothstep(.33,.71,fibre);
 vec3 dusk=mix(vec3(.008,.021,.24),vec3(.093,.009,.38),cue.y);
 vec3 glint=mix(vec3(.019,.47,1.99),vec3(.33,.097,1.73),cue.y);

 col=dusk+refr*.09+glint*(.037*burn+.18*turn+.49*edge+.29*ice);
 col+=vec3(.024,1.39,1.67)*edge*(.18+.66*turn)+vec3(.52,.47,1.28)*ice*.6;
 col+=mix(pearl,vec3(2.63,2.01,1.16),cue.y*.53)*(.74*ridge+.59*lace+.33*web+.4*chip+.46*veins);
 col=mix(col,deep*.39,scar);
 float alpha=1.-smoothstep(.077,.32,tear+.27*(1.-burn));
 alpha+=ridge+lace+scar+web+chip+veins+.89*edge+.52*ice;
 alpha*=(1.-smoothstep(.35,.49,abs(cut)))*smoothstep(.0,.21,tip);
 paint(col,alpha*cue.x*cover(),.062);
}`
const vane =
  common +
  /*glsl*/ `
void main(){
 float u=st.x,v=st.y,t=clock+cue.z;
 vec3 norm=faceNormal();
 vec2 p=vec2(u*.76-clock*.23,v*.32+cue.z);
 vec2 n=flowing(p,t);
 float g=texture2D(atlas,p*vec2(.87,3.51)+.099*n).g;
 float streak=texture2D(atlas,p*vec2(1.87,6.)+.051*n).g;
 float rail=v-.78+.31*u+.18*(n.r-.5)+.12*(g-.5);
 float split=smoothstep(.27,.84,g+.26*streak);
 float bevel=line(rail,.014)+.44*line(rail+.13,.006);
 float fringe=line(v-.906+.12*(streak-.5),.014);
 float web=exp(-9.*abs(rail));
 float fade=smoothstep(.09,.72,v+.38*n.r-.41*u+.26*g);
 float grazing=1.-abs(norm.z);
 float lustre=smoothstep(.33,.72,abs(norm.x*.44+norm.y*.84)+.34*n.r);
 vec3 color=mix(deep,vec3(.089,.016,.43),cue.y);
 vec3 rim=mix(surf,vec3(.36,.33,1.62),cue.y);
 vec3 scene=texture2D(plate,glassUV(norm.xy*.051+.019*(n-.5))).rgb;
 color+=.083*min(scene,vec3(1.1))+rim*(.08*split+.39*web+.19*lustre+.14*grazing);
 color+=mix(jade,pearl,split)*(bevel*.38+fringe*.21)*(.24+.76*split);
 color+=vec3(.11,.62,.95)*split*lustre*web;
 color+=gold*line(rail+.3,.009)*smoothstep(.29,.74,g)*cue.y;
 float alpha=(.23+.44*split+.25*lustre)*fade+bevel+.54*fringe;
 alpha*=(1.-smoothstep(.87,1.,v)) * smoothstep(.005,.19,u)*(1.-smoothstep(.77,1.03,u+.19*(1.-split)));
 paint(color,alpha*cue.x*cover(),.073);
}`

const ocean =
  common +
  /*glsl*/ `
void main(){
 // Flow follows the surface into the curl. Carry the larger patches
 // with it, then stretch the smaller bubbles as they pour down the face.
 float u=abs(st.x),v=st.y,age=cue.y;
 float plunge=smoothstep(.31,.63,age);
 float crash=smoothstep(.56,.68,age);
 float drift=.29*age+.095*plunge;
 vec2 p=vec2(.97*u-drift,1.21*v+cue.z);
 vec2 n=flowing(p,.77*age+cue.z);
 vec2 m=flowing(p*vec2(1.46,2.32)+.11*n+vec2(-.16*age,.023*age),1.14*age);
 vec2 curl=texture2D(atlas,p*1.91+m*.12).ba-.5;
 vec2 fine=texture2D(atlas,p*vec2(3.81,5.54)+n*.08+m*.06).rg;
 float grain=texture2D(atlas,p*vec2(8.9,12.8)+fine*.04).r;
 float billow=.56*n.r+.29*m.g+.15*fine.r;
 float ridge=abs(m.x+.29*n.y+.17*fine.r-.73);
 float frost=1.-smoothstep(.003,.048,ridge);
 float web=1.-smoothstep(.002,.032,abs(billow+.11*m.r-.61));
 vec3 N=normalize(faceNormal()+.39*vec3(curl,m.x-.5)+1e-5);
 float fres=1.-abs(N.z);
 float spec=exp(-27.*abs(dot(N,vec3(.54,.75,.31))-.34));
 vec2 offset=.044*N.xy+.028*curl;
 vec3 refr=texture2D(plate,glassUV(offset)).rgb;
 refr.r=texture2D(plate,glassUV(offset*1.12)).r;
 refr.b=texture2D(plate,glassUV(offset*.88)).b;

 float edge=abs(v-.5)*2.;
 float rag=.24*(n.g-.5)+.37*(m.x-.5)+.19*(fine.y-.5)+.084*(grain-.5);
 // Foam collects on the shoulder before the lip drops. The impact
 // sends it back up the face as well as forward along the floor.
 float shoulder=.91-.12*plunge-.09*crash;
 float lip=u+rag+.09*edge*edge;
 float mouth=smoothstep(.43,.91,lip);
 float cap=smoothstep(shoulder-.11,shoulder+.08,lip);
 float streak=smoothstep(.38,.86,u+.23*rag)*smoothstep(.53,.76,n.g+.18*fine.g);
 float cells=.38*grain+.37*fine.x+.25*m.y;
 float lace=1.-smoothstep(.01,.067,abs(cells+.11*web-.58));
 float foam=smoothstep(.46,.83,cells+.095*lace+.07*web+.06*spec)*cap;
 foam+=.21*streak*(.49*lace+.51*frost);
 float foil=smoothstep(.41,.8,billow+.23*abs(N.y));
 float fold=smoothstep(.37,.78,billow+.21*curl.r);
 vec3 water=mix(deep*.61,vec3(.005,.135,.51),fold);
 water+=vec3(.0,.108,.31)*foil*fold+vec3(.0,.041,.18)*fres;
 water+=.24*min(refr,vec3(.39,.67,.92))*(.42+.57*abs(N.z));
 water+=vec3(.0,.47,.57)*mouth*(.14+.42*fold+.21*foil);
 water+=vec3(.01,.62,1.18)*(.23*web+.14*frost+.19*spec)*foil;
 water+=vec3(.08,.56,1.14)*web*(.16+.47*fold);
 water+=vec3(.073,.44,.68)*cap*(.21+.32*lace);
 water+=vec3(1.07,1.22,1.38)*(foam+.12*spec*foil+.05*frost*mouth);
 water+=jade*.27*(1.-smoothstep(.0,.16,room()))*(.19+foam);
 // Erode thin sheets into separated jets. Mask the parameter boundary
 // even where perspective stretches the last row towards the camera.
 float breakup=.35*(fine.g-.5)+.27*(grain-.5)+.21*(n.g-.5)+.12*(m.y-.5);
 float cut=u+breakup*(.68+.46*plunge)+.14*edge*edge;
 float alpha=.28+.24*foil+.29*mouth+.15*web+.67*foam;
 alpha*=1.-smoothstep(.86,1.03,cut);
 alpha*=smoothstep(.06,.48,u+.62*rag);
 alpha*=smoothstep(.13,.41,billow+.21*m.r-.49*smoothstep(.53,1.,age)+.32*cap);
 alpha*=(1.-smoothstep(.9,1.,u))*(1.-smoothstep(.51,1.,edge-.83*rag));
 // Light travels through more water on the rear slope. Fade it out
 // where it joins the crown and once the water spreads into the film.
 if(st.x<0.){
   water*=vec3(.39,.59,.82);
   alpha*=(1.-smoothstep(.59,.75,u))*(1.-smoothstep(.56,.87,age));
 }
 paint(water,cue.x*cover()*alpha,.092);
}`

const vertex = /*glsl*/ `
uniform float clock;
varying vec2 st;
varying vec3 cue;
varying vec3 posVS;
#ifdef SURGE
${breakerVertex}
#endif
#ifndef USE_INSTANCING
uniform vec3 brush;
#endif
void main(){
 st=uv;
 vec3 p=position;
 #ifdef USE_INSTANCING
 cue=instanceColor;
 #ifdef SURGE
 p=breakWave(cue.y,cue.z);
 #endif
 #ifdef COUNTER
 if(cue.z>10.){
   float u=uv.x*2.-1.;
   float lip=uv.y-.5;
   float bank=sign(cue.z-11.);
   p.y+=bank*(.083*u*u+.047*sin(7.*u)*lip);
   p.z+=.34*u*u+.34*sin(u*3.14+clock*2.)*lip;
 }
 #endif
 p=(instanceMatrix*vec4(p,1.)).xyz;
 #else
 cue=brush;
 #endif
 posVS=(modelViewMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*vec4(posVS,1.);
}`

export function wake(root, pipe, rig, clock) {
  const brush = { value: new V() }
  const batches = []
  function surface(name, shader, order, limit) {
    const src = rig.library.getObjectByName(name)
    // The library can be reused on a renderer restart. Only the foil's
    // positions change at runtime. The other buffers are read-only.
    const geo = new T.BufferGeometry().setIndex(src.geometry.index)
    const { position, uv } = src.geometry.attributes
    geo.setAttribute('position', name === 'Foil' ? position.clone() : position)
    geo.setAttribute('uv', uv)
    if (name === 'Breaker') {
      // Per-instance timing, no per-copy morph texture or AnimationMixer.
      const morph = src.geometry.morphAttributes.position
      geo.setAttribute('gather', morph[src.morphTargetDictionary.Gather])
      geo.setAttribute('barrel', morph[src.morphTargetDictionary.Barrel])
      geo.setAttribute('impact', morph[src.morphTargetDictionary.Impact])
      geo.setAttribute('runout', morph[src.morphTargetDictionary.Runout])
    }
    const mesh = wash(
      root,
      pipe,
      pipe.staffAtlas,
      name,
      order,
      geo,
      shader,
      { clock, plate: pipe.sceneColor, brush },
      vertex,
      limit,
    )
    if (name === 'Breaker') mesh.material.defines.SURGE = 1
    if (limit) {
      mesh.count = 0
      mesh.setColorAt(0, new T.Color())
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      batches.push(mesh)
    }
    return mesh
  }
  const foil = surface('Foil', sweep, 54, 0)
  const cuts = surface('Rift', fissure, 56, 14)
  cuts.material.defines.COUNTER = 1
  const pinion = surface('Plume', vane, 48, pipe.touch ? 25 : 48)
  const waves = surface('Breaker', ocean, 45, pipe.touch ? 5 : 8)
  const foam = spray(root, pipe, waves.geometry)
  const color = new T.Color(),
    m = new T.Matrix4(),
    x = new V(),
    y = new V(),
    z = new V()
  const scale = new V()
  const pivot = new V()
  function put(mesh, at, opacity, tint, key) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    mesh.setMatrixAt(mesh.count, m.makeBasis(x, y, z).scale(scale).setPosition(at))
    mesh.setColorAt(mesh.count++, color.setRGB(opacity, tint, key))
  }
  function ray(a, b, width, dye, alpha, key = 0, counter = false) {
    // Encode the two counter cuts in a reserved band of the instance
    // seed, so both slopes can deform inside the existing Rift draw.
    if (counter) key += 10
    if (alpha < 0.006) return
    const dist = x.subVectors(b, a).length()
    if (dist < 0.02) return
    x.multiplyScalar(1 / dist)
    // The two bevels stay legible even if the line points at the eye.
    z.copy(pipe.spearCamera.position)
      .sub(a)
      .addScaledVector(x, -dist * 0.5)
    if (y.crossVectors(z, x).lengthSq() < 1e-6) return
    y.normalize().applyAxisAngle(x, 0.19 * sin(key * 3.1))
    z.crossVectors(x, y)
    scale.set(dist / 3.6, width * 1.68, width * 1.54)
    put(cuts, a, alpha, dye, key)
  }
  function plume(a, b, across, width, roll, dye, alpha, key) {
    if (alpha < 0.006 || width < 0.006) return
    const dist = x.subVectors(b, a).length()
    if (dist < 0.035) return
    x.multiplyScalar(1 / dist)
    if (z.crossVectors(x, across).lengthSq() < 1e-6) return
    z.normalize().applyAxisAngle(x, roll)
    y.crossVectors(z, x)
    scale.set(dist / 2.95, width, width * 0.93)
    put(pinion, a, alpha, dye, key)
  }
  function crest(at, axis, lateral, angle, age, reach, height, span, key, strength = 1) {
    if (age <= 0 || age >= 1) return
    const alpha = s(0, 0.061, age) * (1 - s(0.54, 1, age)) * strength
    x.copy(axis).multiplyScalar(cos(angle)).addScaledVector(lateral, sin(angle))
    y.set(0, 1, 0)
    z.crossVectors(x, y)
    pivot.copy(at)
    pivot.y -= 1.03
    scale.set(reach / 2.66, height / 3.63, span / 3.8)
    if (waves.count >= waves.instanceMatrix.count) return
    put(waves, pivot, alpha, age, key)
    foam.release(m, x, z, age, reach, height, span, key, strength)
  }

  const tip = history(),
    heel = history()
  const geo = foil.geometry,
    uv = geo.attributes.uv,
    pos = geo.attributes.position
  const radial = new Float32Array(pos.count),
    bank = new Float32Array(pos.count)
  // One station per longitudinal row of the Blender foil. Index by Flow.u,
  // independent of any vertex reordering in the glTF exporter.
  const n = 64
  const row = new Uint8Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i)
    row[i] = Math.round(u * n)
    radial[i] = pos.getY(i) - 2.9 * u * (1 - u)
    bank[i] = pos.getZ(i)
  }
  pos.setUsage(T.DynamicDrawUsage)
  const path = () => Array.from({ length: n + 1 }, () => new V())
  const spine = path(),
    axis = path(),
    keel = path(),
    smooth = path()
  function trace(t) {
    heel.push(t, rig.gem)
    return tip.push(t, rig.tip)
  }
  function swipe(start, end, strength, warm, heat, size) {
    if (strength < 0.008 || end - start < 0.006) return
    let dist = 0
    for (let j = 0; j <= n; j++) {
      const time = end - (end - start) * (j / n)
      tip.at(time, spine[j])
      heel.at(time, pivot)
      axis[j].subVectors(spine[j], pivot).normalize()
      if (j) dist += spine[j - 1].distanceTo(spine[j])
    }
    if (dist < 0.066) return
    for (let j = 0; j <= n; j++) {
      // Ease the wrist reversal without moving either endpoint. Do not
      // recompute the radial direction by projecting against the tangent.
      const d = min(j, n - j, 8)
      smooth[j]
        .copy(spine[j])
        .multiplyScalar(0.28)
        .addScaledVector(spine[j - d], 0.135)
        .addScaledVector(spine[j + d], 0.135)
        .addScaledVector(spine[j - (d >> 1)], 0.225)
        .addScaledVector(spine[j + (d >> 1)], 0.225)
      x.subVectors(spine[min(n, j + 2)], spine[max(0, j - 2)])
      z.crossVectors(x, axis[j]).normalize()
      if (j && z.dot(keel[j - 1]) < 0) z.negate()
      keel[j].copy(z)
    }
    const wide = size * (0.32 + 0.68 * s(0.25, 1.6, dist))
    for (let i = 0; i < pos.count; i++) {
      const j = row[i]
      pivot
        .copy(smooth[j])
        .addScaledVector(axis[j], wide * radial[i])
        .addScaledVector(keel[j], wide * bank[i])
      pos.setXYZ(i, pivot.x, pivot.y, pivot.z)
    }
    pos.needsUpdate = true
    brush.value.set(strength * s(0.066, 0.51, dist), warm, heat)
    foil.visible = true
    foam.skim(smooth, axis, brush.value.x, wide)
  }
  return {
    ray,
    plume,
    crest,
    trace,
    tipAt: tip.at,
    swipe,
    forget() {
      tip.reset()
      heel.reset()
    },
    clear() {
      foil.visible = false
      foam.clear()
      for (const mesh of batches) {
        mesh.visible = false
        mesh.count = 0
      }
    },
    draw() {
      foam.draw()
      for (const mesh of batches) {
        mesh.visible = mesh.count > 0
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
      }
    },
  }
}
