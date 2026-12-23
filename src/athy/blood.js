import * as T from 'three'
import { rng, TAU } from '../mesh'
import { clamp, smooth as s } from '../combat'
import { cut, landing, bounce, shoulderDrop } from './lastPage'

const { min, max, sin, cos, sqrt } = Math
const gravity = 4.82 // half g
const sides = 10,
  steps = 30

// Each thread is a tapered, moving section of a ballistic stream. The end
// leaves the socket first. The tail breaks free when the pressure drops.
function streams(jets, wet, source) {
  const indices = []
  const stride = (steps + 1) * sides
  const pos = new T.BufferAttribute(new Float32Array(jets.length * stride * 3), 3)
  pos.setUsage(T.DynamicDrawUsage)
  for (let j = 0; j < jets.length; j++)
    for (let k = 0; k < steps; k++)
      for (let i = 0; i < sides; i++) {
        const base = j * stride + k * sides
        const a = base + i,
          b = base + ((i + 1) % sides)
        indices.push(a, b, a + sides, b, b + sides, a + sides)
      }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', pos)
  geometry.setIndex(indices)
  const mesh = new T.Mesh(geometry, wet)
  mesh.frustumCulled = false
  mesh.name = 'Athanasia • jets'
  const pt = new T.Vector3()
  function update(t) {
    let count = 0
    for (const jet of jets) {
      const { start, duration, x, y, z, r } = jet
      const a = t - start
      if (a < 0 || a > duration + 0.62) continue
      const end = min(duration, a)
      for (let j = 0; j <= steps; j++) {
        const k = j / steps,
          emit = end * k,
          age = a - emit,
          u = emit / duration
        source(pt, start + emit)
        const pressure = 1 - 0.57 * u + 0.064 * sin(u * 12)
        const neck = s(0, 0.07, u) * (1 - s(0.64, 1, u))
        const ripple = 0.74 + 0.22 * sin(27 * u + start * 32) + 0.17 * sin(55 * u)
        const w = r * neck * ripple * (1 - s(0.13, 0.56, age))
        pt.x += age * (x * pressure + 0.12 * sin(17 * u + start * 51))
        pt.y += age * (y * pressure - age * gravity)
        pt.z += age * (z * pressure + 0.13 * sin(11 * u))
        for (let i = 0; i < sides; i++) {
          const v = (TAU * i) / sides
          const radius = w * (1 + 0.21 * sin(3 * v + u * 23) + 0.11 * sin(5 * v - u * 47))
          pos.setXYZ(count++, pt.x + radius * cos(v), pt.y + w * 0.26 * sin(v), pt.z + radius * sin(v))
        }
      }
    }
    mesh.visible = !!count
    if (count) {
      pos.needsUpdate = true
      geometry.setDrawRange(0, (count / stride) * steps * sides * 6)
    }
  }
  return { mesh, update }
}

