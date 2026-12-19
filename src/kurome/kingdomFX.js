import { ossuary } from './ossuary'
import * as T from 'three'
import { surface, rng } from '../mesh'
import { smooth as s } from '../combat'
import { layer, haze } from './inkwake'
import { musterArmy, patina, pair } from './legion'
import { emperor } from './emperor'
import { carver } from './regalia'

const { sin, cos, PI, abs, max, min, sqrt } = Math

// Signed in the stage frame. The sharp boundary is never perturbed by
// the ink moving underneath it. A second record holds the previous scar.
const court =
  haze +
  `
uniform vec4 locks[2],orders[2];
float edgeOf(vec2 p,vec4 l,float i) {
 vec2 d=abs(p-l.xy);
 if(i<.5) return max(abs(d.x-l.w*min(2.,floor(.5+d.x/l.w)))-l.z,d.y-2.28);
 if(i<1.5)return abs(d.y-l.w*min(1.,floor(.5+d.y/l.w)))-l.z;
 if(i<2.5)return length(vec2(d.x-l.w,d.y))-l.z;
 if(i<4.5)return d.x-l.z;
 return min(d.x-l.z,l.w-d.x);
}
float facet(vec2 q){
 vec2 c=floor(q),f=fract(q);
 float a=4.,b=4.;
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
 vec2 x=vec2(float(j),float(k));
 vec2 tap=fract(sin(vec2(dot(x+c,vec2(13.18,74.91)),dot(x+c,vec2(81.11,39.71))))*7353.13);
 vec2 v=f-x-.039-.92*tap;
 float d=dot(v,v);b=min(b,max(a,d));a=min(a,d);
 }
 return sqrt(max(.0001,b))-sqrt(max(.0001,a));
}
void main(){
 vec2 p=P.xz;
 float r=length(p);
 if(r>13.89||gap()<-.018)discard;
 float n=noise(.112*p+vec2(clock*.026,0.));
 float reach=clock*6.7-2.1-r+4.2*(n-.5);
 float spider=noise(p*.08+vec2(n*.162,-clock*.027));
 float stain=smoothstep(-1.,1.,reach)*smoothstep(.24,.68,spider);
 float pit=1.-smoothstep(2.8,9.5,length(vec2(p.x*.87,p.y+10.))+2.61*(n-.5));
 pit*=smoothstep(6.31,7.45,clock);
 vec3 col=mix(coal,vec3(.117,.004,.019),spider*spider);
 float alpha=.66*stain+.24*pit;
 for(int k=1;k>=0;k--){
 vec4 l=locks[k],o=orders[k];float i=o.x,age=o.y;
 if(i<0.)continue;
 float d=edgeOf(p,l,i);
 vec2 q=p-l.xy;
 float side=i<.5?abs(q.x-l.w*clamp(floor(q.x/l.w+.5),-2.,2.)):i<1.5?abs(q.y-l.w*clamp(floor(q.y/l.w+.5),-1.,1.)):i<2.5?abs(abs(q.x)-l.w):abs(q.x);
 if(age<0.){
 float weight=smoothstep(.0,.14,o.z);
 float tense=smoothstep(-.43,-.08,age);
 float inside=1.-smoothstep(-.019,.019,d);
 float trace=1.-smoothstep(.015,.072,abs(d));
 float veins=texture2D(grain,p*.084+n*.092).r;
 float rank=i<.5?q.y:i<1.5?q.x:q.y;
 float teeth=abs(fract((rank+side*.79)*.46)-.5);
 float feather=(1.-smoothstep(.022,.065,teeth))*smoothstep(-1.45,0.,d);
 float ivory=1.-smoothstep(.045,.095,abs(d+.217));
 vec3 herald=mix(vec3(.091,.001,.012),vec3(.71,.021,.039),.41*n+.28*veins+tense*.27);
 herald+=vec3(.4,.096,.05)*(.37*feather+ivory*.54);
 herald+=vec3(1.85,.46,.19)*(trace*(.72+tense*.5));
 float shield=abs(side-.36*max(0.,1.-abs(rank)*.42));
 
 float crest=i<.5 ? (1.-smoothstep(.014,.054,shield))*step(abs(rank),1.96) :
 i<1.5 ? (1.-smoothstep(.02,.094,abs(teeth-.47)))*step(side,.86) : 0.;
 herald+=vec3(.68,.26,.074)*crest*.72;
 if(i<.5){
 float footprint=length(vec2(side,q.y+sign(l.y)*(1.21+6.28*(1.-smoothstep(-.49,.04,age)))));
 herald*=.33+.67*smoothstep(.07,.84,footprint);
 }
 float a=max(inside*(.7+.16*tense),trace)*weight;
 if(i>4.5&&d>0.){
 // Two clean pale routes between the condemned files.
 float inlay=1.-smoothstep(.018,.065,abs(d-.22));
 herald=mix(vec3(.036,.103,.105)+.038*n,vec3(1.32,1.03,.63),inlay);
 a=max(a,.71*weight);
 }
 col=mix(col,herald,a);alpha=max(alpha,a);
 }else if(age<1.28&&d<.21){
 float shock=(1.-smoothstep(.024,.187,age))*(1.-quiet*.72);
 float split=facet(mat2(.86,-.47,.47,.86)*vec2(p.x,p.y*.71)*mix(1.15,.423,step(2.,i))+.22*n);
 float vein=1.-smoothstep(.004,.043,split);
 float cut=1.-smoothstep(.014,.258,side+.16*n);
 float strength=1.-smoothstep(.07,i<2.?.46:1.27,age);
 float a=strength*(1.-smoothstep(-.6,.21,d));
 vec3 wound=coal+vec3(.154,.016,.028)*n+vec3(1.12,.046,.023)*(vein*.74+cut)*strength;
 wound+=shock*(milk*vein+vec3(.96,.12,.044)*n+milk*cut);
 col=mix(col,wound,a);alpha=max(alpha,a);
 }
 }
 gl_FragColor=vec4(min(col,vec3(4.)),min(1.,alpha)*(1.-smoothstep(14.9,16.52,clock)));
}`
// Two rough nested banks of fog behind the rows; the low plume joins
// the monarch to the floor. Fragment depth fades against actual armour.
const crypt =
  haze +
  `
 varying vec2 v;
 void main(){
 float g=gap();if(g<-.02)discard;
 float b=v.y;
 vec2 wind=vec2(P.x*.056+P.z*.04+clock*.019,P.y*.147-clock*.124);
 vec2 warp=texture2D(grain,wind*.88).rg-.5;
 float n=noise(wind+warp*.127);
 float t=smoothstep(.48,1.72,clock)*(1.-smoothstep(14.62,16.45,clock));
 float cover=(1.-smoothstep(.32,.89,b+.46*(n-.47)))*smoothstep(.016,.31,b);
 float depth=smoothstep(.01,.62,g)*clearSight();
 vec3 dye=mix(coal,vec3(.133,.012,.027),smoothstep(.2,.78,n)*(.36+.64*b));
 gl_FragColor=vec4(dye,depth*t*cover*.55*(1.-smoothstep(-1.,9.,P.z)));
 }`
