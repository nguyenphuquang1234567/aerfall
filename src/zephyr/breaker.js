// The sword drives water into the target. The split at the chest and
// the two low sheets at the feet share their trajectories with the spray.
import * as T from 'three'
import { V, rng } from '../mesh.js'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

const vertex = /*glsl*/ `
attribute vec3 flow;
varying vec3 state;
varying vec2 st;
varying vec3 posVS;
void main(){
  st=uv;
  state=flow;
  posVS=(modelViewMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`

const fragment = /*glsl*/ `
uniform sampler2D plate;
uniform vec3 heroView;
varying vec3 state;
varying vec3 posVS;
void main(){
  float u=st.x, v=st.y, age=state.x;
  // Follow the accelerating streaks from the compressed root. Pockets
  // of air open between the faster fingers, leaving a rim of white water.
  vec2 q=vec2(u-.61*age,1.59*v+state.y);
  vec2 swirl=texture2D(atlas,q*vec2(.7,.96)).ba-.5;
  vec2 curl=texture2D(atlas,q*vec2(.96,1.66)+.17*swirl).rg-.5;
  vec2 ridge=texture2D(atlas,q*vec2(1.05,4.78)+.29*curl+.14*swirl).rg-.5;
  vec2 grit=texture2D(atlas,q*vec2(4.73,9.61)+.23*ridge+.16*curl).rg-.5;
  float comb=.62*ridge.r+.33*ridge.g+.39*curl.r+.22*grit.g;
  float froth=.56*grit.r+.42*ridge.g+.42*curl.g+.18*swirl.x;
  float edge=2.*abs(v-.5);
  vec2 cells=texture2D(atlas,q*vec2(2.7,3.48)+.18*swirl+.33*ridge).rg-.5;
  float reach=u-.79+.31*curl.x+.38*comb+.38*cells.x+.26*grit.x+.18*edge*edge;
  float air=.24*comb+.67*froth+.43*cells.y-.38+.31*u;
  float split=max(reach,air)+.71*smoothstep(.31,.98,age);
  float lace=1.-smoothstep(.003,.045,abs(split));
  float skin=1.-smoothstep(-.035,.036,split);
  float bubbles=exp(-37.*abs(froth+.07*comb-.08));
  float foam=smoothstep(.48,.96,u+.55*froth+.12*grit.g);
  float vein=exp(-24.*abs(comb+.11*grit.r-.12));
  vec3 n=cross(dFdx(posVS),dFdy(posVS));
  n/=max(.0000001,length(n));
  vec2 slope=.46*n.xy+.51*curl+.29*ridge+.21*swirl;
  vec2 at=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec3 scene=texture2D(plate,clamp(at+.105*slope,.002,.998)).rgb;
  float sky=smoothstep(-.34,.59,dot(slope,vec2(.38,1.))+.37*comb);
  float glint=exp(-24.*abs(slope.y+.38*slope.x-.17));
  vec3 deep=vec3(.003,.016,.107)+min(scene,vec3(1.2))*vec3(.25,.38,.63);
  vec3 blue=mix(vec3(.001,.065,.42),vec3(.005,.58,1.02),sky);
  vec3 col=mix(deep,blue,smoothstep(-.31,.37,comb+.13*sky));
  col+=vec3(.08,.59,1.19)*(.6*vein+.38*glint+.16*bubbles);
  col+=vec3(.49,.34,.88)*sky*smoothstep(.31,.88,u)*(.39+.53*ridge.g);
  col*=.58+.37*sky+.24*ridge.r;
  col+=vec3(.72,1.22,1.53)*(.61*lace+foam*(.16+.78*bubbles+.31*sky)+.21*glint);
  col+=vec3(.48,.69,.82)*vein*sky;
  float alpha=(skin*(.68+.14*sky)+lace*.57)*state.z;
  alpha*=smoothstep(.0,.12,u)*(1.-smoothstep(.91,1.,u))*(1.-smoothstep(.74,1.,edge));
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  alpha*=1.-.89*(1.-smoothstep(.23,.75,length(gap*vec2(1.,.67))))*smoothstep(-.12,.24,posVS.z-heroView.z);
  paint(col,alpha,.034);
}`

