// At twelve cuts the knives fly back out through the open face of the
// moon as twelve ink swallows. The forked tails lag the wrist on each beat.
import * as T from 'three'
import { wash } from './sumi.js'
import { rushLimit } from './moves.js'

const vertex = /* glsl */ `
attribute vec4 flight,turn;
attribute vec3 ink;
uniform vec4 season;
varying vec2 st;
varying vec3 dye,posVS;
varying float alpha;
mat2 roll(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  st=uv;
  float time=season.x;
  float t=clamp((time-flight.x)/flight.y,0.,1.);
  float side=sign(flight.z);
  float k=turn.w;
  float speed=season.w;
  float wing=abs(position.y);
  float phase=6.28*(time*(3.37+.81*k)*(.63+.37*speed)+k);
  vec3 bird=position;
  if(st.x>.5){
    // Inner wing leads. The swept tip breaks back on the upstroke.
    float wrist=sin(phase-wing*.34);
    float bend=.22+.74*wrist*speed;
    vec2 arm=roll(bend)*vec2(min(.48,wing),bird.z);
    vec2 tip=roll(bend+.69*speed*sin(phase-1.37))*vec2(max(0.,wing-.48),0.);
    bird.yz=vec2(sign(bird.y),1.)*(arm+tip);
    bird.x+=.091*wing*wing*wrist*speed;
  }else if(bird.x<-.24){
    bird.z+=.092*sin(phase*.52+bird.x*2.4)*speed*(-bird.x);
  }
  float u=t*(.76+.24*t);
  float bank=(turn.y+.41*sin(3.6*t+6.*k))*speed;
  bird.yz=roll(bank)*bird.yz;
  bird.xz=roll(.29+.41*turn.x)*bird.xz;
  bird.xy=roll(.14+turn.x*.64-.39*t)*bird.xy;
  bird.x*=side;
  vec3 root=vec3(.38*side,1.83+.32*side+turn.z*.49,-1.3);
  root.x+=flight.z*u*(.56+.44*speed);
  root.y+=turn.x*u*2.3+(.42+.63*turn.x)*sin(3.14159*t)+.48*t;
  root.z+=turn.z*3.48*t+.32*sin(t*6.28)*speed;
  float fade=smoothstep(0.,.109,t)*(1.-smoothstep(.68,1.,t));
  vec3 p=root+bird*flight.w*fade;
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
  dye=ink;
  alpha=fade;
}`
const fragment = /* glsl */ `
varying vec3 dye,posVS;
varying float alpha;
uniform vec3 heroView;
void main(){
  vec2 d=posVS.xy*heroView.z/min(-.01,posVS.z)-heroView.xy;
  float roomForHero=smoothstep(.26,.92,length(d*vec2(1.,.59)));
  float show=alpha*roomForHero*smoothstep(1.3,3.62,-posVS.z);
  if(show<.005)discard;
  paint(dye,show,.046);
}`

// Delay, duration, reach, scale, climb, bank, forward travel, phase.
const paths = [
  [0.08, 0.96, 7.8, 0.67, 0.53, -0.34, 0.61, 0.37],
  [0.14, 1.12, -7.1, 0.82, 0.36, 0.68, 0.76, 0.61],
  [0.18, 0.84, -5.7, 0.48, 0.92, -0.49, 0.29, 0.16],
  [0.27, 0.97, 6.8, 0.59, 0.21, 0.81, 0.91, 0.45],
  [0.28, 0.94, -6.7, 0.32, 0.54, 0.42, 0.28, 0.86],
  [0.17, 0.86, 5.3, 0.38, 0.84, -0.74, 0.12, 0.04],
  [0.35, 0.83, -4.5, 0.48, 0.97, 0.79, 0.66, 0.54],
  [0.39, 1.1, 7.8, 0.91, 0.43, -0.75, 0.94, 0.75],
  [0.42, 1.1, -7.6, 0.69, 0.32, -0.61, 0.9, 0.27],
  [0.33, 0.87, 6.3, 0.32, 0.69, 0.59, 0.37, 0.94],
  [0.52, 0.88, -5.7, 0.35, 0.82, -0.68, 0.21, 0.09],
  [0.48, 1.02, 7.4, 0.46, 0.69, 0.51, 0.71, 0.59],
]

