import * as T from 'three'
import { mesh, surface, V, TAU, rng } from '../mesh'
import { smooth, lerp } from '../combat'
import { guard } from './guard'
import { station, riseAt } from './retainers'
import { armaments } from './armaments'
const { cos, sin, max, min, PI } = Math
export const haze = `
 uniform sampler2D depthMap,grain,sceneColor;
 uniform vec2 viewport;
 uniform vec3 heroView;
 uniform float clock,quiet;
 varying vec3 view,P;
 const vec3 coal=vec3(.008,.003,.017),ox=vec3(.246,.004,.033),red=vec3(1.82,.029,.087),milk=vec3(3.,1.38,.92);
 float lin(float z){return 10.8/max(.001,180.-179.94*z);}
 float gap(){return lin(texture2D(depthMap,gl_FragCoord.xy/viewport).x)-lin(gl_FragCoord.z);}
 float noise(vec2 q){return .71*texture2D(grain,q).r+.29*texture2D(grain,q*2.81).g;}
 float clearSight(){
   vec2 off=view.xy*heroView.z/min(-.01,view.z)-heroView.xy;
   return max(smoothstep(.12,.89,length(off*vec2(1.,.62))),smoothstep(-.2,.28,heroView.z-view.z));
 }
`
// A spreading shadow from the point of the sword, then a separate
// contract for each hit. The ash never moves the edge of a live warning.
const inlay =
  haze +
  `
 uniform vec2 tip,axis,base,shape;
 uniform vec4 imprint;
 uniform vec2 scar;
 uniform vec4 graves[3],feet[3];
 uniform float index,progress,phase,arc,inner;
 void main(){
  vec2 p=P.xz;
  if(length(p)>13.89||gap()<-.017)discard;
  float wind=noise(p*.112+vec2(.036,-.021)*clock);
  float h=clock-.46;
  vec2 origin=p-tip;
  float r=length(origin);
  float wake=smoothstep(-.03,.024,h)*(1.-smoothstep(.08,.49,h));
  float front=r-h*8.+(wind-.5)*.46;
  vec3 col=mix(coal,red,.73*(1.-smoothstep(.01,.26,abs(front))));
  float alpha=wake*(1.-smoothstep(.085,1.,abs(front+.46)));
  for(int i=0;i<3;i++){
    vec4 q=graves[i];
    vec2 v=q.xy-tip;
    float k=clamp(dot(origin,v)/max(.001,dot(v,v)),0.,1.);
    float side=dot(origin,vec2(v.y,-v.x))/max(.001,length(v))-.38*sin(k*6.28)*sin(k*3.14);
    float width=.23+.25*sin(3.14*k)+.17*wind;
    float branch=abs(side+.25*(wind-.5))/width;
    float a=(1.-smoothstep(.68,1.,branch))*(1.-smoothstep(q.z,q.z+.07,k))*q.w;
    a*=step(0.,dot(origin,v))*step(dot(origin,v),dot(v,v));
    col=mix(col,mix(coal,red,.55*smoothstep(.56,.79,branch)),a);
    alpha=max(alpha,a);
    float d=length(feet[i].xy-p)/max(.05,feet[i].z)+.56*(wind-.55);
    float foot=(1.-smoothstep(.42,1.13,d))*feet[i].w;
    col=mix(col,coal+ox*pow(max(.001,wind),4.)*2.,foot);
    alpha=max(alpha,foot);
  }
  // Keep the previous contact below the new warning. The mark is fixed
  // to the lock even if the player is already out of reach.
  if(scar.x>=0. && scar.y<.57){
    vec2 q=p-imprint.xy;
    vec2 m=vec2(dot(q,vec2(imprint.w,-imprint.z)),dot(q,imprint.zw));
    float age=scar.y;
    float burn=(1.-smoothstep(.017,.17,age))*(1.-quiet*.57);
    float split=abs(m.x+.035*(wind-.5));
    float brush=length(m*vec2(1.38,.47))+.42*(wind-.5);
    float rim=split+.064*abs(m.y);
    vec3 shine=vec3(1.83,.077,.028);
    if(scar.x==0.){
      brush=length(vec2(1.57*m.x,(m.y+.76)*.42))+.34*(wind-.5);
      rim=split+.031*abs(m.y+.65);
    }else if(scar.x==1.){
      vec2 h=m+vec2(0.,2.19);
      float angle=atan(h.x,h.y+.0001);
      float r=length(h);
      brush=1.57*abs(r-2.39)+.76*(wind-.5)+max(0.,abs(angle)-1.21)*2.45;
      brush+=1.54*smoothstep(-.21,.36,angle-1.66*smoothstep(.0,.19,age));
      rim=abs(r-2.66+.18*sin(angle*2.2))+.06*abs(angle);
      shine=vec3(.67,.124,.211);
    }else{
      brush=length(m*vec2(.64,.67))+.53*(wind-.5);
      rim=abs(m.x+.22*(wind-.5)+.047*sin(m.y*14.));
    }
    float soot=(1.-smoothstep(.58,1.42,brush))*(1.-smoothstep(.138,.55,age));
    vec3 cut=mix(coal,ox,.38*wind)+shine*(.22*burn+.85*(1.-smoothstep(.013,.085+.065*burn,rim)));
    cut*=.57+.52*wind;
    col=mix(col,cut,soot);alpha=max(alpha,soot);
  }
  if(index>-.5){
    vec2 q=p-base;
    vec2 m=vec2(dot(q,vec2(axis.y,-axis.x)),dot(q,axis));
    float l=length(q), s=shape.x;
    float d=max(abs(m.x)-s,max(-.24-m.y,m.y-shape.y-.24));
    float flow=m.y/max(.01,shape.y);
    if(index==1.){
      float a=abs(atan(m.x,m.y+.000001));
      d=max(max(l-s,inner-l),(a-arc)*l);
      flow=(atan(m.x,m.y+.000001)/arc+1.)*.5;
    }
    if(index==2.){d=l-s;flow=1.-l/s;}
    float aa=max(.018,fwidth(d));
    float tell=(1.-smoothstep(-aa,aa,d))*smoothstep(0.,.081,progress)*(1.-smoothstep(-.015,.086,phase));
    float boundary=1.-smoothstep(.014,.018+aa,abs(d+.061));
    float arrival=1.-smoothstep(.0,.17,abs(flow-progress));
    float pressure=smoothstep(.66,.99,progress);
    float hot=(1.-smoothstep(.014,.105,abs(phase)))*(1.-quiet*.67);
    // Directional inlay. Etched fletching on the spear, feathered quills
    // on the fan, a split axe head on the landing and the katana's fuller.
    float crosswise=abs(m.x)/s;
    float blade=1.-smoothstep(.02,.045+aa,abs(abs(m.x)-.25*(1.-abs(flow-.5)*2.)));
    float notch=abs(fract(.87*m.y+crosswise*.65)-.5);
    float inlay=(1.-smoothstep(.015,.04+aa,notch))*smoothstep(.42,.89,crosswise);
    if(index==1.){
      float tooth=abs(fract(17.*flow+l*.36)-.5);
      inlay=(1.-smoothstep(.13,.14+aa,tooth))*smoothstep(1.8,3.37,l);
      blade=1.-smoothstep(.012,.023+aa,abs(l-2.96));
    }else if(index==2.){
      float spur=abs(dot(m/max(.0001,l),vec2(.71,.71)));
      blade=1.-smoothstep(.03,.061+aa,abs(abs(m.x)-.42*abs(m.y)));
      inlay=pow(max(.0001,min(spur,1.)),6.)*smoothstep(.1,1.9,l);
    }else if(index==3.){
      inlay=(1.-smoothstep(.06,.09+aa,abs(crosswise-.59+.07*sin(4.*m.y))));
      blade=1.-smoothstep(.013,.029+aa,abs(m.x));
    }
    vec3 banner=mix(coal,ox,.65+.27*wind)+red*(.04+.075*pressure+.136*arrival+.16*inlay+.25*blade);
    banner+=boundary*mix(vec3(1.05,.19,.108),milk,.48*pressure);
    banner+=hot*vec3(.24,.013,.023);
    if(index<3.) {
      banner=mix(banner,banner*vec3(.51,.29,.48),.96*(1.-boundary));
      tell*=1.-smoothstep(-.021,.04,phase);
    }
    col=mix(col,banner,tell);alpha=max(alpha,tell*(.69+.12*pressure+.18*boundary));
  }
  if(alpha<.007)discard;
  gl_FragColor=vec4(col,alpha);
 }`
