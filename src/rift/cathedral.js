import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, TAU, V } from '../mesh'
import { smooth } from '../combat'
const { PI, cos, sin, abs, max, sqrt, exp } = Math

// A shared rose-window cartoon, used by both the glass and its cast light.
// The radial leads divide each quatrefoil into jewel-coloured pieces.
export const roseGlass = `
vec3 roseGlass(vec2 p){
  float a=atan(p.y,p.x+.00001);
  float r=length(p);
  float sector=a*1.909859;
  float petal=abs(fract(sector+.5)-.5);
  float vein=abs(r-.55-.26*cos(6.283*petal));
  float iris=abs(r-.32-.061*cos(a*12.));
  float rim=abs(r-.889);
  float seam=min(min(vein,iris),min(rim,petal*r*.52));
  float lead=1.-smoothstep(.007,.012+clamp(fwidth(seam),.001,.025),seam);
  float cell=fract(floor(sector+.5)*.618+.32*step(.45,r)+.24*step(.65,r));
  vec3 blue=vec3(.045,.105,.61), plum=vec3(.45,.044,.36), ruby=vec3(.82,.044,.088);
  vec3 tint=mix(blue,plum,smoothstep(.15,.68,cell));
  tint=mix(tint,ruby,smoothstep(.59,.92,cell));
  tint=mix(tint,vec3(.072,.57,.83),1.-smoothstep(.026,.078,iris));
  tint=mix(tint,vec3(1.6,.67,.19),max(1.-smoothstep(.12,.165,r),1.-smoothstep(.008,.044,rim)));
  return mix(tint,vec3(.045,.021,.074),lead*.9);
}`
const vertexShader = `
 attribute float finish;
 varying float kind;
 varying vec3 n,point,viewRay;
 void main(){
   kind=finish;
   point=position;
   vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
   n=mat3(modelMatrix*instanceMatrix)*normal;
   viewRay=cameraPosition-world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`
const fragmentShader = `
 varying float kind;
 varying vec3 n,point,viewRay;
 uniform float toll,shine;
 ${roseGlass}
 void main(){
   vec3 N=normalize(n+vec3(.00001)), V=normalize(viewRay+.00001);
   vec3 L=normalize(vec3(-.5,.72,.37));
   float key=.45+.55*dot(N,L);
   float rim=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.);
   float broad=pow(max(.001,dot(N,normalize(L+V+.00001))),12.);
   float glint=pow(max(.001,dot(N,normalize(L+V+.00001))),65.);
   vec3 c=mix(vec3(.009,.008,.045),vec3(.118,.094,.213),key*key)+rim*vec3(.12,.047,.083);
   if(kind>2.5){
     vec2 p=point.xy;
     
     float a=atan(point.z,point.x+.00001);
     float band=abs(p.y+.84);
     float gold=1.-smoothstep(.03,.052,abs(band-.27-.16*cos(10.*a)));
     float stripe=pow(max(.0001,.5+.5*cos(7.*a+.9)),8.);
     c=mix(vec3(.065,.021,.035),vec3(.89,.37,.084),clamp(.18+key*.48+.24*stripe+.47*gold,0.,1.));
     c*=.4+.54*key+.35*stripe;
     c+=vec3(1.6,.82,.34)*(glint+.32*broad+.39*gold+.32*rim+toll*(.28+gold));
   }else if(kind>1.5){
     vec2 q=(point.xy-vec2(0.,6.67))/2.45;
     vec3 glass=roseGlass(q);
     if(length(q)>1.){
       vec2 uv=vec2(point.x*.63,point.y*.49);
       float facet=sin(3.14159*(uv.x+uv.y))*sin(3.14159*(uv.x-uv.y));
       glass=mix(vec3(.054,.076,.37),vec3(.52,.021,.088),step(.0,facet));
       glass*=.26+.81*smoothstep(.02,.36,abs(facet));
       glass+=vec3(.067,.16,.29)*max(0.,sin(9.*uv.x)*sin(22.*uv.y));
       glass+=vec3(.94,.46,.081)*(1.-smoothstep(.01,.055,abs(facet)));
     }
     float glassGrain=.91+.07*sin(point.y*32.+sin(point.x*29.))+.09*cos(point.x*15.+point.y*23.);
     float sunbeam=exp(-length(q)*1.78);
     c=glass*glassGrain*(.48+3.2*toll+shine+sunbeam*6.)+vec3(1.91,.88,.41)*sunbeam*sunbeam;
     c*=.47+.53*smoothstep(.03,1.96,point.y);
   }else if(kind>.5){
     c=vec3(.18,.065,.023)+vec3(1.,.49,.158)*(.5*key+.35*rim+.66*broad+.38*toll);
     c+=vec3(1.84,1.23,.57)*glint;
   }
   c+=vec3(.092,.047,.13)*smoothstep(10.,38.,length(viewRay));
   gl_FragColor=vec4(c,1.);
 }`

