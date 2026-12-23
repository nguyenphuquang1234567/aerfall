import * as T from 'three'
import { smooth as s } from '../combat'
import { cut } from './lastPage'

// A cross section through the painted locks, from the two bows down to the
// ends. Points and gravity are in the court frame, never in the rolling frame.
const cols = 9,
  rows = 12,
  stride = rows * cols * 3
const rate = 120,
  frames = 420
const width = (y) => 0.24 + 0.15 * s(0.015, 0.19, y) * (1 - s(0.33, 0.69, y))
const depth = (u, y) => -0.215 + 0.15 * y + 0.055 * s(0.39, 0.66, y) + (0.19 - 0.16 * y) * u * u

export function curls(center, scale, rollHead, collar, wrists) {
  const rest = [],
    pos = [],
    prev = [],
    target = [],
    constraints = []
  function link(i, j, stiffness) {
    constraints.push({
      a: pos[i],
      b: pos[j],
      length: rest[i].distanceTo(rest[j]) * scale,
      k: stiffness / (j < cols ? 1 : 2),
      pinned: j < cols,
    })
  }
  const rigid = new T.Object3D()
  const v = new T.Vector3(),
    face = new T.Vector3()
  function follow(time) {
    rollHead(rigid, cut + time, scale)
    face.set(0, 0, 1).applyQuaternion(rigid.quaternion)
    for (let i = 0; i < rest.length; i++)
      target[i]
        .copy(rest[i])
        .sub(center)
        .multiplyScalar(scale)
        .applyQuaternion(rigid.quaternion)
        .add(rigid.position)
  }
  for (let row = 0; row < rows; row++)
    for (let c = 0; c < cols; c++) {
      const i = rest.length
      const u = (2 * c) / (cols - 1) - 1
      const y = 0.66 - (0.63 * row) / (rows - 1)
      rest.push(new T.Vector3(u * width(y), y, depth(u, y)))
      target.push(new T.Vector3())
      pos.push(new T.Vector3())
      prev.push(new T.Vector3())
      if (!row) continue
      link(i, i - cols, 1)
      if (c) link(i, i - 1, 0.61)
      if (c) link(i, i - cols - 1, 0.026)
      if (c < cols - 1) link(i, i - cols + 1, 0.026)
      if (row > 1) link(i, i - 2 * cols, 0.145)
      if (c > 1) link(i, i - 2, 0.195)
    }

  const points = { value: new Float32Array(stride) }
  const framesQ = { value: Array.from({ length: rows }, () => new T.Quaternion()) }
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3(),
    basis = new T.Matrix4()
  // Transport the thickness and normals with each cross section. Simply
  // adding the depth in court Z makes the painted volume slide as it turns.
  function section(grid, row, q) {
    const mid = row * cols + (cols - 1) / 2
    x.subVectors(grid[mid + 3], grid[mid - 3]).normalize()
    y.subVectors(grid[mid - Math.min(2, row) * cols], grid[mid + Math.min(2, rows - 1 - row) * cols])
    z.crossVectors(x, y).normalize()
    y.crossVectors(z, x)
    return q.setFromRotationMatrix(basis.makeBasis(x, y, z)).normalize()
  }
  const inverse = framesQ.value.map((_, row) => section(rest, row, new T.Quaternion()).invert())
  const rotations = new Float32Array((frames + 1) * rows * 4)
  const desired = new T.Quaternion()

  // Start in the release pose. Derive the kick from the same trajectory as
  // the crown, including tangential velocity on opposite sides of the head.
  const cache = new Float32Array((frames + 1) * stride)
  follow(0)
  for (let i = 0; i < pos.length; i++) pos[i].copy(target[i]).toArray(cache, i * 3)
  for (let i = 0; i < rows; i++) framesQ.value[i].copy(rigid.quaternion).toArray(rotations, i * 4)
  const last = rigid.position.clone()
  follow(1 / rate)
  for (let i = cols; i < pos.length; i++) {
    const u = Math.floor(i / cols) / (rows - 1)
    prev[i].copy(pos[i]).addScaledVector(v.subVectors(pos[i], target[i]), (1 - u) ** 2)
  }
  // Verlet integration with distance, shear and bend constraints. Bake once
  // so a retry or a scrub follows exactly the same substeps as a live run.
  const trail = new T.Vector3(),
    floor = new T.Vector3()
  for (let frame = 1; frame <= frames; frame++) {
    if (frame > 1) follow(frame / rate)
    v.subVectors(last, rigid.position).setY(0)
    last.copy(rigid.position)
    if (v.lengthSq() > 1e-9) trail.lerp(v.normalize(), 0.05).normalize()
    const grounded = 1 - s(0.265, 0.45, rigid.position.y)
    for (let i = 0; i < cols; i++) pos[i].copy(target[i])
    for (let i = cols; i < pos.length; i++) {
      const p = pos[i]
      const u = Math.floor(i / cols) / (rows - 1)
      const contact = 1 - s(0.038, 0.085, p.y)
      v.subVectors(p, prev[i]).multiplyScalar(0.989 - 0.116 * u - 0.24 * contact)
      prev[i].copy(p)
      p.add(v)
      p.y -= 9.81 / (rate * rate)
      // Bend stiffness falls off along each lock. Let friction take over as
      // the hair touches the floor, without driving it to a preset floor pose.
      const bend = (6 + 407 * (1 - u) ** 5) * (1 - 0.95 * contact) * s(0.17, 0.63, rigid.position.y)
      p.lerp(target[i], bend / (rate * rate))
      // As the head rolls away, tension draws the grounded lengths out
      // along its track. Leave the roots free to follow every turn.
      const drag = grounded * s(0.12, 0.72, u) * (1 - s(0.31, 0.89, p.y))
      const length = (0.66 - rest[i].y) * scale
      const across = rest[i].x * scale
      floor.set(
        rigid.position.x + trail.x * length + trail.z * across,
        0.036,
        rigid.position.z + trail.z * length - trail.x * across - 0.123,
      )
      p.lerp(floor, (drag * 172) / (rate * rate))
    }
    const pose = Math.floor((frame * 60) / rate)
    const neck = collar[pose],
      wrist = wrists[pose]
    const back = s(0, 0.14, frame / rate)
    for (let pass = 0; pass < 7; pass++) {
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
          p.addScaledVector(face, -s(0, 0.23, 0.39 - distance) * Math.max(0, v.dot(face) + 0.065))
          v.subVectors(p, rigid.position)
          const radius = v.length()
          if (radius < 0.183) p.addScaledVector(v, 0.183 / Math.max(0.0001, radius) - 1)
        }
        // The long locks start behind the back. Slide them around the
        // shoulders until they have cleared the moving torso.
        if (neck && p.y < neck.y + 0.04) {
          const u = Math.abs(p.x - neck.x)
          const cover = (1 - s(0.14, 0.34, u)) * (1 - s(-0.11, 0.04, p.y - neck.y))
          const contact = 0.17 * back * cover * Math.max(0, p.z - neck.z + 0.171)
          p.z -= contact
          prev[i].z -= 0.94 * contact
        }
        // The left sleeve lies across the release path. Keep the curls
        // behind its flared cuff as the hand drops and the head passes it.
        if (wrist && p.z > wrist.z - 0.21) {
          const dx = p.x - wrist.x
          const dy = 0.65 * (p.y - wrist.y - 0.07)
          const cover = 1 - s(0.14, 0.275, Math.sqrt(dx * dx + dy * dy))
          const push = 0.19 * cover * (p.z - wrist.z + 0.21)
          p.z -= push
          prev[i].z -= 0.94 * push
        }
        p.y = Math.max(0.036, p.y)
      }
    }
    for (let i = 0; i < pos.length; i++) pos[i].toArray(cache, frame * stride + i * 3)
    // A row can fold tightly at impact. Dampen the local frame so that the
    // outer curls do not flip as its tangent passes through the fold.
    for (let row = 1; row < rows; row++) {
      const q = framesQ.value[row]
      section(pos, row, desired).multiply(inverse[row])
      q.rotateTowards(desired, Math.min(0.21, 0.37 * q.angleTo(desired)))
      q.toArray(rotations, 4 * (frame * rows + row))
    }
  }

  function sample(age, rotation) {
    const time = Math.min(frames, Math.max(0, age * rate))
    const j = Math.min(frames - 1, Math.floor(time)),
      f = time - j
    for (let i = 0; i < stride; i++) {
      const n = j * stride + i
      points.value[i] = cache[n] * (1 - f) + cache[n + stride] * f
    }
    framesQ.value[0].copy(rotation)
    for (let row = 1; row < rows; row++) {
      const n = 4 * (j * rows + row)
      framesQ.value[row].fromArray(rotations, n).slerp(desired.fromArray(rotations, n + 4 * rows), f)
    }
  }
  return { points, framesQ, sample }
}

