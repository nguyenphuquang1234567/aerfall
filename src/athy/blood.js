import * as T from 'three'
import { rng, TAU } from '../mesh.js'
import { clamp, smooth as s } from '../combat.js'
import { cut, landing, bounce, shoulderDrop } from './lastPage.js'

const { min, max, abs, sin, cos, sqrt } = Math
const gravity = 4.82 // half g

// A moving section of a ballistic jet. Each ring is normal to the stream,
// not to the floor. Parallel transport keeps the wet highlight continuous
// through bends. Compute central differences across the closed seam too.
export function streams(jets, wet, source, touch) {
  const sides = touch ? 18 : 28,
    steps = touch ? 48 : 76
  const stride = (steps + 1) * sides
  const geometry = new T.BufferGeometry()
  const attribute = (name) => {
    const a = new T.BufferAttribute(new Float32Array(jets.length * stride * 3), 3)
    geometry.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const pos = attribute('position'),
    norm = attribute('normal')
  const indices = []
  for (let j = 0; j < jets.length; j++)
    for (let k = 0; k < steps; k++)
      for (let i = 0; i < sides; i++) {
        const base = j * stride + k * sides,
          a = base + i,
          b = base + ((i + 1) % sides)
        indices.push(a, b, a + sides, b, b + sides, a + sides)
      }
  geometry.setIndex(indices)
  const mesh = new T.Mesh(geometry, wet)
  mesh.name = 'Athanasia • jets'
  mesh.frustumCulled = false
  const line = Array.from({ length: steps + 1 }, () => new T.Vector3())
  const span = new Float32Array(steps + 1)
  const ring = Array.from({ length: sides }, (_, i) => {
    const a = (TAU * i) / sides
    return [cos(a), sin(a), cos(3 * a), sin(3 * a)]
  })
  const tangent = new T.Vector3(),
    right = new T.Vector3(),
    front = new T.Vector3()
  const across = new T.Vector3(),
    along = new T.Vector3(),
    n = new T.Vector3(),
    tmp = new T.Vector3()
  const buffers = [pos, norm]
  function update(t) {
    let count = 0
    for (const jet of jets) {
      const { start, duration, x, y, z, r } = jet
      const a = t - start
      if (a <= 0 || a >= duration + 0.56) continue
      const first = max(0, a - 0.56),
        end = min(duration, a)
      const base = count
      for (let j = 0; j <= steps; j++) {
        const k = j / steps,
          emit = first + (end - first) * k,
          age = a - emit,
          u = emit / duration
        const pt = source(line[j], start + emit)
        const pressure = 1 - 0.55 * u + 0.038 * sin(u * 10)
        const pinch = s(0, 0.061, u) * (1 - s(0.67, 1, u))
        // Thinner fluid between pressure lobes breaks into free lengths as it ages.
        const lobe = sin(u * 28 + start * 29) + 0.36 * sin(u * 53)
        const breakup = s(0.055, 0.28, age) * (1 - s(-0.98, -0.22, lobe))
        const tide = (0.69 + 0.16 * lobe) * (1 - breakup)
        span[j] = r * pinch * tide * (1 - s(0.12, 0.56, age)) * s(0, 0.024, a)
        pt.x += age * (x * pressure + 0.094 * sin(13 * u + start * 51))
        pt.y += age * (y * pressure - age * gravity)
        pt.z += age * (z * pressure + 0.106 * sin(10 * u))
      }
      right.set(1, 0, 0)
      for (let j = 0; j <= steps; j++) {
        const pt = line[j],
          w = span[j]
        tangent.subVectors(line[min(j + 1, steps)], line[max(j - 1, 0)])
        if (tangent.lengthSq() < 1e-15) tangent.set(0, -1, 0)
        tangent.normalize()
        if (abs(right.dot(tangent)) > 0.999) {
          if (abs(tangent.x) < 0.9) right.set(1, 0, 0)
          else right.set(0, 0, 1)
        }
        right.addScaledVector(tangent, -tangent.dot(right)).normalize()
        front.crossVectors(tangent, right)
        const phase = (12 * (first + ((end - first) * j) / steps)) / duration + start * 32
        const c = cos(phase),
          d = sin(phase)
        for (let i = 0; i < sides; i++) {
          const [cx, sy, c3, s3] = ring[i]
          const radius = w * (1 + 0.087 * (s3 * c + c3 * d))
          tmp
            .copy(pt)
            .addScaledVector(right, radius * cx)
            .addScaledVector(front, 0.76 * radius * sy)
          pos.setXYZ(count, tmp.x, tmp.y, tmp.z)
          count++
        }
      }
      for (let j = 0; j <= steps; j++) {
        const row = base + j * sides
        for (let i = 0; i < sides; i++) {
          const k = row + i
          across
            .fromBufferAttribute(pos, row + ((i + 1) % sides))
            .sub(tmp.fromBufferAttribute(pos, row + ((i + sides - 1) % sides)))
          along
            .fromBufferAttribute(pos, k + (j < steps ? sides : 0))
            .sub(tmp.fromBufferAttribute(pos, k - (j > 0 ? sides : 0)))
          n.crossVectors(across, along)
          if (n.lengthSq() < 1e-22) n.copy(along).multiplyScalar(j === 0 ? -1 : 1)
          if (n.lengthSq() < 1e-22) n.set(0, 1, 0)
          n.normalize()
          norm.setXYZ(k, n.x, n.y, n.z)
        }
      }
    }
    mesh.visible = count > 0
    geometry.setDrawRange(0, (count / stride) * steps * sides * 6)
    if (count)
      for (const a of buffers) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * 3)
        a.needsUpdate = true
      }
  }
  return { mesh, update }
}

