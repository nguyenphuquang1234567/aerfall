import * as T from 'three'
import { surface, rng, TAU } from '../mesh'
import { art } from './orbitArt'
import { cut } from './fault'
import { basalt, slate } from './basalt'

// The floor writes no depth inside the wound. Everything below and above it
// shares the same coordinate frame, including when the court recentres.
const local = `
${cut}
uniform vec2 origin;
uniform float quiet;
varying vec3 world;
vec3 projectFault(vec3 p,float side){
  vec2 x=faultAxis.zw;
  vec2 at=faultAxis.xy-origin+side*(x*p.x+vec2(-x.y,x.x)*(p.z+span.z));
  return vec3(at.x,p.y,at.y);
}
`
const visibility = `
uniform vec4 nextMark,nextBox;
vec2 floorAt(){
  vec3 ray=world-cameraPosition;
  return world.xz+origin+ray.xz*world.y/max(.001,-ray.y);
}
float clearance(){
  if(nextBox.x==0.)return 1.;
  vec2 x=floorAt();
  float lastLens=refuge(faultPosition(x));
  float d=distMark(x,nextMark,nextBox);
  if(nextBox.z==4.) {
    vec2 delta=x-nextMark.xy;
    d=nextBox.x-length(vec2(dot(delta,vec2(nextMark.z,-nextMark.w)),abs(dot(delta,nextMark.wz))-nextBox.y));
    d=-abs(d);
  }
  // Let the next warning and its precise boundary come through the spray.
  return lastLens*(1.-smoothstep(.037,.15,span.w)*(1.-smoothstep(.0,.56,-d)));
}
`

// A second sky 56 cm below the pavement. Parallax separates the rushing
// cloud deck from the broken lip and the stone hanging over it.
const depths = `
${local}
void main(){
  world=projectFault(vec3(position.x,-.56,position.y),1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const underworld = `