function mist(parent, u) {
  const fog = surface(112, 16, (a, b) => {
    const phi = 2 * PI * a
    const r = 17.46 + 1.81 * sin(phi * 4 + 0.8 + b * 3) + 1.16 * cos(phi * 13 + b * 2)
    return [r * sin(phi), -0.84 + b * (7 + 1.6 * sin(17 * phi)), r * cos(phi)]
  })
  layer(parent, fog, u, crypt, 'varying vec2 v;', 'v=uv;')
  const plume = surface(64, 16, (a, b) => [
    (8.12 + b * 4) * cos(a * PI * 2),
    -1.1 + b * (6 + 1.69 * sin(a * 49)),
    (4.3 + sin(a * 27 + b * 4)) * sin(a * PI * 2) - 10.81,
  ])
  const m = layer(
    parent,
    plume,
    u,
    crypt.replace('(.48,1.72,clock)', '(6.39,7.78,clock)'),
    'varying vec2 v;',
    'v=uv;',
  )
  return m
}
const dust =
  haze +
  `
 varying float altitude;
 uniform vec4 locks[2],orders[2];
 void main(){
   float d=gap();
   if(d<.0)discard;
   vec4 attack=orders[1];
   float age=attack.y;
   float n=noise(P.xz*.24+vec2(P.y*.06,-age*.22));
   float w=noise(P.zy*.23+.063*P.x+vec2(n*.14,-clock*.38));
   float edge=smoothstep(.03,.3,altitude)*(1.-smoothstep(.35,.95,altitude+.79*(n-.5)));
   float lit=1.-smoothstep(.023,.31,age);
   vec3 smoke=mix(coal,vec3(.25,.065,.049),w*.82)+lit*vec3(1.31,.35,.065)*max(0.,.83-altitude)*n;
   float alpha=edge*(.26+.56*w)*smoothstep(.0,.31,d)*clearSight();
   gl_FragColor=vec4(smoke,alpha*smoothstep(.0,.057,age)*(1.-smoothstep(.23,.81,age)));
 }`