// Velocity in metres per effect frame. The downstroke throws a taller
// cleft. The backhand loads the opposite side and throws water farther.
function launch(out, v, sheet, back) {
  const sign = sheet % 2 ? 1 : -1
  const low = sheet >= 2
  const k = 2.71 * sheet + (back ? 4.03 : 0)
  const chop = Math.sin(21 * v + k) + 0.53 * Math.sin(47 * v - 3 * k) + 0.33 * Math.sin(99 * v + k)
  const finger = Math.max(0, Math.sin(32 * v - k) + 0.36 * Math.sin(77 * v + k))
  const weight = 0.87 + 0.041 * chop + 0.051 * finger + 0.078 * Math.sin(12 * v + k)
  const dominant = sign === (back ? 1 : -1)
  if (low) {
    return out.set(
      sign * (0.34 + 0.16 * Math.sin(Math.PI * v)) * weight * (back ? 1.26 : 1),
      (0.125 + 0.17 * v + 0.017 * chop) * weight,
      0.64 * v - 0.26 + 0.035 * chop,
    )
  }
  const cross = back ? 0.12 : -0.034
  return out.set(
    sign * (0.039 + (back ? 0.47 : 0.37) * v + 0.008 * chop) * weight + cross,
    (0.566 - 0.21 * v * v) * weight * (dominant ? 1 : 0.84) * (back ? 0.94 : 1),
    0.25 - 0.29 * v + 0.045 * Math.sin(12 * v + k) + 0.018 * chop,
  )
}

