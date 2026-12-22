// The three dead are puppets. Animate the fingers and the actual knots with
// the same matrices, so even the split second that pulls the axe up reads.
import * as T from 'three'
import { V } from '../mesh'
import { smooth } from '../combat'
import { carver } from './regalia'
import { cluster, thread, porcelain, silk } from './filigree'
import { riseAt, station } from './retainers'

const { sin, cos, PI } = Math
const lengths = [0.94, 1.06, 0.99, 0.77, 0.75]
const links = [0.44, 0.31, 0.25]
const spread = [-0.38, -0.115, 0.2, 0.51, -1.02]
const stride = 16 // palm + three joints per finger
const ivory = [new T.Color(0xfbe5d9), 0]
const ink = [new T.Color(0x270d1d), 0]
const red = [new T.Color(1.38, 0.009, 0.039), 0]

function gauntlet(touch) {
  const b = carver()
  // Narrow wrist, flared knuckles, crimson cords inset in the back of
  // the hand. The fluted cuff frays away before it reaches the forearm.
  b.loft(ivory, [
    [-0.08, 0.32, 0.08, 0, 0.54],
    [0.02, 0.51, 0.134],
    [0.27, 0.48, 0.175],
    [0.54, 0.37, 0.166],
    [0.72, 0.252, 0.145],
    [0.85, 0.23, 0.129],
  ])
  b.loft(
    ink,
    [
      [0.63, 0.3, 0.19],
      [0.74, 0.36, 0.23],
      [1.08, 0.49, 0.33],
      [1.47, 0.63, 0.38],
    ],
    0.06,
  )
  b.loft(red, [
    [0.65, 0.325, 0.218],
    [0.71, 0.354, 0.242],
    [0.735, 0.358, 0.244],
  ])
  for (let i = -1; i <= 1; i += 2) {
    b.seam(
      ink,
      [
        [0, 0.33, 0.19],
        [0.24 * i, 0.44, 0.16],
        [0.29 * i, 0.65, 0.062],
      ],
      0.02,
    )
    b.seam(
      red,
      [
        [0, 0.3, 0.19],
        [0.29 * i, 0.176, 0.146],
        [0.41 * i, 0.023, 0.089],
      ],
      0.018,
    )
    b.leaf(
      red,
      [
        [0.19 * i, 0.69, 0.17],
        [0.28 * i, 1.09, 0.28],
        [0.4 * i, 1.39, 0.32],
      ],
      0.062,
    )
  }
  // A narrow lacquer eye in a setting of overlapping silk petals.
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    const x = cos(a),
      y = sin(a)
    b.leaf(
      j % 2 ? ink : red,
      [
        [0, 0.33, 0.2],
        [0.19 * x - 0.07 * y, 0.33 + 0.19 * y + 0.07 * x, 0.22],
        [0.31 * x, 0.33 + 0.28 * y, 0.159],
      ],
      0.076,
      [-y, x, 0],
    )
  }
  b.stud(ink, 0, 0.33, 0.21, 0.199, 0.122, 0.062)
  b.stud(red, 0, 0.33, 0.26, 0.092, 0.094, 0.04)
  b.stud(ivory, 0, 0.33, 0.3, 0.021, 0.08, 0.012)
  for (let j = 0; j < 5; j++) {
    for (let k = 0; k < 3; k++) {
      const l = lengths[j] * links[k]
      const r = (j === 4 ? 0.115 : j === 3 ? 0.082 : 0.095) * (1 - 0.12 * k)
      b.bind(1 + 3 * j + k)
      b.stud(ink, 0, 0, 0, r)
      b.loft(
        ivory,
        [
          [-l + 0.01, r * 0.62, r * 0.67],
          [-l + 0.047, r * 0.88, r * 0.87],
          [-l * 0.48, r * 0.71, r * 0.71],
          [-0.049, r, r],
          [-0.018, r * 0.77, r * 0.78],
        ],
        0,
        touch ? 6 : 9,
      )
      if (k === 2) {
        b.loft(
          red,
          [
            [-l + 0.024, r * 0.95, r],
            [-l + 0.093, r, r],
          ],
          0,
          9,
        )
        b.leaf(
          ink,
          [
            [0, -l + 0.089, r],
            [0, -l - 0.049, r],
            [0, -l - 0.161, -0.04],
          ],
          r * 0.95,
        )
      }
    }
  }
  return b.finish()
}

