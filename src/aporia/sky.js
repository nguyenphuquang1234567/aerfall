import * as T from 'three'
import { smooth } from '../combat.js'
import { makeAtlas } from './ink.js'

// Enlarge the apparition for a ranged cast. Keep the optical and physical
// portions locked to the same centre and radius, even at the arena rim.
export const back = 1.46
export const spanAt = (d) => Math.min(1.89, 1 + 0.084 * Math.max(0, d - 4.85))
export const heightAt = (span) => 5.03 + 3.47 * (span - 1)
export const radiusAt = (t, span) =>
  span * 1.72 * smooth(1.16, 2.03, t) * (1 + 0.09 * smooth(2.28, 3.08, t)) * (1 - smooth(3.68, 4.012, t))

// World anchor shared by the bent light, sculpted lids and debris. The lens
// distorts only the distant opaque layer. The actors and UI keep their edges.
export function makeSky(touch) {
  const atlas = { value: makeAtlas(touch ? 192 : 256) }
  const lens = { value: new T.Vector4() },
    strike = { value: new T.Vector4() },
    witness = { value: new T.Vector4() }
  const axes = { value: new T.Matrix3() }
  const v = new T.Vector3()
  return {
    atlas,
    uniforms: { apAtlas: atlas, apLens: lens, apWitness: witness, apAxes: axes, apStrike: strike },
    update(g, camera, reduced) {
      const a = g.action
      const t = a?.staff && a.id === 'r' ? a.t : 0
      const fade = smooth(0.149, 0.79, t) * (1 - smooth(4.58, 5.43, t))
      const align = a?.staff && g.moves[a.id].align
      const light = align
        ? smooth(0.029, 0.32, a.t) * (1 - smooth(g.moves[a.id].cancel - 0.1, g.moves[a.id].length, a.t))
        : 0
      witness.value.set(t, fade, light, reduced ? 0 : touch ? 0.38 : 1)
      strike.value.w = 0
      if (fade || light) {
        const kind = t ? 4 : a.id === 'f' ? 3 : a.id === 'e' ? 2 : 1
        const end = g.moves[a.id].hit.at(-1)
        const last = 1 << (g.moves[a.id].hit.length - 1)
        v.set(0, kind === 2 ? 1.53 : 1.15, 0).project(camera)
        if (
          (a.t < end || a.confirmed & last) &&
          v.z > -1 &&
          v.z < 1 &&
          Math.abs(v.x) < 1.14 &&
          Math.abs(v.y) < 1.14
        )
          strike.value.set(0.5 + 0.5 * v.x, 0.5 + 0.5 * v.y, a.t - end, kind)
      }
      if (!fade) return
      axes.value.setFromMatrix4(camera.matrixWorld)
      const span = spanAt(g.distance)
      v.set(Math.sin(a.dir) * back, heightAt(span), Math.cos(a.dir) * back).applyMatrix4(
        camera.matrixWorldInverse,
      )
      const depth = -v.z
      v.applyMatrix4(camera.projectionMatrix)
      lens.value.set(
        (v.x + 1) * 0.5,
        (v.y + 1) * 0.5,
        depth > 0
          ? (0.5 * radiusAt(t, span) * camera.projectionMatrix.elements[5]) / Math.max(0.1, depth)
          : 0,
        depth,
      )
    },
    dispose() {
      atlas.value.dispose()
    },
  }
}

