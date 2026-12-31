// A thin square of silver under the blade splits into three successive
// images. On the return, the mirrored surface opens above the target.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

const facets = /*glsl*/ `
varying vec2 st;
varying vec3 cue;
void main(){
  st=uv*2.-1.;
  cue=instanceColor;
  vec3 p=position;
  p.z+=.061*cue.y*(1.-dot(st,st));
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
}`
const silver = /*glsl*/ `
varying vec3 cue;
uniform sampler2D plate;
void main(){
  float r=max(abs(st.x),abs(st.y));
  float edge=line(r-.968,.013)+.43*line(r-.891,.005);
  float fold=line(abs(st.x)-abs(st.y),.003);
  float point=exp(-17.*abs(abs(st.x)-abs(st.y)))*smoothstep(.38,1.,r);
  vec2 uv=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec2 normal=abs(st.x)>abs(st.y)?vec2(sign(st.x),.0):vec2(.0,sign(st.y));
  vec3 scene=texture2D(plate,clamp(uv+.047*normal,.001,.999)).rgb;
  float gleam=exp(-12.*abs(st.x+.76*st.y+cue.z));
  vec3 cold=vec3(.009,.49,2.55);
  vec3 color=scene*vec3(.07,.24,.57)+cold*(.17+.64*gleam)+vec3(.12,1.42,2.46)*cue.y;
  color+=vec3(.93,2.84,3.82)*(edge+.57*point+.21*fold);
  float opacity=.051+.4*cue.y+.19*gleam+.14*point;
  float lane=abs(abs(st.x)-abs(st.y));
  float split=line(lane-.122,.008)+line(lane-.17,.004);
  float shards=smoothstep(.6,.9,r)*smoothstep(.3,.6,lane);
  color+=vec3(.05,.47,1.19)*(.27*split+.51*fold+shards);
  float alpha=cue.x*(edge+.23*point+.09*fold+.23*split+shards*.29+opacity);
  paint(color,alpha,.022);
}`

