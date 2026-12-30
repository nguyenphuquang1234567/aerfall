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
  float lean=plume.w-3.*step(1.5,plume.w);
  p.xy+=d+vec2(d.y*lean,0.);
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
  vec3 ink=mix(vec3(.015,.008,.061),vec3(.174,.099,.315),clamp(.38+.56*p.y+.73*flow,0.,1.));
  vec3 fire=mix(vec3(.428,.21,1.16),vec3(1.61,.30,.094),smoothstep(.58,.84,seed));
  vec3 col=mix(ink,fire,.58*pow(1.-t,2.)*(1.-spark)+.29*edge);
  col+=vec3(.37,.29,.72)*foam*(.45+spark);
  col+=vec3(.98,.35,.164)*line(d-.154,.045)*foam;
  bool soot=crest.w>1.5;
  if(soot){
    d+=1.43*flow+.57*(grit-.45);
    float lip=line(d-.18,.087);
    col=mix(vec3(.007,.004,.018),vec3(.087,.064,.126),smoothstep(.27,.63,flow+.32*p.y+.18*edge));
    col+=lip*(1.-t)*(.22+.54*foam)*vec3(.45,.16,.83);
    col+=vec3(1.36,.164,.026)*smoothstep(.49,.68,grit+.24*flow)*pow(1.-t,4.);
  }
  vec2 gap=vs.xy*(-heroView.z/max(.001,-vs.z))-heroView.xy;
  float free=smoothstep(.18,.73,length(gap*vec2(1.,.52)));
  float a=crest.z*smoothstep(.0,soot?.24:.46,d)*(1.-smoothstep(.61,1.,dot(p,p)));
  a*=mix(1.,free,smoothstep(.0,.31,vs.z-heroView.z))*smoothstep(1.2,3.24,-vs.z);
  paint(col,a,soot?.062:.18);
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
      const alpha = (scale < 3 ? 0.31 : 0.44) * s(0.0, 0.14, t) * (1 - s(0.23, 0.94, t))
      plume.setXYZW(mesh.count, t, seed, alpha, 0.37 * side + sin(5 * t + seed * 13) * 0.26)
      mesh.setMatrixAt(mesh.count++, mat)
    }
  }
  function smoke(age, shot, lens) {
    if (age < 1 || age >= 26) return
    for (let j = 0; j < (pipe.touch ? 5 : 8); j++) {
      const k = 4 * ((j + shot * 7) % count),
        r = table[k],
        z = table[k + 1],
        seed = table[k + 2]
      const t = (age - 1 - 3.1 * seed) / 22
      if (t <= 0 || t >= 1) continue
      const side = (TAU * (j + 0.75 * seed)) / 8,
        fold = 1 - (1 - t) ** 3
      const dist = (0.12 + 0.58 * z) * fold,
        width = (0.29 + 0.28 * r) * (0.39 + 0.84 * fold)
      const offset = 0.72 + 0.24 * seed
      mat
        .makeScale(width, width * (0.72 + 0.61 * z), 1)
        .setPosition(
          offset * lens.x + dist * cos(side),
          1.08 + offset * lens.y + (0.67 * z + 0.42) * t + (0.31 - r) * fold,
          offset * lens.z + dist * sin(side),
        )
      plume.setXYZW(
        mesh.count,
        t,
        seed,
        0.82 * s(0, 0.17, t) * (1 - s(0.26, 0.97, t)),
        3 + 0.41 * sin(side + 1.2 * t),
      )
      mesh.setMatrixAt(mesh.count++, mat)
    }
  }
  return (id, f, yaw, action, lens) => {
    mesh.count = 0
    if (action && id !== 'r') {
      for (let i = 0; i < action.move.hit.length; i++) {
        const kind = action.move.kinds[i]
        if ((kind === 'shot' || kind === 'hook') && action.confirmed & (1 << i))
          smoke(f - action.move.hit[i] * 60, i, lens)
      }
    }
    if (id === 'e') burst((f - 142) / 30, 2.78, yaw, false)
    if (id === 'r') {
      burst((f - 164) / 36, 5.23, yaw, false)
      burst((f - 204) / 43, 6.31, yaw, true)
    }
    mesh.visible = mesh.count > 0
    if (mesh.visible) plume.needsUpdate = mesh.instanceMatrix.needsUpdate = true
  }
}
