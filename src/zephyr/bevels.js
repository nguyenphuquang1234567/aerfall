// The ends of the sword guard reappear at the four corners of a mirror.
// Each socket has a deep stone, a pair of silver barbs and two detached
// vanes. They hinge open when the glass fires and shear off on release.
import * as T from 'three'
import { V } from '../mesh.js'
import { wash } from '../lunarch/sumi.js'

function mount() {
  const xyz = [],
    uv = [],
    pivot = []
  function fin(quarter, a, b, c, d, h, layer) {
    // Four triangular faces on each side with a raised keel between them.
    const n = Math.PI * 0.5 * quarter,
      x = Math.cos(n),
      y = Math.sin(n)
    const middle = [b[0] * 0.54 + d[0] * 0.46, b[1] * 0.54 + d[1] * 0.46, b[2] * 0.54 + d[2] * 0.46]
    const ends = [a, b, c, d]
    for (const sign of [-1, 1]) {
      const ridge = [middle[0], middle[1], middle[2] + sign * h]
      for (let i = 0; i < 4; i++) {
        const face = sign > 0 ? [ends[i], ends[(i + 1) % 4], ridge] : [ends[(i + 1) % 4], ends[i], ridge]
        for (const p of face) {
          xyz.push(p[0] * x - p[1] * y, p[0] * y + p[1] * x, p[2])
          uv.push(p === ridge ? 1 : 0, layer)
          pivot.push(x, y, Math.sign(b[1] + d[1]))
        }
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    fin(
      i,
      [0.704, 0, 0.091],
      [0.953, -0.071, 0.066],
      [i % 2 ? 1.261 : 1.18, 0, 0.036],
      [0.953, 0.071, 0.066],
      0.064,
      0,
    )
    fin(i, [0.872, 0, 0.147], [0.94, -0.037, 0.16], [1.048, 0, 0.135], [0.94, 0.037, 0.16], 0.039, 1)
    for (const h of [-1, 1]) {
      fin(
        i,
        [0.97, h * 0.025, 0.109],
        [0.858, h * 0.183, 0.093],
        [0.518, h * 0.455, 0.036],
        [0.805, h * 0.126, 0.067],
        0.049,
        2,
      )
      fin(
        i,
        [1.087, h * 0.024, 0.053],
        [0.936, h * 0.182, 0.013],
        [0.727, h * 0.302, -0.044],
        [0.917, h * 0.122, 0.019],
        0.031,
        3,
      )
      fin(
        i,
        [0.721, h * 0.371, 0.038],
        [0.62, h * 0.47, 0.031],
        [0.31, h * 0.772, -0.022],
        [0.608, h * 0.434, 0.026],
        0.023,
        4,
      )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('socket', new T.Float32BufferAttribute(pivot, 3))
  return geo
}
const cut = /*glsl*/ `
attribute vec3 socket;
varying vec2 st;
varying vec3 posVS;
varying vec3 cue;
void main(){
  st=uv;
  cue=instanceColor;
  vec3 p=position;
  float hinge=smoothstep(1.,3.5,uv.y);
  vec2 tangent=vec2(-socket.y,socket.x);
  float torque=dot(tangent,p.xy);
  p.xy+=(socket.xy*(.057+.32*abs(torque))+tangent*socket.z*.063)*hinge*cue.z;
  p.z+=cue.z*(.062+(.12+abs(torque)*.31)*hinge);
  posVS=(modelViewMatrix*instanceMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const silver = /*glsl*/ `
uniform sampler2D plate;
uniform float clock;
varying vec3 posVS;
varying vec3 cue;
void main(){
 vec3 n=normalize(cross(dFdx(posVS),dFdy(posVS))+vec3(1.e-8));
 float facet=dot(n,vec3(.54,.76,.36));
 float vein=line(st.x-.84,.049);
 float polished=pow(abs(facet),5.);
 float tip=1.-smoothstep(.04,.34,st.x);
 vec2 p=gl_FragCoord.xy/max(vec2(1.),resolution);
 vec3 reflection=texture2D(plate,clamp(p+n.xy*.146,.002,.998)).rgb;
 vec3 blue=mix(vec3(.008,.35,1.27),vec3(.37,.12,1.01),min(1.,cue.y));
 vec3 c=vec3(.004,.014,.088)+.086*min(reflection,vec3(1.5));
 c+=blue*(.15+.56*step(.13,facet)+.53*tip)+vec3(.15,.95,1.19)*polished;
 vec3 metal=mix(vec3(.57,1.66,1.87),vec3(2.09,1.34,.64),step(2.8,st.y));
 float flash=pow(max(0.,cos(7.*clock+facet*4.)),8.);
 c+=metal*(.51*vein+.47*tip+.63*flash*st.x);
 if(st.y>.5 && st.y<1.5)c=vec3(.04,1.96,2.82)*(.26+st.x)+1.4*tip;
 c+=cue.z*(.34+vein+tip)*vec3(.35,.69,1.08);
 paint(c,cue.x,.026);
}`

export function bevels(root, pipe, clock) {
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Mirror barbs',
    58,
    mount(),
    silver,
    { clock, plate: pipe.sceneColor },
    cut,
    2,
  )
  const matrix = new T.Matrix4(),
    normal = new V(),
    scale = new V(),
    tint = new T.Color()
  mesh.setColorAt(0, tint)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  return {
    fit(c, x, y, r, dye, alpha, flex) {
      normal.crossVectors(x, y).normalize()
      scale.setScalar(r)
      mesh.setMatrixAt(mesh.count, matrix.makeBasis(x, y, normal).scale(scale).setPosition(c))
      mesh.setColorAt(mesh.count++, tint.setRGB(alpha, dye, flex))
    },
    clear() {
      mesh.visible = false
      mesh.count = 0
    },
    draw() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
