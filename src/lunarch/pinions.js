import * as T from 'three'
import { smooth as S } from '../combat.js'
import { wash } from './sumi.js'
import { pigment } from './brush.js'

const { sin, cos, abs, min, max } = Math
const V = T.Vector3

// Folded, notched plates. Each has its own root, bend, tip and bank.
// The ridge has physical depth, including when viewed down the flight path.
const vertex = /* glsl */ `
attribute vec4 socket, elbow, point;
attribute vec3 vane;
varying vec2 st;
varying vec3 posVS;
varying vec3 metal;
void main(){
  st=uv;
  float u=position.x;
  vec3 a=mix(socket.xyz,elbow.xyz,u), b=mix(elbow.xyz,point.xyz,u);
  vec3 across=vane;
  vec3 keel=cross(b-a,across);
  keel*=length(across)/max(1.e-6,length(keel));
  vec3 p=mix(a,b,u)+across*position.y+keel*position.z;
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  metal=vec3(socket.w,elbow.w,point.w);
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const fragment = /* glsl */ `
uniform vec3 heroView;
varying vec3 posVS,metal;
void main(){
  float u=st.x, v=st.y, d=abs(v);
  float heat=metal.y, gilt=metal.z;
  vec3 n=cross(dFdx(posVS),dFdy(posVS));
  n/=max(1.e-7,length(n));
  float silk=abs(dot(n,vec3(.37,.78,.49)));
  float light=smoothstep(.49,.91,silk);
  float grinding=texture2D(atlas,vec2(.14*u,.46*v)).g;
  float rib=line(v,.04);
  float bevel=line(d-.82,.054);
  float split=smoothstep(.48,.63,u+.26*v);
  vec3 iron=vec3(.012,.003,.023)+vec3(.084,.04,.087)*light;
  vec3 lacquer=mix(vec3(.075,.001,.019),vec3(1.01,.004,.049),
      .09+.24*light+.49*step(.0,v)+.18*grinding);
  vec3 body=mix(lacquer,iron,.96*max(split,smoothstep(.71,.95,d)));
  // A crescent cut out of the dark end and inlaid with beaten gold.
  vec2 stamp=vec2((u-.65)*7.6,v);
  float coin=1.-smoothstep(.49,.61,length(stamp));
  float bite=1.-smoothstep(.44,.57,length(stamp-vec2(.25,.16)));
  float crescent=coin*(1.-bite);
  float vein=line(u-.47-.13*d,.014);
  float gold=max(crescent,max(vein*.53,max(bevel*(.44+.43*step(.0,v)),.43*rib)));
  vec3 foil=mix(vec3(.87,.24,.062),vec3(2.54,1.39,.49),.53*light+.47*heat);
  float hot=(1.-smoothstep(.0,.65,u))*(.65+.35*light);
  body+=vec3(.91,.006,.026)*hot*heat;
  body=mix(body,foil,max(gold,gilt));
  body+=vec3(2.87,1.78,1.16)*heat*(hot*(1.-smoothstep(.07,.38,u))+.26*gold);
  vec2 toHero=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float front=smoothstep(-.04,.24,posVS.z-heroView.z);
  float cover=front*(1.-smoothstep(.24,.81,length(toHero*vec2(1.,.58))));
  paint(body,metal.x*(1.-.89*cover),.049);
}`

// A flung half leaves a fan of short hooked brush marks. Each feather has
// three separate folded surfaces; the gold flick stops short of the tip.
// The same per-feather sockets drive all three in a single draw.
const quillVertex = /* glsl */ `
attribute vec4 socket, elbow, point;
attribute vec3 vane;
uniform float age;
varying vec3 posVS;
varying vec2 st,pressure;
varying vec4 ink;
void main(){
  float u=uv.x, v=uv.y, side=point.w, kind=position.z;
  float t=age;
  float seed=side*.31+.19*kind;
  float arc=sin(3.141593*u);
  float wave=sin(6.*u+side*3.-t*12.);
  float span=u*(1.-.063*kind);
  vec3 a=mix(socket.xyz,elbow.xyz,span), b=mix(elbow.xyz,point.xyz,span);
  vec3 keel=cross(b-a,vane);
  keel*=length(vane)/max(1.e-6,length(keel));
  float spread=side*u*(2.4*u-1.1);
  float lift=arc*(.57*wave+.39*side);
  float w=arc*(1.36-.62*u)*(.97+.18*wave);
  float offset=(kind-1.)*(.49+.31*wave);
  float x=spread+lift+w*(offset+v*(kind<.5?1.47:kind<1.5?1.:.144));
  float z=arc*((kind-1.)*.63+.56*(1.-v*v)+side*v+.43*wave);
  vec3 p=mix(a,b,span)+vane*x+keel*z;
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
  st=uv;
  float aInk=socket.w*(1.-smoothstep(.48,1.,u)*.74);
  ink=vec4(kind,seed,t,aInk);
  pressure=vec2(elbow.w*(1.18-.64*u),.24*u*u);
}`
function quillGeometry(geo, touch) {
  const n = touch ? 12 : 22
  const vertices = [],
    tex = [],
    indices = []
  for (let kind = 0; kind < 3; kind++) {
    for (let i = 0; i <= n; i++) {
      const u = i / n
      for (let j = -1; j <= 1; j++) {
        const k = vertices.length / 3
        vertices.push(u, j, kind)
        tex.push(u, j)
        if (i && j > -1) indices.push(k - 4, k - 1, k, k, k - 3, k - 4)
      }
    }
  }
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
}

function metalGeometry(geo) {
  const vertices = [],
    uv = [],
    idx = []
  for (const [u, left, right, ridge] of [
    [0, 0.09, 0.09, 0.04],
    [0.12, 0.39, 0.45, 0.23],
    [0.32, 0.72, 0.85, 0.38],
    [0.47, 0.88, 1, 0.43],
    [0.53, 0.95, 0.51, 0.41],
    [0.57, 1, 0.93, 0.39],
    [0.69, 0.81, 0.84, 0.32],
    [0.74, 0.36, 0.76, 0.26],
    [0.77, 0.61, 0.69, 0.22],
    [0.91, 0.2, 0.32, 0.08],
    [1, 0, 0, 0],
  ]) {
    const k = vertices.length / 3
    vertices.push(u, -left, 0, u, 0, ridge, u, right, 0)
    uv.push(u, -1, u, 0, u, 1)
    if (k) for (let i = k; i < k + 2; i++) idx.push(i - 3, i - 2, i, i, i - 2, i + 1)
  }
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
}
function pinions(group, pipe, atlas, name, capacity, trail = false) {
  const geo = new T.InstancedBufferGeometry()
  if (trail) quillGeometry(geo, pipe.touch)
  else metalGeometry(geo)
  const buffer = (key, dim = 4) => {
    const attr = new T.InstancedBufferAttribute(new Float32Array(capacity * dim), dim).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute(key, attr)
    return attr
  }
  const roots = buffer('socket'),
    bows = buffer('elbow'),
    tips = buffer('point'),
    widths = buffer('vane', 3)
  const age = { value: 0 }
  const mesh = trail
    ? wash(group, pipe, atlas, name, 6, geo, pigment, { age }, quillVertex)
    : wash(group, pipe, atlas, name, 6, geo, fragment, {}, vertex)
  geo.instanceCount = 0
  return {
    clear() {
      mesh.visible = false
      geo.instanceCount = 0
    },
    set(a, b, c, across, alpha, heat, detail) {
      if (alpha < 0.007) return
      const i = geo.instanceCount++
      roots.setXYZW(i, a.x, a.y, a.z, alpha)
      bows.setXYZW(i, b.x, b.y, b.z, heat)
      tips.setXYZW(i, c.x, c.y, c.z, detail)
      widths.setXYZ(i, across.x, across.y, across.z)
    },
    draw(elapsed = 0) {
      age.value = elapsed
      mesh.visible = geo.instanceCount > 0
      if (mesh.visible)
        roots.needsUpdate = bows.needsUpdate = tips.needsUpdate = widths.needsUpdate = true
    },
  }
}

// Follow the actual cutting edge back through a bounded length of its path.
// The outer feathers fall short and turn outwards. At a reversal, retract
// the whole fan instead of leaving two opposing sweeps across the actor.
export function plumage(group, pipe, atlas, side) {
  const fan = pinions(group, pipe, atlas, 'Lunar • pinions ' + side, 7, true)
  const root = new V(),
    mid = new V(),
    tip = new V(),
    across = new V(),
    eye = new V(),
    fly = new V(),
    curl = new V(),
    p = new V(),
    q = new V(),
    r = new V(),
    width = new V()
  return {
    clear: fan.clear,
    sweep(edge, now, recorded, origin, life, intensity, scale, orbit) {
      const length = min(recorded, life * (pipe.reduced ? 0.68 : 1))
      if (length < 0.002) return
      edge.at(now, root).sub(origin)
      edge.at(now - length * 0.41, mid).sub(origin)
      edge.at(now - length, tip).sub(origin)
      fly.subVectors(tip, root)
      const reach = fly.length()
      const force = S(0.08, 0.84 * scale, reach)
      if (!force) return
      const span = min(reach, scale * (pipe.reduced ? 1.05 : 1.67))
      fly.normalize()
      curl.subVectors(mid, root)
      const surge = curl.dot(fly)
      if (surge <= 0) return
      curl.addScaledVector(fly, -surge).clampLength(0, 0.31 * span)
      if (pipe.staffAxes) eye.setFromMatrixColumn(pipe.staffAxes, 2)
      else eye.set(0, 0, 1)
      across.crossVectors(eye, fly)
      const broadside = across.length()
      const power = intensity * force * S(0.015, 0.23, surge) * (0.55 + 0.45 * broadside)
      if (broadside < 0.0001) return
      across.normalize()
      const count = pipe.reduced ? 1 : pipe.touch || !orbit ? 2 : 3
      const size = min(scale, span * (0.32 + 0.76 * broadside)) * (orbit ? 1 : 0.87)
      for (let i = -count; i <= count; i++) {
        const u = i / count,
          a = abs(u)
        const outside = a === 1
        const depth = (1 - 0.44 * a - 0.12 * u) * span
        const spread = size * u * (0.56 + 0.34 * force)
        p.copy(root).addScaledVector(across, 0.084 * spread)
        q.copy(root)
          .addScaledVector(fly, 0.47 * depth)
          .addScaledVector(curl, 0.96 + 0.45 * broadside)
          .addScaledVector(across, spread * 0.095)
          .addScaledVector(eye, -0.11 * size * a)
        r.copy(root)
          .addScaledVector(fly, depth)
          .addScaledVector(across, spread * 0.54)
          .addScaledVector(eye, -0.21 * a * size)
        width
          .copy(across)
          .applyAxisAngle(fly, 0.58 * u + (side ? -0.23 : 0.23))
          .multiplyScalar(size * (outside ? 0.046 : 0.137 - 0.057 * a))
        fan.set(p, q, r, width, power * (1 - 0.23 * a), (1 - 0.51 * a) * (pipe.reduced ? 0.57 : 1), u)
      }
      fan.draw(recorded)
    },
  }
}

// Contact ejects a small, asymmetric spray of gold leaf from the target.
// Only the closing strike opens both sides and drives the optical impulse.
export function orbitHit(group, pipe, atlas, rig) {
  const fan = pinions(group, pipe, atlas, 'Orbit Breaker • gold leaf', 12)
  const where = new V(),
    center = new V(),
    eye = new V(),
    right = new V(),
    up = new V(),
    dir = new V(),
    across = new V(),
    p = new V(),
    q = new V(),
    r = new V()
  let at = -10,
    beat = 0,
    pending = null
  return {
    hit(g, data) {
      where.copy(data.point)
      at = g.time
      beat = data.i
      pending = data.a
    },
    reset() {
      at = -10
      pending = null
      fan.clear()
    },
    update(g) {
      fan.clear()
      const t = g.time - at
      const last = beat === 4
      if (t < 0 || t >= (last ? 0.39 : 0.23)) return
      const f = g.field
      // Damage is emitted before the skeleton updates. Resolve the cutting
      // edge once on that frame, then let the leaves fall in world space.
      if (pending) {
        if (pending === g.action) {
          const blade = rig.halves[(beat < 2 ? 1 : 0) ^ pending.swapFrom]
          p.copy(blade.edge).add(blade.center)
          if (p.distanceToSquared(where) < 1.34) where.copy(p)
        }
        pending = null
      }
      center.set(where.x - (f?.ox || 0), where.y - (f?.oy || 0), where.z - (f?.oz || 0))
      if (last && !pipe.reduced && t < 0.18)
        pipe.focusImpact?.(center.x, center.y, center.z, t, 0.45, false)
      if (pipe.staffAxes) {
        right.setFromMatrixColumn(pipe.staffAxes, 0)
        up.setFromMatrixColumn(pipe.staffAxes, 1)
        eye.setFromMatrixColumn(pipe.staffAxes, 2)
      } else {
        right.set(1, 0, 0)
        up.set(0, 1, 0)
        eye.set(0, 0, 1)
      }
      center.addScaledVector(eye, last ? 0.32 : 0.51)
      const n = pipe.touch || pipe.reduced ? 3 : 6
      for (let i = 0; i < (last ? 2 * n : n); i++) {
        const k = (i % n) / n
        const seed = 2.4 * i + 0.8 * beat
        const life = (last ? 0.31 : 0.182) * (1 + 0.23 * cos(seed))
        const u = t / life
        if (u >= 1) continue
        const side = last ? (i < n ? 1 : -1) : beat % 2 ? -1 : 1
        const angle = 0.17 + 1.31 * k + 0.24 * sin(seed)
        const length = (last ? 1.04 : 0.68) * (0.81 + 0.29 * sin(4.1 * seed)) * (pipe.reduced ? 0.66 : 1)
        const burn = 1 - S(0.032, 0.134, t)
        dir
          .copy(right)
          .multiplyScalar(side * cos(angle))
          .addScaledVector(up, sin(angle) * (i % 3 === 2 ? -1 : 1))
          .addScaledVector(eye, 0.37 * cos(seed))
          .normalize()
        const d = length * (1 - (1 - u) ** 4 * 0.74)
        p.copy(center).addScaledVector(dir, d * (0.13 + 0.74 * S(0, 0.52, u)))
        p.y -= t * t * 4.9
        r.copy(center).addScaledVector(dir, d)
        r.y -= t * t * 4.9
        across
          .crossVectors(eye, dir)
          .normalize()
          .applyAxisAngle(dir, 2.4 * u * sin(seed))
          .multiplyScalar(length * (0.022 + 0.041 * burn) * (1 - 0.44 * u))
        q.copy(p).lerp(r, 0.49).addScaledVector(across, 0.77)
        fan.set(p, q, r, across, 1 - S(0.57, 1, u), burn, i % 3 === 0 ? 0.12 : 0.81)
      }
      fan.draw()
    },
  }
}