// An opaque wet surface. Use face derivatives for the changing liquid
// normals so the narrow specular streaks also wrap around the droplets.
function liquid() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 v, norm;
      void main(){
        vec4 p=vec4(position,1.);
        norm=vec3(0.);
        #ifdef USE_INSTANCING
          mat3 m=mat3(instanceMatrix);
          vec3 scale2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
          norm=normalMatrix*m*(normal/max(scale2,vec3(.0000001)));
          p=instanceMatrix*p;
        #endif
        vec4 mv=modelViewMatrix*p;
        v=mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 v, norm;
      void main(){
        #ifdef USE_INSTANCING
          vec3 n=normalize(norm+vec3(.00001));
        #else
          vec3 n=normalize(cross(dFdx(v),dFdy(v))+vec3(1.e-10));
        #endif
        vec3 eye=normalize(-v+vec3(.00001));
        vec3 light=vec3(-.39,.74,.54);
        float ndl=dot(n,light);
        float gloss=dot(n,normalize(eye+light+vec3(.00001)));
        vec3 red=mix(vec3(.075,.0007,.005),vec3(.57,.002,.013),smoothstep(-.32,.71,ndl));
        red+=vec3(.91,.23,.2)*smoothstep(.89,.993,gloss);
        red*=.59+.41*abs(dot(eye,n));
        gl_FragColor=vec4(red,1.);
      }`,
  })
}

function spatters(capacity) {
  const mat = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 uvp;
      void main(){
        uvp=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 uvp;
      void main(){
        float a=atan(uvp.y,uvp.x+.00001);
        float d=length(uvp)*(.987+.063*sin(5.*a)+.089*cos(3.*a)+.047*sin(11.*a)+.023*cos(23.*a));
        if(d>.83)discard;
        vec3 shade=mix(vec3(.081,.0008,.006),vec3(.37,.0017,.012),smoothstep(.37,.81,d));
        float wet=smoothstep(.72,.78,d)*(1.-smoothstep(.78,.81,d))*smoothstep(.39,.84,sin(a*3.+d));
        gl_FragColor=vec4(shade+wet*vec3(.35,.061,.04),1.);
      }`,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  const floor = new T.InstancedMesh(new T.PlaneGeometry(2, 2), mat, capacity)
  floor.instanceMatrix.setUsage(T.DynamicDrawUsage)
  floor.name = 'Athanasia • marble stains'
  floor.frustumCulled = false
  return floor
}