function breathingStone(root, u) {
  const pieces = surface(7, 18 * 16, (h, _, i, j) => {
    const a = ((j % 16) * PI * 2) / 15
    return [cos(a), h, sin(a)]
  })
  // Independent closed rows, no long triangles joining the tufts.
  const idx = pieces.index.array
  let write = 0
  const columns = 18 * 16 + 1
  for (let i = 0; i < idx.length; i += 6)
    if ((idx[i] % columns) % 16 !== 15) {
      for (let j = 0; j < 6; j++) idx[write++] = idx[i + j]
    }
  pieces.setDrawRange(0, write)
  const m = layer(
    root,
    pieces,
    u,
    dust,
    `
 varying float altitude;
 uniform vec4 locks[2],orders[2];uniform float quiet;
 `,
    `
  vec4 o=orders[1],l=locks[1];
  float j=min(17.,floor(uv.y*18.+.00001));
  float z=fract(j*1.61803),side=mod(j,2.)*2.-1.;
  float h=position.y;
  float f=clamp(o.y*1.21,0.,1.);
  float lift=sin(3.14159*sqrt(f));
  float w=sin(3.14159*h)*(.52+f)*(1.+.23*z);
  vec2 base=vec2(l.x+(z-.5)*5.,(j-8.5)*1.17);
  if(o.x<.5)base=vec2(l.x+(mod(j,5.)-2.)*l.w,l.y+(z-.5)*3.);
  else if(o.x<2.5)base=vec2(l.x+side*(l.w+z),l.y+(z-.5)*3.);
  else if(o.x>4.5)base=vec2(side*(mod(floor(j*.5),2.)<.5?1.:9.9),-10.+z*20.);
  float scale=o.x<.5?.48:o.x<2.5?.96:o.x>4.5?1.61:1.24;
  if(length(base)>13.6)scale=0.;
  vec3 q=vec3(base.x+(position.x*w+side*h*h*f)*scale,h*scale*(.83+z)*lift*(1.-.39*quiet),base.y+position.z*w*scale);
  P=q;altitude=h;
  view=(modelViewMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*vec4(view,1.);
 `,
  )
  m.name = 'Burial dust'
  return m
}
function arrows() {
  const b = carver()
  b.loft(
    patina.gold,
    [
      [0, 0.023, 0.024],
      [1.47, 0.022, 0.023],
    ],
    0,
    6,
  )
  b.loft(
    patina.steel,
    [
      [-0.26, 0.001, 0.001],
      [0.09, 0.117, 0.087],
      [0.045, 0.028, 0.028],
    ],
    0,
    4,
  )
  for (const h of pair)
    b.leaf(
      patina.blood,
      [
        [0, 0.99, 0],
        [h * 0.09, 1.29, 0],
        [h * 0.13, 1.54, 0],
      ],
      0.058,
    )
  return b.finish()
}
function chips() {
  const b = carver()
  b.loft(
    patina.iron,
    [
      [-0.31, 0.31, 0.69],
      [0.04, 0.52, 0.81],
      [0.14, 0.397, 0.706, -0.054],
    ],
    0.184,
    5,
  )
  b.loft(
    patina.gold,
    [
      [0.061, 0.501, 0.803],
      [0.099, 0.465, 0.778, -0.029],
    ],
    0.171,
    5,
  )
  b.loft(
    patina.onyx,
    [
      [0.126, 0.4, 0.71, -0.046],
      [0.15, 0.035, 0.04],
    ],
    0.192,
    5,
  )
  return b.finish()
}
function barrage(root, low) {
  const o = new T.Object3D(),
    random = rng(88152)
  const instance = (g, n, name) => {
    const m = new T.InstancedMesh(
      g,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      n,
    )
    root.add(m)
    m.name = name
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return m
  }
  const arrowsInAir = instance(arrows(), 93, 'The blind volley')
  const men = Array.from({ length: low ? 78 : 142 }, () => [
    random(),
    random(),
    random(),
    random(),
    random(),
    random(),
  ])
  const rubble = instance(chips(), men.length, 'Displaced pavement')
  const ash = instance(new T.OctahedronGeometry(0.087, 0), men.length, 'Ash of the sworn')
  ash.material.vertexColors = false
  ash.material.color.setRGB(0.92, 0.38, 0.155)
  function push(m, x, y, z, sx, sy, sz, p, q, r) {
    o.position.set(x, y, z)
    o.scale.set(sx, sy, sz)
    o.rotation.set(p, q, r, 'YXZ')
    o.updateMatrix()
    m.setMatrixAt(m.count++, o.matrix)
  }
  const stream = [arrowsInAir, rubble, ash]
  return (a, t, tip) => {
    for (const m of stream) m.count = 0
    const bow = a.marks[1],
      last = a.marks[a.fired - 1]
    if (bow && t > bow.time - 0.51 && t < bow.time + 0.93) {
      for (let i = 0; i < 93; i++) {
        const [r, w, g] = men[i % men.length],
          d = t - bow.time
        const x = ((i % 31) - 15) * 0.91 + 0.35 * r,
          z = bow.v + ((i % 3) - 1) * bow.span + (w - 0.5) * 2.6
        if (x * x + z * z > 185) continue
        // Fire from the opposite bank. Stagger the release, not the hit.
        // Local -Y is the broadhead, so its tangent points along the flight.
        const startX = x > 0 ? -10.15 : 10.15,
          startZ = (i % 4) * 3.52 - 8.03
        const dx = x - startX,
          dz = z - startZ,
          arc = 18 + 6 * g
        const k = min(1, 1 + d / (0.51 - 0.075 * r))
        if (k < 0) continue
        const y = (1 - k) * (1.81 + arc * k)
        const m = 1 - s(0.43, 0.86, d + 0.14 * g)
        push(
          arrowsInAir,
          startX + k * dx,
          y,
          startZ + k * dz,
          m,
          m,
          m,
          -Math.atan2(Math.hypot(dx, dz), 1.81 + arc * (2 * k - 1)),
          Math.atan2(dx, dz),
          0,
        )
      }
    }
    const summon = t >= 6.92 && t < 8.94
    const age = last ? t - last.time : 100
    const kind = summon ? -1 : last?.index
    const final = kind === 5
    for (let i = 0; i < men.length; i++) {
      const [u, v, w, r, b, c] = men[i],
        h = i % 2 ? 1 : -1
      const life = summon ? 1.16 : final ? 1.48 : kind >= 2 ? 0.86 : 0.44
      const d = (summon ? t - 6.92 : age) - (summon ? 0.82 : 0.052) * w
      if (d >= 0 && d < life && kind !== 1) {
        const l = d / life,
          k = 4 * l * (1 - l),
          angle = r * PI * 2
        let x, z
        if (summon) {
          x = (u - 0.5) * 16
          z = -8 - b * 4.8
        } else if (kind === 0) {
          x = last.u + ((i % 5) - 2) * last.span + u - 0.5
          z = last.v + (v - 0.5) * 4
        } else if (kind === 2) {
          x = last.u + h * last.span + cos(angle) * u * 2
          z = last.v + sin(angle) * u * 2
        } else if (final) {
          x = h * (i % 4 >= 2 ? 9.61 + v * 2 : 0.27 + v * 2.6)
          z = (u - 0.5) * 28
        } else {
          x = last.u + (u - 0.5) * 7.42
          z = (v - 0.5) * 23
        }
        if (x * x + z * z < 189) {
          const size =
            (0.26 + 0.83 * c) *
            (final ? 1.32 : summon ? 0.66 : kind === 0 ? 0.24 : 0.81) *
            (1 - s(0.59, 1, l))
          const y = k * (0.24 + b * b * (final ? 4.4 : summon ? 3.3 : kind === 0 ? 0.69 : 2.24))
          push(
            rubble,
            x + sin(angle) * l * 1.72,
            y,
            z + cos(angle) * l,
            size * 0.71,
            size,
            size * 1.09,
            (w - 0.5) * l * 7,
            angle,
            h * k * (0.2 + v * 1.69),
          )
        }
      }
      // Fallen embers return to the physical blade, then lose flight.
      if (t > 11.64 && t < 14.29) {
        const f = s(11.64 + u * 1.26, 13.7 + 0.56 * v, t),
          phi = 2 * PI * r
        const k = sin(PI * f)
        push(
          ash,
          tip.x * f + sin(phi) * 15 * (1 - f),
          tip.y * f + (1 - f) * (1 + 3 * b) + k * (c * 4),
          tip.z * f + cos(phi) * 15 * (1 - f),
          k * 0.53,
          k * (1 + 1.61 * c),
          k * 0.68,
          phi + f * 4,
          phi,
          f * 7,
        )
      } else if (t > 14.47 || summon) {
        const f = s(0, 1.29, (t > 14.47 ? t - 14.47 : t - 6.92) - u * 0.73)
        const k = sin(f * PI)
        if (k > 0.01)
          push(
            ash,
            (r - 0.5) * 22 + f * f * 1.61,
            v * 4 + f * (3 + 3 * b),
            -11 + 11 * c,
            k * 0.68,
            k * 2,
            k * 0.34,
            f * 6,
            c * 7,
            f * 5,
          )
      }
    }
    for (const m of stream) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
}
export function kingdomFX(parent, effects, pipe, texture) {
  const root = new T.Group(),
    ink = new T.Group()
  root.name = ink.name = 'Kingdom of the Dead'
  parent.add(root)
  effects.add(ink)
  const low = matchMedia('(pointer: coarse)').matches
  const u = {
    depthMap: pipe.depth,
    sceneColor: pipe.sceneColor,
    viewport: pipe.size,
    heroView: pipe.heroView,
    grain: { value: texture },
    clock: { value: 0 },
    quiet: { value: 0 },
    reverse: { value: 0 },
    locks: { value: [new T.Vector4(), new T.Vector4()] },
    orders: { value: [new T.Vector4(), new T.Vector4()] },
  }
  const city = ossuary(root, u)
  const army = musterArmy(root, u, low),
    titan = emperor(root, u),
    debris = barrage(root, low)
  const ground = layer(
    ink,
    surface(1, 1, (a, b) => [28 * a - 14, 0.034, 28 * b - 14]),
    u,
    court,
  )
  ground.name = 'Royal decree'
  ground.renderOrder = -1
  const plume = mist(ink, u),
    dustBank = breathingStone(ink, u)
  const tip = new T.Vector3()
  return (f, reduced, socket, camera) => {
    const a = f.cast
    root.visible = ink.visible = a?.id === 'kingdom'
    if (!root.visible) return
    const t = a.t
    root.rotation.y = ink.rotation.y = a.view
    u.clock.value = t
    u.quiet.value = +reduced
    const eye = camera.position
    u.reverse.value = s(-7, -1, (eye.x + f.ox) * sin(a.view) + (eye.z + f.oz) * cos(a.view))
    for (let k = 0; k < 2; k++) {
      const p = a.marks[a.fired - k]
      u.orders.value[k].set(p ? p.index : -1, p ? t - p.time : 0, p ? t - p.start : 0, 0)
      if (p) u.locks.value[k].set(p.u, p.v, p.r, p.span)
    }
    const hit = a.marks[a.fired - 1]
    dustBank.visible = !!hit && hit.index !== 1 && t - hit.time < 0.81
    plume.visible = t > 6.39
    tip.copy(socket).applyAxisAngle(ink.up, -a.view)
    city(t)
    army(a, t)
    titan(a, t)
    debris(a, t, tip)
  }
}
