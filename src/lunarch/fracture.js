import { BufferGeometry, Float32BufferAttribute, Vector3 as V } from 'three'

// On a unit sphere the plane bisecting two sites passes through the
// origin. Clip in the tangent plane first, project back onto the sphere
// once. Adjacent cells then share the same edges, even at the poles.
function clip(polygon, normal) {
  const out = []
  let a = polygon[polygon.length - 1]
  let d = a.dot(normal)
  for (const b of polygon) {
    const e = b.dot(normal)
    if (d < 0 !== e < 0) out.push(a.clone().lerp(b, d / (d - e)))
    if (e >= 0) out.push(b)
    a = b
    d = e
  }
  return out
}

function cell(sites, site, side) {
  const y = new V(0, side, 0)
  const u = new V().crossVectors(site, y).normalize()
  const v = new V().crossVectors(site, u)
  let face = [
    site.clone().sub(u).sub(v),
    site.clone().add(u).sub(v),
    site.clone().add(u).add(v),
    site.clone().sub(u).add(v),
  ]
  const plane = new V()
  for (const other of sites) {
    if (site !== other && site.dot(other) > 0.45) face = clip(face, plane.subVectors(site, other))
  }
  return clip(face, y).map((p) => p.normalize())
}

// Every piece has a curved exterior, walls and a darker back. The two
// hemispheres mirror the equator so the original cut closes exactly.
// UV.x is distance from the nearest fracture, UV.y identifies the face.
export function crust(side, small) {
  const count = small ? 66 : 145,
    steps = small ? 2 : 3
  const rand = (i) => Math.sin(i * 17.13 + side * 2.43)
  const sites = Array.from({ length: count }, (_, i) => {
    const y = (i + 0.5 + 0.36 * Math.sin(i * 13.13)) / count
    const r = Math.sqrt(1 - y * y),
      theta = i * 2.399963 + 0.139 * Math.sin(71 * i)
    return new V(r * Math.cos(theta), side * y, r * Math.sin(theta))
  })
  const positions = [],
    pivots = [],
    uv = []
  const center = new V(),
    pivot = new V(),
    zero = new V(),
    bent = new V()
  let seed
  function warp(p, out) {
    // Warp all coincident vertices by the same amount. Fine jogs in the
    // cut and compression towards the point of impact break up the cells.
    const r = p.length()
    if (!r) return out.set(0, 0, 0)
    const x = p.x / r,
      y = Math.abs(p.y) / r,
      z = p.z / r
    const dx = 0.016 * Math.sin(34 * y + 13 * z) + 0.037 * Math.sin(8 * z - 6 * y)
    const dz = 0.019 * Math.sin(19 * x + 11 * y - 14 * z)
    return out.set(0.83 * x + dx, (p.y / r) * (1.2 + 0.13 * Math.sin(8 * x + z)), z + dz).setLength(r)
  }
  function vertex(p, dist, face) {
    const shape = warp(p, bent)
    positions.push(shape.x, shape.y, shape.z)
    pivots.push(pivot.x, pivot.y, pivot.z, seed)
    uv.push(dist, face)
  }
  function tri(a, b, c, kind) {
    vertex(a, 0, kind)
    vertex(b, 0, kind)
    vertex(c, 0, kind)
  }
  for (let i = 0; i < count; i++) {
    const poly = cell(sites, sites[i], side)
    center.set(0, 0, 0)
    for (const p of poly) center.add(p)
    center.normalize()
    warp(center, pivot)
    seed = 0.5 + 0.5 * rand(i)
    const depth = 0.859 + 0.098 * seed
    const base = center.clone().multiplyScalar(depth - 0.07)
    for (let j = 0; j < poly.length; j++) {
      const a = poly[j],
        b = poly[(j + 1) % poly.length]
      const equator = Math.abs(a.y) + Math.abs(b.y) < 1e-6
      const span = new V().subVectors(a, b)
      const height = span.cross(b.clone().sub(center)).length() / Math.max(0.00001, a.distanceTo(b))
      // Concentric subdivisions give the surface curvature while keeping
      // the fracture coordinate continuous across the interior triangles.
      let previous = [center]
      for (let k = 1; k <= steps; k++) {
        const row = []
        const near = height * (1 - (k - 1) / steps),
          far = height * (1 - k / steps)
        for (let h = 0; h <= k; h++) {
          const p = a
            .clone()
            .lerp(b, h / k)
            .lerp(center, 1 - k / steps)
            .normalize()
          row.push(p)
          if (!h) continue
          vertex(previous[h - 1], near, 0)
          vertex(row[h - 1], far, 0)
          vertex(p, far, 0)
          if (h < k) {
            vertex(previous[h - 1], near, 0)
            vertex(p, far, 0)
            vertex(previous[h], near, 0)
          }
          if (k < steps) continue
          const q = row[h - 1],
            r = q.clone().multiplyScalar(depth),
            s = p.clone().multiplyScalar(depth)
          tri(q, r, p, 1)
          tri(p, r, s, 1)
          tri(base, s, r, 2)
          if (equator) tri(p, q, zero, -1)
        }
        previous = row
      }
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('pivot', new Float32BufferAttribute(pivots, 4))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return geo
}

export const lunarVert = /* glsl */ `
attribute vec4 pivot;
varying vec2 st;
varying vec3 local, normalVS, view;
varying vec3 facet;
uniform float alpha, broken, quiet;
void main(){
  float t=max(0.,broken);
  float seed=pivot.w;
  vec3 p=position;
  if((t<=0. && uv.y>.5)||(t>0. && uv.y<-.5))p=vec3(0.);
  vec3 n=position;
  float fade=1.;
  if(t>0. && uv.y>-.5){
    // Short compression followed by lift, rotation and burn-through.
    float elapsed=max(0.,t-.034*seed);
    float eject=1.-exp(-5.8*elapsed);
    float decay=smoothstep(.013+.096*seed, .47+.58*seed,elapsed);
    float speed=mix(1.,.42,quiet);
    float torque=(seed-.51)*12.93*elapsed*speed;
    vec3 axis=normalize(vec3(pivot.y+.4,-pivot.x-.23,pivot.z+seed)+vec3(.00001));
    float c=cos(torque),s=sin(torque);
    vec3 offset=p-pivot.xyz;
    vec3 turn=c*offset+s*cross(axis,offset)+(1.-c)*dot(offset,axis)*axis;
    n=c*n+s*cross(axis,n)+(1.-c)*dot(n,axis)*axis;
    float flank=sign(pivot.x-.12);
    vec3 travel=vec3(.65*pivot.x+flank*(.14+.38*seed),.21+.32*seed+.14*pivot.y,-.08*pivot.z);
    travel.y+=.26*sin(seed*17.);
    // Keep the lens and the centre of the cut clear even at close range.
    float shrink=1.-(.79-.26*seed)*smoothstep(.0,.23,elapsed);
    p=pivot.xyz+turn*(1.-decay)*shrink+speed*travel*eject;
    p.y-=elapsed*elapsed*(.66+.66*seed);
    fade=1.-smoothstep(.63,1.,decay);
  }
  // The two flat cut faces vanish at release. The underside of every
  // separate fragment then becomes visible through the widening gaps.
  local=position;
  normalVS=normalMatrix*n;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  fade*=mix(1.,smoothstep(2.92,6.4,-eye.z),smoothstep(.02,.24,t));
  view=-eye.xyz;
  st=vec2(alpha*fade,seed);
  facet=vec3(uv,broken);
  gl_Position=projectionMatrix*eye;
}`
