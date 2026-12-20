import * as T from 'three'
import { V, rng, TAU } from '../mesh.js'

// A single periodic value-noise atlas. R is cloud structure, G is anisotropic
// turbulence and BA store the perpendicular of the cloud gradient for advection.
export function makeAtlas(size = 256) {
  const rand = rng(73091),
    grid = Float32Array.from({ length: size * size }, rand)
  const data = new Uint8Array(size * size * 4)
  const ease = (x) => x * x * (3 - 2 * x)
  function sample(x, y, w, h) {
    x *= w
    y *= h
    const i = Math.floor(x),
      j = Math.floor(y),
      u = ease(x - i),
      v = ease(y - j)
    const a = i % w,
      b = (i + 1) % w,
      c = (j % h) * size,
      d = ((j + 1) % h) * size
    return (
      (grid[c + a] * (1 - u) + grid[c + b] * u) * (1 - v) + (grid[d + a] * (1 - u) + grid[d + b] * u) * v
    )
  }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / size,
        y = j / size,
        k = 4 * (j * size + i)
      let r = 0,
        g = 0
      for (let n = 1; n <= 16; n *= 2) {
        r += sample(x, y, n * 7, n * 7) / n
        g += sample(x, y, n * 3, n * 16) / n
      }
      data[k] = r * 131
      data[k + 1] = g * 131
    }
  for (let i = 0; i < size; i++)
    for (let j = 0; j < size; j++) {
      const k = 4 * (j * size + i)
      const dx = data[4 * (j * size + ((i + 1) % size))] - data[4 * (j * size + ((i + size - 1) % size))]
      const dy = data[4 * (i + ((j + 1) % size) * size)] - data[4 * (i + ((j + size - 1) % size) * size)]
      data[k + 2] = 128 + Math.round(125 * Math.tanh(dy * 0.065))
      data[k + 3] = 128 - Math.round(125 * Math.tanh(dx * 0.065))
    }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

export const common = /* glsl */ `
uniform sampler2D depthMap,atlas;
uniform vec2 size;
uniform vec3 heroView;
uniform float age;
varying vec2 tex;
varying vec3 tint;
float linearZ(float z){return 10.8/max(.001,180.-179.94*z);}
float gap(){
  return linearZ(texture2D(depthMap,gl_FragCoord.xy/max(size,vec2(1.))).r)-linearZ(gl_FragCoord.z);
}
float clearCaster(vec3 viewPos) {
  vec2 sep=viewPos.xy*(-heroView.z/max(.001,-viewPos.z))-heroView.xy;
  float near=1.-smoothstep(.21,.84,length(sep*vec2(1.,.59)));
  return 1.-.84*near*smoothstep(-.15,.34,viewPos.z-heroView.z);
}
vec2 flow(vec2 p,float t) {
  vec2 curl=(texture2D(atlas,p*.6).ba-.5)*.12;
  float a=fract(t),b=fract(t+.5);
  return mix(texture2D(atlas,p+curl*a).rg,texture2D(atlas,p+curl*b).rg,abs(a*2.-1.));
}
void soft(vec3 c,float a,float d,float feather) {
  float edge=1.-smoothstep(.003,feather*2.,d);
  gl_FragColor=vec4(clamp(c+edge*vec3(.79,.54,.25),0.,5.8),clamp(a*smoothstep(.0,feather,d),0.,1.));
}
`
const strokeVert = /* glsl */ `
attribute vec4 tangentSize;
attribute vec4 ink;
attribute float weight;
varying vec2 tex;
varying vec3 tint;
varying vec2 style;
void main(){
  tex=uv;
  tint=ink.rgb;
  style=vec2(ink.w,weight);
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec3 t=mat3(modelViewMatrix)*tangentSize.xyz;
  vec2 dir=t.xy*max(.01,-p.z)+p.xy*t.z;
  vec2 normal2=vec2(-dir.y,dir.x)/max(1e-5,length(dir));
  p.xy+=normal2*uv.y*tangentSize.w;
  gl_Position=projectionMatrix*p;
}`
const strokeFrag =
  common +
  /* glsl */ `
varying vec2 style;
void main(){
  float d=gap();
  if(d<0.) discard;
  float v=abs(tex.y);
  float wave=0.;
  if(style.x>0.){
    vec2 n=flow(vec2(tex.x*.7-age*.86,tex.y*.31+style.x*.28),age*.94);
    wave=(n.y-.5)*.7+(n.x-.5)*.31;
  }
  float band=clamp(v+wave*smoothstep(.03,.79,v),0.,1.);
  float blade=1.-smoothstep(.33,.69,band);
  float core=1.-smoothstep(.03,.235,band);
  float line=1.-smoothstep(.016,.045,abs(band-.76));
  vec3 mid=tint*(.62+1.22*blade);
  vec3 col=mix(vec3(.011,.006,.054),mid,1.-smoothstep(.49,.68,band));
  col+=line*(.21+.94*tint)+core*(tint*1.6+vec3(.74,.64,.42));
  float cover=(1.-smoothstep(.81,1.,band))*(1.-smoothstep(.88,1.,v));
  soft(col,style.y*cover,d,.078);
}`