// A single smooth normal field for the meniscus, spray and moving jets.
// Two reflected apertures break up the crimson without faceted highlights.
export function liquid() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 v,norm;
      void main(){
        vec4 p=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          mat3 m=mat3(instanceMatrix);
          vec3 scale2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
          n=m*(n/max(scale2,vec3(1.e-10)));
          p=instanceMatrix*p;
        #endif
        norm=normalize(normalMatrix*n+vec3(1.e-5));
        vec4 mv=modelViewMatrix*p;
        v=mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 v,norm;
      void main(){
        vec3 n=normalize(norm+vec3(1.e-5)),eye=normalize(-v+vec3(1.e-5));
        if(dot(eye,n)<0.)n=-n;
        vec3 ray=reflect(-eye,n);
        float light=.38+.59*dot(n,vec3(-.39,.74,.54));
        float facing=clamp(dot(eye,n),0.,1.);
        float edge=1.-facing;
        vec3 red=mix(vec3(.046,.00045,.0042),vec3(.53,.0018,.014),smoothstep(.19,1.,light));
        red*=.47+.53*smoothstep(.0,.62,facing);
        red+=vec3(.34,.004,.011)*smoothstep(.39,.95,ray.y);
        float stripe=abs(ray.x+.49-.31*ray.y);
        float window=(1.-smoothstep(.022,.15,stripe))*smoothstep(-.07,.42,ray.y)*smoothstep(-.42,.34,ray.z);
        float gleam=pow(max(.0001,dot(ray,vec3(.634,.606,.48))),24.);
        red+=vec3(1.,.54,.48)*(.68*window+.41*gleam);
        red+=vec3(.31,.044,.045)*edge*edge*edge*smoothstep(-.6,.65,ray.y);
        gl_FragColor=vec4(red,1.);
      }`,
  })
}

export function spatters(capacity) {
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
  cap.computeVertexNormals()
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
  const stream = streams(jets, wet, source, touch)
  const count = touch ? 108 : 212
  const bead = new T.SphereGeometry(1, touch ? 16 : 24, touch ? 12 : 18)
  const shape = bead.attributes.position
  for (let j = 0; j < shape.count; j++) {
    const y = shape.getY(j)
    // Differentiate the tapered sphere analytically. Unlike averaged
    // triangle normals these match at the UV seam and both poles.
    const x = shape.getX(j),
      z = shape.getZ(j),
      taper = 0.94 + 0.23 * y
    const slope = 1 + 0.22 * (1 - y)
    shape.setXYZ(j, x * taper, y - 0.11 * (1 - y) ** 2, z * taper)
    bead.attributes.normal.setXYZ(j, x * slope, y * taper - 0.23 * (1 - y * y), z * slope)
  }
  bead.normalizeNormals()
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
      const stretch = 1 + 0.23 * v.length() + 0.13 * cos(u * 28 + start * 57) * s(0, 0.1, u)
      const width = r * sqrt(1.38 / stretch) * s(0, 0.018, u)
      tmp.scale.set(width, width * stretch, width)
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
