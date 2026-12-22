import * as T from 'three'
import { rng, TAU } from '../mesh'
import { smooth } from '../combat'
import { depthGLSL } from './inlay'
const { sin, cos, abs, min, max, PI, exp } = Math

// Build an irregular pavement by clipping cells against the perpendicular
// bisectors of their neighbours. Give each cell a bevel and a broken underside.
// All the chips in the pavement draw together, including the secondary cracks.
function pavement() {
  const random = rng(3921),
    points = [],
    corner = [],
    motion = [],
    index = []
  for (let i = 0; i < 114; i++) {
    const r = 2.41 * (0.033 + 0.967 * (i / 114) ** 0.69),
      a = i * 2.39996 + random() * 0.52
    points.push({ x: r * sin(a), z: r * cos(a) })
  }
  for (const p of points) {
    const d = Math.hypot(p.x, p.z)
    let polygon = [
      [-3, -3],
      [3, -3],
      [3, 3],
      [-3, 3],
    ]
    for (const t of points) {
      if (t === p) continue
      const x = t.x - p.x,
        z = t.z - p.z,
        h = (x * (t.x + p.x) + z * (t.z + p.z)) * 0.5
      if (x * x + z * z > 1.68) continue
      const clipped = []
      for (let n = 0; n < polygon.length; n++) {
        const a = polygon[n],
          b = polygon[(n + 1) % polygon.length]
        const l = a[0] * x + a[1] * z - h,
          r = b[0] * x + b[1] * z - h
        if (l <= 0) clipped.push(a)
        if (l <= 0 !== r <= 0)
          clipped.push([a[0] + ((b[0] - a[0]) * l) / (l - r), a[1] + ((b[1] - a[1]) * l) / (l - r)])
      }
      polygon = clipped
    }
    if (d > 1.62 + random() * 0.48 || d < 0.14) continue
    const seed = random()
    const base = corner.length / 3,
      m = polygon.length
    for (let i = 0; i < 3; i++) {
      const k = [0.79, 0.966, 0.85][i]
      for (const pt of polygon) {
        corner.push(p.x + (pt[0] - p.x) * k, [0, -0.049, -0.59][i], p.z + (pt[1] - p.z) * k)
        motion.push(p.x, p.z, seed, i)
      }
    }
    for (let i = 1; i < m - 1; i++) index.push(base, base + i, base + i + 1)
    for (let i = 0; i < m; i++) {
      for (let r = 0; r < 2; r++) {
        const a = base + r * m + i,
          b = base + r * m + ((i + 1) % m)
        index.push(a, b, b + m, a, b + m, a + m)
      }
    }
  }
  function fault(x, z, a, l, w, split) {
    let angle = a
    for (let i = 0; i < 14; i++) {
      angle = a + (random() - 0.5) * 1.32
      const t = i / 14,
        x1 = x + (sin(angle) * l) / 14,
        z1 = z + (cos(angle) * l) / 14
      const k = corner.length / 3
      for (let j = 0; j < 4; j++) {
        const s = (j % 2 ? 1 : -1) * w * (1 - t)
        corner.push((j > 1 ? x1 : x) + s * cos(angle), 0.014, (j > 1 ? z1 : z) - s * sin(angle))
        motion.push(0, 0, t, 3 + (j % 2))
      }
      index.push(k, k + 1, k + 2, k + 1, k + 2, k + 3)
      if (split && (i === 5 || i === 9))
        fault(x, z, angle + (i === 5 ? 0.81 : -0.73), l * 0.33, w * 0.62, false)
      x = x1
      z = z1
    }
  }
  for (let i = 0; i < 11; i++)
    fault(0, 0, ((i + random() * 0.7) * TAU) / 11, 3.24 + random() * 2.71, 0.045 + random() * 0.048, true)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(corner, 3))
  g.setAttribute('cell', new T.Float32BufferAttribute(motion, 4))
  g.setIndex(index)
  return g
}