const spriteVert = /* glsl */ `
varying vec2 tex;
varying vec3 tint;
varying vec3 wn;
varying vec3 toEye;
void main(){
  tex=uv;
  tint=instanceColor;
  vec4 p=instanceMatrix*vec4(position,1.);
  #ifdef SPARK
    vec4 center=modelViewMatrix*instanceMatrix[3];
    center.xy+=mat2(instanceMatrix)*position.xy;
    gl_Position=projectionMatrix*center;
  #else
    wn=normalize(mat3(instanceMatrix)*normal+vec3(.00001));
    vec4 world=modelMatrix*p;
    toEye=cameraPosition-world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  #endif
}`
const spriteFrag =
  common +
  /* glsl */ `
varying vec3 wn;
varying vec3 toEye;
void main(){
  float d=gap();
  if(d<0.) discard;
  #ifdef SPARK
    vec2 p=abs(tex*2.-1.);
    float u=length(p);
    float spike=exp(-26.*min(p.y,p.x)*(1.+4.*u))*(1.-smoothstep(.02,1.,u));
    float light=exp(-5.6*u);
    vec3 c=tint*(light*2.3+spike*1.6)+min(1.,length(tint))*vec3(2.1,1.8,1.2)*exp(-29.*u*u);
    soft(c,(light*.83+spike)*smoothstep(.0,.07,d),d,.012);
  #elif defined(SUN)
    vec3 n=normalize(wn+vec3(1e-5));
    float limb=1.-abs(dot(normalize(toEye+vec3(1e-5)),n));
    vec2 p=vec2(n.x+n.z*.58,n.y-n.z*.26);
    vec2 m=flow(p*.47+vec2(age*.19,age*-.05),age*.43);
    float storm=m.x*.54+.4*m.y+.27*texture2D(atlas,p*1.47+m*.4-age*.2).r;
    vec3 c=mix(vec3(.013,.002,.052),tint*.89,smoothstep(.41,.78,storm));
    float cell=abs(storm-.63);
    c+=tint*(.034+1.67*smoothstep(.71,.84,storm));
    c+=vec3(1.33,.68,.32)*exp(-cell*87.);
    c+=tint*1.14*smoothstep(.16,.67,limb);
    c+=vec3(2.4,1.88,1.25)*smoothstep(.38,.96,limb);
    soft(c,1.,d,.14);
  #else
    float f=abs(dot(normalize(wn+vec3(1e-5)),vec3(.47,.73,.47)));
    soft(tint*(.24+f*1.9)+vec3(.68,.56,.38)*smoothstep(.83,1.,f),.94,d,.077);
  #endif
}`
const maxVertices = 24576
export function makeInk(scene, pipe, small) {
  const atlas = pipe.staffAtlas
  const uniforms = {
    atlas: { value: atlas },
    depthMap: pipe.depth,
    size: pipe.size,
    heroView: pipe.heroView,
    age: { value: 0 },
  }
  const all = []
  function material(vertexShader, fragmentShader, defines = {}, add = false) {
    const m = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines,
      uniforms,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      side: T.DoubleSide,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
    })
    m.forceSinglePass = true
    return m
  }
  function put(mesh, name, order) {
    mesh.name = 'Aporia.' + name
    mesh.frustumCulled = false
    mesh.renderOrder = order
    scene.add(mesh)
    all.push(mesh)
    return mesh
  }
  const geo = new T.BufferGeometry()
  function field(key, n) {
    const buffer = new T.BufferAttribute(new Float32Array(maxVertices * n), n).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute(key, buffer)
    return buffer
  }
  const pos = field('position', 3),
    uv = field('uv', 2),
    axis = field('tangentSize', 4),
    ink = field('ink', 4),
    opacity = field('weight', 1)
  const indices = new T.BufferAttribute(new Uint16Array(maxVertices * 3), 1).setUsage(T.DynamicDrawUsage)
  geo.setIndex(indices)
  const lines = put(new T.Mesh(geo, material(strokeVert, strokeFrag)), 'Filaments', 24)
  let vertices = 0,
    faces = 0,
    begin = 0,
    alpha = 1,
    color,
    noise
  const dynamic = [pos, uv, axis, ink, opacity]
  // Only the spine is authored. Vertex expansion is perpendicular to its
  // projected tangent even when the camera is nearly looking down the ray.
  function start(rgb, amount, seed = 0) {
    begin = vertices
    color = rgb
    alpha = amount
    noise = seed
  }
  function knot(x, y, z, w, u) {
    const k = vertices
    if (k + 2 > maxVertices) throw Error('Aporia ribbon capacity exceeded')
    for (let j = k; j <= k + 1; j++) {
      pos.setXYZ(j, x, y, z)
      uv.setXY(j, u, j === k ? -1 : 1)
      ink.setXYZW(j, color[0], color[1], color[2], noise)
      opacity.setX(j, alpha)
    }
    if (k > begin) {
      const i = Math.max(begin, k - 4)
      const j = k - 2
      const a = x - pos.getX(i),
        b = y - pos.getY(i),
        c = z - pos.getZ(i)
      axis.setXYZ(j, a, b, c)
      axis.setXYZ(j + 1, a, b, c)
      indices.setXYZ(faces, j, j + 1, k)
      indices.setXYZ(faces + 3, k, j + 1, k + 1)
      faces += 6
    }
    const i = Math.max(begin, k - 2)
    const a = x - pos.getX(i),
      b = y - pos.getY(i),
      c = z - pos.getZ(i)
    axis.setXYZW(k, a, b, c, w)
    axis.setXYZW(k + 1, a, b, c, w)
    vertices += 2
  }
  const matrix = new T.Matrix4(),
    rot = new T.Quaternion(),
    angles = new T.Euler(),
    center = new V(),
    scale = new V(),
    rgb = new T.Color()
  function particles(geometry, name, order, n, add = false) {
    const mat = material(spriteVert, spriteFrag, { [name]: 1 }, add)
    if (name === 'SUN') mat.side = T.FrontSide
    const mesh = put(new T.InstancedMesh(geometry, mat, n), name, order)
    mesh.setColorAt(0, rgb)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count = 0
    return mesh
  }
  const sparks = particles(new T.PlaneGeometry(2, 2), 'SPARK', 28, 750, true)
  const chips = particles(new T.OctahedronGeometry(), 'SHARD', 26, 660)
  const suns = particles(new T.SphereGeometry(1, 40, 28), 'SUN', 25, 6)
  const batches = [sparks, chips, suns]
  function at(mesh, c, x, y, z, r, h, depth, spin = 0, tilt = 0, gain = 1) {
    if (r < 0.0001 || h < 0.0001 || gain <= 0.0001) return
    rot.setFromEuler(angles.set(tilt, 0, spin, 'ZXY'))
    matrix.compose(center.set(x, y, z), rot, scale.set(r, h, depth))
    mesh.setMatrixAt(mesh.count, matrix)
    mesh.setColorAt(mesh.count++, rgb.setRGB(c[0] * gain, c[1] * gain, c[2] * gain))
  }
  function star(c, x, y, z, r, stretch = 1, spin = 0, gain = 1) {
    at(sparks, c, x, y, z, r * stretch, r, 1, spin, 0, gain)
  }
  // Three clears upload ranges after the draw. Reuse one per dynamic buffer.
  const ranges = new Map()
  for (const attr of [
    ...dynamic,
    indices,
    ...batches.flatMap((m) => [m.instanceMatrix, m.instanceColor]),
  ])
    ranges.set(attr, { start: 0, count: 0 })
  function update(attr, n) {
    const range = ranges.get(attr)
    range.count = n * attr.itemSize
    attr.clearUpdateRanges()
    attr.updateRanges.push(range)
    attr.needsUpdate = true
  }
  return {
    start,
    knot,
    star,
    at,
    atlas,
    uniforms,
    put,
    suns,
    chips,
    reset(t) {
      vertices = faces = 0
      uniforms.age.value = t
      for (const o of all) o.visible = false
      for (const m of batches) m.count = 0
    },
    finish() {
      lines.visible = faces > 0
      if (faces) {
        geo.setDrawRange(0, faces)
        for (const b of dynamic) update(b, vertices)
        update(indices, faces)
      }
      for (const m of batches) {
        m.visible = m.count > 0
        if (!m.visible) continue
        if (m.count > m.instanceMatrix.count) throw Error('Aporia instance capacity exceeded')
        update(m.instanceMatrix, m.count)
        update(m.instanceColor, m.count)
      }
    },
    dispose() {
      for (const o of all) {
        o.removeFromParent()
        o.geometry.dispose()
        o.material.dispose()
        if (o.isInstancedMesh) o.dispose()
      }
    },
  }
}
export const amber = [1.64, 0.57, 0.094],
  sky = [0.073, 0.75, 1.6],
  ice = [0.21, 1.31, 1.29],
  pink = [1.36, 0.117, 0.19],
  indigo = [0.36, 0.12, 1.38],
  ivory = [1.65, 1.23, 0.52]
export function seeds(n) {
  const rand = rng(258414)
  return Array.from({ length: n }, () => ({
    a: rand() * TAU,
    b: rand() * TAU,
    c: rand(),
    d: rand(),
    e: rand(),
    f: rand(),
  }))
}