function stonework(touch) {
  const parts = []
  function add(g, kind, x = 0, y = 0, z = 0) {
    g.translate(x, y, z)
    g.setAttribute(
      'finish',
      new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(kind), 1),
    )
    parts.push(g)
  }
  function lathe(profile, kind, x = 0, y = 0, z = 0, segments = touch ? 12 : 20) {
    add(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        segments,
      ),
      kind,
      x,
      y,
      z,
    )
  }
  function rib(path, r, kind, steps = 18) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path), steps, r, touch ? 5 : 7), kind)
  }
  function arch(half, start, rise, r, kind, z, base = 0, x = 0) {
    for (const sign of [-1, 1]) {
      const path = []
      for (let i = 0; i <= 10; i++) {
        const t = i / 10
        path.push(new V(x + half * sign * (1 - t * t), start + rise * (1.44 * t - 0.44 * t * t), z))
      }
      rib(path, r, kind)
      if (start > base)
        lathe(
          [
            [r, 0],
            [r, start - base],
          ],
          kind,
          x + sign * half,
          base,
          z,
          8,
        )
    }
  }
  // Ribbed stone, a recessed sill and three nested mouldings.
  const half = 15.75 * Math.tan(PI / 12)
  lathe(
    [
      [0.76, -0.6],
      [0.77, 0.42],
      [0.58, 0.84],
      [0.55, 1.1],
      [0.37, 1.36],
      [0.38, 6.76],
      [0.63, 7.2],
      [0.44, 7.55],
      [0.36, 9.3],
      [0.19, 10.48],
      [0.01, 11.92],
    ],
    0,
    half,
  )
  for (const y of [0.54, 1.25, 6.87, 7.42, 9.25])
    lathe(
      [
        [0.4, -0.16],
        [0.58, -0.04],
        [0.57, 0.065],
        [0.4, 0.15],
      ],
      1,
      half,
      y,
    )
  arch(3.78, 5.54, 5.27, 0.37, 0, 0.08)
  arch(3.72, 5.52, 5.22, 0.084, 1, 0.47)
  arch(3.36, 5.3, 4.8, 0.14, 1, 0.19)
  arch(3.14, 5.29, 4.63, 0.12, 0, 0.08)
  add(
    surface(52, 2, (u, v) => {
      const dx = 2 * u - 1,
        t = sqrt(1 - abs(dx))
      return [dx * 3.21, v * (5.32 + 4.73 * (1.44 * t - 0.44 * t * t)), -0.11]
    }),
    2,
  )
  for (const side of [-1, 1]) arch(1.51, 2.29, 1.89, 0.105, 0, 0.11, 0, side * 1.55)
  for (const x of [-2.31, -0.79, 0.79, 2.31]) arch(0.75, 2.29, 0.8, 0.053, 1, 0.1, 0, x)
  for (const r of [2.32, 2.48])
    add(new T.TorusGeometry(r, r > 2.4 ? 0.145 : 0.051, 6, 64), r > 2.4 ? 0 : 1, 0, 6.67, 0.16)
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    const flower = []
    for (let k = 0; k <= 16; k++) {
      const q = (k * TAU) / 16,
        x = 0.257 * sin(q),
        y = 1.39 + 0.83 * cos(q)
      flower.push(new V(y * cos(a) - x * sin(a), 6.67 + y * sin(a) + x * cos(a), 0.185))
    }
    rib(flower, 0.045, 1, touch ? 10 : 18)
  }
  add(new T.TorusGeometry(0.51, 0.095, 6, 36), 1, 0, 6.67, 0.19)
  for (const side of [-1, 1]) {
    rib([new V(side * 3.4, 5.83, 0.19), new V(side * 2.96, 5.17, 1.06), new V(0, 4.19, 1.62)], 0.107, 1)
  }
  lathe(
    [
      [0.13, -1.5],
      [0.125, 0],
    ],
    1,
    0,
    4.2,
    1.62,
  )
  const bay = mergeGeometries(parts)
  parts.length = 0
  // Turned bronze shell, rolled mouth, throat, separate clapper and crown.
  lathe(
    [
      [0.02, -0.1],
      [0.19, -0.13],
      [0.46, -0.28],
      [0.59, -0.48],
      [0.66, -0.95],
      [0.86, -1.28],
      [1.11, -1.47],
      [1.13, -1.55],
      [0.97, -1.59],
      [0.69, -1.34],
      [0.51, -1.06],
      [0.4, -0.53],
      [0.02, -0.42],
    ],
    3,
    0,
    0,
    0,
    touch ? 28 : 48,
  )
  lathe(
    [
      [0.04, -0.34],
      [0.06, -1.46],
      [0.18, -1.56],
      [0.177, -1.72],
      [0.03, -1.83],
    ],
    1,
  )
  lathe(
    [
      [0.088, 0.12],
      [0.225, 0.035],
      [0.2, -0.134],
      [0.09, -0.19],
    ],
    1,
  )
  for (const [y, r] of [
    [-0.43, 0.588],
    [-1.27, 0.869],
    [-1.48, 1.13],
  ]) {
    add(new T.TorusGeometry(r, 0.047, 6, 32).rotateX(PI / 2), 1, 0, y)
  }
  return [bay, mergeGeometries(parts)]
}