export function swallows(group, pipe, atlas, season) {
  const pos = [],
    uv = [],
    colors = []
  const black = [0.004, 0.002, 0.015],
    plum = [0.081, 0.003, 0.023],
    gold = [2.31, 0.92, 0.23],
    red = [1.29, 0.009, 0.038],
    white = [1.67, 1.37, 0.94]
  function face(a, b, c, color, d = 1, wing = 0) {
    for (const p of [a, b, c]) {
      pos.push(p[0], d * p[1], p[2])
      colors.push(...color)
      uv.push(wing, 0)
    }
  }
  const bill = [0.61, 0, 0],
    head = [0.424, 0, 0.094],
    throat = [0.354, 0, -0.087]
  const back = [0.13, 0, 0.123],
    belly = [0.051, 0, -0.115],
    rump = [-0.417, 0, 0.029]
  for (const side of [-1, 1]) {
    const shoulder = [0.114, 0.103, 0.042],
      eye = [0.39, 0.079, 0.016],
      hip = [-0.26, 0.056, 0.016]
    face(bill, head, eye, black, side)
    face(bill, eye, throat, black, side)
    face(head, back, shoulder, black, side)
    face(head, shoulder, eye, black, side)
    face(throat, eye, shoulder, red, side)
    face(shoulder, belly, throat, white, side)
    face(back, hip, shoulder, black, side)
    face(hip, belly, shoulder, white, side)
    face(hip, back, rump, black, side)
    face(rump, hip, belly, plum, side)
    const tip = [-1.04, 0.357, -0.06],
      feather = [-0.62, 0.19, 0.03]
    face(hip, rump, feather, black, side)
    face(rump, [-0.43, 0.039, 0.038], tip, black, side)
    face(hip, tip, feather, black, side)
    face(hip, [-0.39, 0.089, 0.043], tip, red, side)
    const rows = [
      [0.049, 0.128, -0.245, 0.024],
      [0.272, 0.265, -0.198, 0.049],
      [0.51, 0.279, -0.158, 0.04],
      [0.676, 0.17, -0.216, 0.018],
      [0.81, 0.037, -0.268, -0.032],
      [0.97, -0.21, -0.36, -0.065],
      [1.08, -0.489, -0.49, -0.085],
    ]
    let last
    for (const [y, x, end, z] of rows) {
      const row = [0, 0.045, 0.24, 0.86, 1].map((w, i) => [
        x + (end - x) * w,
        y,
        z + (i === 2 ? 0.061 : 0),
      ])
      if (last)
        for (let j = 0; j < 4; j++) {
          const color = j === 0 ? gold : j === 1 ? plum : j === 3 && y < 0.81 ? red : black
          face(last[j], last[j + 1], row[j], color, side, 1)
          face(row[j], last[j + 1], row[j + 1], color, side, 1)
        }
      last = row
    }
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('ink', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute(
    'flight',
    new T.InstancedBufferAttribute(new Float32Array(paths.flatMap((p) => p.slice(0, 4))), 4),
  )
  geo.setAttribute(
    'turn',
    new T.InstancedBufferAttribute(new Float32Array(paths.flatMap((p) => p.slice(4))), 4),
  )
  geo.instanceCount = paths.length
  const flock = wash(
    group,
    pipe,
    atlas,
    'Moonfall • twelve swallows',
    5,
    geo,
    fragment,
    { season },
    vertex,
  )
  return function draw(t, fin) {
    flock.visible = !!fin.confirmed && fin.cuts === rushLimit && t > 0.08 && t < 1.51
    flock.geometry.instanceCount = pipe.reduced ? 4 : paths.length
  }
}