const rig = `
 attribute float joint;
 attribute vec3 color;
 uniform mat4 pose[${stride * 3}];
 varying vec3 enamelColor,N,hand;
 vec3 deform(vec3 p){
   mat4 bone=pose[int(phase.y)*${stride}+int(joint)];
   hand=(bone*vec4(p,1.)).xyz;
   N=normalMatrix*mat3(instanceMatrix)*mat3(bone)*normal;
   enamelColor=color;
   return hand;
 }`
const glaze = `
 varying vec3 enamelColor,N,hand;
 void main(){
   float d=gap();
   if(d<=0. || view.z>-.25)discard;
   float n=noise(hand.xy*.63+.14*hand.z+vec2(phase.y,-.07*clock));
   float edge=phase.x-hand.y+.46*(n-.5);
   if(edge<0.)discard;
   vec3 face=normalize(N+vec3(.00001));
   vec3 V=normalize(-view+vec3(.00001));
   if(dot(face,V)<0.)face=-face;
   float rim=1.-min(1.,dot(face,V));
   float light=dot(face,vec3(-.48,.67,.54));
   float brush=.65*smoothstep(.24,.4,light+n*.1)+.35*smoothstep(.53,.79,light);
   float sheen=smoothstep(.921,.997,dot(face,vec3(-.24,.34,.91)));
   float shine=1.-smoothstep(.0,.095,edge);
   vec3 c=enamelColor*mix(vec3(.32,.16,.18),vec3(1.03,.99,.93),brush);
   c+=vec3(1.4,.11,.15)*rim*rim+.45*sheen*vec3(1.1,.92,.88);
   c+=metal(3.)*(shine*.72+.37*(1.-smoothstep(.0,.15,d)));
   // Looking through a wrist from behind the formation, keep the hero
   // readable from head to toe. The far side keeps its enamel highlights.
   float front=smoothstep(.5,2.75,view.z-heroView.z);
   float sight=clearSight();
   float alpha=smoothstep(.0,.07,d)*smoothstep(.71,2.9,-view.z)*sight;
   alpha*=mix(1.,.48*sight*sight,front);
   alpha*=phase.z*(1.-smoothstep(.74,1.36,hand.y+.39*(.5-n)));
   if(alpha<.02)discard;
   gl_FragColor=vec4(min(c,vec3(5.)),alpha);
 }`

// Sample this same origin at the instant of release for the falling petals.
// Swing the third arm out as the axe rises, clear of the other sleeve.
export function wristAt(a, i, t, at, origin, quiet) {
  station(a, i, t, at)
  const d = t - a.beats[i]
  at.side = (i === 1 ? 1 : -1) * a.sign
  at.rise = smooth(-0.105, 0.32, t - riseAt[i])
  at.tug = smooth(-0.51, -0.237, d) - smooth(-0.154, -0.012, d)
  at.snap = smooth(0, 0.21, d)
  at.sway = quiet ? 0.23 : 1
  const { side, rise, tug, snap, sway } = at
  const pull = i === 2 ? smooth(-0.71, -0.35, d) : 0
  // Near the rail the graves are shifted inward. Lower the wrists when
  // that puts them high in the frame. Use the original sightline so a
  // camera orbit cannot drag the hands away from their strings.
  const depth = (a.bait.x - at.x) * sin(a.view) + (a.bait.z - at.z) * cos(a.view)
  at.far = smooth(3.86, 7.28, depth)
  const spread = i === 2 ? 0.66 - 0.53 * at.far : 0.73 + 0.66 * at.far
  const x = side * (spread + 0.18 * tug + 1.16 * pull + 0.28 * snap * sway)
  origin.set(
    at.x + cos(a.view) * x - 0.31 * sin(a.view),
    (i === 2 ? 2.77 : 3.02) -
      0.72 * at.far +
      0.22 * tug +
      0.17 * pull -
      0.49 * (1 - rise) +
      sway * (0.055 * sin(5 * (t - riseAt[i])) + 0.48 * snap),
    at.z - sin(a.view) * x - 0.31 * cos(a.view),
  )
}

