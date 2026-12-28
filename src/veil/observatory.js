import * as T from 'three'
import { buffer, rng, TAU, sin, cos } from '../mesh'
import { smooth } from '../combat'
import { art, gate, solid } from './orbitArt'
import { basalt } from './basalt'

// Ruined colonnade behind the ecliptic. Model the fluting, bronze collar,
// abacus and cap in one profile so the silhouette survives the pullback.
function pier(small) {
  const p = [],
    uv = []
  const profile = [
    [-26, 0.1, 0],
    [-18, 0.6, 0],
    [-4, 0.76, 0],
    [-3.81, 0.89, 1],
    [-3.66, 0.88, 0],
    [-3.49, 0.76, 0],
    [4.08, 0.54, 0],
    [4.12, 0.67, 1],
    [4.16, 0.59, 0],
    [4.22, 0.53, 0],
    [4.47, 0.56, 0],
    [4.77, 1.05, 1],
    [4.82, 1.12, 0],
    [5.02, 1.08, 0],
    [5.06, 1.21, 1],
    [5.1, 1.25, 0],
    [5.24, 1.24, 0],
    [5.24, 0.001, 0],
  ]
  const n = small ? 12 : 24
  function point(j, k) {
    const [h, r] = profile[k],
      a = (j * TAU) / n
    const flute =
      k > 10
        ? 1 / Math.max(Math.abs(sin(a)), Math.abs(cos(a)))
        : k >= 5 && k <= 6 && j % 2 === 1
          ? 0.86
          : 1
    return [sin(a) * r * flute, h, cos(a) * r * flute]
  }
  for (let j = 0; j < n; j++)
    for (let k = 0; k < profile.length - 1; k++) {
      const a = point(j, k),
        b = point(j + 1, k),
        c = point(j, k + 1),
        d = point(j + 1, k + 1)
      p.push(...a, ...b, ...c, ...c, ...b, ...d)
      for (let i = 0; i < 6; i++) uv.push(profile[k][2], j % 2)
    }
  return buffer(p, null, uv)
}

const face = `
uniform mat4 modelMatrix; varying vec3 point;
varying vec2 st;
void main(){
  float gap=separation();
  if(gap<=.0)discard;
  vec3 N=normalize(cross(dFdx(world),dFdy(world))+vec3(.0000001));
  vec3 v=normalize(cameraPosition-world+vec3(.00001));
  vec3 sun=normalize((modelMatrix*vec4(0.,11.,-14.,1.)).xyz-world+vec3(.00001));
  float rim=1.-abs(dot(N,v));
  float lit=max(0.,dot(sun,N));
  float y=world.y;
  vec2 q=vec2(point.x+.6*point.z+.12*point.y,point.y+.14*point.z);
  vec2 clay=texture2D(grain,q*.52).rg;
  float cloud=texture2D(grain,world.xy*.067+.036*clay+vec2(.023*age,0.)).r;
  float n=.46*clay.x+.28*clay.y+.31*cloud;
  vec3 c=vec3(.003,.001,.012)+vec3(.041,.021,.096)*(.08+.46*st.y+lit*n);
  float highlight=rim*rim*(.26+.71*n);
  float vein=filament(point.x+.18*point.y-.13*point.z+.26*clay.r-.47,.003);
  float vapour=smoothstep(.22,.68,cloud);
  #ifdef PIER
    float a=atan(point.z,point.x+.00001);
    float gilt=filament(abs(sin(4.*a))+.117*abs(point.y-1.5)-.41,.008)*(1.-smoothstep(4.,4.2,point.y));
    float reflection=pow(max(.0001,dot(reflect(-v,N),sun)),12.);
    c+=vec3(.98,.51,.177)*(.37+1.14*lit+reflection)*(st.x+.52*gilt);
    c+=vec3(.23,.14,.63)*(.15*highlight+(.012+.21*lit)*vapour+.28*reflection);
    c+=vec3(.18,.083,.57)*exp(-.47*abs(y-.65))*(.09+.61*vapour);
    c*=.42+.43*(1.-smoothstep(4.,12.,cameraPosition.y));
  #else
    float band=exp(-9.*abs(point.y+.062));
    float split=smoothstep(.41,.77,clay.g);
    c*=.35+.73*n;
    c+=vec3(.27,.14,.68)*(.11*band+.13*highlight+.067*st.x+.65*vein*split)*n;
    c+=vec3(.27,.18,.56)*exp(-4.1*abs(y+.23))*(.14+.57*lit)*(.18+vapour);
    c+=vec3(.27,.079,.62)*smoothstep(1.,16.,-y)*vapour*vapour*(.24+.41*lit);
    c*=.35+.83*smoothstep(.23,.78,clay.r)*(.67+.43*st.y);
    c+=vec3(.49,.36,1.05)*(.4+lit)*filament(clay.r-.59,.003)*smoothstep(.54,.72,cloud)*.17;
    float fog=smoothstep(.34,.68,cloud+.21*clay.r);
    c+=vec3(.21,.074,.61)*fog*fog*exp(-.82*abs(y+2.1+1.71*(n-.5)))*(.04+.49*release);
  #endif
  c+=vec3(.032,.014,.081)*smoothstep(12.,59.,length(world-cameraPosition))*(.27+.73*n);
  float fade=smoothstep(.0,.082,gap)*smoothstep(3.,9.,distance(world,cameraPosition));
  // No edge of the buried support can protrude into an open cut.
  #ifndef PIER
    if(world.y>-.65&&length(world.xz+origin)<13.75)discard;
  #endif
  gl_FragColor=vec4(c,fade);
}`