const ribbons =
  haze +
  `
 varying vec3 attr;
 varying vec2 st;
 void main(){
  float depth=gap();
  if(depth<-.006||view.z>-.1||P.y<.0)discard;
  float x=st.x,y=st.y,kind=attr.x;
  float n=noise(vec2(.73*x-clock*1.21,.33*y+attr.z));
  float vein=noise(vec2(1.14*x-clock*.65,.81*y+attr.z));
  float contour=smoothstep(0.,.1,x)*(1.-smoothstep(.83,1.,x));
  float ridge=smoothstep(.6,.79,y+.13*(n-.5));
  float trim=1.-smoothstep(.014,.049,abs(y-.829-.043*(n-.5)));
  float ink=smoothstep(.18,.44,n*.41+y*.59+.14*contour);
  float tang=pow(max(.0001,sin(3.14159265*y)),.69);
  float opacity=attr.y*contour*ink;
  vec3 col=mix(coal,ox,.4*vein+.38*y);
  col=mix(col,red,ridge*(.49+.45*vein))+milk*trim;
  if(kind<.5){
    // Turbulent, layered, curling grave vapour. Soft intersections.
    opacity=attr.y*contour*tang*smoothstep(.23,.64,.61*n+.39*vein)*smoothstep(0.,.21,depth);
    col=coal+vec3(.092,.026,.059)*vein+ox*pow(max(.001,n),5.);
  }else if(kind<1.5){
    opacity*=tang;col=mix(coal,red,vein*.5)+red*trim*.71;
  }else if(kind>2.5){
    // A split in the image, restricted to the inside of the killing stroke.
    vec2 screen=gl_FragCoord.xy/viewport;
    vec2 uv=clamp(screen+(1.-quiet)*vec2(-.009,.016)*attr.y*(vein-.31)*tang,.002,.998);
    col=mix(texture2D(sceneColor,uv).rgb*.67,coal,smoothstep(.21,.47,y));
    col=mix(col,red,ridge)+milk*trim*1.48;
    opacity*=smoothstep(.0,.019,1.-y);
  }
  opacity*=mix(.27,1.,clearSight());
  if(opacity<.01)discard;
  gl_FragColor=vec4(col,opacity);
 }`