export function cathedral(arena, touch) {
  const uniforms = { toll: { value: 0 }, shine: { value: 0 } }
  const mat = new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: T.DoubleSide })
  const [bays, bells] = stonework(touch).map((geo) => {
    const mesh = new T.InstancedMesh(geo, mat, 12)
    mesh.frustumCulled = false
    mesh.visible = false
    arena.add(mesh)
    return mesh
  })
  bays.name = 'Apse • rose windows'
  bells.name = 'Apse • bronze peal'
  const obj = new T.Object3D(),
    swing = new T.Matrix4()
  return (f, cam, pulse) => {
    const a = f.cast
    bays.visible = bells.visible = a?.id === 'cathedral'
    if (!bays.visible) return
    const t = a.t
    uniforms.toll.value = pulse
    uniforms.shine.value = 0.34 * smooth(3.97, 5.32, t)
    bays.count = bells.count = 0
    let tilt = 0
    for (const beat of a.beats) {
      const d = t - beat
      if (d > -0.39) tilt += 0.65 * cos(d * 7.1) * exp(-abs(d) * 2.78) * smooth(-0.39, -0.16, d)
    }
    for (let j = 0; j < 12; j++) {
      const angle = a.yaw + (j * TAU) / 12
      const front = -cos(angle - cam.yaw)
      const delay = 0.36 * (0.5 - 0.5 * cos(angle - a.yaw))
      const rise = smooth(0.01 + delay, 0.85 + delay, t) * (1 - smooth(5.73 + delay, 6.9, t))
      const h = rise * (1 - smooth(-0.06, 0.53, front))
      if (h < 0.001) continue
      obj.position.set(-15.75 * sin(angle), -13.2 * (1 - h), -15.75 * cos(angle))
      obj.rotation.set(0, angle, 0)
      obj.scale.set(1, j % 2 ? 0.87 : 1.1, 1)
      obj.updateMatrix()
      bays.setMatrixAt(bays.count++, obj.matrix)
      swing.makeRotationZ((j % 2 ? 1 : -1) * tilt).setPosition(0, 2.76, 1.62)
      bells.setMatrixAt(bells.count++, obj.matrix.multiply(swing))
    }
    bays.instanceMatrix.needsUpdate = bells.instanceMatrix.needsUpdate = true
  }
}