export function blood(root, head, neck, offset, path, touch) {
  const random = rng(82378)
  const group = new T.Group()
  group.name = 'Athanasia • blood'
  root.add(group)
  const wet = liquid()
  const cap = new T.SphereGeometry(1, 32, 12)
  const edge = cap.attributes.position
  for (let i = 0; i < edge.count; i++) {
    const x = edge.getX(i),
      z = edge.getZ(i),
      y = edge.getY(i)
    const margin = Math.hypot(x, z)
    const groove = 0.47 + 0.23 * sin(11 * x + 7 * z) + 0.17 * sin(19 * z - 5 * x)
    edge.setY(i, y * (margin + 0.26) * groove)
  }
  const collar = new T.Mesh(cap, wet),
    jaw = new T.Mesh(cap, wet)
  collar.scale.set(0.038, 0.009, 0.043)
  jaw.scale.copy(collar.scale)
  jaw.position.copy(offset)
  neck.add(collar)
  head.add(jaw)
  function source(v, t) {
    const f = clamp((t - cut) * 60, 0, path.length - 1)
    const i = Math.floor(f)
    return v.copy(path[i]).lerp(path[min(i + 1, path.length - 1)], f - i)
  }
  const jets = [
    // release, pulse length, velocity and opening radius in court units
    [0, 0.29, -1.36, 3.83, 0.62, 0.043],
    [0.014, 0.17, -2.9, 2.25, 0.29, 0.026],
    [0.029, 0.26, 0.41, 3.31, 1.03, 0.027],
    [0.069, 0.22, -0.63, 4.53, -0.24, 0.023],
    [0.313, 0.26, -0.86, 3.46, 0.65, 0.037],
    [0.329, 0.19, 0.46, 2.58, 1.12, 0.024],
    [0.649, 0.24, -0.97, 2.57, 0.21, 0.029],
    [0.693, 0.16, -1.86, 1.67, 0.58, 0.018],
    [0.963, 0.18, -0.76, 1.46, 0.79, 0.024],
  ].map(([delay, duration, x, y, z, r]) => ({ start: cut + delay, duration, x, y, z, r }))
  const stream = streams(jets, wet, source)
  const count = touch ? 108 : 212
  const bead = new T.SphereGeometry(1, 9, 7)
  const shape = bead.attributes.position
  for (let j = 0; j < shape.count; j++) {
    const y = shape.getY(j)
    const taper = 0.82 + 0.36 * y
    shape.setXYZ(j, shape.getX(j) * taper, y - 0.32 * (1 - y) ** 2, shape.getZ(j) * taper)
  }
  bead.computeVertexNormals()
  const drops = new T.InstancedMesh(bead, wet, count)
  drops.name = 'Athanasia • spray'
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
  drops.frustumCulled = false
  const floor = spatters(count + 40)
  group.add(stream.mesh, drops, floor)
  const droplets = []
  for (let i = 0; i < count; i++) {
    const jet = jets[i % jets.length]
    const throwTime = random()
    const start = jet.start + throwTime * jet.duration
    const power = 1.01 - throwTime * 0.48
    const origin = source(new T.Vector3(), start)
    const fine = random() ** 2
    const x = jet.x * power + (random() - 0.5) * (1.19 + fine * 2.47)
    const y = jet.y * power + (random() - 0.5) * 2.08
    const z = jet.z * power + (random() - 0.5) * 2.18
    const r = 0.002 + 0.012 * (1 - fine) ** 4
    const flight = (y + sqrt(y * y + 4 * gravity * origin.y)) / (2 * gravity)
    droplets.push({ start, origin, x, y, z, r, flight })
  }
  const tmp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    v = new T.Vector3()
  const mark = (x, z, w, h, d) => {
    tmp.position.set(x, 0.0013 + 0.000003 * floor.count, z)
    tmp.rotation.set(-Math.PI / 2, 0, d)
    tmp.scale.set(w, h, 1)
    tmp.updateMatrix()
    floor.setMatrixAt(floor.count++, tmp.matrix)
  }
  function update(t) {
    stream.update(t)
    drops.count = floor.count = 0
    for (const { start, origin, x, y, z, r, flight } of droplets) {
      const u = t - start
      if (u < 0) continue
      if (u >= flight) {
        const k = r * (1.1 + 1.35 * s(0, 0.07, u - flight))
        mark(
          origin.x + x * flight,
          origin.z + z * flight,
          k * (1.12 + 0.44 * min(2.4, Math.hypot(x, z))),
          k,
          Math.atan2(-z, x) + 0.34 * sin(start * 117),
        )
        continue
      }
      tmp.position.set(origin.x + x * u, origin.y + u * (y - u * gravity), origin.z + z * u)
      v.set(x, y - 2 * gravity * u, z)
      tmp.scale.set(r, r * (1.1 + 0.31 * v.length()), r)
      tmp.quaternion.setFromUnitVectors(up, v.normalize())
      tmp.updateMatrix()
      drops.setMatrixAt(drops.count++, tmp.matrix)
    }
    // A broken contact trail instead of a continuous stripe through the bounce.
    if (t >= landing) {
      const size = 0.158 * s(landing, landing + 0.176, t)
      mark(0.77, 0.631, size * 1.29, size, -0.27)
    }
    for (let i = 0; i < 17; i++) {
      const k = i / 16
      if (t < bounce + 0.97 * (1 - sqrt(1 - k))) break
      const r = 0.023 + 0.013 * cos(18 * k)
      mark(0.991 + 0.552 * k, 0.762 + 0.201 * k + 0.022 * sin(13 * k), r * 1.74, r, -0.39)
    }
    if (t > bounce + 0.46) {
      const r = 0.164 * s(bounce + 0.46, 3.75, t)
      mark(1.454, 0.953, r * 1.22, r, 0.01)
    }
    if (t > shoulderDrop) {
      const p = path.at(-1),
        size = 0.57 * s(shoulderDrop, 4.43, t) ** 0.48
      mark(p.x, p.z, size, size * 0.76, -0.59)
      mark(p.x - size * 0.48, p.z + size * 0.06, size * 0.74, size * 0.38, 0.26)
    }
    drops.instanceMatrix.needsUpdate = floor.instanceMatrix.needsUpdate = true
    drops.visible = drops.count > 0
    floor.visible = floor.count > 0
  }
  return {
    group,
    update,
    dispose() {
      for (const mesh of [stream.mesh, drops, floor]) {
        mesh.geometry.dispose()
        if (mesh.isInstancedMesh) mesh.dispose()
      }
      floor.material.dispose()
      wet.dispose()
      cap.dispose()
      group.removeFromParent()
    },
  }
}
