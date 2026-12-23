// Props emerge through the inlay. The batches live exclusively in
// the effects scene, after the stage and all characters have written depth.
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier } from './porcelain'
import { dancer } from './duel'
import { barAngle } from './clockwork'
const { sin, cos, PI } = Math
const lacquer = 0x240822,
  garnet = 0x950927
const gilt = new T.Color(1.36, 0.46, 0.126),
  scarlet = new T.Color(1.57, 0.022, 0.046),
  pearl = new T.Color(2.19, 1.18, 0.53)
const sides = [-1, 1]
function haunted(pipe) {
  return new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: true,
    depthTest: true,
    uniforms: { heroView: pipe.heroView, depthMap: pipe.depth, viewport: pipe.size },
    vertexShader: `
    varying vec3 eye,n,pigment,act,deck;
    void main(){
      mat4 mv=modelViewMatrix*instanceMatrix;
      vec3 local=position,face=normal;
      if(instanceColor.z< -1.5){
        local.x=-local.x;face.x=-face.x;
      }
      eye=(mv*vec4(local,1.)).xyz;
      n=mat3(mv)*face;
      pigment=color;
      act=instanceColor;
      deck=(instanceMatrix*vec4(local,1.)).xyz;
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
    fragmentShader: `
    uniform vec3 heroView;
    uniform sampler2D depthMap;
    uniform vec2 viewport;
    varying vec3 eye,n,pigment,act,deck;
    float z(float d){return 10.8/max(.0001,180.-179.94*d);}
    void main(){
      vec3 N=normalize(n+vec3(.00001)), V=normalize(-eye+vec3(.00001));
      float gap=z(texture2D(depthMap,gl_FragCoord.xy/viewport).x)+eye.z;
      if(gap<-.014||deck.y<.002)discard;
      // Fade through the silhouette of the player even in reverse orbit.
      vec2 offset=eye.xy*heroView.z/min(-.001,eye.z)-heroView.xy;
      float cover=smoothstep(.39,1.34,length(offset*vec2(1.,.69)));
      float clearance=mix(1.,cover,smoothstep(-.15,.42,eye.z-heroView.z));
      float opacity=act.x*smoothstep(.0,.103,gap)*clearance*smoothstep(1.1,4.,-eye.z);
      if(opacity<.024)discard;
      float rim=pow(max(.0001,1.-abs(dot(N,V))),2.67);
      float l=dot(N,normalize(vec3(-.42,.76,.45)));
      vec3 base=pigment*(.64+floor(l*3.)*.084);
      float bone=smoothstep(.15,.58,pigment.g);
      float edge=smoothstep(.58,1.21,pigment.r);
      vec3 ghost=mix(vec3(1.,.058,.096),vec3(1.55,.988,.53),bone);
      vec3 hot=mix(ghost,vec3(.43,1.,.83),max(.0,act.z));
      float contact=1.-smoothstep(.03,.43,gap);
      vec3 ink=mix(base,base.bgr*vec3(.76,1.38,1.),max(0.,act.z)*.61);
      vec3 col=ink+hot*(.28*rim+.32*edge+.41*contact+act.y*(.9*edge+.71*rim+contact+.083));
      if(act.z>3.){
        // Gloss under two narrow stage apertures. The ceramic and the
        // darkened silver reflect a cool highlight, even without bloom.
        vec3 ray=reflect(-V,N);
        float window=pow(max(.001,1.-1.61*abs(ray.x-.31*ray.y-.11)),12.);
        float steel=step(4.5,act.z);
        float tone=.69+.28*abs(l);
        float glaze=pow(max(.0001,abs(dot(ray,normalize(vec3(.59,.62,.67))))),14.);
        vec3 glint=vec3(.89,.85,1.24);
        vec3 material=pigment*(tone-.28*steel);
        material+=glint*(window*.33+glaze*.26+rim*.14)*(.33+bone);
        if(steel>.5){
          float gleam=pow(max(.001,1.-abs(ray.y-.31*ray.x-.48)*2.),6.);
          vec3 accent=mix(vec3(.34,.09,.18),vec3(.92,.72,.64),bone);
          material=pigment*(.42+.51*abs(l)+.58*window)+glint*(.22*glaze+.063*rim)
               +accent*(.34*gleam+.67*window+.22*rim);
        }
        col=material+act.y*(glint*(.19+rim+.32*bone)+pigment*.44);
        col+=vec3(.58,.031,.094)*contact*(.29+.5*act.y);
      }
      if(act.z<-.5)col*=vec3(.94,.71,.72)*(.77+.28*act.y);
      gl_FragColor=vec4(min(col,vec3(4.)),opacity);
    }`,
  })
}

// The chipped enamel of the keys. A polished bright ridge is cut
// into one edge, leaving the two garnet facets in deep shadow.
function enamelChip() {
  const b = atelier()
  const points = [
    [-0.103, -0.19, -0.034],
    [0.071, -0.42, 0],
    [0.116, 0.128, 0.03],
    [-0.017, 0.76, 0.016],
  ]
  for (const sign of sides) {
    const apex = [0, 0.12, 0.071 * sign]
    for (let j = 0; j < 4; j++) {
      const g = new T.BufferGeometry()
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([...apex, ...points[j], ...points[(j + 1) % 4]], 3),
      )
      if (sign < 0) g.setIndex([2, 1, 0])
      g.computeVertexNormals()
      b.shape(g, [lacquer, garnet, sign > 0 ? pearl : scarlet, sign > 0 ? scarlet : gilt][j])
    }
  }
  return b.finish()
}

export function procession(parent, pipe) {
  const mat = haunted(pipe)
  const mobile = matchMedia('(pointer: coarse)').matches
  const pool = []
  function cast(geo, count, name) {
    const m = new T.InstancedMesh(geo, mat, count)
    m.name = name
    m.count = 0
    m.visible = m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.setColorAt(0, new T.Color())
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.renderOrder = 4
    parent.add(m)
    pool.push(m)
    return m
  }
  const chips = cast(enamelChip(), 48, 'Enamel')
  const pose = new T.Object3D(),
    value = new T.Color()
  function put(m, x, y, z, yaw, roll, pitch, w, h, alpha, hot, cold = 0) {
    if (alpha < 0.025 || h < 0.003 || w < 0.001 || m.count >= m.instanceMatrix.array.length / 16) return
    pose.position.set(x, y, z)
    pose.scale.set(w, h, w)
    pose.rotation.set(pitch, yaw, roll, 'YXZ')
    pose.updateMatrix()
    m.setMatrixAt(m.count, pose.matrix)
    m.setColorAt(m.count++, value.setRGB(alpha, hot, cold))
  }
  let reduced = false
  function rush(d) {
    return (reduced ? 0.42 : 1) * (1 - smooth(0.014, 0.24, d)) * smooth(-0.021, 0.006, d)
  }
  function downbeat(a, t) {
    const last = a.fired - 1
    if (last < 0) return
    const d = t - a.beats[last],
      finish = last === 6
    if (d < 0 || d > 1.09) return
    const yaw = dancer(a, a.beats[last])
    const count = finish ? (mobile ? 8 : 11) : 7
    // Each burst starts at a single point of contact. Neither the
    // dancer's octave nor the open door emits splinters.
    for (let i = 0; i < count; i++) {
      const theta = finish ? barAngle(yaw, i, count) : yaw + (PI * (i + 1)) / 4
      for (let j = 0; j < (mobile || reduced ? 2 : finish ? 4 : 3); j++) {
        const seed = 13.17 * i + 1.95 * j + 4.13 * last
        const u = d - 0.018 * j
        const life = (finish ? 0.861 : 0.63) * (0.93 + 0.16 * cos(seed))
        if (u < 0 || u >= life) continue
        const x = u / life,
          sign = j % 2 ? 1 : -1
        const r = (finish ? 10.32 : 13.91) + (finish ? 2.38 : -2.05) * x * (0.9 + 0.39 * sin(seed))
        const angle = theta + sign * x * (0.14 + 0.089 * cos(seed))
        const up =
          (finish ? 4.28 : 2.96) * (1 - 0.18 * j) * (0.84 + 0.19 * sin(seed)) * (reduced ? 0.64 : 1)
        const h = 0.13 + 4 * up * x * (1 - x)
        const len = (finish ? 2.57 : 1.52) * (1 - 0.186 * j) * (1 - smooth(0.08, 0.83, x) * 0.82)
        const alpha = 1 - smooth(0.48, 1, x)
        put(
          chips,
          r * sin(angle),
          h,
          r * cos(angle),
          theta + seed + 3.1 * x,
          sign * (0.28 + x * 3.27),
          cos(seed) * 0.41 + 0.57 * x,
          len * 0.76,
          len,
          alpha,
          rush(u) + 0.55 * alpha,
        )
      }
    }
  }
  function update(f, still) {
    reduced = still
    for (const m of pool) m.count = 0
    const a = f.cast,
      t = a?.t,
      p = a?.marks[0]
    if (p) {
      if (a.id === 'ball') downbeat(a, t)
    }
    for (const m of pool) {
      m.visible = m.count > 0
      if (m.visible) m.instanceColor.needsUpdate = m.instanceMatrix.needsUpdate = true
    }
  }
  function dispose() {
    for (const m of pool) {
      m.removeFromParent()
      m.geometry.dispose()
      m.dispose()
    }
    mat.dispose()
  }
  return { update, dispose }
}
