import * as T from 'three'
import { clamp, smooth as s } from '../combat'
import { cut } from './lastPage'
import { ringlets } from './ringlets'

// Both LODs keep this bind-space wedge entirely inside the long locks.
// The painted ridges already turn into gold half-tones. A second sharp
// light cutoff across all the folds would make a single transverse shadow.
export const silkLight = `
  vec3 lightLocks(vec3 shade, vec3 p, vec3 n) {
    float wave = smoothstep(.015,.115,-p.z)*smoothstep(.345,.426,p.y-p.z)
      *smoothstep(.125,.195,p.y)*(1.-smoothstep(.55,.625,p.y));
    vec3 soft = vec3(.954,.935,.959) + (.085*n.y - .036*n.x);
    return mix(shade,soft,wave);
  }
`

// The high-res mesh is a single welded surface down to the bottom curls.
// Follow its flare out from the bows, then tuck back in at the ends.
const cols = 11,
  rows = 10,
  count = cols * rows,
  rate = 120,
  frames = 420
const span = (y) => 0.142 + 0.227 * s(0, 0.266, 0.67 - y) - 0.055 * s(0, 0.23, 0.28 - y)
const layer = (u, y) => -0.215 + 0.16 * y + 0.06 * s(0.39, 0.67, y) + (0.19 - 0.16 * y) * u * u

function binding(position, index, releaseOffset, center, scale, head) {
  const start = [],
    correction = [],
    mass = new Float32Array(count)
  const joint = new T.Vector3()
  function release(p) {
    return p.sub(center).multiplyScalar(scale).applyQuaternion(head.quaternion).add(head.position)
  }
  for (let r = 0; r < rows; r++) {
    const y = 0.67 - (0.63 * r) / (rows - 1)
    for (let c = 0; c < cols; c++) {
      const u = (2 * c) / (cols - 1) - 1
      start.push(release(new T.Vector3(u * span(y), y, layer(u, y))))
      correction.push(new T.Vector3())
    }
  }
  const bind = new T.BufferAttribute(new Int16Array(position.count * 4), 4, true)
  const p = new T.Vector3(),
    delta = new T.Vector3()
  const ids = [],
    seen = new Uint8Array(position.count)
  const corners = [0, 1, cols, cols + 1],
    weights = [0, 0, 0, 0]
  function locate(id) {
    p.fromBufferAttribute(position, id)
    delta.fromBufferAttribute(releaseOffset, id)
    const x = (bind.getX(id) + 1) * ((cols - 1) / 2)
    const y = clamp((0.67 - p.y) / 0.63) * (rows - 1)
    const c = Math.min(cols - 2, Math.floor(x)),
      r = Math.min(rows - 2, Math.floor(y))
    const a = x - c,
      b = y - r
    weights[0] = (1 - a) * (1 - b)
    weights[1] = a * (1 - b)
    weights[2] = (1 - a) * b
    weights[3] = a * b
    return r * cols + c
  }
  // Transfer the skinned pose *into* the initial conditions. Otherwise a
  // straightening head drags the tips ten centimetres out of their launch pose.
  for (const id of index) {
    if (seen[id]) continue
    seen[id] = 1
    const y = position.getY(id)
    if (y >= 0.67) continue
    ids.push(id)
    bind.setX(id, clamp(position.getX(id) / span(y), -1, 1))
    const j = locate(id)
    if (p.y > 0.56 && p.z > 0.076) continue
    for (let i = 0; i < 4; i++) {
      const k = j + corners[i]
      correction[k].addScaledVector(delta, weights[i])
      mass[k] += weights[i]
    }
  }
  for (let k = 0; k < count; k++) if (mass[k]) start[k].addScaledVector(correction[k], 1 / mass[k])
  // Keep the painted thickness and the original vertex-to-guide offset.
  // Quantise only the short residual, never the guide's absolute position.
  for (const id of ids) {
    const j = locate(id)
    release(p).add(delta)
    joint.setScalar(0)
    for (let i = 0; i < 4; i++) joint.addScaledVector(start[j + corners[i]], weights[i])
    p.sub(joint).multiplyScalar(3)
    bind.setY(id, p.x)
    bind.setZ(id, p.y)
    bind.setW(id, p.z)
  }
  return { start, bind }
}

