import * as T from 'three'
import { surface, rng, TAU, sin, cos } from '../mesh.js'
import { common } from './ink.js'

// Separate panes share their border vertices until the second contact.
// Stagger the rows around the bulbs, but keep the waist, caps and seam closed.
function cutGlass() {
  const rand = rng(4902)
  const columns = 17,
    rows = 8
  const grid = surface(columns, rows, (u, v, i, j) => {
    const h =
      v * 2 -
      1 +
      (j === 0 || j === rows || j === rows / 2 || i === 0 || i === columns ? 0 : (rand() - 0.5) * 0.136)
    const s = Math.abs(h)
    const angle = TAU * (u + ((j % 2) * 0.43) / columns)
    const r = 0.049 + 0.92 * s * s * (2.36 - 1.36 * s)
    return [r * cos(angle), h, r * sin(angle)]
  })
  const geo = grid.toNonIndexed()
  grid.dispose()
  const pos = geo.attributes.position
  const pivot = new T.BufferAttribute(new Float32Array(pos.count * 4), 4)
  const corner = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const p = new T.Vector3(),
    center = new T.Vector3()
  for (let i = 0; i < pos.count; i += 3) {
    center.set(0, 0, 0)
    for (let j = 0; j < 3; j++) center.add(p.fromBufferAttribute(pos, i + j))
    center.multiplyScalar(1 / 3)
    const speed = rand()
    for (let j = 0; j < 3; j++) {
      pivot.setXYZW(i + j, center.x, center.y, center.z, speed)
      corner.setXYZ(i + j, +(j === 0), +(j === 1), +(j === 2))
    }
  }
  geo.setAttribute('pivot', pivot)
  geo.setAttribute('corner', corner)
  return geo
}

const vertexShader = /* glsl */ `
attribute vec4 pivot;
attribute vec3 corner;
uniform float fracture;
varying vec2 tex;
varying vec3 eye,n,bary;
varying float shard;
vec3 spin(vec3 p,vec3 axis,float theta){
  float c=cos(theta);
  return p*c+cross(axis,p)*sin(theta)+axis*dot(axis,p)*(1.-c);
}
void main(){
  shard=pivot.w;
  bary=corner;
  tex=uv;
  float t=max(0.,fracture-.038*shard);
  float fly=1.-exp(-7.*t);
  vec3 dir=normalize(pivot.xyz+vec3(.00001));
  vec3 axis=normalize(vec3(dir.z,.67-shard,-dir.x)+vec3(.00001));
  float rot=(shard-.42)*t*15.;
  vec3 shift=vec3(dir.x,-.31*dir.y,dir.z)*(.89+1.87*shard)*fly;
  shift.y+=5.42*t*t-1.31*fly*(1.-shard);
  vec3 pane=spin(position-pivot.xyz,axis,rot);
  pane*=1.-smoothstep(.12+shard*.13,.438,t);
  vec4 p=modelViewMatrix*vec4(pivot.xyz+shift+pane,1.);
  tex.y+=shard*.021*fly;
  eye=-p.xyz;
  n=normalMatrix*spin(normal,axis,rot);
  gl_Position=projectionMatrix*p;
}`
const fragmentShader =
  common +
  /* glsl */ `
varying vec3 eye,n,bary;
varying float shard;
uniform float opacity,fracture;
void main(){
  float d=gap();
  if(d<=.0 || (!gl_FrontFacing && fracture<.001))discard;
  float burst=smoothstep(-.047,.066,fracture);
  float h=abs(tex.y-.5)*2.;
  vec3 normalDir=normalize(n+vec3(1e-5));
  float facing=abs(dot(normalize(eye+vec3(1e-5)),normalDir));
  float rim=1.-smoothstep(.05,.59,facing);
  float edge=min(bary.x,min(bary.y,bary.z));
  float seam=1.-smoothstep(.0,.013+min(.18,fwidth(edge)),edge);
  float fleck=texture2D(atlas,vec2(tex.y-age*.24,tex.x*3.)).g;
  float band=abs(h-.886);
  float tick=abs(fract(tex.x*64.+.5)-.5);
  float braid=abs(h-.807-.045*cos(tex.x*100.531));
  float metal=max(1.-smoothstep(.006,.017,braid),
    max(1.-smoothstep(.008,.019,band),step(.9,h)*(1.-smoothstep(.032,.106,tick))));
  vec3 c=mix(vec3(.023,.006,.115),vec3(.008,.31,.55),fleck*fleck);
  float glint=smoothstep(.74,.97,abs(dot(normalDir,vec3(.65,.52,.54))));
  c+=vec3(.029,.88,1.1)*(rim+.41*glint);
  c+=vec3(.042,.43,1.33)*(.13+.59*burst)*shard;
  c+=vec3(.63,1.24,1.77)*seam*(.13+1.16*burst);
  c=mix(c,vec3(2.23,1.17,.28),metal);
  float cover=.31+.41*rim+.17*fleck+.58*metal+.18*glint+.19*burst;
  soft(c,opacity*min(1.,cover)*clearCaster(-eye),d,.073);
}`

export function makeGlass(ink) {
  const opacity = { value: 0 },
    fracture = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { ...ink.uniforms, opacity, fracture },
    side: T.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader,
    fragmentShader,
  })
  material.forceSinglePass = true
  const shell = ink.put(new T.Mesh(cutGlass(), material), 'Hourglass', 19)
  return {
    pose(y, r, h, angle, tilt, amount, age) {
      shell.visible = true
      shell.position.set(0, y, 0)
      shell.rotation.set(0, angle, tilt, 'YXZ')
      shell.scale.set(r, h, r)
      opacity.value = amount
      fracture.value = age
    },
    point(out, x, y, z) {
      out.set(x, y, z).applyQuaternion(shell.quaternion).add(shell.position)
    },
  }
}
