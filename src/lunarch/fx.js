import * as T from 'three'
import { smooth as S, clamp } from '../combat.js'
import { rng } from '../mesh.js'
import { makeAtlas } from '../aporia/ink.js'
import { impact } from './moves.js'
const V = T.Vector3,
  { sin, cos, PI, abs, min, max } = Math
const depthGLSL = `uniform sampler2D depthMap,atlas;
uniform vec2 resolution;
float room(){
  vec2 uv=gl_FragCoord.xy/max(resolution,vec2(1.));
  float z=10.8/max(.001,180.-texture2D(depthMap,uv).x*179.94);
  return z-1./max(.0001,gl_FragCoord.w);
}`
const shared = `varying vec2 st;
void main(){
 st=uv;
 vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*p;
}`
function material(pipe, atlas, body, extra = {}, vertexShader = shared) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      depthMap: pipe.depth,
      resolution: pipe.size || pipe.resolution,
      atlas: { value: atlas },
      ...extra,
    },
    vertexShader,
    fragmentShader: depthGLSL + 'varying vec2 st;\n' + body,
  })
}
function batch(g, mat, n, scene, layer) {
  const m = new T.InstancedMesh(g, mat, n)
  m.frustumCulled = false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.renderOrder = layer
  m.name = 'Lunar • ' + layer
  m.count = 0
  scene.add(m)
  return m
}
function ribbon(parent, pipe, atlas, hand) {
  const n = 28,
    geo = new T.BufferGeometry(),
    p = new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(n * 4), 2).setUsage(T.DynamicDrawUsage),
    idx = []
  for (let i = 2; i < 2 * n; i += 2) idx.push(i - 2, i - 1, i, i, i - 1, i + 1)
  geo.setAttribute('position', p)
  geo.setAttribute('uv', uv)
  geo.setIndex(idx)
  const samples = Array.from({ length: n }, () => ({ a: new V(), b: new V(), t: -1 }))
  const mat = material(
    pipe,
    atlas,
    `
 uniform float weight;
 void main(){
  float v=st.y,u=st.x;
  float brush=texture2D(atlas,vec2(u*.63,v*1.47)).g;
  float fade=(1.-smoothstep(.04,.97,u+brush*.18))*smoothstep(-.018,.078,room());
  float silk=1.-smoothstep(.019,.079,abs(v-.885+.017*sin(27.*u)));
  float spine=smoothstep(.52,.91,v);
  vec3 c=mix(vec3(.043,.004,.023),vec3(1.12,.009,.039),spine);
  c=mix(c,vec3(2.1,2.37,2.74),silk);
  float w=smoothstep(.01,.53,v)*(1.-smoothstep(.912,1.,v));
  gl_FragColor=vec4(c,weight*fade*w*(.35+brush*.43+silk*.45));
 }`,
    { weight: { value: 0 } },
  )
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  parent.add(mesh)
  const offset = new V(),
    A = new V(),
    B = new V()
  let head = 0,
    count = 0,
    last = -1
  return {
    reset() {
      count = 0
      last = -1
      mesh.visible = false
    },
    draw(g, blade, strength, life) {
      mesh.visible = strength > 0.01
      if (!mesh.visible) {
        count = 0
        return
      }
      const t = g.time
      offset.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
      A.copy(blade.mesh.position).lerp(blade.edge, 0.26).add(offset)
      B.copy(hand ? blade.tail : blade.tip)
        .lerp(blade.edge, 0.54)
        .add(offset)
      if (t < last || t - last > 0.14 || B.distanceToSquared(samples[head].b) > 64) count = 0
      if (!count || t - last > 0.005) {
        head = (head + 1) % n
        count = min(n, count + 1)
        last = t
        const now = samples[head]
        now.a.copy(A)
        now.b.copy(B)
        now.t = t
      }
      let j = 0
      for (; j < count; j++) {
        const sample = samples[(n + head - j) % n],
          age = (t - sample.t) / life
        if (age > 1) break
        A.copy(sample.a)
          .lerp(sample.b, age * 0.81)
          .sub(offset)
        B.copy(sample.b).sub(offset)
        p.setXYZ(j * 2, A.x, A.y, A.z)
        p.setXYZ(j * 2 + 1, B.x, B.y, B.z)
        uv.setXY(j * 2, age, 0)
        uv.setXY(j * 2 + 1, age, 1)
      }
      geo.setDrawRange(0, max(0, j - 1) * 6)
      mat.uniforms.weight.value = strength
      p.needsUpdate = uv.needsUpdate = true
    },
  }
}
// The central cut has two torn lips, a cooling seam and tapered branching splits.
// Vertices are projected onto the actual terrain once at contact.
function fracture(parent, pipe, atlas) {
  const data = [],
    index = [],
    st = [],
    rand = rng(8297)
  function segment(x, z, u, v, w, n) {
    let sx = x,
      sz = z
    const len = Math.hypot(u - x, v - z),
      dx = (v - z) / len,
      dz = (x - u) / len
    for (let j = 0; j <= n; j++) {
      const k = j / n,
        side = (rand() - 0.5) * w * 1.25
      sx = x + (u - x) * k + dx * side
      sz = z + (v - z) * k + dz * side
      const spread = w * (0.58 + rand() * 0.46) * sin(PI * k) ** 0.45
      const a = data.length / 2
      for (const sign of [-1, 1]) {
        data.push(sx + sign * dx * spread, sz + sign * dz * spread)
        st.push((sx + 14) / 28, sign)
      }
      if (j) index.push(a - 2, a - 1, a, a, a - 1, a + 1)
    }
  }
  segment(-13.6, 0, 13.6, 0, 0.79, 66)
  for (let j = 0; j < 33; j++) {
    const x = rand() * 22 - 11,
      v = (j % 2 ? -1 : 1) * (1.4 + rand() * 3.6)
    segment(x, 0, x + 0.8 + rand() * 3.2, v, 0.058 + rand() * 0.16, 9)
  }
  const geo = new T.BufferGeometry()
  const p = new T.BufferAttribute(new Float32Array(data.length * 1.5), 3)
  geo.setAttribute('position', p)
  geo.setAttribute('uv', new T.Float32BufferAttribute(st, 2))
  geo.setIndex(index)
  const age = { value: 0 }
  const mesh = new T.Mesh(
    geo,
    material(
      pipe,
      atlas,
      `
 uniform float age;
 void main(){
   float x=abs(st.y),u=st.x;
   float fleck=texture2D(atlas,vec2(u*7.,st.y*.31)).r;
   float f=smoothstep(-.19,.0,age+.075-u*.22)*(1.-smoothstep(3.06,5.15,age+fleck*.55));
   float c=1.-smoothstep(.028,.126,abs(x-.5+fleck*.18));
   float red=1.-smoothstep(.45,.91,x);
   vec3 col=vec3(.011,.005,.019)+vec3(1.12,.019,.032)*(red*.81+fleck*c)*exp(-age*.89);
   col+=vec3(3.3,1.17,.62)*c*exp(-age*1.55);
   gl_FragColor=vec4(col,f*(1.-smoothstep(.81,1.,x))*smoothstep(-.021,.012,room()));
 }`,
      { age },
    ),
  )
  mesh.renderOrder = 1
  mesh.frustumCulled = false
  parent.add(mesh)
  let last
  return (g, scar, t) => {
    mesh.visible = t < 5.21
    if (!mesh.visible) return
    if (last !== scar) {
      last = scar
      const c = cos(scar.dir),
        s = sin(scar.dir)
      for (let i = 0; i < data.length; i += 2) {
        const x = data[i] * c + data[i + 1] * s,
          z = -data[i] * s + data[i + 1] * c
        p.setXYZ(i / 2, x, (g.field?.groundAt?.(scar.x + x, scar.z + z) || 0) + 0.053, z)
      }
      p.needsUpdate = true
    }
    mesh.position.set(scar.x - (g.field?.ox || 0), -(g.field?.oy || 0), scar.z - (g.field?.oz || 0))
    age.value = t
  }
}
export function lunarFX(scene, pipe, rig) {
  const group = new T.Group()
  group.name = 'Xích Nguyệt • wake'
  group.visible = false
  scene.add(group)
  const small = pipe.touch,
    atlas = pipe.staffAtlas || makeAtlas(192)
  const trails = rig.halves.map((_, i) => ribbon(group, pipe, atlas, i))
  const drawScar = fracture(group, pipe, atlas)
  const rand = rng(501),
    obj = new T.Object3D(),
    world = new V(),
    rot = new T.Quaternion(),
    fwd = new V(0, 1, 0)
  const seeds = Array.from({ length: 120 }, () => ({
    u: rand(),
    v: rand(),
    k: rand(),
    r: rand(),
    spin: rand() * PI,
  }))
  const impacts = Array.from({ length: 6 }, () => ({ at: -5, pt: new V() }))
  let contact = 0
  function solid(gloss) {
    return material(
      pipe,
      atlas,
      `
    varying vec3 pigment;
    void main(){
      if(room()<-.029)discard;
      gl_FragColor=vec4(pigment,1.);
    }`,
      {},
      `
    varying vec2 st;varying vec3 pigment;
    void main(){
     st=uv;
     vec3 n=normalize(mat3(modelViewMatrix*instanceMatrix)*normal+1e-5);
     pigment=instanceColor*(${gloss ? '.97+.53*abs(n.z)' : '.38+.62*max(0.,n.y)'} );
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    )
  }
  const shard = batch(new T.OctahedronGeometry(), solid(true), small ? 92 : 198, group, 6)
  const slab = batch(new T.DodecahedronGeometry(1, 0), solid(false), small ? 40 : 80, group, 3)
  const dust = batch(
    new T.PlaneGeometry(),
    material(
      pipe,
      atlas,
      `
   void main(){
     vec2 q=st-.5;
     vec4 cell=texture2D(atlas,st*.83);
     float field=1.-smoothstep(.14,.51,length(q)+.27*(cell.r-.5));
     vec3 tint=mix(vec3(.093,.059,.095),vec3(.71,.54,.48),smoothstep(.13,.99,st.y+cell.r*.41));
     gl_FragColor=vec4(tint,field*.29*smoothstep(0.,.57,room()));
   }`,
      {},
      `varying vec2 st;void main(){
     vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     center.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
     gl_Position=projectionMatrix*center;st=uv;
   }`,
    ),
    small ? 15 : 27,
    group,
    4,
  )
  // The iris unfolds *inward* from the paired jaws, casting a black mechanical sun.
  const iris = batch(new T.OctahedronGeometry(), solid(false), 54, group, 2)
  const light = new T.Color(2.95, 2.27, 1.61),
    ruby = new T.Color(2.1, 0.028, 0.057),
    steel = new T.Color(0.63, 0.86, 1.15)
  const rock = new T.Color(0.34, 0.244, 0.217),
    ink = new T.Color(0.053, 0.039, 0.074),
    carmine = new T.Color(0.74, 0.017, 0.029)
  const sets = [iris, shard, slab, dust]
  function put(b, c, w, h, d) {
    if (b.count >= b.instanceMatrix.count) return
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    if (c) b.setColorAt(b.count, c)
    b.setMatrixAt(b.count++, obj.matrix)
  }
  // Allocate instance colors before WebGL first sees a batch.
  for (const b of [iris, shard, slab]) b.setColorAt(0, ink)
  function reset() {
    group.visible = false
    for (const r of trails) r.reset()
    for (const i of impacts) i.at = -5
  }
  return {
    reset,
    hit(data, g) {
      const h = impacts[contact++ % impacts.length]
      h.at = g.time
      h.pt.copy(data.point)
      h.dir = data.a.dir
      h.big = data.big
    },
    dispose() {
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
          if (o.isInstancedMesh) o.dispose()
        }
      })
      if (!pipe.staffAtlas) atlas.dispose()
      group.removeFromParent()
    },
    update(g) {
      if (!g.lunar || g.field?.down) {
        if (group.visible) reset()
        return
      }
      const l = g.moon,
        a = g.action,
        id = a?.id,
        t = id === 'r' ? a.t : 0,
        f = g.field
      const x = f?.ox || 0,
        y = f?.oy || 0,
        z = f?.oz || 0
      group.visible = true
      for (const b of sets) b.count = 0
      const ride = l.flight > 0
      const power = t
        ? S(0.26, 0.55, t) * (1 - S(5.18, 5.75, t)) + S(11.1, 11.72, t) * (1 - S(12.26, 12.55, t))
        : ride
          ? 0.26 + 0.37 * l.thrust
          : l.disc?.back || (l.disc && g.time - l.disc.at < 0.96)
            ? 1
            : a && id !== 'dash'
              ? S(0.04, 0.12, a.t) * (1 - S(g.moves[id].cancel - 0.03, g.moves[id].length, a.t))
              : 0
      for (let i = 0; i < 2; i++)
        trails[i].draw(g, rig.halves[i], power, t ? 0.259 : id === 'e' ? 0.154 : ride ? 0.258 : 0.133)
      for (const h of impacts) {
        const u = g.time - h.at
        if (u < 0 || u > 0.38) continue
        const fade = 1 - S(0.044, 0.368, u),
          size = h.big ? 3.4 : 1
        for (let j = 0; j < (small ? 9 : 17); j++) {
          const r = seeds[j],
            angle = h.dir + (r.u - 0.5) * 2.85,
            rad = (0.28 + 10 * u) * (0.42 + r.k) * size
          const slope = r.v * 1.25 - 0.37
          obj.position.set(
            h.pt.x - x + sin(angle) * rad,
            h.pt.y - y + slope * rad - 6 * u * u,
            h.pt.z - z + cos(angle) * rad,
          )
          obj.quaternion.setFromUnitVectors(
            fwd,
            world.set(sin(angle), slope - 1.5 * u, cos(angle)).normalize(),
          )
          put(
            shard,
            j % 3 ? light : ruby,
            0.026 * size * fade,
            (0.14 + r.u * 0.37) * fade * size,
            0.021 * size * fade,
          )
        }
      }
      for (const p of l.bolts) {
        const len = Math.hypot(p.vx, p.vy, p.vz)
        obj.quaternion.setFromUnitVectors(fwd, world.set(p.vx, p.vy, p.vz).normalize())
        for (let j = 0; j < 3; j++) {
          obj.position.set(
            p.x - x - (p.vx * j) / len,
            p.y - y - (p.vy * j) / len,
            p.z - z - (p.vz * j) / len,
          )
          put(shard, j ? ruby : light, 0.106 - j * 0.038, 1.07, 0.083 - j * 0.024)
        }
      }
      if (ride && l.thrust > 0.12) {
        for (let i = 0; i < 8; i++) {
          const u = (g.time * 2.6 + i * 0.213) % 1,
            side = (i % 2 ? -1 : 1) * (0.64 + u * 0.35)
          obj.position.set(
            g.x + side * cos(g.yaw) - g.vx * u * 0.25,
            g.loft + (f?.elevation || 0) - 0.013 + u * 0.19,
            g.z - side * sin(g.yaw) - g.vz * u * 0.25,
          )
          obj.quaternion.setFromUnitVectors(fwd, world.set(g.vx, 0.02, g.vz).normalize())
          put(shard, i % 2 ? ruby : steel, 0.014, l.thrust * (1 - u) * 1.27, 0.023)
        }
      }
      if (t > 5.27 && t < 11.57) {
        const ring = rig.halves[0].mesh
        const k = S(5.29, 6.86, t) * (1 - S(10.41, 11.56, t))
        const deploy = k * (0.32 + 0.68 * S(6.5, 8.51, t)),
          r = ring.scale.x * 0.45
        for (let i = 0; i < 18; i++) {
          const angle = (i * PI) / 9,
            pivot = angle + 0.24 + 0.85 * (1 - deploy)
          const d = r * (0.93 - 0.36 * deploy)
          obj.position
            .set(cos(angle) * d, sin(angle) * d, 0.052 * r)
            .applyQuaternion(ring.quaternion)
            .add(ring.position)
          obj.quaternion
            .copy(ring.quaternion)
            .multiply(rot.setFromAxisAngle(world.set(0, 0, 1), pivot - PI / 2))
          put(iris, i % 3 ? ink : carmine, 0.17 * k * r, (0.31 + deploy * 0.45) * r, 0.067 * r * k)
          obj.position.z += 0.076 * r
          put(iris, i % 3 ? carmine : steel, 0.029 * k * r, (0.28 + deploy * 0.46) * r, 0.015 * r * k)
          obj.position.z += 0.027 * r
          put(iris, light, 0.009 * k * r, (0.25 + deploy * 0.42) * r, 0.012 * k * r)
        }
      }
      if (t > 8.21 && t < impact) {
        const u = S(8.21, impact, t)
        for (let j = 0; j < (small ? 24 : 53); j++) {
          const r = seeds[j],
            s = sin(a.stage),
            c = cos(a.stage),
            w = 31 * r.u - 15.5,
            h = ((r.v + g.time * 0.18 + u * 1.36) % 1) * 42
          obj.position.set(c * (w - 0.35 * h) + s * r.k * 4, h, -s * (w - 0.35 * h) + c * r.k * 4)
          obj.quaternion.setFromUnitVectors(fwd, world.set(-0.35 * c, 1, 0.35 * s).normalize())
          put(shard, j % 4 ? ruby : light, u * 0.023, r.r * (1 + u * 4), u * 0.035)
        }
      }
      const scar = l.scar,
        age = scar ? g.time - scar.at : 20
      drawScar(g, scar, age)
      if (age < 3.11) {
        const c = cos(scar.dir),
          s = sin(scar.dir)
        if (age < 0.49) pipe.focusImpact?.(scar.x - x, 0.7, scar.z - z, age, 1.34, true)
        for (let j = 0; j < (small ? 38 : 78); j++) {
          const a = seeds[j],
            w = 23 * a.u - 11.5,
            side = j % 2 ? 1 : -1
          const u = max(0, age - 0.14 * (a.u - 0.34)),
            taper = sin(a.u * PI)
          const big = j % 3 === 0
          const height = big
            ? max(0, (8 + 17 * a.v) * u - 18 * u * u)
            : 0.52 * S(0, 0.19, u) * (1 - S(1.26, 2.46, u))
          const d = side * (0.4 + (big ? u * (0.45 + 5 * a.r) : 0.58 * a.k))
          const along = w + min(1, u) * (big ? 5.7 : 1.7) * a.k
          const X = scar.x + c * along + s * d,
            Z = scar.z - s * along + c * d
          const ground = (f?.groundAt?.(X, Z) || 0) - y
          const size =
            (0.32 + 0.68 * a.r) *
            taper *
            (1 - S(big ? 1.09 : 1.34, big ? 1.53 : 2.58, u)) *
            S(0, 0.086, u)
          obj.position.set(X - x, ground + height, Z - z)
          obj.rotation.set(a.spin + u * (big ? 6 : 0.25), scar.dir, side * (a.k + u * (big ? 4 : 0.071)))
          put(
            slab,
            j % 5 ? rock : ink,
            size * (big ? 0.57 : 1.07),
            size * (big ? 0.95 : 1.37),
            size * 0.57,
          )
          if (j % 3 === 1) {
            const width = (1 + 4 * a.r + 1.53 * u) * taper * (1 - S(0.38, 1.55, u)) * S(0, 0.152, u)
            obj.position.y = ground + 0.26 + u * (0.8 + a.v)
            obj.position.x += s * side * u * 3
            obj.position.z += c * side * u * 3
            put(dust, null, width * 1.57, width, 1)
          }
        }
      }
      for (const b of sets) {
        b.visible = b.count > 0
        b.instanceMatrix.needsUpdate = true
        if (b.instanceColor) b.instanceColor.needsUpdate = true
      }
    },
  }
}
