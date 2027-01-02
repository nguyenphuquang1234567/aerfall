import * as T from 'three'
import { V, rng, TAU } from '../mesh.js'

// Every fork is a path in 3D. Its root shares a point with its parent.
// The broad silhouette stays put while small leaders re-strike at 24 Hz.
const vertex = /* glsl */ `
attribute vec3 along;
attribute vec4 stroke;
uniform float age, energy, reveal, still;
varying vec4 vStroke;
void main(){
  vec3 p=position;
  float beat=floor(age*24.);
  vec3 change=sin(p.yzx*vec3(17.,27.,12.)+beat*vec3(13.,4.,17.)+p.zxy*7.);
  #if defined(PALM)
    float twinkle=(1.-still)*sin(clamp(p.y,0.,1.)*3.14159);
    p=mix(origin,tip,p.y)+basisA*(p.x+.037*twinkle*change.x)+basisB*(p.z+.033*twinkle*change.z);
    vec3 delta=(tip-origin)*along.y+basisA*along.x+basisB*along.z;
  #else
    vec3 delta=along;
    #ifndef ROOTS
      p+=change*(1.-still)*.047*smoothstep(.1,1.42,p.y);
    #endif
  #endif
  vec4 eye=modelViewMatrix*vec4(p,1.);
  vec3 axis=mat3(modelViewMatrix)*delta;
  #ifdef ROOTS
    vec3 side=normalize(mat3(modelViewMatrix)*cross(vec3(0.,1.,0.),delta)+vec3(.00001));
  #else
    vec3 side=normalize(cross(eye.xyz,axis)+vec3(.00001));
  #endif
  float relative=sign(stroke.x);
  float width=abs(stroke.x)*(.46+.54*min(energy,1.));
  // Preserve fine leaders at long range without turning them into heavy wires.
  float floorWidth=max(0.,-eye.z)*1.8/(max(1.,size.y)*projectionMatrix[1][1]);
  float radius=max(width,floorWidth);
  eye.xyz+=relative*side*radius;
  float ink=min(1.,width/radius)*stroke.y;
  vStroke=vec4(relative,ink,stroke.z,stroke.w);
  gl_Position=projectionMatrix*eye;
}`

export const contact = /* glsl */ `
uniform vec2 size;
uniform sampler2D depthMap;
float linearZ(float z){return 10.8/max(.001,180.-179.94*z);}
float gap(){
  return linearZ(texture2D(depthMap,gl_FragCoord.xy/max(size,vec2(1.))).r)-linearZ(gl_FragCoord.z);
}`
const fragment = /* glsl */ `
uniform float age,energy,reveal,still;
varying vec4 vStroke;
void main(){
  float dz=gap();
  if(dz<0.)discard;
  float tip=1.-smoothstep(reveal-.077,reveal,vStroke.w);
  float edge=abs(vStroke.x);
  float aa=min(.52,.52*fwidth(vStroke.x));
  float core=1.-smoothstep(.096-aa,.15+aa,edge);
  float charge=min(1.,energy)*vStroke.y*tip*smoothstep(0.,.043,dz);
  float contact=1.-smoothstep(.0,.32,dz);
  float plasma=exp(-edge*5.);
  float ink=1.-smoothstep(.17,.78,edge);
  float corona=(1.-smoothstep(.12,1.,edge))*(.32+.68*plasma);
  float pulse=.81+.19*sin(vStroke.w*31.-age*42.)*(1.-still);
  vec3 base=mix(vec3(.104,.027,.56),vec3(.8,.14,.02),vStroke.z);
  vec3 glow=mix(vec3(.09,.79,3.21),vec3(3.9,1.58,.14),vStroke.z);
  vec3 hot=mix(vec3(2.6,4.5,5.7),vec3(4.1,3.1,1.22),vStroke.z);
  vec3 light=base*corona*1.39+glow*plasma*pulse+hot*core;
  #if defined(LEADER)
    light*=.64+.36*smoothstep(.65,.98,vStroke.y);
  #endif
  light*=1.+.4*contact;
  float alpha=ink*.82+corona*.28;
  #ifdef ROOTS
    // Ionisation fades first, leaving dark, tapering fractures in the paving.
    float heat=smoothstep(.22,.94,energy);
    light=mix(vec3(.018,.012,.048)*ink,light,heat);
    alpha=ink;
  #endif
  gl_FragColor=vec4(light*charge*max(1.,energy),min(1.,alpha*charge));
}`