export function rupture(solid, mist, pipe, ink) {
  const age = { value: 0 },
    uniforms = { age, ink: { value: ink }, zBuffer: pipe.depth, pixels: pipe.size }
  const stone = new T.Mesh(
    pavement(),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
    uniform float age;attribute vec4 cell;
    varying vec3 detail;varying vec3 st;
    void main(){
      vec3 p=position;
      float d=length(cell.xy);
      float t=age-.054*length(p.xz);
      if(cell.w<2.5){
        t=age-.046*d-cell.z*.032;
        float burst=smoothstep(-.02,.088,t)*(1.-smoothstep(.104,.72,t));
        float fade=smoothstep(.48,1.41,t+cell.z*.25);
        vec2 D=cell.xy/max(d,.01);
        float u=dot(p.xz-cell.xy,D);
        float slope=burst*(.39+cell.z)*min(1.,d);
        p.xz+=D*(slope*.14-u*(1.-cos(slope))+p.y*sin(slope));
        p.y=p.y*cos(slope)-u*sin(slope)+burst*(.13+cell.z*cell.z*.58);
        p.y+=.09*cell.z-smoothstep(.0,.16,d)*fade*.29;
      }else p.y-=smoothstep(.83,1.61,t)*.05;
      if(t<0.)p.y-=.25;
      st=p;
      detail=vec3(cell.z,cell.w,t);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    uniform sampler2D ink;varying vec3 st,detail;
    void main(){
      float seed=detail.x,b=detail.y,t=detail.z;
      float heat=exp(-max(.0,t)*(b>2.5?3.1:6.9));
      vec3 gold=mix(vec3(.42,.012,.027),vec3(3.4,1.61,.52),heat);
      if(b>2.5){
        gl_FragColor=vec4(mix(gold,vec3(.009,.001,.021),smoothstep(3.41,3.53,b))*(1.-seed*.7),1.);
        return;
      }
      float grain=texture2D(ink,st.xz*.26+seed).r;
      vec3 N=normalize(cross(dFdx(st),dFdy(st))+vec3(.00001));
      vec3 rock=mix(vec3(.016,.004,.026),vec3(.158,.083,.15),.21+.74*seed);
      rock*=.69+grain*.36+dot(N,vec3(.35,.42,.05));
      rock+=vec3(.35,.18,.28)*exp(-abs(grain-.57)*97.)*.46;
      float bevel=smoothstep(.24,.92,b)*(1.-smoothstep(1.,1.13,b));
      rock=mix(rock,rock*.34,smoothstep(1.,1.27,b));
      rock+=gold*(bevel*(.34+.62*seed)+.59*smoothstep(1.15,1.85,b));
      gl_FragColor=vec4(rock,1.);
    }`,
    }),
  )
  stone.frustumCulled = false
  solid.add(stone)
  // Elongated fragments follow their instantaneous velocity. A separate
  // band of low, soft dust hugs the floor below the sword and player.
  const sparks = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      vertexShader: `
    varying vec2 st;varying vec3 tint;
    void main(){
      st=position.xy;tint=instanceColor;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
      fragmentShader: `${depthGLSL}
    uniform sampler2D ink;uniform float age;
    varying vec2 st;varying vec3 tint;
    void main(){
      float dist=clearance();if(dist<.001)discard;
      float d=length(st);
      if(tint.r<.01){
        float n=texture2D(ink,st*.39+vec2(tint.b,.09*age)).r;
        float dust=(1.-smoothstep(.04,.95,d+.51*(.47-n)))*tint.g;
        gl_FragColor=vec4(mix(vec3(.11,.052,.084),vec3(.83,.51,.38),n*n),dust*smoothstep(.0,.49,dist));
      }else{
        float edge=1.-smoothstep(.0,1.,abs(st.x)+abs(st.y));
        gl_FragColor=vec4(tint*(1.+edge*2.),edge*smoothstep(.0,.062,dist));
      }
    }`,
    }),
    pipe.touch ? 86 : 170,
  )
  sparks.material.forceSinglePass = true
  sparks.frustumCulled = false
  sparks.renderOrder = 2
  mist.add(sparks)
  const count = sparks.count,
    rand = rng(80433)
  const seeds = Float32Array.from({ length: count * 5 }, rand)
  const tmp = new T.Object3D(),
    vel = new T.Vector3(),
    dye = new T.Color(),
    Y = new T.Vector3(0, 1, 0)
  sparks.setColorAt(0, dye)
  return function strike(c, x, z, t, scale, angle, reduced, ground = true) {
    sparks.visible = stone.visible = false
    if (t < 0 || t > 1.87) return
    stone.visible = ground
    stone.position.set(x, 0, z)
    stone.rotation.y = angle
    stone.scale.set(scale, min(1.42, scale), scale)
    age.value = t
    if (t > 1.12) return
    sparks.visible = true
    let n = 0
    const budget = reduced ? count >> 1 : count
    for (let j = 0; j < budget; j++) {
      const u = j * 5,
        k = seeds[u],
        l = seeds[u + 1],
        w = seeds[u + 2],
        q = seeds[u + 3],
        dust = j % 6 === 0 && ground
      const a = angle + TAU * (Math.floor(k * 7) / 7 + 0.067 * l)
      const r = t - 0.069 * q
      if (r <= 0) continue
      const speed = (dust ? 1.36 + q * 2.4 : 3.7 + q * 8.5) * scale
      const radial = (dust ? 0.49 : 0.12) * scale + speed * r
      const h = (1.7 + 7.53 * w) * (ground ? 1 : 0.66)
      const y = dust ? 0.11 + r * 0.21 : 0.084 + r * (h - r * 9.68)
      if (y < 0.01) continue
      tmp.position.set(x + sin(a) * radial, y, z + cos(a) * radial)
      if (dust) {
        const size = (0.33 + 1.14 * r) * scale
        tmp.quaternion.copy(c.quaternion)
        tmp.rotateZ(w * TAU)
        tmp.scale.set(size, size * 0.57, 1)
        dye.setRGB(0, 0.39 * (1 - smooth(0.12, 0.99, r)), l)
      } else {
        vel.set(sin(a) * speed, h - 19.36 * r, cos(a) * speed)
        tmp.quaternion.setFromUnitVectors(Y, vel.normalize())
        tmp.rotateY(seeds[u + 4] * TAU + r * 6)
        const radius = (0.009 + 0.029 * l) * (1 - smooth(0.16, 0.81, r))
        tmp.scale.set(radius, radius * (1.24 + (15 + q * 11) * exp(-r * 8)), 1)
        dye.setRGB(1.98 + 2 * l, 0.47 + 1.23 * l, 0.19 + 0.54 * l).multiplyScalar(0.24 + exp(-r * 3))
      }
      tmp.updateMatrix()
      sparks.setMatrixAt(n, tmp.matrix)
      sparks.setColorAt(n++, dye)
    }
    sparks.count = n
    sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true
  }
}
