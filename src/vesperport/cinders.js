// A fixed pool of flame lobes, curled dust and tumbling glass. Each lobe is
// displaced geometry. Only its soft edge is dissolved against opaque depth.
import * as T from 'three'
import { rng } from '../mesh.js'
const { sin, cos, min, max, exp, sqrt, PI } = Math
const vertex = `
attribute vec2 life;
varying vec3 pos,n;
varying vec2 age;
varying float eye;
void main(){
 age=life;
 pos=position;
 vec3 v=position;
 #ifdef FLAME
 v*=1.+.12*sin(7.*v.y+4.*v.x+life.y+life.x*5.)+.076*cos(9.*v.z+7.*v.x-life.x*8.);
 #endif
 vec4 mv=modelViewMatrix*instanceMatrix*vec4(v,1.);
 eye=-mv.z;
 n=normalMatrix*mat3(instanceMatrix)*normal;
 gl_Position=projectionMatrix*mv;
}`
const fragment = `
uniform sampler2D depth,noise;
uniform vec2 resolution;
varying vec3 pos,n;
varying float eye;
varying vec2 age;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 float d=10.8/max(.001,180.-texture2D(depth,uv).r*179.94);
 float contact=smoothstep(.0,.37,d-eye)*smoothstep(.25,1.53,eye);
 vec3 N=normalize(n+vec3(.00001));
 float t=age.x;
 #ifdef FLAME
 vec2 q=pos.xy*.31+pos.z*vec2(.17,.26)+age.y;
 vec2 a=vec2(.027,-.49)*t;
 float f=.66*texture2D(noise,q+a).r+.34*texture2D(noise,2.73*q+a*2.1).r;
 float heat=(1.-t)*1.04+f-.91-abs(pos.y)*.16+.21*abs(N.z);
 vec3 coal=mix(vec3(.028,.014,.034),vec3(.29,.135,.089),f*.77+N.y*.32);
 vec3 col=mix(coal,vec3(1.92,.19,.021),smoothstep(.01,.35,heat));
 col=mix(col,vec3(2.5,.68,.092),smoothstep(.24,.56,heat));
 col=mix(col,vec3(3.36,1.39,.63),smoothstep(.59,.91,heat));
 float alpha=contact*smoothstep(.01,.27,abs(N.z)+f*.22-.09)*(1.-smoothstep(.49,.97,t))*.86;
 #else
 vec3 col=mix(vec3(.095,.057,.069),vec3(1.8,.67,.16),smoothstep(.0,.69,N.x+N.y)*(.36+.64*(1.-t)));
 float alpha=contact*(1.-smoothstep(.67,1.,t));
 #endif
 gl_FragColor=vec4(col,alpha);
}`
export function cinders(scene, fx, shared, small) {
  const rand = rng(496),
    obj = new T.Object3D(),
    v = new T.Vector3()
  function pool(geometry, define, count, order) {
    geometry.setAttribute('life', new T.InstancedBufferAttribute(new Float32Array(count * 2), 2))
    const m = new T.InstancedMesh(
      geometry,
      new T.ShaderMaterial({
        defines: { [define]: 1 },
        uniforms: shared,
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
      }),
      count,
    )
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.renderOrder = order
    m.count = 0
    fx.add(m)
    return m
  }
  const count = small ? 3 : 7
  const fire = pool(new T.IcosahedronGeometry(1, 2), 'FLAME', count * 9, 4)
  const grit = pool(new T.OctahedronGeometry(), 'GRIT', count * 25, 5)
  const light = small ? null : new T.PointLight(0xff872a, 0, 18, 1.57)
  if (light) scene.add(light)
  const events = Array.from({ length: count }, () => ({
    at: -20,
    origin: new T.Vector3(),
    explosion: false,
  }))
  const scatter = Array.from({ length: 25 }, (_, i) => {
    const a = 2.4 * i,
      x = (0.4 + rand()) * sin(a),
      z = (0.4 + rand()) * cos(a)
    return { x, z, y: rand(), w: rand() * 0.134 + 0.049 }
  })
  let ptr = 0,
    next = -1
  function emit(p, explosion, t) {
    if (!explosion && t < next) return
    next = t + 0.16
    const event = events[ptr++ % count]
    event.at = t
    event.origin.copy(p)
    event.explosion = explosion
  }
  function add(m, p, age, seed, w, h, d, a) {
    obj.position.copy(p)
    obj.rotation.set(a * 0.6, a, a * 2.3)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    m.geometry.attributes.life.setXY(m.count, age, seed)
    m.setMatrixAt(m.count++, obj.matrix)
  }
  function draw(now, reduced) {
    fire.count = grit.count = 0
    if (light) light.intensity = 0
    for (const event of events) {
      const t = now - event.at
      if (t < 0 || t > 1.64) continue
      const o = event.origin,
        big = event.explosion
      if (light && big) {
        const k = (reduced ? 36 : 95) * exp(-4.6 * t)
        if (k > light.intensity) {
          light.position.copy(o)
          light.position.y += 1.65
          light.intensity = k
        }
      }
      for (let i = 0; i < scatter.length; i++) {
        const s = scatter[i]
        if (big && i < 9) {
          const u = (t - i * 0.019) / 1.18
          if (u > 0 && u < 1) {
            const r = (1 - exp(-10 * u)) * (i === 0 ? 0.1 : 1.2 + 1.7 * s.y)
            v.set(o.x + s.x * r, o.y + 0.44 + u * (2.3 + s.y * 4.7), o.z + s.z * r)
            const size = (i === 0 ? 2.31 : 1.49 + s.w * 1.8) * (1 - exp(-22 * u)) * (1 - u * 0.19)
            add(fire, v, u, i * 0.712, size, size * 1.22, size, t * 0.74 + i)
          }
        }
        const age = t / (1.08 + s.y * 0.53)
        if (age >= 1 || (!big && i > 11)) continue
        const d = (1 - exp(-1.9 * t)) * (big ? 7.1 : 3.9)
        const y = o.y + t * (2.45 + s.y * 8.6) - 9.5 * t * t
        v.set(o.x + s.x * d, max(0.082, y < 0 ? -y * 0.15 * (1 - age) : y), o.z + s.z * d)
        add(grit, v, age, i * 0.433, s.w * 0.57, s.w * 1.67, s.w * 0.81, i + 13 * t)
      }
    }
    for (const m of [fire, grit]) {
      m.visible = m.count > 0
      if (m.visible) {
        m.instanceMatrix.needsUpdate = true
        m.geometry.attributes.life.needsUpdate = true
      }
    }
  }
  function dispose() {
    if (light) scene.remove(light)
    for (const m of [fire, grit]) {
      fx.remove(m)
      m.geometry.dispose()
      m.material.dispose()
      m.dispose()
    }
  }
  return { emit, draw, dispose }
}