export function layer(root, g, u, frag, extra = '', body = '') {
  const m = mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      uniforms: u,
      vertexShader: `
      varying vec3 view,P;
      ${extra}
      void main(){P=position;view=(modelViewMatrix*vec4(P,1.)).xyz;
      gl_Position=projectionMatrix*vec4(view,1.);${body}}`,
      fragmentShader: frag,
    }),
    root,
  )
  m.material.forceSinglePass = true
  m.frustumCulled = false
  return m
}
// One variable stream for all high-curvature volumes. Cross sections
// rotate with the wake to avoid presenting a flat strip end-on.
function stream(root, u) {
  const rows = 30,
    cols = 9,
    capacity = 35,
    count = (rows + 1) * (cols + 1)
  const g = new T.BufferGeometry(),
    index = []
  const pos = new T.BufferAttribute(new Float32Array(capacity * count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const attr = new T.BufferAttribute(new Float32Array(capacity * count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const uv = []
  for (let j = 0; j < capacity; j++)
    for (let k = 0; k <= rows; k++)
      for (let l = 0; l <= cols; l++) {
        uv.push(k / rows, l / cols)
        const n = j * count + k * (cols + 1) + l
        if (l * k) index.push(n - cols - 2, n - 1, n, n, n - cols - 1, n - cols - 2)
      }
  g.setAttribute('position', pos)
  g.setAttribute('paint', attr)
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  const m = layer(
    root,
    g,
    u,
    ribbons,
    'attribute vec3 paint; varying vec3 attr; varying vec2 st;',
    'attr=paint;st=uv;',
  )
  m.renderOrder = 6
  m.name = 'Blood and soot'
  let n = 0
  const point = new V()
  function band(kind, amount, fn) {
    if (amount < 0.01) return
    const seed = (n / count) * 0.31
    for (let k = 0; k <= rows; k++) {
      const t = k / rows,
        fall = sin(PI * t)
      for (let l = 0; l <= cols; l++) {
        const v = l / cols
        fn(point, t, v, fall)
        pos.setXYZ(n, point.x, point.y, point.z)
        attr.setXYZ(n++, kind, amount, seed)
      }
    }
  }
  return {
    band,
    begin() {
      n = 0
    },
    finish() {
      m.visible = n > 0
      g.setDrawRange(0, (n / count) * rows * cols * 6)
      if (n)
        for (const b of [pos, attr]) {
          b.clearUpdateRanges()
          b.addUpdateRange(0, n * 3)
          b.needsUpdate = true
        }
    },
  }
}
// Copy the bone palette at three distinct instants. The live animator is
// never rewound and the sword, sheath, grip and fringe travel with the pose.
// One shared silhouette includes all rigid fittings. Reserve a palette slot
// for each fitting, so the three trails cost three draws in total.
export function silhouette(boss) {
  const skin = boss.root.getObjectByProperty('isSkinnedMesh', true)
  const skeleton = skin.skeleton,
    rigid = [],
    positions = [],
    normals = [],
    ids = [],
    weights = [],
    indices = []
  boss.root.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry,
      { position, normal, skinIndex, skinWeight } = geo.attributes
    const start = positions.length / 3,
      slot = skeleton.bones.length + rigid.length
    if (!o.isSkinnedMesh) rigid.push(o)
    for (let j = 0; j < position.count; j++) {
      positions.push(position.getX(j), position.getY(j), position.getZ(j))
      normals.push(normal.getX(j), normal.getY(j), normal.getZ(j))
      if (o.isSkinnedMesh) {
        for (let k = 0; k < 4; k++) {
          ids.push(skinIndex.getComponent(j, k))
          weights.push(skinWeight.getComponent(j, k))
        }
      } else {
        ids.push(slot, 0, 0, 0)
        weights.push(1, 0, 0, 0)
      }
    }
    if (geo.index) for (const j of geo.index.array) indices.push(start + j)
    else for (let j = 0; j < position.count; j++) indices.push(start + j)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('links', new T.Float32BufferAttribute(ids, 4))
  g.setAttribute('mass', new T.Float32BufferAttribute(weights, 4))
  g.setIndex(indices)
  return { skin, rigid, g }
}
export function exposure(root, skin, rigid, g, grain, lifetime = 0.535, opacity = 1) {
  const bones = Array.from({ length: skin.skeleton.bones.length + rigid.length }, () => new T.Matrix4())
  const u = {
    bones: { value: bones },
    grain: { value: grain },
    opacity: { value: opacity },
    age: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 links,mass;
      uniform mat4 bones[${bones.length}];
      varying vec3 pt,N;
      void main(){
        mat4 m=bones[int(links.x)]*mass.x+bones[int(links.y)]*mass.y+
          bones[int(links.z)]*mass.z+bones[int(links.w)]*mass.w;
        pt=(m*vec4(position,1.)).xyz;
        N=normalMatrix*mat3(m)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
      }`,
    fragmentShader: `
      varying vec3 pt,N;
      uniform sampler2D grain;
      uniform float age, opacity;
      void main(){
        float n=texture2D(grain,pt.xy*.39+pt.z*.14).r;
        float keep=.99-age*1.19+n*.58-.33*pt.y;
        if(keep<=0.||!gl_FrontFacing)discard;
        float rim=pow(max(.0001,1.-min(1.,abs(normalize(N+vec3(.00001)).z))),2.);
        vec3 col=mix(vec3(.029,.002,.025),vec3(2.39,.046,.103),min(1.,rim+.43*(1.-smoothstep(.0,.08,keep))));
        gl_FragColor=vec4(col,(1.-age)*.84*opacity);
      }`,
  })
  mat.forceSinglePass = true
  const group = mesh(g, mat, root)
  group.frustumCulled = false
  group.name = 'Yatsufusa • negative'
  let born = -1
  return {
    group,
    reset() {
      born = -1
      group.visible = false
    },
    update(f, time) {
      if (born < 0 && time >= 0 && time < 0.051) {
        born = f.cast.t
        group.position.set(f.ox, 0, f.oz)
        for (let j = 0; j < skin.skeleton.bones.length; j++)
          bones[j]
            .multiplyMatrices(skin.skeleton.bones[j].matrixWorld, skin.skeleton.boneInverses[j])
            .multiply(skin.bindMatrix)
        for (let j = 0; j < rigid.length; j++)
          bones[skin.skeleton.bones.length + j].copy(rigid[j].matrixWorld)
      }
      const age = smooth(0.03, lifetime, f.cast.t - born)
      group.visible = born > 0 && age < 1
      u.age.value = age
      return group.visible ? age : -1
    },
  }
}
// Folded ash flakes and slivers of dark glass. Deterministic ballistic paths.
function ashes(root) {
  const rand = rng(29181)
  const g = surface(3, 3, (u, v) => [(v - 0.5) * sin(PI * u), u - 0.5, 0.18 * sin(PI * v) + 0.27 * u * u])
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const embers = new T.InstancedMesh(g, mat, 144)
  root.add(embers)
  embers.frustumCulled = false
  embers.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const o = new T.Object3D(),
    colors = [0x100a19, 0x290918, 0x910d2c, 0x120d1a, 0xdd2642, 0x331022]
  const seed = Array.from({ length: 144 }, (_, i) => {
    embers.setColorAt(i, new T.Color(colors[i % 6]))
    return [rand(), rand(), rand(), rand()]
  })
  return {
    begin() {
      embers.count = 0
    },
    emit(x, y, z, t, count, force = 1) {
      if (t < 0 || t > 0.71) return
      for (let j = 0; j < count; j++) {
        const k = embers.count++,
          [q, h, d, w] = seed[j]
        const v = max(0, t - h * 0.091),
          a = q * TAU + 3 * x
        const r = 0.11 + (d * 2.1 + 0.42) * force * v
        o.position.set(
          x + cos(a) * r,
          y + max(0.013, w * 0.3 + v * (h * 4.4 + 1.16 - 6 * v) * force),
          z + sin(a) * r,
        )
        const radius = (0.041 + w * 0.077) * force * (1 - smooth(0.23, 0.61, v)) * smooth(0, 0.035, v)
        o.scale.set(radius, radius * (1.65 + h), radius)
        o.rotation.set(v * (12 + q * 6), a, 0.56 * a + v * 7)
        o.updateMatrix()
        embers.setMatrixAt(k, o.matrix)
      }
    },
    finish() {
      embers.visible = embers.count > 0
      embers.instanceMatrix.needsUpdate = true
    },
  }
}
export function inkWake(scene, fx, pipe, grain, boss, { skin, rigid, g }) {
  const root = new T.Group(),
    veil = new T.Group()
  root.name = 'Three Before Me'
  veil.name = 'Retainers • ink'
  scene.add(root)
  fx.add(veil)
  const guards = riseAt.map((_, i) => guard(root, i, pipe, grain))
  const prints = [0, 1, 2].map(() => exposure(root, skin, rigid, g, grain))
  const three = () => riseAt.map(() => new T.Vector4())
  const u = {
    depthMap: pipe.depth,
    viewport: pipe.size,
    heroView: pipe.heroView,
    grain: { value: grain },
    sceneColor: pipe.sceneColor,
    clock: { value: 0 },
    quiet: { value: 0 },
    tip: { value: new T.Vector2() },
    scar: { value: new T.Vector2(-1, 0) },
    imprint: { value: new T.Vector4() },
    graves: { value: three() },
    feet: { value: three() },
    axis: { value: new T.Vector2() },
    base: { value: new T.Vector2() },
    shape: { value: new T.Vector2() },
    index: { value: -1 },
    progress: { value: 0 },
    phase: { value: 0 },
    arc: { value: 0 },
    inner: { value: 0 },
  }
  const floor = layer(
    veil,
    surface(1, 1, (x, y) => [28 * x - 14, 0.032, 28 * y - 14]),
    u,
    inlay,
  )
  floor.name = 'The last footfall'
  floor.renderOrder = 2
  const strikes = armaments(veil, u, haze, layer)
  const pen = stream(veil, u),
    dust = ashes(root),
    at = {},
    tip = u.tip.value
  const { band } = pen
  let last = null,
    stamp = -1
  function pulse(x, z, age, power, n) {
    // The advancing face of the impact folds over in torn, unequal lobes.
    if (age < 0 || age > 0.43) return
    for (let j = 0; j < n; j++) {
      const a = (j * TAU) / n,
        front = power * (1 - (1 - age / 0.46) ** 3)
      band(2, 1 - smooth(0.05, 0.42, age), (o, t, v, h) => {
        const q = a + ((t - 0.5) * TAU * 0.945) / n
        const r = front * (0.86 + 0.14 * sin(5 * q + 0.65) + 0.075 * sin(17 * q) + 0.19 * v)
        const y =
          (0.08 + 0.53 * h * h) *
          power *
          sin(PI * v) *
          sin((PI * age) / 0.43) *
          (0.39 + 0.22 * sin(6 * q))
        o.set(x + r * cos(q), 0.038 + y, z + r * sin(q))
      })
    }
  }
  return (f, reduced) => {
    const a = f.cast
    const live = a?.id === 'retainers'
    strikes.begin()
    root.visible = veil.visible = live
    if (!live) {
      if (last) {
        for (const e of prints) e.reset()
        dust.begin()
        dust.finish()
        pen.begin()
        pen.finish()
      }
      last = null
      return
    }
    const t = a.t
    if (last !== a || stamp > t) {
      for (const e of prints) e.reset()
      tip.set(
        a.origin.x - 0.156 * cos(a.yaw) + 0.377 * sin(a.yaw),
        a.origin.z + 0.156 * sin(a.yaw) + 0.377 * cos(a.yaw),
      )
    }
    last = a
    stamp = t
    if (t <= 3.965) tip.set(boss.tip.x + f.ox, boss.tip.z + f.oz)
    u.clock.value = t
    u.quiet.value = +reduced
    pen.begin()
    dust.begin()
    pulse(tip.x, tip.y, t - 0.46, 1.53, 5)
    dust.emit(tip.x, 0, tip.y, t - 0.46, reduced ? 7 : 14, 0.72)
    let mark = null
    for (let i = 0; i < 3; i++) {
      const p = a.marks[i],
        q = a.graves[i],
        delta = t - a.beats[i],
        age = t - riseAt[i]
      const weapon = guards[i](a, t)
      strikes.paint(i, p, delta, weapon, reduced)
      station(a, i, t, at)
      const { x, y, z } = at
      const spawn = smooth(-0.08, 0.19, age) - smooth(0.34, 0.96, age)
      u.graves.value[i].set(
        q.x,
        q.z,
        smooth(0.46, riseAt[i] + 0.09, t),
        smooth(0.46, 0.51, t) - smooth(0.14, 0.61, age),
      )
      u.feet.value[i].set(
        x,
        z,
        0.72 + 0.69 * spawn,
        (smooth(-0.08, 0.22, age) - smooth(0.13, 0.53, delta)) * (0.92 - 0.38 * y),
      )
      for (let j = 0; j < (reduced ? 2 : 3); j++) {
        const dissipate = smooth(0.081, 0.27, delta) - smooth(0.31, 0.62, delta)
        band(0, 0.93 * (spawn + dissipate), (o, s, v, h) => {
          const turn = (TAU * j) / 3 + s * 3.75 - t * 3.48 + v * 0.61
          const r = 0.17 + 0.74 * s + 0.62 * v * h
          o.set(
            x + r * sin(turn),
            0.022 + h * (0.27 + 1.05 * v + 0.6 * s) * (0.58 + 0.38 * sin(turn + s)) + s * dissipate,
            z + r * cos(turn),
          )
        })
      }
      dust.emit(q.x, 0, q.z, age, reduced ? 5 : 11, 0.69)
      dust.emit(x, 0.15, z, delta - 0.124, reduced ? 6 : 14, 0.75)
      // A tether rewinds from each dead body to the actual planted blade.
      if (t > 3.47 && t < 4.11) {
        station(a, i, a.beats[i] + 0.48, at)
        const k = smooth(3.47 + 0.06 * i, 4.095, t)
        band(1, sin(PI * k) ** 0.47, (o, s, v, h) => {
          const d = k * k + (1 - k) * s,
            arc = sin(PI * d)
          const side = sin(TAU * d + 2 * i) * arc * (0.6 + 0.08 * v)
          o.set(
            lerp(at.x, tip.x, d) + side,
            0.04 + d * 0.75 + arc * (0.31 + 0.26 * i) + h * 0.28 * v,
            lerp(at.z, tip.y, d) + side * 0.48,
          )
        })
      }
      if (!p || delta > 0.41) continue
      if (delta <= 0.16) mark = p
    }
    strikes.finish()
    const fin = a.marks[3]
    if (fin) {
      const d = t - fin.time
      if (d < 0.165) mark = fin
      for (let i = 0; i < 3; i++) {
        const e = prints[i],
          age = e.update(f, d + 0.166 - i * 0.069)
        if (age >= 0)
          dust.emit(e.group.position.x, 0.42, e.group.position.z, age - 0.059, reduced ? 4 : 11, 0.61)
      }
      dust.emit(fin.x, 0.29, fin.z, d, reduced ? 8 : 21, 1.19)
      // The black kerf opens at the lock, not at Kurome's landing place.
      // A knife-edge of porcelain light catches only its raised bevel.
      const slice = smooth(-0.076, 0.023, d)
      const w = slice * (1 - smooth(0.053, 0.358, d))
      for (const j of [0, 1, 2]) {
        band(j ? 1 : 3, w * (j ? 0.72 : 1), (o, s, v, h) => {
          const q = (s - 0.48) * slice
          const breadth = h * h * (0.45 + 0.13 * sin(PI * s)) * (1 - smooth(0.034, 0.32, d))
          const side = q * 5.97 + v * breadth + 0.08 * j
          const along = q * 1.47 + sin(PI * s) * 0.34 + (v - 0.5) * 0.91 * h
          o.set(
            fin.x + side * fin.c + along * fin.s,
            1.11 - 2.86 * q + v * breadth + 0.19 * j * (j === 2 ? -1 : 1),
            fin.z - side * fin.s + along * fin.c,
          )
        })
      }
      if (d > -0.18 && d < 0.23)
        band(1, smooth(-0.18, -0.064, d) * (1 - smooth(0, 0.227, d)), (o, b, v, h) => {
          const side = 1.07 * h * (v - 0.5)
          o.set(
            lerp(fin.sx, f.ox, b) + side * fin.c,
            0.37 + 0.54 * b + 0.33 * v * h,
            lerp(fin.sz, f.oz, b) - side * fin.s,
          )
        })
    }
    u.index.value = mark?.index ?? -1
    if (mark) {
      u.base.value.set(mark.sx, mark.sz)
      u.axis.value.set(mark.s, mark.c)
      u.shape.value.set(mark.r, mark.span ?? 0)
      u.arc.value = mark.arc ?? 0
      u.inner.value = mark.inner ?? 0
      u.phase.value = t - mark.time
      u.progress.value = 1 + u.phase.value / mark.lead
    }
    const hit = a.marks[a.fired - 1]
    u.scar.value.set(-1, 0)
    if (hit && hit.index < 3) {
      u.scar.value.set(hit.index, t - hit.time)
      u.imprint.value.set(hit.x, hit.z, hit.s, hit.c)
    }
    const focal = mark && mark.index < 3 && mark.time - t < 0.105 ? mark : hit
    if (focal && t - focal.time < 0.21)
      pipe.focusImpact(
        focal.x - f.ox,
        focal.index === 2 ? 0.21 : 0.96,
        focal.z - f.oz,
        t - focal.time,
        a.forces[focal.index] * (focal.index === 3 ? 0.43 : 1.14),
        false,
      )
    pen.finish()
    dust.finish()
  }
}
