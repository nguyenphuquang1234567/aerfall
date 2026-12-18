// All positions relative to the deck. Rigid props and sprung enamel share
// the opaque depth pass with the actors, including the two halves of the gem.
import * as T from 'three'
import { V, mesh, surface, rng, TAU } from '../mesh'
import { smooth, lerp } from '../combat'
import { moves } from './duel'
import { HEART_Y, HEART_Z, CONTACT } from './cut'
import * as G from './porcelain'
import { duplicate, pinHeight } from './company'
const { sin, cos, max, PI } = Math
const [snip, release] = moves.tailor.beats,
  [pierce, withdraw] = moves.trace.beats
const up = new V(0, 1, 0)
const brass = new T.Color(1.98, 0.83, 0.21),
  ruby = new T.Color(0.94, 0.011, 0.037),
  ice = new T.Color(0.33, 1.38, 1.17),
  glint = new T.Color(3.05, 1.97, 1.21)
const garnet = new T.Color(0.43, 0.007, 0.043)
function batch(root, name, geo, mat, n) {
  const m = new T.InstancedMesh(geo, mat, n)
  m.name = name
  m.frustumCulled = false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(m)
  return m
}

// Snapshot the actual bone palette at the instant the footprint is sampled.
// The copies never evaluate the live pose again, even when Liora changes kit.
function memories(root, source, pipe) {
  const mat = new T.ShaderMaterial({
    uniforms: { heroView: pipe.heroView, age: { value: 0 } },
    vertexShader: `
 #include <common>
 #include <skinning_pars_vertex>
 varying vec3 view,body;
 void main(){
 #include <begin_vertex>
 #include <skinbase_vertex>
 #include <skinning_vertex>
 body=transformed;
 vec4 mv=modelViewMatrix*vec4(transformed,1.);
 view=mv.xyz;
 gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `
 uniform vec3 heroView;
 uniform float age;
 varying vec3 view,body;
 void main(){
 vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(1e-8));
 vec2 offset=view.xy*heroView.z/min(-.001,view.z)-heroView.xy;
 // Keep the live player and the walkable gap visible between prints.
 if(length(offset*vec2(1.,.68))<.71 && view.z>=heroView.z-.43)discard;
 float rim=1.-abs(dot(n,normalize(view)));
 float light=dot(n,vec3(-.5,.71,.48));
 float facets=floor(5.*light)*.2;
 float edge=smoothstep(.43,.78,rim);
 float cut=fract(dot(body,vec3(2.,3.7,.8))+.63*floor(body.z*9.));
 float crumble=clamp(age*3.1,0.,1.);
 if(crumble>cut) discard;
 vec3 c=mix(vec3(.10,.002,.023),vec3(1.,.041,.105),.44+.49*facets);
 c=mix(c,vec3(2.35,1.24,.45),edge);
 c+=vec3(1.9,.71,.23)*smoothstep(-.084,.015,age)*(1.-smoothstep(.016,.15,age));
 gl_FragColor=vec4(c,1.);
 }`,
  })
  const copies = Array.from({ length: 4 }, (_, i) => {
    const m = new T.SkinnedMesh(source.geometry, mat)
    m.name = 'Imprint' + i
    m.skeleton = source.skeleton.clone()
    m.skeleton.computeBoneTexture()
    m.skeleton.update = () => {}
    m.bindMode = T.DetachedBindMode
    m.matrixAutoUpdate = false
    m.frustumCulled = m.visible = false
    root.add(m)
    return m
  })
  let record,
    seen = 0,
    used = 0
  return (f, path) => {
    if (record !== path) {
      record = path
      seen = used = 0
      for (const m of copies) m.visible = false
    }
    if (!path) return
    mat.uniforms.age.value = f.cast.t - pierce
    while (seen < path.length && used < copies.length) {
      const q = path[seen++]
      let spaced = true
      for (let j = 0; j < used; j++) {
        const prev = copies[j].userData.point
        if (Math.hypot(q.x - prev.x, q.z - prev.z) < 2.21) spaced = false
      }
      if (!spaced) continue
      const m = copies[used++]
      source.updateMatrixWorld(true)
      source.skeleton.update()
      m.bindMatrix.copy(source.bindMatrix)
      // Detached meshes automatically invert the bind matrix. Cancel the
      // live world transform already baked into the captured bone palette.
      m.matrix.copy(source.matrixWorld).multiply(source.bindMatrixInverse).multiply(source.bindMatrix)
      m.matrix.elements[12] += f.ox + q.x - f.x
      m.matrix.elements[14] += f.oz + q.z - f.z
      m.matrixWorldNeedsUpdate = true
      m.skeleton.boneMatrices.set(
        source.skeleton.boneMatrices.subarray(0, source.skeleton.bones.length * 16),
      )
      m.skeleton.boneTexture.needsUpdate = true
      m.userData.point = q
      m.visible = true
    }
  }
}

function braid() {
  const red = new T.Color(0.86, 0.14, 0.2),
    gold = new T.Color(1, 0.81, 0.44)
  return surface(48, 8, (u, v, i, j) => {
    const theta = TAU * (v + u * 1.25),
      r = 1 + 0.091 * cos(j * PI)
    return [r * sin(theta), u - 0.5, r * cos(theta), j % 4 === 1 || i === 1 || i === 47 ? gold : red]
  })
}
// The moving gold binding travels along the length of a physical cord.
// At severance it stays at the torn end as the cord recoils to its pin.
function ligatures(pipe, signal) {
  const m = G.porcelain(pipe)
  const porcelain = m.onBeforeCompile
  m.customProgramCacheKey = () => 'kurome-braid'
  m.onBeforeCompile = (shader) => {
    porcelain(shader)
    shader.uniforms.knot = { value: signal }
    shader.vertexShader =
      'varying vec2 spool;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nspool=uv;')
    shader.fragmentShader =
      'varying vec2 spool; uniform vec2 knot;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float bind=abs(spool.x-knot.x);
        float pull=1.-smoothstep(.008,.073,bind);
        float cuff=1.-smoothstep(.012,.039,min(spool.x,1.-spool.x));
        float strand=.5+.5*cos(6.283185*(spool.y*2.-spool.x*5.));
        float tinsel=strand*strand*strand*strand;
        outgoingLight=outgoingLight*.46+vec3(.56,.004,.033)*(.65+.52*knot.y);
        outgoingLight+=vec3(1.,.42,.11)*(.43*tinsel+.81*cuff);
        outgoingLight+=vec3(2.91,1.47,.49)*(pull+.16*knot.y);
        #include <opaque_fragment>
      `,
      )
  }
  return m
}
function splinter() {
  // Double-bevelled shards, with a narrow light-catching facet.
  const shine = new T.Color(1.62, 1.44, 1.13),
    base = new T.Color(0.57, 0.42, 0.48)
  return surface(3, 5, (u, v, i, j) => {
    const r = i === 0 || i === 3 ? 0 : i === 1 ? 1 : 0.7
    return [
      r * cos(v * TAU) + 0.22 * u,
      u - 0.5,
      0.51 * r * sin(v * TAU),
      j === 2 || j === 3 ? shine : base,
    ]
  })
}