export function curls(center, scale, rollHead, collar, arm, position, index, releaseOffset) {
  const head = new T.Object3D()
  const face = new T.Vector3(),
    v = new T.Vector3()
  rollHead(head, cut, scale)
  const { start, bind } = binding(position, index, releaseOffset, center, scale, head)
  const tips = ringlets(position, index, bind, cols, rows, frames, rate)
  const initial = head.quaternion.clone().invert()
  const rel = start.map((p) => p.clone().sub(head.position).applyQuaternion(initial))
  const pos = start.map((p) => p.clone()),
    prev = start.map((p) => p.clone())
  const links = [],
    fibers = []
  function link(i, j, stretch, compress = stretch) {
    const pinned = j < cols
    links.push({
      a: pos[i],
      b: pos[j],
      length: start[i].distanceTo(start[j]),
      stretch: stretch / (pinned ? 1 : 2),
      compress: compress / (pinned ? 1 : 2),
      pinned,
    })
  }
  rollHead(head, cut + 1 / rate, scale)
  for (let i = cols; i < count; i++) {
    const c = i % cols,
      r = Math.floor(i / cols),
      u = r / (rows - 1)
    const edge = Math.abs((2 * c) / (cols - 1) - 1)
    const wisp = edge ** 3
    const loose = s(0.35, 1, u)
    const p = pos[i]
    // Only the first few links inherit much of the impulse. Use the full
    // rotating socket velocity, which differs on either side of the part.
    v.copy(rel[i]).applyQuaternion(head.quaternion).add(head.position).sub(p)
    prev[i].addScaledVector(v, -((1 - u) ** 3))
    fibers.push({
      p,
      last: prev[i],
      local: rel[i],
      u,
      side: (2 * c) / (cols - 1) - 1,
      air: 0.982 - 0.042 * u - 0.032 * wisp + 0.012 * Math.sin(c * 1.65) * u,
      spring: ((1 - u) ** 9 * (1500 - 600 * wisp)) / (rate * rate),
      radius: (0.021 + (0.037 - 0.018 * wisp) * (1 - loose)) * s(0, 0.275, u),
      friction: 0.31 + 0.13 * wisp,
    })
    link(i, i - cols, 1)
    if (r > 1) link(i, i - 2 * cols, 0.49, 0.174 - 0.12 * u)
    if (r > 2) link(i, i - 3 * cols, 0.13, 0.018)
    // The upper shell shares tension. Farther down the long locks can
    // gather, shear and spread without turning the whole fan like a board.
    const cohesion = (1 - 0.91 * loose) * (1 - 0.38 * wisp)
    if (c) link(i, i - 1, 0.54 * cohesion, 0.154 * cohesion)
    if (c > 1) link(i, i - 2, 0.13 * cohesion, 0.071 * cohesion)
    if (c >= 4) link(i, i - 4, 0.011 * cohesion, 0.017 * cohesion)
    if (c) link(i, i - cols - 1, 0.007 * cohesion)
    if (c + 1 < cols) link(i, i - cols + 1, 0.007 * cohesion)
  }

  // Reconstruct a frame per guide. Neighbouring locks can turn at different
  // rates, even on the same row. Filter over a small patch of the surface.
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3(),
    basis = new T.Matrix4()
  function section(grid, i, q) {
    const c = i % cols,
      r = Math.floor(i / cols)
    x.subVectors(grid[i + Math.min(2, cols - 1 - c)], grid[i - Math.min(2, c)])
    y.subVectors(grid[i - Math.min(2, r) * cols], grid[i + Math.min(2, rows - 1 - r) * cols])
    z.crossVectors(x, y)
    if (z.lengthSq() < 1e-10) return false
    z.normalize()
    y.normalize()
    x.crossVectors(y, z)
    q.setFromRotationMatrix(basis.makeBasis(x, y, z)).normalize()
    return true
  }
  const inverse = pos.map((_, i) => {
    const q = new T.Quaternion()
    section(start, i, q)
    return q.invert()
  })
  const points = { value: new Float32Array(count * 3) }
  const framesQ = { value: pos.map(() => new T.Quaternion()) }
  const cache = new Float32Array((frames + 1) * count * 3)
  const rotations = new Float32Array((frames + 1) * count * 4)
  const desired = new T.Quaternion()
  function store(frame) {
    tips.store(frame, pos)
    for (let i = 0; i < count; i++) {
      pos[i].toArray(cache, (frame * count + i) * 3)
      const q = framesQ.value[i]
      if (i < cols) q.multiplyQuaternions(head.quaternion, initial)
      else if (section(pos, i, desired)) {
        desired.multiply(inverse[i])
        q.rotateTowards(desired, Math.min(0.156, 0.33 * q.angleTo(desired)))
      }
    }
    // A tight fold can reverse the measured normal. Limit relative twist
    // before interpolation to keep adjacent rotations on the same arc.
    for (let i = cols; i < count; i++) {
      const q = framesQ.value[i]
      q.slerp(framesQ.value[i - cols], 0.255)
      if (i % cols) q.slerp(framesQ.value[i - 1], 0.225)
      if ((i + 1) % cols) q.slerp(framesQ.value[i + 1], 0.225)
    }
    for (let i = 0; i < count; i++) {
      framesQ.value[i].toArray(rotations, (frame * count + i) * 4)
    }
  }

  // All motion lives in the court, including friction. Bake once so the
  // viewer can seek backwards and slow frames never miss a collision.
  const neck = new T.Vector3(),
    shoulder = new T.Vector3(),
    elbow = new T.Vector3(),
    wrist = new T.Vector3(),
    axis = new T.Vector3()
  function sleeveAt(t) {
    const key = Math.min(collar.length - 2, Math.floor(t * 60)),
      mix = Math.min(1, t * 60 - key)
    neck.lerpVectors(collar[key], collar[key + 1], mix)
    const a = arm[key],
      b = arm[key + 1]
    shoulder.lerpVectors(a.shoulder, b.shoulder, mix)
    elbow.lerpVectors(a.elbow, b.elbow, mix)
    wrist.lerpVectors(a.wrist, b.wrist, mix)
  }
  function slide(p, last, a, b, radius, weight) {
    axis.subVectors(b, a)
    v.subVectors(p, a)
    v.addScaledVector(axis, -clamp(v.dot(axis) / axis.lengthSq()))
    const distance = v.length()
    if (distance >= radius) return
    v.multiplyScalar(weight * (radius / Math.max(0.0001, distance) - 1))
    p.add(v)
    last.addScaledVector(v, 0.86)
  }
  rollHead(head, cut, scale)
  store(0)
  const previous = head.position.clone(),
    track = new T.Vector3(),
    trail = new T.Vector3(),
    across = new T.Vector3()
  for (let frame = 1; frame <= frames; frame++) {
    const t = frame / rate
    rollHead(head, cut + t, scale)
    face.set(0, 0, 1).applyQuaternion(head.quaternion)
    sleeveAt(t)
    const back = s(0, 0.1, t)
    const flight = s(0.215, 0.85, head.position.y)
    const speed = v.subVectors(head.position, previous).setY(0).multiplyScalar(rate)
    previous.copy(head.position)
    track.lerp(speed, 0.052)
    const speedFactor = Math.min(track.length() * 1.75, 1)
    trail.copy(track).normalize().negate()
    across.set(-trail.z, 0, trail.x)
    for (let i = 0; i < cols; i++) pos[i].copy(rel[i]).applyQuaternion(head.quaternion).add(head.position)
    for (const { p, last, air, spring, local, side, u, radius } of fibers) {
      v.subVectors(p, last).multiplyScalar(air - 0.086 * (1 - s(radius, radius + 0.095, p.y)))
      last.copy(p)
      p.add(v)
      p.y -= 9.81 / (rate * rate)
      // The rolling head draws slack out along its path. Relax the
      // lateral fan as speed falls, leaving friction to hold each curl.
      const load = (1 - flight) * speedFactor * s(0.0, 0.6, u)
      if (load) {
        v.subVectors(p, head.position)
        const slack = Math.max(0, u * 0.72 - v.dot(trail))
        const spread = side * (0.125 + u * 0.23) - v.dot(across)
        const k = (load * 113) / (rate * rate)
        p.addScaledVector(trail, k * slack).addScaledVector(across, k * spread * 0.65)
        p.y -= (load * 40 * (p.y - radius)) / (rate * rate)
      }
      if (spring > 0.00001)
        p.lerp(v.copy(local).applyQuaternion(head.quaternion).add(head.position), spring * flight)
    }
    for (let pass = 0; pass < 8; pass++) {
      for (const { a, b, stretch, compress, length, pinned } of links) {
        v.subVectors(b, a)
        const d = Math.max(0.00001, v.length())
        v.multiplyScalar((d > length ? stretch : compress) * (1 - length / d))
        a.add(v)
        if (!pinned) b.sub(v)
      }
      for (const { p, last, radius } of fibers) {
        v.subVectors(p, head.position)
        if (v.lengthSq() < 0.13) {
          const d = v.length()
          const push = s(0, 0.17, 0.36 - d) * Math.max(0, v.dot(face) + 0.034)
          p.addScaledVector(face, -push)
          v.subVectors(p, head.position)
          const gap = v.length()
          if (gap < 0.163) p.addScaledVector(v, 0.163 / Math.max(0.00001, gap) - 1)
        }
        // Slide out from behind the shoulder blades and the flared cuff.
        // The sleeve and collar follow the actual collapsing skeleton.
        if (t < 1.1) {
          const thick = 0.034 + radius * 0.68
          v.subVectors(p, neck)
          v.y = Math.max(0, v.y + 0.108)
          v.x *= 0.8
          const d = v.length()
          const r = 0.139 + thick
          if (d < r) {
            v.x /= 0.8
            v.multiplyScalar(0.34 * back * (r / Math.max(0.0001, d) - 1))
            p.add(v)
            last.addScaledVector(v, 0.86)
          }
          slide(p, last, neck, shoulder, 0.082 + thick, 0.53 * back)
          slide(p, last, shoulder, elbow, 0.088 + thick, 0.5 * back)
          slide(p, last, elbow, wrist, 0.128 + thick, 0.5 * back)
        }
        p.y = Math.max(radius, p.y)
      }
    }
    // Remove only the tangential speed supported by each contact. An end
    // can come to rest on the marble while its neighbours are still falling.
    for (const { p, last, radius, friction } of fibers) {
      if (p.y > radius + 0.00001) continue
      v.subVectors(p, last).setY(0)
      const normal = Math.max(0, last.y - p.y)
      const slip = friction * (normal + 12.8 / (rate * rate))
      p.addScaledVector(v, -Math.min(1, slip / Math.max(v.length(), 0.00001)))
      last.y = p.y - 0.1 * normal
    }
    store(frame)
  }

  // Sample three locks across the body of the hair and again near the
  // ends. The floor needs their heights as well as the contact footprint.
  const footprint = [4, 8].flatMap((r) => [1, 5, 9].map((c) => 3 * (r * cols + c)))
  const contacts = footprint.map(() => new T.Vector3())
  // Pack the wrist in the last components to keep the complete vertex
  // shader within the WebGL 2 minimum of 256 uniform vectors.
  const sleeve = { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }
  function sample(age, head) {
    const time = clamp(age * rate, 0, frames)
    const j = Math.min(frames - 1, Math.floor(time)),
      f = time - j
    tips.sample(j, f)
    sleeveAt(age)
    sleeve.value[0].set(neck.x, neck.y, neck.z, wrist.x)
    sleeve.value[1].set(shoulder.x, shoulder.y, shoulder.z, wrist.y)
    sleeve.value[2].set(elbow.x, elbow.y, elbow.z, wrist.z)
    for (let i = 0; i < count; i++) {
      const k = j * count + i
      const q = framesQ.value[i]
      if (i < cols) {
        v.copy(rel[i]).applyQuaternion(head.quaternion).add(head.position)
        q.multiplyQuaternions(head.quaternion, initial)
      } else {
        v.fromArray(cache, k * 3).lerp(x.fromArray(cache, (k + count) * 3), f)
        // Float32 rounding can push the dot product of two nearly equal
        // rotations above one. Restore unit length before interpolating.
        q.fromArray(rotations, k * 4).normalize()
        if (f) q.slerp(desired.fromArray(rotations, (k + count) * 4).normalize(), f)
      }
      v.toArray(points.value, i * 3)
    }
    for (let i = 0; i < contacts.length; i++) contacts[i].fromArray(points.value, footprint[i])
  }
  return { points, framesQ, bind, sample, cols, rows, tips, contacts, sleeve }
}