export const hairVertex = `
  uniform vec3 locks[${cols * rows}];
  uniform vec4 sections[${rows}];
  uniform float hairScale;
  uniform mat4 actor;
  float span(float y) { return .24+.15*smoothstep(.015,.19,y)*(1.-smoothstep(.33,.69,y)); }
  vec3 restPoint(int c,int r) {
    float u=float(c)/${(cols - 1) / 2}.-1.;
    float y=.66-.63*float(r)/${rows - 1}.;
    return vec3(u*span(y),y,-.215+.15*y+.055*smoothstep(.39,.66,y)+(.19-.16*y)*u*u);
  }
  vec3 turn(vec4 q,vec3 v) {return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
  vec3 guide(vec3 p,out vec3 n) {
    float u=clamp(p.x/span(p.y),-1.,1.);
    vec2 coord=vec2((u+1.)*${(cols - 1) / 2}.,clamp((.66-p.y)/.63,.0,1.)*${rows - 1}.);
    ivec2 i=min(ivec2(coord),ivec2(${cols - 2},${rows - 2}));
    vec2 k=coord-vec2(i);
    int j=i.x+i.y*${cols};
    vec3 a=mix(locks[j],locks[j+1],k.x);
    vec3 b=mix(locks[j+${cols}],locks[j+${cols + 1}],k.x);
    vec3 ra=mix(restPoint(i.x,i.y),restPoint(i.x+1,i.y),k.x);
    vec3 rb=mix(restPoint(i.x,i.y+1),restPoint(i.x+1,i.y+1),k.x);
    vec4 r=sections[i.y],t=sections[i.y+1];
    vec4 q=normalize(mix(r,dot(r,t)<0.?-t:t,k.y));
    n=turn(q,normal);
    vec3 v=mix(a,b,k.y);
    vec3 offset=hairScale*turn(q,p-mix(ra,rb,k.y));
    offset.y*=.32+.68*smoothstep(.025,.13,v.y);
    return v+offset;
  }`
