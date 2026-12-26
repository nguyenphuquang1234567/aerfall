import { DodecahedronGeometry, Object3D, Vector3 as V } from 'three'
import { clamp, smooth as S } from '../combat.js'
import { rng } from '../mesh.js'
import { splinters, wash } from './sumi.js'

// Stone lifts first. Contact breaks the seam into independently turning
// flakes, with a few short, much faster jets of incandescent metal.
export function debris(group, pipe, atlas) {
  const count = pipe.touch ? 49 : 106
  const rand = rng(84624)
  const seeds = Array.from({ length: count }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    along: (2 * rand() - 1) * 9.91,
    cross: (rand() - 0.5) * 1.42,
    launch: rand(),
    height: rand(),
    spin: rand() * 6.28,
    size: rand(),
  }))
  const heat = { value: 0 }
  const stone = new DodecahedronGeometry()
  const points = stone.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i)
    points.setXYZ(i, x + 0.33 * y - 0.18 * z, y * (0.75 - 0.36 * x), z * (1 - 0.6 * x) + 0.23 * x)
  }
  stone.computeVertexNormals()
  const flakes = wash(
    group,
    pipe,
    atlas,
    'Lunar • crushed stone',
    4,
    stone,
    /* glsl */ `
  uniform float heat;
  varying vec3 n,local;
  void main(){
    float grain=texture2D(atlas,local.xy*.4+local.z*.07).r;
    float rim=smoothstep(.46,.89,abs(local.x)+.24*grain);
    vec3 stone=mix(vec3(.012,.006,.012),vec3(.19,.122,.108),max(0.,n.y)*grain);
    vec3 cut=mix(vec3(.079,.003,.012),vec3(2.44,.39,.092),rim*grain);
    paint(stone+heat*cut*(1.08-.95*abs(n.y)),1.,.07);
  }`,
    { heat },
    /* glsl */ `
  varying vec2 st;
  varying vec3 n,local;
  void main(){
    st=uv;
    local=position;
    mat3 m=mat3(instanceMatrix);
    vec3 scale2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
    n=normalize(normalMatrix*m*(normal/max(vec3(.000001),scale2))+vec3(.00001));
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
    count,
  )
  flakes.material.depthWrite = true
  const hot = splinters(group, pipe, atlas, 'Lunar • sheared metal', count)
  const obj = new Object3D(),
    p = new V(),
    q = new V(),
    axis = new V()
  function reset() {
    flakes.count = 0
    flakes.visible = false
    hot.clear()
  }
  function draw(g, o, c, s, t) {
    reset()
    if (t < -0.57 || t > 1.18) return
    const f = g.field,
      quiet = pipe.reduced,
      gain = quiet ? 0.39 : 1
    const tension = S(-0.57, -0.136, t) * (1 - S(-0.073, 0.05, t))
    heat.value = S(-0.092, 0, t) * (1 - S(0.027, 0.71, t))
    for (let i = 0; i < count; i++) {
      const k = seeds[i]
      const fire = t >= 0 && t < 0.56 && (!quiet || i % 3 === 0)
      const age = Math.max(0, t - 0.067 * k.launch)
      const u = clamp(age / (0.49 + 0.65 * k.height))
      const size =
        (0.025 + 0.26 * k.size ** 3.5) * (1 - S(0.57, 1, u)) * (0.42 * tension + S(-0.041, 0.092, t))
      if (size > 0.002) {
        const height = (0.19 + 2.86 * k.height) * 4 * u * (1 - u)
        const x = k.along + u * k.side * (1 + 2 * k.size)
        const z = k.cross * (0.59 + u * 3)
        const dx = o.x + x * c + z * s,
          dz = o.z - x * s + z * c
        const y = f?.groundAt?.(dx + f.ox, dz + f.oz) || 0
        obj.position.set(
          dx,
          o.y + y + gain * (tension * (0.14 + 0.74 * k.height) + height) + 0.33 * size,
          dz,
        )
        obj.scale.set(size * 1.91, size * 0.42, size * 0.74)
        obj.rotation.set(k.spin + u * 5, k.spin * 2 + u * 2.63, 1.31 * u * k.spin)
        obj.updateMatrix()
        flakes.setMatrixAt(flakes.count++, obj.matrix)
      }
      if (!fire) continue
      const v = clamp((t + 0.014) / (0.14 + 0.389 * k.launch))
      if (v >= 1) continue
      const d = k.side * (0.36 + k.size * 3.11 + v * (1.97 + 3.94 * k.height))
      const x = o.x + c * d + s * k.cross,
        z = o.z - s * d + c * k.cross
      const h = f?.groundAt?.(x + f.ox, z + f.oz) || 0
      const rise = 0.38 + 3.26 * k.launch * k.launch
      p.set(x, o.y + h + 0.089 + gain * rise * v * (1 - v) * 3.88, z)
      const len = (0.78 + 2.1 * k.height) * (1 - v) ** 2 * k.side * gain
      q.copy(p)
      q.x += c * len
      q.z -= s * len
      const dy = rise * (0.55 - v) * 0.69 * gain
      q.y += dy
      axis
        .set(-c * dy, len, s * dy)
        .normalize()
        .multiplyScalar((0.013 + 0.041 * k.size) * (1 - v))
      hot.add(p, q, axis, k.cross, 0.37 + 1.49 * k.size, 1 - S(0.59, 1, v))
    }
    flakes.visible = flakes.count > 0
    if (flakes.visible) flakes.instanceMatrix.needsUpdate = true
    hot.draw()
  }
  return { draw, reset }
}
