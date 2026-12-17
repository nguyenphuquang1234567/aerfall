import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, V, TAU, sin, cos } from '../mesh'
import { smooth } from '../combat'
import { brush, contact } from './filigree'
// Archived Hollow Hart playback timings.
const hunts = [2.72, 5.48]

// The Hollow Hart. All sections face +Z in the mask's own frame, with the
// poll at the origin. The locks, lashes and antlers share one draw call.
const hide = 0,
  bone = 1,
  gilding = 2,
  socket = 3,
  ember = 4,
  horn = 5,
  mane = 6,
  ear = 7
function sculpt(small) {
  const pieces = []
  function part(kind, rows, cols, point) {
    const g = surface(small ? Math.max(4, Math.ceil(rows * 0.64)) : rows, cols, point)
    g.setAttribute(
      'coat',
      new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(kind), 1),
    )
    pieces.push(g)
  }
  // Loft along a tapered profile. Frame the long axis of each cross section
  // across the face, allowing the tines to curl out of its plane.
  function tine(kind, side, path, depth = 1, rows = 16) {
    const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new V(side * x, y, z)))
    const radii = path.map((p) => p[3])
    const frames = curve.computeFrenetFrames(rows, false)
    const origin = new V(),
      across = new V(),
      forward = new V()
    let width
    part(kind, rows, small ? 6 : 10, (u, v, i, j) => {
      if (!j) {
        curve.getPoint(u, origin)
        const t = u * (path.length - 1),
          n = Math.min(path.length - 2, Math.floor(t))
        width = radii[n] + (radii[n + 1] - radii[n]) * (t - n)
        const axis = curve.getTangent(u)
        across.set(-axis.y, axis.x, 0)
        if (across.lengthSq() < 0.001) across.copy(frames.normals[Math.round(u * rows)])
        across.normalize()
        forward.crossVectors(axis, across).normalize()
      }
      const a = width * cos(TAU * v),
        b = width * depth * sin(TAU * v)
      return [
        origin.x + across.x * a + forward.x * b,
        origin.y + across.y * a + forward.y * b,
        origin.z + across.z * a + forward.z * b,
      ]
    })
  }
  // Tapered skull, raised bridge, triangular black muzzle.
  const profile = [
    [-1.94, 0.04, 1.34, 0.03],
    [-1.86, 0.28, 1.34, 0.27],
    [-1.62, 0.39, 1.28, 0.49],
    [-1.18, 0.46, 0.92, 0.69],
    [-0.76, 0.56, 0.52, 0.88],
    [-0.42, 0.83, 0.22, 1.01],
    [-0.02, 0.98, 0.1, 1.08],
    [0.45, 0.94, 0.03, 1.01],
    [0.85, 0.78, -0.1, 0.92],
    [1.13, 0.42, -0.19, 0.63],
    [1.26, 0.02, -0.23, 0.03],
  ]
  part(hide, 30, small ? 26 : 48, (u, v) => {
    const k = u * (profile.length - 1),
      i = Math.min(profile.length - 2, Math.floor(k))
    const [y, w, z, d] = profile[i].map((x, j) => x + (profile[i + 1][j] - x) * (k - i))
    return [w * sin(v * TAU), y, z + d * cos(v * TAU)]
  })
  // Porcelain half-mask with a central keel and pointed cheek scallops.
  part(bone, 36, small ? 18 : 32, (u, v) => {
    const k = u * (profile.length - 1),
      i = Math.min(profile.length - 2, Math.floor(k))
    const [y, w, z, d] = profile[i].map((x, j) => x + (profile[i + 1][j] - x) * (k - i))
    const q = 2 * v - 1,
      b =
        q *
        (0.55 + 0.74 * smooth(0.2, 0.54, u) - 0.6 * smooth(0.55, 0.72, u) + 0.48 * smooth(0.79, 0.98, u))
    return [(w + 0.047) * sin(b), y + 0.024, (d + 0.055) * cos(b) + z + 0.096 * (1 - Math.abs(q))]
  })
  tine(
    socket,
    1,
    [
      [0, -1.92, 1.57, 0.012],
      [0, -1.69, 1.75, 0.32],
      [0, -1.52, 1.7, 0.02],
    ],
    0.59,
  )
  tine(
    gilding,
    1,
    [
      [0, -1.31, 1.79, 0],
      [0, -0.36, 1.38, 0.048],
      [0, 0.53, 1.21, 0.19],
      [0, 1.66, 0.18, 0.007],
    ],
    0.86,
  )
  tine(
    socket,
    1,
    [
      [0, -0.26, 1.44, 0],
      [0, 0.43, 1.32, 0.26],
      [0, 1.23, 0.78, 0.001],
    ],
    0.59,
  )
  tine(
    ember,
    1,
    [
      [0, -0.08, 1.52, 0],
      [0, 0.46, 1.49, 0.123],
      [0, 0.99, 1.16, 0],
    ],
    0.72,
  )
  for (const s of [-1, 1]) {
    tine(
      ear,
      s,
      [
        [0.71, 0.19, -0.4, 0.12],
        [1.38, 0.2, -0.43, 0.41],
        [1.92, 0.29, -0.42, 0.29],
        [2.67, 0.8, -0.23, 0],
      ],
      0.62,
    )
    tine(
      gilding,
      s,
      [
        [0.95, 0.28, -0.18, 0],
        [1.53, 0.49, -0.27, 0.066],
        [2.16, 0.55, -0.26, 0.049],
        [2.67, 0.8, -0.23, 0],
      ],
      0.63,
    )
    tine(
      hide,
      s,
      [
        [1.01, 0.11, -0.16, 0],
        [1.45, 0.18, -0.17, 0.19],
        [2.32, 0.61, -0.24, 0],
      ],
      0.44,
    )
    tine(
      socket,
      s,
      [
        [0.17, -0.4, 1.35, 0],
        [0.55, -0.19, 1.16, 0.22],
        [0.88, 0.06, 0.77, 0.19],
        [1.18, 0.36, 0.4, 0],
      ],
      0.69,
    )
    tine(
      ember,
      s,
      [
        [0.28, -0.36, 1.43, 0],
        [0.58, -0.21, 1.3, 0.089],
        [0.86, -0.01, 0.98, 0.054],
        [1.14, 0.25, 0.58, 0],
      ],
      0.75,
    )
    tine(
      gilding,
      s,
      [
        [0.18, -0.26, 1.37, 0],
        [0.49, 0.06, 1.21, 0.058],
        [0.89, 0.28, 0.81, 0.075],
        [1.29, 0.66, 0.4, 0],
      ],
      0.8,
    )
    tine(
      bone,
      s,
      [
        [0.79, -0.14, 0.72, 0.11],
        [0.86, -0.48, 0.66, 0.18],
        [0.66, -0.96, 0.81, 0.093],
        [0.58, -1.43, 1, 0],
      ],
      0.69,
    )
    tine(
      gilding,
      s,
      [
        [0.72, -0.37, 1.04, 0],
        [0.57, -0.67, 1.08, 0.045],
        [0.41, -0.91, 1.31, 0.013],
        [0.35, -1.39, 1.49, 0],
      ],
      0.73,
    )
    tine(
      socket,
      s,
      [
        [0.13, -1.84, 1.79, 0],
        [0.26, -1.67, 1.78, 0.066],
        [0.39, -1.57, 1.57, 0],
      ],
      0.94,
    )
    // Each beam forks twice, then sweeps back inwards like a royal arch.
    tine(
      horn,
      s,
      [
        [0.51, 0.6, -0.22, 0.39],
        [1.31, 1.25, -0.47, 0.28],
        [2.42, 1.49, -0.56, 0.236],
        [3.38, 2.09, -0.48, 0.174],
        [3.98, 3.12, -0.16, 0.099],
        [3.83, 4.18, 0.36, 0],
      ],
      0.91,
      32,
    )
    tine(
      horn,
      s,
      [
        [1.09, 1.18, -0.42, 0.21],
        [1.6, 1.94, -0.73, 0.157],
        [1.5, 2.92, -0.77, 0.094],
        [0.97, 3.68, -0.54, 0],
      ],
      1,
      22,
    )
    tine(horn, s, [
      [1.49, 2.36, -0.74, 0.115],
      [2.04, 2.89, -0.65, 0.068],
      [2.28, 3.62, -0.4, 0],
    ])
    tine(horn, s, [
      [2.4, 1.5, -0.55, 0.17],
      [2.95, 2.41, -0.79, 0.106],
      [2.94, 3.35, -0.67, 0],
    ])
    tine(horn, s, [
      [3.16, 1.93, -0.48, 0.18],
      [4.36, 2.16, -0.56, 0.12],
      [5.29, 2.73, -0.83, 0.05],
      [5.66, 3.34, -0.87, 0],
    ])
    tine(horn, s, [
      [4.36, 2.17, -0.54, 0.083],
      [4.94, 2.95, -0.38, 0.06],
      [5.07, 3.64, -0.12, 0],
    ])
    tine(
      gilding,
      s,
      [
        [0.53, 0.83, 0.11, 0.12],
        [1.22, 1.35, -0.18, 0.051],
        [2.42, 1.54, -0.3, 0.039],
        [3.38, 2.14, -0.3, 0.025],
        [3.99, 3.12, -0.067, 0],
      ],
      0.95,
      32,
    )
    // Sickle silhouette, drifting behind the skull. Separate locks inherit
    // progressively less of the head's motion towards their ends.
    for (let i = 0; i < (small ? 6 : 10); i++) {
      const k = i / (small ? 5 : 9),
        l = sin(i * 11.2)
      tine(
        mane,
        s,
        [
          [0.64, 0.6 - k * 0.9, -0.59, 0.3],
          [1 + 0.69 * k, -0.32 - 0.69 * k, -0.81 - 0.23 * l, 0.49],
          [1.06 + 1.16 * k, -1.2 - 0.64 * k, -1.08 - 0.54 * l, 0.38 - 0.12 * k],
          [0.16 + 3.25 * k, -3.22 + 1.89 * k, -1.71 + 0.39 * l, 0.21],
          [0.34 + 4.05 * k, -4.19 + 3.88 * k + 0.28 * l, -2.33 + 0.53 * l, 0],
        ],
        0.54,
        22,
      )
    }
  }
  const body = mergeGeometries(pieces)
  for (const g of pieces) g.dispose()
  return body
}

