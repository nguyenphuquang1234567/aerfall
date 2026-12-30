import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { ease as s } from './moves.js'
import { rng, TAU } from '../mesh.js'

// The first impact throws salt into the air. The second one drives the
// vapour away from the shooter along the two sides of the broken shank.
const vertex = /* glsl */ `
attribute vec4 plume;
varying vec4 crest;
varying vec2 st;
varying vec3 vs;
void main() {
  vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
  vec2 d=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
  p.xy+=d+vec2(d.y*plume.w,0.);
  gl_Position=projectionMatrix*p;
  vs=p.xyz; st=uv; crest=plume;
}`
const veil = /* glsl */ `
varying vec3 vs;
varying vec4 crest;
uniform vec3 heroView;
void main(){
  vec2 p=st*2.-1.;
  float t=crest.x,seed=crest.y;
  vec2 uv=vec2(.41*st.x+seed,.33*st.y-.45*t);
  vec2 curl=texture2D(atlas,uv*.86+seed).ba-.5;
  vec2 swell=texture2D(atlas,uv+curl*.13).rg;
  float grit=texture2D(atlas,uv*2.75+.07*curl).r;
  float flow=dot(swell,vec2(.56,.28))+.16*grit-.5;
  float d=1.-dot(p,p)+1.47*flow-.55*t;
  float edge=1.-smoothstep(.04,.48,d);
  float foam=smoothstep(.47,.84,p.y+.47*flow+.21*edge);
  float spark=smoothstep(.27,.63,abs(p.x)+flow+.28*p.y);
  vec3 ink=mix(vec3(.036,.008,.108),vec3(.303,.062,.891),clamp(.38+.56*p.y+.73*flow,0.,1.));
  vec3 fire=mix(vec3(.794,.126,1.52),vec3(2.24,.241,.026),smoothstep(.58,.84,seed));
  vec3 col=mix(ink,fire,.66*pow(1.-t,2.)*(1.-spark)+.41*edge);
  col+=vec3(.59,.31,1.45)*foam*(.45+spark);
  col+=vec3(1.43,.391,.165)*line(d-.154,.045)*foam;
  vec2 gap=vs.xy*(-heroView.z/max(.001,-vs.z))-heroView.xy;
  float free=smoothstep(.18,.73,length(gap*vec2(1.,.52)));
  float a=crest.z*smoothstep(.0,.46,d)*(1.-smoothstep(.61,1.,dot(p,p)));
  a*=mix(1.,free,smoothstep(.0,.31,vs.z-heroView.z))*smoothstep(1.2,3.24,-vs.z);
  paint(col,a,.29);
}`

export function whitecaps(parent, pipe) {
  const count = pipe.touch ? 23 : 42,
    rand = rng(652)
  const table = Float32Array.from({ length: count * 4 }, rand)
  const geo = new T.PlaneGeometry(2, 2)
  const plume = new T.InstancedBufferAttribute(new Float32Array(count * 8), 4).setUsage(
    T.DynamicDrawUsage,
  )
  geo.setAttribute('plume', plume)
  const mesh = wash(
    parent,
    pipe,
    pipe.staffAtlas,
    'Hải Táng • sea smoke',
    3,
    geo,
    veil,
    {},
    vertex,
    count * 2,
  )
  const mat = new T.Matrix4()
  const { sin, cos, PI } = Math
  function burst(age, scale, yaw, gun) {
    if (age < 0 || age >= 1) return
    for (let i = 0; i < count; i++) {
      const a = table[i * 4],
        b = table[i * 4 + 1],
        c = table[i * 4 + 2],
        seed = table[i * 4 + 3]
      const t = (age - 0.147 * b) * (1 + 0.46 * a)
      if (t <= 0 || t >= 1) continue
      const side = (i % 2) * 2 - 1
      const theta = PI * 0.5 - yaw + (gun ? side * (0.23 + 1.53 * a) : (TAU * (i + 0.7 * b)) / count)
      const fold = 1 - (1 - t) ** 3
      const dist = scale * (0.37 + 0.73 * c) * (0.18 + 0.93 * fold)
      const radius = scale * (0.092 + 0.18 * seed) * (0.38 + 0.79 * fold)
      const height = radius * (0.6 + 1.14 * b)
      const y = height * (0.21 + (0.07 + 0.57 * c) * sin(PI * t)) + 0.19 * scale * t * t
      mat.makeScale(radius, height, 1).setPosition(cos(theta) * dist, y, sin(theta) * dist)
      const alpha = 0.68 * s(0.0, 0.14, t) * (1 - s(0.26, 0.93, t))
      plume.setXYZW(mesh.count, t, seed, alpha, 0.37 * side + sin(5 * t + seed * 13) * 0.26)
      mesh.setMatrixAt(mesh.count++, mat)
    }
  }
  return (id, f, yaw) => {
    mesh.count = 0
    if (id === 'e') burst((f - 142) / 30, 2.78, yaw, false)
    if (id === 'r') {
      burst((f - 164) / 57, 5.23, yaw, false)
      burst((f - 204) / 50, 6.31, yaw, true)
    }
    mesh.visible = mesh.count > 0
    if (mesh.visible) plume.needsUpdate = mesh.instanceMatrix.needsUpdate = true
  }
}