export const hairVertex = `
  uniform vec3 locks[COLS*ROWS];
  uniform vec4 sections[COLS*ROWS];
  uniform mat4 actor;
  attribute vec4 lockBind;
  attribute float ringlet;
  uniform vec4 ends[TIPS];
  uniform vec4 sleeve[3];
  // The inner loops extend well beyond the guide centres. Compress just
  // the thickness facing the collider, preserving a soft contact edge.
  vec3 clearOf(vec3 guidePos,vec3 offset,vec3 a,vec3 b,float radius){
    vec3 axis=b-a, d=guidePos-a;
    d-=axis*clamp(dot(d,axis)/max(.00001,dot(axis,axis)),0.,1.);
    float dist=max(.00001,length(d));
    vec3 n=d/dist;
    float depth=max(0.,radius+.026-dist-dot(n,offset));
    return offset+n*(depth*depth/(depth+.026));
  }
  vec3 turn(vec4 q,vec3 v) {return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
  vec4 blend(vec4 a,vec4 b,float f){return normalize(mix(a,dot(a,b)<0.?-b:b,f));}
  // Tight folds at the nape roll back around the scalp. Read the
  // bend of the centre lock so the outer loops tuck in as it turns.
  vec3 napeOffset(vec3 p) {
    if(p.y<=.36 || p.y>=.73 || p.z>=.09) return vec3(0.);
    int mid=COLS/2;
    vec3 right=normalize(modelMatrix[0].xyz);
    vec3 down=-normalize(modelMatrix[1].xyz);
    vec3 back=-normalize(modelMatrix[2].xyz);
    vec3 dir=normalize(mat3(actor)*(locks[2*COLS+mid]-locks[mid]));
    float fold=1.-smoothstep(-.86,.22,dot(down,dir));
    float nape=smoothstep(.36,.526,p.y)*(1.-smoothstep(.615,.73,p.y))*(1.-smoothstep(.01,.09,p.z));
    float side=smoothstep(.00,.19,abs(p.x));
    float gather=(.01+.096*side)*smoothstep(.50,.614,p.y);
    float roundness=1.-smoothstep(.49,.62,p.y);
    return nape*fold*(-right*p.x*.22+back*(.066*roundness-.025*side)+down*(.044*roundness-gather));
  }
  vec3 guide(vec3 p,out vec3 n) {
    vec2 coord=vec2((lockBind.x+1.)*.5,clamp((.67-p.y)/.63,.0,1.))*vec2(COLS-1,ROWS-1);
    ivec2 i=min(ivec2(coord),ivec2(COLS-2,ROWS-2));
    vec2 k=coord-vec2(i);
    int j=i.x+i.y*COLS;
    vec3 a=mix(locks[j],locks[j+1],k.x);
    vec3 b=mix(locks[j+COLS],locks[j+COLS+1],k.x);
    vec4 r=blend(sections[j],sections[j+1],k.x);
    vec4 t=blend(sections[j+COLS],sections[j+COLS+1],k.x);
    vec4 q=blend(r,t,k.y);
    n=turn(q,normal);
    vec3 v=mix(a,b,k.y);
    vec3 offset=turn(q,lockBind.yzw/3.);
    offset.y*=.49+.51*smoothstep(.028,.13,v.y);
    if(ringlet>0.) {
      vec4 tip=ends[int(ringlet)-1];
      offset+=tip.xyz*smoothstep(0.,tip.w,.165-p.y);
    }
    if(age<1.1){
      vec3 neck=sleeve[0].xyz, arm=sleeve[1].xyz, elbow=sleeve[2].xyz;
      vec3 wrist=vec3(sleeve[0].w,sleeve[1].w,sleeve[2].w);
      vec3 safe=clearOf(v,offset,neck,neck-vec3(0.,.43,0.),.122);
      safe=clearOf(v,safe,neck,arm,.094);
      safe=clearOf(v,safe,arm,elbow,.086);
      safe=clearOf(v,safe,elbow,wrist,.116);
      offset=mix(offset,safe,smoothstep(0.,.092,age)*(1.-smoothstep(.92,1.1,age)));
    }
    // Squeeze only the underside as it runs out of clearance. Preserve
    // the taper of the tips instead of planing off everything below zero.
    float room=max(.001,v.y-.002);
    float under=max(0.,-offset.y-room*.5);
    offset.y+=under*under/(under+room*.5);
    return v+offset;
  }`
