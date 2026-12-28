import * as T from 'three'
import { buffer, rng, sin, cos, TAU } from '../mesh'
import { smooth } from '../combat'
import { brush, contact } from './filigree'

export const gate = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
export const air = `
${brush}
${contact}
uniform float age,altitude,release,hit;
varying vec3 world;
uniform mat4 projectionMatrix;
// Reconstruct the actual opaque sample, including limbs crossing the
// foreground. The floor is never punched out in the shape of a billboard.
float actorMask(float gap){
  float depth=gap+1./gl_FragCoord.w;
  vec2 ndc=2.*gl_FragCoord.xy/size-1.;
  vec2 focal=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  vec3 view=vec3(ndc/max(vec2(.001),focal),-1.)*depth;
  vec3 p=cameraPosition+transpose(mat3(viewMatrix))*view;
  return 1.-smoothstep(.025,.11,p.y)*(1.-smoothstep(1.15,1.79,length(p-player)));
}
float spark(vec2 q) {
  vec2 d=abs(q);
  float z=min(d.x,d.y);
  return exp(-9.*length(d))+.69*exp(-69.*z-3.3*length(d));
}
float field(vec2 uv){
  vec2 h=floor(uv),p=fract(uv);
  vec3 r=fract(h.xyx*vec3(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);
  vec2 s=fract((r.xx+r.yz)*r.zy);
  return smoothstep(.91,1.,s.x)*spark(p-.22-.56*s);
}
`
// All effects sample the separate opaque target. Depth writes here affect
// only the private effects buffer, never the actor or the collision masks.
export function art(
  parent,
  name,
  geo,
  uniforms,
  vertexShader,
  fragmentShader,
  order,
  count = 0,
  write = false,
  add = false,
) {
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: air + fragmentShader,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: write,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
  })
  mat.forceSinglePass = true
  const obj = count ? new T.InstancedMesh(geo, mat, count) : new T.Mesh(geo, mat)
  if (count) obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  obj.name = name
  obj.visible = false
  obj.frustumCulled = false
  obj.renderOrder = order
  parent.add(obj)
  return obj
}
export const solid = `
varying vec3 world,normalW,point;
varying vec2 st;
void main(){
  mat4 m=modelMatrix*instanceMatrix;
  world=(m*vec4(position,1.)).xyz;
  normalW=normalize(mat3(m)*normal+vec3(.00001));
  point=position;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

function crag() {
  const p = [],
    uv = []
  function face(a, b, c, i) {
    p.push(...a, ...b, ...c)
    uv.push(i, 0, i, 0, i, 0)
  }
  const random = rng(1814)
  // Several interlocking, split hexagonal columns form each broken island.
  for (let i = 0; i < 12; i++) {
    const q = i * 2.4,
      wide = i === 0 ? 0.61 : 0.22 + 0.16 * random(),
      X = i ? 0.69 * sin(q) : 0,
      Z = i ? 0.69 * cos(q) : 0
    const top = 0.095 * random(),
      H = i ? 0.35 + 0.66 * random() : 1.37
    function knot(j, k) {
      const a = (j * TAU) / 5 + q
      const s = wide * [0.87, 1, 0.72, 0.2][k]
      return [
        X + s * sin(a) - (0.18 * H * k) / 3,
        top - [0, 0.048, H * 0.52, H][k] - 0.032 * k * sin(j),
        Z + s * cos(a),
      ]
    }
    for (let j = 0; j < 5; j++) {
      const k = (j + 1) % 5
      face([X, top + 0.006, Z], knot(j, 0), knot(k, 0), random())
      for (let l = 0; l < 3; l++) {
        const a = knot(j, l),
          b = knot(k, l),
          c = knot(j, l + 1),
          d = knot(k, l + 1)
        face(a, c, b, random())
        face(b, c, d, random())
      }
    }
  }
  return buffer(p, null, uv)
}

const slate = `
varying vec3 normalW,point;
varying vec2 st;
uniform float stratum;
void main(){
  float dz=separation();
  if(dz<=0. || distance(world,cameraPosition)<4.) discard;
  vec3 N=normalize(normalW+vec3(.00001));
  vec3 eye=normalize(cameraPosition-world+vec3(.00001));
  float rim=1.-abs(dot(N,eye));
  float side=dot(vec3(.24,.81,-.54),N);
  vec2 p=vec2(point.x+.2*point.y+.52*point.z,point.y+.24*point.z);
  vec2 stone=texture2D(grain,p*1.26).rg;
  float light=(.18+.64*st.x+.26*stone.x)*(.25+smoothstep(-.41,.85,side));
  vec3 c=vec3(.004,.002,.012)+vec3(.042,.026,.096)*light;
  c+=vec3(.081,.045,.21)*smoothstep(.021,.092,point.y)*(.27+st.x);
  float ledge=exp(-39.*abs(point.y-.013-.075*st.x));
  float fracture=filament(p.x-.25*p.y+.09*stone.x+.18*sin(7.*p.y),.004);
  c+=vec3(.43,.29,1.2)*(.34*rim*rim*rim*light+.31*ledge+.54*fracture)*(.37+stone.y+.52*hit);
  float haze=smoothstep(9.,71.,length(world-cameraPosition));
  c=mix(c,vec3(.087,.043,.183),.43*haze+.14*smoothstep(.16,1.,-point.y));
  if(stratum<.5)c*=1.+.71*hit;
  gl_FragColor=vec4(c,smoothstep(0.,.068,dz)*smoothstep(4.,10.,length(world-cameraPosition)));
}`

export function islands(group, u, small) {
  const rand = rng(2280),
    pose = new T.Object3D()
  const count = small ? 24 : 48,
    chunks = small ? 82 : 163
  const islands = art(
    group,
    'The underside of the court',
    crag(),
    { ...u, stratum: { value: 1 } },
    solid,
    slate,
    -9,
    count + 1,
    true,
  )
  const geo = new T.DodecahedronGeometry(1, 0)
  const rubble = art(
    group,
    'Broken gravity',
    geo,
    { ...u, stratum: { value: 0 } },
    solid,
    slate,
    2,
    chunks,
    true,
  )
  const bed = Array.from({ length: count }, (_, i) => {
    const a = i * 2.4 + 0.24 * rand(),
      r = 23 + rand() * 49
    return [r * sin(a), -10 + rand() * 19, r * cos(a), 1.65 + rand() ** 2 * 6, rand() * TAU]
  })
  const fragments = Array.from({ length: chunks }, (_, i) => [
    i * 2.4,
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
  ])
  return (a) => {
    const t = a.t,
      amount = gate(t, 1.39, 2.19, 16.91, 17.66)
    islands.visible = rubble.visible = amount > 0
    if (!islands.visible) return
    let n = 0
    pose.rotation.set(0, 0, 0)
    pose.position.set(0, -2.45 - 7 * (1 - amount), 0)
    pose.scale.set(7.25, 7.3, 7.25)
    pose.updateMatrix()
    islands.setMatrixAt(n++, pose.matrix)
    for (let i = 0; i < count; i++) {
      const [x, y, z, r, k] = bed[i]
      // Keep the dolly lane open all the way out to the wide establishing shot.
      if (z > 12 && Math.abs(x) < 24 + r) continue
      pose.position.set(x, y + sin(k + 0.34 * t) * 1.26 - 13 * (1 - amount), z)
      pose.scale.set(r, r * (0.81 + 0.3 * sin(k)), r * 0.82).multiplyScalar(amount)
      pose.rotation.set(0.23 * sin(k), k + 0.012 * t, 0.25 * cos(k))
      pose.updateMatrix()
      islands.setMatrixAt(n++, pose.matrix)
    }
    islands.count = n
    islands.instanceMatrix.needsUpdate = true
    n = 0
    for (let i = 0; i < chunks; i++) {
      let [phi, r, h, b, j, k] = fragments[i]
      const rise = gate(t, 1.39 + j * 0.34, 2.18 + j * 0.52, 3.94 + k, 5.56 + k)
      const burst = gate(t, 7.997 + j * 0.23, 8.43 + j * 0.38, 15.53 + k, 16.67 + k)
      const far = i % 3 === 0
      const scale = (0.016 + 0.089 * k * k) * (far ? amount * 6 : rise + burst * 2.8)
      if (scale < 0.001) continue
      const R = far ? 19 + 26 * r : 1.14 + r * 3.52 + burst * 12.92
      phi += t * (0.11 + j * 0.03) + 0.29 * rise
      const y = far ? -6 + 22 * h : rise * (0.87 + 6.12 * h) + burst * (0.67 + 7.4 * h)
      const z = R * cos(phi)
      if ((z > 1.2 && !far && t < 7) || (far && z > 12 && Math.abs(R * sin(phi)) < 16)) continue
      pose.position.set(R * sin(phi), y + 0.28 * sin(2 * t + j * 7), z)
      pose.rotation.set(t * b, phi, t * (1.51 - k))
      pose.scale.set(scale * 1.1, scale * (0.67 + 1.13 * b), scale * 0.68)
      pose.updateMatrix()
      rubble.setMatrixAt(n++, pose.matrix)
    }
    rubble.count = n
    rubble.visible = n > 0
    if (n) rubble.instanceMatrix.needsUpdate = true
  }
}
