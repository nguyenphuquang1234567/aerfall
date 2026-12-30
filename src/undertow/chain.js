import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { ease as s } from './moves.js'

// The chain uses an actual alternating oblong link. It snakes upwards
// from the crown, slackens when cut and sheds its lower section first.
export function rigging(group, pipe) {
  const verts = [],
    uv = [],
    indices = []
  const { sin, cos, PI } = Math
  const sides = pipe.touch ? 5 : 8,
    steps = pipe.touch ? 16 : 24
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j < sides; j++) {
      const k = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      const a = (i / steps) * 2 * PI,
        t = (j / sides) * 2 * PI,
        r = 0.136 + 0.039 * cos(t)
      verts.push(cos(a) * r, sin(a) * r + 0.073 * Math.tanh(5 * sin(a)), 0.039 * sin(t))
      uv.push(i / steps, 0.5 + 0.5 * cos(t + 0.67))
      if (i) indices.push(k - sides, k, b, b, b - sides, k - sides)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const life = { value: 0 }
  const m = wash(
    group,
    pipe,
    pipe.staffAtlas,
    'Hải Táng • chain links',
    2,
    geo,
    `
   uniform float life;
   varying float link;
   void main(){
    float bevel=smoothstep(.65,.93,st.y);
    float hot=smoothstep(.54,.85,.5+.5*sin(12.56*st.x+link));
    vec3 metal=mix(vec3(.013,.004,.039),vec3(.21,.07,.41),bevel);
    metal=mix(metal,vec3(1.85,.846,.32),bevel*hot);
    paint(metal,life,.049);
   }`,
    { life },
    `
   varying vec2 st;
   varying float link;
   void main(){
     st=uv;link=float(gl_InstanceID);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
    50,
  )
  m.material.depthWrite = true
  m.material.depthTest = true
  const q = new T.Quaternion(),
    twist = q.clone(),
    p = new T.Vector3(),
    axis = p.clone(),
    up = new T.Vector3(0, 1, 0)
  const mat = new T.Matrix4(),
    size = p.clone()
  return (f, crown, dir) => {
    life.value = s(48, 68, f) * (1 - s(139, 161, f))
    m.visible = life.value > 0.001
    if (!m.visible) return
    const slack = s(129, 160, f)
    p.copy(crown)
    m.count = pipe.touch ? 27 : 45
    for (let i = 0; i < m.count; i++) {
      const a = i * 0.111 + 0.021 * f
      axis.set(0.26 * cos(a) + 0.15, 1 + slack * sin(i * 0.2), 0.24 * sin(a) - 0.12)
      axis.x += slack * 1.38 * sin(dir + 0.23 * i)
      axis.z += slack * 1.38 * cos(dir + 0.23 * i)
      axis.normalize()
      q.setFromUnitVectors(up, axis).multiply(twist.setFromAxisAngle(up, i * PI * 0.5 + f * 0.025 + dir))
      size.setScalar(s(45, 65, f) * (1 - s(130 + i * 0.62, 139 + i * 0.62, f)))
      mat.compose(p, q, size)
      m.setMatrixAt(i, mat)
      p.addScaledVector(axis, 0.324)
      p.y += slack * 0.53
    }
    m.instanceMatrix.needsUpdate = true
  }
}