// Sheets of refracted light lift off the gilded seams. The glass fragments
// retain the same lane origin and fall back before the next toll.
export const echoInk = `
 #elif FORM==25
   float rays=.19+.58*flow(vec2(1.03*u,.028*v),time*.23).x+.23*sin(u*78.+1.7*v);
   vec3 normal=normalize(cross(dFdx(viewP),dFdy(viewP))+vec3(.000001));
   float chord=abs(dot(normal,normalize(viewP+.00001)));
   alpha*=smoothstep(.0,.26,bell)*(1.-smoothstep(.05,1.,v))*max(.0,rays);
   alpha*=smoothstep(.02,.54,chord)*smoothstep(.0,.094,v);
   c+=vec3(.98,.71,.41)*pow(max(.00001,rays),4.);
 #elif FORM==23
    vec2 xy=vec2(localP.z,localP.y);
    float shaft=flow(vec2(.14*xy.x,.024*xy.y-time*.18),time*.31).x;
    float pulse=.52+.48*cos(4.18879*xy.x);
    c=mix(dye.rgb,vec3(1.76,.75,.16),pow(max(.001,shaft),3.));
    alpha*=pow(max(.001,1.-v),2.)*(.19+.64*shaft+.32*pulse);
    c+=vec3(1.15,.53,.19)*exp(-v*12.);
 #elif FORM==24
    float shine=abs(dot(normalize(cross(dFdx(viewP),dFdy(viewP))+.00001),normalize(viewP+.00001)));
    c=dye.rgb*(.42+.54*shine)+vec3(1.48,.73,.28)*pow(max(.0001,shine),7.);
`
export function echoes(pool, touch, seeds) {
  const shaft = pool(
    'Clerestory',
    surface(38, 12, (u, v) => {
      const a = TAU * u,
        r = 1.83 + v * 1.65
      return [cos(a) * r, -7.52 * v + sin(a) * r, 12.1 * v + 0.46 * sin(a) * r]
    }),
    12,
    25,
    false,
    0,
  )
  const curtain = pool(
    'Refraction',
    surface(88, 6, (u, v) => [v * v * 0.24, v, 2 * u - 1]),
    14,
    23,
    false,
    1,
  )
  const chip = pool(
    'Champleve',
    surface(5, 4, (u, v) => {
      const r = sin(PI * v)
      return [cos(TAU * u) * r, v * 2 - 1, 0.43 * sin(TAU * u) * r]
    }),
    176,
    24,
    true,
    2,
  )
  const glass = [
    [0.12, 0.34, 1.28],
    [1.31, 0.048, 0.116],
    [0.97, 0.22, 0.59],
    [1.84, 0.92, 0.31],
  ]
  return (a, f, cam) => {
    const c = cos(a.yaw),
      s = sin(a.yaw)
    const opening = smooth(0.3, 1.04, a.t) * (1 - smooth(5.37, 6.11, a.t))
    const flash = max(exp(-abs(a.t - 2.6) * 7), exp(-abs(a.t - 3.97) * 7), exp(-abs(a.t - 5.32) * 7))
    for (let j = 0; j < 12; j++) {
      const angle = a.yaw + (j * TAU) / 12
      const facing = smooth(0.08, 0.79, cos(angle - cam.yaw))
      const k = j % 2 ? 0.87 : 1.1
      shaft(
        -15.44 * sin(angle) - f.ox,
        6.67 * k,
        -15.44 * cos(angle) - f.oz,
        1,
        k,
        1,
        angle,
        0,
        0,
        glass[j % 2 ? 0 : 3],
        facing * opening * (0.31 + flash * 0.54),
      )
    }
    for (let i = 0; i < 3; i++) {
      const age = a.t - a.beats[i]
      if (age < -0.15 || age > 0.8) continue
      const lift = smooth(-0.12, 0.054, age) * (1 - smooth(0.09, 0.57, age))
      for (let j = -3; j <= 3; j++) {
        const mid = j * 5 + (i === 1 ? 2.5 : 0)
        if (abs(mid) > 13.5) continue
        for (let k = -1; k <= 1; k += 2) {
          const u = mid + k * 1.28
          if (abs(u) > 13.5) continue
          const half = sqrt(13.5 ** 2 - u * u)
          curtain(
            c * u - f.ox,
            0.028,
            -s * u - f.oz,
            k,
            max(0.01, lift) * (i === 2 ? 5.7 : 3.7),
            half,
            a.yaw,
            0,
            0,
            glass[(i + 1) % 3],
            lift * 0.91,
          )
        }
        if (age < 0) continue
        const n = touch ? 12 : 28
        for (let k = 0; k < n; k++) {
          const [p, q, w, b] = seeds[(k + (j + 3) * 29) % seeds.length]
          const u = mid + (p - 0.5) * 2.72
          if (abs(u) >= 13.5) continue
          const v = (q * 2 - 1) * sqrt(13.5 ** 2 - u * u)
          const h = age * (6 + 8 * w - 20 * age)
          if (h < 0) continue
          const r = 0.035 + 0.084 * b
          chip(
            c * u + s * v - f.ox,
            0.086 + h,
            -s * u + c * v - f.oz,
            r,
            r * 2.7,
            r,
            age * 6 + k,
            age * 11,
            b * 6 + age * 5,
            glass[k % 4],
            1 - smooth(0.29, 0.72, age),
          )
        }
      }
    }
  }
}