export const skyGLSL = /* glsl */ `
uniform vec4 apWitness,apLens,apStrike;
uniform mat3 apAxes;
uniform sampler2D apAtlas;
const vec3 apGold=vec3(1.44,.46,.067);
const vec3 apBlue=vec3(.058,.37,1.48);
float dustHash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float thread(float d,float k){return exp(-abs(d)*k);}
vec3 nightDust(vec2 p,float k,float sparse) {
  vec2 cell=floor(p*k);
  float h=dustHash(cell);
  vec2 f=fract(p*k)-.5+.61*(vec2(dustHash(cell+.13),dustHash(cell+9.))-.5);
  float star=exp(-dot(f,f)*(89.+61.*h));
  float streak=thread(f.x,91.)*thread(f.y,11.)+thread(f.y,90.)*thread(f.x,12.);
  return step(sparse,h)*(star+step(.992,h)*streak)*mix(vec3(.35,.61,1.),vec3(1.4,.79,.34),dustHash(cell-6.5));
}
vec3 heavens(vec2 p,float t) {
  vec2 pos=p+vec2(t*.009,-.027*t);
  vec2 neb=texture2D(apAtlas,pos*.56).rg;
  vec2 q=pos+vec2(neb.g,neb.r)*.148;
  float n=texture2D(apAtlas,q*1.47).r+.41*texture2D(apAtlas,q*4.9).g;
  float d=p.y+.24*p.x-.17*sin(3.9*p.x+neb.r*2.1)-n*.21+.039;
  vec3 gas=mix(vec3(.18,.019,.136),vec3(.011,.129,.41),smoothstep(-.54,.53,p.x+.4*neb.r));
  vec3 c=vec3(.0018,.0021,.014)+gas*thread(d,5.2)*(.36+.59*n);
  c+=vec3(.073,.102,.23)*thread(d+.12,11.)*smoothstep(.58,1.19,n);
  c+=nightDust(p,75.,.83)*.74+nightDust(p+4.3,37.,.968)*1.44;
  return c;
}
// Thin disc seen nearly edge-on. Two images of the far side bracket the
// shadow. Varying flow, density and colour give the two limbs different speeds.
vec3 discLight(float d,float u,float side,float stretch,float t) {
  float r=abs(d);
  float along=u+t*(.41+.12*side)/(1.+2.1*r);
  vec2 uv=vec2(along*.47,d*stretch);
  vec2 n=texture2D(apAtlas,uv).rg;
  float fine=texture2D(apAtlas,uv*vec2(.56,2.47)+vec2(-t*.72,n.r*.14)).g;
  float filament=n.g*.65+fine*.35;
  float edge=r*(.91+.44*(n.r-.5));
  float glow=exp(-3.3*edge)*.34+thread(edge,13.)*(.63+filament);
  float stream=thread(edge,6.)*smoothstep(.37,.74,filament)*2.24;
  vec3 color=mix(vec3(.067,.29,1.12),vec3(1.41,.24,.045),smoothstep(-1.7,.92,side));
  color=mix(color,vec3(1.71,.82,.21),.77*thread(edge,4.));
  color*=glow+stream;
  color+=vec3(2.35,1.72,.95)*thread(edge,58.);
  return color;
}
vec3 pupil(vec2 p,float t) {
  float angle=atan(p.y,p.x+.00001);
  float r=length(p);
  float poke=smoothstep(2.83,3.155,t);
  vec2 n=texture2D(apAtlas,vec2(r*.73+t*.042,angle*1.11408+.036*sin(r*16.))).rg;
  float fiber=.42*sin(135.*angle+n.r*9.)+.42*cos(angle*78.+r*4.)+n.g;
  float fringe=abs(r-.81+.052*fiber);
  float edge=thread(fringe,11.);
  float lid=.42+.36*sin(angle-1.57);
  vec3 iris=mix(apBlue*.39,apGold*1.1,clamp(.27+lid*.88+.35*edge,0.,1.));
  iris*=.12+.27*fiber+.74*edge+.21*n.r;
  iris*=.37+.67*smoothstep(.15,.61,r);
  iris+=vec3(.06,.47,1.)*thread(r-.53+.037*fiber,42.)*smoothstep(-.4,.27,p.x);
  iris+=vec3(2.,.87,.27)*thread(fringe,57.);
  iris+=vec3(1.3,.76,.31)*thread(r-.91,94.);
  // A contracting vertical slit. A second glint remains inside the dark.
  float aperture=.36-.217*poke;
  float slit=abs(p.x)-aperture*(1.-p.y*p.y*1.72);
  vec3 black=vec3(.002,.001,.009)+.044*apBlue*thread(slit,24.);
  vec3 col=mix(black,iris,smoothstep(-.019,.024,slit))* (1.-smoothstep(.77,.98,r));
  col+=vec3(1.78,.57,.042)*thread(slit,52.)*(1.-smoothstep(.62,.84,r));
  vec2 rel=p-vec2(-.27,.33);
  col+=vec3(1.31,1.72,2.1)*thread(length(rel),19.);
  col+=vec3(.4,1.24,2.)*thread(p.y,120.)*thread(p.x,13.)*poke;
  col+=vec3(.68,1.71,2.)*thread(p.x,117.)*thread(p.y,9.)*poke;
  return col;
}
// Cut the distant sky into rays around the actual contact point. This lives
// in the opaque copy so it can't desaturate the foreground ribbons or HUD.
vec3 aftershock(vec3 col,float depth,float ink){
  float a=apStrike.z;
  float kind=apStrike.w;
  if(kind<.5 || a<-.114 || a>.66) return col;
  vec2 p=(v-apStrike.xy)*vec2(size.x/max(1.,size.y),1.);
  float r=length(p);
  float farSide=smoothstep(3.8,12.,depth);
  float aim=smoothstep(-.114,-.057,a)*(1.-smoothstep(-.035,.0,a));
  float hit=smoothstep(-.01,.002,a)*(1.-smoothstep(.021,.14,a));
  float spread=smoothstep(-.008,.028,a)*(1.-smoothstep(.071,.61,a));
  float shock=apWitness.w;
  float local=1.-smoothstep(.04,.66,r);
  col*=1.-shock*aim*(.36+.33*farSide)*local;
  if(a<-.01) return col;
  vec3 color=kind>3.5 ? mix(vec3(.37,.18,1.),apGold,smoothstep(-.32,.09,p.x)) :
    kind>2.5 ? mix(vec3(.019,.47,1.41),vec3(1.47,.03,.19),smoothstep(-.17,.13,p.x+p.y*.47)) :
    kind>1.5 ? vec3(.045,1.04,.77) : apBlue;
  float strength=kind>3.5 ? 1. : kind>2.5 ? .82 : .46;
  float raw=atan(p.y,p.x+.00001)*.159155;
  float rays=texture2D(apAtlas,vec2(r*.21-a*.63,raw*4.)).g;
  float streak=texture2D(apAtlas,vec2(r*.52-a*1.1,raw*9.)).g;
  float cuts=smoothstep(.59,.68,rays*.68+streak*.32);
  float front=1.-smoothstep(.09,.67,r-.15-1.63*a);
  float halo=thread(p.y+.063*p.x,37.)+.18*thread(p.y-.52*p.x,22.);
  float corona=thread(r-.02,5.)*(.27+cuts*2.2)+halo*.67;
  vec3 inked=vec3(.001,.002,.012)+color*(.051+.19*streak)*rays;
  inked+=(color+.3)*(.31*cuts+.44*halo)*front;
  col=mix(col,inked,strength*hit*shock*(.94*farSide+.23*(1.-farSide)));
  col+=color*spread*strength*(.24+.76*farSide)*(corona+.28*cuts*front);
  col+=ink*(color+.16)*strength*(.34*spread+.63*hit*shock);
  return col;
}
vec3 witnessSky(vec3 original,float depth,float ink) {
  float t=apWitness.x;
  float fade=apWitness.y;
  if(apWitness.z>.001) {
    float away=smoothstep(3.,11.,depth);
    float pulse=smoothstep(-.26,-.03,apStrike.z)*(1.-smoothstep(.1,.43,apStrike.z));
    original*=mix(vec3(1.),vec3(.23,.245,.48),apWitness.z*(.24+.67*away+.08*pulse));
    original=aftershock(original,depth,ink);
  }
  if(fade<.001)return original;
  vec2 aspect=vec2(size.x/max(1.,size.y),1.);
  vec2 offset=(v-apLens.xy)*aspect;
  float rad=apLens.z;
  vec2 p=(v-.5)*aspect;
  float z=length(offset);
  float d=rad/max(.001,z);
  vec2 bent=p-offset*min(3.,d*d)*apWitness.w;
  vec3 ray=apAxes*normalize(vec3(bent,-.91)+vec3(1e-5));
  vec2 coords=bent+vec2(.245*ray.x,.19*ray.y);
  vec3 sky=heavens(coords,t);
  // The camera cuts at 1.12. Change the sky's depth range on that exact
  // frame to avoid painting over the caster as the reverse shot ends.
  float open=max(step(1.12,t),1.-step(.001,apWitness.w));
  float nearSky=max(5.8,apLens.w-4.8);
  float rear=smoothstep(mix(2.24,nearSky,open),mix(4.,nearSky+8.,open),depth);
  float foreground=1.-smoothstep(1.32,2.48,depth);
  vec3 c=original*mix(vec3(.28,.23,.53),vec3(1.53,1.27,1.14),foreground);
  c+=ink*vec3(.12,.15,.4)*.68;
  vec3 horizon=sky;
  float occ=0.;
  if(rad>.0002) {
    vec2 q=offset/max(.0002,rad);
    float angle=.18-.235*smoothstep(1.21,3.63,t);
    q=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
    float r=length(q);
    float phase=atan(q.y,q.x+.00001);
    float look=smoothstep(2.48,3.15,t)*(1.-smoothstep(3.62,3.9,t));
    float event=1.-smoothstep(.991,1.006,r);
    vec3 light=discLight(r-1.136+.063*q.y,cos(phase)*1.25,q.x,1.1,t);
    light*=.17+.96*smoothstep(.08,.82,abs(q.y));
    float glow=thread(r-1.,28.);
    horizon+=(light+vec3(1.94,1.17,.5)*glow)*(1.-.61*look);
    horizon=mix(horizon,vec3(.0006,.0004,.003),event);
    if(look>.001 && r<1.) {
      float eyelid=look*(1.-.41*q.x*q.x);
      float opening=1.-smoothstep(eyelid-.067,eyelid+.006,abs(q.y));
      horizon=mix(horizon,pupil(q,t),opening*event);
    }
    float front=q.y+.127*cos(min(1.,abs(q.x)*.67)*1.57)-.046*q.x;
    float wings=1.-smoothstep(2.43,5.36,abs(q.x));
    float dim=1.-look*(1.-smoothstep(.84,1.36,abs(q.x)));
    vec3 stream=discLight(front,q.x*.52,q.x,1.7,t)*wings*dim;
    horizon+=stream*(1.-look*.68);
    horizon+=vec3(2.8,1.91,1.23)*thread(r-.993,136.);
    occ=max(1.-smoothstep(1.29,1.83,r),wings*thread(front,2.33));
    occ*=smoothstep(apLens.w-2.36,apLens.w-.71,depth);
    horizon+=vec3(.46,.17,.028)*thread(abs(q.y),14.)*thread(r-1.35,1.3);
  }
  float dip=smoothstep(3.84,3.987,t)*(1.-smoothstep(4.065,4.09,t));
  vec3 backdrop=mix(c,horizon,max(occ,rear));
  backdrop*=1.-dip*.79*apWitness.w;
  backdrop=aftershock(backdrop,depth,ink);
  return mix(original,clamp(backdrop,0.,5.6),fade);
}
`
