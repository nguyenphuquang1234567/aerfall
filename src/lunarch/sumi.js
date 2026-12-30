import * as T from 'three'
import { clamp } from '../combat.js'

const { min, max } = Math
const V = T.Vector3

// Effects are drawn after the opaque pass. Depth is in metres, including
// when an effect has crossed the camera's near plane.
const surface = /* glsl */ `
uniform sampler2D depthMap, atlas;
uniform vec2 resolution;
varying vec2 st;
float room(){
  float z=texture2D(depthMap,gl_FragCoord.xy/max(resolution,vec2(1.))).r;
  return 10.8/max(.001,180.-179.94*z)-1./max(.0001,gl_FragCoord.w);
}
float line(float d,float width){
  float aa=max(.0001,.62*fwidth(d));
  return 1.-smoothstep(width-aa,width+aa,abs(d));
}
void paint(vec3 color,float alpha,float feather){
  float d=room();
  float edge=1.-smoothstep(.0,feather*2.,d);
  float coverage=clamp(alpha,0.,1.)*smoothstep(-.002,feather,d);
  if(coverage<.003)discard;
  gl_FragColor=vec4(clamp(color+vec3(.57,.045,.018)*edge,0.,5.),coverage);
}
`
const vertex = /* glsl */ `
varying vec2 st;
varying vec3 posVS;
void main(){
 st=uv;
 posVS=(modelViewMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*vec4(posVS,1.);
}`
export function wash(
  parent,
  pipe,
  atlas,
  name,
  order,
  geo,
  fragment,
  uniforms,
  vert = vertex,
  instances = 0,
) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      depthMap: pipe.depth,
      heroView: pipe.heroView || { value: new V() },
      resolution: pipe.size || pipe.resolution,
      atlas: { value: atlas },
      ...uniforms,
    },
    vertexShader: vert,
    fragmentShader: surface + fragment,
  })
  const mesh = instances ? new T.InstancedMesh(geo, mat, instances) : new T.Mesh(geo, mat)
  if (instances) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.name = name
  mesh.renderOrder = order
  parent.add(mesh)
  return mesh
}

// Nodes are ordered from newest to oldest during evaluation. Use cubic
// Hermite interpolation in seconds, limiting derivatives where a fast
// throw stops or reverses. Sampling never advances the clock.
export function history(capacity = 64) {
  const points = Array.from({ length: capacity }, () => new V())
  const time = new Float64Array(capacity)
  const m0 = new V(),
    m1 = new V()
  let head = 0,
    count = 0,
    cursor = 0
  const idx = (i) => (head + capacity - i) % capacity
  return {
    reset() {
      count = 0
    },
    push(t, point) {
      const delta = t - time[head]
      if (delta < 0 || delta > 0.115 || points[head].distanceToSquared(point) > 81) count = 0
      if (!count || delta > 1e-6) {
        head = (head + 1) % capacity
        count = min(count + 1, capacity)
      }
      points[head].copy(point)
      time[head] = t
      cursor = 0
      return t - time[idx(count - 1)]
    },
    at(t, out) {
      if (!count) return out.set(0, 0, 0)
      if (time[idx(cursor)] < t) cursor = 0
      while (cursor < count - 1 && time[idx(cursor + 1)] > t) cursor++
      const i = idx(cursor)
      if (cursor === count - 1 || t >= time[i]) return out.copy(points[i])
      const j = idx(cursor + 1),
        a = idx(max(0, cursor - 1)),
        b = idx(min(count - 1, cursor + 2))
      const dt = time[i] - time[j]
      const u = clamp((time[i] - t) / max(1e-6, dt))
      const limit = 1.46 * points[i].distanceTo(points[j])
      m0.subVectors(points[j], points[a])
        .multiplyScalar(dt / max(1e-6, time[a] - time[j]))
        .clampLength(0, limit)
      m1.subVectors(points[b], points[i])
        .multiplyScalar(dt / max(1e-6, time[i] - time[b]))
        .clampLength(0, limit)
      return out
        .copy(points[i])
        .lerp(points[j], u * u * (3 - 2 * u))
        .addScaledVector(m0, u * (1 - u) * (1 - u))
        .addScaledVector(m1, u * u * (u - 1))
    },
  }
}

export function grid(n, rows, geo = new T.BufferGeometry()) {
  const pos = new T.BufferAttribute(new Float32Array((n + 1) * (rows + 1) * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const idx = [],
    uv = []
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= rows; j++) {
      uv.push(i / n, j / rows)
      if (i && j) {
        const k = i * (rows + 1) + j
        idx.push(k - rows - 2, k - 1, k, k, k - rows - 1, k - rows - 2)
      }
    }
  }
  geo.setIndex(idx)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('position', pos)
  return { geo, pos }
}