// Two ranks of curved panels per mesh. The vertex shader folds each
// grid independently, retaining the same hinge and key over its lifetime.
function panels(compact, seed, ranks) {
  const pos = [],
    uv = [],
    idx = []
  const rows = compact ? 15 : 26,
    cols = compact ? 6 : 10
  for (let layer = 0; layer < 2; layer++) {
    const count = ranks[layer]
    for (let k = 0; k < count; k++) {
      const key = seed[6440 + 23 * layer + k]
      const base = ((k + 0.13 * key + layer * 0.27) * Math.PI * 2) / count
      for (let i = 0; i <= rows; i++)
        for (let j = 0; j <= cols; j++) {
          const n = pos.length / 3
          pos.push(base, key, layer)
          uv.push(i / rows, j / cols)
          if (i && j) idx.push(n - cols - 2, n - cols - 1, n, n, n - 1, n - cols - 2)
        }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  return geo
}

const unfurl = /*glsl*/ `
uniform float clock, vigor;
varying vec2 st;
varying vec3 cue, posVS, world;
void main(){
  float d=clock*60.-229.;
  float u=uv.x, v=uv.y*2.-1.;
  float key=position.y, lower=position.z;
  float time=d-2.3*key-1.9*lower;
  float lift=1.-pow(max(.0001,1.-smoothstep(-.17,6.8,d)),3.);
  float fan=1.-pow(max(.0001,1.-smoothstep(.52,12.7,time)),3.);
  float peel=smoothstep(13.+4.*key,36.,d);
  float pleat=abs(v-.22*sin(4.*u+key));
  float tip=1.-smoothstep(.76,1.,u);
  float lobe=sin(3.14159*u);
  float dart=1.-.24*pleat+.1*v*(1.-lower);
  float span=(2.77+1.72*key-1.18*lower)*vigor;
  float r=.06+fan*(.14+span*u*dart)+peel*(.34+1.15*key);
  float az=position.x+(.47-.69*lower)*fan*u+.129*peel;
  az+=v*(.24+.065*lower)*(.37*tip+.74*lobe+.022);
  float h=lift*(3.64-.32*lower)+.74*peel+.12*(key-.5);
  h+=fan*(.24*u+.119*sin(5.6*u+key*2.)+.13*v+.16*pleat-.19*lobe);
  h+=.32*(1.-fan)*lift+.21*peel*sin(position.x*4.);
  world=vec3(r*cos(az),h,r*sin(az));
  st=vec2(u,v);
  cue=vec3(key,lower,fan);
  posVS=(viewMatrix*vec4(world,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`

const canopy = /*glsl*/ `
uniform float clock;
uniform sampler2D plate;
varying vec3 cue, posVS, world;
void main(){
  float d=clock*60.-229.;
  float u=st.x,v=st.y,key=cue.x;
  float life=cue.z*(1.-smoothstep(19.+key*6.,36.+key*3.,d));
  vec3 N=cross(dFdx(posVS),dFdy(posVS));
  N/=max(1.e-7,length(N));
  vec2 scr=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec3 mirror=texture2D(plate,clamp(vec2(scr.x,1.-scr.y)+N.xy*.18,.002,.998)).rgb;
  // Bright seams ride along the bent crease, then separate as the
  // middle darkens. Different rates of flow on either side of the ridge.
  vec2 coord=vec2(.57*u-.016*d+key,.143*v+.26*key);
  vec2 wind=texture2D(atlas,coord).ba-.5;
  vec2 n=texture2D(atlas,coord*vec2(1.3,2.1)+.16*wind).rg;
  vec2 frost=texture2D(atlas,world.xz*.52+.13*wind-.023*d).rg;
  float ridge=v-.22*sin(4.*u+key);
  float path=v+.47*sin(6.1*u+key+1.12*wind.x)+.43*(n.y-.5);
  float gloss=exp(-11.*abs(.49-abs(N.z)+.24*wind.x));
  float streak=exp(-8.*abs(path))+.37*line(path-.18,.019);
  float edge=line(abs(v)-.946,.014)+.32*line(abs(v)-.846,.01);
  float veins=line(ridge,.018)+.63*line(path+.17,.011);
  float leading=exp(-27.*abs(u-.98))+.6*line(u-.96,.005);
  float flash=1.-smoothstep(6.,17.,d);
  float root=exp(-6.2*u);
  float fire=exp(-8.*abs(u-.109*d+.77+.19*key-.06*v));
  float lace=1.-smoothstep(.01,.089,abs(frost.g-.48+.19*wind.x));
  float scatter=.51*n.r+.24*n.g+.25*frost.r;
  float gleam=smoothstep(.24,.74,scatter+.31*gloss);
  float chip=smoothstep(.19,.54,scatter+.29*root-.27*smoothstep(15.,33.,d));
  float hue=clamp(.28+.45*sin(key*37.+4.*u-.167*d)+.59*wind.x+.23*gloss,0.,1.);
  // A second reflection chases the first out to the tips. Leave an
  // indigo face below the lip so the bright facets stay distinct.
  float chase=exp(-15.*abs(u-.081*(d-9.)+.13*key-.066*v));
  float bank=smoothstep(-.12,.16,ridge);
  float flare=flash+.69*fire+.35*chase;
  vec3 blue=mix(vec3(.065,.006,.86),vec3(.003,.49,2.1),hue);
  vec3 rim=mix(vec3(.006,1.87,3.29),vec3(.71,.16,2.82),step(.62,key));
  vec3 col=blue*(.17+.73*gleam+.63*flare)*(.33+scatter)*(.27+.87*bank);
  col+=mirror*vec3(.034,.13,.38)*(.29+gloss);
  col+=rim*(.64*edge+.42*streak+.51*leading+.33*gloss+.17*lace*gleam+.44*chase);
  col+=vec3(1.57,2.27,2.68)*(.29*veins+.41*edge*gleam+.13*fire);
  col+=vec3(3.39,1.97,.74)*(root*(.57+flare)+.47*fire*veins+.51*leading*chase);
  float alpha=life*chip*(.53+.33*gleam+.24*streak+.6*edge+.3*veins+.21*lace+.29*root+.33*chase);
  paint(col,alpha,.079);
}`

// The upright panels twist in opposite directions. The inner folds rush
// up the blade, then the outer ones shear away at chest height. The hems
// continue drifting while the mirror above has already disappeared.
const surge = /*glsl*/ `
uniform float clock,vigor;
varying vec2 st;
varying vec3 cue,posVS;
void main(){
  float d=clock*60.-229.;
  float u=uv.x,v=uv.y*2.-1.;
  float key=position.y, outer=position.z, side=1.-2.*outer;
  float time=d-key*2.1-1.3*outer;
  float open=1.-pow(max(.0001,1.-smoothstep(-.57,7.1,time)),3.);
  float spring=smoothstep(1.,9.,time)-smoothstep(11.,25.,time);
  float release=smoothstep(17.+6.*key,51.,d);
  float rise=smoothstep(-1.,4.,time);
  float drift=1.-exp(-.047*max(time,0.));
  float lobe=sin(3.14159*u);
  float fold=abs(v-.31*sin(11.*u+.071*d+3.*key));
  float bend=.13*sin(9.7*u+position.x+.083*d)+.088*abs(sin(13.*u+key-.16*d));
  float throat=.31+.41*outer+.14*key+.23*spring+.24*lobe;
  float radius=.042+rise*vigor*(throat+.22*u+.16*fold+bend+.36*release);
  float az=position.x+side*(2.18*u-2.26*drift+.34*sin(4.9*u+key*3.))
    +v*(.58-.17*outer+.16*key)*(.22+.78*lobe);
  float h=open*(u*(3.75-.9*outer*key)+.39*outer*key-.13+.26*v*side
    +.47*lobe*(key-.49)+.25*fold)+release*(.16+.71*key);
  vec3 local=vec3(cos(az)*radius,h,sin(az)*radius);
  st=vec2(u,v);
  cue=vec3(key,outer,open);
  posVS=(modelViewMatrix*vec4(local,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const spray = /*glsl*/ `
uniform sampler2D plate;
uniform vec3 heroView;
uniform float clock,vigor;
varying vec3 cue,posVS;
void main(){
  float d=clock*60.-229., u=st.x, v=st.y;
  float key=cue.x, outer=cue.y;
  float drop=smoothstep(21.+6.*key,43.+12.*key,d);
  float life=cue.z*(1.-drop);
  float rush=1.-smoothstep(6.,19.,d);
  vec3 N=cross(dFdx(posVS),dFdy(posVS));
  N/=max(1.e-7,length(N));
  vec2 scr=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec2 uv=vec2(.63*u-.016*d+key,.32*v+.47*key);
  vec2 turn=texture2D(atlas,uv).ba-.5;
  vec2 grain=texture2D(atlas,uv*vec2(2.7,1.18)+turn*.35-.013*d).rg;
  vec3 scene=texture2D(plate,clamp(scr+.064*N.xy+.019*turn,.002,.998)).rgb;
  float fold=v-.31*sin(11.*u+.071*d+3.*key);
  float tide=v+.55*sin(8.*u+key*6.-d*.072)+.72*turn.y;
  float pearl=exp(-11.*abs(.49-abs(N.z)+.13*turn.x));
  float seam=exp(-15.*abs(fold))+.69*line(abs(v)-.946,.015);
  float lip=exp(-13.*abs(tide))+.61*line(tide+.11,.014);
  float cut=smoothstep(.15,.61,.73*grain.x+.27*grain.y+.31*turn.x+.08*pearl-.36*drop);
  float fray=abs(2.*u-1.)+.27*abs(v)-.23*turn.y;
  float tear=1.-smoothstep(.72,1.07,fray+.21*drop);
  float mist=exp(-2.7*abs(tide))*(.39+.61*grain.y);
  float spark=exp(-17.*abs(.92*u-.076*d+.23*turn.x+.26*key+.19));
  float edge=.43*seam+.37*lip+.16*pearl;
  vec3 blue=mix(vec3(.041,.009,.81),vec3(.001,.34,1.68),grain.x);
  vec3 tint=mix(vec3(.002,1.56,2.78),vec3(.31,.088,2.39),smoothstep(.26,.76,key));
  vec3 col=scene*vec3(.051,.14,.48)+blue*(.34+.45*mist+.49*rush);
  col+=tint*(.96*edge+.31*mist+.77*spark);
  col+=vec3(1.38,2.38,2.75)*(.19*lip+.21*seam+.47*spark);
  // Only the inner folds pick up the yellow-white flare at each joint.
  float flight=exp(-15.*abs(u-.059*d+.19*key));
  col+=vec3(3.17,1.79,.52)*flight*(1.-outer)*(.48+edge);
  float alpha=life*tear*cut*(.105+.25*mist+.46*edge+.04*rush+.36*spark);
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float cover=1.-.94*(1.-smoothstep(.18,.8,length(gap*vec2(1.,.6))))*smoothstep(-.18,.24,posVS.z-heroView.z);
  paint(col,alpha*cover*min(1.04,vigor),.082);
}`

export function reflection(root, pipe, seed, clock, vigor) {
  const plate = pipe.sceneColor
  const sky = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Inverted mirror',
    49,
    panels(pipe.touch, seed, [14, 9]),
    canopy,
    { clock, vigor, plate },
    unfurl,
  )
  const column = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Upwelling',
    48,
    panels(pipe.touch, seed, pipe.touch ? [4, 5] : [6, 7]),
    spray,
    { clock, vigor, plate },
    surge,
  )
  const pane = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Falling facets',
    49,
    new T.PlaneGeometry(2, 2, 6, 6),
    silver,
    { plate },
    facets,
    3,
  )
  const matrix = new T.Matrix4(),
    tint = new T.Color(),
    x = new T.Vector3(),
    z = x.clone(),
    up = new T.Vector3(0, 1, 0),
    position = x.clone()
  pane.setColorAt(0, tint)
  pane.instanceColor.setUsage(T.DynamicDrawUsage)
  return {
    sky,
    column,
    pane,
    seal(f, across, out) {
      const d = f - 194
      if (d < -5 || d > 32) return
      const punch = s(-3, 0, d) * (1 - s(4, 12, d))
      for (let i = 0; i < 3; i++) {
        const t = d - 1.32 * i
        const rise = s(-1, 4, t)
        const alpha = i ? s(-1, 2, t) * (1 - s(4, 10, t)) : s(-5, -1, d) * (1 - s(10, 31, d))
        if (alpha < 0.001) continue
        const radius = i
          ? (0.39 + 0.31 * i) * (0.3 + 0.7 * rise)
          : (0.41 + 0.37 * punch + 0.39 * s(0, 15, d)) * (1 - 0.51 * s(15, 32, d))
        const size = radius * Math.SQRT1_2
        x.addVectors(across, out).multiplyScalar(size)
        z.subVectors(across, out).multiplyScalar(size)
        position.copy(out).multiplyScalar(0.53)
        position.y = 0.054 + (i ? rise * (0.21 + 0.8 * i) : 0)
        matrix.makeBasis(x, z, up).setPosition(position)
        pane.setMatrixAt(pane.count, matrix)
        pane.setColorAt(pane.count++, tint.setRGB(alpha, i ? 0.021 : 0.93 * punch, 0.17 * t - 1.3))
      }
    },
  }
}