// Subdivide once on load. Coarse bends are hand placed. Child discharges
// inherit a continuous arrival time from the trunk so they never pop on ahead.
function pen(seed, flat = false) {
  const rand = rng(seed),
    pos = [],
    axes = [],
    stroke = [],
    indices = []
  function path(knots, width, fade, gold, rough, depth, start = 0, end = 1, taper = 0.93) {
    const line = [knots[0]]
    function split(a, b, scale, n) {
      if (!n) {
        line.push(b)
        return
      }
      const v = new V().lerpVectors(a, b, 0.36 + 0.28 * rand())
      v.x += scale * (rand() - 0.5)
      if (!flat) v.y += scale * (rand() - 0.5) * 0.67
      v.z += scale * (rand() - 0.5)
      split(a, v, scale * 0.56, n - 1)
      split(v, b, scale * 0.56, n - 1)
    }
    for (let i = 1; i < knots.length; i++) split(knots[i - 1], knots[i], rough, depth)
    const dir = new V()
    for (let i = 0; i < line.length; i++) {
      const p = line[i],
        u = i / (line.length - 1)
      dir.subVectors(line[Math.min(i + 1, line.length - 1)], line[Math.max(0, i - 1)]).normalize()
      const radius = width * (1 - u * taper) * (0.8 + 0.39 * rand())
      const k = pos.length / 3
      for (const sign of [-1, 1]) {
        pos.push(p.x, p.y, p.z)
        axes.push(dir.x, dir.y, dir.z)
        stroke.push(sign * radius, fade, gold, start + (end - start) * u)
      }
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
    return line
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('along', new T.Float32BufferAttribute(axes, 3))
    g.setAttribute('stroke', new T.Float32BufferAttribute(stroke, 4))
    g.setIndex(indices)
    return g
  }
  return { rand, path, geometry }
}

// The first two bolts rake opposite shoulders. The third arrives obliquely
// across the upper branches. The last forks vertically in front of the target.
const channels = [
  [
    [2.2, 11, 0.27],
    [0.62, 7.5, 0.6],
    [1.09, 5.6, 0.61],
    [-0.58, 4.33, 0.11],
    [0.31, 4.04, -0.15],
    [-0.69, 2.8, -0.5],
    [-0.17, 2.92, -0.64],
    [-0.61, 1.71, -0.78],
    [0.32, 0.91, -0.72],
    [-0.11, 0.095, -0.4],
  ],
  [
    [-3.6, 10, 1.7],
    [-1.2, 6.7, 0.5],
    [-1.7, 5.4, 0.4],
    [0.23, 4.1, 0.23],
    [-0.38, 4, -0.18],
    [0.67, 2.82, -0.42],
    [0.28, 2.71, -0.6],
    [0.61, 1.66, -0.84],
    [-0.1, 0.87, -0.87],
    [0.19, 0.11, -0.37],
  ],
  [
    [6.4, 9.6, 0.62],
    [3.2, 6.3, 1.2],
    [3.71, 5.6, 0.32],
    [2.35, 4.39, -0.14],
    [2.71, 4.1, -0.53],
    [0.7, 3.04, -0.45],
    [1.28, 2.94, -0.68],
    [-0.15, 1.99, -0.91],
    [0.41, 1.89, -0.91],
    [-0.29, 0.06, -0.67],
  ],
  [
    [-0.13, 12, -0.3],
    [0.3, 7, 0.02],
    [-0.49, 5.5, -0.3],
    [0.17, 4.7, -0.51],
    [-0.43, 3.34, -0.58],
    [0.32, 3.49, -0.72],
    [-0.12, 2.57, -0.86],
    [0.11, 2.68, -0.82],
    [-0.35, 1.17, -0.92],
    [0.07, 0.08, -0.58],
  ],
]

function channel(index, touch) {
  const { rand, path, geometry } = pen([2782, 3784, 1293, 8815][index])
  const knots = channels[index]
  const small = index === 1 || index === 2
  const flip = index % 2 ? -1 : 1
  const trunk = path(
    knots.map((p) => new V(...p)),
    [0.356, 0.31, 0.319, 0.49][index],
    1,
    0.03,
    0.285,
    3,
    0,
    0.92,
    0.22,
  )
  // Branching ratio, reach and direction vary with altitude. Fine tributaries
  // start on real vertices, including the ones that rake across the floor.
  const count = (touch ? 7 : 11) + (index === 3 ? 4 : small ? 0 : 2)
  for (let i = 0; i < count; i++) {
    const junction = 20 + Math.floor((i * 46) / count)
    const root = trunk[junction],
      sign = (i % 2 ? 1 : -1) * flip
    const w = (1.01 + rand() * 3.15) * Math.min(1, root.y * 0.49)
    const forkSlope = i % 4 === 1 ? -0.25 : i % 3 === 0 ? 0.63 : 0.14
    const fall = Math.min(root.y - 0.064, w * (forkSlope + rand() * 0.86))
    const z = (rand() - 0.38) * w * 0.92
    const u = (junction / (trunk.length - 1)) * 0.92
    const end = Math.min(1, u + 0.15 + 0.21 * rand())
    const major = i % 3 === 1
    const fork = path(
      [
        root,
        new V(root.x + sign * w * 0.42, root.y - fall * 0.24, root.z + z * 0.42),
        new V(root.x + sign * w * 0.33, root.y - fall * 0.54, root.z + z * 0.58),
        new V(root.x + sign * w, root.y - fall, root.z + z),
      ],
      (major ? 0.182 : 0.087) * (small ? 0.86 : 1),
      major ? 0.92 : 0.77,
      i % 6 === 0 ? 0.92 : 0.015,
      0.166 * w,
      3,
      u,
      end,
    )
    for (let j = 0; j < (touch ? 1 : 3); j++) {
      const k = 3 + Math.floor(rand() * 16),
        p = fork[k]
      const bud = new V(
        p.x + sign * w * (0.06 + rand() * 0.29),
        Math.max(0.038, p.y - w * (rand() - 0.15) * 0.5),
        p.z + rand() - 0.5,
      )
      path([p, bud], 0.037, 0.67, 0, 0.11 * w, 3, u + ((end - u) * k) / (fork.length - 1), end)
    }
  }
  return geometry()
}

function roots(touch) {
  const { rand, path, geometry } = pen(4546, true)
  const count = touch ? 10 : 15
  for (let i = 0; i < count; i++) {
    const a = (TAU * (i + 0.43 * rand())) / count,
      x = Math.sin(a),
      z = Math.cos(a)
    const reach = 1.7 + rand() * 2.23
    const crack = path(
      [new V(0, 0.026, -0.28), new V(x * reach, 0.026, z * reach)],
      0.184,
      0.93,
      i % 4 === 2 ? 0.98 : 0.1,
      0.46 * reach,
      5,
    )
    for (let j = 0; j < 3; j++) {
      const k = 7 + Math.floor(rand() * 15),
        p = crack[k]
      const b = a + (j % 2 ? -1 : 1) * (0.41 + rand() * 0.88)
      path(
        [p, new V(p.x + Math.sin(b), 0.026, p.z + Math.cos(b))],
        0.084,
        0.74,
        0.17,
        0.42,
        3,
        k / 32,
        (k + 9) / 32,
      )
    }
  }
  return geometry()
}

function thread(seed) {
  const { path, geometry } = pen(seed)
  const line = path([new V(), new V(0, 1, 0)], 0.068, 1, 0, 0.43, 5, 0, 0.94, 0.23)
  for (let i = 5; i < 29; i += 7)
    path(
      [line[i], new V(i % 2 ? 0.19 : -0.17, i / 32 + 0.16, 0.08)],
      0.018,
      0.81,
      0.82,
      0.085,
      3,
      i / 32,
      (i + 4) / 32,
    )
  return geometry()
}

export function lightning(parent, pipe, mode, seed = 0) {
  const palm = mode === 'PALM'
  const geometry = palm ? thread(seed) : mode === 'ROOTS' ? roots(pipe.touch) : channel(seed, pipe.touch)
  const u = {
    age: { value: 0 },
    energy: { value: 0 },
    reveal: { value: 0 },
    still: { value: 0 },
    depthMap: pipe.depth,
    size: pipe.size,
    origin: { value: new V() },
    tip: { value: new V() },
    basisA: { value: new V() },
    basisB: { value: new V() },
  }
  const mat = new T.ShaderMaterial({
    defines: { [mode]: 1 },
    uniforms: u,
    vertexShader: 'uniform vec3 origin,tip,basisA,basisB; uniform vec2 size;\n' + vertex,
    fragmentShader: contact + fragment,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    depthTest: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const mesh = new T.Mesh(geometry, mat)
  mesh.name = 'Thunderweave.' + mode
  mesh.frustumCulled = false
  mesh.renderOrder = mode === 'ROOTS' ? 1 : 5
  parent.add(mesh)
  const up = new V(0, 1, 0),
    side = new V(1, 0, 0)
  mesh.show = (t, energy, reveal = 1.09) => {
    mesh.visible = energy > 0.004 && reveal > 0
    u.age.value = t
    u.energy.value = energy
    u.reveal.value = reveal
    u.still.value = pipe.reduced ? 1 : 0
  }
  mesh.bridge = (a, b, strength) => {
    const d = u.tip.value.subVectors(b, a)
    u.basisA.value.crossVectors(d, Math.abs(d.y) > 0.94 * d.length() ? side : up).normalize()
    u.basisB.value.crossVectors(d, u.basisA.value).normalize().multiplyScalar(strength)
    u.basisA.value.multiplyScalar(strength)
    u.origin.value.copy(a)
    u.tip.value.copy(b)
  }
  return mesh
}