const vertex = `
attribute float coat;
varying vec3 world,N,local;
varying vec2 flowUV;
varying float part;
uniform float wind,age,growth;
void main(){
 vec3 p=position;
 float w=uv.x*uv.x;
 if(coat==6.){
   float k=sign(p.x);
   float sway=sin(5.3*age-uv.x*5.+position.z*2.8);
   p.x+=k*w*(.32*sway+.68*wind);
   p.y+=w*(.36*cos(age*4.1+position.x*2.)+.91*wind);
   p.z-=w*(.38*sway+wind);
 }else if(coat==7.){
   p.y+=w*(.14*sin(age*2.5+position.x)-.54*wind);
 }else if(coat==5.){
   p.x*=.38+.62*growth;
   p.y=.72+(p.y-.72)*growth;
 }
 vec4 scene=modelMatrix*vec4(p,1.);
 world=scene.xyz;
 N=mat3(modelMatrix)*normal;
 part=coat;
 local=p;
 flowUV=uv;
 gl_Position=projectionMatrix*viewMatrix*scene;
}`
const fragment = `
${brush}
${contact}
varying vec3 world,N,local;
varying vec2 flowUV;
varying float part;
uniform float age,appear,strike,free,wind;
uniform vec2 broken;
void main(){
 float gap=separation();
 if(gap<-.012)discard;
 vec3 n=normalize(N+vec3(1e-5)), v=normalize(cameraPosition-world+vec3(1e-5));
 if(dot(n,v)<0.)n=-n;
 float rim=pow(max(.001,1.-dot(n,v)),2.);
 float light=clamp(dot(n,vec3(-.47,.79,.39))*.54+.51,.0,1.);
 float sun=smoothstep(.39,.47,light);
 float u=flowUV.x;
 vec2 q=vec2(abs(local.x),local.y);
 vec2 swirl=ink(.21*q+vec2(.024*local.z,-.34*age),age*.54);
 float reveal=appear*1.64-.57-.13*local.y+.42*(swirl.x-.6);
 if(reveal<0.)discard;
 float side=local.x<0.?broken.x:broken.y;
 vec3 fire=mix(vec3(1.38,.041,.27),vec3(.068,1.54,1.63),free);
 vec3 cold=mix(vec3(.55,.087,1.45),vec3(.052,.93,1.37),side);
 vec3 gold=vec3(1.51,.73,.215);
 vec3 c=vec3(.011,.002,.031)+vec3(.042,.012,.075)*sun;
 if(part==1.){
   // Smooth bone with a cool, narrow occlusion band under the brow.
   float bevel=smoothstep(.78,.95,abs(flowUV.y*2.-1.));
   float shadow=exp(-7.*abs(q.y+.52-.55*q.x));
   c=mix(vec3(.29,.17,.36),vec3(1.03,.86,.72),.61*sun+.36*light);
   c*=1.-.49*shadow-.46*bevel;
   c+=.2*gold*filament(bevel-.43,.03);
 }else if(part==2.){
   c=gold*(.21+.82*light+.58*rim);
 }else if(part==3.){
   c=vec3(.005,.001,.012);
 }else if(part==4.){
   c=fire*(2.03+strike*1.45)+vec3(1.4,1.,.49)*(.31+.69*strike);
 }else if(part==5.){
   float edge=pow(max(.001,abs(cos(6.283185*flowUV.y))),6.);
   float band=smoothstep(.43,.71,swirl.x+.12*sin(6.*q.x+2.*q.y-5.*age));
   float veins=filament(swirl.g-.58,.028);
   c+=cold*(.16+band*.63+rim+.51*edge+.42*veins);
   c+=mix(gold,cold,side)*(.24+light)*smoothstep(.44,.93,u);
   c+=mix(gold,vec3(1.6),side)*smoothstep(.77,.984,u);
   c+=fire*(.31+edge)*strike;
 }else if(part==6.){
   float wave=swirl.g*.47+swirl.r*.43+.14*cos(15.*u-3.8*age+local.z);
   float luster=filament(wave-.61,.013);
   float lengthwise=pow(max(.001,abs(cos(flowUV.y*6.283185))),5.);
   c*=.36;
   c+=cold*(.11*wave+.46*luster+.81*lengthwise*u+.34*rim+.12*wind);
   c+=fire*smoothstep(.54,.87,wave)*u;
   if(u>.76+wave*.41)discard;
 }
 c+=cold*rim*.31+fire*(.84+rim)*(1.-smoothstep(.01,.12,reveal));
 float alpha=smoothstep(.0,.073,reveal)*smoothstep(-.01,.08,gap)*sightline(world);
 if(alpha<.015)discard;
 gl_FragColor=vec4(min(c,vec3(5.)),alpha);
}`