// Back-light the witch on the cut from her hand to the entire court. The
// downstroke through the dial and the mist below it share one depth sample.
const lightShaft = `
varying vec3 world;
varying vec2 q;
void main(){
  q=position.xy;
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const haze = `
varying vec2 q;
uniform float glow;
void main(){
  float gap=separation();
  if(gap<=.0)discard;
  vec2 uv=q*vec2(.047,.067);
  float t=age-8.;
  vec2 f=ink(uv-vec2(.02,.23)*t,t*.5);
  vec2 fine=texture2D(grain,uv*2.9+.19*f).rg;
  float x=abs(q.x), y=q.y;
  float ground=exp(-.33*abs(y+1.7*f.x-1.44));
  float gas=smoothstep(.24,.79,f.x*.79+fine.r*.4);
  float beam=exp(-.49*x);
  float fold=abs(.48*x+.64*abs(y-5.5)-1.3);
  float path=exp(-.48*abs(y-5.));
  float traces=texture2D(grain,vec2(.067*y-.4*t,.22*q.x)).g;
  float drift=exp(-.12*x-.26*abs(y-3.));
  float spindle=filament(x,.017)+.61*filament(fold,.014);
  float streak=pow(max(.0001,traces),5.)*drift;
  float ripple=filament(fold-.16,.009)+filament(x-.38,.012);
  vec3 c=vec3(.36,.138,1.02)*((.16+.63*gas)*ground+beam*path+.71*drift);
  c+=vec3(1.82,1.4,2.48)*(drift*(.39+.81*gas)+.57*beam*path+4.16*streak);
  c+=vec3(2.98,1.72,.69)*(.27*ripple+spindle)*exp(-.12*abs(y-4.));
  float a=glow*(1.-smoothstep(6.5,14.,y))*(1.-smoothstep(10.,24.,x));
  a*=smoothstep(.0,.34,gap)*smoothstep(-3.,0.,y);
  gl_FragColor=vec4(min(c,vec3(5.7)),a);
}`

// From the side the court rests on many independent strata. The upper
// course stays below the playable surface, including the open lunar cut.
export function observatory(group, u, small) {
  const rand = rng(783),
    pose = new T.Object3D()
  const height = small ? 3 : 5,
    outer = small ? 38 : 58
  const glow = { value: 0 }
  const shaft = art(
    group,
    'Midnight zenith',
    new T.PlaneGeometry(48, 28),
    { ...u, glow },
    lightShaft,
    haze,
    0,
    0,
    false,
    true,
  )
  shaft.position.z = -2.27
  const bed = art(group, 'Suspended strata', basalt(), u, solid, face, -8, outer * height, true)
  const count = small ? 16 : 24
  const arcade = art(group, 'Meridian colonnade', pier(small), u, solid, face, -8, count, true)
  arcade.material.defines = { PIER: 1 }
  for (let j = 0; j < height; j++) {
    const d = j / (height - 1)
    for (let i = 0; i < outer; i++) {
      const theta = ((i + 0.6 * rand()) * TAU) / outer,
        r = 12.93 - 10.6 * d + 1.86 * rand()
      const width = (1.27 + 0.81 * rand()) * (small ? 1.39 : 1)
      const depth = 1.04 + 2.94 * rand() + d * 2.2
      const y = -0.56 - d * 5.56 - 0.6 * rand() - 0.19 * depth
      pose.position.set(r * sin(theta), y, r * cos(theta))
      pose.rotation.set(-0.062 - 0.34 * d, theta + 0.71 * rand(), 0.21 * rand() - 0.112, 'YXZ')
      pose.scale.set(width, depth, 1.28 + 1.2 * rand())
      pose.updateMatrix()
      bed.setMatrixAt(j * outer + i, pose.matrix)
    }
  }
  const row = Array.from({ length: count }, (_, i) => {
    const s = i % 2 ? 1 : -1,
      j = Math.floor(i / 2)
    const a = 0.117 + (2.01 * j) / (count / 2) + 0.014 * rand()
    const h = 1.17 + 0.59 * cos(a * 3.1) + 0.37 * rand()
    const r = 18.6 + 3 * rand()
    return [s * r * sin(a), -r * cos(a), h, rand()]
  })
  return (a, f, c, still) => {
    const t = a.t
    glow.value = still ? 0 : 0.178 * gate(t, 8.015, 8.145, 8.39, 8.67)
    shaft.visible = glow.value > 0.0
    const k = gate(t, 1.4, 2.17, 16.9, 17.59)
    bed.visible = k > 0.001
    bed.position.y = -12 * (1 - k)
    const rise = gate(t, 7.953, 8.24, 15.59, 16.35)
    arcade.visible = rise > 0.001
    if (!arcade.visible) return
    for (let i = 0; i < count; i++) {
      const [x, z, h, w] = row[i]
      const swell = smooth(7.91 + 0.04 * w, 8.13 + 0.24 * w, t)
      pose.position.set(
        x,
        -1.56 -
          2.1 * smooth(8.44, 9.53, t) -
          14 * (1 - rise * swell) +
          (still ? 0 : 0.34 * sin(w * 6 + t * 1.44)),
        z,
      )
      pose.rotation.set(0, 0.3 * w, 0)
      pose.scale.set(0.54 + 0.18 * w, h, 0.54 + 0.18 * w)
      pose.updateMatrix()
      arcade.setMatrixAt(i, pose.matrix)
    }
    arcade.instanceMatrix.needsUpdate = true
  }
}
