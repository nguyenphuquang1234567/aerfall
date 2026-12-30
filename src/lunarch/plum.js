// Two unequal brush strokes. Sample the wood and its flowers from the same
// path so the buds stay on the moving tips, even through the impact hold.
import * as T from 'three'
import { rng } from '../mesh.js'
import { wash } from './sumi.js'

const { cos, sin, PI } = Math
const tau = 2 * PI
const V = T.Vector3

// Times below are relative to frame 27 of Moonfall. Growth runs from the
// root out to each fork. On contact the outer twigs bend away first.
const wind = /* glsl */ `
uniform vec4 season; // time, confirmed, strength, motion
vec3 bend(vec3 p,float age){
  float t=season.x;
  float k=smoothstep(.0,.18,t)*(1.-smoothstep(.19,.83,t))*season.y*season.w;
  float s=.19*age*age*k;
  p.x+=s*p.x;
  p.z+=s*(1.2+sin(p.x));
  p.y+=s*(1.+.8*sin(2.*p.x+age));
  return p;
}
float sprout(float at){
  return smoothstep(-.367,-.031,season.x)-at*.97;
}
`
const woodVertex = /* glsl */ `
${wind}
attribute vec3 spine;
varying vec2 st;
varying vec3 posVS;
varying float growth;
void main(){
  st=uv;
  growth=sprout(uv.x);
  vec3 p=bend(mix(spine,position,smoothstep(-.02,.068,growth)),uv.x);
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const woodPaint = /* glsl */ `
uniform vec4 season;
varying vec3 posVS;
varying float growth;
void main(){
  float t=season.x,k=season.y;
  float grain=texture2D(atlas,st*vec2(2.74,.76)).g;
  float soot=texture2D(atlas,st*vec2(5.81,1.1)).r;
  float die=smoothstep(.015+.25*k,.39+.63*k,t);
  float life=.99-.52*st.x+.46*grain+.13*soot-die*1.77;
  float a=smoothstep(-.074,.056,life)*smoothstep(-.024,.014,growth)*(1.-smoothstep(.16,.74,die));
  vec3 n=cross(dFdx(posVS),dFdy(posVS));
  n/=max(.0000001,length(n));
  float gilt=abs(dot(n,vec3(.53,.72,-.43)));
  float seam=smoothstep(.73,.87,gilt*.72+grain*.34);
  float scratch=line(grain-.47,.022)*smoothstep(.4,.81,soot);
  float lit=max(seam,scratch*.51);
  float cut=(1.-smoothstep(0.,.12,growth))+.56*(1.-smoothstep(0.,.11,life));
  vec3 c=mix(vec3(.003,.001,.011),vec3(.16,.002,.025),smoothstep(.42,.85,grain)*gilt);
  c+=vec3(.36,.038,.019)*lit+vec3(1.3,.52,.119)*seam*soot;
  c+=vec3(1.76,.51,.19)*(cut+k*(1.-smoothstep(.0,.18,abs(t)))*lit);
  paint(c,a,.082);
}`

// One folded, cleft petal primitive. Five petals and a star of stamens
// make the attached flower. Free petals inherit a twig's launch position.
function flowerShape(single, touch) {
  const positions = [],
    uv = [],
    indices = []
  const n = touch ? 3 : 5
  const m = 4
  for (let j = 0; j < (single ? 1 : 5); j++) {
    const theta = (tau * j) / 5,
      x = cos(theta),
      y = sin(theta)
    for (let i = 0; i <= n; i++) {
      const u = i / n
      for (let k = 0; k <= m; k++) {
        const v = (2 * k) / m - 1
        const r =
          (u * (1 - 0.117 * v * v) - 0.105 * u ** 5 * (1 - Math.abs(v)) ** 6) * (1 + 0.069 * cos(14 * j))
        const w = 0.419 * v * Math.sqrt(Math.max(0, 1 - (u * 1.84 - 1) ** 2)) * (0.43 + 0.78 * u)
        const h = 0.27 * u * u + 0.136 * w + 0.157 * v * v * u + 0.076 * sin(13 * j) * u
        const p = positions.length / 3
        positions.push(x * r - y * w, y * r + x * w, h)
        uv.push(u, v)
        if (k && i) indices.push(p - m - 2, p - m - 1, p, p, p - 1, p - m - 2)
      }
    }
  }
  if (!single)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10,
        r = 0.27 + 0.105 * (i % 2),
        x = cos(a),
        y = sin(a),
        j = positions.length / 3
      positions.push(
        0,
        0,
        0.07,
        r * x - 0.033 * y,
        r * y + 0.033 * x,
        0.26,
        (r + 0.068) * x,
        (r + 0.068) * y,
        0.277,
        r * x + 0.033 * y,
        r * y - 0.033 * x,
        0.26,
      )
      uv.push(-1, 0, -2, 0, -2, 0, -2, 0)
      indices.push(j, j + 1, j + 2, j + 2, j + 3, j)
    }
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  return geometry
}
const flowerVertex = /* glsl */ `
${wind}
attribute vec4 perch,petal;
varying vec2 st,kind;
mat2 spin(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  float at=perch.w, h=petal.x, f=petal.y, seed=petal.z, drift=petal.w;
  float t=season.x;
  float opened=smoothstep(-.071+.084*seed,.033+.085*seed,t)*season.y;
  float born=smoothstep(-.04,.076,sprout(at));
  vec3 p=bend(perch.xyz,at);
  vec3 q=position;
  float show;
  if(drift>0.){
    float age=clamp((t-.14*f)/(.66+.79*seed),0.,1.);
    float reach=1.-(1.-age)*(1.-age)*(1.-age);
    float side=sign(p.x);
    float arc=age*(1.-age);
    p.x+=side*(.82+3.92*drift)*reach*season.w+1.2*age;
    p.y+=arc*(1.6+6.6*f)*season.w-age*age*(1.45+p.y*.82);
    p.z+=reach*(1.+4.*f)+.42*sin(age*12.+34.*seed)*season.w;
    p.xy+=.37*sin(age*11.+6.*drift+vec2(2.3,0.))*reach;
    q.x-=.48;
    q*=1.29;
    q.xy=spin(53.*seed+age*9.)*q.xy;
    q.yz=spin(11.*age+21.*drift)*q.yz;
    q.xz=spin(19.*seed+age*6.)*q.xz;
    show=smoothstep(.0,.093,age)*(1.-smoothstep(.54,1.,age))*season.y;
  }else{
    float die=smoothstep(.013+.12*season.y+.23*f,.31+.44*season.y+.18*f,t);
    float bud=.44+.22*smoothstep(-.16,-.034,t);
    q.xy*=mix(bud,1.,opened);
    q.z+=.43*(1.-opened)*max(.0,uv.x);
    q.xy=spin(23.*seed)*q.xy;
    q.xz=spin(2.19*(f-.5)+.12*opened)*q.xz;
    q.yz=spin(.56*sin(seed*34.7)) * q.yz;
    show=born*(1.-die);
  }
  st=uv;
  kind=vec2(seed,show);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q*h*show,1.);
}`
const flowerPaint = /* glsl */ `
varying vec2 kind;
void main(){
  float x=st.x,y=abs(st.y);
  float vein=line(.44*x-y,.035)*.55+line(y,.029)*.37;
  float sun=smoothstep(.04,.99,x-.16*y)+.15*vein;
  float white=step(.62,kind.x);
  vec3 petal=mix(vec3(.46,.001,.028),vec3(1.6,.021,.078),sun);
  vec3 ivory=mix(vec3(.91,.082,.176),vec3(1.57,1.26,.93),sun);
  vec3 c=mix(petal,ivory,white);
  c+=vec3(1.,.56,.26)*smoothstep(.84,1.,x)*(.52+.36*kind.x);
  if(x<0.)c=mix(vec3(.51,.072,.014),vec3(3.61,1.93,.51),smoothstep(1.,1.9,-x));
  paint(c,kind.y,.042);
}`

export function plumGrove(group, pipe, atlas, season) {
  const random = rng(677321)
  const positions = [],
    axes = [],
    uv = [],
    ix = [],
    flowers = []
  const sides = pipe.touch ? 4 : 6
  // A tapered angular spine, with extra kinks inside each long segment.
  function grow(knots, width, begin, finish, level) {
    const path = []
    for (let j = 1; j < knots.length; j++) {
      const a = knots[j - 1],
        b = knots[j]
      const length = a.distanceTo(b)
      const count = Math.max(1, Math.ceil(length / (level ? 0.224 : 0.28)))
      for (let k = 0; k < count; k++) {
        const point = a.clone().lerp(b, k / count)
        if (k)
          point.add(
            new V(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(
              Math.min(length * 0.17, 0.12),
            ),
          )
        path.push(point)
      }
    }
    path.push(knots.at(-1))
    const last = path.length - 1
    const normal = new V(),
      side = new V(),
      tangent = new V(),
      p = new V()
    for (let i = 0; i <= last; i++) {
      const a = path[i],
        u = i / last
      const age = begin + (finish - begin) * u
      tangent.subVectors(path[Math.min(i + 1, last)], path[Math.max(0, i - 1)]).normalize()
      side.set(-tangent.y, tangent.x, 0).normalize()
      normal.crossVectors(tangent, side)
      const r = width * (0.91 + random() * 0.23) * (1 - u) ** 0.89
      for (let k = 0; k <= sides; k++) {
        const theta = (tau * k) / sides
        p.copy(a)
          .addScaledVector(side, cos(theta) * r)
          .addScaledVector(normal, sin(theta) * r)
        const j = positions.length / 3
        positions.push(p.x, p.y, p.z)
        axes.push(a.x, a.y, a.z)
        uv.push(age, k / sides)
        if (i && k) ix.push(j - sides - 2, j - sides - 1, j, j, j - 1, j - sides - 2)
      }
      if (i === 0) continue
      if (level < 2 && u < 0.93 && (level === 0 ? i % 2 === 1 : i % 5 === 1)) {
        const d = i % 4 === 1 ? 1 : -1
        const length = (0.47 + random() * 0.68) * (level ? 0.59 : 1)
        const tip = tangent
          .clone()
          .multiplyScalar(0.37 + random() * 0.71)
          .addScaledVector(side, d * (0.58 + random() * 0.43))
        tip.z += random() * 0.93 - 0.46
        const b = a.clone().addScaledVector(tip, length * 0.49)
        const c = a
          .clone()
          .addScaledVector(tip, length)
          .addScaledVector(tangent, 0.27 * length)
        const e = c
          .clone()
          .addScaledVector(tip, length * 0.3)
          .addScaledVector(side, -d * 0.25 * length)
        grow(
          [a, b, c, e],
          Math.min(0.46 * r, 0.065),
          age,
          Math.min(0.968, age + (level ? 0.19 : 0.39)),
          level + 1,
        )
      }
      if ((level && (i === last || random() > 0.89)) || (!level && u > 0.44 && i % 5 === 1)) {
        const size = 0.082 + random() * 0.117
        for (let k = 0; k < (i === last ? 2 : 1); k++) {
          const anchor = a
            .clone()
            .addScaledVector(side, k ? size * (k === 1 ? -1 : 0.94) : 0)
            .addScaledVector(tangent, -k * size * 0.43)
          anchor.z += 0.038 + r + random() * 0.09
          flowers.push({ anchor, age, size: size * (k ? 0.66 : 1), a: random(), b: random() })
        }
      }
    }
  }
  // An asymmetric arch leaves a window on the fighter and the target.
  function stroke(width, coords) {
    grow(
      coords.map(([x, y, z]) => new V(x, y, z)),
      width,
      0,
      0.81,
      0,
    )
  }
  stroke(0.235, [
    [-1.46, -0.22, -0.45],
    [-2.35, 0.36, -0.52],
    [-2.61, 1.06, -0.39],
    [-3.24, 1.53, -0.78],
    [-3.39, 2.51, -1.12],
    [-2.64, 2.97, -1.23],
    [-2.58, 3.37, -1.41],
    [-1.56, 3.69, -1.48],
    [-0.89, 4.19, -1.89],
    [0.57, 4.4, -1.41],
  ])
  stroke(0.161, [
    [-2.44, 0.51, -0.54],
    [-3.29, 0.83, -0.36],
    [-4.03, 1.4, -0.13],
    [-4.79, 1.51, -0.53],
    [-5.25, 2.35, -0.83],
    [-6.44, 2.79, -1],
  ])
  stroke(0.219, [
    [1.66, -0.22, -0.32],
    [2.65, 0.28, -0.65],
    [3.16, 1.27, -0.61],
    [4.06, 1.53, -0.78],
    [4.48, 2.21, -1.09],
    [5.47, 2.64, -0.86],
    [6.5, 3.57, -0.23],
  ])
  stroke(0.121, [
    [2.63, 0.24, -0.71],
    [2.35, 1.13, -1.12],
    [2.55, 1.83, -1.34],
    [2.34, 2.33, -1.23],
    [2.4, 2.72, -1.11],
    [1.92, 3.26, -1.33],
    [1.31, 3.48, -1.02],
  ])
  const wood = new T.BufferGeometry()
  wood.setIndex(ix)
  wood.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  wood.setAttribute('spine', new T.Float32BufferAttribute(axes, 3))
  wood.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  // Shuffle once so reducing the instance count keeps both sides populated.
  for (let i = flowers.length - 1; i > 0; i--) {
    const index = Math.floor(random() * (i + 1))
    const swap = flowers[index]
    flowers[index] = flowers[i]
    flowers[i] = swap
  }
  const bough = wash(
    group,
    pipe,
    atlas,
    'Moonfall • plum wood',
    1,
    wood,
    woodPaint,
    { season },
    woodVertex,
  )
  function petals(free) {
    const geo = flowerShape(free, pipe.touch),
      perch = [],
      petal = []
    for (const flower of flowers) {
      const { anchor, age, a, b, size } = flower
      if (free ? a > 0.68 : pipe.touch && a > 0.65) continue
      perch.push(anchor.x, anchor.y, anchor.z, age)
      petal.push(size, free ? random() : a, b, free ? 0.043 + 0.957 * random() : 0)
    }
    geo.instanceCount = perch.length / 4
    geo.setAttribute('perch', new T.InstancedBufferAttribute(new Float32Array(perch), 4))
    geo.setAttribute('petal', new T.InstancedBufferAttribute(new Float32Array(petal), 4))
    return wash(
      group,
      pipe,
      atlas,
      'Moonfall • ' + (free ? 'petal squall' : 'winter buds'),
      free ? 6 : 2,
      geo,
      flowerPaint,
      { season },
      flowerVertex,
    )
  }
  const flowersOnWood = petals(false),
    windfall = petals(true)
  return function pose(t, hit, reduce) {
    bough.visible = flowersOnWood.visible = t > -0.367 && t < (hit ? 1.09 : 0.54)
    windfall.visible = !!hit && t > 0 && t < 1.6
    windfall.geometry.instanceCount = Math.floor(
      windfall.geometry.attributes.perch.count * (reduce ? 0.26 : pipe.touch ? 0.6 : 1),
    )
  }
}

// A separate pool for the draw and the hit ledger. Petals carried by the
// blade use its effect frame; ones ejected at contact use world positions.
const windVertex = /* glsl */ `
attribute vec4 bud,spin;
varying vec2 st,kind;
mat2 turn(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  st=uv;
  kind=spin.zw;
  vec3 q=position;
  q.x-=.43;
  q.x*=1.33;
  q.xy=turn(spin.x)*q.xy;
  q.yz=turn(spin.y)*q.yz;
  q.xz=turn(.61*spin.x)*q.xz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(bud.xyz+q*bud.w,1.);
}`
export function rushPetals(group, pipe, atlas) {
  const geo = flowerShape(true, pipe.touch)
  const buffer = () =>
    new T.InstancedBufferAttribute(new Float32Array(4 * 116), 4).setUsage(T.DynamicDrawUsage)
  const bud = buffer(),
    spin = buffer()
  geo.setAttribute('bud', bud)
  geo.setAttribute('spin', spin)
  const mesh = wash(group, pipe, atlas, 'Blood Moon • plum drift', 6, geo, flowerPaint, {}, windVertex)
  geo.instanceCount = 0
  return {
    clear() {
      mesh.visible = false
      geo.instanceCount = 0
    },
    add(point, scale, theta, tilt, white, alpha) {
      if (alpha < 0.014) return
      const i = geo.instanceCount++
      bud.setXYZW(i, point.x, point.y, point.z, scale)
      spin.setXYZW(i, theta, tilt, white, alpha)
    },
    draw() {
      mesh.visible = geo.instanceCount > 0
      if (mesh.visible) bud.needsUpdate = spin.needsUpdate = true
    },
  }
}