// A bevelled splinter of steel. Each instance has a root, a tip and
// a transverse half-width vector. The ridge can turn independently of the
// span, so even an edge-on fragment shows a thin bevel during a barrel roll.
const steelVertex = /* glsl */ `
attribute vec4 originHeat, endAlpha, axisBend;
varying vec2 st;
varying vec3 posVS;
varying vec2 state;
void main(){
  st=uv;
  state=vec2(originHeat.w,endAlpha.w);
  vec3 across=axisBend.xyz;
  vec3 keel=cross(endAlpha.xyz-originHeat.xyz,across);
  keel*=length(across)/max(.00001,length(keel));
  vec3 p=mix(originHeat.xyz,endAlpha.xyz,position.x);
  p+=across*(position.y+axisBend.w*position.x*(1.-position.x))+keel*position.z;
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`

const lacquer = /* glsl */ `
varying vec2 state;
varying vec3 posVS;
uniform vec3 heroView;
void main(){
  float u=st.x, v=st.y, heat=state.x;
  float w=abs(v);
  float grind=smoothstep(.63,.74,w);
  float facet=step(0.,v);
  vec3 n=cross(dFdx(posVS),dFdy(posVS));
  n/=max(length(n),.0000001);
  float tilt=abs(dot(n,vec3(.49,.78,.38)));
  float polish=smoothstep(.61,.93,tilt);
  float inlay=line(v+.04,.047)*smoothstep(.32,.73,u);
  float slot=abs(v)-.58+abs(u-.35)*1.5;
  float barb=line(slot,.04)*smoothstep(.09,.31,u)*(1.-smoothstep(.49,.65,u));
  float tip=smoothstep(.72,.99,u+.11*v);
  float root=smoothstep(.06,.49,u);
  float edge=line(w-.82,.083);
  vec3 steel=vec3(.012,.006,.024)+vec3(.061,.048,.092)*polish;
  vec3 red=mix(vec3(.17,.002,.019),vec3(1.08,.008,.038),.24*facet+.4*tip+.36*root);
  vec3 body=mix(steel,red,clamp(.09+root*(.27+.58*facet)+.35*heat,0.,1.));
  body=mix(body,steel,grind*(1.-.64*tip));
  body+=vec3(1.15,.012,.022)*(heat*(.35+.65*root)+.21*polish*facet);
  float gold=max(inlay*.79,max(.78*barb,edge*(.31+.59*facet)));
  vec3 foil=mix(vec3(.78,.26,.072),vec3(2.36,1.63,.97),min(1.,polish+.55*tip+heat));
  body=mix(body,foil,gold*clamp(.43+heat,0.,1.));
  body=mix(body,vec3(3.73,2.64,1.82),smoothstep(.96,1.96,heat)*(.31+.69*facet));
  body+=vec3(2.24,1.47,.8)*tip*tip*max(0.,.21+heat);
  vec2 delta=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float occlude=(1.-smoothstep(.24,.71,length(delta*vec2(1.,.63))))*smoothstep(.0,.45,posVS.z-heroView.z);
  paint(body,state.y*(1.-.86*occlude),.057);
}`

export function splinters(group, pipe, atlas, name, capacity, fragment = lacquer) {
  const geo = new T.InstancedBufferGeometry()
  const positions = [],
    uv = [],
    indices = []
  // Two bevels meet at a raised spine. A notch is cut into the
  // trailing edge, so the silhouette holds up against both sky and stone.
  for (const [u, left, right, cut = u] of [
    [0, 0, 0],
    [0.21, 0.66, 0.18, 0.13],
    [0.31, 0.91, 0.32, 0.29],
    [0.42, 0.43, 0.46, 0.49],
    [0.47, 0.84, 0.52, 0.39],
    [0.74, 0.54, 1, 0.72],
    [0.87, 0.36, 0.81, 0.79],
    [1, 0, 0],
  ]) {
    const i = positions.length / 3
    positions.push(cut, -left, 0, u, 0, 0.39 * right, u, right, 0)
    uv.push(u, -1, u, 0, u, 1)
    if (i) for (let k = i; k < i + 2; k++) indices.push(k - 3, k - 2, k, k, k - 2, k + 1)
  }
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  function buffer(name) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute(name, attr)
    return attr
  }
  const roots = buffer('originHeat'),
    ends = buffer('endAlpha'),
    widths = buffer('axisBend')
  const mesh = wash(group, pipe, atlas, name, 6, geo, fragment, {}, steelVertex)
  geo.instanceCount = 0
  return {
    clear() {
      geo.instanceCount = 0
      mesh.visible = false
    },
    add(start, end, axis, bend, heat, alpha) {
      if (alpha <= 0.005) return
      const i = geo.instanceCount++
      roots.setXYZW(i, start.x, start.y, start.z, heat)
      ends.setXYZW(i, end.x, end.y, end.z, alpha)
      widths.setXYZW(i, axis.x, axis.y, axis.z, bend)
    },
    draw() {
      mesh.visible = geo.instanceCount > 0
      if (mesh.visible) roots.needsUpdate = ends.needsUpdate = widths.needsUpdate = true
    },
  }
}
