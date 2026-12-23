import * as T from 'three'
import { smooth as s } from '../combat'
import { cut } from './lastPage'

// The painted curls already have their own volume. A small deforming grid
// carries them as a single mass, preserving the depth of the individual locks.
// All simulation is in actor space, including gravity and marble contact.
const cols = 9,
  rows = 12,
  stride = rows * cols * 3
const rate = 120,
  frames = 336
const width = (y) => 0.21 + 0.197 * s(0.016, 0.35, y) * (1 - s(0.4, 0.66, y))
const depth = (x, y) => -0.163 + 0.189 * (y - 0.17) + 0.153 * x * x

export function curls(center, scale, rollHead) {
  const rest = [],
    pos = [],
    prev = [],
    constraints = []
  function link(i, j, stiffness) {
    const length = rest[i].distanceTo(rest[j]) * scale
    constraints.push({
      a: pos[i],
      b: pos[j],
      length,
      k: stiffness / (j < cols ? 1 : 2),
      pinned: j < cols,
    })
  }
  const rigid = new T.Object3D()
  const impulse = new T.Vector3(-1.19, 0, 0.36).divideScalar(rate)
  rollHead(rigid, cut, scale)
  for (let row = 0; row < rows; row++)
    for (let c = 0; c < cols; c++) {
      const i = rest.length
      const u = (2 * c) / (cols - 1) - 1
      const y = 0.66 - (0.63 * row) / (rows - 1)
      const p = new T.Vector3(u * width(y), y, depth(u, y))
      rest.push(p.clone())
      p.sub(center).multiplyScalar(scale).applyQuaternion(rigid.quaternion).add(rigid.position)
      pos.push(p)
      // The sweep carries the loose ends sideways before gravity takes over.
      prev.push(p.clone().add(impulse))
      if (!row) continue
      link(i, i - cols, 1)
      if (c) link(i, i - 1, 0.81)
      if (c) link(i, i - cols - 1, 0.46)
      if (c < cols - 1) link(i, i - cols + 1, 0.46)
      if (row > 1) link(i, i - 2 * cols, 0.095)
      if (c > 1) link(i, i - 2, 0.21)
    }
  // Bake the fixed-step solve once. Sampling by fractional time keeps a
  // paused pose, a retry and a 30 Hz display on precisely the same motion.
  const cache = new Float32Array((frames + 1) * stride)
  const v = new T.Vector3(),
    face = new T.Vector3()
  const roots = new T.Euler(0, 0, 0, 'YXZ')
  for (let frame = 0; frame <= frames; frame++) {
    const time = frame / rate
    rollHead(rigid, cut + time, scale)
    face.set(0, 0, 1).applyQuaternion(rigid.quaternion)
    // The curls slide around the nape instead of winding up like a propeller.
    roots.set(rigid.rotation.x, rigid.rotation.y, 0.21 * Math.sin(rigid.rotation.z))
    for (let i = 0; i < cols; i++) {
      pos[i].copy(rest[i]).sub(center).multiplyScalar(scale).applyEuler(roots).add(rigid.position)
      pos[i].y = Math.max(0.014, pos[i].y)
    }
    for (let i = cols; i < pos.length; i++) {
      const p = pos[i]
      v.subVectors(p, prev[i]).multiplyScalar(p.y < 0.033 ? 0.57 : 0.978)
      prev[i].copy(p)
      p.add(v)
      p.y -= 9.81 / (rate * rate)
    }
    for (let pass = 0; pass < 6; pass++) {
      for (const { a, b, k, length, pinned } of constraints) {
        v.subVectors(b, a)
        v.multiplyScalar(k * (1 - length / Math.max(0.0001, v.length())))
        a.add(v)
        if (!pinned) b.sub(v)
      }
      for (let i = cols; i < pos.length; i++) {
        const p = pos[i]
        v.subVectors(p, rigid.position)
        const distance = v.length()
        if (distance < 0.39) {
          // Keep the hanging hair behind the jaw as the crown turns over.
          p.addScaledVector(face, -s(0.0, 0.25, 0.39 - distance) * Math.max(0, v.dot(face) + 0.055))
          v.subVectors(p, rigid.position)
          const radius = v.length()
          if (radius < 0.184) p.addScaledVector(v, 0.184 / Math.max(0.0001, radius) - 1)
        }
        p.y = Math.max(0.021, p.y)
      }
    }
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i],
        q = rest[i]
      const dist = (0.66 - q.y) * scale
      const slide = s(0.66, 1.31, time) * s(0.07, 0.33, dist)
      // Let the train spread across the marble behind the rolling head.
      v.set(
        rigid.position.x - dist * 0.81 + q.x * 0.57,
        0.031 + 0.042 * Math.cos(7 * q.x + 0.36) ** 2 + 0.009 * Math.sin(28 * q.y),
        rigid.position.z - 0.122 - dist * 0.49 - q.x * 0.98,
      )
      v.lerp(p, 1 - slide).toArray(cache, frame * stride + i * 3)
    }
  }
  const points = { value: new Float32Array(stride) }
  function sample(age) {
    const time = Math.min(frames, age * rate)
    const j = Math.min(frames - 1, Math.floor(time)),
      f = time - j
    for (let i = 0; i < stride; i++) {
      const n = j * stride + i
      points.value[i] = cache[n] * (1 - f) + cache[n + stride] * f
    }
  }
  return { points, sample }
}

export const hairVertex = `
  uniform vec3 locks[${cols * rows}];
  uniform mat4 actor;
  vec3 guide(vec3 p) {
    float span=.21+.197*smoothstep(.016,.35,p.y)*(1.-smoothstep(.4,.66,p.y));
    float u=clamp(p.x/span,-1.,1.);
    vec2 coord=vec2((u+1.)*${(cols - 1) / 2}.,clamp((.66-p.y)/.63,.0,1.)*${rows - 1}.);
    ivec2 i=min(ivec2(coord),ivec2(${cols - 2},${rows - 2}));
    vec2 k=coord-vec2(i);
    int j=i.x+i.y*${cols};
    vec3 a=mix(locks[j],locks[j+1],k.x);
    vec3 b=mix(locks[j+${cols}],locks[j+${cols + 1}],k.x);
    vec3 q=mix(a,b,k.y);
    float dz=p.z-(-.163+.189*(p.y-.17)+.153*u*u);
    q.x+=(p.x-u*span)*1.15;
    float rake=1.-smoothstep(.068,.21,q.y);
    q.z+=(1.15-rake*.84)*dz;
    q.y-=dz*.55*rake;
    q.y=max(.004,q.y);
    return q;
  }`
