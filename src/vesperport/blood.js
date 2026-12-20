// The strike follows the spell wind-up. The short fan reads at contact,
// separates into ballistic drops, then settles into dark wet surface marks.
// Both batches are opaque world geometry and participate in depth and rain.
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { rng } from '../mesh.js'
const V = T.Vector3,
  Q = T.Quaternion
const { min, max, cos, sin, PI } = Math
const UP = new V(0, 1, 0),
  FRONT = new V(0, 0, 1)
const scratch = new V(),
  dir = new V(),
  at = new V(),
  facing = new Q(),
  inverse = new Q()
const normal = new V(),
  scale = new V(),
  spin = new Q(),
  matrix = new T.Matrix4()
const tint = new T.Color()
const gravity = 19
function batch(scene, geometry, material, count) {
  const mesh = new T.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0, tint)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  scene.add(mesh)
  return mesh
}
function droplet() {
  const g = new T.SphereGeometry(1, 8, 10)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const w = 0.59 + 0.37 * y + 0.09 * sin(y * 7.8)
    p.setXYZ(i, p.getX(i) * w + 0.29 * (1 - y * y), y, p.getZ(i) * w)
  }
  g.computeVertexNormals()
  return g
}
function stain() {
  // The breakup is in local coordinates. Rotating the receiver never
  // slides the liquid over the surface. No luminous rim or camera overlay.
  return new T.ShaderMaterial({
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
      varying vec2 local;
      varying vec3 dye;
      void main(){
        local=uv*2.-1.;
        dye=instanceColor.rgb;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 local;
      varying vec3 dye;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=local;
        vec2 q=p*4.+dye.g*1831.;
        float n=noise(q)+.42*noise(q*2.4)+.14*noise(q*6.);
        float r=length(p)+.39*(n-.7)+.045*p.y;
        if (r>.72) discard;
        float edge=smoothstep(.53,.73,r);
        float glint=smoothstep(.49,.55,r)*(1.-smoothstep(.56,.62,r))*max(0.,-p.y);
        vec3 base=dye*(.75+.26*n-.55*edge);
        gl_FragColor=vec4(base+vec3(.18,.034,.034)*glint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}
export function bloodEffects(scene, city, small) {
  const count = small ? 150 : 360
  const markCount = small ? 340 : 760
  const drops = batch(
    scene,
    droplet(),
    new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.045,
      emissive: 0x430008,
    }),
    count,
  )
  const stains = batch(scene, new T.PlaneGeometry(2, 2), stain(), markCount)
  const stream = Array.from({ length: count }, () => ({
    live: false,
    origin: new V(),
    last: new V(),
    v: new V(),
    color: new T.Color(),
  }))
  const marks = Array.from({ length: markCount }, () => ({
    owner: null,
    local: new V(),
    rot: new Q(),
    color: new T.Color(),
  }))
  const layers = [drops, stains]
  const pools = new Map()
  const random = rng(481957)
  const ray = new R.Ray(new V(), new V())
  let dCursor = 0,
    mCursor = 0
  const stats = { bursts: 0, drops: 0, marks: 0, landed: 0, pooled: 0, cleared: 0 }
  function loss(p, reduced = false) {
    const v = p.body.linvel()
    const speed = Math.hypot(v.x, v.z)
    const angle = speed > 0.1 ? Math.atan2(v.z, v.x) : random() * 2 * PI
    const number = reduced ? 5 : small ? 12 : 19
    const origin = p.body.translation()
    stats.bursts++
    pools.set(p, city.time + 0.34)
    for (let i = 0; i < number; i++) {
      const d = stream[dCursor++ % count]
      const main = i < 4
      const a = angle + (random() - 0.5) * (p.cause === 'silk' ? 3.79 : 5.7)
      const push = (main ? 4.7 : 1.36) + random() * 3.2
      d.owner = p
      d.live = true
      d.birth = city.time
      d.lastTime = 0
      d.origin.set(origin.x + 0.19 * cos(a), origin.y + 0.31 * (random() - 0.5), origin.z + 0.19 * sin(a))
      d.last.copy(d.origin)
      d.v.set(cos(a) * push, 0.68 + random() * 3.65, sin(a) * push)
      d.v.x += v.x * 0.21
      d.v.z += v.z * 0.21
      if (reduced) d.v.multiplyScalar(0.57)
      d.r = main ? 0.049 + random() * 0.027 : 0.015 + random() * 0.028
      d.color.setRGB(0.23 + random() * 0.32, 0.001 + random() * 0.003, 0.012 + random() * 0.012)
    }
  }
  function revive(p) {
    pools.delete(p)
    for (const d of stream) if (d.owner === p) d.live = false
    for (const m of marks)
      if (m.owner === p) {
        m.owner = null
        stats.cleared++
      }
  }
  function trace(origin, direction, distance) {
    ray.origin.copy(origin)
    ray.dir.copy(direction)
    // Keep the environment, including loose pieces. The avatar bodies
    // use collision group 2. They cannot occlude their own surface traces.
    return city.world.castRayAndGetNormal(
      ray,
      distance,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      0x00010001,
      city.collider,
    )
  }
  function deposit(p, hit, r, pool, now) {
    const receiver = city.lookup.get(hit.collider.handle)
    if (!receiver && hit.collider.handle !== city.ground.handle) return false
    normal.copy(hit.normal)
    if (normal.lengthSq() < 0.3 || hit.timeOfImpact < 0.0001) return false
    normal.normalize()
    const mark = marks[mCursor++ % markCount]
    mark.owner = p
    mark.receiver = receiver
    mark.birth = now
    mark.angle = random() * 2 * PI
    mark.pool = pool
    mark.width = r
    mark.length = r * (pool ? 1.22 : 1.12 + random() * 1.35)
    mark.color.setRGB(
      (pool ? 0.19 : 0.27) + 0.135 * random(),
      0.0017 + random() * 0.002,
      0.009 + 0.008 * random(),
    )
    mark.local.copy(ray.origin).addScaledVector(ray.dir, hit.timeOfImpact).addScaledVector(normal, 0.009)
    mark.rot.setFromUnitVectors(FRONT, normal).multiply(spin.setFromAxisAngle(FRONT, mark.angle))
    if (receiver) {
      inverse.copy(receiver.rot).invert()
      mark.local.sub(receiver.pos).applyQuaternion(inverse)
      mark.rot.premultiply(inverse)
    }
    stats.landed++
    if (pool) stats.pooled++
    return true
  }
  function update(now) {
    drops.count = stains.count = 0
    for (const d of stream) {
      if (!d.live) continue
      const age = now - d.birth
      if (age > 1.65 || !d.owner.dead) {
        d.live = false
        continue
      }
      at.copy(d.origin).addScaledVector(d.v, age)
      at.y -= (gravity * age * age) / 2
      if (d.lastTime !== age) {
        dir.subVectors(at, d.last)
        const len = dir.length()
        if (len > 0.0001) {
          dir.multiplyScalar(1 / len)
          const hit = trace(d.last, dir, len)
          if (hit) {
            deposit(d.owner, hit, d.r * (1.72 + random() * 1.7), false, now)
            d.live = false
            continue
          }
        }
        d.last.copy(at)
        d.lastTime = age
      }
      dir.copy(d.v)
      dir.y -= age * gravity
      const length = dir.length()
      if (length < 0.0001) dir.copy(UP)
      else dir.multiplyScalar(1 / length)
      facing.setFromUnitVectors(UP, dir)
      const taper = 1 + max(0, 1 - age / 0.41) * min(7.4, length * 1.08)
      scale.set(d.r, d.r * taper, d.r)
      drops.setMatrixAt(drops.count, matrix.compose(at, facing, scale))
      drops.setColorAt(drops.count++, d.color)
    }
    for (const [p, check] of pools) {
      if (now < check) continue
      if (!p.dead || now - p.downAt > 14) {
        pools.delete(p)
        continue
      }
      pools.set(p, now + 0.15)
      const v = p.body.linvel()
      if (v.x * v.x + v.y * v.y + v.z * v.z > 2.25) continue
      scratch.copy(p.body.translation())
      dir.set(0, -1, 0)
      const hit = trace(scratch, dir, 0.47)
      if (hit && hit.normal.y > 0.72 && deposit(p, hit, 0.61 + random() * 0.18, true, now))
        pools.delete(p)
    }
    for (const m of marks) {
      if (!m.owner) continue
      const age = now - m.birth
      const surface = m.receiver
      const lifetime = m.pool ? 48 : 24
      if (
        age > lifetime ||
        !m.owner.dead ||
        surface?.children ||
        surface?.repair ||
        (surface?.parent && !city.chips.has(surface))
      ) {
        m.owner = null
        continue
      }
      at.copy(m.local)
      facing.copy(m.rot)
      if (surface) {
        at.applyQuaternion(surface.rot).add(surface.pos)
        facing.premultiply(surface.rot)
      }
      const grow =
        (m.pool ? 0.17 + 0.83 * T.MathUtils.smoothstep(age, 0, 2.26) : 0.68 + 0.32 * min(1, age * 12)) *
        min(1, (lifetime - age) * 0.5)
      scale.set(m.width * grow, m.length * grow, 1)
      stains.setMatrixAt(stains.count, matrix.compose(at, facing, scale))
      tint.copy(m.color).multiplyScalar(1 - 0.4 * min(1, age / 14))
      tint.g = m.color.g // Stable breakup seed while the mark darkens.
      stains.setColorAt(stains.count++, tint)
    }
    stats.drops = drops.count
    stats.marks = stains.count
    for (const batch of layers) {
      batch.visible = batch.count > 0
      if (batch.visible) batch.instanceMatrix.needsUpdate = batch.instanceColor.needsUpdate = true
    }
  }
  function dispose() {
    pools.clear()
    for (const mesh of layers) {
      mesh.removeFromParent()
      mesh.dispose()
      mesh.material.dispose()
      mesh.geometry.dispose()
    }
  }
  return { loss, revive, update, dispose, stats }
}