export function puppetHands(root, u, pen, knots, touch) {
  const pose = Array.from({ length: stride * 3 }, () => new T.Matrix4())
  const hands = cluster(
    root,
    'Three Before Me · puppeteers',
    gauntlet(touch),
    { ...u, pose: { value: pose } },
    rig,
    glaze,
    3,
    4,
  )
  // Self-occlude the fingers in the VFX target only, after opaque depth.
  hands.mesh.material.depthWrite = hands.mesh.material.depthTest = true
  const { stroke, star } = pen
  const A = new V(),
    B = new V(),
    C = new V(),
    D = new V(),
    origin = new V()
  const joint = new T.Object3D()
  const at = {}
  function finger(base, j, curl, splay) {
    const thumb = j === 4
    const x = thumb ? -0.407 : (j - 1.5) * 0.248
    let parent = pose[base]
    for (let k = 0; k < 3; k++) {
      const m = pose[base + 1 + 3 * j + k]
      if (k) joint.position.set(0, -lengths[j] * links[k - 1], 0)
      else joint.position.set(x, thumb ? 0.36 : 0.04 * x * x, thumb ? -0.031 : 0)
      const bend = k === 0 ? -0.37 + 0.28 * curl : k === 1 ? 0.34 + curl * 0.65 : 0.21 + curl * 0.53
      joint.rotation.set(
        thumb ? 0.3 + 0.13 * curl : bend,
        0,
        k ? (thumb ? 0.45 : 0) : spread[j] * splay,
        'ZXY',
      )
      joint.updateMatrix()
      m.multiplyMatrices(parent, joint.matrix)
      parent = m
    }
    A.set(0, -lengths[j] * links[2] + 0.047, 0).applyMatrix4(parent)
  }
  function lift(a, i, quiet) {
    const t = a.t,
      age = t - riseAt[i],
      d = t - a.beats[i]
    if (age < -0.105 || d >= 0.21) return
    wristAt(a, i, t, at, origin, quiet)
    const { rise, tug, snap, side, sway } = at
    const fade = smooth(-0.106, 0.094, age) * (1 - smooth(0.027, 0.21, d))
    const base = i * stride
    const scale = (i === 2 ? 0.73 : 0.88) * (1 - 0.14 * at.far)
    const reveal = 1.25 - 2.93 * (1 - rise + snap)
    const yaw = a.view - side * (0.38 + 0.24 * tug)
    const roll = side * (-0.45 - 0.16 * tug + 0.11 * sin(4 * age) * sway)
    const world = hands.place(origin, scale, -0.15 + 0.27 * tug, yaw, roll, reveal, i, fade)
    if (!world) return
    pose[base].makeScale(side, 1, 1)
    for (let j = 0; j < 5; j++) {
      const curl =
        0.24 +
        0.25 * sin(3.71 * age + 1.39 * j) * sway +
        (j === i ? 0.19 : 0.98) * tug +
        0.51 * (1 - rise)
      finger(base, j, curl, 1.16 - 0.43 * tug + 0.15 * snap)
      if (j === 2 || j === 4 || age < 0.044) continue
      const k = j === 3 ? 2 : j
      A.applyMatrix4(world)
      D.copy(knots[i][side < 0 ? 2 - k : k])
      const tether = smooth(0.055, 0.249, age) * (1 - smooth(0, 0.134, d))
      const bow = (0.035 + 0.19 * (1 - tug) + 0.54 * snap) * side
      B.lerpVectors(A, D, 0.32)
      C.lerpVectors(A, D, 0.74)
      B.x += cos(a.view) * bow
      B.z -= sin(a.view) * bow
      C.y -= 0.11 * (1 - tug)
      stroke(
        A,
        B,
        C,
        D,
        touch ? 0.041 : 0.03,
        thread,
        tether,
        1.4 * smooth(-0.46, -0.096, d),
        0,
        1 - snap,
      )
      star(A, 0.121, 0.117, porcelain, tether * (0.41 + 0.59 * tug))
    }
    // The cuff is the last piece to materialise. Only then can the
    // silk unfurl from it. On release the loose ends peel off first.
    const unfurl = smooth(0.19, 0.46, age)
    if (!unfurl) return
    for (let j = 0; j < (touch || quiet ? 2 : 3); j++) {
      const v = j * 0.5,
        flick = sway * 0.25 * sin(4.3 * t + j * 2.1)
      A.set(side * (0.21 - 0.43 * v), 0.72, 0.08).applyMatrix4(world)
      B.set(side * (0.63 + 0.46 * v), 1.68 + flick, -0.42).applyMatrix4(world)
      C.set(side * (1.17 + v), -0.5 + v + flick, -0.74).applyMatrix4(world)
      D.set(side * (1.36 + 1.27 * v), -0.14 + 0.93 * v + flick, -1.21).applyMatrix4(world)
      stroke(
        A,
        B,
        C,
        D,
        j === 1 ? 0.293 : 0.14,
        silk,
        fade * unfurl,
        j === 1 ? 0.71 : 0.33,
        0,
        unfurl,
        smooth(0, 0.144, d),
      )
    }
  }
  return (a, quiet) => {
    hands.begin()
    if (a?.id === 'retainers') for (let i = 0; i < 3; i++) lift(a, i, quiet)
    hands.finish()
  }
}
