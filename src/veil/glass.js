import * as T from 'three'
import { mesh, TAU, sin, cos } from '../mesh'
// A broken, hand-cut lozenge with a silvered edge. Three folded facets
// meet above a bevel instead of a rectangular sprite facing the lens.
export function splinter() {
  const path = [
    [0, 1],
    [0.29, 0.15],
    [0.205, -0.47],
    [-0.04, -1],
    [-0.32, -0.075],
  ]
  const pts = [],
    n = path.length
  for (let j = 0; j < n; j++) {
    const [x, y] = path[j],
      [a, b] = path[(j + 1) % n]
    for (const s of [-1, 1]) {
      pts.push(
        x,
        y,
        0,
        a,
        b,
        0,
        0.92 * x,
        0.93 * y,
        s * 0.047,
        0.92 * x,
        0.93 * y,
        s * 0.047,
        a,
        b,
        0,
        0.92 * a,
        0.93 * b,
        s * 0.047,
        0.92 * x,
        0.93 * y,
        s * 0.047,
        0.92 * a,
        0.93 * b,
        s * 0.047,
        0.035,
        0.09,
        0.173 * s,
      )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.computeVertexNormals()
  return geo
}
export const iris = `
vec3 sight(vec2 p,float time,float open){
 float lid=1.-smoothstep(.93,1.01,abs(p.y)/max(.01,open)+p.x*p.x);
 float r=length(p),u=atan(p.y,p.x+.00001);
 float fibre=.5+.28*sin(47.*u+3.*sin(7.*u)+r*3.)+.19*cos(89.*u-r*6.+time);
 vec3 c=mix(vec3(.22,.012,.18),vec3(2.36,.78,.16),fibre*(1.-smoothstep(.38,1.,r)));
 c*=.08+.92*smoothstep(.10,.145,abs(p.x)+.22*p.y*p.y);
 c+=vec3(3.2,2.6,1.9)*(1.-smoothstep(.061,.112,length(p-vec2(-.238,.284))));
 return mix(vec3(.016,.004,.038),c,lid);
}`
export function lookingGlass(root) {
  const group = new T.Group()
  root.add(group)
  group.name = 'Black Mirror'
  const time = { value: 0 },
    beat = { value: 0 }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time, beat },
    vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float time,beat;${iris}
  void main(){
   float r=abs(p.x)*1.5+abs(p.y);
   vec3 c=sight(p*vec2(2.2,4.6),time,.72+.27*sin(2.*time));
   c+=vec3(.32,.08,.54)*pow(max(0.,sin(p.x*6.-p.y*4.+time)),13.);
   c=mix(c,vec3(1.46,.77,.32)*(.65+.3*sin(14.*p.x+time)),step(.864,r)-step(.912,r)+step(.958,r));
   gl_FragColor=vec4(c+beat*vec3(.3,.17,.24),1.);}`,
  })
  const face = mesh(new T.OctahedronGeometry(1).scale(2 / 3, 1, 0.168), mat, group)
  const debris = new T.InstancedMesh(
    splinter(),
    new T.MeshStandardMaterial({ color: 0xd6a1ff, metalness: 0.36, roughness: 0.31, side: T.DoubleSide }),
    10,
  )
  group.add(debris)
  const pose = new T.Object3D()
  return {
    group,
    update(p, t, dt, reset, k, size) {
      time.value = t
      beat.value = k
      group.position.lerp(p, reset ? 1 : 1 - Math.exp(-22 * dt))
      group.rotation.set(-0.165, 0.18 * sin(t * 2.7) - 0.25, 0.14 * sin(2.4 * t))
      group.scale.setScalar(0.229 * size)
      face.rotation.y = 0.075 * sin(t)
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10 + t * 0.51
        pose.position.set(sin(a) * (0.79 + 0.33 * k), cos(a) * (1.08 + 0.29 * k), 0.145 * sin(3 * a + t))
        pose.rotation.set(0.21 * cos(t + a), a * 3 + t, -a)
        pose.scale.setScalar(0.113 + 0.078 * cos(2 * a) ** 2)
        pose.updateMatrix()
        debris.setMatrixAt(i, pose.matrix)
      }
      debris.instanceMatrix.needsUpdate = true
    },
  }
}
