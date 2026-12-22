import { arcHeight, footwork, landing, posePlayer } from './motion.js'
import { makeGrip, rollKeys } from './grip'
import { portrait } from './portrait'
import * as T from 'three'
import { V, mesh, paint, surface, TAU } from '../mesh'
import { clamp, smooth, turn } from '../combat'
const { sin, cos, exp, abs, sqrt, max } = Math
// The leaf, ribs and bindings fold together in polar coordinates about a brass pin.
function foldingFan(parent, side) {
  const root = new T.Group()
  parent.add(root)
  root.scale.setScalar(0.83)
  const open = { value: 1 },
    energy = { value: 0 }
  const silk = mesh(
    surface(128, 18, (u, v, i) => {
      const r = 0.025 + v * (0.625 + 0.021 * cos(TAU * u * 8))
      return [r, (i % 8 === 4 ? 1 : 0) * 0.013, u]
    }),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { open, energy },
      vertexShader: `varying vec2 st;varying float fold;uniform float open;
   void main(){
     float a=(uv.x-.5)*(.13+2.48*open);
     fold=1.-abs(fract(uv.x*16.)*2.-1.);
     st=uv;
     vec3 p=vec3(sin(a)*position.x,cos(a)*position.x,fold*.026*(.8+.2*open));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
      fragmentShader: `varying vec2 st;varying float fold;uniform float energy;
    float line(float x,float w){return 1.-smoothstep(w,w+max(fwidth(x),.001),abs(x));}
    void main(){
      float u=st.x,v=st.y;
      float rib=abs(fract(16.*u+.5)-.5)*max(.15,v);
      float edge=min(u,1.-u);
      if(v<.43&&rib>.035&&edge>.012)discard;
      float t=u*25.13274;
      vec2 d=vec2((u-.5)*2.1,v-.68);
      float flower=length(d)-.114-.027*cos(8.*atan(d.y,d.x+.00001));
      float heart=length(d)-.047;
      float weave=max(max(line(v-.83-.04*cos(t),.004),line(v-.495+.026*cos(t),.006)),line(v-.94,.008));
      for(int j=0;j<3;j++){
        vec2 motif=vec2((fract(u*4.+.5)-.5)*2.35,v-.645+float(j)*.023);
        weave=max(weave,line(length(motif)-.125-.054*cos(5.*atan(motif.x,motif.y+.0001)),.005));
      }
      float gilt=max(max(line(flower,.006),line(heart,.008)),max(weave,max(line(rib,.009),line(edge,.005))));
      vec3 paper=mix(vec3(.013,.048,.082),vec3(.022,.27,.27),smoothstep(.43,.88,v));
      if(v>.84+.04*cos(t)||flower<0.)paper=vec3(.65,.027,.052);
      if(v<.43)paper=vec3(.18,.055,.022);
      vec3 col=mix(paper,vec3(1.42,.83,.265)*(1.+energy),gilt);
      gl_FragColor=vec4(col*(.72+.34*fold+.16*sin(t*4.)),1.);
    }`,
    }),
    root,
  )
  silk.frustumCulled = false
  const gold = new T.MeshStandardMaterial({
    color: 0xffc969,
    roughness: 0.3,
    metalness: 0.34,
    emissive: 0x602907,
  })
  mesh(
    new T.LatheGeometry(
      [
        [0.002, -0.14],
        [0.018, -0.133],
        [0.014, -0.121],
        [0.013, 0],
        [0.029, 0.038],
        [0.011, 0.074],
        [0.001, 0.082],
      ].map((x) => new T.Vector2(...x)),
      12,
    ),
    gold,
    root,
  )
  const pendant = mesh(
    surface(18, 12, (u, v) => {
      const r = 0.003 + 0.018 * smooth(0.51, 0.68, u) * (0.86 + 0.14 * cos(v * TAU * 6))
      return [r * cos(v * TAU), -0.32 * u, r * sin(v * TAU)]
    }),
    new T.MeshStandardMaterial({ color: 0xb41736, side: T.DoubleSide }),
    parent,
  )
  // UV (0.5, 1) is the outermost point on the middle rib.
  const rimRadius = silk.geometry.attributes.position.getX(64 * 19 + 18) * root.scale.y
  const socket = new V(),
    pin = new V()
  root.name = side === 1 ? 'LeftFan' : 'RightFan'
  return {
    socket,
    pin,
    pose(p, rotation, width, power, t) {
      root.position.copy(p)
      pin.copy(p)
      root.quaternion.copy(rotation)
      open.value = width
      energy.value = power
      pendant.position.set(0, -0.113, 0).applyQuaternion(root.quaternion).add(p)
      pendant.rotation.set(
        0.19 * sin(t * 4 + side) + power * 0.62,
        0,
        side * (0.15 + 0.18 * sin(t * 3.3) - 0.65 * power),
      )
      socket.set(0, rimRadius, 0).applyQuaternion(root.quaternion).add(p)
    },
  }
}
// Arm directions in the torso frame, fan sweep, pitch, roll and aperture.
// Signed horizontal directions are mirrored on the opposite arm.
const low = [0.52, -1, 0.22, 0.8, -0.6, 0.45, 2, 0.12, -0.25, 0.28],
  poise = [0.67, -0.85, 0.25, 0.42, 0.41, 1, 1.04, 0.17, 0.17, 0.98],
  mask = [0.28, -0.75, 0.62, -0.8, 0.81, 0.48, -0.25, 0.24, 0.03, 1],
  draw = [0.49, -0.14, 0.91, -1, 0.35, 0.21, -0.7, 0.13, -0.3, 0.19],
  lifted = [0.65, 0.76, 0.14, 0.29, 1, 0.42, 0.41, 0.04, 0.39, 1],
  sky = [0.39, 0.89, 0.26, -0.16, 1, 0.06, -0.24, 0.14, 0.11, 0.86],
  spread = [1, 0.08, -0.32, 1, 0.22, 0.37, 1.45, 0.25, 0.22, 1],
  whip = [0.45, -0.28, 1, -0.64, 0.07, 1, -0.83, 1.31, 0.06, 0.93],
  snap = [0.7, -0.55, 0.86, -0.16, -0.86, 1, 2.7, 0.85, -0.06, 0.33],
  prayer = [0.32, -0.84, 0.65, -0.69, 0.89, 0.34, -0.13, 0.18, 0.08, 0.05]
const stance = (h, y, b, z, L, R) => rollKeys([h, y, b, z, ...L, ...R])
const rest = stance(0.043, -0.23, -0.04, 0.035, low, poise),
  show = stance(
    0.045,
    -0.32,
    -0.04,
    0.035,
    [0.47, -1, 0.2, 0.6, -0.54, 0.67, 1.72, 0.48, 0.13, 0.52],
    [0.33, -0.69, 0.68, 0.13, 0.66, 1, 1.31, 0.03, 0.06, 0.91],
  ),
  veil = stance(0.05, -0.26, -0.05, 0.03, low, mask),
  flare = stance(0.044, 0.18, -0.12, -0.02, spread, lifted),
  bow = stance(0.195, 0.21, 0.32, 0.14, snap, low),
  up = stance(0.033, 0, -0.19, 0, sky, sky),
  cross = stance(0.099, 0, 0.115, 0, draw, draw),
  brace = stance(0.179, -0.15, 0.29, -0.06, snap, snap),
  ready = stance(0.092, 0.26, 0.05, -0.095, prayer, low),
  dip = stance(0.223, -0.52, 0.31, -0.17, low, draw)
// A bound fan serves as a baton. The opposite hand shapes the dynamics.
const cueUp = [0.79, 0.14, 0.31, 0.41, 0.99, 0.58, 0.39, 0.2, 0.11, 0.024],
  point = [0.87, -0.13, 0.58, 0.86, -0.28, 0.8, 1.55, 0.16, 0.05, 0.028],
  cut = [0.84, -0.28, 0.69, 0.23, -0.67, 1.03, 2.22, 0.47, 0.05, 0.031],
  handOnHeart = [0.44, -0.78, 0.6, -0.77, 0.52, 0.35, -0.57, 0.17, -0.09, 0.063],
  silkWide = [1, 0.25, -0.22, 1, 0.44, 0.23, 1.03, 0.14, 0.19, 0.99],
  farewell = [0.84, -0.36, -0.55, 0.61, -0.76, 0.19, 2.23, 0.25, -0.11, 0.079],
  still = stance(0.052, -0.081, -0.09, 0, cueUp, cueUp)
const choreography = {
  // Fold both fans against the sternum, throw them apart, then clap the ribs together.
  cadence: [
    [0, rest],
    [0.43, stance(0.105, -0.39, 0.08, -0.06, poise, draw)],
    [1.02, stance(0.19, -0.15, 0.24, 0.03, prayer, prayer)],
    [1.24, stance(0.055, 0.18, -0.07, 0.08, spread, spread)],
    [1.46, stance(0.064, 0.34, -0.105, 0.12, lifted, spread)],
    [2.05, stance(0.09, 0.49, 0.03, 0.13, lifted, poise)],
    [2.34, stance(0.2, -0.18, 0.35, -0.06, whip, whip)],
    [2.66, stance(0.19, -0.29, 0.28, -0.09, draw, prayer)],
    [3.28, rest],
  ],
  requiem: [
    [0, rest],
    [0.56, stance(0.21, 0.04, 0.24, 0, prayer, prayer)],
    [1.37, stance(0.04, -0.29, -0.09, -0.1, sky, poise)],
    [2.25, stance(0.032, -0.56, -0.17, -0.14, sky, lifted)],
    [2.55, stance(0.12, 0.33, 0.23, 0.08, whip, spread)],
    [2.88, stance(0.14, 0.53, 0.27, 0.1, snap, poise)],
    [3.76, stance(0.04, 0.28, -0.13, 0.1, poise, sky)],
    [4.21, stance(0.04, 0.58, -0.18, 0.16, lifted, sky)],
    [4.51, stance(0.13, -0.31, 0.21, -0.05, spread, whip)],
    [4.85, stance(0.17, -0.54, 0.24, -0.11, poise, snap)],
    [5.61, stance(0.049, -0.09, -0.12, 0, spread, spread)],
    [6.09, up],
    [6.23, stance(0.04, 0, -0.21, 0, lifted, lifted)],
    [6.46, brace],
    [6.61, stance(0.245, 0.16, 0.46, 0.083, low, snap)],
    [7.36, veil],
    [8, rest],
  ],
  reprise: [
    [0, rest],
    [0.49, stance(0.152, -0.87, 0.17, -0.13, draw, spread)],
    [0.73, stance(0.19, -0.95, 0.23, -0.12, draw, lifted)],
    [0.95, stance(0.12, 0.86, 0.17, 0.1, spread, whip)],
    [1.23, stance(0.13, 0.96, 0.16, 0.15, lifted, draw)],
    [1.38, stance(0.19, 1.07, 0.23, 0.16, spread, draw)],
    [1.64, stance(0.14, -0.91, 0.29, -0.11, whip, spread)],
    [1.88, dip],
    [2.49, rest],
  ],
  strings: [
    [0, rest],
    [0.64, cross],
    [0.99, stance(0.14, 0.06, 0.19, 0, prayer, prayer)],
    [1.23, flare],
    [1.54, stance(0.052, 0.64, -0.12, 0.11, lifted, spread)],
    [1.86, stance(0.09, 0.72, -0.18, 0.03, sky, low)],
    [2.15, stance(0.165, -0.41, 0.26, -0.1, snap, lifted)],
    [2.4, dip],
    [3.12, rest],
  ],
  keys: [
    [0, rest],
    [0.76, flare],
    [1.03, stance(0.051, 0.39, -0.11, 0.14, draw, sky)],
    [1.2, stance(0.136, 0.55, 0.27, 0.07, lifted, snap)],
    [1.62, stance(0.046, -0.32, -0.14, -0.13, sky, prayer)],
    [1.85, stance(0.127, -0.47, 0.28, -0.08, snap, lifted)],
    [2.29, up],
    [2.5, brace],
    [2.76, bow],
    [3.37, rest],
  ],
  surge: [
    [0, rest],
    [0.54, dip],
    [0.86, cross],
    [1.08, stance(0.223, 0.18, 0.29, 0.04, draw, draw)],
    [1.32, stance(0.04, 0, -0.17, 0.02, spread, spread)],
    [1.62, up],
    [2.26, flare],
    [2.98, ready],
    [3.78, rest],
  ],
  cathedral: [
    [0, rest],
    [0.7, ready],
    [1.42, stance(0.066, 0.04, -0.08, 0, prayer, prayer)],
    [2.31, up],
    [2.65, stance(0.194, 0.61, 0.32, 0.09, lifted, snap)],
    [3.18, ready],
    [3.74, stance(0.054, -0.43, -0.12, -0.06, sky, draw)],
    [4.01, stance(0.192, -0.6, 0.36, -0.09, snap, lifted)],
    [4.47, cross],
    [5.08, up],
    [5.39, brace],
    [5.71, bow],
    [6.97, rest],
  ],
  lastBow: [
    [0, rest],
    [0.29, stance(0.084, -0.29, 0.026, -0.068, low, poise)],
    [0.64, veil],
    [0.754, veil],
    [0.943, stance(0.097, -0.18, 0.024, -0.031, prayer, handOnHeart)],
    [1.17, stance(0.159, -0.031, 0.144, 0.012, draw, handOnHeart)],
    [1.55, stance(0.054, 0.12, -0.135, 0.017, silkWide, cueUp)],
    [2.02, stance(0.031, 0.26, -0.189, 0.04, spread, sky)],
    [2.49, stance(0.079, -0.123, -0.085, 0.06, poise, cueUp)],
    [2.71, stance(0.132, -0.424, 0.159, 0.132, prayer, point)],
    [3.18, stance(0.095, -0.673, 0.028, 0.143, draw, point)],
    [3.63, stance(0.056, -0.52, -0.185, 0.175, draw, cueUp)],
    [3.91, stance(0.184, 0.246, 0.257, -0.05, spread, cut)],
    [4.07, stance(0.199, 0.418, 0.28, -0.111, poise, cut)],
    [4.26, stance(0.124, 0.483, 0.087, -0.142, point, prayer)],
    [4.82, stance(0.084, 0.66, -0.047, -0.146, point, draw)],
    [5.12, stance(0.075, 0.453, -0.21, -0.126, cueUp, draw)],
    [5.415, stance(0.189, -0.26, 0.27, 0.049, cut, spread)],
    [5.59, stance(0.224, -0.407, 0.307, 0.124, cut, poise)],
    [5.91, stance(0.149, -0.18, 0.146, 0.068, handOnHeart, handOnHeart)],
    [6.25, stance(0.103, 0.085, 0.038, 0.034, draw, draw)],
    [6.73, stance(0.029, 0.134, -0.117, 0.036, silkWide, silkWide)],
    [7.08, stance(0.033, 0.049, -0.196, 0.015, lifted, lifted)],
    [7.284, still],
    [7.404, still],
    [7.545, stance(0.174, -0.041, 0.358, 0.02, point, cut)],
    [7.79, stance(0.237, -0.168, 0.804, 0.034, farewell, handOnHeart)],
    [8.16, stance(0.197, -0.193, 0.853, 0.063, farewell, handOnHeart)],
    [8.54, stance(0.171, -0.214, 0.706, 0.045, farewell, handOnHeart)],
    [9.22, stance(0.068, -0.315, 0.045, -0.029, low, prayer)],
    [10, rest],
  ],
  intro: [
    [0, show],
    [1.5, show],
    [2.64, ready],
    [3.11, stance(0.115, 0.17, 0.09, 0, low, prayer)],
    [3.48, veil],
    [3.85, veil],
    [4.47, show],
    [4.89, show],
    [5.57, flare],
    [6.29, stance(0.05, 0, -0.09, 0, spread, spread)],
    [7.42, ready],
    [8.4, rest],
  ],
  leap: [
    [0, rest],
    [0.15, dip],
    [0.43, flare],
    [0.68, stance(0.07, -0.36, 0.12, 0.14, spread, whip)],
    [0.818, brace],
    [0.98, rest],
  ],
  broken: [
    [0, rest],
    [0.16, stance(0.128, 0.33, -0.29, 0.17, spread, low)],
    [0.6, bow],
    [2.32, dip],
    [2.75, rest],
  ],
  fall: [
    [0, rest],
    [0.27, stance(0.08, -0.31, -0.29, 0.07, spread, low)],
    [0.86, stance(0.436, 0.34, 0.42, 0.16, snap, low)],
    [1.3, stance(0.573, 0.17, 0.64, 0.08, prayer, snap)],
    [2.4, stance(0.554, 0.22, 0.76, 0.17, prayer, low)],
  ],
}
export function dancer(scene, model) {
  const root = new T.Group()
  root.name = 'Ilyra'
  scene.add(root)
  root.add(model)
  const ink = paint(model, 1.25),
    bones = {},
    Q = T.Quaternion,
    q = new Q(),
    inv = new Q(),
    body = new Q(),
    e = new T.Euler()
  const dir = new V(),
    hip = new V(),
    knee = new V(),
    ankle = new V(),
    bend = new V(),
    vec = new V()
  model.updateMatrixWorld(true)
  model.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = true
      n.frustumCulled = false
    }
    if (!n.isBone) return
    bones[n.name] = n
    n.rest = n.getWorldQuaternion(new Q())
    n.p = n.getWorldPosition(new V())
  })
  const updateFace = portrait(model, bones.Head, ink)
  const limbs = ['Left', 'Right'].map((s, i) => {
    const joint = (k) => bones[s + k],
      ankle = i ? joint('Foot') : bones.Bone_008
    const joints = [
      joint('UpLeg'),
      joint('Leg'),
      ankle,
      joint('Arm'),
      joint('ForeArm'),
      joint('Hand'),
      joint('HandMiddle1'),
    ]
    for (const [n, b] of [
      [0, 1],
      [1, 2],
      [3, 4],
      [4, 5],
      [5, 6],
    ]) {
      const j = joints[n]
      j.axis = joints[b].p.clone().sub(j.p)
      j.len = j.axis.length()
      j.axis.normalize()
    }
    return {
      joints,
      grip: makeGrip(root, i ? -1 : 1),
      fan: foldingFan(root, i ? -1 : 1),
      s: i ? -1 : 1,
      yaw: 0,
    }
  })
  const set = (n, r) => {
    n.quaternion.copy(n.parent.getWorldQuaternion(inv).invert().multiply(r))
    n.updateWorldMatrix(false, false)
  }
  const orient = (n, x, y, z) => set(n, q.setFromEuler(e.set(x, y, z, 'YXZ')).multiply(n.rest))
  const aim = (n, d) => set(n, q.setFromUnitVectors(n.axis, d.normalize()).multiply(n.rest))
  const upAxis = new V(0, 1, 0)
  const landMotion = landing()
  const play = posePlayer(choreography, rest, show, [4, 7, 14, 17], 0.16)
  const pivot = footwork(limbs, { threshold: 0.29, duration: 0.24, height: 0.065, shift: 0.024 })
  let previous,
    previousClock = 0,
    sway = 1
  return {
    root,
    limbs,
    update(f, reverse) {
      root.visible = !reverse
      root.rotation.y = 0
      root.position.y = 0
      root.updateMatrixWorld(true)
      const flight = f.flightPlan,
        a = f.cast,
        id =
          f.state === 'intro'
            ? 'intro'
            : f.state === 'won'
              ? 'fall'
              : flight
                ? 'leap'
                : f.open
                  ? 'broken'
                  : a?.id
      const time = f.clock,
        t = flight?.t ?? a?.t ?? (f.open ? 2.75 - f.open : f.result || f.intro)
      const reset = previous !== f || time < previousClock
      const dt = reset ? 0 : time - previousClock
      previous = f
      previousClock = time
      const pose = play(f, id, t)
      const target = id ? 0.11 : 1
      sway = reset ? target : sway + (target - sway) * (1 - exp(-dt * 9))
      const breath = sin(time * 2.1),
        leap = flight ? arcHeight(t, 0.16, 0.78) : 0
      const levitate = id === 'requiem' ? smooth(0.57, 1.86, t) * (1 - smooth(6.04, 6.46, t)) : 0
      const conduct = id === 'lastBow'
      const listen = conduct ? smooth(0.08, 0.53, t) - smooth(0.66, 0.97, t) : 0
      const salute = conduct ? smooth(7.4, 7.95, t) - smooth(8.39, 9.34, t) : 0
      const lift = conduct
        ? smooth(0.81, 1.52, t) - smooth(2.1, 2.79, t) + smooth(5.79, 6.87, t) - smooth(7.36, 7.84, t)
        : 0
      const { air, height } = landMotion(id, dt, reset, leap * 1.43 + levitate * 2.2, leap + levitate),
        fall = id === 'fall' ? smooth(0.23, 1.31, t) : 0
      let pulse = 0
      if (a) for (let j = 0; j < a.beats.length; j++) pulse = max(pulse, exp(-abs(t - a.beats[j]) * 7))
      const hit = exp(-max(0, time - f.hitAt) * 9) * sin((time - f.hitAt) * 22)
      ink.flash.value = 0.77 * exp(-max(0, time - f.hitAt) * 21)
      ink.rim.value = 0.12 + pulse * 0.32 + levitate * 0.42
      ink.rim.value += lift * 0.58 + listen * 0.29
      updateFace(time, pulse + levitate * 0.69 + lift * 0.49, f)
      const stance = pivot(f.yaw, air, dt, reset)
      const [sink, yaw, pitch] = pose
      const bank = pose[3] + stance.lean
      // Plant the front foot before the up-bow. Transfer weight across it,
      // then draw the back foot in for the curtsey, with the other heel fixed.
      const stride = conduct ? smooth(2.32, 2.77, t) - smooth(5.79, 6.24, t) : 0
      const shift = conduct
        ? 0.093 * (smooth(2.57, 3.41, t) - 2 * smooth(3.62, 4.16, t) + smooth(5.18, 5.84, t))
        : 0
      const cross = conduct ? smooth(7.43, 7.84, t) - smooth(8.81, 9.31, t) : 0
      const pelvis = bones.Hips
      pelvis.position.set(
        0.034 * sin(time * 1.5) * sway - bank * 0.28 + stance.x + shift,
        1.188 - sink - stance.y + 0.007 * breath,
        -0.011 - 0.09 * fall - 0.108 * salute + 0.046 * stride,
      )
      pelvis.parent.worldToLocal(pelvis.position)
      orient(pelvis, pitch * 0.19, yaw * 0.32, bank * 0.32)
      orient(bones.Spine02, pitch * 0.48 - hit * 0.087, yaw * 0.57, bank * 0.54)
      orient(bones.Spine01, pitch * 0.76 - hit * 0.13, yaw * 0.82, bank * 0.8)
      body.setFromEuler(e.set(pitch - hit * 0.18 + 0.012 * breath, yaw, bank, 'YXZ'))
      set(bones.Spine, q.copy(body).multiply(bones.Spine.rest))
      orient(bones.neck, pitch * 0.67, yaw * 0.65, bank * 0.57)
      const look = conduct
        ? -0.26 * (smooth(2.32, 2.78, t) - smooth(3.62, 3.97, t)) +
          0.26 * (smooth(3.97, 4.32, t) - smooth(5.13, 5.52, t))
        : 0
      orient(
        bones.Head,
        pitch * 0.47 +
          listen * 0.13 +
          salute * 0.53 -
          lift * 0.1 +
          fall * 0.6 +
          0.036 +
          sin(time * 1.56) * 0.023 -
          hit * 0.23,
        yaw * 0.27 + look + 0.06 * sin(time * 1.3),
        bank * 0.28 - 0.065,
      )
      for (const l of limbs) {
        const {
          s,
          joints: [upper, shin, foot, arm, fore, hand],
          fan,
        } = l
        const facing = turn(stance.yaw, l.yaw, 1) - stance.yaw,
          step = s > 0 ? stride : cross,
          lift = l.lift + 0.085 * step * (1 - step) * 4
        upper.getWorldPosition(hip)
        ankle
          .set(
            0.194 * s + step * (s > 0 ? 0.143 : 0.088),
            foot.p.y + lift + air * (s === 1 ? 0.2 : 0.047),
            s * 0.146 + (s > 0 ? 0.134 : -0.151) * step - 0.02 - air * 0.32 - (s < 0 ? 0.45 * fall : 0),
          )
          .applyAxisAngle(upAxis, facing)
        vec.subVectors(ankle, hip)
        const length = clamp(vec.length(), 0.13, upper.len + shin.len - 0.00001),
          h = (upper.len ** 2 - shin.len ** 2 + length ** 2) / (2 * length)
        vec.normalize()
        bend.set(s * 0.35, 0, 1).applyAxisAngle(upAxis, facing * 0.42)
        bend.addScaledVector(vec, -bend.dot(vec)).normalize()
        knee
          .copy(hip)
          .addScaledVector(vec, h)
          .addScaledVector(bend, sqrt(max(0, upper.len ** 2 - h * h)))
        aim(upper, vec.subVectors(knee, hip))
        aim(shin, vec.subVectors(ankle, knee))
        orient(foot, 0.52 * air + 0.28 * fall + lift * 1.16 * step, facing + 0.16 * s, 0)
        let i = s === 1 ? 4 : 14
        aim(arm, dir.set(s * pose[i], pose[i + 1] + breath * 0.029, pose[i + 2]).applyQuaternion(body))
        aim(
          fore,
          dir
            .set(s * pose[i + 3], pose[i + 4] + sin(time * 2.15 + s) * 0.044, pose[i + 5])
            .applyQuaternion(body),
        )
        aim(hand, dir.normalize())
        hand.getWorldPosition(vec)
        const grip = l.grip
        grip.place(
          vec,
          dir,
          body,
          pose[s === 1 ? 24 : 25],
          pose[i + 6] + 0.035 * sin(2 * time + s),
          pose[i + 7] + bank,
          pose[i + 8] + yaw * 0.72,
        )
        fan.pose(grip.joint, grip.rot, pose[i + 9], pulse + levitate * 0.48 + lift * 0.73, time)
      }
      root.position.y = height
      root.rotation.y = stance.yaw
      root.updateMatrixWorld(true)
      for (const l of limbs) {
        l.fan.socket.applyMatrix4(root.matrixWorld)
        l.fan.pin.applyMatrix4(root.matrixWorld)
      }
    },
  }
}