export function mechanisms(root, pipe, source) {
  const mat = G.porcelain(pipe),
    gem = G.porcelain(pipe, true)
  const rig = new T.Group()
  root.add(rig)
  rig.name = 'HeartPivot'
  const crown = mesh(G.locket(true), gem, rig),
    base = mesh(G.locket(false), gem, rig)
  crown.name = 'HeartTop'
  base.name = 'HeartBase'
  const locks = [-1, 1].map((s) => batch(root, 'Clasp' + s, G.clasp(s), mat, 5))
  const knot = new T.Vector2()
  const wires = batch(root, 'Ligatures', braid(), ligatures(pipe, knot), 20)
  const shards = batch(root, 'Splinters', splinter(), mat, 84)
  const pools = [...locks, wires, shards]
  const o = new T.Object3D(),
    a = new V(),
    b = new V(),
    dir = new V(),
    hook = new V(),
    hand = new V()
  const snap = memories(root, source, pipe)
  const random = rng(8322),
    seeds = Array.from({ length: 84 }, () => [random(), random(), random(), random()])
  function push(m, color) {
    o.updateMatrix()
    if (color) m.setColorAt(m.count, color)
    m.setMatrixAt(m.count++, o.matrix)
  }
  function tie(start, end, r, color) {
    const len = dir.subVectors(end, start).length()
    if (len < 0.01 || r < 0.0005) return
    o.position.lerpVectors(start, end, 0.5)
    o.quaternion.setFromUnitVectors(up, dir.multiplyScalar(1 / len))
    o.scale.set(r, len, r)
    push(wires, color)
  }
  function chip(x, y, z, r, h, spin, yaw, paint) {
    if (r < 0.001 || y < 0.018) return
    o.position.set(x, max(y, h * 0.51), z)
    o.rotation.set(0.63 * sin(spin), yaw, spin)
    o.scale.set(r, h, r)
    push(shards, paint)
  }
  function chips(x, y, z, age, n, size, col, side = 0, offset = 0) {
    if (age < 0 || age > 0.69) return
    for (let i = 0; i < n; i++) {
      const [p, v, h, k] = seeds[(13 * i + n + offset) % seeds.length]
      const t = age * (1.22 + k * 0.53)
      const dist = size * t * (1.25 + v * 2.73),
        alt = y + size * t * (2.34 + h * 6.2 - 8.03 * t)
      const scale = size * (1 - smooth(0.25, 0.84, t))
      chip(
        x + dist * (side || sin(p * TAU)),
        alt,
        z + cos(p * TAU) * dist * (side ? 0.53 : 1),
        (0.036 + 0.091 * h) * scale,
        (0.21 + k * 0.49) * scale,
        p * TAU + t * 6.15,
        p * 15 - t * 6,
        i % 4 === 0 ? glint : col,
      )
    }
  }
  function cutCloth(t, p, jaws) {
    const s = sin(p.yaw),
      c = cos(p.yaw),
      dt = t - snip
    const pull = smooth(-0.68, -0.077, dt)
    knot.set(1.15 * pull - 0.09, pull)
    for (let j = 0; j < 2; j++) {
      const side = 2 * j - 1,
        jaw = jaws[j]
      jaw.updateMatrix()
      for (let i = 0; i < 5; i++) {
        const z = 2.71 + i * 2.45
        const k = smooth(0.29 + i * 0.09, 0.61 + i * 0.09, t) * (1 - smooth(0.36, 0.78, dt))
        const fly = max(0, dt),
          x = side * fly * (3.91 + i * 0.48)
        const y = 0.98 + fly * (5.71 + sin(i * 3.67) - 10.8 * fly)
        const X = p.x + c * x + s * (z + fly),
          Z = p.z - s * x + c * (z + fly)
        if (k > 0.001) {
          o.position.set(X, max(0.98 * k, y), Z)
          o.rotation.set(-0.65 + fly * 6.7, p.yaw + side * fly * 5, -side * fly * 3.4, 'YXZ')
          o.scale.setScalar(k)
          push(locks[j])
        }
        a.set(side * 0.106, 0.144, z).applyMatrix4(jaw.matrix)
        if (dt <= 0) {
          b.set(X, 0.98, Z)
          tie(a, b, 0.043 * k * (1 - smooth(-0.092, 0, dt)), ruby)
        }
        chips(p.x + s * z, 0.68, p.z + c * z, dt, 3, 0.65, brass, side, i * 5 + j)
        // Barbs pivot out of the very same blades on the return stroke.
        const dt2 = t - release
        const h = smooth(-0.49, -0.087, dt2) * (1 - smooth(0.06, 0.31, dt2))
        if (h > 0) {
          const yaw = jaw.rotation.y
          const ext = side * (0.31 + 1.11 * h)
          o.position.set(a.x + cos(yaw) * ext, a.y + 0.04, a.z - sin(yaw) * ext)
          o.rotation.set(0, yaw, -side * 1.57, 'YXZ')
          o.scale.set(0.28 * h, 2.21 * h, 0.47 * h)
          push(shards, i % 2 ? brass : ruby)
          chips(a.x, a.y, a.z, dt2, 3, 0.84, ruby, side, i * 5 + j)
        }
      }
    }
  }
  function remember(t, path, tip) {
    const tug = smooth(pierce - 0.77, pierce - 0.024, t)
    knot.set(1.12 * tug - 0.06, tug)
    b.copy(tip)
    for (let i = 0; i < path.length; i++) {
      if (duplicate(path, i)) continue
      const q = path[i],
        k = smooth(i * 0.21 + 0.09, i * 0.21 + 0.38, t) * (1 - smooth(3.96, 4.48, t))
      a.set(q.x, pinHeight(i, t) + 0.28 * k, q.z)
      tie(b, a, 0.036 * k * (1 - smooth(pierce, pierce + 0.15, t)), ruby)
      b.copy(a)
      chips(q.x, 0.95, q.z, t - pierce, 7, 0.93, ruby, 0, i * 4)
      chips(q.x, 0.15, q.z, t - withdraw, 5, 0.89, ice, 0, i * 7)
    }
  }
  function heart(t, yaw) {
    const dt = t - CONTACT,
      lift = smooth(17.41, 19.66, t),
      k = smooth(17.23, 18.51, t)
    const pulse = (1 - smooth(-0.63, -0.27, dt)) * max(0, cos(10.4 * dt)) ** 6
    const size = k * (1 + 0.052 * pulse)
    const y = lerp(4.15, HEART_Y, lift),
      z = HEART_Z
    const pull = smooth(0.018, 0.58, dt),
      fall = smooth(0.023, 0.72, dt)
    const hot = smooth(-0.055, 0, dt) * (1 - smooth(0.03, 0.225, dt))
    const draw = smooth(19.32, CONTACT - 0.054, t)
    knot.set(draw, hot + 0.65 * pulse)
    gem.emissive.setRGB(0.057 + 0.19 * pulse + hot * 1.26, 0.009 + hot * 0.37, 0.016 + hot * 0.14)
    rig.rotation.y = yaw
    rig.updateMatrix()
    crown.scale.setScalar(size * (1 - smooth(0.51, 1.13, dt)))
    base.scale.setScalar(size * (1 - smooth(0.41, 0.79, dt)))
    crown.visible = crown.scale.x > 0.001
    base.visible = base.scale.x > 0.001
    crown.position.set(-4.82 * pull, y + 4.03 * pull, z - 1.21 * pull)
    base.position.set(4.36 * fall, y - 5.69 * fall, z + 0.46 * fall)
    crown.rotation.set(0.42 * pull, -0.3 * pull, 0.61 * pull)
    base.rotation.set(-1.57 * fall, 1.19 * fall, -0.91 * fall)
    crown.updateMatrix()
    base.updateMatrix()
    a.set(0, 3.39, 0).applyMatrix4(crown.matrix).applyMatrix4(rig.matrix)
    tie(a, hook, 0.105 * crown.scale.x, ruby)
    b.set(0, -3.05, 0).applyMatrix4(base.matrix).applyMatrix4(rig.matrix)
    tie(b, hand, 0.068 * size * (1 - smooth(0.001, 0.066, dt)), ruby)
    for (let i = 0; i < 8; i++) {
      const th = ((i + 0.5) * PI) / 4
      a.set(14.04 * sin(th + yaw), 0.22, 14.04 * cos(th + yaw))
      b.set(sin(th) * 1.57, -1.17, 0.73 * cos(th))
        .applyMatrix4(base.matrix)
        .applyMatrix4(rig.matrix)
      const u = smooth(17.32 + i * 0.059, 18.49 + i * 0.091, t) * (1 - smooth(0, 0.24 + i * 0.014, dt))
      b.lerp(a, 1 - u)
      tie(a, b, 0.054 * u, i % 2 ? garnet : ruby)
      chip(a.x, 0.44, a.z, 0.18 * u, 0.91 * u, 0, th, brass)
    }
    if (dt >= 0 && dt < 1) {
      for (let j = 0; j < 32; j++) {
        const [p, v, h, q] = seeds[j],
          u = dt * (0.87 + h * 0.56)
        const scale = (1 - smooth(0.25, 0.89, u)) * (0.42 + q)
        a.set(
          (p * 2 - 1) * (2.41 + u * 12.6) - u * 2.19,
          y + u * (13.24 * v - 4.13 - 8.28 * u),
          z + (h - 0.5) * (1.64 + u * 8.37),
        ).applyMatrix4(rig.matrix)
        chip(
          a.x,
          a.y,
          a.z,
          0.18 * scale,
          0.69 * scale,
          PI * 0.5 + u * 11 * p,
          p * TAU,
          j % 5 === 0 ? glint : j % 3 ? ruby : brass,
        )
      }
    }
  }
  const control = {
    hand,
    hook,
    jaws: null,
    update(f, tip) {
      for (const pool of pools) pool.count = 0
      crown.visible = base.visible = false
      const cast = f.cast,
        first = cast?.marks[0],
        t = cast?.t
      snap(f, cast?.id === 'trace' && t < pierce + 0.33 ? first?.nodes : null)
      if (first && cast.id === 'tailor') cutCloth(t, first, control.jaws)
      if (first && cast.id === 'trace') remember(t, first.nodes, tip)
      if (cast?.id === 'ninth') {
        if (t > 17.22 && t < CONTACT + 1.15) heart(t, cast.view)
        const m = cast.marks[cast.fired - 1]
        if (m && m.kind !== 'sever' && t < m.time + 0.68) {
          if (m.kind === 'hand') chips(m.x, 0.14, m.z, t - m.time, 21, 1.4, brass)
          else for (const p of m.nodes) chips(p.x, 0.24, p.z, t - m.time, 7, 1.06, brass)
        }
      }
      for (const m of pools) {
        m.visible = m.count > 0
        if (m.visible) {
          m.instanceMatrix.needsUpdate = true
          if (m.instanceColor) m.instanceColor.needsUpdate = true
        }
      }
    },
  }
  return control
}