export function impactSplash(root, pipe, foam) {
  const cols = pipe.touch ? 48 : 92
  const rows = pipe.touch ? 10 : 17
  const count = (cols + 1) * (rows + 1) * 4
  const geo = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(3 * count), 3).setUsage(T.DynamicDrawUsage)
  const flow = new T.BufferAttribute(new Float32Array(3 * count), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(2 * count), 2)
  const idx = []
  for (let i = 0; i < count; i++) {
    const col = Math.floor(i / (rows + 1)) % (cols + 1)
    const row = i % (rows + 1)
    uv.setXY(i, row / rows, col / cols)
    if (col && row) idx.push(i - rows - 2, i - 1, i, i - rows - 2, i, i - rows - 1)
  }
  geo.setAttribute('position', position)
  geo.setAttribute('flow', flow)
  geo.setAttribute('uv', uv)
  geo.setIndex(idx)
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Impact splash',
    49,
    geo,
    fragment,
    { plate: pipe.sceneColor },
    vertex,
  )
  const velocity = new V(),
    p = new V(),
    delta = new V()
  const random = rng(38714)
  const seed = Float32Array.from({ length: 8192 }, random)
  function sheets(at, forward, side, age, back, power) {
    if (age <= 0 || age >= 35) return
    const strength = s(0, 2, age) * (1 - s(16, 35, age)) * power
    let j = 0
    for (let sheet = 0; sheet < 4; sheet++) {
      const low = sheet >= 2
      const sign = sheet % 2 ? 1 : -1
      const key = 0.23 * sheet + (back ? 0.61 : 0)
      for (let c = 0; c <= cols; c++) {
        const v = c / cols
        launch(velocity, v, sheet, back)
        const fold = Math.sin(19 * v + 27 * key)
        const delay = (low ? 1.6 : 0) + 0.57 * (1 + fold)
        const time = Math.max(0, age - delay)
        // The back of the sheet is fed for a few more frames. After
        // separation both ends travel ballistically into the floor.
        const feed = (low ? 11 : 15) + 2.3 * fold
        for (let r = 0; r <= rows; r++, j++) {
          const u = r / rows
          const t = time - Math.min(feed, time) * (1 - u) * (1 - 0.35 * u)
          const dist = t / (1 + 0.042 * t)
          const bend = Math.sin(Math.PI * u) * Math.min(1, time * 0.16)
          const rake = 0.54 + 0.53 * s(0, 13, t)
          const x =
            sign * (0.11 + 0.23 * v) + velocity.x * dist * (low ? 1 : rake) + sign * 0.17 * fold * bend
          const z = -0.43 + velocity.z * dist + (0.23 * fold - 0.54) * bend
          const y =
            (low ? 0.14 : 1.01 - 0.44 * v) +
            (velocity.y * (0.85 + 0.15 * u) - 0.021 * t) * t +
            0.12 * bend * fold
          position.setXYZ(
            j,
            at.x + side.x * x + forward.x * z,
            at.y - 1.03 + Math.max(0, y),
            at.z + side.z * x + forward.z * z,
          )
          flow.setXYZ(j, age / 35, key, strength * s(0, 0.22, y) * s(0, 1.8, time))
        }
      }
    }
    mesh.visible = true
  }

  // Each patch sheds a smaller droplet along its line of travel.
  // Match the existing fan, jet, mist and torn sheet styles in spray.js.
  const patches = [
    { mode: 5, stretch: 0.53, scale: 2.1 },
    { mode: 3, stretch: 0.53, scale: 1 },
    { mode: 1, stretch: 0.24, scale: 3.3 },
    { mode: 4, stretch: 0.35, scale: 1 },
    { mode: 4, stretch: 0.35, scale: 1 },
  ]
  function scatter(at, forward, side, age, back, power) {
    if (age <= 0 || age >= 52) return
    const n = pipe.touch ? 182 : 524
    for (let i = 0; i < n; i++) {
      const k = (i * 13 + (back ? 1207 : 0)) % 8179
      const sheet = i % 4
      const low = sheet >= 2
      const v = seed[k]
      const t = age - (low ? 1.4 : 0) - 11 * seed[k + 1] ** 2
      if (t <= 0) continue
      launch(velocity, v, sheet, back)
      const fine = i % 3 !== 0
      const speed = 0.56 + 0.79 * seed[k + 2]
      const vx = velocity.x * speed + 0.17 * (seed[k + 3] - 0.5)
      const vz = velocity.z * speed + 0.34 * (seed[k + 4] - 0.5)
      const vy = velocity.y * (0.44 + 0.61 * seed[k + 5]) + 0.072 * seed[k + 6]
      const drag = 1 / (1 + 0.045 * t)
      const y = (low ? 0.19 : 0.88 - 0.53 * v) + t * (vy - 0.021 * t)
      if (y <= 0) continue
      const light = s(0, 1.9, t) * (1 - s(17, 38, t)) * s(0, 0.2, y) * power
      p.copy(at)
        .addScaledVector(side, vx * t * drag)
        .addScaledVector(forward, vz * t * drag - 0.15)
      p.y += y - 1.03
      delta
        .copy(side)
        .multiplyScalar(vx * drag * drag)
        .addScaledVector(forward, vz * drag * drag)
      delta.y = vy - 0.042 * t
      const radius = 0.006 + 0.026 * seed[k + 7] ** 3
      if (fine) {
        delta.multiplyScalar(0.02 + 0.11 * seed[k + 8])
        foam.add(p, delta, radius, light, 2, seed[k + 9])
      } else {
        const patch = patches[i % patches.length]
        delta.multiplyScalar(patch.stretch)
        foam.add(p, delta, (0.025 + 0.095 * seed[k + 10]) * patch.scale, light, patch.mode, seed[k + 9])
        p.addScaledVector(delta, 0.58)
        delta.multiplyScalar(0.15)
        foam.add(p, delta, radius * 1.52, light, 2, seed[k + 11])
      }
    }
  }
  return {
    strike(at, forward, side, age, back, quiet) {
      const power = quiet ? 0.79 : 1
      sheets(at, forward, side, age, back, power)
      scatter(at, forward, side, age, back, power)
    },
    clear() {
      mesh.visible = false
    },
    draw() {
      if (mesh.visible) position.needsUpdate = flow.needsUpdate = true
    },
  }
}