// Interlocked hollow links, alternately rolled along the curved rein.
function reins(effects, uniforms, small) {
  const count = small ? 11 : 15
  const link = surface(small ? 10 : 16, 6, (u, v) => {
    const angle = TAU * u,
      b = TAU * v,
      r = 0.046
    return [(0.118 + r * cos(b)) * cos(angle), (0.22 + r * cos(b)) * sin(angle), r * sin(b)]
  })
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec3 world, norm;
      void main(){
        world=(instanceMatrix*vec4(position,1.)).xyz;
        norm=mat3(instanceMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      ${contact}
      varying vec3 world,norm;
      uniform float strike;
      void main(){
        float gap=separation();
        float a=smoothstep(.01,.13,gap)*sightline(world);
        if(a<.02) discard;
        float shine=abs(dot(normalize(norm+vec3(1e-5)),vec3(.3,.81,.51)));
        vec3 metal=mix(vec3(.26,.029,.014),vec3(2.1,1.01,.29),smoothstep(.16,.88,shine));
        gl_FragColor=vec4(metal+strike*vec3(.67,.28,.24),a);
      }`,
  })
  const links = new T.InstancedMesh(link, material, count * 2)
  links.name = 'Hollow Hart · reins'
  links.instanceMatrix.setUsage(T.DynamicDrawUsage)
  links.frustumCulled = false
  links.visible = false
  links.renderOrder = 5
  effects.add(links)
  const up = new V(0, 1, 0),
    axis = new V(),
    o = new T.Object3D()
  function chain(start, end, side, time, scale, pull, broken, yaw) {
    if (broken > 0.48) return
    const bend = side * (2.06 - 0.74 * pull + 0.12 * sin(4 * time))
    for (let i = 0; i < count; i++) {
      const v = (i + 0.5) / count,
        arc = 4 * v * (1 - v),
        d = 4 - 8 * v
      const drop = smooth(0.0, 0.35, broken - 0.23 * Math.abs(2 * v - 1))
      const k = scale * (1 - drop)
      if (k < 0.01) continue
      o.position.lerpVectors(start, end, v)
      o.position.x += arc * bend * cos(yaw) + side * drop * 0.76
      o.position.y -= arc * 0.77 + drop * drop * 1.17
      o.position.z += arc * (0.66 - bend * sin(yaw))
      axis.subVectors(end, start)
      axis.x += d * bend * cos(yaw)
      axis.y -= d * 0.77
      axis.z += d * (0.66 - bend * sin(yaw))
      const length = axis.length() / count
      o.quaternion.setFromUnitVectors(up, axis.normalize())
      o.rotateY(i * Math.PI * 0.5 + side * 0.49 + drop * 4)
      o.scale.set(k, (k * length) / 0.333, k)
      o.updateMatrix()
      links.setMatrixAt(links.count++, o.matrix)
    }
  }
  return { links, chain }
}

const windowAt = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const red = 0xff164b,
  blue = 0x54ffec
export function hollowHart(effects, draw, boss, small, chips) {
  const uniforms = { ...draw.uniforms, broken: { value: new T.Vector2() } }
  for (const key of ['age', 'free', 'wind', 'strike', 'growth', 'appear']) uniforms[key] = { value: 0 }
  const head = new T.Mesh(
    sculpt(small),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: true,
      forceSinglePass: true,
    }),
  )
  head.name = 'Hollow Hart'
  head.renderOrder = 3
  head.visible = false
  effects.add(head)
  const { links, chain } = reins(effects, uniforms, small)
  const hand = new V(),
    joint = new V(),
    brow = new V()
  const { stroke, shard } = draw
  function update(f, camera, reduced) {
    const a = f.cast
    head.visible = links.visible = false
    links.count = 0
    if (a?.id !== 'queen') return
    const t = a.t,
      d = t - a.beats[0]
    const birth = smooth(0.08, 1.06, t),
      form = birth * (1 - smooth(-0.21, 0.095, d))
    const free = a.returned ? smooth(0, 0.29, t - a.returned) : 0
    const verdict = smooth(-0.21, -0.012, d)
    const yaw = Math.atan2(camera.position.x, camera.position.z)
    let pull = 0,
      hit = 0,
      lunge = 0,
      left = -1,
      right = -1
    for (let i = 0; i < hunts.length; i++) {
      const age = t - hunts[i]
      pull += windowAt(age, -0.78, -0.23, -0.15, -0.02)
      hit += windowAt(age, -0.055, 0.0, 0.028, 0.23)
      lunge += windowAt(age, -0.152, 0.022, 0.113, 0.52)
      if (a.strikes[i].mirror) {
        if (i) right = age
        else left = age
      }
    }
    const motion = reduced ? 0.58 : 1
    const lean = (lunge * 0.82 - pull * 0.31) * motion
    const rise = windowAt(t, 0.27, 1.12, 1.18, 1.76)
    const facing =
      (cos(yaw) * (f.x - f.ox) - sin(yaw) * (f.z - f.oz)) /
      Math.max(3.6, Math.hypot(f.x - f.ox, f.z - f.oz))
    const attack = hunts[0] + 0.56 > t ? 0 : 1
    const target = a.strikes[attack]
    const at = t - hunts[attack]
    const tx = at < 0 ? f.x : target.x,
      tz = at < 0 ? f.z : target.z
    const bound = target.mirror
    const tint = bound ? blue : red
    if (form > 0.002) {
      head.visible = true
      uniforms.broken.value.set(smooth(0, 0.24, left), smooth(0, 0.24, right))
      uniforms.age.value = t
      uniforms.strike.value = hit
      uniforms.wind.value = lean + free * 0.52
      uniforms.free.value = free
      uniforms.appear.value = form
      uniforms.growth.value = smooth(0.26, 1.17, t)
      // Stalk from the opposite shoulder. Keep the boss and the chosen trap
      // visible together until the short, committed dip on the bell.
      const drift = (-2.7 * facing + 0.53 * sin(2.23 * t)) * (1 - 0.39 * lunge) * (1 - verdict)
      const back = (2.26 + 0.34 * rise - 0.56 * lean) * (1 - verdict)
      const x = (tx - f.ox) * lean * 0.22 - back * sin(yaw) + drift * cos(yaw),
        z = (tz - f.oz) * lean * 0.22 - back * cos(yaw) - drift * sin(yaw)
      head.position.set(
        x,
        3.2 +
          3.13 * birth +
          0.24 * sin(t * 3.2) +
          0.47 * rise -
          1.29 * lean +
          free * 0.47 -
          verdict * (free ? 2.12 : 4.34),
        z,
      )
      head.rotation.set(
        -0.52 - 0.15 * rise + 0.61 * lean + 0.72 * verdict + 0.13 * free,
        yaw + (0.51 * facing + 0.11 * sin(t * 2.3)) * (1 - 0.91 * free),
        0.084 * sin(4 * t) + 0.13 * (attack ? 1 : -1) * pull - 0.16 * hit,
        'YXZ',
      )
      head.scale.setScalar((0.35 + 0.85 * birth + 0.071 * rise + 0.06 * pull) * (1 - 0.61 * verdict))
      head.updateMatrixWorld()
      brow.set(0, 0.42, 1.54).applyMatrix4(head.matrixWorld)
      for (let side = -1; side <= 1; side += 2) {
        const broken = side < 0 ? left : right
        boss.bones[side < 0 ? 'RightHand' : 'LeftHand'].getWorldPosition(hand)
        joint.set(side * 2.42, 1.49, -0.56).applyMatrix4(head.matrixWorld)
        chain(hand, joint, side, t, form, pull, broken, yaw)
        const sx = hand.x + f.ox,
          sz = hand.z + f.oz
        if (free) {
          // With the curse reversed, two barbed streams replace the reins.
          // Pull into the casting wrists on the final frame of judgement.
          const u = side * cos(yaw),
            v = -side * sin(yaw)
          const k = free * form
          const x = joint.x + f.ox,
            z = joint.z + f.oz
          const y = joint.y
          const barb = 1.23 * (1 - verdict)
          stroke(
            1,
            0x286baf,
            1.31,
            k,
            0.63 * k,
            side,
            x,
            y,
            z,
            x + u * barb,
            y - 2.63,
            z + v * barb,
            sx + u * 0.75,
            hand.y + 1.18,
            sz + v * 0.75,
            sx,
            hand.y,
            sz,
            u,
            0.17,
            v,
            side * 1.54,
          )
          stroke(
            6,
            blue,
            1.42,
            k,
            0.143 * k,
            side,
            x,
            y,
            z,
            x + u * barb,
            y - 2.63,
            z + v * barb,
            sx + u * 0.75,
            hand.y + 1.18,
            sz + v * 0.75,
            sx,
            hand.y,
            sz,
          )
        }
        if (t < 1.23)
          stroke(
            2,
            0xaa46ff,
            1.7,
            windowAt(t, 0.0, 0.3, 0.63, 1.23),
            0.57,
            side,
            sx,
            hand.y,
            sz,
            sx + side * 3,
            hand.y + 2.7,
            sz + 0.34,
            joint.x + f.ox + side * 1.4,
            joint.y - 1,
            joint.z + f.oz,
            joint.x + f.ox,
            joint.y,
            joint.z + f.oz,
          )
        if (broken >= 0) chips(joint.x + f.ox, joint.y, joint.z + f.oz, broken, 2.2, 1.53, 14, blue)
        if (form > 0.6) {
          joint.set(3.83 * side, 4.18, 0.36).applyMatrix4(head.matrixWorld)
          const x = joint.x + f.ox,
            y = joint.y,
            z = joint.z + f.oz
          const k = smooth(0.65, 1, t) * form
          stroke(
            2,
            broken < 0 ? 0x9427ff : blue,
            1.62,
            k,
            0.49 * k,
            side,
            x,
            y - 0.58,
            z,
            x - side * 1.23,
            y + 1.23,
            z - 0.13,
            x + side * 0.74,
            y + 0.81,
            z - 0.59,
            x + side * 0.34,
            y + 2.35,
            z - 0.71,
          )
        }
      }
      links.visible = links.count > 0
      links.instanceMatrix.needsUpdate = true

      // A live stalking filament freezes on the victim at the strike. The
      // answering ray travels back up that same line into the broken tine.
      const cast = windowAt(at, -1.04, -0.61, 0.09, 0.34)
      if (cast > 0) {
        const x = brow.x + f.ox,
          y = brow.y,
          z = brow.z + f.oz
        const h = bound ? 1.32 : 0.72
        const bend = 1.15 * (attack ? 1 : -1) * (1 - lunge)
        const bx = x * 0.72 + tx * 0.28 + bend,
          bz = z * 0.72 + tz * 0.28
        const cx = x * 0.28 + tx * 0.72 - bend,
          cz = z * 0.28 + tz * 0.72
        stroke(
          4,
          0x941150,
          1,
          cast,
          0.09 + 0.71 * lunge,
          t,
          x,
          y,
          z,
          bx,
          y * 0.73,
          bz,
          cx,
          y * 0.42,
          cz,
          tx,
          h,
          tz,
        )
        stroke(
          0,
          tint,
          1.3,
          cast,
          0.064 + 0.19 * lunge,
          3,
          x,
          y,
          z,
          bx,
          y * 0.73,
          bz,
          cx,
          y * 0.42,
          cz,
          tx,
          h,
          tz,
        )
        if (at > 0) {
          for (let j = -1; j <= 1; j += 2)
            stroke(
              2,
              tint,
              1.6,
              cast,
              0.42 * cast,
              j,
              tx,
              0.18,
              tz,
              tx + j * 1.2,
              1.71,
              tz + 0.6,
              tx - j * 0.43,
              2.24,
              tz - 0.15,
              tx + j * 0.62,
              3.63,
              tz,
            )
        }
      }
    }
    if (at >= 0) chips(tx, 1.12, tz, at, 2.03, 2.26, 18, tint)
    if (bound && at >= 0 && at < 0.54) {
      // The mirror bursts into two swept banks of cut glass. The central
      // corridor stays clear, so the player can move on immediately.
      for (let j = 0; j < 8; j++) {
        const side = j % 2 ? 1 : -1
        const k = (j >> 1) / 3
        const age = at - 0.032 * k
        if (age < 0) continue
        const kick = 1 - (1 - Math.min(1, age / 0.42)) ** 3
        const live = windowAt(age, 0, 0.044, 0.13, 0.44)
        const spread = side * (0.65 + kick * (1.14 + 1.5 * k))
        const r = 1.04 + kick * (2.65 - 1.94 * k) - age * age * 8
        const x = bound.x + spread * cos(yaw),
          z = bound.z - spread * sin(yaw)
        shard(
          x,
          r,
          z,
          0.27 * k,
          yaw + 0.31 * side,
          -side * (0.17 + 0.8 * k + kick * 0.39),
          0.28 * live,
          (1.37 - 0.47 * k) * live,
          0.43 * live,
          j % 3 ? blue : 0xebfffa,
          live,
          1.51,
        )
      }
    }
  }
  update.dispose = () => {
    effects.remove(head, links)
    for (const o of [head, links]) {
      o.geometry.dispose()
      o.material.dispose()
    }
    links.dispose()
  }
  return update
}
