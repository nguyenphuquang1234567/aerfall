// A thin layer of displaced water underneath the cut and the two splashes.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

export const waterEnd = 304
const firstHit = 208
const reflection = -0.09

// The return stroke throws the water across the path of the first cut.
const swash = /*glsl*/ `
vec2 bankSpace(vec2 q){
  return vec2(.79*q.x+.61*q.y,.61*q.x-.79*q.y);
}
float landingTime(float along){
  return .17+.076*abs(along);
}
float landingSide(float along){
  return .25+.34*smoothstep(.35,1.94,abs(along));
}
float carry(float age){
  return age*(4.9-3.65*age);
}
`

const vertex = /*glsl*/ `
${swash}
uniform vec4 flood;
uniform vec3 centre;
uniform vec4 bearing;
uniform sampler2D atlas;
varying vec2 st;
varying vec3 point;
varying float lip;
varying vec3 crestNormal;
// Each ridge runs in from its own bank before crossing the target.
float runup(vec2 q, float seconds, float chop){
  float dt=seconds-landingTime(q.x);
  float travel=max(0.,dt);
  float d=q.y+landingSide(q.x)-carry(travel)+.55*chop;
  float edge=exp(-4.9*d*d)+.56*exp(-3.7*(d+1.02)*(d+1.02))*smoothstep(.0,.18,dt);
  return smoothstep(-.095,.08,dt)*(1.-smoothstep(.06,1.31,dt))*edge;
}
float swellHeight(vec2 p, out vec2 offsets, out float crest){
  float seconds=flood.x;
  vec2 pull=texture2D(atlas,p*.137-vec2(seconds*.04,.0)).ba-.5;
  float swell=texture2D(atlas,p*.086+pull*.11).r;
  // Receding tongue of water under the rising lip. The second wake
  // throws the film back across the cut instead of repeating the first.
  vec2 ahead=bearing.xy;
  vec2 crosswise=vec2(-ahead.y,ahead.x);
  vec2 q=vec2(dot(p,ahead),dot(p,crosswise));
  vec2 wake=q+pull*.38+.42*(swell-.5);
  float reach=bearing.z;
  float tear=.46*sin(1.17*q.x+.36*q.y+1.6*swell)+.72*(swell-.5);
  // The displaced film runs much farther along the cut than across it.
  // Eddies trail the two shoulders, and recede as the backwash crosses.
  vec2 tongue=vec2(wake.x,wake.y-.12*q.x-.36*tear);
  float firstD=length(tongue*vec2(.86,1.43))-.28*q.x*reach;
  float backD=length(wake*vec2(1.53,.96))-.28*q.y;
  float trough=.37*sin(1.61*q.x-2.74*seconds+q.y*.39)+.42*(swell-.5);
  float front=flood.z-firstD+tear*reach+trough*reach;
  float echo=flood.w-backD-tear*.77-trough;
  float first=exp(-4.7*abs(front-.17));
  float second=exp(-3.3*abs(echo-.34))*smoothstep(.0,1.3,flood.w);
  crest=(first+second)*smoothstep(.26,.81,swell+.23*trough);
  if(reach>.8 && seconds>.08){
    vec2 cut=bankSpace(q);
    float chop=tear+.32*sin(4.3*q.x+3.*pull.y-2.59*seconds);
    float wash=runup(cut,seconds,chop)+runup(vec2(cut.x,-cut.y),seconds-.60,chop);
    crest*=1.-smoothstep(.7,1.4,seconds);
    crest+=wash*(.19+1.1*swell)*(1.-smoothstep(1.73,2.94,abs(cut.x)));
  }
  float chop=.026*sin(8.*front+pull.x*5.)+.021*cos(7.*echo+pull.y*3.);
  float h=.044+crest*.33+chop*smoothstep(-.1,1.,front)+swell*.032;
  if(reach>.8)h=mix(h,.024+.017*swell,smoothstep(.98,1.56,seconds));
  offsets=vec2(front,echo);
  return h;
}
void main(){
  vec2 p=position.xy*flood.y;
  vec2 unused;
  float crest;
  float h=swellHeight(p,st,lip);
  float dx=swellHeight(p+vec2(.08,0.),unused,crest)-swellHeight(p-vec2(.08,0.),unused,crest);
  float dz=swellHeight(p+vec2(0.,.08),unused,crest)-swellHeight(p-vec2(0.,.08),unused,crest);
  crestNormal=normalize(vec3(-dx,.16,-dz));
  point=vec3(p.x,h,p.y)+centre;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
}`
const fragment = /*glsl*/ `
${swash}
uniform vec4 flood;
uniform float opacity;
uniform vec3 centre;
uniform vec4 bearing;
uniform sampler2D plate;
varying vec3 point;
varying float lip;
varying vec3 crestNormal;
void main(){
  vec2 p=point.xz-centre.xz;
  float t=flood.x;
  vec2 current=texture2D(atlas,p*.13+vec2(-t*.06,t*.09)).ba-.5;
  vec2 seam=texture2D(atlas,vec2(p.x*.26,p.y*.53)+current*.21+t*.08).rg;
  vec2 fleck=texture2D(atlas,p*1.32+seam*.37-t*.15).rg;
  float fold=max(st.x,st.y-2.*(1.-smoothstep(.01,1.,flood.w)))+.63*(seam.r-.5)+.37*(fleck.y-.5);
  float mask=smoothstep(-.11,.36,fold);
  if(mask<=0.)discard;
  vec3 n=normalize(crestNormal+vec3(current.x,.09,current.y)*.41);
  vec3 view=normalize(cameraPosition-point+1e-5);
  vec3 refl=reflect(-view,n);
  float grazing=pow(max(.0001,1.-clamp(dot(view,n),.0,1.)),3.);
  vec2 lens=gl_FragCoord.xy/max(resolution,vec2(1.))+.042*n.xz+.013*current;
  vec3 depth=texture2D(plate,clamp(lens,.002,.998)).rgb;
  float light=texture2D(atlas,refl.xz*.27+current*.08).r;
  vec3 sky=mix(vec3(.007,.028,.148),vec3(.036,.51,.91),light*light);
  vec3 col=depth*vec3(.045,.23,.32)+sky*(.47+.73*grazing);
  float spec=pow(max(.0001,dot(refl,normalize(vec3(.26,.46,-.73)))),44.);
  float broken=seam.g*.59+fleck.r*.41;
  float lace=1.-smoothstep(.0,.067,abs(broken-.57));
  float foam=smoothstep(.41,.78,lip*.53+broken*.59)*(.18+.82*lace);
  foam+=smoothstep(.5,.79,broken)*(1.-smoothstep(.09,.66,fold));
  vec2 axis=vec2(dot(p,bearing.xy),dot(p,vec2(-bearing.y,bearing.x)));
  float run=abs(axis.y+.3*(seam.x-.5)+.11*(fleck.r-.5));
  float pull=exp(-run*1.43)*(.35+seam.r+.52*lace);
  float rift=exp(-run*14.)*(.27+.68*fleck.g);
  float washout=smoothstep(.11,.64,broken)*smoothstep(.0,1.,fold);
  col=mix(col,col*vec3(.43,.68,.99),washout);
  col+=vec3(.081,.49,1.27)*(.19*lace+lip*.16);
  col+=vec3(.0,.83,1.12)*(.68*pull+1.83*rift)*bearing.w;
  col+=vec3(.92,1.33,1.74)*(spec*.82+foam);
  float margin=max(abs(p.x),abs(p.y))/max(.01,flood.y);
  mask*=1.-smoothstep(.81,.99,margin);
  mask*=smoothstep(.18,.63,broken+.21*lace+.35*pull+.11*fold);
  float coverage=opacity*mask*(.51+.42*foam+.23*grazing+pull*.39);
  if(bearing.z>.8){
    // The first bank drains earlier. Deep pockets and the return's
    // displaced tongue remain wet after exposed paving starts to show.
    vec2 cut=bankSpace(axis);
    float second=smoothstep(-.81,.81,cut.y);
    float drain=smoothstep(.68,1.54,t-.11*second);
    float channel=exp(-run*(.71+drain))*smoothstep(-5.,-1.6,axis.x);
    // Pull in the foam from each impact and let it recede.
    float age=clamp(t-landingTime(cut.x)-.60*second,0.,1.37);
    float travel=landingSide(cut.x)-carry(age);
    vec2 drift=vec2(.29*cut.x-.14*t,.62*(abs(cut.y)-travel));
    vec2 eddy=texture2D(atlas,drift+.23*current).rg;
    float pockets=.57*eddy.x+.19*fleck.y+.24*seam.y;
    float depthMask=.47*broken+.53*eddy.y+.21*seam.x+.13*lip+.08*min(3.,fold);
    float pool=smoothstep(.18,.52,depthMask-.45*drain);
    float brokenEdge=smoothstep(.22,.62,pockets+.16*lace+.16*lip-.24*drain);
    float froth=smoothstep(.12,.74,lip)*smoothstep(.34,.76,pockets+.11*lace);
    float frothEdge=1.-smoothstep(.0,.052,abs(pockets+.23*lip-.71));
    col*=vec3(.52,.61,.87);
    col+=vec3(.012,.83,1.34)*channel*(.36+.87*lace+.69*rift)*(1.-smoothstep(.77,1.25,t));
    col+=vec3(.33,.52,.61)*froth;
    // A broken waterline pulls back along the two original cuts.
    // The thin film behind it still reflects the sky for a few beats.
    float shore=fold-drain*(.87*flood.z+2.*(seam.x-.5)+1.5*(eddy.y-.5));
    float backwash=smoothstep(-.43,.48,shore);
    float rip=shore+.71*(fleck.g-.5)+.28*(seam.y-.5);
    float salt=exp(-2.73*abs(rip-.2))+.28*exp(-4.6*abs(rip-1.14));
    float suds=salt*smoothstep(.39,.71,pockets+.18*lace)*smoothstep(.01,.27,drain);
    float thin=smoothstep(.94,1.52,t);
    vec3 shallows=depth*vec3(.15,.42,.67)+vec3(.009,.068,.14)*(.47+grazing);
    shallows+=vec3(.52,.92,1.13)*(.32*spec+.16*lace+.32*froth);
    col=mix(col,shallows,thin);
    col+=vec3(.57,.86,1.04)*frothEdge*(.14+.56*lip+.18*drain);
    col+=vec3(.51,.83,1.04)*suds;
    coverage*=mix(.54+.67*brokenEdge,1.18,max(channel,froth))*pool*smoothstep(.006,.078,room());
    coverage*=.29+.71*backwash+.58*suds;
    paint(col,coverage,.009);
  }else paint(col,coverage,.086);
}`
export function surf(root, pipe) {
  const flood = { value: new T.Vector4() },
    centre = { value: new T.Vector3() },
    bearing = { value: new T.Vector4() },
    opacity = { value: 0 }
  const n = pipe.touch ? 60 : 112
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Spill from the mirrored sky',
    42,
    new T.PlaneGeometry(2, 2, n, n),
    fragment,
    { flood, centre, bearing, opacity, plate: pipe.sceneColor },
    vertex,
  )
  mesh.material.side = T.BackSide
  return {
    reset() {
      mesh.visible = false
    },
    update(g, f, at, forward, side) {
      mesh.visible = false
      const major = g.action?.id === 'r'
      if (!major && g.action?.id !== 'f') return
      const t = f - (major ? firstHit : 229)
      if (t <= 0) return
      const lead = major ? reflection : 1.34
      bearing.value.set(
        forward.x * Math.cos(lead) + side.x * Math.sin(lead),
        forward.z * Math.cos(lead) + side.z * Math.sin(lead),
        major ? 1 : 0.51,
        major ? 1 - s(35, 73, t) : 1 - s(4, 25, t),
      )
      centre.value.set(at.x, at.y - 1.03, at.z)
      const max = major ? 5.26 : 4.49
      const alpha = s(0, 5, t) * (1 - s(major ? 64 : 21, major ? waterEnd - firstHit : 41, t))
      if (alpha < 0.003) return
      flood.value.set(
        t / 60,
        max * 1.72,
        max * (1 - (1 - Math.min(1, t / (major ? 37 : 17))) ** 2),
        major ? max * (0.62 * s(36, 51, t) + 0.27 * s(48, 70, t)) : 0,
      )
      opacity.value = alpha * (major ? 1 : 0.7)
      mesh.visible = true
    },
  }
}
