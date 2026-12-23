import * as T from 'three'
import { carver } from './regalia'
import { haze, layer } from './inkwake'
import { smooth } from '../combat'
const { sin, cos, PI, max } = Math

// Four independent lobes. The edge curves and the bevel run all the way
// to each scallop. The lappets below the hindwings have a free, twisted tip.
export function membranes(fine, small = false) {
  const pos = [],
    uv = [],
    info = [],
    idx = []
  function panel(side, id, m, n, at) {
    for (let i = 0; i <= m; i++) {
      const u = i / m
      for (let j = 0; j <= n; j++) {
        const v = j / n,
          k = pos.length / 3,
          [x, y, z] = at(u, v)
        pos.push(side * x, y, z)
        uv.push(u, v)
        info.push(id, side)
        if (i && j) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  }
  const N = small ? 11 : fine ? 112 : 76,
    M = small ? 4 : fine ? 34 : 22
  for (const s of [-1, 1]) {
    if (!small)
      for (let j = 0; j < 2; j++) {
        panel(s, 2 + j, N, 10, (u, v) => {
          const w =
            (j ? 0.093 : 0.205) *
            (0.46 + 1.48 * sin(PI * u) ** 3 + 0.77 * cos(PI * 2 * u)) *
            max(0, 1 - u ** 5)
          const k = (v * 2 - 1) * w,
            curl = sin(u * PI * 1.64 + j * 0.49)
          const angle = Math.atan2(
            -(j ? 2.13 : 2.66) * PI * 0.69 * cos(u * PI * 0.69) - 1.26 * sin(u * 6) + 2.3 * u,
            (j ? 2.95 : 2.27) - 0.67 * PI * 1.64 * cos(u * PI * 1.64 + j * 0.49),
          )
          return [
            1.71 + 0.96 * j + u * (j ? 2.95 : 2.27) - 0.67 * curl - k * sin(angle),
            -0.86 - (j ? 2.13 : 2.66) * sin(u * PI * 0.69) + 0.21 * cos(u * 6) + k * cos(angle),
            -0.33 - 0.86 * u - 0.27 * curl + sin(PI * v) * w * 0.42 + k * 0.6 * sin(9 * u),
          ]
        })
      }
    panel(s, 1, N, M, (u, v) => {
      const r = sin(PI * u),
        rim = sin(PI * 7 * u) ** 2
      const x = 0.11 + u * 3.65 + 0.49 * r * (1 - 2 * v)
      const y =
        0.02 +
        0.38 * u -
        (1 - v) * max(0, r) ** 0.68 * (2.04 + 0.14 * rim + 0.42 * sin(PI * u * 2 + 0.73))
      return [x, y, -0.22 - 0.27 * u + 0.37 * r * sin(PI * v) + 0.078 * cos(14 * PI * u) * r * (1 - v)]
    })
    panel(s, 0, N, M, (u, v) => {
      const r = sin(PI * u),
        k = 1 - u,
        rim = sin(PI * 8 * u) ** 2
      const x = 0.09 + 5.33 * u + r * (1.18 - 1.49 * v) - 0.16 * rim * r * (1 - v) ** 3
      const low = -0.05 + 2.74 * u ** 4 - 0.78 * r - 0.19 * rim * r
      const high = 0.14 * k + 2.69 * u + 1.02 * r - 0.33 * u * r
      const y = low + (high - low) * v
      return [
        x,
        y,
        -0.09 + 0.57 * r * sin(PI * v) - 0.14 * r * cos(PI * 16 * u) * (1 - v) ** 2 - 0.33 * u * u,
      ]
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('part', new T.Float32BufferAttribute(info, 2))
  g.setIndex(idx)
  return g
}

// The thorax is a little mortuary hair ornament. Domed bone, recessed
// eye sockets, individual teeth and two pairs of combed wire antennae.
function brooch() {
  const b = carver(),
    dye = (hex, k) => [new T.Color(hex), k]
  const ivory = dye(0xffe2b3, 0.26),
    ox = dye(0x600820, 0.34),
    ink = dye(0x17091a, 0.27),
    gold = dye(0xe99946, 0.89),
    red = [new T.Color(2.8, 0.008, 0.039), 0.62]
  const oval = (mat, x, y, z, a, h, d) => {
    b.patch(
      18,
      32,
      mat,
      (u, v) => [
        x + a * sin(PI * u) * sin(2 * PI * v),
        y - h * cos(u * PI),
        z + d * sin(PI * u) * cos(2 * PI * v),
        0.67 + 0.34 * u,
      ],
      true,
    )
  }
  oval(ink, 0, 0.46, -0.13, 0.32, 0.86, 0.25)
  for (let j = 0; j < 7; j++) {
    const w = 0.26 - 0.018 * j
    oval(j % 2 ? ox : gold, 0, 0.35 - 0.113 * j, -0.036, w, 0.159, 0.19)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const l = 1.54 - j * 0.36
      const point = (t) => [
        s * (0.13 + 0.38 * t + 0.98 * t * t) * l,
        1.32 + (1.94 - j * 0.57) * t - 0.93 * t * t,
        -0.04 - 0.19 * t,
      ]
      b.seam(
        gold,
        [point(0), [s * (0.13 + 0.19) * l, 2.29 - j * 0.285, -0.135], point(1)],
        0.033,
        50,
        0.29,
      )
      for (let i = 0; i < 23; i++) {
        const t = 0.079 + i * 0.04,
          A = point(t),
          x = A[0],
          y = A[1],
          z = A[2]
        const length = (0.075 + 0.32 * sin(PI * t)) * (1 - j * 0.53)
        b.leaf(
          j ? gold : i % 3 ? ox : ivory,
          [A, [x - s * 0.05, y + length * 0.68, z], [x + s * length * 0.62, y + length, z - 0.17]],
          0.05,
          [s, 0, 0],
          [0, 0, 1],
          0.024,
          9,
        )
      }
    }
    for (let j = 0; j < 9; j++) {
      const w = 1.08 - j * 0.074,
        y = 0.83 - j * 0.103
      b.leaf(
        j % 3 === 0 ? gold : j % 3 === 1 ? ink : ivory,
        [
          [s * 0.08, y, 0],
          [s * 0.54, y - 0.15, 0.12],
          [s * w, y + 0.26 - j * 0.063, 0],
        ],
        0.113,
        [0, 1, 0],
        [0, 0, 1],
        0.112,
        14,
      )
    }
  }
  oval(gold, 0, 1.04, 0, 0.49, 0.53, 0.31)
  oval(ivory, 0, 1.04, 0.046, 0.444, 0.483, 0.335)
  oval(ivory, 0, 0.716, 0.17, 0.271, 0.171, 0.185)
  oval(ink, 0, 0.617, 0.251, 0.241, 0.105, 0.081)
  for (const s of [-1, 1]) {
    b.patch(
      16,
      32,
      ink,
      (u, v) => {
        const x = 0.159 * sin(2 * PI * v) * sin(PI * u)
        return [
          s * (0.186 + x),
          1.004 - 0.123 * cos(PI * u) + x * 0.39,
          0.316 + 0.098 * cos(2 * PI * v) * sin(PI * u),
        ]
      },
      true,
    )
    b.seam(
      ox,
      [
        [s * 0.055, 1.174, 0.381],
        [s * 0.18, 0.97, 0.421],
        [s * 0.404, 1.28, 0.119],
      ],
      0.048,
      26,
    )
    b.leaf(
      gold,
      [
        [s * 0.302, 0.968, 0.171],
        [s * 0.518, 1.22, 0.213],
        [s * 0.54, 1.68, 0.094],
      ],
      0.074,
      [s, 0, 0],
      [0, 0, 1],
      0.055,
      24,
    )
    b.leaf(
      ox,
      [
        [s * 0.088, 1.477, 0.103],
        [s * 0.19, 1.58, 0.134],
        [s * 0.237, 1.819, 0.023],
      ],
      0.079,
      [s, 0, 0],
      [0, 0, 1],
      0.043,
      17,
    )
    oval(red, 0.181 * s, 1.015, 0.39, 0.053, 0.094, 0.028)
    oval(gold, 0.181 * s, 1.03, 0.414, 0.013, 0.043, 0.007)
    oval(ink, 0.034 * s, 0.808, 0.347, 0.036, 0.062, 0.021)
    for (let j = 0; j < 3; j++)
      oval(ivory, s * (0.038 + 0.071 * j), 0.586, 0.34 - 0.015 * j, 0.029, 0.095 + 0.024 * j, 0.034)
    b.seam(
      gold,
      [
        [s * 0.012, 1.24, 0.362],
        [s * 0.14, 1.09, 0.415],
        [s * 0.457, 1.27, 0.117],
      ],
      0.023,
      24,
    )
  }
  oval(red, 0, 1.346, 0.298, 0.069, 0.124, 0.034)
  return b.finish()
}
const vertex = `
 attribute vec2 part;
 varying vec2 which,st;
 varying vec3 local,view,P;
 uniform float clock,quiet,fold,snap,fan,wind;
 void main(){
   st=uv;which=part;local=position;local.x=abs(local.x);
   float u=uv.x,v=uv.y,j=part.x,s=part.y;
   float rear=step(.5,j),free=step(1.5,j);
   float breeze=wind*(1.-.6*quiet);
   float a=fold*(.57+.39*u)+.093*sin(8.*clock-u*4.+s*.38)*breeze;
   a+=.21*sin(u*3.1)*snap+.12*rear*(1.-free)-.14*free;
   float flutter=sin(8.5*clock-u*5.7+s*.54-j*.37)*breeze;
   float l=fan*(.4+.6*u)+.055*flutter;
   float x=local.x*cos(l)-local.y*sin(l);
   float y=local.y*cos(l)+local.x*sin(l);
   float z=local.z+.27*u*flutter*(1.-v)+.2*sin(u*3.14159)*snap;
   x+=free*.48*flutter*u;
   y+=free*(u*.82*flutter+1.15*u*u);
   z+=free*u*(.73*cos(u*5.-clock*6.2)+.36*snap);
   P=vec3(s*(x*cos(a)+z*sin(a)),y,z*cos(a)-x*sin(a));
   view=(modelViewMatrix*vec4(P,1.)).xyz;
   gl_Position=projectionMatrix*vec4(view,1.);
 }`
const gilding =
  haze +
  `
 uniform float dissolve,snap,eye,heat,wind;
 varying vec2 which,st;
 varying vec3 local;
 float stripe(float d,float w){
   float aa=clamp(fwidth(d)*.62,.001,.074);
   return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,w*1.6/aa);
 }
 float cell(float p){return abs(fract(p+.5)-.5);}
 void main(){
   float dz=gap();
   if(dz<-.003)discard;
   float x=local.x,y=local.y,u=st.x,v=st.y;
   bool fore=which.x<.5,tail=which.x>1.5;
   vec3 N=normalize(cross(dFdx(view),dFdy(view))+vec3(.0000001));
   float rim=1.-abs(dot(N,normalize(view+vec3(.00001))));
   vec2 q=vec2(x,y);
   float grain0=noise(q*.57),brush=noise(vec2(x*.21,y*1.65+.18*x));
   float loss=dissolve*1.64-.53*grain0-.17*brush-.84*u;
   if(loss>0.) discard;
   vec3 velvet=vec3(.012,.002,.016), claret=vec3(.31,.003,.019);
   vec3 carmine=vec3(.81,.009,.032),parchment=vec3(1.21,.831,.529),gilt=vec3(1.8,.68,.197);
   vec3 fire=vec3(3.98,1.16,.63);
   // Veins bifurcate towards the hem. The long white cells and the
   // smaller gold beads follow the actual scallops, not a second UV grid.
   float rows=fore?8.:7.;
   float radius=length(vec2(x,y*1.18));
   float ray=u*rows+v*(fore?1.32:.83)*sin(3.1416*u)+.11*sin(6.*v+u*3.);
   float dist=cell(ray);
   float ribs=stripe(dist,.037)+.55*stripe(cell(ray*2.),.029)*smoothstep(.11,.4,v);
   float border=.207+.061*cos(ray*6.28318)+.058*sin(7.*u);
   float lace=stripe(v-border,.013)+.65*stripe(v-border-.041,.006);
   float root=clamp(.17*radius+.29*brush+.14*grain0,0.,1.);
   vec3 col=mix(claret,carmine,root)*(.63+.39*sin(3.14159*dist)+.21*brush);
   float pool=abs(v-.51-.082*sin(ray*2.2));
   float window=smoothstep(.07,.2,dist)*(1.-smoothstep(.094,.17,pool))*smoothstep(.44,.82,u);
   col=mix(col,parchment,window*(.52+.31*grain0));
   col=mix(col,velvet,.88*smoothstep(.784,.83,v+.037*sin(9.*u)));
   float bars=smoothstep(.082,.19,cell(1.35*ray+.49))*
     (1.-smoothstep(.036,.077,abs(v-.878-.017*cos(26.*u))));
   col=mix(col,parchment,.88*bars);
   col=mix(col,velvet,.94*(1.-smoothstep(border-.026,border+.016,v)));
   col=mix(col,velvet,min(1.,ribs*.89));
   float seeds=length(vec2((dist-.35)*.67,v-.11+.037*cos(6.283*ray)));
   float stud=1.-smoothstep(.023,.049,seeds);
   float veins=stripe(dist,.011)*.77+stripe(v-.976,.011)+stripe(v-.037,.008);
   col+=gilt*(.59*veins+.31*lace)+parchment*stud;
   if(tail){
      col=mix(velvet,carmine,smoothstep(0.,.26,min(v,1.-v))*(.62+.32*brush));
      col+=gilt*(.66*stripe(abs(v-.5)-.36,.025)+.34*stripe(v-.5,.012));
   }else{
     // A nested, living eyespot. The red lid sweeps over the pupil
     // without scaling the surrounding veins when the safe eyes close.
     vec2 e=fore?vec2(x-3.16,y-1.054):vec2(x-2.03,y+.81);
     e.y-=e.x*(fore?.409:.11);
     e*=fore?vec2(1.05,1.58):vec2(1.56,2.21);
     float d=length(e);
     float flame=d+.055*cos(11.*atan(e.y+.00001,e.x+.00001))*(.68+.32*brush);
     float tip=abs(e.y)+.52*abs(e.x)+.31*e.x*e.x;
     float shape=min(flame,tip);
     col=mix(col,velvet,1.-smoothstep(.969,1.03,shape));
     col+=gilt*(.77*stripe(shape-1.,.022)+.43*stripe(d-.81,.015));
     col+=carmine*.72*(1.-smoothstep(.22,.79,d));
     float lid=abs(e.y)-(.14+.49*eye)*(1.-1.79*e.x*e.x);
     float iris=length(e*vec2(1.23,1.));
     vec3 filling=mix(parchment,vec3(.72,.094,.025),smoothstep(.0,.13,.47-iris));
     filling=mix(filling,velvet,1.-smoothstep(.232,.262,iris));
     filling+=fire*(stripe(e.x,.068)*(1.-smoothstep(.15,.48,abs(e.y)))+
       (1.-smoothstep(.048,.105,length(e-vec2(.132,.168)))));
     filling+=carmine*stripe(iris-.319,.055);
     col=mix(col,filling,1.-smoothstep(-.007,.025,lid));
     col+=gilt*stripe(lid,.022);
   }
   // Directional silk lustre, powdery scales and a light chase to the tips.
   float glint=sin(8.*clock+4.1*x-2.4*y+.72*brush)*.5+.5;
   float fleck=smoothstep(.78,.93,noise(vec2(4.*x,5.*y)));
   float ridge=pow(max(.0001,glint),12.);
   float lamellae=sin(77.*x+12.*brush+39.*y)*sin(92.*y-26.*grain0);
   float twill=1.-smoothstep(.009,.054,fwidth(u));
   col*=.55+.26*grain0+.18*brush+.17*abs(dot(N,vec3(.19,.62,.76)))+.065*lamellae*twill;
   col+=vec3(.91,.224,.052)*.27*pow(max(.0001,abs(dot(N,vec3(-.34,.29,.89)))),15.);

   col+=vec3(.68,.196,.138)*(ridge*(.22+.92*fleck)+.32*rim*rim);
   float edge=stripe(v-.02,.018)+stripe(v-.985,.013);
   float hot=(1.-smoothstep(.0,.078,abs(loss)))*step(.001,dissolve);
   col+=fire*(hot*.89+edge*(.088+heat*.27)+snap*(.064+.19*ridge+.42*edge))*(1.-.66*quiet);
   col+=fire*mix(.06,.44,wind)*(1.-smoothstep(0.,.24,dz));
   float cover=mix(1.,.12+.88*clearSight(),smoothstep(.01,1.,view.z-heroView.z));
   cover*=smoothstep(.33,1.2,-view.z)*(1.-.89*wind*smoothstep(.95,3.98,view.z-heroView.z));
   gl_FragColor=vec4(min(col,vec3(4.8)),(tail?.86:.99)*cover*smoothstep(-.004,.054,dz));
 }`
const mountVS = `
 varying vec3 P,view,N,dye;
 attribute vec3 color;
 attribute vec2 finish;
 varying float metal;
 void main(){
   P=position;dye=color;metal=finish.x;N=normalMatrix*normal;
   view=(modelViewMatrix*vec4(P,1.)).xyz;
   gl_Position=projectionMatrix*vec4(view,1.);
 }`
const mountFS =
  haze +
  `
 varying vec3 N,dye;
 varying float metal;
 uniform float dissolve,heat,wind;
 void main(){
   float depth=gap();
   if(depth<0.) discard;
   vec3 n=normalize(N+vec3(1.e-5));
   float l=abs(dot(n,vec3(.27,.61,.74)));
   float shine=pow(max(.0001,l),12.);
   vec3 c=dye*(.44+.78*l)+vec3(1.26,.81,.45)*shine*metal;
   c+=heat*vec3(.44,.13,.024)*(1.-abs(n.z));
   float fade=1.-.92*wind*smoothstep(.84,3.81,view.z-heroView.z);
   gl_FragColor=vec4(min(c,vec3(4.)),fade*(1.-smoothstep(0.,.47,dissolve))*smoothstep(.0,.032,depth)*(.16+.84*clearSight()));
 }`

export function mothWings(root, shared, touch, boss) {
  const u = {
    ...shared,
    fold: { value: 0 },
    snap: { value: 0 },
    fan: { value: 0 },
    wind: { value: 0 },
    heat: { value: 0 },
    eye: { value: 0 },
    dissolve: { value: 0 },
  }
  const wings = layer(root, membranes(!touch), u, gilding)
  wings.name = 'Silk · four wings'
  wings.material.vertexShader = vertex
  wings.renderOrder = 5
  const mask = layer(root, brooch(), u, mountFS)
  mask.material.vertexShader = mountVS
  mask.name = 'Silk · death’s head'
  mask.renderOrder = 6
  // Sample the pupil's actual membrane vertex. Reproduce the two
  // rotations in the vertex shader for the two flight-path sockets.
  const { position, uv, part } = wings.geometry.attributes
  let ii = 0,
    best = Infinity
  for (let j = 0; j < position.count; j++) {
    if (part.getX(j) !== 0) continue
    const d = Math.hypot(position.getX(j) - 3.16, position.getY(j) - 1.054)
    if (d < best) {
      best = d
      ii = j
    }
  }
  const st = uv.getX(ii),
    v = uv.getY(ii)
  const point = new T.Vector3(),
    back = new T.Vector3()
  return function update(f, a, quiet, eyes) {
    const t = a?.t || 0
    wings.visible = !!a && t > 0.047 && t < 6.29
    mask.visible = wings.visible && t < 5.88
    if (!wings.visible) return
    const open = smooth(0.582, 1.028, t)
    const seed = smooth(0.045, 0.27, t) * (1 - smooth(0.57, 0.78, t))
    const release = smooth(0.53, 0.84, t)
    const d = t - a.beats[4]
    let sweep = 0,
      clap = 0,
      snap = 0,
      pull = 0,
      bank = 0
    for (let i = 0; i < 5; i++) {
      const dt = t - a.beats[i]
      const beat = smooth(-0.185, 0.015, dt) - smooth(0.074, 0.474, dt)
      if (i % 2) clap += beat
      else sweep += beat
      pull += smooth(-0.48, -0.203, dt) - smooth(-0.124, 0.015, dt)
      snap = max(snap, smooth(-0.049, 0, dt) - smooth(0.032, 0.162, dt))
      bank += (i % 2 ? 1 : -1) * (smooth(-0.54, -0.166, dt) - smooth(0.02, 0.37, dt))
    }
    const soar = smooth(-0.73, -0.34, d) - smooth(-0.31, 0, d)
    const flick = (0.51 + 0.37 * sin(28 * t)) * seed
    u.eye.value = 1 - smooth(0.22, 0.83, clap)
    u.fold.value = 0.068 + 0.98 * clap - 0.25 * sweep + 0.54 * pull + 0.68 * soar + flick
    u.snap.value = snap
    u.fan.value =
      0.09 + 0.056 * sin(t * 5.7) + 0.1 * pull - 0.24 * sweep + 0.14 * clap + 0.21 * smooth(0.03, 0.69, d)
    u.wind.value = open
    u.heat.value = max(pull, snap, seed)
    u.dissolve.value = smooth(0.042, 0.79, d)
    point.copy(boss.hand)
    point.y += 0.042 + 0.38 * sin(PI * release)
    boss.spine.getWorldPosition(back)
    back.x -= sin(f.yaw) * 0.29
    back.z -= cos(f.yaw) * 0.29
    back.y += 0.09
    point.lerp(back, release)
    point.x += f.ox
    point.z += f.oz
    const size = 0.032 * seed + open * (1 + 0.036 * sin(t * 6) + 0.14 * sweep - 0.07 * soar)
    wings.position.copy(point)
    wings.rotation.set(
      -0.23 * open + 0.21 * seed - 0.26 * sweep + 0.17 * clap,
      f.yaw + 0.26 * a.sign * bank * open,
      (0.057 * sin(5.3 * t) + 0.136 * bank * a.sign) * (quiet ? 0.45 : 1),
      'YXZ',
    )
    wings.scale.setScalar(max(0.0001, size))
    mask.position.copy(point)
    mask.rotation.copy(wings.rotation)
    mask.scale.copy(wings.scale)
    wings.updateMatrix()
    for (let j = 0; j < 2; j++) {
      const s = 2 * j - 1,
        breeze = open * (quiet ? 0.4 : 1)
      const angle =
        u.fold.value * (0.57 + 0.39 * st) +
        0.093 * sin(8 * t - st * 4 + s * 0.38) * breeze +
        0.21 * sin(st * 3.1) * snap
      const flutter = sin(8.5 * t - st * 5.7 + s * 0.54) * breeze
      const l = u.fan.value * (0.4 + 0.6 * st) + 0.055 * flutter
      const x = position.getX(ii) * cos(l) - position.getY(ii) * sin(l)
      const y = position.getY(ii) * cos(l) + position.getX(ii) * sin(l)
      const z = position.getZ(ii) + 0.27 * st * flutter * (1 - v) + 0.2 * sin(st * PI) * snap
      eyes[j]
        .set(s * (x * cos(angle) + z * sin(angle)), y, z * cos(angle) - x * sin(angle))
        .applyMatrix4(wings.matrix)
    }
  }
}
