import * as T from 'three'
import { smooth as S } from '../combat.js'
import { wash } from './sumi.js'
import { lunarSurface } from './sky.js'
import { swallows } from './swallows.js'
import { plumGrove } from './plum.js'

// A little below the equator. Duplicate the lip at the cut, then turn
// back into the solid to reveal a gold cross section when the lobes tip.
const cut = -0.244
const tilt = 0.428
function lobes(touch) {
  const n = touch ? 38 : 78,
    m = touch ? 19 : 34
  const vertices = [],
    texture = [],
    split = [],
    ix = []
  for (const side of [-1, 1]) {
    for (let i = -2; i <= m; i++) {
      const t = Math.max(i, 0) / m
      const y = cut + (side - cut) * Math.sin((t * Math.PI) / 2)
      const r = Math.sqrt(Math.max(0, 1 - y * y))
      for (let j = 0; j <= n; j++) {
        const a = Math.PI * (j / n - 0.5)
        const x = r * Math.sin(a),
          z = r * Math.cos(a)
        const k = vertices.length / 3
        vertices.push(x, y, 0.414 * z * (i === -2 ? -1 : 1))
        texture.push(x, y)
        split.push(side, i < 0 ? 1 : 0)
        if (i !== -2 && i !== 0 && j) ix.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(ix)
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(texture, 2))
  geo.setAttribute('splitSide', new T.Float32BufferAttribute(split, 2))
  return geo
}

const moonVertex = /* glsl */ `
uniform vec4 season;
attribute vec2 splitSide;
varying vec2 st;
varying vec3 slice;
void main(){
  float t=season.x,side=splitSide.x;
  float drift=clamp(t/.87,0.,1.);
  float go=season.w*season.y;
  float part=(.17*smoothstep(-.009,.097,t)+.49*(1.-(1.-drift)*(1.-drift)))*go;
  float theta=side*(part*.79+.22*drift*go);
  vec3 p=position;
  float x=p.x;
  p.y-=${cut};
  p.yz=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p.yz;
  p.y+=${cut};
  p.x-=side*part*.89;
  p.y+=side*part*.52-drift*drift*.31;
  p.z+=.21*part*(x-.3);
  st=uv;
  slice=vec3(splitSide,p.z);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const moonPaint = /* glsl */ `
${lunarSurface}
uniform vec4 season;
varying vec3 slice;
void main(){
  float t=season.x, hit=season.y;
  vec2 q=st*vec2(.37,.49);
  float grain=texture2D(atlas,q*5.9).r;
  float rough=texture2D(atlas,q).r;
  float mist=texture2D(atlas,q*vec2(1.3,.94)+vec2(.031*t,.08*rough)).g;
  float open=smoothstep(-.45,-.17,t);
  float ash=smoothstep(.007+.178*hit,.31+.67*hit,t);
  float d=abs(st.y-(${cut}));
  // Reveal along a single curving terminator, then burn from the
  // cut outwards. The sunlit rim stays thin until the shears meet.
  float reveal=length(st-vec2(2.15*open,-.16))-1.13+.055*(mist-.5);
  float melt=.34+.44*d+.42*rough+.29*mist-1.81*ash;
  float burn=min(reveal+.69*smoothstep(.8,1.,open),melt);
  float edge=1.-smoothstep(.004,.044,burn);
  float slit=1.-smoothstep(.001,.031+.019*grain,d);
  float flash=hit*(1.-smoothstep(.016,.14,t))*season.w;
  float light=hit*smoothstep(-.014,.037,t)*(1.-smoothstep(.054,.185,t));
  vec3 c=vermilion(st,atlas,light*.32*season.w);
  c=mix(c,vec3(.12,.001,.024),smoothstep(.59,.76,mist+.017*grain)*.59);
  // Thin embossed cloud banks on the face, exposed ore inside the cut.
  c+=vec3(1.4,.55,.164)*line(mist-.654,.008)*smoothstep(.41,.77,rough);
  float gold=smoothstep(-.124,.0,t)*(1.-(1.-hit)*smoothstep(.0,.082,t));
  c*=1.-.45*(1.-smoothstep(-.094,.004,t))*smoothstep(-.16,-.09,t);
  c+=vec3(2.7,1.5,.62)*(edge+.82*slit*gold);
  c+=vec3(2.4,.75,.29)*exp(-12.*d)*flash;
  if(slice.y>.5)c=mix(vec3(.21,.001,.032),vec3(4.,2.38,.81),smoothstep(-.17,.325,slice.z+.17*grain));
  float mistOut=1.-smoothstep(.27,.91,ash);
  paint(c,smoothstep(-.01,.026,burn)*min(1.,open*2.)*mistOut,.31);
}`

const auraPaint = /* glsl */ `
uniform vec4 season;
void main(){
  float t=season.x,hit=season.y;
  float phase=smoothstep(-.439,-.174,t)*(1.-smoothstep(.038,.315+.62*hit,t));
  vec2 p=(st-.5)*3.6;
  float r=length(p),a=atan(p.y,p.x+.000001)*.15915494;
  vec2 uv=vec2(r*.42-.19*t,a*3.);
  vec2 flow=texture2D(atlas,uv*.73).ba-.5;
  float k=fract(.71*t);
  float n=mix(texture2D(atlas,uv+flow*.13*k).g,texture2D(atlas,uv+flow*.13*fract(k+.5)).g,abs(2.*k-1.));
  float fringe=texture2D(atlas,uv*vec2(1.1,3.)).g;
  float d=r-1.+(.5-n)*.17;
  float sun=exp(-3.4*abs(d))*(.45+.67*fringe);
  float cut=exp(-10.*abs(p.y+.244))*hit*(1.-smoothstep(.016,.44,t));
  vec3 c=mix(vec3(.058,.001,.025),vec3(1.28,.019,.034),sun)+vec3(2.,.75,.27)*cut;
  paint(c,phase*(.74*sun+.48*cut+.38*(1.-smoothstep(.66,1.38,r)))*(1.-smoothstep(1.37,1.73,r)),.28);
}`

export function moonfall(group, pipe, atlas) {
  const garden = new T.Group()
  garden.name = 'Moonfall • winter garden'
  group.add(garden)
  const season = { value: new T.Vector4() }
  const moon = wash(
    garden,
    pipe,
    atlas,
    'Moonfall • split cinnabar',
    -2,
    lobes(pipe.touch),
    moonPaint,
    { season },
    moonVertex,
  )
  const aura = wash(
    garden,
    pipe,
    atlas,
    'Moonfall • mist',
    -3,
    new T.PlaneGeometry(3.6, 3.6),
    auraPaint,
    { season },
  )
  const grove = plumGrove(garden, pipe, atlas, season)
  const flock = swallows(garden, pipe, atlas, season)
  moon.rotation.z = aura.rotation.z = tilt
  return {
    clear() {
      garden.visible = false
    },
    draw(center, fin, t, power) {
      const hit = fin.confirmed ? 1 : 0
      garden.visible = t < (hit ? 1.6 : 0.55)
      if (!garden.visible) return
      season.value.set(t, hit, power, pipe.reduced ? 0.41 : 1)
      garden.position.copy(center)
      garden.rotation.y = fin.bank + Math.PI
      garden.scale.setScalar(0.56 + 0.43 * power)
      const enter = S(-0.437, -0.164, t)
      const radius = (2.13 + 0.73 * power) * (0.78 + 0.22 * enter)
      moon.scale.setScalar(radius)
      moon.position.set(0, 2.24 + (1 - enter) * (pipe.reduced ? 0.38 : 1.84), -2.95 - (1 - enter) * 1.22)
      aura.position.copy(moon.position)
      aura.position.z -= 0.52
      aura.scale.copy(moon.scale)
      moon.visible = aura.visible = t < (hit ? 0.97 : 0.312)
      grove(t, hit, pipe.reduced)
      flock(t, fin)
    },
  }
}