${cut}
${visibility}
void main(){
  vec2 ground=floorAt();
  float gap=separation();
  if(gap<.0||length(ground)>13.74)discard;
  vec2 q=faultPosition(ground);
  float u=q.x/span.x;
  if(abs(u)>1.05)discard;
  float side=abs(q.y-spine(u));
  float edge=abs(side-aperture(u));
  float t=span.w;
  vec2 uv=faultPosition(world.xz+origin);
  vec2 swirl=vec2(.17*uv.x,.23*uv.y+.21*sin(.93*uv.x-3.*t));
  vec2 fog=ink(swirl+vec2(-.48*t,.12*t),t*.81);
  vec2 shreds=ink(swirl*2.1+.27*fog+vec2(.46*t,0.),.76*t);
  float smoke=smoothstep(.32,.77,.53*fog.r+.27*shreds.r+.29*fog.g);
  float glint=field(swirl*21.+vec2(t*3.,0.));
  float glow=exp(-2.4*edge);
  vec3 c=vec3(.002,.001,.023)+vec3(.16,.032,.55)*smoke*smoke;
  c+=vec3(.57,.23,1.49)*(glow*(.22+.9*smoke)+.31*glint);
  c+=vec3(2.76,1.85,3.12)*(exp(-12.*edge)*(.11+.61*smoke)+faultLight.y);
  float a=clearance()*actorMask(gap)*smoothstep(.0,.05,gap);
  gl_FragColor=vec4(min(c,vec3(5.5)),a);
}`

const slabs = `
${local}
attribute vec4 bed;
varying vec3 point;
varying vec2 st;
void main(){
  float u=bed.x,side=bed.y,bank=sign(bed.z),seed=bed.w;
  float k=max(.0,1.-u*u);
  float last=span.z==0.?1.:0.;
  float delay=(last>.5?abs(abs(u)-.405)*.104:abs(u)*.065);
  float t=max(.0,span.w-delay-seed*.028);
  float f=clamp(t/(last>.5?.8:.39),.0,1.);
  float fly=4.*f*(1.-f);
  float lift=smoothstep(.0,.071+.042*last,t)*(1.-smoothstep(.29,1.,f));
  float reduced=1.-quiet*.53;
  float loose=step(1.5,abs(bed.z));
  float turn=(.18+.43*seed)*bank*lift+loose*t*9.*bank;
  vec3 p=mat3(instanceMatrix)*position*mix(lift,fly,loose);
  p.yz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.yz;
  p*=mix(.58,1.,last)*(.62+.38*k);
  float fling=loose*fly*(.5+1.6*last)*reduced;
  float height=lift*(.12+.57*seed)*k*(.6+.71*last)*reduced;
  p.x+=span.x*u+fling*(seed-.5)*1.86;
  p.y+=height+fling*(.4+1.47*seed)-.09*(1.-lift);
  p.z+=spine(u)+bank*(aperture(u)*(.93+.18*seed)+.15+fling*.79);
  point=position;st=uv;
  world=projectFault(p,side);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

// Ragged folds of light lift off the two inner walls. They open outward,
// shear along the fault then fray into threads at different heights.
const loom = `
${local}
attribute vec2 wall;
varying vec2 q;
varying float seed;
void main(){
  float u=uv.x*2.-1.,v=uv.y,bank=wall.x;
  float t=span.w;
  float k=max(.0,1.-u*u);
  seed=wall.y+3.*bank;
  float last=span.z==0.?1.:0.;
  float flare=faultLight.z*reach(u);
  float h=(2.1+4.36*last)*(.5+.5*k)*(.82+.18*cos(11.*u+seed))*(1.-.39*quiet);
  float drift=v*v*flare*(.96+last*1.37);
  float x=u*span.x+drift*(.52*sin(7.*u+seed+t*5.)-.31*u);
  float z=spine(u)+bank*(aperture(u)*.73+drift*(.54+.36*sin(11.*u-t*6.+seed)));
  world=projectFault(vec3(x,v*h*flare-.25,z),wall.y);
  q=vec2(u,v);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const aurora = `
${cut}
${visibility}
varying vec2 q;
varying float seed;
void main(){
  float gap=separation();
  if(gap<=.0)discard;
  float t=span.w*(1.-quiet*.56);
  float v=q.y;
  float sweep=q.x+.058*sin(8.*q.x+v*3.-t*5.+seed)*v;
  vec2 uv=vec2(v*.52-.96*t,sweep*.8+.11*seed);
  vec2 f=ink(uv.yx*vec2(2.6,1.18),.71*t);
  vec2 silk=texture2D(grain,uv+vec2(.11*f.x,.028*f.x)).rg;
  float ray=texture2D(grain,uv*vec2(.27,3.3)+vec2(t*.39,.0)).g;
  float body=smoothstep(.12,.69,.44*f.x+.45*silk.g+.41*ray-.72*v);
  float beam=smoothstep(.37,.81,ray*.73+silk.g*.51-.37*v);
  float root=exp(-9.*v);
  float fire=smoothstep(.34,.84,body*.71+beam*.51+.4*root);
  float lace=filament(silk.g+.23*f.x-.68,.012)*beam;
  vec3 violet=vec3(.44,.108,1.16),hot=vec3(2.3,1.81,3.24);
  vec3 c=violet*(.14+.78*body+.77*beam)+hot*(.16*fire+.23*lace+.79*root);
  c+=vec3(.83,.54,1.74)*exp(-5.*gap);
  float a=(body*.42+beam*.33+.19*root)*faultLight.w*(1.-smoothstep(.47,1.,v));
  a*=smoothstep(.0,.17,gap)*(1.-smoothstep(.57,1.,abs(q.x)))*sightline(world)*actorMask(gap)*clearance();
  gl_FragColor=vec4(min(c,vec3(5.5)),a);
}`

// The graduated scale unspools from each tip into the inverted sun.
// Opposite helices, rising in space and tightening as the pupil closes.
const hourHand = `
${local}
attribute float endSign;
varying vec2 q;
void main(){
  float u=uv.x,v=uv.y*2.-1.,t=span.w;
  float opened=smoothstep(.073,.27,t);
  float h=smoothstep(.035,.22,t)*(1.-smoothstep(.38,.676,t));
  float angle=u*(3.75+.89*u)+(t-.22)*2.1*u*(1.-.65*quiet);
  float arc=sin(3.14159*u);
  float w=arc*(.39+.14*cos(11.*u));
  float r=mix(6.15,.45,u)+v*w;
  float y=(.03+1.57*u+(1.33+.45*endSign)*arc+v*w*.29)*h;
  vec3 p=vec3(r*cos(angle),y,r*sin(angle)*(.69+.22*arc));
  p.z*=opened;
  world=projectFault(p,endSign);
  q=vec2(u,v);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const hours = `
${cut}
varying vec2 q;
void main(){
  float gap=separation();
  if(gap<=.0)discard;
  float u=q.x,v=q.y,t=span.w;
  float drift=u-.64*t*(1.-.71*quiet);
  vec2 n=ink(vec2(drift*.84,.13*v),t*.78);
  float a=smoothstep(.062,.185,t-.09*u)*(1.-smoothstep(.36,.59,t-.09*u));
  float slip=v-.26*(n.x-.5);
  float band=exp(-4.2*abs(slip));
  float tooth=filament(fract(drift*61.)-.5,.039)*(1.-smoothstep(.37,.51,abs(v)));
  float ray=filament(slip+.51,.012)+.56*filament(slip-.61,.022);
  float glint=pow(max(.0001,.5+.5*cos(38.*drift)),16.);
  float spine=filament(slip+.12,.04);
  float broken=smoothstep(.24,.57,n.x+.15*glint);
  float inked=clamp(.32*tooth+ray*broken+.92*spine,.0,1.);
  vec3 c=mix(vec3(.52,.18,.055),vec3(2.58,1.53,.59),n.r+.43*glint);
  c+=vec3(1.8,1.37,.83)*glint*inked;
  a*=sin(3.14159*u)*(.46*band+inked)*smoothstep(.0,.19,gap)*sightline(world)*actorMask(gap);
  gl_FragColor=vec4(min(c,vec3(4.8)),clamp(a,.0,1.));
}`

export function rupture(group, u, small) {
  const nextMark = new T.Vector4(),
    nextBox = new T.Vector4()
  u.nextMark = { value: nextMark }
  u.nextBox = { value: nextBox }
  const hollow = art(group, 'Sunken firmament', new T.PlaneGeometry(20, 20), u, depths, underworld, 1)
  const count = small ? 14 : 22,
    loose = small ? 15 : 32
  const perWall = count + loose
  const rocks = art(
    group,
    'Split basalt',
    basalt(),
    u,
    slabs,
    cut + visibility + slate,
    5,
    perWall * 4,
    true,
  )
  rocks.material.defines = { BREAK: 1 }
  const veil = art(
    group,
    'Light wells',
    surface(small ? 38 : 68, 12, (u, v) => [u, v, 0]),
    u,
    loom,
    aurora,
    6,
    4,
    false,
    true,
  )
  const coil = art(
    group,
    'Unwound hours',
    surface(small ? 62 : 108, 3, (u, v) => [u, v, 0]),
    u,
    hourHand,
    hours,
    6,
    2,
    false,
    true,
  )
  coil.geometry.setAttribute('endSign', new T.InstancedBufferAttribute(new Float32Array([-1, 1]), 1))
  const bed = new T.InstancedBufferAttribute(new Float32Array(4 * perWall * 4), 4)
  const walls = new T.InstancedBufferAttribute(new Float32Array(8), 2)
  rocks.geometry.setAttribute('bed', bed)
  veil.geometry.setAttribute('wall', walls)
  const random = rng(8172),
    pose = new T.Object3D()
  for (let w = 0; w < 4; w++) {
    const sign = w % 2 ? 1 : -1,
      side = w < 2 ? 1 : -1
    walls.setXY(w, sign, side)
    for (let j = 0; j < perWall; j++) {
      const shard = j >= count,
        i = w * perWall + j
      const s = shard ? 0.038 + 0.211 * random() ** 2 : 0.39 + 0.31 * random()
      bed.setXYZW(
        i,
        shard ? random() * 1.84 - 0.92 : (2 * (j + 0.22 + 0.56 * random())) / count - 1,
        side,
        sign * (shard ? 2 : 1),
        random(),
      )
      pose.rotation.set(0.33 * random(), TAU * random(), 0.52 * random() - 0.26)
      pose.scale.set(s * 1.19, s * (0.67 + random()), s * (0.65 + 0.52 * random()))
      pose.updateMatrix()
      rocks.setMatrixAt(i, pose.matrix)
    }
  }
  return (a) => {
    const active = u.span.value.x > 0
    hollow.visible = rocks.visible = active
    veil.visible = active && u.faultLight.value.z > 0.004
    coil.visible = active && u.span.value.z === 0 && u.span.value.w > 0.062 && u.span.value.w < 0.68
    if (!active) return
    const last = a.fired === 6
    veil.count = last ? 2 : 4
    rocks.count = perWall * veil.count
    const marks = a.marks[a.fired]
    nextBox.x = 0
    if (!last && marks?.length) {
      const p = marks[0],
        q = marks[1] || p
      nextMark.set((p.x + q.x) / 2, (p.z + q.z) / 2, p.c, p.s)
      nextBox.set(p.w, marks[1] ? Math.hypot(q.x - p.x, q.z - p.z) / 2 : p.d, p.kind, p.cut)
    }
  }
}
